/**
 * Tactile and audible feedback.
 *
 * Haptics use the Vibration API only where it genuinely exists (Android
 * Chrome, some Chromium builds). iOS has no vibration API, so on iPhone the
 * interface relies on immediate visual press states and, if the user enables
 * it, a synthesised click. No undocumented WebKit tricks are used to simulate
 * haptics.
 *
 * Sound is synthesised locally with the Web Audio API — no assets, no
 * downloads — and stays off until the user turns it on. The AudioContext is
 * created inside a user gesture so autoplay policies are respected.
 */
import type { FeedbackEvent } from "../state/calculator";
import type { Capabilities } from "./capabilities";

export interface FeedbackPreferences {
  haptics: boolean;
  sound: boolean;
}

const VIBRATION: Record<FeedbackEvent, number | number[]> = {
  digit: 6,
  operator: 10,
  function: 10,
  equals: [10, 24, 12],
  result: 12,
  clear: 14,
  backspace: 5,
  mode: 8,
  memory: 10,
  error: [16, 60, 16],
};

interface Tone {
  frequency: number;
  duration: number;
  gain: number;
}

const TONES: Record<FeedbackEvent, Tone> = {
  digit: { frequency: 1480, duration: 0.016, gain: 0.028 },
  operator: { frequency: 1040, duration: 0.02, gain: 0.03 },
  function: { frequency: 1180, duration: 0.02, gain: 0.028 },
  equals: { frequency: 760, duration: 0.03, gain: 0.032 },
  result: { frequency: 980, duration: 0.022, gain: 0.024 },
  clear: { frequency: 620, duration: 0.024, gain: 0.026 },
  backspace: { frequency: 820, duration: 0.014, gain: 0.022 },
  mode: { frequency: 900, duration: 0.018, gain: 0.022 },
  memory: { frequency: 1120, duration: 0.018, gain: 0.024 },
  error: { frequency: 220, duration: 0.09, gain: 0.045 },
};

interface Voice {
  oscillator: OscillatorNode;
  gain: GainNode;
}

class ClickSynth {
  private context: AudioContext | null = null;
  private failed = false;
  /** The most recent click. At most one voice sounds at a time. */
  private voice: Voice | null = null;

  private ensure(): AudioContext | null {
    if (this.context) return this.context;
    if (this.failed || typeof window === "undefined") return null;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) {
      this.failed = true;
      return null;
    }
    try {
      this.context = new Ctor({ latencyHint: "interactive" });
    } catch {
      this.failed = true;
      return null;
    }
    return this.context;
  }

  play(tone: Tone): void {
    const context = this.ensure();
    if (!context) return;
    if (context.state === "suspended") void context.resume().catch(() => undefined);
    const now = context.currentTime;
    // Monophonic: quickly release the previous click so rapid input never
    // stacks oscillators into a harsh chord. The newest key always wins.
    const previous = this.voice;
    if (previous) {
      try {
        previous.gain.gain.cancelScheduledValues(now);
        previous.gain.gain.linearRampToValueAtTime(0.0001, now + 0.012);
        previous.oscillator.stop(now + 0.016);
      } catch {
        /* A finished voice may already be stopped. */
      }
    }
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(tone.frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(tone.frequency * 0.7, now + tone.duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(tone.gain, now + 0.0015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + tone.duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + tone.duration + 0.03);
    this.voice = { oscillator, gain };
  }

  dispose(): void {
    const voice = this.voice;
    this.voice = null;
    if (voice) {
      try {
        voice.oscillator.stop();
      } catch {
        /* Already stopped. */
      }
    }
    const context = this.context;
    this.context = null;
    if (context) void context.close().catch(() => undefined);
  }
}

export interface FeedbackController {
  emit(event: FeedbackEvent): void;
  update(preferences: FeedbackPreferences): void;
  dispose(): void;
}

export function createFeedback(
  capabilities: Capabilities,
  preferences: FeedbackPreferences,
): FeedbackController {
  let current = { ...preferences };
  const synth = capabilities.audio ? new ClickSynth() : null;

  return {
    emit(event) {
      if (current.haptics && capabilities.vibration) {
        try {
          navigator.vibrate(VIBRATION[event]);
        } catch {
          /* Vibration can be blocked by the host; never disrupt input. */
        }
      }
      if (current.sound) synth?.play(TONES[event]);
    },
    update(next) {
      current = { ...next };
    },
    dispose() {
      synth?.dispose();
    },
  };
}
