// Assembles the frontend's ES modules: every src/<stem>/index.js becomes custom_components/vehicle_panel/frontend/<stem>.js,
// the module Home Assistant serves (scripts/bundle.mjs). The assembled file is not committed: run this before the
// tests, the screenshots and the release zip (npm run build; npm test runs it first).
// Usage: node scripts/build-frontend.mjs
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { bundle } from "./bundle.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = "custom_components/vehicle_panel/frontend";

for (const stem of readdirSync(`${root}src`).sort()) {
  if (!existsSync(`${root}src/${stem}/index.js`)) continue;
  const logos = Object.fromEntries(
    readdirSync(root + "images/brands")
      .filter((f) => f.endsWith(".svg"))
      .map((f) => [f.slice(0, -4), readFileSync(root + "images/brands/" + f, "utf8")]),
  );
  // Keep the map library private, including when another dashboard already uses Leaflet.
  const source = readFileSync(root + "vendor/leaflet.js", "utf8");
  if (!source.includes('function(t){"use strict"') || !source.includes("window.L=t")) throw new Error("Review the Leaflet wrapper before upgrading");
  const factory = source.slice(source.indexOf('function(t){"use strict"'), source.lastIndexOf(");")).replaceAll("window.L", "local.L");
  const assets = `/* ${readFileSync(root + "vendor/LICENSE-leaflet", "utf8")} */
const vpLeaflet = () => { const local={}; (${factory})({}); return local.L; };
const VP_MAP_CSS = ${JSON.stringify(readFileSync(root + "vendor/leaflet.css", "utf8"))};
`;
  const code = assets + "const VP_LOGOS = " + JSON.stringify(logos) + ";\n" + bundle(`src/${stem}/index.js`, `${out}/${stem}.js`);
  writeFileSync(`${root}${out}/${stem}.js`, code);
  console.log(`src/${stem}/ → ${out}/${stem}.js (${(code.length / 1024).toFixed(1)} KB)`);
}
