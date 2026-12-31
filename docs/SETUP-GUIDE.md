# AUXBOT setup guide: connect Spotify and YouTube Music

You only do this once. Each service needs a free "Client ID" that belongs to you. A Client ID is not a password, but never paste a "Client secret" anywhere. AUXBOT does not need one.

Both websites change their screens now and then. If a button has moved, look for the same words nearby.

## 0. Start AUXBOT the right way

Open the page at **http://127.0.0.1:8765/**. Do not use `localhost`: Spotify rejects it.

If the page does not open, start the little server again in PowerShell:

```powershell
Set-Location "G:\My Drive\Experiment Claude\auxbot-dj"; python -m http.server 8765
```

Leave that window open while you use AUXBOT.

## 1. Spotify (needs a Premium account)

1. Go to https://developer.spotify.com/dashboard and log in with your Spotify account.
2. Click **Create app**.
3. Fill in:
   - **App name:** AUXBOT
   - **App description:** anything, for example "My DJ"
   - **Redirect URI:** `http://127.0.0.1:8765/` (copy it exactly, including the final `/`), then click **Add**
   - **Which API/SDKs are you planning to use:** tick **Web API** and **Web Playback SDK**
4. Accept the terms and click **Save**.
5. Open the app, click **Settings**, and copy the **Client ID**. Ignore "Client secret".
6. While the app is in development mode only people you add can use it. Open **User management**, add your own Spotify email and name, and save. Add friends the same way (limit: 5 people in development mode).
7. In AUXBOT, choose **Spotify**, paste the Client ID, click **Connect Spotify**, and approve.
8. You come back to AUXBOT showing "Connected as ...". Press **Start the party**.

If the page keeps its Client ID but asks you to reconnect later, that is normal. Click Connect again.

## 2. YouTube Music (through Google sign-in)

1. Go to https://console.cloud.google.com and sign in with the Google account you use for YouTube Music.
2. At the top, open the project picker, click **New project**, name it **AUXBOT**, and click **Create**. Make sure it is the selected project.
3. Open **APIs & Services > Library**, search for **YouTube Data API v3**, open it, and click **Enable**.
4. Open **APIs & Services > OAuth consent screen** (it may be called **Google Auth Platform**). Click **Get started** and fill in:
   - **App name:** AUXBOT
   - **User support email:** your email
   - **Audience:** **External**
   - **Contact email:** your email
   - Accept the policy and click **Create**.
5. Open **Audience** (or "Test users"), click **Add users**, and add your own Gmail address. Only people on this list can sign in until Google verifies the app (limit: 100).
6. Open **Data Access**, click **Add or remove scopes**, search for `youtube.readonly` and tick `.../auth/youtube.readonly` ("View your YouTube account"). Click **Update** and **Save**.
7. Open **Credentials** (or **Clients**) and click **Create credentials > OAuth client ID**.
   - **Application type:** Web application
   - **Name:** AUXBOT
   - **Authorized JavaScript origins:** click **Add URI** and enter `http://127.0.0.1:8765` (no `/` at the end, no path)
   - Leave "Authorized redirect URIs" empty.
   - Click **Create** and copy the **Client ID** (it ends in `.apps.googleusercontent.com`).
8. In AUXBOT, choose **YouTube Music**, paste the Client ID, and click **Connect with Google**.
9. A Google window says "Google hasn't verified this app". That is expected for your own app. Click **Advanced**, then **Go to AUXBOT (unsafe)**, and allow access.
10. Tick the playlists you want, or leave them all unticked to use your liked videos plus your first three playlists. Press **Start the party**.

Google gives AUXBOT a one-hour pass. You will need to click **Connect with Google** again on your next visit.

## If something goes wrong

| What you see | What it means | Fix |
|---|---|---|
| Spotify: "INVALID_CLIENT: Invalid redirect URI" | The address in the Spotify app does not match | Make it exactly `http://127.0.0.1:8765/` and open AUXBOT at that address |
| Spotify says it needs Premium | Free accounts cannot play full songs | Use a Premium account, or use Instant mix |
| Spotify login works but nothing plays | Your account is not in User management, or the browser is not Chrome or Edge on a computer | Add your email under User management; use Chrome or Edge |
| Google: "Error 400: origin_mismatch" | The origin in Google does not match the page address | Set it to exactly `http://127.0.0.1:8765` |
| Google: "Access blocked" or "access_denied" | Your Gmail is not a test user | Add it under Audience > Test users |
| No Google window opens | Pop-up blocked | Allow pop-ups for 127.0.0.1 and click Connect again |
| A song is skipped with "A video would not play" | The video's owner blocks embedding | Nothing to fix; AUXBOT moves on |
| "Not enough playable music videos found" | Too few liked or playlist videos allow embedding | Like more songs or tick more playlists |

## Good to know

- YouTube requires the video to stay visible, so on YouTube songs the party screen shows the video instead of the cover art.
- Spotify and YouTube songs start at a guessed hook (about 28% into the song). Instant mix measures it instead.
- The Instant mix and the energy matching use Apple's 30-second previews. That is fine for your own testing but must be switched off (`ENRICH_WITH_APPLE` in `index.html`) before any public release.
