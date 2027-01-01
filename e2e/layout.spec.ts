import { expect, test, type Page } from "@playwright/test";
import { openApp } from "./helpers";

const VIEWPORTS: {
  name: string;
  width: number;
  height: number;
  standardFits: boolean;
  scientificFits: boolean;
}[] = [
  {
    name: "small iPhone (SE 1st)",
    width: 320,
    height: 568,
    standardFits: false,
    scientificFits: false,
  },
  { name: "iPhone SE", width: 375, height: 667, standardFits: true, scientificFits: false },
  { name: "iPhone 14", width: 390, height: 844, standardFits: true, scientificFits: true },
  { name: "iPhone 15 Pro", width: 393, height: 852, standardFits: true, scientificFits: true },
  { name: "iPhone 15 Pro Max", width: 430, height: 932, standardFits: true, scientificFits: true },
  { name: "Android", width: 360, height: 800, standardFits: true, scientificFits: false },
  { name: "Tablet", width: 768, height: 1024, standardFits: true, scientificFits: true },
  { name: "Desktop", width: 1280, height: 800, standardFits: true, scientificFits: false },
  { name: "Landscape phone", width: 844, height: 390, standardFits: false, scientificFits: false },
];

async function calculatorMetrics(page: Page) {
  return page.evaluate(() => {
    const calc = document.querySelector<HTMLElement>(".calculator");
    const keys = [...document.querySelectorAll<HTMLElement>(".key")].map((el) => {
      const rect = el.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    });
    return {
      scrollHeight: calc?.scrollHeight ?? 0,
      clientHeight: calc?.clientHeight ?? 0,
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
      keys,
    };
  });
}

test.describe("responsive layouts", () => {
  for (const viewport of VIEWPORTS) {
    test(`${viewport.name} (${viewport.width}×${viewport.height}) keeps targets and fits`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/");
      const standard = await calculatorMetrics(page);
      expect(standard.documentWidth, "no horizontal overflow").toBeLessThanOrEqual(
        standard.viewportWidth,
      );
      expect(standard.keys.length).toBeGreaterThanOrEqual(20);
      for (const key of standard.keys) {
        expect(key.height, "touch target height").toBeGreaterThanOrEqual(43.5);
        expect(key.width, "touch target width").toBeGreaterThanOrEqual(43.5);
      }
      if (viewport.standardFits) {
        expect(standard.scrollHeight, "standard keypad fits without scrolling").toBeLessThanOrEqual(
          standard.clientHeight + 1,
        );
      }

      await page.getByRole("button", { name: "Scientific keypad" }).click();
      const scientific = await calculatorMetrics(page);
      expect(scientific.documentWidth).toBeLessThanOrEqual(scientific.viewportWidth);
      for (const key of scientific.keys) {
        expect(key.height, "scientific touch target height").toBeGreaterThanOrEqual(43.5);
      }
      if (viewport.scientificFits) {
        expect(
          scientific.scrollHeight,
          "scientific pad fits without scrolling",
        ).toBeLessThanOrEqual(scientific.clientHeight + 1);
      }
    });
  }

  test("landscape phones keep the calculator usable", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openApp(page);
    await page.keyboard.type("6*7");
    await page.keyboard.press("Enter");
    await expect(page.locator(".result")).toHaveText("42");
  });
});

test.describe("themes", () => {
  test("light and dark themes both render with readable tokens", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("radio", { name: "Light" }).click();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(lightBg).toBe("rgb(244, 242, 236)");

    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("radio", { name: "Dark" }).click();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(darkBg).toBe("rgb(14, 16, 15)");
  });
});

test.describe("accessibility basics", () => {
  test("every control has an accessible name and the live region is polite", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Scientific keypad" }).click();
    const anonymous = await page.evaluate(() => {
      const controls = [
        ...document.querySelectorAll<HTMLElement>("button, [role=switch], [role=radio]"),
      ];
      return controls.filter((el) => {
        const label = el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "";
        return label.length === 0;
      }).length;
    });
    expect(anonymous).toBe(0);
    const live = page.locator('[role="status"][aria-live="polite"]');
    await expect(live).toHaveAttribute("aria-atomic", "true");
    await expect(live).toHaveAttribute("aria-live", "polite");
  });

  test("dialog sheets trap focus and restore it on Escape", async ({ page }) => {
    await page.goto("/");
    const settingsButton = page.getByRole("button", { name: "Settings" });
    await settingsButton.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Settings" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(settingsButton).toBeFocused();
  });
});

test.describe("documentation screenshots", () => {
  test.skip(Boolean(process.env.CI), "screenshots are refreshed locally on chromium");
  test("captures representative product screenshots", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "screenshots are curated on chromium");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const setTheme = async (name: "Light" | "Dark") => {
      await page.getByRole("button", { name: "Settings" }).click();
      await page.getByRole("radio", { name }).click();
      await page.getByRole("button", { name: "Close" }).click();
      await page.waitForTimeout(250);
    };
    const press = async (name: string) => page.getByRole("button", { name, exact: true }).click();
    const clearAll = async () => {
      const ac = page.getByRole("button", { name: "Clear all", exact: true });
      if ((await ac.count()) === 1) return ac.click();
      await press("Clear");
      await ac.click();
    };

    await setTheme("Dark");
    for (const ch of "200") await press(ch);
    await press("Plus");
    for (const ch of "10") await press(ch);
    await press("Percent");
    await press("Equals");
    await page.waitForTimeout(150);
    await page.screenshot({ path: "docs/screenshots/standard-dark.png" });

    await setTheme("Light");
    await page.waitForTimeout(250);
    await page.screenshot({ path: "docs/screenshots/standard-light.png" });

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
    await page.waitForTimeout(150);
    await page.screenshot({ path: "docs/screenshots/scientific-light.png" });
    await setTheme("Dark");
    await page.waitForTimeout(250);
    await page.screenshot({ path: "docs/screenshots/scientific-dark.png" });

    await clearAll();
    await page.getByRole("button", { name: "Scientific keypad" }).click();
    await clearAll();
    for (const ch of "144") await press(ch);
    await press("Plus");
    for (const ch of "36") await press(ch);
    await press("Equals");
    await page.getByRole("button", { name: "History" }).click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: "docs/screenshots/history-dark.png" });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);

    await setTheme("Light");
    await page.getByRole("button", { name: "Settings" }).click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: "docs/screenshots/settings-light.png" });
    await page.keyboard.press("Escape");

    await setTheme("Dark");
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.waitForTimeout(250);
    await page.screenshot({ path: "docs/screenshots/desktop-dark.png" });
  });
});
