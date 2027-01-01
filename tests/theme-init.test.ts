import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

/**
 * Startup theme script executed before first paint. It must resolve the stored
 * preference (or the system preference) without waiting for the React bundle,
 * and must never throw when storage is unavailable or malformed.
 */
const source = readFileSync("public/theme-init.js", "utf8");

function run(options: { stored?: string | null; systemLight?: boolean; storageThrows?: boolean }) {
  const dataset: Record<string, string> = {};
  const meta = {
    content: "#0e100f",
    setAttribute(name: string, value: string) {
      if (name === "content") this.content = value;
    },
  };
  const localStorage = {
    getItem(key: string) {
      if (options.storageThrows) throw new Error("blocked");
      return key === "opencalc.settings.v1" ? (options.stored ?? null) : null;
    },
  };
  const window = {
    matchMedia(query: string) {
      return {
        matches: query.includes("prefers-color-scheme: light") && Boolean(options.systemLight),
      };
    },
  };
  const document = {
    documentElement: { dataset },
    querySelector(selector: string) {
      return selector.includes('name="theme-color"') ? meta : null;
    },
  };
  runInNewContext(source, { window, document, localStorage });
  return { dataset, meta };
}

describe("startup theme script", () => {
  it("applies a stored light or dark preference before the app loads", () => {
    const light = run({ stored: JSON.stringify({ theme: "light" }), systemLight: false });
    expect(light.dataset.theme).toBe("light");
    expect(light.meta.content).toBe("#f4f2ec");

    const dark = run({ stored: JSON.stringify({ theme: "dark" }), systemLight: true });
    expect(dark.dataset.theme).toBe("dark");
    expect(dark.meta.content).toBe("#0e100f");
  });

  it("follows the system preference when the stored theme is system or absent", () => {
    expect(
      run({ stored: JSON.stringify({ theme: "system" }), systemLight: true }).dataset.theme,
    ).toBe("light");
    expect(
      run({ stored: JSON.stringify({ theme: "system" }), systemLight: false }).dataset.theme,
    ).toBe("dark");
    expect(run({ stored: null, systemLight: true }).dataset.theme).toBe("light");
    expect(run({ stored: null, systemLight: false }).dataset.theme).toBe("dark");
  });

  it("falls back to the system preference when storage is malformed, blocked or unknown", () => {
    expect(run({ stored: "{not json", systemLight: true }).dataset.theme).toBe("light");
    expect(run({ stored: "{not json", systemLight: false }).dataset.theme).toBe("dark");
    expect(
      run({ stored: JSON.stringify({ theme: "sepia" }), systemLight: true }).dataset.theme,
    ).toBe("light");
    expect(
      run({ stored: JSON.stringify({ theme: "light" }), storageThrows: true, systemLight: true })
        .dataset.theme,
    ).toBe("light");
    expect(
      run({ stored: JSON.stringify({ theme: "light" }), storageThrows: true, systemLight: false })
        .dataset.theme,
    ).toBe("dark");
  });
});
