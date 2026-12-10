import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, '../..');
const SRC_ICON = path.join(ROOT, 'web', 'public', 'renthub-icon.png');
const ASSETS_DIR = path.resolve(__dirname, '../assets');
const OUT_PNG = path.join(ASSETS_DIR, 'icon.png');
const OUT_ICO = path.join(ASSETS_DIR, 'icon.ico');

// Pure-Node PNG decoder (8-bit RGBA/RGB/Gray+Alpha) + bilinear resampler + PNG-in-ICO builder
const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(filePath) {
  const buf = fs.readFileSync(filePath);
  if (!buf.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error(`Not a valid PNG: ${filePath}`);
  }
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  while (pos < buf.length) {
    const length = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
    const data = buf.subarray(pos + 8, pos + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + length;
  }

  if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) {
    throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType})`);
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const decoded = Buffer.alloc(width * height * bpp);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const outStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[rowStart + x];
      const a = x >= bpp ? decoded[outStart + x - bpp] : 0;
      const b = y > 0 ? decoded[(y - 1) * stride + x] : 0;
      const c = y > 0 && x >= bpp ? decoded[(y - 1) * stride + x - bpp] : 0;
      let recon = val;
      if (filter === 1) recon = (val + a) & 0xff;
      else if (filter === 2) recon = (val + b) & 0xff;
      else if (filter === 3) recon = (val + Math.floor((a + b) / 2)) & 0xff;
      else if (filter === 4) recon = (val + paeth(a, b, c)) & 0xff;
      decoded[outStart + x] = recon;
    }
  }

  const rgba = Buffer.alloc(width * height * 4);
  if (bpp === 4) {
    decoded.copy(rgba);
  } else {
    for (let i = 0, j = 0; i < decoded.length; i += 3, j += 4) {
      rgba[j] = decoded[i];
      rgba[j + 1] = decoded[i + 1];
      rgba[j + 2] = decoded[i + 2];
      rgba[j + 3] = 255;
    }
  }
  return { width, height, rgba };
}

function fitToSquare(src, size, padRatio = 0.08) {
  const out = Buffer.alloc(size * size * 4, 0);
  const innerSize = size * (1 - padRatio * 2);
  const scale = Math.min(innerSize / src.width, innerSize / src.height);
  const targetW = src.width * scale;
  const targetH = src.height * scale;
  const offsetX = (size - targetW) / 2;
  const offsetY = (size - targetH) / 2;

  for (let dy = 0; dy < size; dy++) {
    for (let dx = 0; dx < size; dx++) {
      const sx = (dx - offsetX) / scale;
      const sy = (dy - offsetY) / scale;
      if (sx < 0 || sy < 0 || sx >= src.width - 1 || sy >= src.height - 1) continue;

      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const x1 = Math.min(x0 + 1, src.width - 1);
      const y1 = Math.min(y0 + 1, src.height - 1);
      const fx = sx - x0;
      const fy = sy - y0;

      const i00 = (y0 * src.width + x0) * 4;
      const i10 = (y0 * src.width + x1) * 4;
      const i01 = (y1 * src.width + x0) * 4;
      const i11 = (y1 * src.width + x1) * 4;

      const di = (dy * size + dx) * 4;
      for (let ch = 0; ch < 4; ch++) {
        const top = src.rgba[i00 + ch] * (1 - fx) + src.rgba[i10 + ch] * fx;
        const bot = src.rgba[i01 + ch] * (1 - fx) + src.rgba[i11 + ch] * fx;
        out[di + ch] = Math.round(top * (1 - fy) + bot * fy);
      }
    }
  }
  return out;
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter 0 (None)
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    PNG_SIG,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function encodeIco(pngFrames) {
  // ICONDIR header (6 bytes) + N * ICONDIRENTRY (16 bytes each)
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = 1 (ICO)
  header.writeUInt16LE(pngFrames.length, 4);

  const entries = [];
  let offset = 6 + pngFrames.length * 16;

  for (const { size, png } of pngFrames) {
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size; // width (0 means 256)
    entry[1] = size >= 256 ? 0 : size; // height (0 means 256)
    entry[2] = 0; // color palette count
    entry[3] = 0; // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += png.length;
  }

  return Buffer.concat([header, ...entries, ...pngFrames.map((f) => f.png)]);
}

if (!fs.existsSync(ASSETS_DIR)) fs.mkdirSync(ASSETS_DIR, { recursive: true });

const src = decodePng(SRC_ICON);
const png512 = encodePng(512, 512, fitToSquare(src, 512, 0.08));
fs.writeFileSync(OUT_PNG, png512);

const icoSizes = [16, 24, 32, 48, 64, 128, 256];
const frames = icoSizes.map((size) => ({
  size,
  png: encodePng(size, size, fitToSquare(src, size, 0.06)),
}));
fs.writeFileSync(OUT_ICO, encodeIco(frames));

console.log(`Generated icons successfully:\n - ${OUT_PNG} (${png512.length} bytes)\n - ${OUT_ICO} (${fs.statSync(OUT_ICO).size} bytes, ${icoSizes.join('/')}px)`);
