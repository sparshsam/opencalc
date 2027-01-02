/**
 * Builds public/licenses.txt from the GPL-3.0-only licence and the bundled packages.
 * Runs before dev and build (see package.json predev/prebuild).
 */
import { existsSync, readFileSync as read, writeFileSync as write } from "node:fs";

const packages = [
  ["react", "node_modules/react/LICENSE"],
  ["react-dom", "node_modules/react-dom/LICENSE"],
  ["scheduler", "node_modules/scheduler/LICENSE"],
  ["decimal.js", "node_modules/decimal.js/LICENCE.md"],
  ["@fontsource-variable/geist", "node_modules/@fontsource-variable/geist/LICENSE"],
  ["@fontsource-variable/geist-mono", "node_modules/@fontsource-variable/geist-mono/LICENSE"],
];

let output = read("LICENSE", "utf8");
for (const [name, path] of packages) {
  if (!existsSync(path)) continue;
  output += `\n\n---\n${name}\n\n${read(path, "utf8")}`;
}
write("public/licenses.txt", output);
