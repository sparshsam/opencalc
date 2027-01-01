// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "../src/ui/App";

beforeAll(() => {
  if (typeof window.matchMedia !== "function") {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });
  }
  const proto = (window.HTMLDialogElement ?? window.HTMLElement).prototype as HTMLDialogElement & {
    showModal?: () => void;
    close?: () => void;
  };
  if (typeof proto.showModal !== "function") {
    proto.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
  }
  if (typeof proto.close !== "function") {
    proto.close = function close(this: HTMLDialogElement) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  }
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  vi.restoreAllMocks();
});

function press(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

function typeText(value: string) {
  for (const ch of value) press(ch === "." ? "Decimal point" : ch === "-" ? "Minus" : ch);
}

function resultText(container: HTMLElement): string {
  return container.querySelector(".result")?.textContent ?? "";
}

function expressionText(container: HTMLElement): string {
  return container.querySelector(".expression")?.textContent ?? "";
}

describe("calculator UI", () => {
  it("renders the keypad, display and evaluates an expression", () => {
    const { container } = render(<App />);
    expect(container.querySelectorAll(".key").length).toBeGreaterThanOrEqual(20);
    expect(resultText(container)).toBe("0");
    typeText("2");
    press("Plus");
    typeText("3");
    expect(resultText(container)).toBe("5"); // live preview
    press("Equals");
    expect(resultText(container)).toBe("5");
    expect(expressionText(container)).toBe("2 + 3");
  });

  it("supports the physical keyboard and ignores typing while a sheet is open", () => {
    const { container } = render(<App />);
    fireEvent.keyDown(window, { key: "8" });
    fireEvent.keyDown(window, { key: "*" });
    fireEvent.keyDown(window, { key: "7" });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(resultText(container)).toBe("56");

    press("Settings");
    fireEvent.keyDown(window, { key: "9" });
    expect(resultText(container)).toBe("56");
  });

  it("processes a burst of key events that arrives before a re-render", () => {
    const { container } = render(<App />);
    act(() => {
      for (const key of ["1", "2", "+", "7"]) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key }));
      }
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    });
    expect(resultText(container)).toBe("19");
  });

  it("lets a focused button keep its Enter activation", () => {
    const { container } = render(<App />);
    const seven = screen.getByRole("button", { name: "7" });
    seven.focus();
    const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    seven.dispatchEvent(event);
    // The global keydown handler must not swallow Enter for focused buttons.
    expect(event.defaultPrevented).toBe(false);
    expect(resultText(container)).toBe("0");
  });

  it("shows errors and recovers on the next input", () => {
    const { container } = render(<App />);
    typeText("1");
    press("Divide");
    typeText("0");
    press("Equals");
    expect(resultText(container)).toContain("Cannot divide by zero");
    press("Clear");
    expect(resultText(container)).toBe("0");
    typeText("2");
    press("Plus");
    typeText("2");
    press("Equals");
    expect(resultText(container)).toBe("4");
  });

  it("stores, recalls, accumulates and clears memory", () => {
    const { container } = render(<App />);
    typeText("5");
    press("Memory store");
    expect(container.querySelector(".chips")?.textContent).toContain("M");
    press("Clear");
    press("Clear all");
    typeText("3");
    press("Memory add");
    press("Clear");
    press("Clear all");
    press("Memory recall");
    press("Equals");
    expect(resultText(container)).toBe("8");
    press("Clear");
    press("Memory clear");
    expect(container.querySelector(".chips")?.textContent).not.toContain("M");
  });

  it("switches to scientific mode and evaluates functions", () => {
    const { container } = render(<App />);
    press("Scientific keypad");
    expect(screen.getByRole("group", { name: "Scientific functions" })).toBeTruthy();
    press("Sine");
    typeText("30");
    press("Equals");
    expect(resultText(container)).toBe("0.5");
    press("Clear");
    press("Clear all");
    press("Second functions");
    press("Inverse sine");
    typeText("0.5");
    press("Equals");
    expect(resultText(container)).toBe("30");
  });

  it("copies the evaluated result and reports success", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    const { container } = render(<App />);
    typeText("2");
    press("Plus");
    typeText("3");
    press("Equals");
    fireEvent.click(screen.getByRole("button", { name: "Copy result" }));
    expect(writeText).toHaveBeenCalledWith("5");
    await screen.findByText("Copied");
    expect(container.querySelector(".copied-note")?.textContent).toBe("Copied");
  });

  it("restores, reuses, deletes and clears history entries", () => {
    const { container } = render(<App />);
    typeText("6");
    press("Multiply");
    typeText("7");
    press("Equals");
    press("History");
    const dialog = screen.getByRole("dialog", { name: "History" });
    expect(within(dialog).getByText("42")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: /Restore expression 6 × 7/ }));
    expect(expressionText(container)).toBe("6 × 7");

    press("Clear");
    press("Clear all");
    press("History");
    const again = screen.getByRole("dialog", { name: "History" });
    fireEvent.click(within(again).getByRole("button", { name: /Use result 42 from 6 × 7/ }));
    expect(expressionText(container)).toBe("42");

    press("History");
    const third = screen.getByRole("dialog", { name: "History" });
    fireEvent.click(within(third).getByRole("button", { name: /Delete calculation 6 × 7/ }));
    expect(within(third).getByText("No calculations yet")).toBeTruthy();
  });

  it("persists history only when the preference is enabled", () => {
    render(<App />);
    typeText("5");
    press("Plus");
    typeText("5");
    press("Equals");
    expect(JSON.parse(localStorage.getItem("opencalc.history.v1") ?? "[]")).toHaveLength(1);

    press("Settings");
    fireEvent.click(screen.getByRole("switch", { name: "Save history on this device" }));
    expect(localStorage.getItem("opencalc.history.v1")).toBeNull();
  });

  it("applies theme, number format and angle settings and resets them", () => {
    const { container } = render(<App />);
    press("Settings");
    fireEvent.click(screen.getByRole("radio", { name: "Light" }));
    expect(document.documentElement.dataset.theme).toBe("light");
    fireEvent.click(screen.getByRole("radio", { name: "1,5" }));
    fireEvent.click(screen.getByRole("radio", { name: "1 234" }));
    press("Close");
    typeText("1234");
    press("Decimal point");
    typeText("5");
    press("Equals");
    expect(resultText(container)).toBe("1 234,5");

    press("Settings");
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByRole("radio", { name: "System" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "1.5" }).getAttribute("aria-checked")).toBe("true");
    press("Close");
    typeText("1234.5");
    press("Equals");
    expect(resultText(container)).toBe("1234.5");
  });

  it("hides the haptic toggle when the platform has no vibration API", () => {
    render(<App />);
    press("Settings");
    const dialog = screen.getByRole("dialog", { name: "Settings" });
    const vibrate = typeof navigator.vibrate === "function";
    if (vibrate) {
      expect(within(dialog).getByRole("switch", { name: "Haptic feedback" })).toBeTruthy();
    } else {
      expect(within(dialog).queryByRole("switch", { name: "Haptic feedback" })).toBeNull();
      expect(within(dialog).getByText(/does not expose vibration/i)).toBeTruthy();
    }
  });

  it("recovers from malformed stored data and falls back when storage throws", () => {
    localStorage.setItem("opencalc.settings.v1", "{not json");
    localStorage.setItem("opencalc.history.v1", JSON.stringify([{ nope: true }]));
    localStorage.setItem("opencalc.memory.v1", "not-a-number");
    const first = render(<App />);
    expect(resultText(first.container)).toBe("0");
    cleanup();

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    render(<App />);
    press("Settings");
    expect(screen.getByText(/blocking local storage/i)).toBeTruthy();
    press("Close");
    typeText("3");
    press("Plus");
    typeText("3");
    press("Equals");
    // The calculator still works with the in-memory fallback.
    expect(screen.getByRole("button", { name: "Scientific keypad" })).toBeTruthy();
  });
});

describe("design disciplines — interaction refinement", () => {
  it("suppresses transitions while a theme change paints and restores them afterwards", async () => {
    render(<App />);
    const root = document.documentElement;
    press("Settings");

    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(root.dataset.theme).toBe("dark");
    expect(root.classList.contains("theme-switching")).toBe(true);
    await waitFor(() => expect(root.classList.contains("theme-switching")).toBe(false));

    // Rapid repeated switching still settles cleanly with the last choice applied.
    fireEvent.click(screen.getByRole("radio", { name: "Light" }));
    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    fireEvent.click(screen.getByRole("radio", { name: "Light" }));
    expect(root.dataset.theme).toBe("light");
    await waitFor(() => expect(root.classList.contains("theme-switching")).toBe(false));
    expect(root.dataset.theme).toBe("light");
  });

  it("replays the validation pulse per rejected submission without corrupting state", () => {
    const { container } = render(<App />);
    typeText("1");
    press("Divide");
    typeText("0");
    press("Equals");
    const firstError = container.querySelector(".result[data-error='true']");
    expect(firstError?.textContent).toContain("Cannot divide by zero");

    // Incomplete typing is not an error state and never receives a pulse.
    press("Clear");
    typeText("2");
    press("Plus");
    expect(container.querySelector(".result[data-error='true']")).toBeNull();

    // A second rejected submission remounts the error node so the shake replays.
    press("Clear");
    typeText("1");
    press("Divide");
    typeText("0");
    press("Equals");
    const secondError = container.querySelector(".result[data-error='true']");
    expect(secondError).not.toBeNull();
    expect(secondError).not.toBe(firstError);
    expect(secondError?.textContent).toContain("Cannot divide by zero");

    // Error state is recoverable and calculations remain correct.
    press("Clear");
    typeText("4");
    press("Plus");
    typeText("4");
    press("Equals");
    expect(resultText(container)).toBe("8");
  });

  it("hides install guidance once running as an installed application (EXP-W22)", () => {
    const first = render(<App />);
    press("Settings");
    expect(screen.getByText(/Install OpenCalc|Install on iPhone/)).toBeTruthy();
    press("Close");
    first.unmount();
    cleanup();

    const original = window.matchMedia;
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query.includes("display-mode: standalone"),
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }));
    try {
      render(<App />);
      press("Settings");
      expect(screen.queryByText(/Install OpenCalc|Install on iPhone/)).toBeNull();
    } finally {
      window.matchMedia = original;
    }
  });
});
