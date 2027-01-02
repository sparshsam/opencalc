/**
 * Production build verification for OpenCalc.
 *
 *   node scripts/verify.mjs   (after `npm run build`)
 *
 * Checks the built PWA inventory, manifest, index.html metadata, absence of
 * remote requests, and executes the generated service worker in a sandbox to
 * prove install → activate → offline fetch behaviour without a browser.
 */
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { existsSync, readFileSync as read, readdirSync } from "node:fs";

const manifest = JSON.parse(read("dist/manifest.webmanifest", "utf8"));
assert.equal(manifest.name, "OpenCalc by Kovina");
assert.equal(manifest.short_name, "OpenCalc");
assert.equal(manifest.start_url, "/");
assert.equal(manifest.scope, "/");
assert.equal(manifest.display, "standalone");
assert.equal(manifest.orientation, "any");
assert.ok(Array.isArray(manifest.categories) && manifest.categories.length > 0);
assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192"));
assert.ok(
  manifest.icons.some((icon) => icon.sizes === "512x512" && icon.purpose.includes("maskable")),
);
assert.match(manifest.theme_color, /^#[0-9a-f]{6}$/i);
assert.match(manifest.background_color, /^#[0-9a-f]{6}$/i);

const html = read("dist/index.html", "utf8");
for (const needle of [
  'rel="manifest"',
  'name="theme-color"',
  'name="apple-mobile-web-app-capable"',
  'name="apple-mobile-web-app-title"',
  "viewport-fit=cover",
  'rel="apple-touch-icon"',
  'rel="preload"',
  'type="module"',
  'src="/theme-init.js"',
  'rel="canonical" href="https://calc.kovina.org/"',
  'property="og:url" content="https://calc.kovina.org/"',
]) {
  assert.ok(html.includes(needle), `index.html is missing ${needle}`);
}
// Canonical/OG metadata may name the production origin; no other remote URL
// (resource, script, stylesheet, font or image) is allowed in the shell.
const remoteUrls = [...html.matchAll(/https?:\/\/[^"'\s<>]+/g)].map((match) => match[0]);
for (const url of remoteUrls) {
  assert.ok(
    url.startsWith("https://calc.kovina.org/"),
    `unexpected remote URL in index.html: ${url}`,
  );
}
assert.ok(
  html.includes('<link rel="canonical" href="https://calc.kovina.org/"'),
  "canonical URL missing",
);
assert.ok(
  !/<(?:script|img|link[^>]*rel="stylesheet")[^>]+https?:\/\//.test(html),
  "remote resource in shell",
);

const sw = read("dist/sw.js", "utf8");
assert.match(sw, /^const version="opencalc-v\d+\.\d+\.\d+-[0-9a-f]{16}",files=\[/);
assert.ok(sw.includes("skipWaiting") && sw.includes("clients.claim"));
assert.ok(sw.includes('path.startsWith("opencalc-")') || sw.includes('startsWith("opencalc-")'));

assert.ok(
  html.indexOf('src="/theme-init.js"') < html.indexOf("</head>"),
  "theme-init.js must load in <head> before first paint",
);
const themeInit = read("dist/theme-init.js", "utf8");
assert.ok(
  themeInit.includes("opencalc.settings.v1") && themeInit.includes("prefers-color-scheme: light"),
  "theme-init.js must resolve the stored and system theme",
);
assert.ok(
  !themeInit.includes("http://") && !themeInit.includes("https://"),
  "theme-init.js must stay local",
);

const required = [
  "/index.html",
  "/theme-init.js",
  "/manifest.webmanifest",
  "/favicon.ico",
  "/favicon-16x16.png",
  "/favicon-32x32.png",
  "/icon.svg",
  "/apple-touch-icon.png",
  "/apple-touch-icon-152x152.png",
  "/mstile-150x150.png",
  "/licenses.txt",
  ...manifest.icons.map((icon) => icon.src),
];
for (const file of required) {
  assert.ok(existsSync(`dist${file}`), `dist is missing ${file}`);
  assert.ok(sw.includes(JSON.stringify(file)), `service worker does not precache ${file}`);
}

const assets = readdirSync("dist/assets");
assert.ok(
  assets.some((name) => name.endsWith(".js")),
  "no JavaScript bundle built",
);
assert.ok(
  assets.some((name) => name.endsWith(".css")),
  "no stylesheet built",
);
assert.ok(
  assets.some((name) => name.startsWith("geist-latin-wght-normal") && name.endsWith(".woff2")),
  "Geist font was not bundled",
);
assert.ok(
  assets.some((name) => name.startsWith("geist-mono-latin-wght-normal") && name.endsWith(".woff2")),
  "Geist Mono font was not bundled",
);
for (const asset of assets) {
  assert.ok(sw.includes(`/assets/${asset}`), `service worker does not precache /assets/${asset}`);
}

// No remote code or font requests in the shipped bundles.
for (const asset of assets.filter((name) => name.endsWith(".js"))) {
  const source = read(`dist/assets/${asset}`, "utf8");
  assert.ok(
    !/fonts\.googleapis|fonts\.gstatic|cdn\.|unpkg|jsdelivr/.test(source),
    `${asset} references a CDN`,
  );
  assert.ok(!/\beval\(/.test(source) || source.includes("EvalError"), `${asset} must not use eval`);
  assert.ok(!source.includes("__import__"), "unexpected python reference");
}
const css = assets
  .filter((name) => name.endsWith(".css"))
  .map((name) => read(`dist/assets/${name}`, "utf8"))
  .join("\n");
assert.ok(!/url\(\s*["']?https?:/.test(css), "stylesheet references a remote resource");
assert.ok(!/@import\s+url\(\s*["']?https?:/.test(css), "stylesheet imports a remote resource");

const licences = read("dist/licenses.txt", "utf8");
assert.ok(
  licences.includes("GNU GENERAL PUBLIC LICENSE"),
  "licenses.txt must carry GPL-3.0-only text",
);
assert.ok(licences.includes("MIT License"), "licenses.txt must carry dependency MIT text");
assert.ok(licences.includes("decimal.js"), "licenses.txt must include decimal.js");

console.log("PWA inventory, metadata and bundle hygiene passed");

/* --------------- service worker lifecycle, simulated offline --------------- */

const listeners = {};
let core;
let claimed = false;
let skipped = false;
const storage = new Map();
const cache = {
  addAll: async (paths) => {
    core = paths;
  },
  match: async (path) => storage.get(path),
  put: async (path, response) => storage.set(path, response),
};
const removed = [];
let online = true;
runInNewContext(sw, {
  URL,
  fetch: async (path) => {
    if (!online) throw new TypeError("offline");
    return new Response(`response:${path}`, { headers: { "Content-Type": "text/html" } });
  },
  caches: {
    open: async () => cache,
    keys: async () => ["other", "opencalc-old", "opencalc-v0.0.0-deadbeefdeadbeef"],
    delete: async (key) => removed.push(key),
  },
  self: {
    location: { origin: "https://example.org" },
    clients: { claim: async () => (claimed = true) },
    addEventListener: (name, callback) => (listeners[name] = callback),
    skipWaiting: async () => (skipped = true),
  },
});
let task;
const event = { waitUntil: (promise) => (task = promise) };

listeners.install(event);
await task;
assert.equal(claimed, false);
assert.ok(skipped, "install must activate the new shell in the background");
assert.ok(core.includes("/index.html") && core.includes("/manifest.webmanifest"));
assert.ok(core.includes("/assets/" + assets.find((name) => name.endsWith(".js"))));

listeners.activate(event);
await task;
assert.ok(claimed);
assert.deepEqual(removed.sort(), ["opencalc-old", "opencalc-v0.0.0-deadbeefdeadbeef"]);
assert.ok(!removed.includes("other"), "unrelated caches must be left alone");

// Cache the shell, then go offline.
for (const path of core) storage.set(path, new Response(`cached:${path}`));
online = false;

let responded;
listeners.fetch({
  request: { url: "https://example.org/", method: "GET" },
  respondWith: (promise) => (responded = promise),
});
assert.equal(await (await responded).text(), "cached:/index.html");
responded = undefined;
listeners.fetch({
  request: { url: "https://example.org/manifest.webmanifest", method: "GET" },
  respondWith: (promise) => (responded = promise),
});
assert.equal(await (await responded).text(), "cached:/manifest.webmanifest");

// Cross-origin and non-GET requests are left to the browser.
listeners.fetch({
  request: { url: "https://elsewhere.example/x", method: "GET" },
  respondWith: () => assert.fail("cross-origin fetch should not be intercepted"),
});
listeners.fetch({
  request: { url: "https://example.org/", method: "POST" },
  respondWith: () => assert.fail("POST should not be intercepted"),
});
// Unknown same-origin paths fall through to the network.
listeners.fetch({
  request: { url: "https://example.org/unknown", method: "GET" },
  respondWith: () => assert.fail("unknown path should not be intercepted"),
});

console.log("Offline startup and cache invalidation passed");
