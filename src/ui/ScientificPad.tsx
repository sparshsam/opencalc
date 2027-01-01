import type { CalcKey, CalcState } from "../state/calculator";

export interface ScientificPadProps {
  readonly state: CalcState;
  readonly onKey: (key: CalcKey) => void;
}

const SUP = "−1";

/**
 * Scientific functions, always reachable in portrait — no rotation needed.
 * The second-function key swaps sin/cos/tan for their inverses and exp for
 * ×10ˣ. Missing Geist glyphs (ʸ, ⁻, ∛) are rendered as HTML superscripts with
 * readable aria-labels, matching the expression line.
 */
export function ScientificPad({ state, onKey }: ScientificPadProps) {
  const inverse = state.inverse;
  const trig = (base: "sin" | "cos" | "tan") => {
    const name = inverse ? (`a${base}` as "asin" | "acos" | "atan") : base;
    const label = inverse ? (
      <>
        {base}
        <sup>{SUP}</sup>
      </>
    ) : (
      base
    );
    const spoken = inverse
      ? `Inverse ${base === "sin" ? "sine" : base === "cos" ? "cosine" : "tangent"}`
      : base === "sin"
        ? "Sine"
        : base === "cos"
          ? "Cosine"
          : "Tangent";
    return (
      <button
        type="button"
        className="key key-sci"
        aria-label={spoken}
        onClick={() => onKey({ kind: "function", name })}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="pad pad-sci" role="group" aria-label="Scientific functions">
      <button
        type="button"
        className="key key-sci"
        aria-label="Second functions"
        aria-pressed={inverse}
        onClick={() => onKey({ kind: "toggleInverse" })}
      >
        2nd
      </button>
      <button
        type="button"
        className="key key-sci"
        data-unit="true"
        aria-label={
          state.angleUnit === "deg" ? "Degrees. Switch to radians" : "Radians. Switch to degrees"
        }
        onClick={() => onKey({ kind: "toggleAngle" })}
      >
        {state.angleUnit === "deg" ? "DEG" : "RAD"}
      </button>
      <button
        type="button"
        className="key key-sci"
        aria-label="Square"
        onClick={() => onKey({ kind: "postfix", op: "square" })}
      >
        x<sup>2</sup>
      </button>
      <button
        type="button"
        className="key key-sci"
        aria-label="Cube"
        onClick={() => onKey({ kind: "postfix", op: "cube" })}
      >
        x<sup>3</sup>
      </button>
      <button
        type="button"
        className="key key-sci"
        aria-label="Power"
        onClick={() => onKey({ kind: "operator", op: "^" })}
      >
        x<sup>y</sup>
      </button>

      <button
        type="button"
        className="key key-sci"
        aria-label="Square root"
        onClick={() => onKey({ kind: "function", name: "sqrt" })}
      >
        √
      </button>
      <button
        type="button"
        className="key key-sci"
        aria-label="Cube root"
        onClick={() => onKey({ kind: "function", name: "cbrt" })}
      >
        <sup>3</sup>√
      </button>
      <button
        type="button"
        className="key key-sci"
        aria-label="Root"
        onClick={() => onKey({ kind: "operator", op: "root" })}
      >
        <sup>y</sup>√
      </button>
      <button
        type="button"
        className="key key-sci"
        aria-label="Reciprocal"
        onClick={() => onKey({ kind: "postfix", op: "inverse" })}
      >
        x<sup>{SUP}</sup>
      </button>
      <button
        type="button"
        className="key key-sci"
        aria-label="Factorial"
        onClick={() => onKey({ kind: "postfix", op: "factorial" })}
      >
        n!
      </button>

      {trig("sin")}
      {trig("cos")}
      {trig("tan")}
      <button
        type="button"
        className="key key-sci"
        aria-label="Natural logarithm"
        onClick={() => onKey({ kind: "function", name: "ln" })}
      >
        ln
      </button>
      <button
        type="button"
        className="key key-sci"
        aria-label="Base 10 logarithm"
        onClick={() => onKey({ kind: "function", name: "log" })}
      >
        log
      </button>

      <button
        type="button"
        className="key key-sci"
        aria-label="Absolute value"
        onClick={() => onKey({ kind: "function", name: "abs" })}
      >
        |x|
      </button>
      <button
        type="button"
        className="key key-sci"
        aria-label="Pi"
        onClick={() => onKey({ kind: "constant", name: "pi" })}
      >
        π
      </button>
      <button
        type="button"
        className="key key-sci"
        aria-label="Euler's number"
        onClick={() => onKey({ kind: "constant", name: "e" })}
      >
        e
      </button>
      {inverse ? (
        <button
          type="button"
          className="key key-sci"
          aria-label="Times ten to the power"
          onClick={() =>
            onKey({
              kind: "sequence",
              tokens: [
                { type: "op", op: "*" },
                { type: "num", text: "10" },
                { type: "op", op: "^" },
              ],
            })
          }
        >
          ×10<sup>x</sup>
        </button>
      ) : (
        <button
          type="button"
          className="key key-sci"
          aria-label="Exponential e to the power"
          onClick={() => onKey({ kind: "function", name: "exp" })}
        >
          e<sup>x</sup>
        </button>
      )}
      <button
        type="button"
        className="key key-sci"
        aria-label="Modulo"
        onClick={() => onKey({ kind: "operator", op: "mod" })}
      >
        mod
      </button>
    </div>
  );
}
