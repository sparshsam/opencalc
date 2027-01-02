import type { Capabilities } from "../platform/capabilities";
import { hapticUnavailableReason } from "../platform/capabilities";
import type { Settings, ThemePreference } from "../state/settings";
import { Sheet } from "./Sheet";

export interface SettingsPanelProps {
  readonly settings: Settings;
  readonly capabilities: Capabilities;
  readonly storageKind: "local" | "memory";
  readonly version: string;
  readonly onChange: (patch: Partial<Settings>) => void;
  readonly onReset: () => void;
  readonly onClearCache: () => void;
  readonly onClose: () => void;
}

const REPOSITORY = "https://github.com/sparshsam/opencalc";

interface SwitchProps {
  readonly name: string;
  readonly checked: boolean;
  readonly onToggle: () => void;
}

function Switch({ name, checked, onToggle }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={name}
      className="switch-hit"
      onClick={onToggle}
    >
      <span className="switch" aria-checked={checked} aria-hidden="true" />
    </button>
  );
}

interface SegmentedProps<T extends string> {
  readonly label: string;
  readonly value: T;
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly onChange: (value: T) => void;
}

function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          className="segment"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsPanel({
  settings,
  capabilities,
  storageKind,
  version,
  onChange,
  onReset,
  onClearCache,
  onClose,
}: SettingsPanelProps) {
  const themes: { value: ThemePreference; label: string }[] = [
    { value: "system", label: "System" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
  ];

  return (
    <Sheet title="Settings" onClose={onClose}>
      <section className="field-group" aria-labelledby="settings-appearance">
        <h3 className="field-label" id="settings-appearance">
          Appearance
        </h3>
        <div className="field-row">
          <div className="field-text">
            <span className="field-name" id="theme-label">
              Theme
            </span>
            <span className="field-hint">Follow the device or choose a fixed appearance.</span>
          </div>
          <Segmented
            label="Theme"
            value={settings.theme}
            options={themes}
            onChange={(theme) => onChange({ theme })}
          />
        </div>
      </section>

      <section className="field-group" aria-labelledby="settings-feedback">
        <h3 className="field-label" id="settings-feedback">
          Feedback
        </h3>
        {capabilities.vibration ? (
          <div className="field-row">
            <div className="field-text">
              <span className="field-name">Haptic feedback</span>
              <span className="field-hint">Gentle vibration on supported devices.</span>
            </div>
            <Switch
              name="Haptic feedback"
              checked={settings.haptics}
              onToggle={() => onChange({ haptics: !settings.haptics })}
            />
          </div>
        ) : (
          <div className="field-row">
            <div className="field-text">
              <span className="field-name">Haptic feedback</span>
              <span className="field-hint">{hapticUnavailableReason(capabilities)}</span>
            </div>
          </div>
        )}
        {capabilities.audio ? (
          <div className="field-row">
            <div className="field-text">
              <span className="field-name">Key sounds</span>
              <span className="field-hint">
                Quiet synthesised clicks. Off by default; nothing is downloaded.
              </span>
            </div>
            <Switch
              name="Key sounds"
              checked={settings.sound}
              onToggle={() => onChange({ sound: !settings.sound })}
            />
          </div>
        ) : (
          <div className="field-row">
            <div className="field-text">
              <span className="field-name">Key sounds</span>
              <span className="field-hint">This browser does not support Web Audio.</span>
            </div>
          </div>
        )}
      </section>

      <section className="field-group" aria-labelledby="settings-math">
        <h3 className="field-label" id="settings-math">
          Mathematics
        </h3>
        <div className="field-row">
          <div className="field-text">
            <span className="field-name">Angle unit</span>
            <span className="field-hint">Used by the trigonometric functions.</span>
          </div>
          <Segmented
            label="Angle unit"
            value={settings.angleUnit}
            options={[
              { value: "deg", label: "Degrees" },
              { value: "rad", label: "Radians" },
            ]}
            onChange={(angleUnit) => onChange({ angleUnit })}
          />
        </div>
      </section>

      <section className="field-group" aria-labelledby="settings-format">
        <h3 className="field-label" id="settings-format">
          Number format
        </h3>
        <div className="field-row">
          <div className="field-text">
            <span className="field-name">Decimal separator</span>
          </div>
          <Segmented
            label="Decimal separator"
            value={settings.decimalSeparator}
            options={[
              { value: ".", label: "1.5" },
              { value: ",", label: "1,5" },
            ]}
            onChange={(decimalSeparator) => onChange({ decimalSeparator })}
          />
        </div>
        <div className="field-row">
          <div className="field-text">
            <span className="field-name">Digit grouping</span>
          </div>
          <Segmented
            label="Digit grouping"
            value={settings.grouping}
            options={[
              { value: "none", label: "None" },
              { value: "space", label: "1 234" },
              { value: "comma", label: "1,234" },
            ]}
            onChange={(grouping) => onChange({ grouping })}
          />
        </div>
      </section>

      <section className="field-group" aria-labelledby="settings-history">
        <h3 className="field-label" id="settings-history">
          History &amp; storage
        </h3>
        <div className="field-row">
          <div className="field-text">
            <span className="field-name">Save history on this device</span>
            <span className="field-hint">
              History never leaves this device. Turning this off keeps calculations only until you
              close the app.
            </span>
          </div>
          <Switch
            name="Save history on this device"
            checked={settings.historyEnabled}
            onToggle={() => onChange({ historyEnabled: !settings.historyEnabled })}
          />
        </div>
        {storageKind === "memory" ? (
          <div className="field-row">
            <div className="field-text">
              <span className="field-hint">
                This browser is blocking local storage, so settings and history last only for this
                session.
              </span>
            </div>
          </div>
        ) : null}
      </section>

      <section className="field-group" aria-labelledby="settings-about">
        <h3 className="field-label" id="settings-about">
          About OpenCalc
        </h3>
        <p className="field-hint">
          Mathematics, beautifully simplified. Every calculation runs on this device — no accounts,
          no tracking, no network requests.
        </p>
        <dl className="about-list">
          <div className="about-row">
            <dt>Version</dt>
            <dd>{version}</dd>
          </div>
          <div className="about-row">
            <dt>Source</dt>
            <dd>
              <a href={REPOSITORY} target="_blank" rel="noopener noreferrer">
                github.com/sparshsam/opencalc
              </a>
            </dd>
          </div>
          <div className="about-row">
            <dt>Licence</dt>
            <dd>
              <a href={`${REPOSITORY}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer">
                GPL-3.0-only
              </a>
            </dd>
          </div>
          <div className="about-row">
            <dt>Ecosystem</dt>
            <dd>Kovina</dd>
          </div>
        </dl>
        {capabilities.standalone ? null : (
          <div className="field-row">
            <div className="field-text">
              <span className="field-name">
                {capabilities.ios ? "Install on iPhone" : "Install OpenCalc"}
              </span>
              <span className="field-hint">
                {capabilities.ios
                  ? "Open OpenCalc in Safari, tap Share, then Add to Home Screen. It works offline after the first visit."
                  : "On iPhone, open OpenCalc in Safari, tap Share, then Add to Home Screen. On desktop, use your browser's install option."}
              </span>
            </div>
          </div>
        )}
        <div className="field-row">
          <div className="field-text">
            <span className="field-name">Offline data</span>
            <span className="field-hint">
              Clear the cached app shell; the next load stores it again for offline use.
            </span>
          </div>
          <button type="button" className="text-button" onClick={onClearCache}>
            Clear cache
          </button>
        </div>
        <div className="field-row">
          <div className="field-text">
            <span className="field-name">Preferences</span>
            <span className="field-hint">Restore every setting to its default.</span>
          </div>
          <button type="button" className="text-button" onClick={onReset}>
            Reset
          </button>
        </div>
      </section>
    </Sheet>
  );
}
