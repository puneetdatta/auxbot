# Google OAuth verification checklist

Verification lifts the 100-account cap and removes the "unverified app" warning. The scope AUXBOT uses, `youtube.readonly`, is listed by Google as **sensitive** (not restricted), so no paid security audit is needed.

Google's own guide: https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification

## Before you apply

| Need | Status | Notes |
|---|---|---|
| Public app homepage | Ready | `web/index.html` (the app itself) explains what it does and links to the privacy policy |
| Privacy policy page | Ready | `web/privacy.html`, includes the Google Limited Use statement |
| Domain you own | **Missing** | Google requires the homepage and policy on a domain you own and have verified. `github.io` does not count. Buy a domain, point it at GitHub Pages (Settings, Pages, Custom domain), then verify it in Google Search Console |
| App logo (120 x 120, PNG/JPEG) | **Missing** | Upload it on the Branding page |
| Authorized domain | **Missing** | Add your domain on the Branding page |
| Demo video (unlisted YouTube) | **Missing** | See the script below |
| Scope justification | Ready | Text below |

## Branding page values

- App name: AUXBOT
- User support email: auxbot-support@googlegroups.com
- Application home page: `https://<your-domain>/`
- Application privacy policy link: `https://<your-domain>/privacy.html`
- Authorized domain: `<your-domain>`
- Developer contact email: unmanagedcontent@gmail.com

## Scope justification (paste into the verification form)

> AUXBOT is a browser-based virtual DJ. With the user's consent it reads the user's own YouTube playlists and liked videos (`youtube.readonly`) so the user can choose which of their own music to play at a party. The app lists the user's playlists, loads the videos in the ones they pick, and plays them through the official YouTube IFrame embedded player, which stays visible. Read-only access is the narrowest scope that lists playlists and liked videos; no narrower scope can do this. The app never writes, uploads, deletes or posts anything. Data is fetched directly by the user's browser, shown only to that user, held in page memory, and never sent to or stored on any server of ours.

## Demo video script (about 2 minutes, screen recording)

Record from the live site, show the browser address bar the whole time, and upload as an **unlisted** YouTube video. Google asks to see the OAuth consent screen language and the feature each scope enables.

1. Open the homepage. Show the privacy policy link in the footer.
2. Choose **YouTube Music**, click **Connect with Google**.
3. Show the Google consent screen in full, including the app name and the "View your YouTube account" permission. Approve it.
4. Show the list of the user's playlists appearing in the app.
5. Pick a playlist, press **Start the party**, show the video playing and the DJ mixing to the next song.
6. Open the privacy policy page and scroll through it.
7. Show how to disconnect (the Disconnect button) and, optionally, the Google permissions page.

## Then apply

1. Cloud console, **Google Auth Platform**, **Branding**: fill in the values above and save.
2. **Verification Center**: click **Prepare for verification**, paste the justification, link the demo video, submit.
3. Google typically replies in a few business days and may ask follow-up questions by email to the developer contact address.
4. When approved, set **Publishing status** to **In production** on the Audience page.

## Quota

The YouTube Data API starts with a default daily quota per project. AUXBOT's per-party cost is small, but a large audience can use it up. If that happens, request more through Google's YouTube API Services quota extension form.
