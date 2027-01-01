/**
 * User preferences. Small, explicit, validated on read — nothing else is
 * persisted as a preference.
 */
import type { DecimalSeparator, Grouping } from "../engine/format";
import type { AngleUnit } from "../engine/evaluate";

export type ThemePreference = "system" | "light" | "dark";

export interface Settings {
  theme: ThemePreference;
  haptics: boolean;
  sound: boolean;
  angleUnit: AngleUnit;
  grouping: Grouping;
  decimalSeparator: DecimalSeparator;
  historyEnabled: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  haptics: true,
  sound: false,
  angleUnit: "deg",
  grouping: "none",
  decimalSeparator: ".",
  historyEnabled: true,
};

const THEMES: ThemePreference[] = ["system", "light", "dark"];
const GROUPINGS: Grouping[] = ["none", "space", "comma"];
const SEPARATORS: DecimalSeparator[] = [".", ","];

export interface ParsedSettings {
  settings: Settings;
  repaired: boolean;
}

/** Validates stored settings field by field; unknown or invalid values fall back. */
export function parseSettings(raw: unknown): ParsedSettings {
  if (typeof raw !== "object" || raw === null)
    return { settings: { ...DEFAULT_SETTINGS }, repaired: true };
  const input = raw as Record<string, unknown>;
  let repaired = false;
  const pick = <T>(value: unknown, allowed: readonly T[], fallback: T): T => {
    if (allowed.includes(value as T)) return value as T;
    if (value !== undefined) repaired = true;
    return fallback;
  };
  const pickBoolean = (value: unknown, fallback: boolean): boolean => {
    if (typeof value === "boolean") return value;
    if (value !== undefined) repaired = true;
    return fallback;
  };

  const settings: Settings = {
    theme: pick(input.theme, THEMES, DEFAULT_SETTINGS.theme),
    haptics: pickBoolean(input.haptics, DEFAULT_SETTINGS.haptics),
    sound: pickBoolean(input.sound, DEFAULT_SETTINGS.sound),
    angleUnit: pick(input.angleUnit, ["deg", "rad"] as const, DEFAULT_SETTINGS.angleUnit),
    grouping: pick(input.grouping, GROUPINGS, DEFAULT_SETTINGS.grouping),
    decimalSeparator: pick(input.decimalSeparator, SEPARATORS, DEFAULT_SETTINGS.decimalSeparator),
    historyEnabled: pickBoolean(input.historyEnabled, DEFAULT_SETTINGS.historyEnabled),
  };
  return { settings, repaired };
}
