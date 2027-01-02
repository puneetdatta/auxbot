#!/usr/bin/env node
/* Builds the big Party mix catalogue (web/catalog/*.json) from official YouTube channels and searches,
   using the YouTube Data API. It is a build step: the app itself never calls the API and needs no login.

   Usage:   YOUTUBE_API_KEY=xxxx node scripts/build-catalog.js [--budget 9000] [--max-searches 20] [--pages 4] [--min-views 200000] [--out web/catalog]

   Quota: the free daily quota is 10,000 units. Channel upload lists cost 1 unit per 50 videos, video checks 1 unit per 50,
   a search costs 100. The script stops cleanly when --budget units are used and keeps everything it found.
   Seeds (channels and searches per language and mood) live in scripts/catalog-seeds.json. */
const fs = require('fs'), path = require('path');
const KEY = process.env.YOUTUBE_API_KEY, BASE = process.env.YT_API_BASE || 'https://www.googleapis.com/youtube/v3';
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const BUDGET = +opt('budget', 9000), MAX_SEARCH = +opt('max-searches', 20), PAGES = +opt('pages', 4), MIN_VIEWS = +opt('min-views', 200000), MIN_SUBS = +opt('min-subs', 100000);
const ONLY_MOODS = opt('only-moods', '') ? String(opt('only-moods', '')).split(',') : null;
const OUT = path.resolve(opt('out', path.join(__dirname, '..', 'web', 'catalog')));
const SEEDS = JSON.parse(fs.readFileSync(path.resolve(opt('seeds', path.join(__dirname, 'catalog-seeds.json'))), 'utf8'));
if (!KEY) { console.error('Set YOUTUBE_API_KEY first.'); process.exit(1); }

let units = 0, searches = 0;
class Quota extends Error {}
async function api(endpoint, params, cost) {
  if (units + cost > BUDGET) throw new Quota('budget reached');
  const u = new URL(BASE + '/' + endpoint); Object.entries({ ...params, key: KEY }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u); units += cost;
  if (r.status === 403) { const j = await r.json().catch(() => ({})); if (JSON.stringify(j).includes('quota')) throw new Quota('YouTube quota used up'); throw new Error('403 ' + JSON.stringify(j).slice(0, 200)); }
  if (!r.ok) throw new Error(endpoint + ' ' + r.status);
  return r.json();
}

const JUNK = /performance|\bidols?\b|reality|\bepisode\b|\bshow\b|aftermovie|secret sessions|acoustic with|halftime|\bkbc\b|introducing|super ?singer|audition|\bjudges?\b|\bfinale\b|\bchristmas\b|bethlehem|\byeshu\b|\bjesus\b|\bmasih\b|\bbhajans?\b|\bjagran\b|chalisa|\bmantra\b|\bstuti\b|\bhymns?\b|\bgospel\b|\bcarols?\b|jukebox|mashup|non-?stop|back to back|hits 20|top \d+|playlist|\bmix\b|lyrics?\b|karaoke|instrumental|reaction|\blive\b|status|slowed|reverb|lo-?fi|ringtone|trailer|teaser|shorts|audio only|8d|reprise|bgm|theme|making of|behind the scenes|interview|promo|full album|podcast|piano version|performing|prepping|in progress|enjoying|lil champs|on stage|concert|\bcover\b|tribute|behind|\bbts\b|waheguru|gurbani|shabad|kirtan|dharmik|bhagti|aarti|gurpurab|ardaas|khalsa|sikhi|akaal|\bjaap\b|chaupai|\btour\b|recap|\bawards?\b|summerburst/i;
// TV-show clips with normal-looking titles ("Jugni | Sarkar x Aroob Khan | I-Popstar Hindi Vol.2 | EP 12"): the title or the description gives them away
const SHOW_TITLE = /\bEP(?: ?\d+\b|\.\d)|\bhighlights\b|\bpreview\b|semma scenes|\bserial\b|i-?popstar|real magic|fan love rewind|\bjourney\b.*coke studio|coke studio.*\bjourney\b/i;
const SHOW_DESC = /i-?popstar|new episodes? (?:every|on)|streaming on [^.]{0,40}(?:app|netflix|hotstar|jio ?cinema|sony ?liv|zee ?5|prime)|every (?:mon|tues|wednes|thurs|fri|satur|sun)day at \d|grand finale|audition round|talent hunt|reality show/i;
const iso = s => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s) || []; return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); };
const { norm, clean, nameArtist } = require('./catalog-names');
const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const existing = {}; // lang -> Map(id -> song)
  for (const f of fs.existsSync(OUT) ? fs.readdirSync(OUT) : []) if (f.endsWith('.json') && f !== 'index.json') { const j = read(path.join(OUT, f)); if (j) existing[j.lang] = new Map((j.songs || []).map(s => [s.id, s])); }
  const oldById = new Map(); for (const [lang, m] of Object.entries(existing)) for (const s of m.values()) oldById.set(s.id, { lang, song: s });
  const want = new Map(); // id -> {lang, mood}
  const seedIds = new Set(); // channels we picked by name; everything else came from a search
  try {
    for (const g of SEEDS.groups) {
      const skip = ONLY_MOODS && !ONLY_MOODS.includes(g.mood); // --only-moods gym: read and search only those moods (other songs are just re-checked)
      for (const handle of g.channels || []) {
        try {
          const c = await api('channels', { part: 'contentDetails', forHandle: handle }, 1);
          const up = c.items && c.items[0] && c.items[0].contentDetails.relatedPlaylists.uploads;
          if (!up) { console.warn('  channel not found:', handle); continue; }
          seedIds.add(c.items[0].id); // still counted when skipped, so its songs are not treated as small-channel uploads
          if (skip) continue;
          let tok = '';
          for (let p = 0; p < PAGES; p++) {
            const j = await api('playlistItems', { part: 'contentDetails', maxResults: 50, playlistId: up, ...(tok ? { pageToken: tok } : {}) }, 1);
            (j.items || []).forEach(x => want.set(x.contentDetails.videoId, { lang: g.lang, mood: g.mood }));
            tok = j.nextPageToken; if (!tok) break;
          }
        } catch (e) { if (e instanceof Quota) throw e; console.warn('  skipped', handle, e.message); }
      }
      for (const q of skip ? [] : g.queries || []) {
        if (searches >= MAX_SEARCH) break;
        try {
          const j = await api('search', { part: 'id', type: 'video', videoCategoryId: 10, videoEmbeddable: 'true', maxResults: 50, q }, 100); searches++;
          (j.items || []).forEach(x => x.id && x.id.videoId && !want.has(x.id.videoId) && want.set(x.id.videoId, { lang: g.lang, mood: g.mood }));
        } catch (e) { if (e instanceof Quota) throw e; console.warn('  search failed', q, e.message); }
      }
      console.log(`${g.lang}:${g.mood}  candidates so far ${want.size}  units ${units}`);
    }
  } catch (e) { if (!(e instanceof Quota)) throw e; console.warn('Stopping early:', e.message); }

  // re-check everything we already had (videos get deleted or stop allowing embedding) plus the new candidates
  const meta = new Map();
  for (const [lang, m] of Object.entries(existing)) for (const s of m.values()) if (!want.has(s.id)) want.set(s.id, { lang, mood: s.m, old: true });
  const ids = [...want.keys()]; let checkedAll = true;
  try {
    for (let i = 0; i < ids.length; i += 50) {
      const j = await api('videos', { part: 'snippet,contentDetails,status,statistics', id: ids.slice(i, i + 50).join(',') }, 1);
      (j.items || []).forEach(v => meta.set(v.id, v));
    }
  } catch (e) { if (!(e instanceof Quota)) throw e; checkedAll = false; console.warn('Could not re-check every video:', e.message); }

  // videos from channels we did not pick by name came from searches: keep only well-known channels, so random re-uploads stay out
  const subs = new Map();
  try {
    const cids = [...new Set([...meta.values()].map(v => v.snippet.channelId).filter(c => c && !seedIds.has(c)))];
    for (let i = 0; i < cids.length; i += 50) {
      const j = await api('channels', { part: 'statistics', id: cids.slice(i, i + 50).join(',') }, 1);
      (j.items || []).forEach(c => subs.set(c.id, c.statistics && c.statistics.hiddenSubscriberCount ? -1 : +(c.statistics && c.statistics.subscriberCount || 0)));
    }
  } catch (e) { if (!(e instanceof Quota)) throw e; console.warn('Could not check channel sizes:', e.message); }
  // VEVO channels host an artist's official videos and are always small, so they are never treated as random uploaders
  const smallChannel = v => { const n = subs.get(v.snippet.channelId); return n !== undefined && n >= 0 && n < MIN_SUBS && !/vevo$/i.test(v.snippet.channelTitle || ''); };

  const byLang = {}, seenName = new Set(); let added = 0, dropped = 0;
  const keep = (lang, s) => { (byLang[lang] = byLang[lang] || []).push(s); };
  for (const [id, w] of want) {
    const oe = oldById.get(id), old = oe && oe.song, lang = oe ? oe.lang : w.lang; // a song already in the catalogue keeps its language
    if (!lang) continue;
    const v = meta.get(id);
    if (!v) { if (old && !checkedAll) keep(lang, old); else dropped++; continue; } // songs we could not re-check survive a quota stop
    const st = v.status || {}, secs = iso(v.contentDetails.duration), views = +(v.statistics && v.statistics.viewCount || 0);
    if (st.embeddable === false || st.privacyStatus !== 'public' || secs < 120 || secs > 420 || JUNK.test(v.snippet.title) || SHOW_TITLE.test(v.snippet.title) || SHOW_DESC.test((v.snippet.description || '').slice(0, 1200)) || smallChannel(v) || (!old && views < MIN_VIEWS)) { dropped++; continue; }
    const { name, artist, label } = nameArtist(v.snippet.title, v.snippet.channelTitle || '', lang, v.snippet.description);
    if (process.env.DEBUG_DESC && (label || /season|episode|serial|streaming on|watch (the )?(full )?(episode|show)|aired|telecast/i.test(v.snippet.description || ''))) console.log('DBG|' + (label ? 'LABEL' : 'SHOW') + '|' + id + '|' + v.snippet.title + '|' + v.snippet.channelTitle + '|' + (v.snippet.description || '').replace(/\s+/g, ' ').slice(0, 400));
    if (name.length < 3 || name.length > 50 || /^coke studio\b/i.test(name) || /^(season|vol\.?|ep\.?) ?\d+/i.test(artist) || /[@#\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(name) || /\b20\d\d\b/.test(name) || /^(latest|new|special|top|best|hits?)$/i.test(name) || /\b(latest|new|special)\b.*\b(songs?|punjabi|hindi)\b/i.test(name) || norm(name) === norm(artist.split(',')[0]) || v.snippet.title.length > 110 || /^(preview|teaser|song|video|audio|full song|official|hd|\d+k|\d+ ?fps)$/i.test(name) || /\b(\d+ ?fps|\d+k)$/i.test(name) || /^(official|music|new|latest)\b.*\b(video|song)s?$/i.test(name) || /[\u0900-\u097F\uAC00-\uD7AF]/.test(name)) { dropped++; continue; }
    const key = norm(name) + '|' + norm(artist.split(',')[0]); if (seenName.has(key)) { dropped++; continue; } seenName.add(key);
    if (!old) added++;
    keep(lang, { id, t: name, a: artist, s: secs, m: w.mood }); // view counts are used only as a one-off threshold above and are never stored (YouTube Developer Policies III.E.4)
  }
  const counts = {}; let total = 0;
  for (const [lang, songs] of Object.entries(byLang)) {
    const forms = {}; // one spelling per artist: "APDHILLON" and "AP Dhillon" become whichever is most common
    songs.forEach(s => { const k = norm(s.a); (forms[k] = forms[k] || {})[s.a] = (forms[k][s.a] || 0) + 1; });
    songs.forEach(s => { const f = forms[norm(s.a)]; s.a = Object.keys(f).sort((x, y) => f[y] - f[x])[0]; });
    songs.sort((a, b) => a.t.localeCompare(b.t));
    fs.writeFileSync(path.join(OUT, lang + '.json'), JSON.stringify({ lang, updated: new Date().toISOString().slice(0, 10), songs }) + '\n');
    counts[lang] = songs.length; total += songs.length;
  }
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ updated: new Date().toISOString().slice(0, 10), total, langs: counts }, null, 1) + '\n');
  console.log(`Done. ${total} songs (${added} new, ${dropped} dropped). Quota used: about ${units} units, ${searches} searches.`, counts);
})().catch(e => { console.error('Build failed:', e.message); process.exit(1); });
