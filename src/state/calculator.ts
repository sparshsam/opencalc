/**
 * Calculator session state and reducer. Pure functions only: no React, no
 * browser APIs, no timers. The interface dispatches keys and listens for
 * semantic feedback events.
 */
import {
  calculateTokens,
  repeatOperation,
  renderTokens,
  tokenizeText,
  type AngleUnit,
  type BinaryOp,
  type CalculateOptions,
  type ConstName,
  type FnName,
  type PostfixKind,
  type RepeatOperation,
  type Token,
} from "../engine";
import { CalcError } from "../engine/errors";
import { Decimal, ZERO } from "../engine/decimal";
import { insertImplicitMultiplication } from "../engine/lexer";
import { MAX_NUMBER_DIGITS, MAX_TOKENS, tokenCountsAsValue } from "../engine/tokens";

export type CalculatorMode = "standard" | "scientific";

export type FeedbackEvent =
  | "digit"
  | "operator"
  | "function"
  | "equals"
  | "result"
  | "clear"
  | "backspace"
  | "mode"
  | "memory"
  | "error";

export type MemoryOperation = "mc" | "mr" | "m+" | "m-" | "ms";

export type CalcKey =
  | { kind: "digit"; value: string }
  | { kind: "decimal" }
  | { kind: "operator"; op: BinaryOp }
  | { kind: "function"; name: FnName }
  | { kind: "constant"; name: ConstName }
  | { kind: "postfix"; op: PostfixKind }
  | { kind: "sequence"; tokens: Token[] }
  | { kind: "paren" }
  | { kind: "negate" }
  | { kind: "backspace" }
  | { kind: "clear" }
  | { kind: "equals" }
  | { kind: "memory"; op: MemoryOperation }
  | { kind: "insert"; text: string }
  | { kind: "paste"; text: string }
  | { kind: "setMode"; mode: CalculatorMode }
  | { kind: "toggleAngle" }
  | { kind: "toggleInverse" };

export interface CalcState {
  /** The editable expression. */
  tokens: Token[];
  /** Formatted result of the last successful evaluation, or null. */
  result: string | null;
  /** Canonical (unformatted) result for copying and reuse. */
  resultPlain: string | null;
  /** Canonical value of the last result, used for reuse and repeat. */
  answer: string | null;
  /** Last error message, or null. */
  error: string | null;
  /** True when the display shows an evaluated result rather than input. */
  evaluated: boolean;
  /** Remembered operation for repeated equals. */
  repeat: RepeatOperation | null;
  /** Scientific panel visibility. */
  mode: CalculatorMode;
  /** Angle unit for trigonometric functions. */
  angleUnit: AngleUnit;
  /** Second-function layer (inverse trigonometric keys). */
  inverse: boolean;
  /** Stored memory value (canonical decimal), or null when empty. */
  memory: string | null;
}

export interface ReducerContext {
  format: CalculateOptions;
}

export interface ReducerResult {
  state: CalcState;
  events: FeedbackEvent[];
}

function formatFor(state: CalcState, context: ReducerContext): CalculateOptions {
  return { ...context.format, angleUnit: state.angleUnit };
}

export function createInitialState(overrides: Partial<CalcState> = {}): CalcState {
  return {
    tokens: [],
    result: null,
    resultPlain: null,
    answer: null,
    error: null,
    evaluated: false,
    repeat: null,
    mode: "standard",
    angleUnit: "deg",
    inverse: false,
    memory: null,
    ...overrides,
  };
}

function last(tokens: readonly Token[]): Token | undefined {
  return tokens[tokens.length - 1];
}

function openParens(tokens: readonly Token[]): number {
  let depth = 0;
  for (const token of tokens) {
    if (token.type === "lparen") depth += 1;
    else if (token.type === "rparen") depth -= 1;
  }
  return depth;
}

function withValueBoundary(tokens: Token[]): Token[] {
  // Adds an implicit multiplication only where the engine would not otherwise
  // see one (the keypad builds tokens directly, without the text lexer).
  return insertImplicitMultiplication(tokens);
}

function resetForFreshEntry(state: CalcState): CalcState {
  return {
    ...state,
    tokens: [],
    result: null,
    resultPlain: null,
    error: null,
    evaluated: false,
  };
}

function appendNumber(state: CalcState, text: string): ReducerResult {
  const tokens = [...state.tokens];
  const previous = last(tokens);
  if (previous?.type === "num") {
    const digits = previous.text.replace(".", "").length;
    if (digits >= MAX_NUMBER_DIGITS) return { state, events: [] };
    const nextText = previous.text === "0" ? text : previous.text + text;
    tokens[tokens.length - 1] = { type: "num", text: nextText };
  } else if (previous && tokenCountsAsValue(previous)) {
    tokens.push({ type: "op", op: "*" }, { type: "num", text });
  } else {
    tokens.push({ type: "num", text });
  }
  if (tokens.length > MAX_TOKENS) return { state, events: [] };
  return {
    state: { ...state, tokens, error: null, evaluated: false, result: null, resultPlain: null },
    events: ["digit"],
  };
}

function appendValue(state: CalcState, token: Token): ReducerResult {
  const tokens = withValueBoundary([...state.tokens, token]);
  return {
    state: { ...state, tokens, error: null, evaluated: false, result: null, resultPlain: null },
    events: ["function"],
  };
}

/**
 * A function key inserts the function AND a real opening-parenthesis token.
 * The display shows "sin(" in both cases, but without the token the parser
 * would read `sin π ÷ 2` as `(sin π) ÷ 2` instead of `sin(π ÷ 2)`.
 */
function appendFunction(state: CalcState, name: FnName): ReducerResult {
  const tokens = withValueBoundary([...state.tokens, { type: "fn", name }, { type: "lparen" }]);
  if (tokens.length > MAX_TOKENS) return { state, events: [] };
  return {
    state: { ...state, tokens, error: null, evaluated: false, result: null, resultPlain: null },
    events: ["function"],
  };
}

function appendOperator(state: CalcState, op: BinaryOp): ReducerResult {
  const tokens = [...state.tokens];
  const previous = last(tokens);

  if (previous?.type === "op") {
    if (op === "-" && previous.op !== "-") {
      tokens.push({ type: "neg" });
      return { state: { ...state, tokens, error: null, evaluated: false }, events: ["operator"] };
    }
    tokens[tokens.length - 1] = { type: "op", op };
    return { state: { ...state, tokens, error: null, evaluated: false }, events: ["operator"] };
  }
  if (previous?.type === "neg") {
    if (op === "-") {
      tokens.pop();
      return { state: { ...state, tokens, error: null }, events: ["operator"] };
    }
    tokens[tokens.length - 1] = { type: "op", op };
    return { state: { ...state, tokens, error: null }, events: ["operator"] };
  }
  if (previous?.type === "lparen" || previous?.type === "fn") {
    if (op === "-") {
      tokens.push({ type: "neg" });
      return { state: { ...state, tokens, error: null }, events: ["operator"] };
    }
    return { state, events: [] };
  }
  if (!previous) {
    if (state.answer === null) return { state, events: [] };
    tokens.push({ type: "num", text: state.answer });
  }
  if (tokens.length >= MAX_TOKENS) return { state, events: [] };
  tokens.push({ type: "op", op });
  return {
    state: { ...state, tokens, error: null, evaluated: false, result: null, resultPlain: null },
    events: ["operator"],
  };
}

function appendPostfix(state: CalcState, op: PostfixKind): ReducerResult {
  const tokens = [...state.tokens];
  if (!tokenCountsAsValue(last(tokens))) return { state, events: [] };
  if (tokens.length >= MAX_TOKENS) return { state, events: [] };
  tokens.push({ type: "postfix", kind: op });
  return {
    state: { ...state, tokens, error: null, evaluated: false, result: null, resultPlain: null },
    events: ["operator"],
  };
}

function negate(state: CalcState): ReducerResult {
  const tokens = [...state.tokens];
  const previous = last(tokens);
  if (!previous) {
    tokens.push({ type: "neg" });
    return { state: { ...state, tokens }, events: ["operator"] };
  }
  if (previous.type === "num" || previous.type === "const") {
    const before = tokens[tokens.length - 2];
    if (before?.type === "neg") {
      tokens.splice(tokens.length - 2, 1);
    } else if (before?.type === "fn") {
      // sin −x is already unary; inserting neg would be ambiguous.
      return { state, events: [] };
    } else {
      tokens.splice(tokens.length - 1, 0, { type: "neg" });
    }
    return {
      state: { ...state, tokens, error: null, evaluated: false, result: null, resultPlain: null },
      events: ["operator"],
    };
  }
  if (previous.type === "neg") {
    tokens.pop();
    return { state: { ...state, tokens }, events: ["operator"] };
  }
  if (previous.type === "op" || previous.type === "lparen") {
    tokens.push({ type: "neg" });
    return { state: { ...state, tokens }, events: ["operator"] };
  }
  return { state, events: [] };
}

function backspace(state: CalcState): ReducerResult {
  const tokens = [...state.tokens];
  const previous = last(tokens);
  if (state.evaluated) {
    return {
      state: { ...state, result: null, resultPlain: null, evaluated: false, error: null },
      events: ["backspace"],
    };
  }
  if (!previous) {
    if (state.error) return { state: { ...state, error: null }, events: ["backspace"] };
    return { state, events: [] };
  }
  if (previous.type === "num" && previous.text.length > 1) {
    tokens[tokens.length - 1] = { type: "num", text: previous.text.slice(0, -1) };
  } else {
    tokens.pop();
  }
  return { state: { ...state, tokens, error: null }, events: ["backspace"] };
}

function clear(state: CalcState): ReducerResult {
  if (state.tokens.length > 0 || state.error) {
    // "C": clear the expression, keep memory, answer and repeat history.
    return {
      state: {
        ...state,
        tokens: [],
        error: null,
        result: null,
        resultPlain: null,
        evaluated: false,
      },
      events: ["clear"],
    };
  }
  // "AC": clear everything except memory and preferences.
  return {
    state: {
      ...state,
      tokens: [],
      error: null,
      result: null,
      resultPlain: null,
      answer: null,
      repeat: null,
      evaluated: false,
    },
    events: ["clear"],
  };
}

function equals(state: CalcState, context: ReducerContext): ReducerResult {
  if (state.evaluated) {
    if (!state.repeat || state.answer === null) return { state, events: [] };
    const outcome = repeatOperation(
      state.repeat,
      new Decimal(state.answer),
      formatFor(state, context),
    );
    if (!outcome.ok) {
      return {
        state: {
          ...state,
          error: outcome.error.message,
          result: null,
          resultPlain: null,
          evaluated: false,
        },
        events: ["error"],
      };
    }
    return {
      state: {
        ...state,
        result: outcome.formatted.display,
        resultPlain: outcome.formatted.plain,
        answer: outcome.formatted.plain,
        error: null,
        evaluated: true,
        repeat: outcome.repeat,
      },
      events: ["equals", "result"],
    };
  }
  if (!state.tokens.length) {
    if (state.answer !== null) {
      return {
        state: { ...state, tokens: [{ type: "num", text: state.answer }], evaluated: false },
        events: ["equals"],
      };
    }
    return { state, events: [] };
  }
  const outcome = calculateTokens(state.tokens, formatFor(state, context));
  if (!outcome.ok) {
    return {
      state: {
        ...state,
        error: outcome.error.message,
        result: null,
        resultPlain: null,
        evaluated: false,
      },
      events: ["error"],
    };
  }
  return {
    state: {
      ...state,
      result: outcome.formatted.display,
      resultPlain: outcome.formatted.plain,
      answer: outcome.formatted.plain,
      error: null,
      evaluated: true,
      repeat: outcome.repeat,
    },
    events: ["equals", "result"],
  };
}

function currentValue(state: CalcState, context: ReducerContext): Decimal | null {
  if (state.evaluated && state.answer !== null) return new Decimal(state.answer);
  if (state.tokens.length) {
    const outcome = calculateTokens(state.tokens, formatFor(state, context));
    if (outcome.ok) return outcome.value;
    return null;
  }
  if (state.answer !== null) return new Decimal(state.answer);
  return null;
}

function memory(state: CalcState, op: MemoryOperation, context: ReducerContext): ReducerResult {
  switch (op) {
    case "mc":
      return { state: { ...state, memory: null }, events: ["memory"] };
    case "mr": {
      if (state.memory === null) return { state, events: [] };
      if (state.evaluated) {
        const fresh = resetForFreshEntry(state);
        return { ...appendValue(fresh, { type: "num", text: state.memory }), events: ["memory"] };
      }
      return appendValue(state, { type: "num", text: state.memory });
    }
    case "ms": {
      const value = currentValue(state, context);
      if (!value) return { state, events: [] };
      return { state: { ...state, memory: value.toString() }, events: ["memory"] };
    }
    case "m+":
    case "m-": {
      const value = currentValue(state, context);
      if (!value) return { state, events: [] };
      const base = state.memory === null ? ZERO : new Decimal(state.memory);
      const next = op === "m+" ? base.plus(value) : base.minus(value);
      return { state: { ...state, memory: next.toString() }, events: ["memory"] };
    }
  }
}

function tokenizeOrError(
  text: string,
  context: ReducerContext,
): { tokens: Token[] } | { error: string } {
  const candidate = text.trim();
  if (!candidate) return { tokens: [] };
  try {
    return { tokens: tokenize(candidate, context) };
  } catch (error) {
    if (error instanceof CalcError) return { error: error.message };
    return { error: "That text is not a mathematical expression." };
  }
}

/** Replaces the expression with pasted text after validating it. */
function pasteText(state: CalcState, text: string, context: ReducerContext): ReducerResult {
  const result = tokenizeOrError(text, context);
  if ("error" in result) {
    return { state: { ...state, error: result.error }, events: ["error"] };
  }
  if (!result.tokens.length) return { state, events: [] };
  const outcome = calculateTokens(result.tokens, formatFor(state, context));
  if (!outcome.ok && outcome.error.code === "syntax") {
    return { state: { ...state, error: outcome.error.message }, events: ["error"] };
  }
  return { state: { ...resetForFreshEntry(state), tokens: result.tokens }, events: ["function"] };
}

/** Appends a value (a previous result or history entry) to the expression. */
function insertValue(state: CalcState, text: string, context: ReducerContext): ReducerResult {
  const result = tokenizeOrError(text, context);
  if ("error" in result) {
    return { state: { ...state, error: result.error }, events: ["error"] };
  }
  const tokens = result.tokens;
  if (tokens.length !== 1 || tokens[0]?.type !== "num") {
    // Complex entries replace the expression rather than being spliced in.
    return { state: { ...resetForFreshEntry(state), tokens }, events: ["function"] };
  }
  const base = state.evaluated ? resetForFreshEntry(state) : state;
  const numberToken = tokens[0];
  const next = [...base.tokens];
  const previous = last(next);
  if (previous && tokenCountsAsValue(previous)) next.push({ type: "op", op: "*" });
  next.push(numberToken);
  if (next.length > MAX_TOKENS) return { state, events: [] };
  return {
    state: {
      ...base,
      tokens: next,
      error: null,
      evaluated: false,
      result: null,
      resultPlain: null,
    },
    events: ["function"],
  };
}

function tokenize(text: string, context: ReducerContext): Token[] {
  return tokenizeText(text, {
    decimalSeparator: context.format.decimalSeparator,
    grouping: context.format.grouping,
  });
}

export function press(state: CalcState, key: CalcKey, context: ReducerContext): ReducerResult {
  switch (key.kind) {
    case "digit": {
      const base = state.evaluated ? resetForFreshEntry(state) : state;
      return appendNumber(base, key.value);
    }
    case "decimal": {
      const base = state.evaluated ? resetForFreshEntry(state) : state;
      const previous = last(base.tokens);
      if (previous?.type === "num") {
        if (previous.text.includes(".")) return { state: base, events: [] };
        const tokens = [...base.tokens];
        tokens[tokens.length - 1] = { type: "num", text: `${previous.text}.` };
        return { state: { ...base, tokens, error: null }, events: ["digit"] };
      }
      return appendNumber(base, "0.");
    }
    case "operator": {
      if (state.evaluated && state.answer !== null) {
        const base: CalcState = {
          ...state,
          tokens: [{ type: "num", text: state.answer }],
          result: null,
          resultPlain: null,
          evaluated: false,
          error: null,
        };
        return appendOperator(base, key.op);
      }
      return appendOperator(state, key.op);
    }
    case "function": {
      const base = state.evaluated ? resetForFreshEntry(state) : state;
      return appendFunction(base, key.name);
    }
    case "constant": {
      const base = state.evaluated ? resetForFreshEntry(state) : state;
      return appendValue(base, { type: "const", name: key.name });
    }
    case "postfix": {
      const base =
        state.evaluated && state.answer !== null
          ? { ...resetForFreshEntry(state), tokens: [{ type: "num", text: state.answer } as Token] }
          : state;
      return appendPostfix(base, key.op);
    }
    case "sequence": {
      const base = state.evaluated ? resetForFreshEntry(state) : state;
      const tokens = withValueBoundary([...base.tokens, ...key.tokens]);
      if (tokens.length > MAX_TOKENS) return { state, events: [] };
      return {
        state: { ...base, tokens, error: null, evaluated: false, result: null, resultPlain: null },
        events: ["function"],
      };
    }
    case "paren": {
      const base = state.evaluated ? resetForFreshEntry(state) : state;
      const previous = last(base.tokens);
      if (tokenCountsAsValue(previous) && openParens(base.tokens) > 0) {
        return {
          state: { ...base, tokens: [...base.tokens, { type: "rparen" }], error: null },
          events: ["operator"],
        };
      }
      return appendValue(base, { type: "lparen" });
    }
    case "negate": {
      const base =
        state.evaluated && state.answer !== null
          ? { ...resetForFreshEntry(state), tokens: [{ type: "num", text: state.answer } as Token] }
          : state;
      return negate(base);
    }
    case "backspace":
      return backspace(state);
    case "clear":
      return clear(state);
    case "equals":
      return equals(state, context);
    case "memory":
      return memory(state, key.op, context);
    case "insert":
      return insertValue(state, key.text, context);
    case "paste":
      return pasteText(state, key.text, context);
    case "setMode":
      return { state: { ...state, mode: key.mode, inverse: false }, events: ["mode"] };
    case "toggleAngle":
      return {
        state: { ...state, angleUnit: state.angleUnit === "deg" ? "rad" : "deg" },
        events: ["mode"],
      };
    case "toggleInverse":
      return { state: { ...state, inverse: !state.inverse }, events: ["mode"] };
  }
}

/** Text for the expression line, or the last evaluated expression. */
export function expressionText(state: CalcState, decimalSeparator: "." | "," = "."): string {
  return renderTokens(state.tokens, decimalSeparator);
}

/** Label for the clear key: "C" clears input, "AC" clears everything. */
export function clearLabel(state: CalcState): "C" | "AC" {
  return state.tokens.length > 0 || state.error ? "C" : "AC";
}

/** True when the expression has an unmatched opening parenthesis. */
export function hasOpenParens(tokens: readonly Token[]): boolean {
  return openParens(tokens) > 0;
}
