import { describe, expect, it } from "vitest";
import { calculateText, calculateTokens, tokenizeText, type CalculateOptions } from "../src/engine";

const options: CalculateOptions = { angleUnit: "deg", grouping: "none", decimalSeparator: "." };

function value(expression: string, overrides: Partial<CalculateOptions> = {}): string {
  const outcome = calculateText(expression, { ...options, ...overrides });
  if (!outcome.ok)
    throw new Error(`${expression} → ${outcome.error.code}: ${outcome.error.message}`);
  return outcome.formatted.display;
}

function plain(expression: string, overrides: Partial<CalculateOptions> = {}): string {
  const outcome = calculateText(expression, { ...options, ...overrides });
  if (!outcome.ok)
    throw new Error(`${expression} → ${outcome.error.code}: ${outcome.error.message}`);
  return outcome.formatted.plain;
}

function errorCode(expression: string, overrides: Partial<CalculateOptions> = {}): string | null {
  const outcome = calculateText(expression, { ...options, ...overrides });
  return outcome.ok ? null : outcome.error.code;
}

describe("decimal arithmetic", () => {
  it("keeps exact decimal sums", () => {
    expect(value("0.1 + 0.2")).toBe("0.3");
    expect(value("0.1 + 0.7")).toBe("0.8");
    expect(value("1.005 - 0.005")).toBe("1");
    expect(value("1.1 × 1.1")).toBe("1.21");
    expect(value("0.3 ÷ 0.1")).toBe("3");
    expect(value("999999999999999999999999999999 + 1")).toBe("1e+30");
  });

  it("does not suffer binary floating point artefacts", () => {
    expect(value("0.1 + 0.2 - 0.3")).toBe("0");
    expect(value("0.29 × 100")).toBe("29");
    expect(value("1.005 × 100")).toBe("100.5");
    expect(value("4.35 × 100")).toBe("435");
  });

  it("handles negative zero and signs", () => {
    expect(value("-0")).toBe("0");
    expect(value("0 × -5")).toBe("0");
    expect(value("-5 + 5")).toBe("0");
  });
});

describe("precedence and associativity", () => {
  it("applies multiplication before addition", () => {
    expect(value("2 + 3 × 4")).toBe("14");
    expect(value("2 + 3 * 4")).toBe("14");
    expect(value("10 - 6 ÷ 3")).toBe("8");
  });

  it("respects parentheses", () => {
    expect(value("(2 + 3) × 4")).toBe("20");
    expect(value("((2 + 3) × (4 - 1)) ÷ 5")).toBe("3");
    expect(value("2 × (3 + (4 × 5))")).toBe("46");
  });

  it("is left-associative for sequential subtraction and division", () => {
    expect(value("10 - 2 - 3")).toBe("5");
    expect(value("100 ÷ 5 ÷ 2")).toBe("10");
    expect(value("2 × 3 ÷ 4")).toBe("1.5");
  });

  it("is right-associative for powers and binds tighter than unary minus", () => {
    expect(value("2^3")).toBe("8");
    expect(value("2^3^2")).toBe("512");
    expect(value("-2^2")).toBe("−4");
    expect(value("2^-3")).toBe("0.125");
    expect(value("(-2)^2")).toBe("4");
  });

  it("applies modulo with multiplication precedence", () => {
    expect(value("10 mod 3")).toBe("1");
    expect(value("2 + 10 mod 4")).toBe("4");
    expect(value("2 × 10 mod 6")).toBe("2");
  });

  it("completes a missing closing parenthesis", () => {
    expect(value("(2 + 3")).toBe("5");
    expect(value("sin(30")).toBe("0.5");
  });
});

describe("percentage conventions", () => {
  it("applies contextual percentages for + and −", () => {
    expect(value("200 + 10%")).toBe("220");
    expect(value("200 - 10%")).toBe("180");
  });

  it("applies plain percentages for × and ÷", () => {
    expect(value("200 × 10%")).toBe("20");
    expect(value("200 ÷ 10%")).toBe("2000");
  });

  it("treats a bare percentage as a fraction", () => {
    expect(value("10%")).toBe("0.1");
    expect(value("50% × 80")).toBe("40");
    expect(value("10% + 5")).toBe("5.1");
  });

  it("chains contextual percentages", () => {
    expect(value("100 + 10% - 10%")).toBe("99");
    expect(value("100 + 10% + 10%")).toBe("121");
  });

  it("propagates percent through unary minus", () => {
    expect(value("200 + -10%")).toBe("180");
  });

  it("keeps parentheses meaningful", () => {
    expect(value("(200 + 10%)")).toBe("220");
    expect(value("100 + (200 + 10%)")).toBe("320");
  });
});

describe("scientific functions", () => {
  it("computes powers and roots", () => {
    expect(value("2²")).toBe("4");
    expect(value("2³")).toBe("8");
    expect(value("√144")).toBe("12");
    expect(value("∛27")).toBe("3");
    expect(value("∛-27")).toBe("−3");
    expect(value("2^0.5")).toBe("1.4142135623731");
    expect(value("3 ʸ√ 27")).toBe("3");
    expect(value("3 ʸ√ -8")).toBe("−2");
  });

  it("computes reciprocal, factorial and absolute value", () => {
    expect(value("5⁻¹")).toBe("0.2");
    expect(value("5!")).toBe("120");
    expect(value("0!")).toBe("1");
    expect(value("abs(-7)")).toBe("7");
    expect(value("abs(3 - 10)")).toBe("7");
  });

  it("computes logarithms and exponentials", () => {
    expect(value("log(1000)")).toBe("3");
    expect(value("ln(e)")).toBe("1");
    expect(value("exp(1)")).toBe("2.71828182845905");
    expect(value("e^2")).toBe("7.38905609893065");
    expect(value("10^(3)")).toBe("1000");
    expect(value("ln(exp(2))")).toBe("2");
  });

  it("computes trigonometric functions in degrees and radians", () => {
    expect(value("sin(30)")).toBe("0.5");
    expect(value("cos(60)")).toBe("0.5");
    expect(value("tan(45)")).toBe("1");
    expect(value("sin(30)", { angleUnit: "rad" })).toBe("−0.988031624092862");
    expect(value("sin(π ÷ 2)", { angleUnit: "rad" })).toBe("1");
    expect(value("cos(π)", { angleUnit: "rad" })).toBe("−1");
    expect(value("sin⁻¹(0.5)")).toBe("30");
    expect(value("cos⁻¹(0.5)")).toBe("60");
    expect(value("tan⁻¹(1)")).toBe("45");
    expect(value("asin(0.5)", { angleUnit: "rad" })).toBe("0.523598775598299");
  });

  it("uses the constants π and e with 34-digit working precision", () => {
    expect(value("π")).toBe("3.14159265358979");
    expect(value("e")).toBe("2.71828182845905");
    expect(value("2π")).toBe("6.28318530717959");
    expect(value("π × 2 ÷ 2")).toBe("3.14159265358979");
  });

  it("computes scientific notation inputs", () => {
    expect(value("1e5")).toBe("100000");
    expect(value("2.5e-3")).toBe("0.0025");
    expect(value("1e5 × 1e5")).toBe("10000000000");
    expect(value("6.022e23 × 2")).toBe("1.2044e+24");
  });
});

describe("implicit multiplication", () => {
  it("multiplies adjacent values", () => {
    expect(value("2(3 + 4)")).toBe("14");
    expect(value("(2)(3)")).toBe("6");
    expect(value("2π")).toBe("6.28318530717959");
    expect(value("2√9")).toBe("6");
    expect(value("2sin(30)")).toBe("1");
    expect(value("2³(4)")).toBe("32");
  });
});

describe("overflow, underflow and notation", () => {
  it("switches to scientific notation at the documented thresholds", () => {
    expect(value("10^20")).toBe("100000000000000000000");
    expect(value("10^21")).toBe("1e+21");
    expect(value("10^-6")).toBe("0.000001");
    expect(value("10^-7")).toBe("1e-7");
  });

  it("survives large results", () => {
    expect(value("99999999999999999^2")).toBe("1e+34");
    expect(value("2^1000")).toBe("1.07150860718627e+301");
    expect(plain("2^1000")).toBe("1.07150860718627e+301");
  });

  it("survives tiny results", () => {
    expect(value("1 ÷ 10^300")).toBe("1e-300");
    expect(value("2^-1074")).toBe("4.94065645841247e-324");
  });

  it("reports results that exceed the supported range", () => {
    expect(errorCode("10^9e15")).toBe("too-large");
  });
});

describe("precision and rounding", () => {
  it("rounds half up at 15 significant digits for display", () => {
    expect(value("1 ÷ 3")).toBe("0.333333333333333");
    expect(value("2 ÷ 3")).toBe("0.666666666666667");
    expect(value("1 ÷ 7")).toBe("0.142857142857143");
    expect(value("√2")).toBe("1.4142135623731");
  });

  it("keeps more working precision than it displays", () => {
    // (1/3) * 3 is exactly 1 at 34 working digits but would drift at 15.
    expect(value("1 ÷ 3 × 3")).toBe("1");
    expect(value("(√2)²")).toBe("2");
    expect(value("(1 ÷ 3) × 3 - 1")).toBe("0");
  });

  it("trims trailing zeros and never prints negative zero", () => {
    expect(value("1.500000")).toBe("1.5");
    expect(value("2 - 2")).toBe("0");
    expect(value("-0.0")).toBe("0");
  });
});

describe("formatting preferences", () => {
  it("groups thousands when requested", () => {
    expect(value("1234567.891", { grouping: "comma" })).toBe("1,234,567.891");
    expect(value("1234567.891", { grouping: "space" })).toBe("1 234 567.891");
    expect(value("1234567.891", { grouping: "none" })).toBe("1234567.891");
  });

  it("uses a decimal comma when requested", () => {
    expect(value("1234.5", { decimalSeparator: "," })).toBe("1234,5");
    expect(value("1234567.891", { decimalSeparator: ",", grouping: "space" })).toBe(
      "1 234 567,891",
    );
  });

  it("uses a typographic minus sign", () => {
    expect(value("-42")).toBe("−42");
    expect(plain("-42")).toBe("-42");
  });

  it("parses grouped and comma-decimal pasted text", () => {
    const outcome = calculateText("1234,5 + 0,5", {
      ...options,
      decimalSeparator: ",",
      grouping: "space",
    });
    expect(outcome.ok && outcome.formatted.display).toBe("1 235");
    const grouped = calculateText("1,234,567 + 1", { ...options, grouping: "comma" });
    expect(grouped.ok && grouped.formatted.display).toBe("1,234,568");
  });
});

describe("errors are understandable and coded", () => {
  it("reports division by zero", () => {
    expect(errorCode("1 ÷ 0")).toBe("division-by-zero");
    expect(errorCode("5 mod 0")).toBe("division-by-zero");
    expect(errorCode("0⁻¹")).toBe("division-by-zero");
    expect(errorCode("0^-1")).toBe("division-by-zero");
  });

  it("reports domain errors", () => {
    expect(errorCode("√-1")).toBe("domain");
    expect(errorCode("ln(0)")).toBe("domain");
    expect(errorCode("ln(-5)")).toBe("domain");
    expect(errorCode("log(-1)")).toBe("domain");
    expect(errorCode("tan(90)")).toBe("domain");
    expect(errorCode("asin(2)")).toBe("domain");
    expect(errorCode("acos(-2)")).toBe("domain");
    expect(errorCode("(-8)^0.5")).toBe("domain");
    expect(errorCode("2 ʸ√ -16")).toBe("domain");
    expect(errorCode("0 ʸ√ 8")).toBe("domain");
  });

  it("reports factorial domain errors", () => {
    expect(errorCode("2.5!")).toBe("factorial-domain");
    expect(errorCode("(-3)!")).toBe("factorial-domain");
    expect(errorCode("1001!")).toBe("factorial-domain");
  });

  it("reports syntax errors", () => {
    expect(errorCode("2 +")).toBe("syntax");
    expect(errorCode("2 + × 3")).toBe("syntax");
    expect(errorCode("2.3.4")).toBe("syntax");
    expect(errorCode("2)")).toBe("syntax");
    expect(errorCode("hello")).toBe("syntax");
    expect(errorCode("")).toBe("empty");
    expect(errorCode("))")).toBe("syntax");
  });

  it("rejects oversized input", () => {
    expect(errorCode("1+".repeat(400) + "1")).toBe("too-long");
    const deep = "(".repeat(80) + "1" + ")".repeat(80);
    expect(errorCode(deep)).toBe("too-long");
  });

  it("treats 0^0 as 1 and documents it", () => {
    expect(value("0^0")).toBe("1");
  });
});

describe("token stream from the keypad", () => {
  const tokens = tokenizeText("2+3×4");
  it("evaluates an editable token stream identically to text", () => {
    const outcome = calculateTokens(tokens, options);
    expect(outcome.ok && outcome.formatted.display).toBe("14");
  });

  it("exposes the top-level operation for repeated equals", () => {
    const outcome = calculateTokens(tokens, options);
    expect(outcome.ok && outcome.repeat?.op).toBe("+");
  });
});

describe("repeated equals", () => {
  it("repeats the last operation", async () => {
    const { repeatOperation } = await import("../src/engine");
    const first = calculateText("2 + 3", options);
    expect(first.ok && first.formatted.display).toBe("5");
    if (!first.ok || !first.repeat) throw new Error("expected repeat");
    const second = repeatOperation(first.repeat, first.value, options);
    expect(second.ok && second.formatted.display).toBe("8");
    if (!second.ok) throw new Error("expected repeat result");
    const third = repeatOperation(second.repeat!, second.value, options);
    expect(third.ok && third.formatted.display).toBe("11");
  });

  it("repeats the lowest-precedence operation with its full right operand", async () => {
    const { repeatOperation } = await import("../src/engine");
    const first = calculateText("2 + 3 × 4", options);
    expect(first.ok && first.formatted.display).toBe("14");
    if (!first.ok || !first.repeat) throw new Error("expected repeat");
    const second = repeatOperation(first.repeat, first.value, options);
    expect(second.ok && second.formatted.display).toBe("26");
  });

  it("repeats contextual percentages against the new left-hand side", async () => {
    const { repeatOperation } = await import("../src/engine");
    const first = calculateText("200 + 10%", options);
    expect(first.ok && first.formatted.display).toBe("220");
    if (!first.ok || !first.repeat) throw new Error("expected repeat");
    const second = repeatOperation(first.repeat, first.value, options);
    expect(second.ok && second.formatted.display).toBe("242");
  });
});
