import type { CalcState } from "../state/calculator";
import { CopyIcon, ExpressionTokens } from "./icons";

export interface DisplayProps {
  readonly state: CalcState;
  /** Formatted result text, or "" when the expression is incomplete. */
  readonly result: string;
  /** True when the result is a live preview rather than an evaluated answer. */
  readonly preview: boolean;
  readonly canCopy: boolean;
  readonly copied: boolean;
  /** Increments once per rejected submission so the error shake replays. */
  readonly errorPulse: number;
  readonly onCopy: () => void;
  readonly decimalSeparator: "." | ",";
}

/** Adaptive result size so long numbers remain legible without wrapping. */
export function resultSize(text: string): "" | "lg" | "md" | "sm" | "xs" {
  if (text.length <= 8) return "";
  if (text.length <= 10) return "lg";
  if (text.length <= 13) return "md";
  if (text.length <= 16) return "sm";
  return "xs";
}

export function Display({
  state,
  result,
  preview,
  canCopy,
  copied,
  errorPulse,
  onCopy,
  decimalSeparator,
}: DisplayProps) {
  const size = resultSize(result);
  return (
    <section className="display" aria-label="Calculator display">
      <div className="display-toolbar">
        <div className="chips">
          {state.mode === "scientific" ? (
            <span className="chip">{state.angleUnit === "deg" ? "DEG" : "RAD"}</span>
          ) : null}
          {state.inverse ? <span className="chip chip-accent">2nd</span> : null}
          {state.memory !== null ? (
            <span className="chip chip-accent" title="A value is stored in memory">
              M
            </span>
          ) : null}
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label="Copy result"
          title="Copy result"
          onClick={onCopy}
          disabled={!canCopy}
        >
          <CopyIcon />
        </button>
      </div>
      <div className="expression" data-empty={state.tokens.length === 0 ? "true" : undefined}>
        <ExpressionTokens tokens={state.tokens} decimalSeparator={decimalSeparator} />
      </div>
      <div className="result-row">
        {state.error ? (
          <div className="result" data-error="true" key={`error-${errorPulse}`}>
            {state.error}
          </div>
        ) : (
          <div
            className="result"
            data-size={size || undefined}
            data-preview={preview ? "true" : undefined}
          >
            {result}
          </div>
        )}
      </div>
      <div className="copied-note" aria-hidden={!copied}>
        {copied ? "Copied" : ""}
      </div>
    </section>
  );
}
