import { tokenizeText, type Token } from "../engine";
import { formatHistoryTime, type HistoryEntry } from "../state/history";
import { CopyIcon, ExpressionTokens, RestoreIcon, TrashIcon } from "./icons";
import { Sheet } from "./Sheet";

export interface HistoryPanelProps {
  readonly entries: readonly HistoryEntry[];
  readonly decimalSeparator: "." | ",";
  readonly grouping: "none" | "space" | "comma";
  readonly onUseResult: (entry: HistoryEntry) => void;
  readonly onRestore: (entry: HistoryEntry) => void;
  readonly onCopy: (entry: HistoryEntry) => void;
  readonly onDelete: (id: string) => void;
  readonly onClear: () => void;
  readonly onClose: () => void;
}

function parseExpression(
  expression: string,
  decimalSeparator: "." | ",",
  grouping: "none" | "space" | "comma",
): Token[] | null {
  try {
    return tokenizeText(expression, { decimalSeparator, grouping });
  } catch {
    return null;
  }
}

export function HistoryPanel({
  entries,
  decimalSeparator,
  grouping,
  onUseResult,
  onRestore,
  onCopy,
  onDelete,
  onClear,
  onClose,
}: HistoryPanelProps) {
  return (
    <Sheet
      title="History"
      onClose={onClose}
      footer={
        entries.length > 0 ? (
          <button type="button" className="text-button text-button-quiet" onClick={onClear}>
            Clear history
          </button>
        ) : undefined
      }
    >
      {entries.length === 0 ? (
        <div className="empty-state">
          <h3>No calculations yet</h3>
          <p>
            Press equals and each finished calculation will appear here — kept only on this device.
          </p>
        </div>
      ) : (
        <ul className="history-list">
          {entries.map((entry) => {
            const tokens = parseExpression(entry.expression, decimalSeparator, grouping);
            return (
              <li className="history-item" key={entry.id}>
                <button
                  type="button"
                  className="history-calculation"
                  aria-label={`Use result ${entry.result} from ${entry.expression}`}
                  onClick={() => onUseResult(entry)}
                >
                  <span className="history-expression">
                    {tokens ? (
                      <ExpressionTokens tokens={tokens} decimalSeparator={decimalSeparator} />
                    ) : (
                      entry.expression
                    )}
                  </span>
                  <span className="history-result">{entry.result}</span>
                </button>
                <div className="history-meta">
                  <span className="history-time">{formatHistoryTime(entry.createdAt)}</span>
                  <div className="history-actions">
                    <button
                      type="button"
                      className="history-action"
                      aria-label={`Restore expression ${entry.expression}`}
                      title="Restore expression"
                      onClick={() => onRestore(entry)}
                    >
                      <RestoreIcon />
                    </button>
                    <button
                      type="button"
                      className="history-action"
                      aria-label={`Copy result ${entry.result}`}
                      title="Copy result"
                      onClick={() => onCopy(entry)}
                    >
                      <CopyIcon />
                    </button>
                    <button
                      type="button"
                      className="history-action"
                      aria-label={`Delete calculation ${entry.expression}`}
                      title="Delete"
                      onClick={() => onDelete(entry.id)}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}
