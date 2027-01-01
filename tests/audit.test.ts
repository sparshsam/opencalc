import { describe, expect, it } from "vitest";
import {
  calculateText,
  formatValue,
  repeatOperation,
  tokenizeText,
  type CalculateOptions,
} from "../src/engine";

/**
 * Mathematical correctness audit regressions. Every test here guards a
 * behaviour that was independently verified or corrected during the takeover
 * audit (see docs/Engine.md — "Audit findings").
 */
const options: CalculateOptions = { angleUnit: "deg", grouping: "none", decimalSeparator: "." };

function outcome(expression: string, overrides: Partial<CalculateOptions> = {}) {
  return calculateText(expression, { ...options, ...overrides });
}

function display(expression: string, overrides: Partial<CalculateOptions> = {}): string {
  const result = outcome(expression, overrides);
  if (!result.ok) throw new Error(`${expression} → ${result.error.code}: ${result.error.message}`);
  return result.formatted.display;
}

function code(expression: string, overrides: Partial<CalculateOptions> = {}): string | null {
  const result = outcome(expression, overrides);
  return result.ok ? null : result.error.code;
}

describe("audit: exact cancellation is preserved", () => {
  it("keeps honest results when exact operands cancel (regression)", () => {
    // Before the fix, the cancellation floor was applied even when both
    // operands were exact, zeroing this legitimate result.
    expect(display("1e33 + 1 - 1e33")).toBe("1");
    expect(
      display("1000000000000000000000000000000000 + 1 - 1000000000000000000000000000000000"),
    ).toBe("1");
    expect(display("1e30 + 1 - 1e30")).toBe("1");
    expect(display("1234567890123456789 + 1 - 1234567890123456789")).toBe("1");
  });

  it("still suppresses floating arithmetic noise from inexact operands", () => {
    expect(display("1 ÷ 3 × 3 - 1")).toBe("0");
    expect(display("(√2)² - 2")).toBe("0");
    expect(display("π × 2 ÷ 2 - π")).toBe("0");
    expect(display("1 ÷ 3 + 1 ÷ 3 + 1 ÷ 3 - 1")).toBe("0");
  });

  it("does not hide genuinely small results", () => {
    expect(display("1 ÷ 10^30")).toBe("1e-30");
    expect(display("0.0000001 ÷ 3")).toBe("3.33333333333333e-8");
    expect(display("sin(1e-20)")).toBe("1.74532925199433e-22");
    expect(display("1e-300 × 1e-300")).toBe("1e-600");
  });

  it("treats percentage scaling as rounded, not exact", () => {
    expect(display("200 + 10%")).toBe("220");
    expect(display("200 - 10%")).toBe("180");
    expect(display("200 × 10%")).toBe("20");
    expect(display("200 ÷ 10%")).toBe("2000");
    expect(display("100 + 10% - 10%")).toBe("99");
    expect(display("(1200 + 10%) - (1200 + 10%)")).toBe("0");
  });
});

describe("audit: notation and formatting consistency", () => {
  it("uses the typographic minus in negative scientific notation (regression)", () => {
    expect(display("-10^21")).toBe("−1e+21");
    expect(display("-10^-7")).toBe("−1e-7");
    expect(display("0 - 2^100")).toBe("−1.26765060022823e+30");
  });

  it("keeps plain text machine-readable for copying", () => {
    const result = outcome("-10^21");
    if (!result.ok) throw new Error("expected success");
    expect(result.formatted.display).toBe("−1e+21");
    expect(result.formatted.plain).toBe("-1e+21");
  });

  it("round-trips grouped and comma-decimal display text", () => {
    const comma = outcome("1234567.891", { decimalSeparator: ",", grouping: "space" });
    if (!comma.ok) throw new Error("expected success");
    expect(comma.formatted.display).toBe("1 234 567,891");
    const reparsed = calculateText(comma.formatted.display, {
      ...options,
      decimalSeparator: ",",
      grouping: "space",
    });
    expect(reparsed.ok && reparsed.formatted.display).toBe("1 234 567,891");
  });
});

describe("audit: precision and reuse", () => {
  it("reuses the full rounded 15-digit answer deliberately", () => {
    const first = outcome("2 ÷ 3");
    if (!first.ok) throw new Error("expected success");
    expect(first.formatted.display).toBe("0.666666666666667");
    // The stored answer is the 15-digit rounded value, not the 34-digit
    // internal value. This is explicit policy: what you see is what is reused.
    expect(first.formatted.plain).toBe("0.666666666666667");
  });

  it("supports copying and restoring scientific results unchanged", () => {
    const result = outcome("1 ÷ 10^30");
    if (!result.ok) throw new Error("expected success");
    const parsed = calculateText(result.formatted.plain, options);
    if (!parsed.ok) throw new Error("expected success");
    expect(parsed.formatted.display).toBe("1e-30");
  });

  it("rounds half away from zero consistently at the display boundary", () => {
    const positive = outcome("0.0000000000000005");
    const negative = outcome("-0.0000000000000005");
    if (!positive.ok || !negative.ok) throw new Error("expected success");
    expect(formatValue(positive.value).display).toBe("5e-16");
    expect(formatValue(negative.value).display).toBe("−5e-16");
    // 1.000000000000005 rounds up at 15 significant digits.
    expect(display("1.000000000000005")).toBe("1.00000000000001");
    expect(display("1.000000000000004")).toBe("1");
  });
});

describe("audit: angle conversion boundaries", () => {
  it("handles multiples of 360° exactly", () => {
    for (const angle of [360, 720, 1080, -360, 3600]) {
      expect(display(`sin(${angle})`)).toBe("0");
      expect(display(`cos(${angle})`)).toBe("1");
      expect(display(`tan(${angle})`)).toBe("0");
    }
  });

  it("reports tangent poles at every odd multiple of 90°", () => {
    for (const angle of [90, 270, 450, -90, -270, 5400 + 90]) {
      expect(code(`tan(${angle})`), `tan(${angle})`).toBe("domain");
    }
  });

  it("respects radians for inverse functions and constants", () => {
    expect(display("sin(π ÷ 6)", { angleUnit: "rad" })).toBe("0.5");
    expect(display("asin(1)", { angleUnit: "rad" })).toBe("1.5707963267949");
    expect(display("atan(1)", { angleUnit: "rad" })).toBe("0.785398163397448");
  });
});

describe("audit: domain and boundary errors", () => {
  it("rejects every non-real domain", () => {
    expect(code("√-4")).toBe("domain");
    expect(code("ln(0)")).toBe("domain");
    expect(code("log(-10)")).toBe("domain");
    expect(code("asin(1.0001)")).toBe("domain");
    expect(code("(-4)^0.5")).toBe("domain");
    expect(code("2 ʸ√ -9")).toBe("domain");
    expect(code("(-3)!")).toBe("factorial-domain");
    expect(code("1001!")).toBe("factorial-domain");
    expect(code("5 ÷ 0")).toBe("division-by-zero");
    expect(code("0⁻¹")).toBe("division-by-zero");
  });

  it("boundary values that are defined still succeed", () => {
    expect(display("√0")).toBe("0");
    expect(display("cbrt(0)")).toBe("0");
    expect(display("ln(e)")).toBe("1");
    expect(display("asin(1)")).toBe("90");
    expect(display("acos(-1)")).toBe("180");
    expect(code("(-8)^(1 ÷ 3)")).toBe("domain"); // documented: fractional exponent of negative base
    expect(display("3 ʸ√ -8")).toBe("−2");
    expect(display("2 ʸ√ 0")).toBe("0");
    expect(display("0!")).toBe("1");
    expect(display("1000!").startsWith("4.02387260077094e+2567")).toBe(true);
  });

  it("reports overflow and recoverable errors with stable codes", () => {
    expect(code("10^9e15")).toBe("too-large");
    expect(code("9^9^9")).toBe("too-large");
    expect(code("exp(2e9)")).toBe("too-large");
    expect(code("1e308 × 1e308")).toBe(null);
    expect(code("1 ÷ 0")).toBe("division-by-zero");
  });

  it("handles malformed input without evaluating anything", () => {
    expect(code("2 +")).toBe("syntax");
    expect(code("2 × ÷ 3")).toBe("syntax");
    expect(code("hello world")).toBe("syntax");
    expect(code("1;2")).toBe("syntax");
    expect(code("process.exit(1)")).toBe("syntax");
    expect(code("__import__('os')")).toBe("syntax");
    expect(code("")).toBe("empty");
  });
});

describe("audit: bounded resources", () => {
  it("rejects expressions beyond the documented limits", () => {
    expect(code("1+".repeat(400) + "1")).toBe("too-long");
    expect(code("(".repeat(80) + "1" + ")".repeat(80))).toBe("too-long");
    expect(tokenizeText("9".repeat(500)).length).toBeGreaterThan(0);
    expect(() => tokenizeText("1+".repeat(600))).toThrow();
  });

  it("completes deep but valid expressions quickly", () => {
    const started = Date.now();
    const nested = "(".repeat(60) + "1+1" + ")".repeat(60);
    expect(display(nested)).toBe("2");
    expect(display("1000!").length).toBeGreaterThan(10);
    expect(Date.now() - started).toBeLessThan(2000);
  });
});

describe("audit: repeated equals", () => {
  it("repeats without losing precision across many presses", () => {
    const atomic = outcome("√9");
    if (!atomic.ok) throw new Error("expected success");
    // No top-level binary operation: equals does nothing.
    expect(atomic.repeat).toBe(null);
    const op = outcome("3 + 0.1");
    if (!op.ok || !op.repeat) throw new Error("expected repeat");
    let value = op.value;
    let operation = op.repeat;
    for (let i = 0; i < 10; i += 1) {
      const next = repeatOperation(operation, value, options);
      if (!next.ok) throw new Error("expected success");
      value = next.value;
      operation = next.repeat ?? operation;
    }
    // 3.1 + 10 × 0.1 = 4.1 exactly in decimal arithmetic.
    expect(formatValue(value).display).toBe("4.1");
  });
});

describe("audit: keypad function scope (regression)", () => {
  it("sin pressed on the keypad takes the whole following expression", async () => {
    const { createInitialState, press, expressionText } = await import("../src/state/calculator");
    const context = {
      format: {
        angleUnit: "rad" as const,
        grouping: "none" as const,
        decimalSeparator: "." as const,
      },
    };
    const keys = [
      { kind: "function", name: "sin" } as const,
      { kind: "constant", name: "pi" } as const,
      { kind: "operator", op: "/" } as const,
      { kind: "digit", value: "2" } as const,
      { kind: "equals" } as const,
    ];
    let state = createInitialState({ angleUnit: "rad" });
    for (const key of keys) state = press(state, key, context).state;
    // Before the fix this evaluated (sin π) ÷ 2 = 0 while displaying "sin(π ÷ 2)".
    expect(expressionText(state)).toBe("sin(π ÷ 2");
    expect(state.result).toBe("1");
  });

  it("keeps a closing parenthesis key working after a function", async () => {
    const { createInitialState, press } = await import("../src/state/calculator");
    const context = {
      format: {
        angleUnit: "deg" as const,
        grouping: "none" as const,
        decimalSeparator: "." as const,
      },
    };
    const keys = [
      { kind: "function", name: "sin" } as const,
      { kind: "digit", value: "3" } as const,
      { kind: "digit", value: "0" } as const,
      { kind: "paren" } as const,
      { kind: "operator", op: "+" } as const,
      { kind: "digit", value: "1" } as const,
      { kind: "equals" } as const,
    ];
    let state = createInitialState();
    for (const key of keys) state = press(state, key, context).state;
    expect(state.result).toBe("1.5");
  });
});
