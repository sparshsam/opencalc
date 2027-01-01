import { afterEach, describe, expect, it, vi } from "vitest";
import { createFeedback } from "../src/platform/feedback";
import type { Capabilities } from "../src/platform/capabilities";

/**
 * Platform feedback adapter: honest haptics (only where vibration exists),
 * synthesized sound that is lazy, gesture-unlocked, monophonic and off by
 * default (EXP-S1–S6, EXP-D4.4, EXP-D4.5).
 */

class FakeParam {
  calls: [string, number, number][] = [];
  setValueAtTime(value: number, time: number) {
    this.calls.push(["set", value, time]);
  }
  linearRampToValueAtTime(value: number, time: number) {
    this.calls.push(["linear", value, time]);
  }
  exponentialRampToValueAtTime(value: number, time: number) {
    this.calls.push(["exp", value, time]);
  }
  cancelScheduledValues(time: number) {
    this.calls.push(["cancel", 0, time]);
  }
}

class FakeOscillator {
  type = "sine";
  frequency = new FakeParam();
  stops: number[] = [];
  started: number[] = [];
  connect = vi.fn();
  constructor(public id: number) {}
  start(time: number) {
    this.started.push(time);
  }
  stop(time?: number) {
    this.stops.push(time ?? 0);
  }
}

class FakeGain {
  gain = new FakeParam();
  connect = vi.fn();
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  state: AudioContextState = "suspended";
  currentTime = 10;
  destination = {};
  oscillators: FakeOscillator[] = [];
  gains: FakeGain[] = [];
  resume = vi.fn(async () => {
    this.state = "running";
  });
  close = vi.fn(async () => undefined);
  constructor() {
    FakeAudioContext.instances.push(this);
  }
  createOscillator() {
    const oscillator = new FakeOscillator(this.oscillators.length + 1);
    this.oscillators.push(oscillator);
    return oscillator as unknown as OscillatorNode;
  }
  createGain() {
    const gain = new FakeGain();
    this.gains.push(gain);
    return gain as unknown as GainNode;
  }
}

const capabilities = (overrides: Partial<Capabilities> = {}): Capabilities => ({
  vibration: true,
  audio: true,
  clipboard: true,
  standalone: false,
  ios: false,
  serviceWorker: true,
  touch: true,
  ...overrides,
});

afterEach(() => {
  vi.unstubAllGlobals();
  FakeAudioContext.instances = [];
});

describe("haptic feedback", () => {
  it("vibrates with semantic patterns only when enabled and supported", () => {
    const vibrate = vi.fn(() => true);
    vi.stubGlobal("navigator", { vibrate });
    vi.stubGlobal("window", {});
    const feedback = createFeedback(capabilities(), { haptics: true, sound: false });
    feedback.emit("digit");
    feedback.emit("equals");
    feedback.emit("error");
    expect(vibrate.mock.calls).toEqual([[6], [[10, 24, 12]], [[16, 60, 16]]]);

    vibrate.mockClear();
    feedback.update({ haptics: false, sound: false });
    feedback.emit("digit");
    expect(vibrate).not.toHaveBeenCalled();
    feedback.dispose();
  });

  it("never calls vibration when the platform does not report it (iOS)", () => {
    const vibrate = vi.fn(() => true);
    vi.stubGlobal("navigator", { vibrate });
    vi.stubGlobal("window", {});
    const feedback = createFeedback(capabilities({ vibration: false, ios: true }), {
      haptics: true,
      sound: false,
    });
    feedback.emit("digit");
    feedback.emit("equals");
    expect(vibrate).not.toHaveBeenCalled();
    feedback.dispose();
  });
});

describe("sound feedback", () => {
  it("is silent and creates no audio context when disabled (off by default)", () => {
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("window", { AudioContext: FakeAudioContext });
    const feedback = createFeedback(capabilities(), { haptics: false, sound: false });
    feedback.emit("digit");
    feedback.emit("equals");
    expect(FakeAudioContext.instances).toHaveLength(0);
    feedback.dispose();
  });

  it("creates the context lazily on the first audible event and resumes it", () => {
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("window", { AudioContext: FakeAudioContext });
    const feedback = createFeedback(capabilities(), { haptics: false, sound: true });
    expect(FakeAudioContext.instances).toHaveLength(0);
    feedback.emit("digit");
    expect(FakeAudioContext.instances).toHaveLength(1);
    const context = FakeAudioContext.instances[0]!;
    expect(context.resume).toHaveBeenCalled();
    expect(context.oscillators).toHaveLength(1);
    expect(context.oscillators[0]!.started).toHaveLength(1);
    feedback.dispose();
  });

  it("stays monophonic during rapid input so clicks never stack into a chord", () => {
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("window", { AudioContext: FakeAudioContext });
    const feedback = createFeedback(capabilities(), { haptics: false, sound: true });
    feedback.emit("digit");
    feedback.emit("operator");
    feedback.emit("digit");
    const context = FakeAudioContext.instances[0]!;
    expect(context.oscillators).toHaveLength(3);
    // The two superseded voices were quickly released before the newest plays.
    expect(context.oscillators[0]!.stops.length).toBeGreaterThanOrEqual(2);
    expect(context.oscillators[1]!.stops.length).toBeGreaterThanOrEqual(2);
    expect(context.oscillators[2]!.stops).toHaveLength(1);
    expect(context.gains[0]!.gain.calls.some(([kind]) => kind === "linear")).toBe(true);
    feedback.dispose();
  });

  it("does not create audio when Web Audio is unavailable and degrades silently", () => {
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("window", {});
    const feedback = createFeedback(capabilities({ audio: false }), {
      haptics: false,
      sound: true,
    });
    expect(() => feedback.emit("digit")).not.toThrow();
    feedback.dispose();
  });

  it("closes the audio context on dispose and stops sounding afterwards", () => {
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("window", { AudioContext: FakeAudioContext });
    const feedback = createFeedback(capabilities(), { haptics: false, sound: true });
    feedback.emit("digit");
    const context = FakeAudioContext.instances[0]!;
    feedback.dispose();
    expect(context.close).toHaveBeenCalled();
    expect(context.oscillators[0]!.stops.length).toBeGreaterThanOrEqual(2);
  });
});
