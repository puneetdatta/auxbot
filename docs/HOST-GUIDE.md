# Host guide: make "Connect" one tap for your friends

By default every person has to create their own Spotify and Google developer app. That is too much to ask. Instead, **you (the host) set it up once**, and everyone else just taps "Connect Spotify" or "Connect with Google".

Client IDs are public by design (AUXBOT uses PKCE, no secret), so it is safe to put them in the repo. **Never paste a client secret anywhere.**

## 1. Create the two apps (once, about 10 minutes each)

Follow [SETUP-GUIDE.md](SETUP-GUIDE.md), but use your public address instead of 127.0.0.1:

- **Spotify:** Redirect URI = your site address, for example `https://puneetdatta.github.io/auxbot/` (keep the trailing slash exactly as the app shows it).
- **Google:** Authorized JavaScript origin = `https://puneetdatta.github.io` (no path).

## 2. Put the IDs in `web/config.js`

```js
window.AUXBOT_CONFIG = {
  spotifyClientId: 'your spotify client id',
  googleClientId: 'your google client id.apps.googleusercontent.com'
};
```

Commit and push. The site updates by itself in about a minute. People who open it now see a single **Connect** button and no developer steps.

## 3. Add your friends

Both services only let people you list log in, until they approve your app:

| Service | Where | Limit |
|---|---|---|
| Spotify | Dashboard, your app, **User Management**: add each friend's name and Spotify email | 5 people (Spotify's current development-mode limit) |
| Google | Cloud console, **OAuth consent screen**, **Test users**: add each friend's Google email | 100 people for the life of the app, until Google verifies it |

A friend who is not on the list sees an error from Spotify or Google, not from AUXBOT. Add their email and ask them to try again.

Google will also show "Google hasn't verified this app". Friends choose **Advanced**, then continue. Passing Google's verification removes this and the 100 cap, but it is a review process.

## 4. What friends need

- **Spotify:** a Premium account, and a desktop browser (Chrome or Edge). It does not play on iPhone.
- **YouTube Music:** any Google account. Songs play as video, as YouTube requires.
- **No account at all:** Demo mix, 30-second previews, personal use only.

## Going bigger than friends

To remove the user caps you need Spotify's extended access (they mainly approve established apps) and Google's OAuth verification. Plan on both being slow, and on Spotify possibly saying no.
