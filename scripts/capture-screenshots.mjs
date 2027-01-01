#!/usr/bin/env node
/**
 * Deterministic product screenshot capture for OpenCalc.
 *
 *   npm run build && npm run preview        # serve on http://127.0.0.1:4173
 *   node scripts/capture-screenshots.mjs [outDir] [baseURL]
 *
 * Defaults: outDir=docs/screenshots, baseURL=http://127.0.0.1:4173/.
 * Captures the canonical review set: standard dark/light, scientific
 * dark/light, history, settings, desktop, small iPhone and landscape.
 * Uses a fresh browser context so no stored theme or history leaks in.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const outDir = process.argv[2] ?? "docs/screenshots";
const baseURL = process.argv[3] ?? "http://127.0.0.1:4173/";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ deviceScaleFactor: 2 });
const page = await context.newPage();

async function open() {
  await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
  await page.waitForTimeout(250);
}

async function press(name) {
  await page.getByRole("button", { name, exact: true }).click();
}

async function clearAll() {
  const ac = page.getByRole("button", { name: "Clear all", exact: true });
  if ((await ac.count()) === 1) return ac.click();
  await press("Clear");
  await ac.click();
}

async function setTheme(name) {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("radio", { name }).click();
  await page.waitForTimeout(350);
}

async function closeSheet() {
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(300);
}

async function reset() {
  await page.goto(baseURL);
  await open();
}

async function shot(name) {
  await page.screenshot({ path: `${outDir}/${name}.png` });
  console.log("captured", `${outDir}/${name}.png`);
}

/* ---------- standard calculator, dark & light (iPhone 14 size) ---------- */
await page.setViewportSize({ width: 390, height: 844 });
await reset();
await setTheme("Dark");
await closeSheet();
for (const ch of "200") await press(ch);
await press("Plus");
for (const ch of "10") await press(ch);
await press("Percent");
await press("Equals");
await page.waitForTimeout(300);
await shot("standard-dark");

await setTheme("Light");
await closeSheet();
await page.waitForTimeout(200);
await shot("standard-light");

/* ---------- scientific calculator, dark & light ---------- */
await clearAll();
await page.getByRole("button", { name: "Scientific keypad" }).click();
await press("Sine");
for (const ch of "30") await press(ch);
await press("Parenthesis");
await press("Plus");
await press("Cosine");
for (const ch of "60") await press(ch);
await press("Parenthesis");
await press("Equals");
await page.waitForTimeout(300);
await shot("scientific-light");

await setTheme("Dark");
await closeSheet();
await page.waitForTimeout(200);
await shot("scientific-dark");

/* ---------- history sheet (dark) ---------- */
await clearAll();
await page.getByRole("button", { name: "Scientific keypad" }).click();
await clearAll();
for (const ch of "144") await press(ch);
await press("Plus");
for (const ch of "36") await press(ch);
await press("Equals");
await page.getByRole("button", { name: "History" }).click();
await page.waitForTimeout(450);
await shot("history-dark");
await page.keyboard.press("Escape");
await page.waitForTimeout(300);

/* ---------- settings sheet (light) — fresh page so the sheet starts at the top ---------- */
await reset();
for (const ch of "144") await press(ch);
await press("Plus");
for (const ch of "36") await press(ch);
await press("Equals");
await setTheme("Light");
// Sheets are taller than their viewport; capture the settings sheet at the top
// so the screenshot is identical regardless of focus scroll position.
await page.locator(".sheet-body").evaluate((element) => {
  element.scrollTop = 0;
});
await page.waitForTimeout(350);
await shot("settings-light");
await page.keyboard.press("Escape");
await page.waitForTimeout(300);

/* ---------- desktop frame (dark) ---------- */
await setTheme("Dark");
await closeSheet();
await page.setViewportSize({ width: 1280, height: 860 });
await page.waitForTimeout(350);
await shot("desktop-dark");

/* ---------- small iPhone (320 × 568) ---------- */
await page.setViewportSize({ width: 320, height: 568 });
await reset();
await setTheme("Dark");
await closeSheet();
for (const ch of "12") await press(ch);
await press("Multiply");
for (const ch of "8") await press(ch);
await press("Equals");
await page.waitForTimeout(300);
await shot("small-iphone-dark");

/* ---------- landscape phone (844 × 390) ---------- */
await page.setViewportSize({ width: 844, height: 390 });
await reset();
await setTheme("Dark");
await closeSheet();
for (const ch of "6") await press(ch);
await press("Multiply");
for (const ch of "7") await press(ch);
await press("Equals");
await page.waitForTimeout(300);
await shot("landscape-dark");

await browser.close();
console.log("done");
