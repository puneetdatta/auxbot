/* Turns a YouTube video title and channel name into a clean song name and artist.
   Titles come in many shapes: "Song | Artist | Movie", "Artist - Song", "Song - Artist X Artist", "Artist: Song".
   We split the title into parts, drop the noise ("Official Video", "Lyrical"), and use the channel name to tell which part is the artist. */
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const clean = s => s.replace(/\s*[\(\[].*?[\)\]]/g, '').replace(/#\S+/g, '').replace(/\b(full |official |lyrical |music |hd |4k |8k |video song|video|audio|mv)\b/ig, ' ').replace(/["“”]/g, '').replace(/\s{2,}/g, ' ').replace(/[\s\-–:/|]+$/, '').replace(/^[\s\-–:/|]+/, '').trim();
const NOISE = /^(official|full|lyrical|lyric|video|audio|song|music|hd|new|latest|\d{4}|.*\b(official|video song|lyrical|full video|music video|audio|full song)\b.*)$/i;
const CHANNEL_WORDS = /\b(music|records|official|vevo|company|india|films|digital|topic|entertainment|studios?)\b/ig;
const multi = p => /\s(x|ft\.?|feat\.?|featuring|&|and)\s|,/i.test(p); // "A x B", "A, B", "A ft. B": looks like a list of artists

function splitParts(title) {
  return title.replace(/\s*[\(\[].*?[\)\]]/g, '').replace(/#\S+/g, '')
    .split(/\s*[|｜]\s*|\s[-–—]\s|\s:\s|:\s(?=[A-Z])/)
    .map(clean).filter(p => p && !NOISE.test(p));
}

function nameArtist(title, channel, lang) {
  const ch = channel.replace(/\s*-\s*Topic\b/i, '').replace(/VEVO\b/i, '').trim();
  const nch = norm(ch), core = norm(ch.replace(CHANNEL_WORDS, ''));
  const isChannel = p => { const n = norm(p); return n.length >= 3 && (n === nch || (core.length >= 3 && (n.includes(core) || core.includes(n)))); };
  const parts = splitParts(title);
  let name, artist = ch;
  if (parts.length <= 1) name = parts[0] || clean(title);
  else {
    const ai = parts.findIndex(isChannel);
    if (ai >= 0) { artist = multi(parts[ai]) ? parts[ai] : ch; name = parts.find((p, i) => i !== ai); } // a lone artist uses the channel's own spelling
    else {
      const mi = parts.findIndex((p, i) => i > 0 && multi(p)), mj = parts.findIndex(multi);
      const k = mi >= 0 ? mi : mj;
      if (k >= 0) { artist = parts[k]; name = parts.find((p, i) => i !== k); }
      else if (lang === 'english') { artist = parts[0]; name = parts[1]; } // "Artist - Song"
      else name = parts[0]; // "Song | Movie": keep the channel as the artist
    }
  }
  return { name: (name || clean(title)).slice(0, 60), artist: artist.slice(0, 40) };
}

module.exports = { norm, clean, nameArtist };
