/*
 * OpenCalc service worker template.
 * scripts/shell.mjs prepends:
 *   const version="opencalc-v<version>-<hash>",files=[...];
 *
 * Cache-first for the precached app shell, offline startup after the first
 * successful load, versioned cache names, old-cache cleanup on activation.
 * A new worker activates in the background so the shell is ready for the
 * next visit, but the page is never reloaded without the user's consent
 * (src/platform/pwa.ts shows a "Reload" banner instead).
 */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(files))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      for (const key of await caches.keys()) {
        if (key.startsWith("opencalc-") && key !== version) await caches.delete(key);
      }
    })(),
  );
});

async function serve(path) {
  const cache = await caches.open(version);
  const hit = await cache.match(path);
  if (hit) return hit;
  const response = await fetch(path);
  if (response.ok && response.type !== "opaque") {
    try {
      await cache.put(path, response.clone());
    } catch {
      /* Storage pressure must not interrupt an online session. */
    }
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (!files.includes(path)) return;
  event.respondWith(serve(path));
});
