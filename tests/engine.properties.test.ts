import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { calculateText, formatValue, type CalculateOptions } from "../src/engine";
import { Decimal } from "../src/engine/decimal";

const options: CalculateOptions = { angleUnit: "deg", grouping: "none", decimalSeparator: "." };

function display(expression: string): string {
  const outcome = calculateText(expression, options);
  if (!outcome.ok) throw new Error(`${expression} → ${outcome.error.message}`);
  return outcome.formatted.display;
}

function valueOf(expression: string): Decimal {
  const outcome = calculateText(expression, options);
  if (!outcome.ok) throw new Error(`${expression} → ${outcome.error.message}`);
  return outcome.value;
}

const decimalArb = fc
  .tuple(fc.integer({ min: -9999, max: 9999 }), fc.integer({ min: -999, max: 999 }))
  .map(([whole, frac]) => `${whole}.${String(Math.abs(frac)).padStart(3, "0")}`);

describe("property: exact decimal arithmetic", () => {
  it("addition and multiplication match exact rational arithmetic", () => {
    fc.assert(
      fc.property(decimalArb, decimalArb, (a, b) => {
        const [aw = "0", af = "000"] = a.split(".");
        const [bw = "0", bf = "000"] = b.split(".");
        const scale = 1000n;
        const ai = BigInt(aw) * scale + BigInt(af) * (aw.startsWith("-") ? -1n : 1n);
        const bi = BigInt(bw) * scale + BigInt(bf) * (bw.startsWith("-") ? -1n : 1n);
        const sum = (ai + bi).toString();
        const product = (ai * bi).toString();
        const exactSum = new Decimal(sum).div(scale);
        const exactProduct = new Decimal(product).div(scale * scale);
        const sumOutcome = calculateText(`${a} + ${b}`, options);
        const productOutcome = calculateText(`${a} × ${b}`, options);
        expect(sumOutcome.ok && sumOutcome.value.equals(exactSum)).toBe(true);
        expect(productOutcome.ok && productOutcome.value.equals(exactProduct)).toBe(true);
      }),
      { numRuns: 300 },
    );
  });

  it("subtraction of a value from itself is always zero", () => {
    fc.assert(
      fc.property(decimalArb, (a) => {
        expect(display(`${a} - ${a}`)).toBe("0");
      }),
      { numRuns: 200 },
    );
  });

  it("division then multiplication returns the original value", () => {
    fc.assert(
      fc.property(
        decimalArb,
        decimalArb.filter((b) => Number(b) !== 0),
        (a, b) => {
          const roundTrip = valueOf(`(${a} ÷ ${b}) × ${b}`);
          expect(roundTrip.minus(new Decimal(a)).abs().lt(1e-12)).toBe(true);
        },
      ),
      { numRuns: 300 },
    );
  });

  it("multiplication by the reciprocal is one", () => {
    fc.assert(
      fc.property(
        decimalArb.filter((b) => Number(b) !== 0),
        (a) => {
          expect(valueOf(`${a} × (1 ÷ ${a})`).minus(1).abs().lt(1e-14)).toBe(true);
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe("property: precedence and associativity", () => {
  it("a + b × c equals a + (b × c)", () => {
    fc.assert(
      fc.property(decimalArb, decimalArb, decimalArb, (a, b, c) => {
        const flat = valueOf(`${a} + ${b} × ${c}`);
        const grouped = valueOf(`${a} + (${b} × ${c})`);
        expect(flat.equals(grouped)).toBe(true);
      }),
      { numRuns: 200 },
    );
  });

  it("a - b - c equals (a - b) - c", () => {
    fc.assert(
      fc.property(decimalArb, decimalArb, decimalArb, (a, b, c) => {
        expect(valueOf(`${a} - ${b} - ${c}`).equals(valueOf(`(${a} - ${b}) - ${c}`))).toBe(true);
      }),
      { numRuns: 200 },
    );
  });
});

describe("property: percentage identities", () => {
  it("a + b% equals a + a·b/100", () => {
    fc.assert(
      fc.property(decimalArb, fc.integer({ min: -100, max: 100 }), (a, b) => {
        const contextual = valueOf(`${a} + ${b}%`);
        const explicit = valueOf(`${a} + ${a} × ${b} ÷ 100`);
        expect(contextual.minus(explicit).abs().lt(1e-14)).toBe(true);
      }),
      { numRuns: 300 },
    );
  });

  it("a × b% equals a·b/100 and bare b% equals b/100", () => {
    fc.assert(
      fc.property(decimalArb, fc.integer({ min: -100, max: 100 }), (a, b) => {
        expect(valueOf(`${b}%`).minus(new Decimal(b).div(100)).abs().lt(1e-25)).toBe(true);
        expect(
          valueOf(`${a} × ${b}%`)
            .minus(valueOf(`${a} × ${b} ÷ 100`))
            .abs()
            .lt(1e-14),
        ).toBe(true);
      }),
      { numRuns: 200 },
    );
  });
});

describe("property: display round trip", () => {
  it("re-parsing the canonical plain text reproduces the value", () => {
    fc.assert(
      fc.property(decimalArb, (a) => {
        const outcome = calculateText(`${a} ÷ 7`, options);
        if (!outcome.ok) throw new Error("unexpected failure");
        const plain = formatValue(outcome.value, options).plain;
        const reparsed = calculateText(plain, options);
        if (!reparsed.ok) throw new Error("unexpected failure");
        expect(reparsed.value.equals(new Decimal(plain))).toBe(true);
        expect(
          formatValue(reparsed.value, options).display ===
            formatValue(outcome.value, options).display,
        ).toBe(true);
      }),
      { numRuns: 200 },
    );
  });
});
