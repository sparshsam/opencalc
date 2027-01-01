import type { CalcKey, CalcState } from "../state/calculator";
import { clearLabel } from "../state/calculator";
import { BackspaceIcon } from "./icons";

export interface KeypadProps {
  readonly state: CalcState;
  readonly onKey: (key: CalcKey) => void;
}

/**
 * Standard 4-column keypad. Every key is a real button with an accessible
 * name; symbols keep their aria-labels so screen readers say "Divide", not
 * "division slash".
 */
export function Keypad({ state, onKey }: KeypadProps) {
  const clear = clearLabel(state);
  const digit = (value: string): CalcKey => ({ kind: "digit", value });

  return (
    <div className="pad" role="group" aria-label="Calculator keypad">
      <button
        type="button"
        className="key key-fn"
        aria-label={clear === "AC" ? "Clear all" : "Clear"}
        onClick={() => onKey({ kind: "clear" })}
      >
        {clear}
      </button>
      <button
        type="button"
        className="key key-fn"
        aria-label="Parenthesis"
        onClick={() => onKey({ kind: "paren" })}
      >
        ( )
      </button>
      <button
        type="button"
        className="key key-fn"
        aria-label="Percent"
        onClick={() => onKey({ kind: "postfix", op: "percent" })}
      >
        %
      </button>
      <button
        type="button"
        className="key key-fn"
        aria-label="Backspace"
        onClick={() => onKey({ kind: "backspace" })}
      >
        <BackspaceIcon />
      </button>

      <button type="button" className="key" onClick={() => onKey(digit("7"))}>
        7
      </button>
      <button type="button" className="key" onClick={() => onKey(digit("8"))}>
        8
      </button>
      <button type="button" className="key" onClick={() => onKey(digit("9"))}>
        9
      </button>
      <button
        type="button"
        className="key key-op"
        aria-label="Divide"
        onClick={() => onKey({ kind: "operator", op: "/" })}
      >
        ÷
      </button>

      <button type="button" className="key" onClick={() => onKey(digit("4"))}>
        4
      </button>
      <button type="button" className="key" onClick={() => onKey(digit("5"))}>
        5
      </button>
      <button type="button" className="key" onClick={() => onKey(digit("6"))}>
        6
      </button>
      <button
        type="button"
        className="key key-op"
        aria-label="Multiply"
        onClick={() => onKey({ kind: "operator", op: "*" })}
      >
        ×
      </button>

      <button type="button" className="key" onClick={() => onKey(digit("1"))}>
        1
      </button>
      <button type="button" className="key" onClick={() => onKey(digit("2"))}>
        2
      </button>
      <button type="button" className="key" onClick={() => onKey(digit("3"))}>
        3
      </button>
      <button
        type="button"
        className="key key-op"
        aria-label="Minus"
        onClick={() => onKey({ kind: "operator", op: "-" })}
      >
        −
      </button>

      <button
        type="button"
        className="key key-fn"
        aria-label="Toggle sign"
        onClick={() => onKey({ kind: "negate" })}
      >
        ±
      </button>
      <button type="button" className="key" onClick={() => onKey(digit("0"))}>
        0
      </button>
      <button
        type="button"
        className="key"
        aria-label="Decimal point"
        onClick={() => onKey({ kind: "decimal" })}
      >
        .
      </button>
      <button
        type="button"
        className="key key-op"
        aria-label="Plus"
        onClick={() => onKey({ kind: "operator", op: "+" })}
      >
        +
      </button>

      <button
        type="button"
        className="key key-accent key-wide"
        aria-label="Equals"
        onClick={() => onKey({ kind: "equals" })}
      >
        =
      </button>
    </div>
  );
}
