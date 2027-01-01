/**
 * Public engine surface. The engine has no React, DOM, browser or storage
 * dependencies and can be used unchanged by future native platforms.
 */
import { Decimal } from "./decimal";
import { CalcError } from "./errors";
import {
  applyRepeat,
  evaluate,
  topLevelOperation,
  type EvalOptions,
  type RepeatOperation,
} from "./evaluate";
import { formatValue, type FormattedNumber, type FormatOptions } from "./format";
import { lex, normalizeExpressionText } from "./lexer";
import { parseTokens } from "./parser";
import type { Token } from "./tokens";

export interface CalculateOptions extends EvalOptions, FormatOptions {}

export type Outcome =
  | {
      ok: true;
      value: Decimal;
      formatted: FormattedNumber;
      repeat: RepeatOperation | null;
    }
  | {
      ok: false;
      error: CalcError;
    };

function fail(error: unknown): Outcome {
  if (error instanceof CalcError) return { ok: false, error };
  return { ok: false, error: new CalcError("domain", "This calculation is not defined.") };
}

/** Parses and evaluates an editable token stream. */
export function calculateTokens(tokens: readonly Token[], options: CalculateOptions): Outcome {
  try {
    const ast = parseTokens(tokens);
    const value = evaluate(ast, { angleUnit: options.angleUnit });
    return {
      ok: true,
      value,
      formatted: formatValue(value, options),
      repeat: topLevelOperation(ast),
    };
  } catch (error) {
    return fail(error);
  }
}

/** Tokenizes pasted or typed mathematical text. */
export function tokenizeText(
  text: string,
  options: { decimalSeparator?: "." | ","; grouping?: "none" | "space" | "comma" } = {},
): Token[] {
  return lex(normalizeExpressionText(text, options));
}

/** Parses and evaluates free text, e.g. a pasted expression. */
export function calculateText(text: string, options: CalculateOptions): Outcome {
  try {
    const tokens = tokenizeText(text, options);
    return calculateTokens(tokens, options);
  } catch (error) {
    return fail(error);
  }
}

/** Applies the last operation again with a new left-hand value. */
export function repeatOperation(
  operation: RepeatOperation,
  leftValue: Decimal,
  options: CalculateOptions,
): Outcome {
  try {
    const value = applyRepeat(operation, leftValue, { angleUnit: options.angleUnit });
    return { ok: true, value, formatted: formatValue(value, options), repeat: operation };
  } catch (error) {
    return fail(error);
  }
}

export { CalcError, MESSAGES } from "./errors";
export { formatValue, roundForDisplay } from "./format";
export type { FormattedNumber, FormatOptions, Grouping, DecimalSeparator } from "./format";
export type { AngleUnit, RepeatOperation } from "./evaluate";
export { renderTokens, tokenCountsAsValue, isBinaryOpToken } from "./tokens";
export type { Token, BinaryOp, FnName, ConstName, PostfixKind } from "./tokens";
export { Decimal, DISPLAY_PRECISION, INTERNAL_PRECISION } from "./decimal";
