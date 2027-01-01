/**
 * User-facing calculation errors. Every failure mode has a stable code so the
 * interface, tests and accessibility layer can reason about it without
 * matching on prose.
 */
export type CalcErrorCode =
  | "syntax"
  | "division-by-zero"
  | "domain"
  | "factorial-domain"
  | "too-large"
  | "too-long"
  | "empty";

export class CalcError extends Error {
  readonly code: CalcErrorCode;

  constructor(code: CalcErrorCode, message: string) {
    super(message);
    this.name = "CalcError";
    this.code = code;
  }
}

export const MESSAGES = {
  empty: "Enter an expression to calculate.",
  syntax: "This expression is not complete.",
  divisionByZero: "Cannot divide by zero.",
  tooLarge: "The result is too large to display.",
  tooLong: "The expression is too long.",
  unknown: "This calculation is not defined.",
  sqrtNegative: "The square root of a negative number is not a real number.",
  logDomain: "Logarithms are defined only for positive numbers.",
  tanUndefined: "tan is undefined at this angle.",
  inverseTrigDomain: "Inverse sine and cosine accept values from −1 to 1.",
  factorialDomain: "Factorial is defined only for whole numbers from 0 to 1000.",
  evenRootNegative: "An even root of a negative number is not a real number.",
  rootIndexZero: "A root index cannot be zero.",
  negativeBaseFractionalExponent:
    "A negative number cannot be raised to a fractional power.",
  exponentTooLarge: "This exponent produces a result that is too large.",
} as const;
