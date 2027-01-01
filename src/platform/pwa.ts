/**
 * Service-worker lifecycle for the installable PWA.
 *
 * The worker is versioned (`opencalc-v<version>-<hash>`) and precaches the
 * complete application shell. New versions activate automatically in the
 * background (skipWaiting + clients.claim) so the shell is ready offline, but
 * the page is never reloaded without the user's consent — an unfinished
 * calculation is never discarded. The interface shows a small "Reload" banner
 * when a new version is active.
 */
const CACHE_PREFIX = "opencalc-";

export interface UpdateWatcher {
  dispose(): void;
}

export function watchForUpdates(onUpdateAvailable: () => void): UpdateWatcher {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return { dispose: () => undefined };
  }
  if (!import.meta.env.PROD) return { dispose: () => undefined };

  const hadController = Boolean(navigator.serviceWorker.controller);
  let notified = false;

  const onControllerChange = () => {
    if (!hadController || notified) return;
    notified = true;
    onUpdateAvailable();
  };

  navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

  let cancelled = false;
  const register = async () => {
    try {
      await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    } catch {
      /* A failed registration must never disturb the calculator. */
    }
  };
  if (!cancelled) void register();

  return {
    dispose() {
      cancelled = true;
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    },
  };
}

/** Removes every OpenCalc cache. The worker rebuilds them on the next load. */
export async function clearOfflineCache(): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    const keys = await caches.keys();
    const mine = keys.filter((key) => key.startsWith(CACHE_PREFIX));
    await Promise.all(mine.map((key) => caches.delete(key)));
    return true;
  } catch {
    return false;
  }
}
