#!/usr/bin/env node
/**
 * Short interaction recordings for design review (WebM, Chromium).
 *
 *   npm run build && npm run preview
 *   node scripts/capture-interactions.mjs [outDir] [baseURL]
 *
 * Defaults: outDir=docs/media, baseURL=http://127.0.0.1:4173/.
 * Clips: keypad and sheets, theme switching, validation feedback, reduced
 * motion. Each clip uses a fresh context at the iPhone 14 viewport.
 */
import { mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import { chromium } from "playwright";

const outDir = process.argv[2] ?? "docs/media";
const baseURL = process.argv[3] ?? "http://127.0.0.1:4173/";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();

async function record(name, reducedMotion, script) {
  const temp = `${outDir}/.tmp-${name}`;
  rmSync(temp, { recursive: true, force: true });
  mkdirSync(temp, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: temp, size: { width: 390, height: 844 } },
  });
  const page = await context.newPage();
  if (reducedMotion) await page.emulateMedia({ reducedMotion: "reduce" });
  const press = (label) => page.getByRole("button", { name: label, exact: true }).click();
  await script({ page, press });
  await page.waitForTimeout(500);
  const video = page.video();
  await context.close();
  if (!video) throw new Error(`no video for ${name}`);
  const file = await video.path();
  const target = `${outDir}/${name}.webm`;
  renameSync(file, target);
  rmSync(temp, { recursive: true, force: true });
  console.log("recorded", target);
}

async function darkTheme(page) {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("radio", { name: "Dark" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(300);
}

async function open(page) {
  await page.goto(baseURL);
  await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
}

await record("keypad-and-sheets", false, async ({ page, press }) => {
  await open(page);
  await darkTheme(page);
  for (const ch of "200") await press(ch);
  await press("Plus");
  for (const ch of "10") await press(ch);
  await press("Percent");
  await press("Equals");
  await page.waitForTimeout(350);
  await press("History");
  await page.waitForTimeout(650);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(350);
  await press("Settings");
  await page.waitForTimeout(650);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(350);
});

await record("theme-switch", false, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.waitForTimeout(500);
  await page.getByRole("radio", { name: "Dark" }).click();
  await page.waitForTimeout(500);
  await page.getByRole("radio", { name: "Light" }).click();
  await page.waitForTimeout(500);
  await page.getByRole("radio", { name: "Dark" }).click();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(400);
});

await record("error-feedback", false, async ({ page, press }) => {
  await open(page);
  await darkTheme(page);
  await press("1");
  await press("Divide");
  await press("0");
  await press("Equals");
  await page.waitForTimeout(750);
  await press("Clear");
  await press("Clear all");
  for (const ch of "4") await press(ch);
  await press("Plus");
  for (const ch of "4") await press(ch);
  await press("Equals");
  await page.waitForTimeout(450);
});

await record("reduced-motion", true, async ({ page, press }) => {
  await open(page);
  await darkTheme(page);
  for (const ch of "12") await press(ch);
  await press("Multiply");
  for (const ch of "8") await press(ch);
  await press("Equals");
  await page.waitForTimeout(350);
  await press("1");
  await press("Divide");
  await press("0");
  await press("Equals");
  await page.waitForTimeout(600);
  await press("Clear");
  await press("History");
  await page.waitForTimeout(500);
  await page.keyboard.press("Escape");
});

console.log(
  "media files:",
  readdirSync(outDir)
    .filter((f) => f.endsWith(".webm"))
    .join(", "),
);
await browser.close();
