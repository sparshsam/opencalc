/**
 * OpenCalc numerical core configuration.
 *
 * All arithmetic runs on an arbitrary-precision decimal type (decimal.js).
 * JavaScript floating point is never used for user-visible results.
 *
 * Precision policy (see docs/Engine.md):
 *  - Internal working precision: 34 significant decimal digits (decimal128 scale).
 *  - Rounding: ROUND_HALF_UP for both internal and display rounding.
 *  - Display precision: 15 significant digits, trailing zeros trimmed.
 *  - Scientific notation is used when the decimal exponent is >= 21 or <= -7.
 */
import Decimal from "decimal.js";

export const INTERNAL_PRECISION = 34;
export const DISPLAY_PRECISION = 15;
export const EXPONENT_POSITIVE_LIMIT = 21;
export const EXPONENT_NEGATIVE_LIMIT = -7;

Decimal.set({
  precision: INTERNAL_PRECISION,
  rounding: Decimal.ROUND_HALF_UP,
  toExpNeg: EXPONENT_NEGATIVE_LIMIT,
  toExpPos: EXPONENT_POSITIVE_LIMIT,
});

export { Decimal };
export type { Decimal as DecimalValue };

export const ZERO = new Decimal(0);
export const ONE = new Decimal(1);
export const HUNDRED = new Decimal(100);
