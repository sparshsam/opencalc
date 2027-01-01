/**
 * Numerical evaluation of a parsed expression.
 *
 * Percentage semantics are contextual (consumer-calculator convention):
 *   A + B%  = A + A·B/100        A − B%  = A − A·B/100
 *   A × B%  = A · B/100          A ÷ B%  = A ÷ (B/100)
 *   B% alone or at the left of +/−/×/÷ = B/100
 *
 * The rule applies when the *right operand of a binary operator is a percent
 * value*; everything else treats percent as a plain 0.01 factor. A percent
 * value only propagates through unary minus (200 + −10% = 180).
 *
 * Rounding-noise handling: every node also carries a first-order bound on its
 * accumulated rounding error. Addition and subtraction add the precision
 * floor of the larger operand; division and transcendental functions add their
 * own. When the final magnitude is below the accumulated bound the result is
 * exactly zero — so 1 ÷ 3 × 3 − 1 is 0, while 1 ÷ 10^30 stays 1e-30. This is
 * how the engine keeps decimal arithmetic behaving the way a person expects
 * without hiding genuinely small results.
 */
import { Decimal, HUNDRED, ONE, ZERO } from "./decimal";
import { CalcError, MESSAGES } from "./errors";
import type { Node } from "./parser";
import type { BinaryOp, FnName } from "./tokens";

export type AngleUnit = "deg" | "rad";

export interface EvalOptions {
  angleUnit: AngleUnit;
}

interface Value {
  value: Decimal;
  percent: boolean;
  /** Absolute bound on accumulated rounding error. */
  error: Decimal;
}

const MAX_FACTORIAL = 1000;
const TAN_EPSILON = new Decimal("1e-25");
/** Relative rounding floor of one internal rounding step (34 digits). */
const ROUND_FLOOR = new Decimal("1e-32");
/** Relative error assigned to constants and transcendental results. */
const APPROX_FLOOR = new Decimal("1e-32");

const PI = Decimal.acos(-1);
const DEG_TO_RAD = PI.div(180);
const RAD_TO_DEG = new Decimal(180).div(PI);

function guard(value: Decimal): Decimal {
  if (value.isNaN()) throw new CalcError("domain", MESSAGES.unknown);
  if (!value.isFinite()) throw new CalcError("too-large", MESSAGES.tooLarge);
  return value;
}

export function factorial(n: Decimal): Decimal {
  if (!n.isInteger() || n.isNegative() || n.gt(MAX_FACTORIAL)) {
    throw new CalcError("factorial-domain", MESSAGES.factorialDomain);
  }
  let result = ONE;
  for (let i = 2; i <= n.toNumber(); i += 1) result = result.times(i);
  return result;
}

export function toRadians(angle: Decimal, unit: AngleUnit): Decimal {
  return unit === "deg" ? angle.times(DEG_TO_RAD) : angle;
}

export function fromRadians(angle: Decimal, unit: AngleUnit): Decimal {
  return unit === "deg" ? angle.times(RAD_TO_DEG) : angle;
}

function applyFunction(
  name: FnName,
  x: Decimal,
  xError: Decimal,
  options: EvalOptions,
): { value: Decimal; error: Decimal } {
  const unit = options.angleUnit;
  const rel = (v: Decimal) => v.abs().times(APPROX_FLOOR);
  const radians = toRadians(x, unit);
  const radiansError = unit === "deg" ? rel(radians).plus(xError.times(DEG_TO_RAD)) : xError;

  switch (name) {
    case "sin": {
      const value = guard(radians.sin());
      return { value, error: rel(value).plus(radiansError) };
    }
    case "cos": {
      const value = guard(radians.cos());
      return { value, error: rel(value).plus(radiansError) };
    }
    case "tan": {
      const cosine = radians.cos();
      if (cosine.abs().lt(TAN_EPSILON)) {
        throw new CalcError("domain", MESSAGES.tanUndefined);
      }
      const value = guard(radians.tan());
      // d(tan)/dx = 1/cos² — near a pole the argument error is amplified.
      const amplification = ONE.div(cosine.pow(2));
      return {
        value,
        error: rel(value).plus(radiansError.times(amplification)),
      };
    }
    case "asin": {
      if (x.lt(-1) || x.gt(1)) throw new CalcError("domain", MESSAGES.inverseTrigDomain);
      const value = guard(fromRadians(x.asin(), unit));
      const sensitivity = Decimal.min(ONE.div(ONE.minus(x.pow(2)).sqrt()), new Decimal(1e12));
      return {
        value,
        error: rel(value).plus(xError.times(sensitivity)).plus(rel(x).times(10)),
      };
    }
    case "acos": {
      if (x.lt(-1) || x.gt(1)) throw new CalcError("domain", MESSAGES.inverseTrigDomain);
      const value = guard(fromRadians(x.acos(), unit));
      const sensitivity = Decimal.min(ONE.div(ONE.minus(x.pow(2)).sqrt()), new Decimal(1e12));
      return {
        value,
        error: rel(value).plus(xError.times(sensitivity)).plus(rel(x).times(10)),
      };
    }
    case "atan": {
      const value = guard(fromRadians(x.atan(), unit));
      return { value, error: rel(value).plus(xError) };
    }
    case "ln": {
      if (x.lte(0)) throw new CalcError("domain", MESSAGES.logDomain);
      const value = guard(x.ln());
      return { value, error: rel(value).plus(xError.div(x.abs())) };
    }
    case "log": {
      if (x.lte(0)) throw new CalcError("domain", MESSAGES.logDomain);
      const value = guard(x.log(10));
      return { value, error: rel(value).plus(xError.div(x.abs()).times(0.5)) };
    }
    case "sqrt": {
      if (x.lt(0)) throw new CalcError("domain", MESSAGES.sqrtNegative);
      const value = guard(x.sqrt());
      const sensitivity = value.isZero() ? new Decimal("1e-100") : xError.div(value.abs().times(2));
      return { value, error: rel(value).plus(sensitivity) };
    }
    case "cbrt": {
      const value = guard(x.cbrt());
      const denominator = value.pow(2).abs().times(3);
      const sensitivity = denominator.isZero() ? new Decimal("1e-100") : xError.div(denominator);
      return { value, error: rel(value).plus(sensitivity) };
    }
    case "abs":
      return { value: x.abs(), error: xError };
    case "exp": {
      if (x.gt(1e9)) throw new CalcError("too-large", MESSAGES.tooLarge);
      const value = guard(x.exp());
      return { value, error: rel(value).plus(value.abs().times(xError)) };
    }
  }
}

function applyBinary(op: BinaryOp, left: Decimal, right: Decimal): Decimal {
  switch (op) {
    case "+":
      return guard(left.plus(right));
    case "-":
      return guard(left.minus(right));
    case "*":
      return guard(left.times(right));
    case "/":
      if (right.isZero()) throw new CalcError("division-by-zero", MESSAGES.divisionByZero);
      return guard(left.div(right));
    case "^": {
      if (left.isZero() && right.lt(0)) {
        throw new CalcError("division-by-zero", MESSAGES.divisionByZero);
      }
      if (left.isZero() && right.isZero()) return ONE;
      if (left.lt(0) && !right.isInteger()) {
        throw new CalcError("domain", MESSAGES.negativeBaseFractionalExponent);
      }
      if (left.abs().gt(1) && right.abs().gt(1e6)) {
        throw new CalcError("too-large", MESSAGES.exponentTooLarge);
      }
      return guard(left.pow(right));
    }
    case "root": {
      // left is the index, right is the radicand: left ʸ√ right
      if (left.isZero()) throw new CalcError("domain", MESSAGES.rootIndexZero);
      if (right.isZero()) {
        if (left.lt(0)) throw new CalcError("division-by-zero", MESSAGES.divisionByZero);
        return ZERO;
      }
      if (right.lt(0)) {
        const oddIndex = left.isInteger() && left.abs().mod(2).eq(1);
        if (!oddIndex) throw new CalcError("domain", MESSAGES.evenRootNegative);
        return guard(right.abs().pow(ONE.div(left)).negated());
      }
      if (left.abs().lt(1e-9)) throw new CalcError("too-large", MESSAGES.tooLarge);
      return guard(right.pow(ONE.div(left)));
    }
    case "mod":
      if (right.isZero()) throw new CalcError("division-by-zero", MESSAGES.divisionByZero);
      return guard(left.mod(right));
  }
}

function absoluteFallback(value: Decimal): Decimal {
  return value.abs().times(ROUND_FLOOR).plus(new Decimal("1e-3200"));
}

function evaluateNode(node: Node, options: EvalOptions): Value {
  switch (node.kind) {
    case "num":
      return { value: node.value, percent: false, error: ZERO };
    case "const": {
      const value = node.name === "pi" ? PI : Decimal.exp(1);
      return { value, percent: false, error: value.abs().times(APPROX_FLOOR) };
    }
    case "neg": {
      const inner = evaluateNode(node.arg, options);
      return { value: inner.value.negated(), percent: inner.percent, error: inner.error };
    }
    case "fn": {
      const arg = evaluateNode(node.arg, options);
      const { value, error } = applyFunction(node.name, arg.value, arg.error, options);
      return { value, percent: false, error };
    }
    case "postfix": {
      const inner = evaluateNode(node.arg, options);
      switch (node.op) {
        case "percent":
          return { value: inner.value, percent: true, error: inner.error };
        case "factorial": {
          const value = guard(factorial(inner.value));
          return { value, percent: false, error: absoluteFallback(value) };
        }
        case "square": {
          const value = guard(inner.value.pow(2));
          return {
            value,
            percent: false,
            error: inner.error.times(inner.value.abs()).times(2).plus(absoluteFallback(value)),
          };
        }
        case "cube": {
          const value = guard(inner.value.pow(3));
          return {
            value,
            percent: false,
            error: inner.error
              .times(inner.value.pow(2).abs())
              .times(3)
              .plus(absoluteFallback(value)),
          };
        }
        case "inverse": {
          if (inner.value.isZero())
            throw new CalcError("division-by-zero", MESSAGES.divisionByZero);
          const value = guard(ONE.div(inner.value));
          return {
            value,
            percent: false,
            error: inner.error.div(inner.value.pow(2)).plus(absoluteFallback(value)),
          };
        }
      }
      break;
    }
    case "bin": {
      const left = evaluateNode(node.left, options);
      const right = evaluateNode(node.right, options);
      const op = node.op;
      const base = left.percent ? left.value.div(HUNDRED) : left.value;
      const baseError = left.percent ? left.error.div(HUNDRED) : left.error;
      let rhs: Decimal;
      let rhsError: Decimal;
      if (right.percent) {
        const hundredth = right.value.div(HUNDRED);
        const scaled = op === "+" || op === "-" ? hundredth.times(base) : hundredth;
        rhs = scaled;
        // The percentage scaling is itself a rounded computation, so it always
        // contributes a relative floor even when its inputs are exact.
        const scalingFloor = scaled.abs().times(ROUND_FLOOR);
        rhsError =
          op === "+" || op === "-"
            ? right.error
                .div(HUNDRED)
                .times(base.abs())
                .plus(hundredth.times(baseError))
                .plus(scalingFloor)
            : right.error.div(HUNDRED).plus(scalingFloor);
      } else {
        rhs = right.value;
        rhsError = right.error;
      }
      const value = applyBinary(op, base, rhs);
      let error: Decimal;
      switch (op) {
        case "+":
        case "-": {
          // Exact operands whose sum or difference needs no rounding carry no
          // error at all: 1e33 + 1 − 1e33 is exactly 1. Only when the
          // operation actually rounded do we apply the cancellation floor.
          const exact =
            baseError.isZero() &&
            rhsError.isZero() &&
            (op === "+"
              ? value.minus(base).equals(rhs) && value.minus(rhs).equals(base)
              : base.minus(value).equals(rhs) && value.plus(rhs).equals(base));
          if (exact) {
            error = ZERO;
          } else {
            const cancellationFloor = Decimal.max(base.abs(), rhs.abs()).times(ROUND_FLOOR);
            error = baseError.plus(rhsError).plus(cancellationFloor);
          }
          break;
        }
        case "*":
          error = baseError
            .times(rhs.abs())
            .plus(rhsError.times(base.abs()))
            .plus(absoluteFallback(value));
          break;
        case "/":
          error = baseError
            .div(rhs.abs())
            .plus(rhsError.times(base.abs()).div(rhs.abs().pow(2)))
            .plus(absoluteFallback(value));
          break;
        case "mod":
          error = baseError.plus(rhsError).plus(absoluteFallback(value));
          break;
        case "^":
        case "root":
          // Approximate for fractional powers; exact integer powers also carry
          // a small relative floor from the repeated multiplication.
          error = absoluteFallback(value).times(10).plus(baseError).plus(rhsError);
          break;
      }
      return { value, percent: false, error };
    }
  }
  throw new CalcError("syntax", MESSAGES.syntax);
}

/** Applies the round-off floor: values within their error bound become zero. */
function normalise(value: Value): Decimal {
  if (value.value.isZero()) return ZERO;
  if (value.value.abs().lte(value.error)) return ZERO;
  return value.value;
}

/** Evaluates a complete expression to a plain decimal value. */
export function evaluate(node: Node, options: EvalOptions): Decimal {
  const result = evaluateNode(node, options);
  const value = result.percent ? result.value.div(HUNDRED) : result.value;
  return normalise({
    value,
    percent: false,
    error: result.percent ? result.error.div(HUNDRED) : result.error,
  });
}

export interface RepeatOperation {
  op: BinaryOp;
  right: Node;
}

/** The operation repeated by successive "=" presses, or null for atoms. */
export function topLevelOperation(node: Node): RepeatOperation | null {
  if (node.kind === "bin") return { op: node.op, right: node.right };
  return null;
}

/** Applies the remembered operation to a new left-hand value. */
export function applyRepeat(
  operation: RepeatOperation,
  leftValue: Decimal,
  options: EvalOptions,
): Decimal {
  const right = evaluateNode(operation.right, options);
  const op = operation.op;
  let rhs: Decimal;
  let rhsError: Decimal;
  if ((op === "+" || op === "-") && right.percent) {
    rhs = leftValue.times(right.value).div(HUNDRED);
    rhsError = leftValue.abs().times(right.error).div(HUNDRED);
  } else {
    rhs = right.percent ? right.value.div(HUNDRED) : right.value;
    rhsError = right.percent ? right.error.div(HUNDRED) : right.error;
  }
  const value = applyBinary(op, leftValue, rhs);
  const floor = Decimal.max(leftValue.abs(), rhs.abs()).times(ROUND_FLOOR);
  const error = rhsError.plus(floor).plus(absoluteFallback(value));
  return normalise({ value, percent: false, error });
}
