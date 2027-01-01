import { expect, test, type Page } from "@playwright/test";
import { openApp } from "./helpers";

/**
 * Kovina Motion / Material / Touch / Sound / Access behaviour, exercised in
 * real browser engines against the production build.
 */

async function press(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
}

/** Individual `scale` computed style: "none" or "" means 1. */
async function computedScale(locator: ReturnType<Page["locator"]>): Promise<number> {
  return locator.evaluate((element) => {
    const raw = getComputedStyle(element).scale;
    return raw === "none" || raw === "" ? 1 : Number.parseFloat(raw);
  });
}

test.describe("Kovina Motion and Touch", () => {
  test("press feedback begins on contact and compresses to 0.97", async ({ page }) => {
    await openApp(page);
    const key = page.getByRole("button", { name: "7", exact: true });
    const box = await key.boundingBox();
    if (!box) throw new Error("key has no box");
    const resting = await key.evaluate((element) => getComputedStyle(element).backgroundColor);

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    // The button is still held: any compression proves feedback starts on
    // contact rather than on release. Poll so slow CI frames cannot race the
    // first sampled frame.
    await expect
      .poll(() => computedScale(key), { timeout: 1000, message: "compression starts on contact" })
      .toBeLessThan(0.999);
    await expect
      .poll(() => computedScale(key), { timeout: 1000, message: "settles at 0.97" })
      .toBeCloseTo(0.97, 2);
    const pressed = await key.evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(pressed, "pressed surface state").not.toBe(resting);

    await page.mouse.up();
    await expect
      .poll(() => computedScale(key), { timeout: 1000, message: "releases to full scale" })
      .toBeCloseTo(1, 2);
    await expect(page.locator(".result")).toHaveText("7");
  });

  test("rapid presses never lose input and motion never blocks mathematics", async ({ page }) => {
    await openApp(page);
    for (const name of ["9", "9", "Plus", "1", "Equals"]) await press(page, name);
    await expect(page.locator(".result")).toHaveText("100");

    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.keyboard.type("123456789+1");
    await page.keyboard.press("Enter");
    await expect(page.locator(".result")).toHaveText("123456790");
  });

  test("sheets and errors animate with the canonical vocabulary", async ({ page }) => {
    await openApp(page);
    await press(page, "History");
    await expect(page.getByRole("dialog", { name: "History" })).toBeVisible();
    const sheetAnimation = await page
      .locator(".sheet-frame")
      .evaluate((element) => getComputedStyle(element).animationName);
    expect(sheetAnimation).toBe("sheet-enter");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Incomplete typing never shows or shakes an error state.
    await page.keyboard.type("2+");
    await expect(page.locator(".result[data-error='true']")).toHaveCount(0);

    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.keyboard.type("1/0");
    await page.keyboard.press("Enter");
    const error = page.locator(".result[data-error='true']");
    await expect(error).toContainText("Cannot divide by zero");
    const animation = await error.evaluate((element) => {
      const style = getComputedStyle(element);
      return { name: style.animationName, duration: style.animationDuration };
    });
    expect(animation.name).toBe("result-shake");
    expect(animation.duration).toBe("0.36s");

    // The error recovers cleanly and maths is unaffected.
    await page.keyboard.press("Escape");
    await page.keyboard.type("4+4");
    await page.keyboard.press("Enter");
    await expect(page.locator(".result")).toHaveText("8");
  });

  test("reduced motion removes entrances, shake and press scale but keeps feedback", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openApp(page);

    await press(page, "History");
    await expect(page.getByRole("dialog", { name: "History" })).toBeVisible();
    const sheetAnimation = await page
      .locator(".sheet-frame")
      .evaluate((element) => getComputedStyle(element).animationName);
    expect(sheetAnimation).toBe("none");
    await page.keyboard.press("Escape");

    const key = page.getByRole("button", { name: "7", exact: true });
    const box = await key.boundingBox();
    if (!box) throw new Error("key has no box");
    const resting = await key.evaluate((element) => getComputedStyle(element).backgroundColor);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(180);
    expect(await computedScale(key), "no scale movement under reduced motion").toBeCloseTo(1, 2);
    const pressed = await key.evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(pressed, "pressed colour state remains as non-motion feedback").not.toBe(resting);
    await page.mouse.up();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    await page.keyboard.type("1/0");
    await page.keyboard.press("Enter");
    const error = page.locator(".result[data-error='true']");
    await expect(error).toContainText("Cannot divide by zero");
    const errorAnimation = await error.evaluate(
      (element) => getComputedStyle(element).animationName,
    );
    expect(errorAnimation).toBe("none");
    const translate = await error.evaluate((element) => getComputedStyle(element).translate);
    expect(translate === "none" || translate === "").toBe(true);

    await page.keyboard.press("Escape");
    await page.keyboard.type("4+4");
    await page.keyboard.press("Enter");
    await expect(page.locator(".result")).toHaveText("8");

    // Leaving reduced motion restores the standard vocabulary.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await press(page, "History");
    await expect(page.getByRole("dialog", { name: "History" })).toBeVisible();
    expect(
      await page
        .locator(".sheet-frame")
        .evaluate((element) => getComputedStyle(element).animationName),
    ).toBe("sheet-enter");
  });
});

test.describe("Kovina theme switching", () => {
  test("suppresses transitions during the change and restores them afterwards", async ({
    page,
  }) => {
    await openApp(page);
    await press(page, "Settings");
    await page.getByRole("radio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.waitForFunction(
      () =>
        !document.documentElement.classList.contains("theme-switching") &&
        document.documentElement.dataset.theme === "dark",
    );

    // Rapid repeated switching settles with the last choice and no stuck class.
    for (const name of ["Light", "Dark", "Light", "System", "Light"]) {
      await page.getByRole("radio", { name }).click();
    }
    await page.waitForFunction(
      () =>
        !document.documentElement.classList.contains("theme-switching") &&
        document.documentElement.dataset.theme === "light",
    );

    await press(page, "Close");
    const transition = await page
      .locator(".key")
      .first()
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return { property: style.transitionProperty, duration: style.transitionDuration };
      });
    expect(transition.property).toContain("scale");
    expect(transition.duration).toContain("0.15s");

    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(
      await page.evaluate(() => document.documentElement.classList.contains("theme-switching")),
    ).toBe(false);
  });

  test("applies the stored theme before the app bundle loads (no startup flash)", async ({
    page,
  }) => {
    await page.route(/\/assets\/index-.*\.js$/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      await route.continue();
    });
    await page.addInitScript(() => {
      localStorage.setItem("opencalc.settings.v1", JSON.stringify({ theme: "light" }));
    });
    await page.goto("/", { waitUntil: "commit" });
    await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
    // The app bundle is still delayed, so the theme came from theme-init.js.
    expect(await page.locator(".app").count()).toBe(0);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await expect(page.locator(".app")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.unroute(/\/assets\/index-.*\.js$/);
  });
});

test.describe("Kovina Sound", () => {
  test("never autoplays and unlocks only after the person opts in", async ({ page }) => {
    await page.addInitScript(() => {
      const holder = window as unknown as {
        AudioContext?: typeof AudioContext;
        webkitAudioContext?: typeof AudioContext;
        __audioContexts?: number;
      };
      const Native = holder.AudioContext ?? holder.webkitAudioContext;
      holder.__audioContexts = 0;
      if (!Native) return;
      const Wrapped = class extends Native {
        constructor(...args: ConstructorParameters<typeof AudioContext>) {
          super(...args);
          holder.__audioContexts = (holder.__audioContexts ?? 0) + 1;
        }
      };
      holder.AudioContext = Wrapped;
    });
    await openApp(page);

    await page.keyboard.type("12+3");
    await page.keyboard.press("Enter");
    await expect(page.locator(".result")).toHaveText("15");
    expect(
      await page.evaluate(
        () => (window as unknown as { __audioContexts?: number }).__audioContexts,
      ),
    ).toBe(0);

    await press(page, "Settings");
    await page.getByRole("switch", { name: "Key sounds" }).click();
    await press(page, "Close");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await press(page, "7");
    await press(page, "8");
    await press(page, "9");
    expect(
      await page.evaluate(
        () => (window as unknown as { __audioContexts?: number }).__audioContexts,
      ),
    ).toBe(1);
  });
});
