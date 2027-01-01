#!/usr/bin/env node
/**
 * WCAG 2.2 contrast verification for the OpenCalc palette.
 *
 *   node scripts/contrast.mjs
 *
 * Reads the token blocks in src/styles/tokens.css and checks every foreground
 * / background pair the interface actually renders. Exits non-zero when a
 * pair falls below its required ratio (4.5:1 for text, 3:1 for large text and
 * interface components).
 */
import { readFileSync } from "node:fs";

const css = readFileSync("src/styles/tokens.css", "utf8");
const lightStart = css.indexOf(':root[data-theme="light"]');
const firstMedia = css.indexOf("@media", lightStart);
const darkBlock = css.slice(css.indexOf(":root {"), lightStart);
const lightBlock = css.slice(lightStart, firstMedia === -1 ? undefined : firstMedia);

function tokens(block) {
  const out = {};
  for (const match of block.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/gi))
    out[match[1]] = match[2].trim();
  return out;
}

function luminance(hex) {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function ratio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

// [foreground, background, minimum ratio, purpose]
const PAIRS = [
  ["--text", "--bg", 4.5, "primary text on canvas"],
  ["--text", "--surface", 4.5, "primary text on surface"],
  ["--text", "--key", 4.5, "digit keys"],
  ["--text", "--key-pressed", 4.5, "pressed digit keys"],
  ["--text", "--key-fn-pressed", 4.5, "pressed function keys"],
  ["--text-secondary", "--bg", 4.5, "secondary text"],
  ["--text-secondary", "--surface", 4.5, "expression line on surface"],
  ["--text-muted", "--bg", 4.5, "muted labels"],
  ["--text-muted", "--surface", 4.5, "muted labels on surface"],
  ["--accent", "--key", 4.5, "operator glyph on digit-key surface"],
  ["--accent", "--key-op", 4.5, "operator glyphs"],
  ["--accent", "--bg", 4.5, "accent text"],
  ["--accent", "--surface", 4.5, "accent text on surface"],
  ["--text-on-accent", "--key-accent", 4.5, "equals key label"],
  ["--error", "--surface", 4.5, "error message"],
  ["--error", "--bg", 4.5, "error message on canvas"],
  ["--text-secondary", "--key-fn", 4.5, "memory key labels"],
  ["--text", "--key-op", 4.5, "operator alternate labels"],
];

const baseDark = tokens(darkBlock);
const baseLight = { ...baseDark, ...tokens(lightBlock) };
if (!baseLight["--text-secondary"]) baseLight["--text-secondary"] = baseDark["--text-secondary"];

// Increased-contrast overrides (prefers-contrast: more) are checked with the
// same pairs, merged over the base palettes.
const hcStart = css.indexOf("@media (prefers-contrast: more)");
let hcDark = {};
let hcLight = {};
if (hcStart !== -1) {
  const block = css.slice(hcStart);
  const lightAt = block.indexOf(':root[data-theme="light"]');
  hcDark = tokens(block.slice(0, lightAt));
  hcLight = tokens(block.slice(lightAt));
}

let failures = 0;
for (const [name, palette] of [
  ["dark", baseDark],
  ["light", baseLight],
  ["dark · increased contrast", { ...baseDark, ...hcDark }],
  ["light · increased contrast", { ...baseLight, ...hcLight }],
]) {
  console.log(`\n${name.toUpperCase()}`);
  for (const [fg, bg, min, purpose] of PAIRS) {
    const a = palette[fg];
    const b = palette[bg];
    if (!a || !b) {
      console.log(`  skip  ${fg} on ${bg} (missing)`);
      continue;
    }
    if (!a.startsWith("#") || !b.startsWith("#")) {
      console.log(`  skip  ${fg} on ${bg} (non-hex token)`);
      continue;
    }
    const value = ratio(a, b);
    const ok = value >= min;
    if (!ok) failures += 1;
    console.log(
      `  ${ok ? "pass" : "FAIL"}  ${value.toFixed(2).padStart(5)}:1  ${fg} (${a}) on ${bg} (${b}) — ${purpose}`,
    );
  }
}
if (failures) {
  console.error(`\n${failures} contrast pair(s) below target`);
  process.exit(1);
}
console.log("\nAll contrast pairs pass.");
