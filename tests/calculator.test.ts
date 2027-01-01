import { describe, expect, it } from "vitest";
import {
  clearLabel,
  createInitialState,
  expressionText,
  press,
  type CalcKey,
  type CalcState,
  type ReducerContext,
} from "../src/state/calculator";
import { renderTokens } from "../src/engine";

const context: ReducerContext = {
  format: { angleUnit: "deg", grouping: "none", decimalSeparator: "." },
};

function digits(text: string): CalcKey[] {
  return [...text].map((ch) =>
    ch === "." ? ({ kind: "decimal" } as CalcKey) : ({ kind: "digit", value: ch } as CalcKey),
  );
}

function run(state: CalcState, keys: CalcKey[]): CalcState {
  let current = state;
  for (const key of keys) current = press(current, key, context).state;
  return current;
}

function type(text: string, state: CalcState = createInitialState()): CalcState {
  return run(state, digits(text));
}

function op(value: "+" | "-" | "*" | "/" | "^" | "mod" | "root"): CalcKey {
  return { kind: "operator", op: value };
}

const equals: CalcKey = { kind: "equals" };
const clear: CalcKey = { kind: "clear" };
const backspace: CalcKey = { kind: "backspace" };
const negate: CalcKey = { kind: "negate" };

describe("entry", () => {
  it("builds a number key by key", () => {
    const state = type("123.45");
    expect(expressionText(state)).toBe("123.45");
    expect(state.evaluated).toBe(false);
  });

  it("replaces a leading zero instead of stacking zeros", () => {
    expect(expressionText(type("05"))).toBe("5");
    expect(expressionText(type("0"))).toBe("0");
    expect(expressionText(type("0.5"))).toBe("0.5");
  });

  it("ignores a second decimal point in one number", () => {
    expect(expressionText(type("1.2.3"))).toBe("1.23");
  });

  it("starts a number with a leading zero after a decimal key", () => {
    expect(expressionText(run(createInitialState(), [{ kind: "decimal" }]))).toBe("0.");
  });

  it("caps the length of a single number", () => {
    const state = type("12345678901234567890");
    expect(expressionText(state)).toBe("1234567890123456");
  });
});

describe("operators", () => {
  it("replaces a trailing operator when another is pressed", () => {
    let state = type("5");
    state = run(state, [op("+")]);
    state = run(state, [op("*")]);
    expect(expressionText(state)).toBe("5 × ");
  });

  it("treats a minus after an operator as a unary sign", () => {
    let state = type("5");
    state = run(state, [op("*"), op("-")]);
    expect(expressionText(state)).toBe("5 × −");
    state = run(state, digits("3"));
    expect(expressionText(state)).toBe("5 × −3");
    state = run(state, [equals]);
    expect(state.result).toBe("−15");
  });

  it("ignores an operator that cannot start an expression", () => {
    const state = run(createInitialState(), [op("+"), op("*")]);
    expect(expressionText(state)).toBe("");
  });

  it("renders the operators with typographic symbols", () => {
    let state = type("8");
    state = run(state, [op("/"), ...digits("2"), op("^"), ...digits("3")]);
    expect(expressionText(state)).toBe("8 ÷ 2^3");
  });
});

describe("equals and repeated equals", () => {
  it("evaluates and shows the result", () => {
    let state = type("2");
    state = run(state, [op("+"), ...digits("3"), equals]);
    expect(state.result).toBe("5");
    expect(state.evaluated).toBe(true);
    expect(expressionText(state)).toBe("2 + 3");
  });

  it("repeats the last operation", () => {
    let state = type("2");
    state = run(state, [op("+"), ...digits("3"), equals]);
    state = run(state, [equals]);
    expect(state.result).toBe("8");
    state = run(state, [equals]);
    expect(state.result).toBe("11");
  });

  it("continues from the answer when an operator follows equals", () => {
    let state = type("2");
    state = run(state, [op("+"), ...digits("3"), equals]);
    state = run(state, [op("*"), ...digits("2")]);
    expect(expressionText(state)).toBe("5 × 2");
    state = run(state, [equals]);
    expect(state.result).toBe("10");
  });

  it("starts a fresh expression when a digit follows equals", () => {
    let state = type("2");
    state = run(state, [op("+"), ...digits("3"), equals]);
    state = run(state, digits("7"));
    expect(expressionText(state)).toBe("7");
    expect(state.result).toBeNull();
    expect(state.evaluated).toBe(false);
  });

  it("applies a postfix key to the answer", () => {
    let state = type("5");
    state = run(state, [equals, { kind: "postfix", op: "factorial" }]);
    expect(expressionText(state)).toBe("5!");
    state = run(state, [equals]);
    expect(state.result).toBe("120");
  });

  it("ignores repeated equals for expressions without a binary operation", () => {
    const state = run(type("5"), [equals, equals]);
    expect(state.result).toBe("5");
  });
});

describe("percentages", () => {
  it("uses contextual percentage semantics from the keypad", () => {
    let state = type("200");
    state = run(state, [op("+"), ...digits("10"), { kind: "postfix", op: "percent" }, equals]);
    expect(expressionText(state)).toBe("200 + 10%");
    expect(state.result).toBe("220");
  });
});

describe("parentheses", () => {
  it("opens and closes intelligently", () => {
    let state = run(createInitialState(), [
      { kind: "paren" },
      ...digits("2"),
      op("+"),
      ...digits("3"),
      { kind: "paren" },
    ]);
    expect(expressionText(state)).toBe("(2 + 3)");
    state = run(state, [op("*"), ...digits("4"), equals]);
    expect(state.result).toBe("20");
  });

  it("connects a value to an opening parenthesis with implicit multiplication", () => {
    let state = type("2");
    state = run(state, [{ kind: "paren" }, ...digits("3"), { kind: "paren" }, equals]);
    expect(expressionText(state)).toBe("2 × (3)");
    expect(state.result).toBe("6");
  });

  it("does not close a parenthesis that was never opened", () => {
    const state = run(type("5"), [{ kind: "paren" }]);
    expect(expressionText(state)).toBe("5 × (");
  });
});

describe("negate", () => {
  it("toggles the sign of the trailing number", () => {
    let state = type("42");
    state = run(state, [negate]);
    expect(expressionText(state)).toBe("−42");
    state = run(state, [negate]);
    expect(expressionText(state)).toBe("42");
  });

  it("signs a constant", () => {
    const state = run(createInitialState(), [{ kind: "constant", name: "pi" }, negate]);
    expect(expressionText(state)).toBe("−π");
  });

  it("adds a sign when an operand is expected", () => {
    let state = type("5");
    state = run(state, [op("*"), negate, ...digits("2"), equals]);
    expect(state.result).toBe("−10");
  });
});

describe("backspace and clear", () => {
  it("removes one character at a time", () => {
    let state = type("12.5");
    state = run(state, [backspace]);
    expect(expressionText(state)).toBe("12.");
    state = run(state, [backspace, backspace]);
    expect(expressionText(state)).toBe("1");
  });

  it("removes whole tokens", () => {
    let state = run(type("2"), [{ kind: "function", name: "sin" }, ...digits("30")]);
    state = run(state, [backspace, backspace]);
    expect(expressionText(state)).toBe("2 × sin(");
    state = run(state, [backspace]);
    expect(expressionText(state)).toBe("2 × sin");
    state = run(state, [backspace, backspace]);
    expect(expressionText(state)).toBe("2");
  });

  it("returns to editing after a result without losing the expression", () => {
    let state = run(type("2"), [op("+"), ...digits("3"), equals]);
    state = run(state, [backspace]);
    expect(state.result).toBeNull();
    expect(state.evaluated).toBe(false);
    expect(expressionText(state)).toBe("2 + 3");
    state = run(state, [backspace]);
    expect(expressionText(state)).toBe("2 + ");
  });

  it("labels the clear key C while typing and AC when empty", () => {
    expect(clearLabel(createInitialState())).toBe("AC");
    expect(clearLabel(type("42"))).toBe("C");
  });

  it("clears the expression first, then everything", () => {
    let state = run(type("2"), [op("+"), ...digits("3"), equals]);
    state = run(state, [...digits("7"), clear]);
    expect(expressionText(state)).toBe("");
    expect(state.answer).toBe("5");
    state = run(state, [clear]);
    expect(state.answer).toBeNull();
    expect(state.repeat).toBeNull();
  });

  it("clears an error without clearing the expression", () => {
    let state = run(type("1"), [op("/"), ...digits("0"), equals]);
    expect(state.error).toBe("Cannot divide by zero.");
    state = run(state, [clear]);
    expect(state.error).toBeNull();
    expect(expressionText(state)).toBe("");
  });
});

describe("scientific keys", () => {
  it("inserts a function with its opening parenthesis", () => {
    const state = run(createInitialState(), [
      { kind: "function", name: "sin" },
      ...digits("30"),
      equals,
    ]);
    expect(expressionText(state)).toBe("sin(30");
    expect(state.result).toBe("0.5");
  });

  it("inserts constants and powers", () => {
    let state = run(createInitialState(), [{ kind: "constant", name: "pi" }]);
    expect(expressionText(state)).toBe("π");
    state = run(type("2"), [{ kind: "postfix", op: "square" }]);
    expect(expressionText(state)).toBe("2²");
    state = run(state, [equals]);
    expect(state.result).toBe("4");
  });

  it("inserts a power operator", () => {
    const state = run(type("2"), [op("^"), ...digits("10"), equals]);
    expect(expressionText(state)).toBe("2^10");
    expect(state.result).toBe("1024");
  });

  it("uses implicit multiplication between a number and a constant", () => {
    let state = type("2");
    state = run(state, [{ kind: "constant", name: "pi" }, equals]);
    expect(expressionText(state)).toBe("2 × π");
    expect(state.result).toBe("6.28318530717959");
  });
});

describe("memory", () => {
  const memory = (operation: "mc" | "mr" | "m+" | "m-" | "ms"): CalcKey => ({
    kind: "memory",
    op: operation,
  });

  it("stores, recalls, accumulates and clears", () => {
    let state = run(type("12"), [memory("ms")]);
    expect(state.memory).toBe("12");
    state = run(state, [clear, clear, ...digits("5"), memory("m+")]);
    expect(state.memory).toBe("17");
    state = run(state, [clear, ...digits("2"), memory("m-")]);
    expect(state.memory).toBe("15");
    state = run(state, [clear, clear, memory("mr")]);
    expect(expressionText(state)).toBe("15");
    state = run(state, [memory("mc")]);
    expect(state.memory).toBeNull();
  });

  it("stores the value of an unevaluated expression", () => {
    const state = run(type("2"), [op("+"), ...digits("3"), memory("ms")]);
    expect(state.memory).toBe("5");
  });

  it("does nothing when recalling from empty memory", () => {
    const state = run(createInitialState(), [memory("mr")]);
    expect(expressionText(state)).toBe("");
  });
});

describe("paste and insertion", () => {
  it("accepts a pasted expression", () => {
    const state = run(createInitialState(), [{ kind: "paste", text: "2(3+4) ÷ 7" }]);
    expect(expressionText(state)).toBe("2 × (3 + 4) ÷ 7");
    const done = run(state, [equals]);
    expect(done.result).toBe("2");
  });

  it("rejects text that is not an expression without losing state", () => {
    const state = run(type("9"), [{ kind: "insert", text: "hello" }]);
    expect(state.error).not.toBeNull();
    expect(expressionText(state)).toBe("9");
  });

  it("inserts a value from history", () => {
    let state = type("2");
    state = run(state, [op("+"), { kind: "insert", text: "40" }, equals]);
    expect(expressionText(state)).toBe("2 + 40");
    expect(state.result).toBe("42");
  });
});

describe("modes and angle units", () => {
  it("toggles mode and angle unit", () => {
    let state = run(createInitialState(), [{ kind: "setMode", mode: "scientific" }]);
    expect(state.mode).toBe("scientific");
    state = run(state, [{ kind: "toggleAngle" }]);
    expect(state.angleUnit).toBe("rad");
    state = run(state, [{ kind: "toggleAngle" }]);
    expect(state.angleUnit).toBe("deg");
  });

  it("uses the current angle unit for evaluation", () => {
    const state = run(createInitialState(), [
      { kind: "toggleAngle" },
      { kind: "function", name: "sin" },
      ...digits("1"),
      equals,
    ]);
    expect(state.result).toBe("0.841470984807897");
  });
});

describe("feedback events", () => {
  it("emits semantic events for interface feedback", () => {
    const first = press(createInitialState(), { kind: "digit", value: "5" }, context);
    expect(first.events).toEqual(["digit"]);
    const second = press(first.state, equals, context);
    expect(second.events).toEqual(["equals", "result"]);
    const third = press(run(type("1"), [op("/"), ...digits("0")]), equals, context);
    expect(third.events).toEqual(["error"]);
  });
});

describe("token rendering", () => {
  it("renders superscripts and inverse functions", () => {
    expect(
      renderTokens([
        { type: "num", text: "5" },
        { type: "postfix", kind: "inverse" },
      ]),
    ).toBe("5⁻¹");
    expect(renderTokens([{ type: "fn", name: "asin" }])).toBe("sin⁻¹");
    expect(renderTokens([{ type: "fn", name: "cbrt" }])).toBe("∛");
    expect(renderTokens([{ type: "fn", name: "asin" }, { type: "lparen" }])).toBe("sin⁻¹(");
  });
});
