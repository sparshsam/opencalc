/*
 * OpenCalc startup theme. A tiny classic script loaded before paint so the
 * stored or system theme is applied before the first frame (no theme flash).
 * Same-origin and CSP-compatible (script-src 'self'); no data leaves the device.
 */
(function () {
  var storedTheme = null;
  try {
    var stored = JSON.parse(localStorage.getItem("opencalc.settings.v1") || "null");
    if (stored && (stored.theme === "light" || stored.theme === "dark")) {
      storedTheme = stored.theme;
    }
  } catch (error) {
    storedTheme = null;
  }
  var resolved = storedTheme;
  if (!resolved) {
    try {
      resolved =
        window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark";
    } catch (error) {
      resolved = "dark";
    }
  }
  document.documentElement.dataset.theme = resolved;
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", resolved === "light" ? "#f4f2ec" : "#0e100f");
})();
