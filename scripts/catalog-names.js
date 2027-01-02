/* Turns a YouTube video title and channel name into a clean song name and artist.
   Titles come in many shapes: "Song | Artist | Movie", "Artist - Song", "Song - Artist X Artist", "Artist: Song".
   We split the title into parts, drop the noise ("Official Video", "Lyrical"), and use the channel name to tell which part is the artist.
   Three extra clean-ups on top:
   - KNOWN: a list of popular artists, used to write each name one way ("APDHILLON" and "TheWeeknd" become "AP Dhillon" and "The Weeknd")
     and to find the real artist when the upload comes from a label channel ("Daaru Deep Jandu" on Geet MP3).
   - LABELS: channels that are record labels, not artists. When no artist can be found we keep the label name.
   - Long titles are cut at " I " / "ft." and trimmed, and hopeless ones are left for the builder to drop. */
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const clean = s => s.replace(/\s*[\(\[].*?[\)\]]/g, '').replace(/#\S+/g, '').replace(/\b(full |official |lyrical |music |hd |4k |8k |video song|video|audio|mv)\b/ig, ' ').replace(/["“”]/g, '').replace(/\s{2,}/g, ' ').replace(/[\s\-–:/|]+$/, '').replace(/^[\s\-–:/|]+/, '').trim();
const NOISE = /^(official|full|lyrical|lyric|video|audio|song|music|hd|new|latest|\d{4}|.*\b(official|video song|lyrical|full video|music video|audio|full song)\b.*)$/i;
const CHANNEL_WORDS = /\b(music|records|official|vevo|company|india|films|digital|topic|entertainment|studios?)\b/ig;
const multi = p => /\s(x|ft\.?|feat\.?|featuring|&|and)\s|,/i.test(p); // "A x B", "A, B", "A ft. B": looks like a list of artists

const KNOWN = [
  // Punjabi
  'Karan Aujla', 'Diljit Dosanjh', 'Sidhu Moose Wala', 'AP Dhillon', 'Guru Randhawa', 'Harrdy Sandhu', 'Jordan Sandhu', 'Amrit Maan',
  'Babbu Maan', 'Gurdas Maan', 'Ammy Virk', 'Jass Manak', 'Sharry Maan', 'Jassie Gill', 'B Praak', 'Satinder Sartaaj', 'Kulwinder Billa',
  'Gippy Grewal', 'Mankirt Aulakh', 'Parmish Verma', 'Gur Sidhu', 'Deep Jandu', 'Jazzy B', 'Millind Gaba', 'Jasmine Sandlas', 'Nimrat Khaira',
  'Sunanda Sharma', 'Afsana Khan', 'R Nait', 'Tegi Pannu', 'Gulab Sidhu', 'Bohemia', 'Shubh', 'Sukhe', 'Imran Khan', 'Ninja', 'Kaka',
  // Hindi
  'Arijit Singh', 'Atif Aslam', 'Jubin Nautiyal', 'Darshan Raval', 'Armaan Malik', 'Shreya Ghoshal', 'Sonu Nigam', 'Kumar Sanu',
  'Udit Narayan', 'Alka Yagnik', 'Lata Mangeshkar', 'Kishore Kumar', 'Mohammed Rafi', 'Asha Bhosle', 'Mohit Chauhan', 'Sunidhi Chauhan',
  'Vishal Dadlani', 'Vishal Mishra', 'Neha Kakkar', 'Tony Kakkar', 'Badshah', 'Yo Yo Honey Singh', 'Mika Singh', 'Raftaar', 'Emiway Bantai',
  'Divine', 'Krsna', 'Seedhe Maut', 'Rahat Fateh Ali Khan', 'Nusrat Fateh Ali Khan', 'Jaani', 'Sachet Tandon', 'Parampara Tandon',
  'Palak Muchhal', 'Stebin Ben', 'Tulsi Kumar', 'Dhvani Bhanushali', 'Payal Dev', 'Asees Kaur', 'Neeti Mohan', 'Benny Dayal', 'Pritam',
  'Ikka', 'KK', 'King',
  // South
  'Anirudh Ravichander', 'A R Rahman', 'Sid Sriram', 'Yuvan Shankar Raja', 'Devi Sri Prasad', 'Thaman S', 'Sri Krishna',
  // English
  'The Weeknd', 'Ariana Grande', 'Taylor Swift', 'Post Malone', 'Calvin Harris', 'Avicii', 'Marshmello', 'Dua Lipa', 'Ed Sheeran',
  'Bruno Mars', 'Kendrick Lamar', 'Drake', 'The Chainsmokers', 'Justin Bieber', 'Selena Gomez', 'Shawn Mendes', 'Coldplay', 'Maroon 5',
  'Imagine Dragons', 'Charlie Puth', 'Billie Eilish', 'Rihanna', 'Eminem', 'Travis Scott', 'David Guetta', 'Alan Walker', 'Zedd',
  'Martin Garrix', 'Tiesto', 'Lady Gaga', 'Katy Perry', 'Harry Styles', 'Doja Cat', 'Sia', 'Adele', 'Sam Smith', 'Camila Cabello'
];
const KNOWN_MAP = new Map(KNOWN.map(k => [norm(k), k]));
// names that are also ordinary words: fine for tidying a spelling, too risky for spotting inside a title
const NO_TITLE_SCAN = new Set(['King', 'Divine', 'Ninja', 'Kaka', 'Ikka', 'Shubh', 'Sukhe', 'KK', 'Sia', 'Zedd', 'Drake', 'Pritam', 'Bohemia', 'Imran Khan']);
const SCAN = KNOWN.filter(k => !NO_TITLE_SCAN.has(k)).sort((a, b) => b.length - a.length)
  .map(k => ({ k, re: new RegExp('(^|[^A-Za-z0-9])' + k.split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*') + '(?![A-Za-z0-9])', 'i') }));

// record labels and TV channels: an upload from one of these says nothing about who sings
const LABELS = new Set(['geetmp3', 'saregamamusic', 'saregamahindi', 'saregamatamil', 'saregamasongs', 'tseries', 'tseriestelugu', 'tseriesapnapunjabi',
  'speedrecords', 'sonymusicindia', 'sonymusicsouth', 'sonymusicsouthvevo', 'sonymusicindiavevo', 'zeemusiccompany', 'tips', 'tipsofficial', 'tipsmusic',
  'universalmusicindia', 'adityamusic', 'mangomusic', 'suntv', 'divomovies', 'yrfmusic', 'yrf', 'lahari', 'laharimusic', 'timesmusic', 'timesmusichindi',
  'venusworldwide', 'whiteHill', 'whitehillmusic', 'jjmusic', 'ptcpunjabi', 'ptcrecords', 'deshidjs', 'rhythmboyz']);
const isLabel = a => LABELS.has(norm(a).replace(/vevo$/, '')) || LABELS.has(norm(a));

// "TheWeeknd" -> "The Weeknd", "AviciiOfficial" -> "Avicii", "APDHILLON" -> "AP Dhillon"
function prettyArtist(a) {
  let s = a.replace(/\s*-\s*Topic\b/i, '').replace(/\s*VEVO\b/i, '').trim();
  const stripped = s.replace(/\s*official$/i, '').trim();
  if (KNOWN_MAP.has(norm(stripped))) return KNOWN_MAP.get(norm(stripped));
  const noMusic = stripped.replace(/\s+music$/i, ''); // "Eminem Music" is the same artist as "Eminem"
  if (noMusic !== stripped && KNOWN_MAP.has(norm(noMusic))) return KNOWN_MAP.get(norm(noMusic));
  if (!/\s/.test(stripped) && /[a-z][A-Z]/.test(stripped)) return stripped.replace(/([a-z])([A-Z])/g, '$1 $2');
  return s;
}

// shorten a name that is too long to read on the screen; the caller drops names that are still too long
function shorten(name) {
  if (name.length <= 45) return name;
  let n = name.split(/\s+I\s+/)[0].split(/\s+(?:ft\.?|feat\.?|featuring)\s+/i)[0].replace(/[\s\-–:,]+$/, '').trim();
  if (n.length >= 3) name = n;
  return name;
}

function splitParts(title) {
  return title.replace(/\s*[\(\[].*?[\)\]]/g, '').replace(/#\S+/g, '')
    .split(/\s*[|｜]\s*|\s[-–—]\s|\s:\s|:\s(?=[A-Z])/)
    .map(clean).filter(p => p && !NOISE.test(p));
}

// the real artist of a label upload: a known artist named anywhere in the title
function findKnown(title) {
  let best = null;
  for (const { k, re } of SCAN) {
    const m = re.exec(title);
    if (m && (!best || m.index < best.index)) best = { k, index: m.index, text: m[0].replace(/^[^A-Za-z0-9]/, '') };
  }
  return best;
}

// label uploads usually say who sings in the description: "Singer: Arijit Singh", "Vocals - ...", or just name them somewhere near the top
function artistFromDescription(desc) {
  const d = (desc || '').slice(0, 1500);
  const m = /(?:sing(?:er|ers)|vocals?|vocalists?|sung by|artists?|performed by)\s*[:\-–]\s*([^\n\r]{2,80})/i.exec(d);
  if (m) {
    const first = m[1].split(/\s*(?:,|&|\band\b|\bx\b|\bft\.?|\bfeat\.?|\||\/|;)\s*/i)[0].replace(/[^A-Za-z .'-]/g, '').trim();
    if (/^[A-Za-z][A-Za-z .'-]{2,28}$/.test(first) && first.split(/\s+/).length <= 4 && !/\b(music|records|label|presents|official|video)\b/i.test(first)) return KNOWN_MAP.get(norm(first)) || first;
  }
  const f = findKnown(d);
  return f ? f.k : null;
}

function nameArtist(title, channel, lang, desc) {
  const ch = channel.replace(/\s*-\s*Topic\b/i, '').replace(/VEVO\b/i, '').trim();
  const nch = norm(ch), core = norm(ch.replace(CHANNEL_WORDS, ''));
  const isChannel = p => { const n = norm(p); return n.length >= 3 && (n === nch || (core.length >= 3 && (n.includes(core) || core.includes(n)))); };
  const parts = splitParts(title);
  let name, artist = prettyArtist(ch); // a label keeps its name but is written with spaces ("SonyMusicIndia" -> "Sony Music India")
  if (parts.length <= 1) name = parts[0] || clean(title);
  else {
    const ai = parts.findIndex(isChannel);
    if (ai >= 0) { artist = multi(parts[ai]) ? parts[ai] : artist; name = parts.find((p, i) => i !== ai); } // a lone artist uses the channel's own spelling
    else {
      const mi = parts.findIndex((p, i) => i > 0 && multi(p)), mj = parts.findIndex(multi);
      const k = mi >= 0 ? mi : mj;
      if (k >= 0) { artist = parts[k]; name = parts.find((p, i) => i !== k); }
      else if (lang === 'english') { artist = prettyArtist(parts[0]); name = parts[1]; } // "Artist - Song"
      else name = parts[0]; // "Song | Movie": keep the channel as the artist
    }
  }
  name = name || clean(title);
  // an upload from a label: look for a known artist in the title and take them out of the song name
  if (isLabel(artist)) {
    const f = findKnown(title.replace(/#\S+/g, ''));
    if (f) {
      artist = f.k;
      const cut = name.replace(new RegExp('\\s*[-–:|,]?\\s*' + f.text.split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*') + '\\s*', 'i'), ' ').replace(/\s{2,}/g, ' ').replace(/^[\s\-–:,|]+|[\s\-–:,|]+$/g, '').trim();
      if (cut.length >= 3) name = cut;
    } else {
      const d = artistFromDescription(desc);
      if (d) artist = d;
    }
  }
  if (!isLabel(artist)) {
    if (!multi(artist)) artist = prettyArtist(artist);
    // "Pagal Shayar (Official Video) Babbu Maan": the artist's name trailing the song name is not part of the song
    const tail = new RegExp('\\s*[-–:|,]?\\s*' + artist.split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*') + '\\s*$', 'i');
    if (norm(name) !== norm(artist) && tail.test(name)) { const cut = name.replace(tail, '').trim(); if (cut.length >= 3) name = cut; }
  }
  // "3 a.m. by Eminem": the artist after "by" is not part of the song name (but "Stand By Me" stays)
  const by = /^(.{3,}?)\s+by\s+(.+)$/i.exec(name);
  if (by && (norm(by[2]).includes(norm(artist.split(',')[0])) || norm(artist).includes(norm(by[2].split(/\s+(?:ft|feat)\b/i)[0])))) name = by[1].trim();
  // "Damini 2013", "Zikar Song 2024", "Neeli Chhat Latest Punjabi Song 2024": the year and the sales words are not part of the song
  name = name.replace(/\s+(?:(?:latest|new)\s+)?(?:punjabi\s+|hindi\s+)?(?:songs?\s+)?(?:19|20)\d\d$/i, '').trim() || name;
  name = shorten(name).replace(/\s+(by|ft\.?|feat\.?|x|&)$/i, '').trim(); // "Ganpati Aarti By" lost its artist when we cut it out
  return { name: name.slice(0, 60), artist: artist.slice(0, 40), label: isLabel(artist) };
}

module.exports = { norm, clean, nameArtist, prettyArtist, isLabel };
