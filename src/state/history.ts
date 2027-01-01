/**
 * Calculation history: newest first, bounded, validated on read. History never
 * leaves the device; persistence is optional and can be turned off.
 */
export interface HistoryEntry {
  id: string;
  /** Expression as shown on the display. */
  expression: string;
  /** Formatted result as shown on the display. */
  result: string;
  /** Canonical (unformatted) result for reuse in a new expression. */
  plain: string;
  /** Epoch milliseconds. */
  createdAt: number;
}

export const HISTORY_LIMIT = 200;

export function createHistoryEntry(
  expression: string,
  result: string,
  plain: string,
  createdAt = Date.now(),
): HistoryEntry {
  const random = Math.random().toString(36).slice(2, 8);
  return { id: `${createdAt.toString(36)}-${random}`, expression, result, plain, createdAt };
}

export function addHistoryEntry(
  entries: readonly HistoryEntry[],
  entry: HistoryEntry,
): HistoryEntry[] {
  return [entry, ...entries].slice(0, HISTORY_LIMIT);
}

export function removeHistoryEntry(entries: readonly HistoryEntry[], id: string): HistoryEntry[] {
  return entries.filter((entry) => entry.id !== id);
}

export interface ParsedHistory {
  entries: HistoryEntry[];
  repaired: boolean;
}

export function parseHistory(raw: unknown): ParsedHistory {
  if (raw === null || raw === undefined) return { entries: [], repaired: false };
  if (!Array.isArray(raw)) return { entries: [], repaired: true };
  let repaired = false;
  const entries: HistoryEntry[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) {
      repaired = true;
      continue;
    }
    const candidate = item as Record<string, unknown>;
    const expression = candidate.expression;
    const result = candidate.result;
    const plain = candidate.plain;
    const createdAt = candidate.createdAt;
    const id = candidate.id;
    if (
      typeof expression !== "string" ||
      typeof result !== "string" ||
      typeof plain !== "string" ||
      typeof createdAt !== "number" ||
      typeof id !== "string"
    ) {
      repaired = true;
      continue;
    }
    entries.push({ id, expression, result, plain, createdAt });
  }
  if (entries.length > HISTORY_LIMIT) {
    repaired = true;
    entries.length = HISTORY_LIMIT;
  }
  return { entries, repaired };
}

export function formatHistoryTime(createdAt: number): string {
  const date = new Date(createdAt);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
