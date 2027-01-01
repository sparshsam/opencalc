import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * EXP-T3 — Motion token audit. Enforces the canonical Kovina Motion &
 * Interaction values (draft v1.3.0 §4) and proves that component CSS uses
 * token names only: no literal durations or easing curves, no scale-from-zero
 * entrances, and a real reduced-motion branch.
 */
const tokens = readFileSync("src/styles/tokens.css", "utf8");
const app = readFileSync("src/styles/app.css", "utf8");
const indexHtml = readFileSync("index.html", "utf8");

const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const appCode = stripComments(app);

describe("motion tokens", () => {
  it("declares the canonical defaults exactly once", () => {
    const expected: [string, string][] = [
      ["--motion-instant", "50ms"],
      ["--motion-press", "150ms"],
      ["--motion-fast", "180ms"],
      ["--motion-standard", "240ms"],
      ["--motion-spatial", "320ms"],
      ["--motion-expressive", "500ms"],
      ["--motion-error", "360ms"],
      ["--motion-scale-press", "0.97"],
      ["--motion-scale-enter", "0.97"],
      ["--motion-ease-enter", "cubic-bezier(0.16, 1, 0.3, 1)"],
      ["--motion-ease-exit", "cubic-bezier(0.4, 0, 1, 1)"],
      ["--motion-ease-standard", "cubic-bezier(0.2, 0, 0, 1)"],
      ["--motion-ease-press", "ease-out"],
    ];
    for (const [name, value] of expected) {
      const matches = tokens.match(new RegExp(`${name}:\\s*[^;]+;`, "g")) ?? [];
      expect(matches, `${name} declared once`).toHaveLength(1);
      expect(matches[0]).toBe(`${name}: ${value};`);
    }
  });

  it("declares no legacy motion tokens", () => {
    expect(tokens).not.toMatch(/--dur-press|--dur-panel|--ease:/);
  });
});

describe("component motion hygiene", () => {
  it("uses no literal durations or easing curves in component CSS", () => {
    expect(appCode).not.toMatch(/\d+(?:\.\d+)?m?s\b/);
    expect(appCode).not.toMatch(/cubic-bezier\(/);
    expect(appCode).not.toMatch(/\bease-in\b|\bease-in-out\b/);
  });

  it("keeps no legacy transform-based press or entrance styles", () => {
    expect(appCode).not.toMatch(/transform:\s*scale\(/);
    expect(appCode).not.toMatch(/--dur-press|--dur-panel/);
  });

  it("references only motion tokens that are declared", () => {
    const used = new Set([...appCode.matchAll(/var\((--motion-[a-z-]+)\)/g)].map((m) => m[1]));
    for (const name of used) {
      expect(tokens, `${name} must be declared`).toContain(`${name}:`);
    }
  });
});

describe("interaction defaults", () => {
  it("compresses every interactive control to 0.97 on press (EXP-MD2)", () => {
    for (const selector of [
      ".key:active",
      ".icon-button:active:not(:disabled)",
      '.mem-key:active:not([aria-disabled="true"])',
      ".text-button:active",
      ".segment:active",
      ".switch-hit:active",
      ".banner-action:active",
      ".history-action:active",
      ".history-calculation:active",
    ]) {
      const block = appCode.slice(appCode.indexOf(selector));
      expect(block.slice(0, 140), selector).toContain("scale: var(--motion-scale-press)");
    }
  });

  it("transitions presses with the press token and release easing", () => {
    expect(appCode).toContain("scale var(--motion-press) var(--motion-ease-press)");
  });

  it("enters sheets from scale 0.97 and opacity 0, never from zero (EXP-MD1)", () => {
    const keyframes = appCode.slice(appCode.indexOf("@keyframes sheet-enter"));
    expect(keyframes).toContain("opacity: 0;");
    expect(keyframes).toContain("scale: var(--motion-scale-enter);");
    expect(keyframes).not.toMatch(/scale\(\s*0\s*\)|scale:\s*0\s*;/);
    expect(appCode).toContain(
      "animation: sheet-enter var(--motion-spatial) var(--motion-ease-enter)",
    );
    expect(appCode).toContain(
      "animation: banner-enter var(--motion-standard) var(--motion-ease-enter)",
    );
  });

  it("uses the canonical 360ms error shake sequence (EXP-MD3)", () => {
    expect(appCode).toContain(
      "animation: result-shake var(--motion-error) var(--motion-ease-linear) 1;",
    );
    const shake = appCode.slice(appCode.indexOf("@keyframes result-shake"));
    const translate = shake.slice(0, shake.indexOf("}", shake.indexOf("100%")));
    for (const [percent, x] of [
      ["0%", "0"],
      ["16.67%", "-10px"],
      ["33.33%", "10px"],
      ["50%", "-6px"],
      ["66.67%", "6px"],
      ["83.33%", "-3px"],
      ["100%", "0"],
    ]) {
      expect(translate, percent).toContain(`${percent} {`);
      const block = translate.slice(translate.indexOf(`${percent} {`));
      expect(block.slice(0, 70)).toContain(`translate: ${x} 0;`);
    }
  });

  it("suppresses transitions while a theme change paints (EXP-MD7)", () => {
    expect(appCode).toMatch(
      /\.theme-switching \*,\s*\.theme-switching \*::before,\s*\.theme-switching \*::after\s*{\s*transition: none !important;\s*}/,
    );
  });
});

describe("reduced motion (EXP-MT4)", () => {
  it("removes entrances, the shake, distance and scale under reduced motion", () => {
    const reduced = appCode.slice(appCode.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toContain("animation-duration: var(--motion-instant) !important");
    expect(reduced).toContain("transition-duration: var(--motion-instant) !important");
    expect(reduced).toContain(".sheet-frame,");
    expect(reduced).toContain('.result[data-error="true"]');
    expect(reduced).toContain("animation: none !important");
    expect(reduced).toContain("scale: 1 !important");
    expect(reduced).toContain("translate: none !important");
    expect(reduced).toContain("transition: none !important");
    expect(appCode).not.toContain("0.01ms");
  });
});

describe("startup theme (no flash)", () => {
  it("loads the external startup theme script in the head before first paint", () => {
    expect(indexHtml).toContain('<script src="/theme-init.js"></script>');
    expect(indexHtml.indexOf('src="/theme-init.js"')).toBeLessThan(indexHtml.indexOf("</head>"));
    expect(indexHtml.indexOf('src="/theme-init.js"')).toBeLessThan(
      indexHtml.indexOf("/src/main.tsx"),
    );
  });
});
