/**
 * Recursive-descent parser: token stream → AST.
 *
 * Grammar (lowest to highest precedence):
 *   expression := term (("+" | "-") term)*
 *   term       := unary (("*" | "/" | "mod") unary)*
 *   unary      := ("-" | "−") unary | power
 *   power      := postfix (("^" | "root") unary)?        // right-associative
 *   postfix    := primary ("%" | "!" | "²" | "³" | "⁻¹")*
 *   primary    := number | constant | "(" expression ")" | function operand
 *
 * Functions bind tighter than binary operators: sin 30 + 1 is sin(30) + 1.
 * A missing closing parenthesis at the end of input is completed
 * automatically; the expression is evaluated as if it had been typed.
 */
import { Decimal } from "./decimal";
import { CalcError, MESSAGES } from "./errors";
import type { BinaryOp, ConstName, FnName, PostfixKind, Token } from "./tokens";

export type Node =
  | { kind: "num"; value: Decimal }
  | { kind: "const"; name: ConstName }
  | { kind: "neg"; arg: Node }
  | { kind: "bin"; op: BinaryOp; left: Node; right: Node }
  | { kind: "fn"; name: FnName; arg: Node }
  | { kind: "postfix"; op: PostfixKind; arg: Node };

const MAX_DEPTH = 64;

class Parser {
  private index = 0;
  private depth = 0;

  constructor(private readonly tokens: readonly Token[]) {}

  parse(): Node {
    if (!this.tokens.length) throw new CalcError("empty", MESSAGES.empty);
    const node = this.parseExpression();
    if (this.index < this.tokens.length) {
      const token = this.tokens[this.index];
      if (token?.type === "rparen")
        throw new CalcError("syntax", "Unexpected closing parenthesis.");
      throw new CalcError("syntax", "Two values appear next to each other without an operator.");
    }
    return node;
  }

  private peek(): Token | undefined {
    return this.tokens[this.index];
  }

  private next(): Token | undefined {
    return this.tokens[this.index++];
  }

  private enter(): void {
    this.depth += 1;
    if (this.depth > MAX_DEPTH) throw new CalcError("too-long", MESSAGES.tooLong);
  }

  private leave(): void {
    this.depth -= 1;
  }

  private parseExpression(): Node {
    this.enter();
    let left = this.parseTerm();
    for (;;) {
      const token = this.peek();
      if (token?.type === "op" && (token.op === "+" || token.op === "-")) {
        this.next();
        const right = this.parseTerm();
        left = { kind: "bin", op: token.op, left, right };
      } else {
        break;
      }
    }
    this.leave();
    return left;
  }

  private parseTerm(): Node {
    let left = this.parseUnary();
    for (;;) {
      const token = this.peek();
      if (token?.type === "op" && (token.op === "*" || token.op === "/" || token.op === "mod")) {
        this.next();
        const right = this.parseUnary();
        left = { kind: "bin", op: token.op, left, right };
      } else {
        break;
      }
    }
    return left;
  }

  private parseUnary(): Node {
    const token = this.peek();
    if (token?.type === "op" && token.op === "-") {
      this.next();
      return { kind: "neg", arg: this.parseUnary() };
    }
    if (token?.type === "neg") {
      this.next();
      return { kind: "neg", arg: this.parseUnary() };
    }
    return this.parsePower();
  }

  private parsePower(): Node {
    const base = this.parsePostfix();
    const token = this.peek();
    if (token?.type === "op" && (token.op === "^" || token.op === "root")) {
      this.next();
      const exponent = this.parseUnary();
      return { kind: "bin", op: token.op, left: base, right: exponent };
    }
    return base;
  }

  private parsePostfix(): Node {
    let node = this.parsePrimary();
    for (;;) {
      const token = this.peek();
      if (token?.type === "postfix") {
        this.next();
        node = { kind: "postfix", op: token.kind, arg: node };
      } else {
        break;
      }
    }
    return node;
  }

  private parsePrimary(): Node {
    const token = this.next();
    if (!token) throw new CalcError("syntax", MESSAGES.syntax);

    switch (token.type) {
      case "num": {
        let value: Decimal;
        try {
          value = new Decimal(token.text);
        } catch {
          throw new CalcError("syntax", `“${token.text}” is not a valid number.`);
        }
        if (!value.isFinite()) throw new CalcError("too-large", MESSAGES.tooLarge);
        return { kind: "num", value };
      }
      case "const":
        return { kind: "const", name: token.name };
      case "lparen": {
        const inner = this.parseExpression();
        const closing = this.peek();
        if (closing?.type === "rparen") {
          this.next();
        } else if (closing !== undefined) {
          throw new CalcError("syntax", "Missing a closing parenthesis.");
        }
        return inner;
      }
      case "fn": {
        const following = this.peek();
        let arg: Node;
        if (following?.type === "lparen") {
          this.next();
          arg = this.parseExpression();
          const closing = this.peek();
          if (closing?.type === "rparen") {
            this.next();
          } else if (closing !== undefined) {
            throw new CalcError("syntax", "Missing a closing parenthesis.");
          }
        } else if (following === undefined) {
          throw new CalcError("syntax", "This function needs a value.");
        } else {
          arg = this.parsePower();
        }
        return { kind: "fn", name: token.name, arg };
      }
      case "op":
        if (token.op === "-") return { kind: "neg", arg: this.parseUnary() };
        throw new CalcError("syntax", MESSAGES.syntax);
      case "neg":
        return { kind: "neg", arg: this.parseUnary() };
      case "rparen":
        throw new CalcError("syntax", "Unexpected closing parenthesis.");
      case "postfix":
        throw new CalcError("syntax", MESSAGES.syntax);
    }
  }
}

export function parseTokens(tokens: readonly Token[]): Node {
  return new Parser(tokens).parse();
}
