import { expect, test, type Page } from "@playwright/test";
import { openApp } from "./helpers";

const result = (page: Page) => page.locator(".result");
const expression = (page: Page) => page.locator(".expression");

async function press(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
}

async function digits(page: Page, value: string) {
  for (const ch of value) await press(page, ch === "." ? "Decimal point" : ch);
}

/** C clears the expression first; AC (after C) clears the answer as well. */
async function clearAll(page: Page) {
  const ac = page.getByRole("button", { name: "Clear all", exact: true });
  if ((await ac.count()) === 1) {
    await ac.click();
    return;
  }
  await press(page, "Clear");
  await ac.click();
}

test.describe("standard calculator", () => {
  test("evaluates arithmetic, decimal precision and typographic operators", async ({ page }) => {
    await openApp(page);
    await expect(result(page)).toHaveText("0");

    await digits(page, "0.1");
    await press(page, "Plus");
    await digits(page, "0.2");
    await expect(result(page)).toHaveText("0.3");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("0.3");
    await expect(expression(page)).toHaveText(/0\.1 \+ 0\.2/);

    await clearAll(page);
    await digits(page, "2");
    await press(page, "Multiply");
    await digits(page, "3");
    await press(page, "Minus");
    await digits(page, "4");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("2");
  });

  test("applies contextual percentages", async ({ page }) => {
    await openApp(page);
    await digits(page, "200");
    await press(page, "Plus");
    await digits(page, "10");
    await press(page, "Percent");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("220");

    await clearAll(page);
    await digits(page, "200");
    await press(page, "Divide");
    await digits(page, "10");
    await press(page, "Percent");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("2000");
  });

  test("supports repeated equals, parentheses, sign, backspace and clear", async ({ page }) => {
    await openApp(page);
    await digits(page, "2");
    await press(page, "Plus");
    await digits(page, "3");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("5");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("8");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("11");

    await clearAll(page);
    await press(page, "Parenthesis");
    await digits(page, "2");
    await press(page, "Plus");
    await digits(page, "3");
    await press(page, "Parenthesis");
    await press(page, "Multiply");
    await digits(page, "4");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("20");

    await clearAll(page);
    await digits(page, "123");
    await press(page, "Backspace");
    await expect(expression(page)).toHaveText("12");
    await digits(page, "5");
    await press(page, "Toggle sign");
    await expect(expression(page)).toHaveText("−125");
    await press(page, "Clear");
    await expect(expression(page)).toHaveText("");
    await expect(result(page)).toHaveText("0");
  });

  test("shows understandable errors and recovers cleanly", async ({ page }) => {
    await openApp(page);
    await digits(page, "1");
    await press(page, "Divide");
    await digits(page, "0");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("Cannot divide by zero.");
    await expect(result(page)).toHaveAttribute("data-error", "true");

    await press(page, "Clear");
    await expect(expression(page)).toHaveText("");
    await digits(page, "4");
    await press(page, "Plus");
    await digits(page, "4");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("8");
  });

  test("shows a live preview while typing and scales long results", async ({ page }) => {
    await openApp(page);
    await digits(page, "1234567890123456");
    await expect(result(page)).toHaveAttribute("data-preview", "true");
    const smallSize = await result(page).evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize),
    );
    await clearAll(page);
    await digits(page, "12");
    const largeSize = await result(page).evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize),
    );
    expect(smallSize).toBeLessThan(largeSize);
  });

  test("completes memory operations", async ({ page }) => {
    await openApp(page);
    await digits(page, "5");
    await press(page, "Memory store");
    await expect(page.locator(".chips")).toContainText("M");
    await clearAll(page);
    await digits(page, "3");
    await press(page, "Memory add");
    await clearAll(page);
    await press(page, "Memory recall");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("8");
    await clearAll(page);
    await press(page, "Memory clear");
    await expect(page.locator(".chips")).not.toContainText("M");
  });

  test("copies the result", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => undefined);
    await openApp(page);
    await digits(page, "2");
    await press(page, "Plus");
    await digits(page, "3");
    await press(page, "Equals");
    await page.getByRole("button", { name: "Copy result" }).click();
    await expect(page.locator(".copied-note")).toHaveText("Copied");
  });
});

test.describe("scientific calculator", () => {
  test("is reachable in portrait and computes functions", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page);
    await page.getByRole("button", { name: "Scientific keypad" }).click();
    await expect(page.getByRole("group", { name: "Scientific functions" })).toBeVisible();

    await press(page, "Sine");
    await digits(page, "30");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("0.5");

    await clearAll(page);
    await press(page, "Square root");
    await digits(page, "144");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("12");

    await clearAll(page);
    await press(page, "Cube root");
    await digits(page, "27");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("3");

    await clearAll(page);
    await digits(page, "2");
    await press(page, "Power");
    await digits(page, "10");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("1024");

    await clearAll(page);
    await digits(page, "5");
    await press(page, "Factorial");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("120");

    await clearAll(page);
    await digits(page, "4");
    await press(page, "Reciprocal");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("0.25");

    await clearAll(page);
    await digits(page, "10");
    await press(page, "Modulo");
    await digits(page, "3");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("1");

    await clearAll(page);
    await press(page, "Absolute value");
    await digits(page, "7");
    await press(page, "Toggle sign");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("7");

    await clearAll(page);
    await digits(page, "3");
    await press(page, "Square");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("9");
  });

  test("switches angle units, second functions and scientific notation", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: "Scientific keypad" }).click();
    await expect(page.locator(".chips")).toContainText("DEG");
    await press(page, "Degrees. Switch to radians");
    await expect(page.locator(".chips")).toContainText("RAD");

    await press(page, "Sine");
    await press(page, "Pi");
    await press(page, "Divide");
    await digits(page, "2");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("1");

    await clearAll(page);
    await press(page, "Radians. Switch to degrees");
    await press(page, "Second functions");
    await press(page, "Inverse sine");
    await digits(page, "0.5");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("30");

    await clearAll(page);
    // Second layer maps exp to ×10ˣ.
    await digits(page, "2");
    await press(page, "Times ten to the power");
    await digits(page, "3");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("2000");

    await press(page, "Second functions");
    await clearAll(page);
    await press(page, "Exponential e to the power");
    await digits(page, "1");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("2.71828182845905");
  });
});

test.describe("history", () => {
  test("records, reuses, restores, deletes and clears calculations", async ({ page }) => {
    await openApp(page);
    await digits(page, "2");
    await press(page, "Plus");
    await digits(page, "3");
    await press(page, "Equals");
    await clearAll(page);
    await digits(page, "6");
    await press(page, "Multiply");
    await digits(page, "7");
    await press(page, "Equals");

    await page.getByRole("button", { name: "History" }).click();
    const dialog = page.getByRole("dialog", { name: "History" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".history-item")).toHaveCount(2);

    // Use result inserts the canonical value.
    await dialog.getByRole("button", { name: /Use result 5 from 2 \+ 3/ }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(expression(page)).toHaveText("5");

    // Restore expression replaces the expression for editing.
    await page.getByRole("button", { name: "History" }).click();
    await page.getByRole("button", { name: /Restore expression 2 \+ 3/ }).click();
    await expect(expression(page)).toHaveText("2 + 3");

    // Delete one entry.
    await page.getByRole("button", { name: "History" }).click();
    await page.getByRole("button", { name: /Delete calculation 2 \+ 3/ }).click();
    await expect(dialog.locator(".history-item")).toHaveCount(1);

    // Clear everything.
    await dialog.getByRole("button", { name: "Clear history" }).click();
    await expect(dialog.getByText("No calculations yet")).toBeVisible();
  });
});

test.describe("settings", () => {
  test("changes theme, number format, angle unit and resets", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: "Settings" }).click();
    const dialog = page.getByRole("dialog", { name: "Settings" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("radio", { name: "Light" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await dialog.getByRole("radio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await dialog.getByRole("radio", { name: "System" }).click();

    await dialog.getByRole("radio", { name: "Radians" }).click();
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(page.locator(".chips")).not.toContainText("RAD"); // standard keypad hides the chip
    await page.getByRole("button", { name: "Scientific keypad" }).click();
    await expect(page.locator(".chips")).toContainText("RAD");

    await page.getByRole("button", { name: "Settings" }).click();
    await dialog.getByRole("radio", { name: "1,5" }).click();
    await dialog.getByRole("radio", { name: "1 234" }).click();
    await dialog.getByRole("button", { name: "Close" }).click();
    await clearAll(page);
    await digits(page, "1234");
    await press(page, "Decimal point");
    await digits(page, "5");
    await press(page, "Equals");
    await expect(result(page)).toHaveText("1 234,5");

    await page.getByRole("button", { name: "Settings" }).click();
    await dialog.getByRole("button", { name: "Reset" }).click();
    await expect(dialog.getByRole("radio", { name: "Degrees" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await expect(dialog.getByRole("radio", { name: "1.5" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  test("only offers haptics where the platform supports vibration", async ({
    page,
    browserName,
  }) => {
    await openApp(page);
    const supported = await page.evaluate(() => typeof navigator.vibrate === "function");
    await page.getByRole("button", { name: "Settings" }).click();
    const dialog = page.getByRole("dialog", { name: "Settings" });
    if (supported) {
      await expect(dialog.getByRole("switch", { name: "Haptic feedback" })).toBeVisible();
    } else {
      await expect(dialog.getByRole("switch", { name: "Haptic feedback" })).toHaveCount(0);
      await expect(dialog.getByText(/does not expose vibration/i)).toBeVisible();
    }
    expect(browserName).toBeTruthy();
  });
});
