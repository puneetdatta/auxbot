# The song catalogue (Party mix)

Party mix needs no login because it plays official YouTube videos from a catalogue that ships with the app. There is no cap on its size.

Two sources are merged when a party starts:

| Source | What it is | Who edits it |
|---|---|---|
| `web/catalog.js` | Hand-picked songs, one per line, with an optional pinned best part (`62-125`) | People, by pull request |
| `web/catalog/*.json` | The big list, one file per language, built by `scripts/build-catalog.js` | A daily GitHub Action |

If a song is in both, the hand-picked line wins.

## Growing it

1. Create a free YouTube Data API v3 key: Google Cloud console, APIs and Services, Credentials, Create credentials, API key. Restrict it to the YouTube Data API v3.
2. Build locally to try it:
   ```powershell
   $env:YOUTUBE_API_KEY = "your-key"
   node scripts/build-catalog.js
   ```
3. For the daily refresh, add the key as a repository secret named `YOUTUBE_API_KEY` (Settings, Secrets and variables, Actions). The workflow `refresh-catalog.yml` does the rest. Without the secret it quietly does nothing.

Add more official channels and searches to `scripts/catalog-seeds.json` to widen it.

## Quota

The free quota is 10,000 units a day. Reading a channel's uploads costs 1 unit per 50 videos and checking videos costs 1 unit per 50, so thousands of songs cost a few hundred units. Searches cost 100 units each, so the script limits them (`--max-searches`). The script stops cleanly when it reaches `--budget` and keeps what it already has.

## Quality rules

A song is kept only if it is public, embeddable, 2 to 7 minutes long, has at least 200,000 views (for new songs), is not a jukebox, mashup, lyric video, karaoke, remix-style slowed or reverb upload, and is not a duplicate. Songs already in the catalogue are re-checked every run, and dropped if they disappear or stop allowing embedding.

## Terms

The YouTube API Services terms apply to the key. They include a rule about how long stored API data may be kept before it is refreshed. The daily refresh is there partly for that reason. Read the current terms before running this at scale.
