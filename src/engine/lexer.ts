/**
 * Text → token stream. Used for pasted expressions and for the deterministic
 * round-trip from displayed text back into editable tokens. Never evaluates
 * anything; the parser only ever consumes the token data structure.
 */
import { CalcError, MESSAGES } from "./errors";
import {
  MAX_EXPRESSION_LENGTH,
  MAX_TOKENS,
  type ConstName,
  type FnName,
  type Token,
} from "./tokens";

const FN_ALIASES: Record<string, FnName> = {
  sin: "sin",
  cos: "cos",
  tan: "tan",
  asin: "asin",
  acos: "acos",
  atan: "atan",
  arcsin: "asin",
  arccos: "acos",
  arctan: "atan",
  ln: "ln",
  log: "log",
  log10: "log",
  sqrt: "sqrt",
  cbrt: "cbrt",
  abs: "abs",
  exp: "exp",
};

const CONSTS: Record<string, ConstName> = { pi: "pi", e: "e" };

export interface NormalizeOptions {
  decimalSeparator?: "." | ",";
  grouping?: "none" | "space" | "comma";
}

/** Converts display-formatted text (with optional grouping) to parseable text. */
export function normalizeExpressionText(text: string, options: NormalizeOptions = {}): string {
  const decimalSeparator = options.decimalSeparator ?? ".";
  const grouping = options.grouping ?? "none";
  let out = text.trim();
  if (!out) return "";
  out = out.replace(/[\u2212\u2013\u2014]/g, "-").replace(/\u00a0|\u202f/g, " ");
  if (decimalSeparator === ",") {
    out = out.replace(/[\s']/g, "").replace(/,/g, ".");
  } else {
    if (grouping === "comma") out = out.replace(/,/g, "");
    if (grouping === "space") out = out.replace(/(\d) (?=\d{3}\b)/g, "$1");
  }
  return out;
}

function isDigit(ch: string): boolean {
  return ch >= "0" && ch <= "9";
}

function isLetter(ch: string): boolean {
  const lower = ch.toLowerCase();
  return lower >= "a" && lower <= "z";
}

/**
 * Tokenizes mathematical text. Supports unicode operators (× ÷ − √ ∛ π ² ³ ⁻¹)
 * and the ascii equivalents (* / - sqrt pi ^2 ^-1).
 */
export function lex(text: string): Token[] {
  const source = text.trim();
  if (source.length > MAX_EXPRESSION_LENGTH) throw new CalcError("too-long", MESSAGES.tooLong);
  if (!source) throw new CalcError("empty", MESSAGES.empty);

  const tokens: Token[] = [];
  const push = (token: Token) => {
    if (tokens.length >= MAX_TOKENS) throw new CalcError("too-long", MESSAGES.tooLong);
    tokens.push(token);
  };

  let i = 0;
  while (i < source.length) {
    const ch = source.charAt(i);

    if (ch === " " || ch === "\t" || ch === "\n") {
      i += 1;
      continue;
    }

    if (isDigit(ch) || ch === ".") {
      let j = i;
      let seenDot = false;
      while (
        j < source.length &&
        (isDigit(source.charAt(j)) || (source.charAt(j) === "." && !seenDot))
      ) {
        if (source.charAt(j) === ".") seenDot = true;
        j += 1;
      }
      // Scientific notation: 1e5, 2.5e-3, 4E+2
      if (j < source.length && (source.charAt(j) === "e" || source.charAt(j) === "E")) {
        let k = j + 1;
        if (k < source.length && (source.charAt(k) === "+" || source.charAt(k) === "-")) k += 1;
        if (k < source.length && isDigit(source.charAt(k))) {
          while (k < source.length && isDigit(source.charAt(k))) k += 1;
          j = k;
        }
      }
      let numberText = source.slice(i, j);
      if (numberText.startsWith(".")) numberText = "0" + numberText;
      if (numberText.endsWith(".")) numberText = numberText.slice(0, -1);
      if (!numberText || numberText === "." || numberText === "0.") {
        throw new CalcError("syntax", MESSAGES.syntax);
      }
      if (source.charAt(j) === ".")
        throw new CalcError("syntax", "A number contains two decimal points.");
      push({ type: "num", text: numberText });
      i = j;
      continue;
    }

    if (isLetter(ch)) {
      let j = i;
      while (j < source.length && isLetter(source.charAt(j))) j += 1;
      const word = source.slice(i, j).toLowerCase();
      // "sin⁻¹(" is the rendered form of the inverse functions.
      if (source.charAt(j) === "⁻" && source.charAt(j + 1) === "¹") {
        const inverse = (
          { sin: "asin", cos: "acos", tan: "atan" } as Record<string, FnName | undefined>
        )[word];
        if (inverse) {
          push({ type: "fn", name: inverse });
          i = j + 2;
          continue;
        }
      }
      if (word === "mod") {
        push({ type: "op", op: "mod" });
      } else if (FN_ALIASES[word]) {
        push({ type: "fn", name: FN_ALIASES[word] as FnName });
      } else if (CONSTS[word]) {
        push({ type: "const", name: CONSTS[word] as ConstName });
      } else {
        throw new CalcError("syntax", `Unknown function “${source.slice(i, j)}”.`);
      }
      i = j;
      continue;
    }

    switch (ch) {
      case "+":
        push({ type: "op", op: "+" });
        i += 1;
        break;
      case "-":
        push({ type: "op", op: "-" });
        i += 1;
        break;
      case "*":
      case "×":
      case "·":
        if (ch === "*" && source.charAt(i + 1) === "*") {
          push({ type: "op", op: "^" });
          i += 2;
        } else {
          push({ type: "op", op: "*" });
          i += 1;
        }
        break;
      case "/":
      case "÷":
        push({ type: "op", op: "/" });
        i += 1;
        break;
      case "^":
        push({ type: "op", op: "^" });
        i += 1;
        break;
      case "(":
        push({ type: "lparen" });
        i += 1;
        break;
      case ")":
        push({ type: "rparen" });
        i += 1;
        break;
      case "%":
        push({ type: "postfix", kind: "percent" });
        i += 1;
        break;
      case "!":
        push({ type: "postfix", kind: "factorial" });
        i += 1;
        break;
      case "²":
        push({ type: "postfix", kind: "square" });
        i += 1;
        break;
      case "³":
        push({ type: "postfix", kind: "cube" });
        i += 1;
        break;
      case "⁻":
        if (source.charAt(i + 1) === "¹") {
          push({ type: "postfix", kind: "inverse" });
          i += 2;
        } else {
          throw new CalcError("syntax", MESSAGES.syntax);
        }
        break;
      case "√":
        push({ type: "fn", name: "sqrt" });
        i += 1;
        break;
      case "∛":
        push({ type: "fn", name: "cbrt" });
        i += 1;
        break;
      case "π":
        push({ type: "const", name: "pi" });
        i += 1;
        break;
      case "ʸ":
        if (source.charAt(i + 1) === "√") {
          push({ type: "op", op: "root" });
          i += 2;
        } else {
          throw new CalcError("syntax", MESSAGES.syntax);
        }
        break;
      default:
        throw new CalcError("syntax", `Unexpected character “${ch}”.`);
    }
  }

  if (!tokens.length) throw new CalcError("empty", MESSAGES.empty);
  return insertImplicitMultiplication(tokens);
}

/** Inserts × between adjacent values: 2π, 2(3+4), )(, 3√9, 2sin(30). */
export function insertImplicitMultiplication(tokens: Token[]): Token[] {
  const out: Token[] = [];
  const endsValue = (t: Token | undefined) =>
    t !== undefined &&
    (t.type === "num" || t.type === "const" || t.type === "rparen" || t.type === "postfix");
  const startsValue = (t: Token) =>
    t.type === "num" || t.type === "const" || t.type === "fn" || t.type === "lparen";

  for (const token of tokens) {
    if (endsValue(out[out.length - 1]) && startsValue(token)) {
      out.push({ type: "op", op: "*" });
    }
    out.push(token);
  }
  return out;
}
