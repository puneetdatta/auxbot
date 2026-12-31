// AUXBOT desktop wrapper (Electron).
// It serves the web app from a tiny local server on 127.0.0.1:8765 instead of file://,
// because Spotify and Google logins need a real http address that matches the redirect you registered.
const { app, BrowserWindow, shell } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PREFERRED_PORT = 8765;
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
  // Open links to other sites (Spotify/Google login pages, etc.) in the normal browser tab handling.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith('http://127.0.0.1')) shell.openExternal(url);
    return { action: url.startsWith('http://127.0.0.1') ? 'allow' : 'deny' };
  });
  win.loadURL(`http://127.0.0.1:${port}/`);
}

app.whenReady().then(start);
app.on('window-all-closed', () => app.quit());
