/**
 * Expression tokens: the editable representation shared by the keypad, the
 * parser and the display renderer. Tokens are data — never code.
 */

export type BinaryOp = "+" | "-" | "*" | "/" | "^" | "root" | "mod";

export type FnName =
  "sin" | "cos" | "tan" | "asin" | "acos" | "atan" | "ln" | "log" | "sqrt" | "cbrt" | "abs" | "exp";

export type ConstName = "pi" | "e";

export type PostfixKind = "percent" | "factorial" | "square" | "cube" | "inverse";

export type Token =
  | { type: "num"; text: string }
  | { type: "op"; op: BinaryOp }
  | { type: "lparen" }
  | { type: "rparen" }
  | { type: "fn"; name: FnName }
  | { type: "const"; name: ConstName }
  | { type: "postfix"; kind: PostfixKind }
  | { type: "neg" };

export const MAX_EXPRESSION_LENGTH = 512;
export const MAX_TOKENS = 256;
export const MAX_NUMBER_DIGITS = 16;

const OP_TEXT: Record<BinaryOp, string> = {
  "+": " + ",
  "-": " − ",
  "*": " × ",
  "/": " ÷ ",
  "^": "^",
  root: " ʸ√ ",
  mod: " mod ",
};

/* Function names only: the opening parenthesis is always a real lparen token
   (inserted by the keypad, present in lexed text), so the displayed
   expression and the parsed expression are the same thing. */
const FN_TEXT: Record<FnName, string> = {
  sin: "sin",
  cos: "cos",
  tan: "tan",
  asin: "sin⁻¹",
  acos: "cos⁻¹",
  atan: "tan⁻¹",
  ln: "ln",
  log: "log",
  sqrt: "√",
  cbrt: "∛",
  abs: "abs",
  exp: "exp",
};

const CONST_TEXT: Record<ConstName, string> = { pi: "π", e: "e" };

const POSTFIX_TEXT: Record<PostfixKind, string> = {
  percent: "%",
  factorial: "!",
  square: "²",
  cube: "³",
  inverse: "⁻¹",
};

/** Renders the token stream as the expression shown above the result. */
export function renderTokens(tokens: readonly Token[], decimalSeparator = "."): string {
  let out = "";
  for (const token of tokens) {
    switch (token.type) {
      case "num":
        out += decimalSeparator === "." ? token.text : token.text.replace(".", decimalSeparator);
        break;
      case "op":
        out += OP_TEXT[token.op];
        break;
      case "lparen":
        out += "(";
        break;
      case "rparen":
        out += ")";
        break;
      case "fn":
        out += FN_TEXT[token.name];
        break;
      case "const":
        out += CONST_TEXT[token.name];
        break;
      case "postfix":
        out += POSTFIX_TEXT[token.kind];
        break;
      case "neg":
        out += "−";
        break;
    }
  }
  return out;
}

export function tokenCountsAsValue(token: Token | undefined): boolean {
  if (!token) return false;
  return (
    token.type === "num" ||
    token.type === "const" ||
    token.type === "rparen" ||
    token.type === "postfix"
  );
}

export function isBinaryOpToken(token: Token | undefined): token is { type: "op"; op: BinaryOp } {
  return token?.type === "op";
}
