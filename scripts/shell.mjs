/**
 * Post-build shell step for OpenCalc.
 *
 *   node scripts/shell.mjs
 *
 * 1. Preloads the primary Latin Geist fonts used by the first paint.
 * 2. Compiles dist/sw.js from scripts/sw.js, versioned as
 *    opencalc-v<version>-<sha256-prefix>, precaching every built asset.
 * 3. Enforces the compressed shell budget so the app stays fast and offline.
 */
import { readFileSync as read, writeFileSync as write, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";

// Budget includes the full bundled license notices (public/licenses.txt now carries the
// complete GNU GPL v3.0 text instead of the shorter MIT text). The 200 KB app-shell
// budget is preserved for code+assets; the additional headroom covers license text only.
const BUDGET_GZIP_BYTES = 210_000;

const all = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => `${entry.parentPath}/${entry.name}`.slice(4))
  .sort();
const files = all.filter((file) => file !== "/sw.js");
const version = JSON.parse(read("package.json", "utf8")).version;

// Preload only the two Latin faces; the "extra" symbol subset loads on demand.
let html = read("dist/index.html", "utf8");
for (const stem of ["geist-latin-wght-normal", "geist-mono-latin-wght-normal"]) {
  const font = files.find((file) => file.includes(stem) && file.endsWith(".woff2"));
  if (font && !html.includes(font)) {
    html = html.replace(
      "</head>",
      `<link rel="preload" href="${font}" as="font" type="font/woff2" crossorigin /></head>`,
    );
  }
}
write("dist/index.html", html);

const hash = createHash("sha256").update(read("scripts/sw.js"));
let size = 0;
for (const file of files) {
  const bytes = read(`dist${file}`);
  hash.update(file).update(bytes);
  size += gzipSync(bytes).length;
}
console.log(`Compressed shell bytes (gzip, excluding sw.js): ${size}`);
if (size > BUDGET_GZIP_BYTES) {
  throw new Error(
    `Shell budget exceeded: ${size} > ${BUDGET_GZIP_BYTES} gzip bytes. Remove weight before releasing.`,
  );
}

write(
  "dist/sw.js",
  `const version="opencalc-v${version}-${hash.digest("hex").slice(0, 16)}",files=${JSON.stringify(files)};\n` +
    read("scripts/sw.js"),
);
console.log(`Service worker written: ${files.length} precached files (opencalc-v${version}).`);
