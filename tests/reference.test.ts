import { describe, expect, it } from "vitest";
import { calculateText, type CalculateOptions } from "../src/engine";

/**
 * Reference values computed independently in Python (50-digit Decimal
 * arithmetic, Taylor series for trigonometric functions, Chudnovsky π) and
 * rounded to 15 significant digits the same way the engine formats. They are
 * not generated from the engine, so this suite catches systematic errors in
 * decimal.js configuration, angle conversion or display rounding.
 */
const options: CalculateOptions = { angleUnit: "deg", grouping: "none", decimalSeparator: "." };

const references: [string, string][] = [
  ["sin(30)", "0.5"],
  ["cos(30)", "0.866025403784439"],
  ["tan(30)", "0.577350269189626"],
  ["sin(45)", "0.707106781186548"],
  ["cos(45)", "0.707106781186548"],
  ["tan(45)", "1"],
  ["sin(60)", "0.866025403784439"],
  ["cos(60)", "0.5"],
  ["tan(60)", "1.73205080756888"],
  ["sin(1)", "0.0174524064372835"],
  ["cos(1)", "0.999847695156391"],
  ["tan(1)", "0.0174550649282176"],
  ["sin(15)", "0.258819045102521"],
  ["cos(15)", "0.965925826289068"],
  ["tan(15)", "0.267949192431123"],
  ["sin(120)", "0.866025403784439"],
  ["cos(120)", "−0.5"],
  ["tan(120)", "−1.73205080756888"],
  ["cos(180)", "−1"],
  ["sin(270)", "−1"],
  ["sin(0.5)", "0.00872653549837393"],
  ["cos(0.5)", "0.999961923064171"],
  ["tan(0.5)", "0.00872686779075879"],
  ["asin(0.5)", "30"],
  ["acos(0.5)", "60"],
  ["atan(0.5)", "26.565051177078"],
  ["asin(0.25)", "14.4775121859299"],
  ["acos(0.25)", "75.5224878140701"],
  ["atan(0.25)", "14.0362434679265"],
  ["asin(0.9)", "64.1580672368329"],
  ["acos(0.9)", "25.8419327631671"],
  ["atan(0.9)", "41.9872124958167"],
  ["asin(1)", "90"],
  ["acos(1)", "0"],
  ["atan(1)", "45"],
  ["ln(2)", "0.693147180559945"],
  ["log(2)", "0.301029995663981"],
  ["sqrt(2)", "1.4142135623731"],
  ["cbrt(2)", "1.25992104989487"],
  ["exp(2)", "7.38905609893065"],
  ["ln(10)", "2.30258509299405"],
  ["log(10)", "1"],
  ["sqrt(10)", "3.16227766016838"],
  ["cbrt(10)", "2.15443469003188"],
  ["exp(10)", "22026.4657948067"],
  ["ln(1000)", "6.90775527898214"],
  ["log(1000)", "3"],
  ["sqrt(1000)", "31.6227766016838"],
  ["cbrt(1000)", "10"],
  ["exp(1000)", "1.97007111401705e+434"],
  ["ln(0.5)", "−0.693147180559945"],
  ["log(0.5)", "−0.301029995663981"],
  ["sqrt(0.5)", "0.707106781186548"],
  ["cbrt(0.5)", "0.7937005259841"],
  ["exp(0.5)", "1.64872127070013"],
  ["ln(1.5)", "0.405465108108164"],
  ["log(1.5)", "0.176091259055681"],
  ["sqrt(1.5)", "1.22474487139159"],
  ["cbrt(1.5)", "1.14471424255333"],
  ["exp(1.5)", "4.48168907033806"],
  ["pi", "3.14159265358979"],
  ["e", "2.71828182845905"],
  ["1/7", "0.142857142857143"],
  ["1/3", "0.333333333333333"],
  ["30!", "2.65252859812191e+32"],
];

describe("independent reference values (15 significant digits)", () => {
  it.each(references)("%s → %s", (expression, expected) => {
    const outcome = calculateText(expression, options);
    if (!outcome.ok)
      throw new Error(`${expression} → ${outcome.error.code}: ${outcome.error.message}`);
    expect(outcome.formatted.display).toBe(expected);
  });
});

describe("exact trigonometric landmarks", () => {
  it.each([
    ["sin(0)", "0"],
    ["sin(90)", "1"],
    ["sin(180)", "0"],
    ["sin(270)", "−1"],
    ["sin(360)", "0"],
    ["cos(0)", "1"],
    ["cos(90)", "0"],
    ["cos(180)", "−1"],
    ["cos(270)", "0"],
    ["cos(360)", "1"],
    ["tan(0)", "0"],
    ["tan(180)", "0"],
    ["tan(360)", "0"],
  ])("%s → %s", (expression, expected) => {
    const outcome = calculateText(expression, options);
    if (!outcome.ok)
      throw new Error(`${expression} → ${outcome.error.code}: ${outcome.error.message}`);
    expect(outcome.formatted.display).toBe(expected);
  });

  it("returns exact zeros in radian mode", () => {
    const rad: CalculateOptions = { ...options, angleUnit: "rad" };
    for (const expression of ["sin(π)", "sin(2π)", "cos(π ÷ 2)", "tan(π)"]) {
      const outcome = calculateText(expression, rad);
      if (!outcome.ok) throw new Error(`${expression} → ${outcome.error.code}`);
      expect(outcome.formatted.display, expression).toBe("0");
    }
  });

  it("reports tangent poles as domain errors", () => {
    for (const expression of ["tan(90)", "tan(270)", "tan(-90)", "tan(450)"]) {
      const outcome = calculateText(expression, options);
      expect(outcome.ok, expression).toBe(false);
    }
  });

  it("keeps large and small reference magnitudes", () => {
    const big = calculateText("2^1000", options);
    expect(big.ok && big.formatted.display).toBe("1.07150860718627e+301");
    const fac = calculateText("30!", options);
    expect(fac.ok && fac.formatted.display).toBe("2.65252859812191e+32");
    const exact = calculateText("20!", options);
    expect(exact.ok && exact.formatted.display).toBe("2432902008176640000");
    const f1000 = calculateText("1000!", options);
    expect(f1000.ok && f1000.formatted.display.slice(0, 16)).toBe("4.02387260077094");
    expect(f1000.ok && f1000.formatted.display.slice(-6)).toBe("e+2567");
  });
});
