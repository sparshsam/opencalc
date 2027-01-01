/**
 * Local persistence adapter. The interface is deliberately tiny so future
 *native platforms can bind it to platform storage without touching state
 * code. Every read and write is guarded: storage may be unavailable (private
 * mode), full (quota) or corrupted by another writer.
 */
export interface KeyValueStore {
  readonly kind: "local" | "memory";
  get(key: string): string | null;
  set(key: string, value: string): boolean;
  remove(key: string): void;
}

export const STORAGE_KEYS = {
  settings: "opencalc.settings.v1",
  history: "opencalc.history.v1",
  memory: "opencalc.memory.v1",
} as const;

export function createMemoryStore(initial: Record<string, string> = {}): KeyValueStore {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    kind: "memory",
    get: (key) => data.get(key) ?? null,
    set: (key, value) => {
      data.set(key, value);
      return true;
    },
    remove: (key) => {
      data.delete(key);
    },
  };
}

export function createLocalStore(): KeyValueStore {
  const memoryFallback = createMemoryStore();
  let available = false;
  try {
    if (typeof localStorage !== "undefined") {
      const probe = "opencalc.probe";
      localStorage.setItem(probe, "1");
      localStorage.removeItem(probe);
      available = true;
    }
  } catch {
    available = false;
  }
  if (!available) return memoryFallback;
  return {
    kind: "local",
    get: (key) => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set: (key, value) => {
      try {
        localStorage.setItem(key, value);
        return true;
      } catch {
        return false;
      }
    },
    remove: (key) => {
      try {
        localStorage.removeItem(key);
      } catch {
        /* Nothing to clean up. */
      }
    },
  };
}

export interface ReadResult<T> {
  value: T;
  /** True when stored data was missing, malformed or unreadable. */
  repaired: boolean;
}

export function readJson<T>(
  store: KeyValueStore,
  key: string,
  parse: (raw: unknown) => { value: T; repaired: boolean },
  fallback: T,
): ReadResult<T> {
  const raw = store.get(key);
  if (raw === null) return { value: fallback, repaired: false };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { value: fallback, repaired: true };
  }
  const result = parse(parsed);
  return { value: result.value, repaired: result.repaired };
}

export function writeJson(store: KeyValueStore, key: string, value: unknown): boolean {
  try {
    return store.set(key, JSON.stringify(value));
  } catch {
    return false;
  }
}
