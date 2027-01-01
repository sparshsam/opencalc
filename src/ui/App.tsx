import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { version as appVersion } from "../../package.json";
import { calculateTokens, formatValue, renderTokens, type RepeatOperation } from "../engine";
import { Decimal } from "../engine/decimal";
import { detectCapabilities } from "../platform/capabilities";
import { copyText } from "../platform/clipboard";
import { createFeedback } from "../platform/feedback";
import { clearOfflineCache, watchForUpdates } from "../platform/pwa";
import {
  createLocalStore,
  readJson,
  STORAGE_KEYS,
  writeJson,
  type KeyValueStore,
} from "../platform/storage";
import {
  createInitialState,
  press,
  type CalcKey,
  type CalcState,
  type MemoryOperation,
} from "../state/calculator";
import {
  addHistoryEntry,
  createHistoryEntry,
  parseHistory,
  removeHistoryEntry,
  type HistoryEntry,
} from "../state/history";
import { DEFAULT_SETTINGS, parseSettings, type Settings } from "../state/settings";
import { Display } from "./Display";
import { HistoryIcon, SettingsIcon } from "./icons";
import { Keypad } from "./Keypad";
import { MemoryRow } from "./MemoryRow";
import { ScientificPad } from "./ScientificPad";
import { HistoryPanel } from "./HistoryPanel";
import { SettingsPanel } from "./SettingsPanel";

function loadSettings(store: KeyValueStore): Settings {
  const result = readJson<Settings>(
    store,
    STORAGE_KEYS.settings,
    (raw) => {
      const parsed = parseSettings(raw);
      return { value: parsed.settings, repaired: parsed.repaired };
    },
    DEFAULT_SETTINGS,
  );
  return result.value;
}

function loadHistory(store: KeyValueStore, enabled: boolean): HistoryEntry[] {
  if (!enabled) return [];
  const result = readJson<HistoryEntry[]>(
    store,
    STORAGE_KEYS.history,
    (raw) => {
      const parsed = parseHistory(raw);
      return { value: parsed.entries, repaired: parsed.repaired };
    },
    [],
  );
  return result.value;
}

function loadMemory(store: KeyValueStore): string | null {
  const raw = store.get(STORAGE_KEYS.memory);
  if (raw === null) return null;
  try {
    const value = new Decimal(raw);
    return value.isFinite() ? raw : null;
  } catch {
    return null;
  }
}

/* ---------- repeat-equals expression rendering (display only) ---------- */

type AstNode = RepeatOperation["right"];

const OP_TEXT: Record<string, string> = {
  "+": " + ",
  "-": " − ",
  "*": " × ",
  "/": " ÷ ",
  "^": "^",
  root: " ʸ√ ",
  mod: " mod ",
};
const OP_PREC: Record<string, number> = {
  "+": 1,
  "-": 1,
  "*": 2,
  "/": 2,
  mod: 2,
  "^": 3,
  root: 3,
};
const FN_OPEN: Record<string, string> = {
  sin: "sin(",
  cos: "cos(",
  tan: "tan(",
  asin: "sin⁻¹(",
  acos: "cos⁻¹(",
  atan: "tan⁻¹(",
  ln: "ln(",
  log: "log(",
  sqrt: "√(",
  cbrt: "∛(",
  abs: "abs(",
  exp: "exp(",
};
const POSTFIX_TEXT: Record<string, string> = {
  percent: "%",
  factorial: "!",
  square: "²",
  cube: "³",
  inverse: "⁻¹",
};

function renderAst(node: AstNode, parentPrec = 0, isRight = false): string {
  switch (node.kind) {
    case "num":
      return node.value.toString();
    case "const":
      return node.name === "pi" ? "π" : "e";
    case "neg":
      return `−${renderAst(node.arg, 4)}`;
    case "fn":
      return `${FN_OPEN[node.name] ?? `${node.name}(`}${renderAst(node.arg, 0)})`;
    case "postfix":
      return `${renderAst(node.arg, 4)}${POSTFIX_TEXT[node.op] ?? ""}`;
    case "bin": {
      const prec = OP_PREC[node.op] ?? 0;
      const left = renderAst(node.left, prec, false);
      const right = renderAst(node.right, prec, true);
      const text = `${left}${OP_TEXT[node.op]}${right}`;
      const wrap =
        prec < parentPrec ||
        (prec === parentPrec &&
          ((isRight && node.op !== "^" && node.op !== "root") ||
            (!isRight && (node.op === "^" || node.op === "root"))));
      return wrap ? `(${text})` : text;
    }
  }
}

function repeatExpression(before: CalcState): string | null {
  if (!before.repeat || !before.evaluated || !before.result) return null;
  const op = before.repeat.op;
  return `${before.result}${OP_TEXT[op]}${renderAst(before.repeat.right, OP_PREC[op] ?? 0, true)}`;
}

/* ---------- theme application (EXP-MD7) ---------- */

let themeSwitchGeneration = 0;

/** Runs callback after the next paint (double rAF) with a timer fallback. */
function afterNextPaint(callback: () => void): void {
  if (typeof window === "undefined") return;
  if (typeof window.requestAnimationFrame === "function") {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(callback);
    });
  } else {
    window.setTimeout(callback, 0);
  }
}

function applyResolvedTheme(resolved: "light" | "dark"): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (root.dataset.theme !== resolved) {
    // Suppress transitions while the new palette paints, then restore them.
    root.classList.add("theme-switching");
    root.dataset.theme = resolved;
    const generation = ++themeSwitchGeneration;
    afterNextPaint(() => {
      if (themeSwitchGeneration === generation) root.classList.remove("theme-switching");
    });
  }
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", resolved === "light" ? "#f4f2ec" : "#0e100f");
}

export function App() {
  const [store] = useState<KeyValueStore>(() => createLocalStore());
  const [capabilities] = useState(() => detectCapabilities());
  const [settings, setSettings] = useState<Settings>(() => loadSettings(store));
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    loadHistory(store, settings.historyEnabled),
  );
  const [calc, setCalc] = useState<CalcState>(() =>
    createInitialState({
      mode: "standard",
      angleUnit: settings.angleUnit,
      memory: loadMemory(store),
    }),
  );
  const [sheet, setSheet] = useState<null | "history" | "settings">(null);
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [errorPulse, setErrorPulse] = useState(0);
  const [updateReady, setUpdateReady] = useState(false);
  const copyTimer = useRef<number | null>(null);
  // Last input modality: Tab means keyboard focus; pointer clicks mean the
  // focused button is just a leftover from the click (e.g. dialog return).
  const inputModality = useRef<"pointer" | "keyboard">("keyboard");
  // Synchronous mirrors of calc/settings. React state updates are async, so
  // rapid key events (e.g. synthetic typing on WebKit) must read the latest
  // values from refs instead of a stale closure.
  const calcRef = useRef(calc);
  const settingsRef = useRef(settings);

  const [feedback] = useState(() =>
    createFeedback(capabilities, { haptics: settings.haptics, sound: settings.sound }),
  );

  const announce = useCallback((text: string) => setAnnouncement(text), []);

  /* ---------- feedback lifecycle ---------- */
  useEffect(() => () => feedback.dispose(), [feedback]);
  useEffect(() => {
    feedback.update({ haptics: settings.haptics, sound: settings.sound });
  }, [feedback, settings.haptics, settings.sound]);

  /* ---------- persistence ---------- */
  useEffect(() => {
    writeJson(store, STORAGE_KEYS.settings, settings);
  }, [store, settings]);

  useEffect(() => {
    if (settings.historyEnabled) writeJson(store, STORAGE_KEYS.history, history);
    else store.remove(STORAGE_KEYS.history);
  }, [store, settings.historyEnabled, history]);

  useEffect(() => {
    if (calc.memory === null) store.remove(STORAGE_KEYS.memory);
    else store.set(STORAGE_KEYS.memory, calc.memory);
  }, [store, calc.memory]);

  /* ---------- theme ---------- */
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: light)")
        : null;
    const apply = () => {
      const resolved: "light" | "dark" =
        settings.theme === "system" ? (mq?.matches ? "light" : "dark") : settings.theme;
      applyResolvedTheme(resolved);
    };
    apply();
    if (settings.theme === "system" && mq) {
      mq.addEventListener("change", apply);
      return () => mq.removeEventListener("change", apply);
    }
    return undefined;
  }, [settings.theme]);

  /* ---------- settings -> calculator angle unit ---------- */
  const applySettings = useCallback((patch: Partial<Settings>) => {
    const nextSettings = { ...settingsRef.current, ...patch };
    settingsRef.current = nextSettings;
    setSettings(nextSettings);
    const { angleUnit } = patch;
    if (angleUnit !== undefined && calcRef.current.angleUnit !== angleUnit) {
      const nextCalc = { ...calcRef.current, angleUnit };
      calcRef.current = nextCalc;
      setCalc(nextCalc);
    }
  }, []);

  /* ---------- input modality tracking ---------- */
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const markPointer = () => {
      inputModality.current = "pointer";
    };
    const markKeyboard = (event: KeyboardEvent) => {
      if (event.key === "Tab") inputModality.current = "keyboard";
    };
    document.addEventListener("pointerdown", markPointer, true);
    document.addEventListener("keydown", markKeyboard, true);
    return () => {
      document.removeEventListener("pointerdown", markPointer, true);
      document.removeEventListener("keydown", markKeyboard, true);
    };
  }, []);

  /* ---------- pointer clicks release button focus ---------- */
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const onClick = (event: MouseEvent) => {
      if (event.detail === 0) return; // keyboard activation keeps focus for a11y
      const target = event.target as HTMLElement | null;
      const button = target?.closest("button");
      if (button && !button.closest("dialog")) button.blur();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  /* ---------- service-worker update detection ---------- */
  useEffect(() => {
    const watcher = watchForUpdates(() => setUpdateReady(true));
    return () => watcher.dispose();
  }, []);

  /* ---------- dispatch ---------- */
  const dispatch = useCallback(
    (key: CalcKey) => {
      const before = calcRef.current;
      const currentSettings = settingsRef.current;
      const outcome = press(before, key, {
        format: {
          angleUnit: before.angleUnit,
          grouping: currentSettings.grouping,
          decimalSeparator: currentSettings.decimalSeparator,
        },
      });
      const next = outcome.state;
      calcRef.current = next;

      if (
        key.kind === "equals" &&
        next.evaluated &&
        !next.error &&
        next.result !== null &&
        next.resultPlain !== null
      ) {
        const expression = before.evaluated
          ? repeatExpression(before)
          : renderTokens(before.tokens, currentSettings.decimalSeparator);
        if (expression) {
          setHistory((entries) =>
            addHistoryEntry(
              entries,
              createHistoryEntry(expression, next.result as string, next.resultPlain as string),
            ),
          );
        }
      }

      setCalc(next);
      if (next.angleUnit !== before.angleUnit) {
        const nextSettings = { ...settingsRef.current, angleUnit: next.angleUnit };
        settingsRef.current = nextSettings;
        setSettings(nextSettings);
      }
      for (const event of outcome.events) feedback.emit(event);

      if (outcome.events.includes("error")) {
        // One validation pulse per rejected submission (EXP-MD3).
        setErrorPulse((pulse) => pulse + 1);
      }
      if (next.error && next.error !== before.error) {
        announce(`Error: ${next.error}`);
      } else if (key.kind === "equals" && next.evaluated && outcome.events.includes("result")) {
        announce(`Result ${next.result}`);
      } else if (key.kind === "memory" && outcome.events.includes("memory")) {
        const messages: Record<MemoryOperation, string> = {
          mc: "Memory cleared",
          mr: "Memory recalled",
          "m+": "Added to memory",
          "m-": "Subtracted from memory",
          ms: "Stored in memory",
        };
        announce(messages[key.op]);
      } else if (key.kind === "setMode") {
        announce(key.mode === "scientific" ? "Scientific keypad on" : "Standard keypad on");
      } else if (key.kind === "toggleAngle") {
        announce(next.angleUnit === "deg" ? "Degrees" : "Radians");
      } else if (key.kind === "toggleInverse") {
        announce(next.inverse ? "Second functions on" : "Second functions off");
      } else if (key.kind === "insert" && outcome.events.includes("function")) {
        announce("Result inserted");
      } else if (key.kind === "paste" && outcome.events.includes("function")) {
        announce("Expression pasted");
      }
    },
    [feedback, announce],
  );

  /* ---------- keyboard ---------- */
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (sheet !== null) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const rawTarget = event.target as HTMLElement | null;
      // Events dispatched on window have no DOM target; treat them as global.
      const target = rawTarget && typeof rawTarget.closest === "function" ? rawTarget : null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const k = event.key;
      // A keyboard-focused (Tab) button or link keeps its native Enter/Space
      // activation. Focus left behind by a pointer click — including the focus
      // a browser restores after closing a dialog — does not, so Enter still
      // means "equals" for mouse-then-keyboard use.
      if ((k === "Enter" || k === " ") && target) {
        const interactive = target.closest(
          "button, a, [role='button'], [role='switch'], [role='radio']",
        );
        if (interactive && (k === " " || inputModality.current === "keyboard")) return;
      }
      let key: CalcKey | null = null;
      if (k.length === 1 && k >= "0" && k <= "9") key = { kind: "digit", value: k };
      else if (k === "." || (k === "," && settingsRef.current.decimalSeparator === ","))
        key = { kind: "decimal" };
      else if (k === "+") key = { kind: "operator", op: "+" };
      else if (k === "-") key = { kind: "operator", op: "-" };
      else if (k === "*" || k === "×") key = { kind: "operator", op: "*" };
      else if (k === "/" || k === "÷") key = { kind: "operator", op: "/" };
      else if (k === "^") key = { kind: "operator", op: "^" };
      else if (k === "Enter" || k === "=") key = { kind: "equals" };
      else if (k === "Escape") key = { kind: "clear" };
      else if (k === "Backspace") key = { kind: "backspace" };
      else if (k === "(" || k === ")") key = { kind: "paren" };
      else if (k === "%") key = { kind: "postfix", op: "percent" };
      else if (k === "!") key = { kind: "postfix", op: "factorial" };
      if (key) {
        event.preventDefault();
        // Typing calculator keys moves focus out of a leftover button so a
        // following Enter evaluates instead of re-activating that button.
        if (typeof target?.blur === "function") target.blur();
        dispatch(key);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dispatch, sheet]);

  /* ---------- paste ---------- */
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onPaste = (event: ClipboardEvent) => {
      if (sheet !== null) return;
      const text = event.clipboardData?.getData("text/plain");
      if (!text) return;
      event.preventDefault();
      dispatch({ kind: "paste", text });
    };
    window.addEventListener("paste", onPaste);
    // Signals that the app is mounted and every input listener is attached.
    document.documentElement.dataset.ready = "true";
    return () => {
      window.removeEventListener("paste", onPaste);
      delete document.documentElement.dataset.ready;
    };
  }, [dispatch, sheet]);

  /* ---------- derived display ---------- */
  const displayOutcome = useMemo(() => {
    if (calc.error || calc.evaluated || calc.tokens.length === 0) return null;
    const outcome = calculateTokens(calc.tokens, {
      angleUnit: calc.angleUnit,
      grouping: settings.grouping,
      decimalSeparator: settings.decimalSeparator,
    });
    return outcome.ok ? outcome.formatted : null;
  }, [calc, settings.grouping, settings.decimalSeparator]);

  const previousAnswer = useMemo(() => {
    if (calc.answer === null) return null;
    try {
      return formatValue(new Decimal(calc.answer), {
        grouping: settings.grouping,
        decimalSeparator: settings.decimalSeparator,
      }).display;
    } catch {
      return null;
    }
  }, [calc.answer, settings.grouping, settings.decimalSeparator]);

  let resultText = "";
  let isPreview = false;
  if (calc.evaluated && calc.result !== null) {
    resultText = calc.result;
  } else if (displayOutcome) {
    resultText = displayOutcome.display;
    isPreview = true;
  } else if (calc.tokens.length > 0 && previousAnswer !== null) {
    resultText = previousAnswer;
  } else if (calc.tokens.length === 0) {
    resultText = "0";
    isPreview = true;
  }

  const copyValue =
    calc.error || !calc.evaluated ? (displayOutcome?.plain ?? null) : calc.resultPlain;
  const canCopy = copyValue !== null;

  const handleCopy = useCallback(async () => {
    if (copyValue === null) return;
    const ok = await copyText(copyValue);
    announce(ok ? "Result copied" : "Could not copy result");
    if (!ok) return;
    setCopied(true);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1400);
  }, [copyValue, announce]);

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  /* ---------- settings & history handlers ---------- */
  const resetSettings = useCallback(() => {
    const nextSettings = { ...DEFAULT_SETTINGS };
    settingsRef.current = nextSettings;
    setSettings(nextSettings);
    const nextCalc = { ...calcRef.current, angleUnit: DEFAULT_SETTINGS.angleUnit };
    calcRef.current = nextCalc;
    setCalc(nextCalc);
    announce("Preferences reset to defaults");
  }, [announce]);

  const handleClearCache = useCallback(async () => {
    const ok = await clearOfflineCache();
    announce(ok ? "Offline cache cleared" : "No offline cache to clear");
  }, [announce]);

  const useHistoryResult = useCallback(
    (entry: HistoryEntry) => {
      setSheet(null);
      dispatch({ kind: "insert", text: entry.plain });
    },
    [dispatch],
  );

  const restoreHistory = useCallback(
    (entry: HistoryEntry) => {
      setSheet(null);
      dispatch({ kind: "paste", text: entry.expression });
      announce("Expression restored");
    },
    [dispatch, announce],
  );

  const copyHistory = useCallback(
    async (entry: HistoryEntry) => {
      const ok = await copyText(entry.plain);
      announce(ok ? "Result copied" : "Could not copy result");
    },
    [announce],
  );

  const deleteHistory = useCallback(
    (id: string) => {
      setHistory((entries) => removeHistoryEntry(entries, id));
      announce("Calculation deleted");
    },
    [announce],
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    announce("History cleared");
  }, [announce]);

  const scientific = calc.mode === "scientific";

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-glyph" aria-hidden="true">
            =
          </span>
          <span className="brand-name">OpenCalc</span>
        </div>
        <div className="topbar-actions">
          <button
            type="button"
            className="icon-button"
            aria-pressed={scientific}
            aria-label="Scientific keypad"
            title="Scientific keypad"
            onClick={() =>
              dispatch({ kind: "setMode", mode: scientific ? "standard" : "scientific" })
            }
          >
            <span className="fx" aria-hidden="true">
              fx
            </span>
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="History"
            title="History"
            aria-haspopup="dialog"
            onClick={() => setSheet("history")}
          >
            <HistoryIcon />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Settings"
            title="Settings"
            aria-haspopup="dialog"
            onClick={() => setSheet("settings")}
          >
            <SettingsIcon />
          </button>
        </div>
      </header>

      {updateReady ? (
        <div className="banner" role="status">
          <span>
            <strong>Update ready.</strong> Reload when you are not mid-calculation.
          </span>
          <button type="button" className="banner-action" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      ) : null}

      <main className="calculator">
        <Display
          state={calc}
          result={resultText}
          preview={isPreview}
          canCopy={canCopy}
          copied={copied}
          errorPulse={errorPulse}
          onCopy={() => void handleCopy()}
          decimalSeparator={settings.decimalSeparator}
        />
        <MemoryRow memory={calc.memory} onKey={dispatch} />
        {scientific ? <ScientificPad state={calc} onKey={dispatch} /> : null}
        <Keypad state={calc} onKey={dispatch} />
      </main>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {sheet === "history" ? (
        <HistoryPanel
          entries={history}
          decimalSeparator={settings.decimalSeparator}
          grouping={settings.grouping}
          onUseResult={useHistoryResult}
          onRestore={restoreHistory}
          onCopy={(entry) => void copyHistory(entry)}
          onDelete={deleteHistory}
          onClear={clearHistory}
          onClose={() => setSheet(null)}
        />
      ) : null}

      {sheet === "settings" ? (
        <SettingsPanel
          settings={settings}
          capabilities={capabilities}
          storageKind={store.kind}
          version={appVersion}
          onChange={applySettings}
          onReset={resetSettings}
          onClearCache={() => void handleClearCache()}
          onClose={() => setSheet(null)}
        />
      ) : null}
    </div>
  );
}
