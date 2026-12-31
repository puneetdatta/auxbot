// AUXBOT desktop wrapper (Electron).
// It opens the hosted HTTPS app. YouTube refuses to play most label videos in a page served from
// http://127.0.0.1 (embed error 150), so the hosted address is what makes Party mix work.
// If that cannot be reached (no internet), it falls back to a bundled copy served from a tiny local
// server on 127.0.0.1:8765, which is still where Spotify and Google logins expect the redirect to be.
// Set AUXBOT_LOCAL=1 to force the bundled copy (handy when developing), or AUXBOT_HOSTED_URL to point elsewhere.
const { app, BrowserWindow, shell } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PREFERRED_PORT = 8765;
const HOSTED = process.env.AUXBOT_HOSTED_URL || 'https://puneetdatta.github.io/auxbot/';
const HOSTED_ORIGIN = new URL(HOSTED).origin;
const WEB = path.join(__dirname, 'web');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon'
};

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function serve(port) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.normalize(path.join(WEB, p));
      if (!file.startsWith(WEB)) { res.writeHead(403); return res.end(); }
      fs.readFile(file, (err, buf) => {
        if (err) { res.writeHead(404); return res.end('Not found'); }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
        res.end(buf);
      });
    });
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server.address().port));
  });
}

async function start() {
  let port;
  try { port = await serve(PREFERRED_PORT); }
  catch { port = await serve(0); } // 8765 busy: logins need that address, everything else still works
  const win = new BrowserWindow({
    width: 1200, height: 800, backgroundColor: '#08060c', autoHideMenuBar: true,
    title: 'AUXBOT', icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, sandbox: true }
  });
  // Google and other sites reject sign-in from a browser that calls itself Electron, so present a plain Chrome.
  const wc = win.webContents;
  wc.setUserAgent(wc.getUserAgent().replace(/\s(Electron|auxbot-desktop)\/\S+/gi, ''));
  const local = `http://127.0.0.1:${port}`;
  // Our own pages and Google's sign-in popup open inside the app (the popup must be able to answer the page).
  // Anything else opens in the person's normal browser.
  wc.setWindowOpenHandler(({ url }) => {
    const ours = url.startsWith(local) || url.startsWith(HOSTED_ORIGIN) || url.startsWith('https://accounts.google.com/');
    if (!ours) shell.openExternal(url);
    return { action: ours ? 'allow' : 'deny' };
  });
  let usedLocal = false;
  const goLocal = () => { if (!usedLocal) { usedLocal = true; console.log('AUXBOT: using bundled copy'); win.loadURL(`${local}/`); } };
  wc.on('did-finish-load', () => console.log('AUXBOT: loaded ' + wc.getURL()));
  if (process.env.AUXBOT_LOCAL === '1') return goLocal();
  // No internet or the site is down: use the bundled copy so the app still opens.
  wc.on('did-fail-load', (_e, code, _desc, url, isMainFrame) => {
    if (isMainFrame && url.startsWith(HOSTED_ORIGIN) && code !== -3) goLocal(); // -3 is a cancelled load, not a failure
  });
  win.loadURL(HOSTED);
}

app.whenReady().then(start);
app.on('window-all-closed', () => app.quit());
