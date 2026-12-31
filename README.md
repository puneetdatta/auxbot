# AUXBOT

A virtual DJ for your party. Connect your own music account, press one button, and AUXBOT plays only the best part of every song, crossfading from drop to drop and following the energy of the night.

Runs in any modern browser, installs as a phone app, and ships as a Windows, Mac and Linux desktop app. No server, no accounts with us: everything runs on your device.

## What works today

| Music source | Status | Notes |
|---|---|---|
| Spotify | Works with your own free developer Client ID | Needs Spotify Premium. Desktop Chrome/Edge or the desktop app. Not on iPhone. |
| YouTube Music | Works with your own Google Client ID | Uses YouTube's official player, so the video stays visible. Some videos block embedding and are skipped. |
| Demo mix | Works, no login | 30-second Apple previews. **Personal use only** (see Legal). |
| JioSaavn | Not possible | No public API for outside apps. |

How the "best part" is chosen:

- **Demo mix:** the app listens to each preview and finds the strongest stretch (loudness and rise), plus its tempo.
- **Spotify and YouTube:** those services don't let apps read the audio, so the hook is a guess, about 28% into the song. Tempo and energy come from nothing by default, so song order is less energy-aware.

## Quick start (browser)

Needs Python 3 (or any static file server).

```
cd web
python -m http.server 8765
```

Open **http://127.0.0.1:8765/** (use `127.0.0.1`, not `localhost`; Spotify rejects `localhost`).

To connect Spotify or YouTube Music, follow [docs/SETUP-GUIDE.md](docs/SETUP-GUIDE.md). You create your own free Client IDs and paste them into the app once.

**Hosting for friends?** Put your Client IDs in `web/config.js` and everyone who opens your copy just taps **Connect**, with no developer steps. See [docs/HOST-GUIDE.md](docs/HOST-GUIDE.md), including how to add friends to the allowed-users lists.

## On your phone

1. Put the `web/` folder on any HTTPS host. The easiest is **GitHub Pages**: this repo has a workflow for it (Settings, Pages, Source: GitHub Actions).
2. Open the page on your phone. Choose **Add to Home Screen** (iPhone Safari) or **Install app** (Android Chrome).
3. It opens full screen like an app.

On the same Wi-Fi you can also open `http://<your-PC-ip>:8765/` while the server above runs. Installing as an app needs HTTPS, so use Pages for that.

Phone limits: Spotify's web player doesn't run on iPhone, and mobile browsers pause audio when the screen locks. A native Capacitor build (below) is the route to fixing both.

## Desktop app (Windows, Mac, Linux)

The desktop app is a small Electron wrapper in `desktop/`. It opens the hosted HTTPS app, because YouTube refuses to play most label videos in a page served from `http://127.0.0.1` (embed error 150). With no internet it falls back to a bundled copy served from `127.0.0.1:8765`, where Spotify and Google redirects expect to land. Set `AUXBOT_LOCAL=1` to force the bundled copy.

Build it yourself:

```
cd desktop
npm install
npm run dist:win     # or dist:mac, dist:linux (build each on its own system)
```

Outputs go to `desktop/dist/`. Tip: if the repo sits in a synced folder such as Google Drive or OneDrive, copy it to a normal local folder first, because `npm install` fails inside some synced folders. On Windows, building needs either Developer Mode turned on or the extra setting `-c.win.signAndEditExecutable=false`.

No Mac or Windows machine handy? Push a tag like `v0.1.0` (or run the **Build desktop apps** workflow by hand). GitHub builds all three and attaches the installers to a Release.

Known desktop limits:

- **Unsigned apps.** Windows SmartScreen and macOS Gatekeeper will warn on first launch. Signing needs a paid developer certificate.
- **Spotify playback in the desktop app** needs Widevine DRM, which stock Electron doesn't include. Use the browser version for Spotify, or switch the wrapper to a Widevine-enabled Electron build.

## Your own DJ voice (optional)

Recorded shout-outs are off unless you add them. See [web/voice/README.md](web/voice/README.md). Your clips stay on your machine and are not committed.

## Project layout

```
web/        the whole app (index.html), PWA files, icons
desktop/    Electron wrapper for Windows, Mac, Linux
docs/       setup guide for Spotify and Google Client IDs
scripts/    make-icons.js (regenerates the PNG icons)
.github/    workflows: GitHub Pages and desktop builds
```

The app is one HTML file with no build step. Main parts: hook detection (WebAudio), the DJ brain (next-song choice, crossfades), and one block per music source.

## Legal and limits

- AUXBOT includes no music. It plays through your own accounts and is not affiliated with Spotify, Google/YouTube, Apple or JioSaavn.
- **Demo mix** uses Apple's iTunes Search API previews. Apple's documented terms (2017 archive) limit previews to promoting store content and ask that they be streamed, not downloaded or cached. AUXBOT downloads them into memory to analyse them. Treat Demo mix as personal use or a demo, not something to offer to the public. Reading Apple previews to guess energy for Spotify/YouTube songs is switched off (`ENRICH_WITH_APPLE = false`) for the same reason.
- **Spotify** apps in development mode are limited to 5 users you add by hand. Wider release needs Spotify's approval, which currently goes to registered businesses.
- **YouTube** requires the player to stay visible, and Google limits unverified apps to 100 test users for life. Don't hide the player; "Video: off" shrinks it to a small corner window.
- **YouTube videos only play from an HTTPS address.** Served from `http://127.0.0.1`, most label videos fail with error 150 while the hosted site plays them all.
- **Voice clips:** only use a voice you have the right to use.

This is a reading of the public terms as of December 2026, not legal advice.

## Roadmap

- Capacitor wrapper for native iOS and Android builds
- Widevine-enabled desktop build for Spotify playback
- Import a public YouTube playlist link (no login)
- Saved sets and a request queue shared between phones

## License

MIT. See [LICENSE](LICENSE).

## Party mix (no login, full songs)

The default source plays official YouTube videos from a built-in catalogue, `web/catalog.js`, through YouTube's own embedded player, so nobody has to log in. Each song starts at a best-part guess and runs 30 to 150 seconds. Before the party starts you see the set, and you can drag to reorder or remove songs. While it plays: **Space** pauses, **N** skips, **H** hypes, and **left / right arrows** jump around inside a song (AUXBOT remembers the spot on your device). **Play full** opens the whole song.

The catalogue is plain text, one song per line, so adding songs is an easy pull request: `videoId | title | artist | seconds | language:mood`, with an optional `in-out` seconds field to pin the best part. Videos that cannot be embedded are skipped automatically.

The catalogue is not capped. Besides the hand-picked list, `scripts/build-catalog.js` builds thousands of songs from official YouTube channels and a daily GitHub Action keeps it fresh. See [docs/CATALOG.md](docs/CATALOG.md).
