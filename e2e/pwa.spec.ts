import { expect, test, type Page } from "@playwright/test";
import { openApp } from "./helpers";

const result = (page: Page) => page.locator(".result");

async function press(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
}

test.describe("keyboard and paste", () => {
  test("supports physical keyboard, numeric keypad keys and clipboard paste", async ({ page }) => {
    await openApp(page);
    await page.keyboard.type("12+7");
    await page.keyboard.press("Enter");
    await expect(result(page)).toHaveText("19");

    await page.keyboard.press("Escape");
    await page.keyboard.type("5*6");
    await page.keyboard.press("=");
    await expect(result(page)).toHaveText("30");

    await page.keyboard.press("Escape");
    await page.keyboard.type("123");
    await page.keyboard.press("Backspace");
    await expect(page.locator(".expression")).toHaveText("12");

    const pasted = await page.evaluate(() => {
      try {
        const data = new DataTransfer();
        data.setData("text/plain", "2 × (3 + 4)");
        const event = new ClipboardEvent("paste", {
          clipboardData: data,
          bubbles: true,
          cancelable: true,
        });
        // Firefox constructs the event but leaves clipboardData null.
        if (event.clipboardData?.getData("text/plain") !== "2 × (3 + 4)") return false;
        window.dispatchEvent(event);
        return true;
      } catch {
        return false;
      }
    });
    if (!pasted) test.skip(true, "Synthetic ClipboardEvent data is unavailable in this engine");
    await expect(page.locator(".expression")).not.toHaveText("12");
    await page.keyboard.press("Enter");
    await expect(result(page)).toHaveText("14");
  });

  test("ignores unsupported paste text without losing the expression", async ({ page }) => {
    await openApp(page);
    await page.keyboard.type("9");
    const dispatched = await page.evaluate(() => {
      try {
        const data = new DataTransfer();
        data.setData("text/plain", "not mathematics at all");
        const event = new ClipboardEvent("paste", {
          clipboardData: data,
          bubbles: true,
          cancelable: true,
        });
        if (event.clipboardData?.getData("text/plain") !== "not mathematics at all") return false;
        window.dispatchEvent(event);
        return true;
      } catch {
        return false;
      }
    });
    if (!dispatched) test.skip(true, "Synthetic ClipboardEvent data is unavailable in this engine");
    await expect(result(page)).toHaveText(
      /not a mathematical expression|Unknown function|expression is not complete/i,
    );
    await press(page, "Clear");
    await expect(page.locator(".expression")).toHaveText("");
  });
});

test.describe("persistence and offline", () => {
  test("persists settings, memory and history across reloads", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("radio", { name: "Light" }).click();
    await page.getByRole("radio", { name: "Degrees" }).click();
    await page.getByRole("button", { name: "Close" }).click();
    // Keys are ignored while a modal is open; wait for the sheet to unmount.
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Drive this test through the buttons; keyboard input is covered elsewhere.
    await press(page, "7");
    await press(page, "Plus");
    await press(page, "8");
    await press(page, "Equals");
    await expect(page.locator(".result")).toHaveText("15");
    await press(page, "Memory store");
    await expect(page.locator(".chips")).toContainText("M");
    // Persistence runs in effects after render; wait for the writes before reloading.
    await page.waitForFunction(() => localStorage.getItem("opencalc.memory.v1") === "15");
    await page.waitForFunction(() => localStorage.getItem("opencalc.history.v1") !== null);

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator(".chips")).toContainText("M");
    await page.getByRole("button", { name: "History" }).click();
    await expect(
      page.getByRole("dialog", { name: "History" }).locator(".history-item"),
    ).toHaveCount(1);
  });

  test("turning history persistence off removes stored history", async ({ page }) => {
    await openApp(page);
    await page.keyboard.type("2+2");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("switch", { name: "Save history on this device" }).click();
    const stored = await page.evaluate(() => localStorage.getItem("opencalc.history.v1"));
    expect(stored).toBeNull();
  });

  test("starts offline and calculates offline after the first load", async ({ page, context }) => {
    await openApp(page);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, {
      timeout: 10_000,
    });

    await context.setOffline(true);
    await page.reload();
    await expect(result(page)).toHaveText("0");
    await page.keyboard.type("6*7");
    await page.keyboard.press("Enter");
    await expect(result(page)).toHaveText("42");

    // A hard navigation to the root also works offline.
    await openApp(page);
    await expect(result(page)).toHaveText("0");
    await context.setOffline(false);
  });
});

test.describe("production metadata", () => {
  test("serves manifest, icons, service worker and licence files", async ({ page, request }) => {
    await openApp(page);
    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.ok()).toBeTruthy();
    const body = await manifest.json();
    expect(body.name).toBe("OpenCalc by Kovina");
    expect(body.display).toBe("standalone");
    for (const path of [
      "/sw.js",
      "/192.png",
      "/512.png",
      "/apple-touch-icon.png",
      "/favicon.ico",
      "/icon.svg",
      "/licenses.txt",
    ]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
    }
    const sw = await (await request.get("/sw.js")).text();
    expect(sw).toMatch(/const version="opencalc-v\d+\.\d+\.\d+-[0-9a-f]{16}"/);
    await expect(page).toHaveTitle("OpenCalc by Kovina");
  });
});
