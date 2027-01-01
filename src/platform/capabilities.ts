/**
 * Platform capability detection. Every capability is reported honestly: the
 * interface adapts to what the platform actually provides, never to what it
 * might be assumed to provide.
 *
 * iPhone Safari (and every iOS browser, since they all use WebKit) does not
 * implement the Vibration API, and installed home-screen apps have no haptic
 * API at all. Haptics are therefore reported unavailable on iOS.
 */
export interface Capabilities {
  /** navigator.vibrate is available and functional on this platform. */
  vibration: boolean;
  /** Web Audio API is available for synthesised key clicks. */
  audio: boolean;
  /** Async Clipboard writeText is available. */
  clipboard: boolean;
  /** Running as an installed application (standalone display mode). */
  standalone: boolean;
  /** iOS or iPadOS (all browsers use WebKit). */
  ios: boolean;
  /** Service workers are supported in this context. */
  serviceWorker: boolean;
  /** Device exposes a coarse pointer (touch). */
  touch: boolean;
}

export function detectCapabilities(): Capabilities {
  const nav: Navigator | undefined = typeof navigator !== "undefined" ? navigator : undefined;
  const ua = nav?.userAgent ?? "";
  const ios =
    /iP(hone|ad|od)/.test(ua) ||
    // iPadOS 13+ reports a desktop Mac user agent with touch support.
    (typeof navigator !== "undefined" &&
      navigator.platform === "MacIntel" &&
      (navigator.maxTouchPoints ?? 0) > 1);
  const standalone =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(display-mode: standalone)").matches ||
      (typeof navigator !== "undefined" &&
        (navigator as Navigator & { standalone?: boolean }).standalone === true));
  const vibration =
    typeof navigator !== "undefined" && typeof navigator.vibrate === "function" && !ios;
  const audio =
    typeof window !== "undefined" &&
    Boolean(
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext,
    );
  const clipboard =
    typeof navigator !== "undefined" &&
    Boolean(navigator.clipboard && typeof navigator.clipboard.writeText === "function");
  const serviceWorker = typeof navigator !== "undefined" && "serviceWorker" in navigator;
  const touch =
    typeof window !== "undefined" && (window.matchMedia?.("(pointer: coarse)").matches ?? false);

  return { vibration, audio, clipboard, standalone, ios, serviceWorker, touch };
}

/** Reasons shown in Settings when haptics are unavailable. */
export function hapticUnavailableReason(capabilities: Capabilities): string {
  if (capabilities.vibration) return "";
  if (capabilities.ios) {
    return "iPhone browsers do not expose vibration. OpenCalc answers with immediate visual and optional sound feedback instead.";
  }
  return "This browser does not expose vibration. OpenCalc answers with immediate visual and optional sound feedback instead.";
}
