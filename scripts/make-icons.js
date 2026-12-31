// Generates the app icons (PNG) with no dependencies: node scripts/make-icons.js
const fs = require('fs'), zlib = require('zlib'), path = require('path');

function crc32(buf) {
  let c, crc = ~0;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return ~crc >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel(x / size, y / size);
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))
  ]);
}

// Yellow tile with five black equalizer bars; full-bleed so it also works as a maskable icon.
const BARS = [0.30, 0.52, 0.72, 0.46, 0.26];
function pixel(u, v) {
  const Y = [255, 229, 0, 255], K = [8, 6, 12, 255], P = [255, 46, 147, 255];
  const left = 0.20, w = 0.10, gap = 0.04;
  for (let i = 0; i < BARS.length; i++) {
    const x0 = left + i * (w + gap), h = BARS[i], y1 = 0.78, y0 = y1 - h;
    if (u >= x0 && u <= x0 + w && v >= y0 && v <= y1) return i === 2 ? P : K;
  }
  return Y;
}

const out = path.join(__dirname, '..', 'web', 'icons');
fs.mkdirSync(out, { recursive: true });
for (const s of [192, 512]) fs.writeFileSync(path.join(out, `icon-${s}.png`), png(s, pixel));
// Desktop installers use the 512 icon as well.
fs.mkdirSync(path.join(__dirname, '..', 'desktop', 'build'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'desktop', 'build', 'icon.png'), png(512, pixel));
console.log('icons written');
