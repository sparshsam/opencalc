/**
 * Display formatting. A value is rounded once to DISPLAY_PRECISION significant
 * digits (ROUND_HALF_UP), trailing zeros are trimmed, and the notation is
 * chosen by decimal exponent: fixed for −6 … 20, scientific otherwise.
 */
import {
  Decimal,
  DISPLAY_PRECISION,
  EXPONENT_NEGATIVE_LIMIT,
  EXPONENT_POSITIVE_LIMIT,
} from "./decimal";

export type Grouping = "none" | "space" | "comma";
export type DecimalSeparator = "." | ",";

export interface FormatOptions {
  grouping?: Grouping;
  decimalSeparator?: DecimalSeparator;
}

export interface FormattedNumber {
  /** Human-readable, possibly grouped, using the configured decimal separator. */
  display: string;
  /** Canonical machine-readable text (dot decimal, no grouping) for copying. */
  plain: string;
}

function trimFraction(text: string): string {
  if (!text.includes(".")) return text;
  return text.replace(/0+$/, "").replace(/\.$/, "");
}

export function roundForDisplay(value: Decimal): Decimal {
  if (value.isZero()) return new Decimal(0);
  return value.toSignificantDigits(DISPLAY_PRECISION, Decimal.ROUND_HALF_UP);
}

export function formatValue(value: Decimal, options: FormatOptions = {}): FormattedNumber {
  const rounded = roundForDisplay(value);
  if (rounded.isZero()) return { display: "0", plain: "0" };

  const exponent = rounded.e;
  if (exponent >= EXPONENT_POSITIVE_LIMIT || exponent <= EXPONENT_NEGATIVE_LIMIT) {
    const plain = rounded.toExponential();
    const [mantissa, exp] = plain.split("e");
    const displayMantissa = mantissa?.startsWith("-") ? `−${mantissa.slice(1)}` : mantissa;
    return { display: `${displayMantissa}e${exp}`, plain };
  }

  const plain = trimFraction(rounded.toFixed());
  const negative = plain.startsWith("-");
  const unsigned = negative ? plain.slice(1) : plain;
  const [integerPart = "", fractionPart] = unsigned.split(".");
  const grouping = options.grouping ?? "none";
  const groupChar = grouping === "comma" ? "," : grouping === "space" ? " " : "";
  let grouped = integerPart;
  if (groupChar) {
    grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, groupChar);
  }
  const decimalSeparator = options.decimalSeparator ?? ".";
  const display =
    (negative ? "−" : "") +
    grouped +
    (fractionPart === undefined ? "" : decimalSeparator + fractionPart);
  return { display, plain };
}
