import { expect, type Page } from "@playwright/test";

/** Waits until the app is mounted and all input listeners are attached. */
export async function openApp(page: Page): Promise<void> {
  await page.goto("/");
  await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
  await expect(page.locator(".app")).toBeVisible();
}
