/* Host settings. Fill these in once and everyone who opens your copy of AUXBOT
   just taps "Connect Spotify" / "Connect with Google", with no developer steps.

   Client IDs are public by design (AUXBOT uses PKCE, there is no secret), so it is safe to commit them.
   Never put a client SECRET here.

   How to get them: see docs/SETUP-GUIDE.md, and docs/HOST-GUIDE.md for adding friends.
   Leave them empty to make each user paste their own. */
window.AUXBOT_CONFIG = {
  spotifyClientId: '',
  googleClientId: '774117239873-c09d2qo24pl6obr28km1klu4m2v9s4eq.apps.googleusercontent.com',
  voicePack: false   // set true if you add recorded DJ lines in web/voice/ (see voice/README.md)
};
