#!/usr/bin/env node
/**
 * OpenCalc icon generator — derives every browser/PWA icon from one mark.
 *
 *   node scripts/generate-icons.js
 *   node scripts/generate-icons.js --help
 *
 * Mark: the four arithmetic operators laid out as a 2 × 2 grid on the deep
 * charcoal tile (#0e100f). Plus, minus and multiply in warm off-white
 * (#f3f5f3); equals in the restrained OpenCalc green (#37ab48). Content stays
 * inside the central safe zone so the maskable icon crops cleanly. Matches
 * public/icon.svg (viewBox 1024). Outputs: PWA 192/512, Apple touch 180/152,
 * favicon 16/32/ICO, Windows tile 150. No dependencies; requires Node 18+.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { deflateSync } from "node:zlib";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log(
    "Usage: node scripts/generate-icons.js\nGenerates OpenCalc icons from an inline vector mark. Exit 0 on success.",
  );
  process.exit(0);
}

const ROOT = process.cwd();
const SIZE = 1024;
const BG = [0x0e, 0x10, 0x0f];
const INK = [0xf3, 0xf5, 0xf3];
const ACCENT = [0x37, 0xab, 0x48];
const R = 26; // stroke half-width at 1024

/** Round-capped line segments: [x1, y1, x2, y2, colour]. */
const SEGMENTS = [
  // plus (top-left)
  [270, 370, 470, 370, INK],
  [370, 270, 370, 470, INK],
  // minus (top-right)
  [554, 370, 754, 370, INK],
  // multiply (bottom-left)
  [294, 578, 446, 730, INK],
  [294, 730, 446, 578, INK],
  // equals (bottom-right, accent)
  [554, 616, 754, 616, ACCENT],
  [554, 690, 754, 690, ACCENT],
];

function segmentDistance(px, py, [x1, y1, x2, y2]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lengthSquared));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function sample(x, y) {
  let color = BG;
  for (const [x1, y1, x2, y2, ink] of SEGMENTS) {
    const distance = segmentDistance(x, y, [x1, y1, x2, y2]);
    const alpha = Math.max(0, Math.min(1, R + 0.5 - distance));
    if (alpha > 0) {
      color = color.map((channel, index) => Math.round(channel * (1 - alpha) + ink[index] * alpha));
    }
  }
  return color;
}

function renderMaster() {
  const rgba = Buffer.alloc(SIZE * SIZE * 4);
  const s = 2;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let j = 0; j < s; j++) {
        for (let i = 0; i < s; i++) {
          const [cr, cg, cb] = sample(x + (i + 0.5) / s, y + (j + 0.5) / s);
          r += cr;
          g += cg;
          b += cb;
        }
      }
      const n = s * s;
      const o = (y * SIZE + x) * 4;
      rgba[o] = Math.round(r / n);
      rgba[o + 1] = Math.round(g / n);
      rgba[o + 2] = Math.round(b / n);
      rgba[o + 3] = 255;
    }
  }
  return rgba;
}

const MASTER = renderMaster();

function resize(size) {
  const out = Buffer.alloc(size * size * 4);
  const sub = 4;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let j = 0; j < sub; j++) {
        for (let i = 0; i < sub; i++) {
          const sx = Math.min(SIZE - 1, Math.floor(((x + (i + 0.5) / sub) * SIZE) / size));
          const sy = Math.min(SIZE - 1, Math.floor(((y + (j + 0.5) / sub) * SIZE) / size));
          const o = (sy * SIZE + sx) * 4;
          r += MASTER[o];
          g += MASTER[o + 1];
          b += MASTER[o + 2];
        }
      }
      const o = (y * size + x) * 4;
      const n = sub * sub;
      out[o] = Math.round(r / n);
      out[o + 1] = Math.round(g / n);
      out[o + 2] = Math.round(b / n);
      out[o + 3] = 255;
    }
  }
  return out;
}

// --- PNG (RGBA, 8-bit, filter 0) ---
const CRC = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typed = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc(typed));
  return Buffer.concat([length, typed, checksum]);
}
function png(size, rgba) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
function ico(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  const parts = [];
  images.forEach(({ size, data }, index) => {
    const o = 6 + index * 16;
    header[o] = size >= 256 ? 0 : size;
    header[o + 1] = size >= 256 ? 0 : size;
    header[o + 2] = 0;
    header[o + 3] = 0;
    header.writeUInt16LE(1, o + 4);
    header.writeUInt16LE(32, o + 6);
    header.writeUInt32LE(data.length, o + 8);
    header.writeUInt32LE(offset, o + 12);
    offset += data.length;
    parts.push(data);
  });
  return Buffer.concat([header, ...parts]);
}
function writeOut(rel, buf) {
  const full = join(ROOT, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, buf);
  console.log("wrote", rel, buf.length, "bytes");
}

for (const [rel, size] of [
  ["public/512.png", 512],
  ["public/192.png", 192],
  ["public/apple-touch-icon.png", 180],
  ["public/apple-touch-icon-152x152.png", 152],
  ["public/mstile-150x150.png", 150],
  ["public/favicon-32x32.png", 32],
  ["public/favicon-16x16.png", 16],
]) {
  writeOut(rel, png(size, resize(size)));
}
writeOut(
  "public/favicon.ico",
  ico([
    { size: 16, data: png(16, resize(16)) },
    { size: 32, data: png(32, resize(32)) },
  ]),
);
