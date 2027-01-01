import type { CalcKey, MemoryOperation } from "../state/calculator";

export interface MemoryRowProps {
  readonly memory: string | null;
  readonly onKey: (key: CalcKey) => void;
}

interface MemoryKeySpec {
  readonly op: MemoryOperation;
  readonly label: string;
  readonly spoken: string;
  readonly needsValue: boolean;
}

const KEYS: readonly MemoryKeySpec[] = [
  { op: "mc", label: "MC", spoken: "Memory clear", needsValue: true },
  { op: "mr", label: "MR", spoken: "Memory recall", needsValue: true },
  { op: "m+", label: "M+", spoken: "Memory add", needsValue: false },
  { op: "m-", label: "M−", spoken: "Memory subtract", needsValue: false },
  { op: "ms", label: "MS", spoken: "Memory store", needsValue: false },
];

/** Memory strip: MC, MR, M+, M−, MS with visible stored-state indication. */
export function MemoryRow({ memory, onKey }: MemoryRowProps) {
  const empty = memory === null;
  return (
    <div className="memory-row" role="group" aria-label="Memory">
      {KEYS.map((spec) => {
        const disabled = spec.needsValue && empty;
        return (
          <button
            key={spec.op}
            type="button"
            className="mem-key"
            aria-label={spec.spoken}
            aria-disabled={disabled ? "true" : undefined}
            data-active={!disabled && spec.needsValue ? "true" : undefined}
            onClick={() => {
              if (disabled) return;
              onKey({ kind: "memory", op: spec.op });
            }}
          >
            {spec.label}
          </button>
        );
      })}
    </div>
  );
}
