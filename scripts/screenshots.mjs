// Renders the sidebar panel with mock data (scripts/mock-states.mjs) and saves the README screenshots, light and dark.
// Usage: npm run screenshots (CHROMIUM_PATH=/path/to/chrome to use an installed browser)
// The cars are drawings of the catalogue (juju35/vehicle-images), from a fixed release: a later one must not change the
// captures by itself.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { chargers, devices, entities, equipment, history, NOW, openings, settings, states, stats, tankerkoenig } from "./mock-states.mjs";
import { writeIfChanged } from "./screenshot-write.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const ORIGIN = "http://ha.test";
const WIDTH = 1280;
const CATALOGUE = "https://cdn.jsdelivr.net/gh/juju35/vehicle-images@1/";
const CHOSEN = { espace: { car: "renault-espace" }, captur: { car: "renault-captur", paint: "#335688" }, city_car: { car: "renault-5-e-tech" }, ev_captur: { car: "renault-captur", paint: "#335688" }, ev_espace: { car: "renault-espace" } };
const withCars = (s) => ({ ...s, vehicles: s.vehicles.map((v) => ({ ...v, ...CHOSEN[v.device_id] })) });
const drawings = new Map();
const catalogueFile = (path) => {
  if (!drawings.has(path))
    drawings.set(
      path,
      fetch(CATALOGUE.replace("@1/", "@1.0.0/") + path).then(async (r) => {
        if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
        return Buffer.from(await r.arrayBuffer());
      }),
    );
  return drawings.get(path);
};

// The captures: one per tab, each in the light and the dark theme (screenshots/<file>[-dark].png). The names are
// written out so that scripts/check_screenshots.py finds them before their first render.
const TABS = {
  overview: "panel-overview",
  map: "panel-map",
  trips: "panel-trips",
  consumption: "panel-consumption",
  fuel: "panel-fuel",
  charging: "panel-charging",
  garage: "panel-garage",
  maintenance: "panel-maintenance",
  lease: "panel-lease",
  settings: "panel-settings",
  // The picture part of the Settings tab, opened on the catalogue
  picture: "panel-picture",
};
export const shots = Object.entries(TABS).flatMap(([tab, file]) =>
  ["light", "dark"].map((theme) => ({ tab, theme, file: `${file}${theme === "dark" ? "-dark" : ""}` })),
).concat(
  // The Charging tab with several chargers
  ["panel-chargers", "panel-chargers-dark"].map((file) => ({ tab: "charging", several: true, theme: file.endsWith("-dark") ? "dark" : "light", file })),
  // The Fuel tab in Germany, with Tankerkönig instead of Carburants France
  ["panel-tankerkoenig", "panel-tankerkoenig-dark"].map((file) => ({ tab: "fuel", german: true, theme: file.endsWith("-dark") ? "dark" : "light", file })),
  // The Overview with a door and a window open
  ["panel-openings", "panel-openings-dark"].map((file) => ({ tab: "overview", opened: true, theme: file.endsWith("-dark") ? "dark" : "light", file })),
  // On a phone, with the normal header and the tall one (Settings › Header on phones)
  ["phone", "phone-tall"].flatMap((file) => ["", "-dark"].map((dark) => ({ tab: "consumption", theme: dark ? "dark" : "light", file: file + dark, width: 390, height: 520, phone: file === "phone-tall" ? "tall" : "normal" }))),
);

const THEMES = {
  light: {
    "--primary-background-color": "#e8eaed",
    "--secondary-background-color": "#ececec",
    "--card-background-color": "#ffffff",
    "--primary-text-color": "#212121",
    "--secondary-text-color": "#5f6368",
    "--divider-color": "rgba(0,0,0,.12)",
  },
  dark: {
    "--primary-background-color": "#111111",
    "--secondary-background-color": "#282828",
    "--card-background-color": "#1c1c1c",
    "--primary-text-color": "#e1e1e1",
    "--secondary-text-color": "#a0a0a0",
    "--divider-color": "rgba(225,225,225,.12)",
  },
};

const pageHtml = (theme, width) => `<!doctype html><html><head><meta charset="utf-8">
<style>
  :root { --primary-color: #03a9f4; ${Object.entries(THEMES[theme])
    .map(([k, v]) => `${k}:${v};`)
    .join("")} }
  body { margin: 0; background: var(--primary-background-color); font-family: Roboto, "Segoe UI", Helvetica, Arial, sans-serif; width: ${width}px; }
</style></head><body><div id="root"></div></body></html>`;

// The folder is not in the repository until the first captures are committed
mkdirSync(`${root}screenshots`, { recursive: true });
// --disable-partial-raster: a repaint redraws whole tiles. With partial raster, only the changed area of a tile is
// redrawn over its previous content, so anti-aliased edges depended on the frames drawn before (CI timing).
const browser = await chromium.launch({
  args: ["--disable-partial-raster"],
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
});
let failed = false;

// A map tile of scripts/tiles (zoom 14), or for zoom 13 the four it is made of, sharp at 2x; null when missing
const helper = await browser.newPage();
const mapTile = async (z, x, y) => {
  const file = `${root}scripts/tiles/${z}/${x}/${y}.png`;
  if (existsSync(file)) return readFileSync(file);
  const four = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) => [dx, dy, `${root}scripts/tiles/${z + 1}/${2 * x + dx}/${2 * y + dy}.png`]);
  if (!four.every(([, , f]) => existsSync(f))) return null;
  const png = await helper.evaluate(
    async (tiles) => {
      const canvas = Object.assign(document.createElement("canvas"), { width: 512, height: 512 });
      for (const [dx, dy, b64] of tiles) {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        canvas.getContext("2d").drawImage(img, 256 * dx, 256 * dy);
      }
      return canvas.toDataURL("image/png").split(",")[1];
    },
    four.map(([dx, dy, f]) => [dx, dy, readFileSync(f).toString("base64")]),
  );
  return Buffer.from(png, "base64");
};

for (const s of shots) {
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: s.width || WIDTH, height: 900 } });
  await page.clock.setFixedTime(NOW);
  // The charger and the garage door are animated in SVG, which `animations: "disabled"` leaves running
  const own = ["charging", "garage"].includes(s.tab);
  if (own) await page.emulateMedia({ reducedMotion: "reduce" });
  page.on("pageerror", (err) => {
    console.error(`${s.file}: ${err.message}`);
    failed = true;
  });
  await page.route(`${ORIGIN}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/vehicle_panel/vehicle-panel.js")
      return route.fulfill({ contentType: "text/javascript", body: readFileSync(`${root}custom_components/vehicle_panel/frontend/vehicle-panel.js`, "utf8") });
    // No vector map here: the panel falls back to the raster tiles, kept in scripts/tiles (© OpenStreetMap)
    if (path.startsWith("/static/map/")) return route.fulfill({ status: 404, body: "" });
    const tile = path.match(/^\/api\/map_tiles\/raster\/(\d+)\/(\d+)\/(\d+)\.png$/);
    if (tile) {
      const body = await mapTile(...tile.slice(1).map(Number));
      if (body) return route.fulfill({ contentType: "image/png", body });
      console.error(`${s.file}: map tile ${tile.slice(1).join("/")} is not in scripts/tiles`);
      failed = true;
      return route.fulfill({ status: 404, body: "" });
    }
    // The panel's own logos; for those of Carburants France, the pins fall back to initials
    if (path.startsWith("/vehicle_panel/brands/")) return route.fulfill({ contentType: "image/png", body: readFileSync(`${root}custom_components/vehicle_panel/frontend/brands/${path.split("/").at(-1)}`) });
    if (path.startsWith("/vehicle_panel/i18n/") || path.startsWith("/carburants_france_static/")) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ contentType: "text/html", body: pageHtml(s.theme, s.width || WIDTH) });
  });
  await page.route(`${CATALOGUE}**`, async (route) => {
    const path = route.request().url().slice(CATALOGUE.length);
    try {
      const body = await catalogueFile(path);
      await route.fulfill({ body, contentType: path.endsWith(".svg") ? "image/svg+xml" : "application/json", headers: { "Access-Control-Allow-Origin": "*" } });
    } catch (err) {
      console.error(`${s.file}: ${err.message}`);
      failed = true;
      await route.abort();
    }
  });
  await page.goto(`${ORIGIN}/`);
  await page.addScriptTag({ url: "/vehicle_panel/vehicle-panel.js", type: "module" });
  await page.evaluate(
    async ({ s, devices, entities, states, settings, history, stats }) => {
      if (s.phone) settings.phone_header = s.phone;
      await customElements.whenDefined("vehicle-panel");
      const hass = {
        states,
        devices,
        entities,
        language: "en",
        locale: { language: "en" },
        user: { is_admin: true },
        themes: { darkMode: s.theme === "dark" },
        callWS: async (msg) =>
          msg.type === "vehicle_panel/settings"
            ? { settings }
            : msg.type === "history/history_during_period"
              ? history
              : msg.type === "recorder/statistics_during_period"
                ? stats
                : msg.type === "map_tiles/access_token"
                  ? { token: "test" }
                : { ok: true, settings },
        callService: async () => {},
      };
      const el = document.createElement("vehicle-panel");
      el.panel = { url_path: "vehicles", config: { version: "test" } };
      el.route = { path: s.tab === "overview" ? "" : `/${s.tab === "picture" ? "settings" : s.tab}` };
      document.getElementById("root").appendChild(el);
      el.hass = hass;
    },
    { s, devices, entities, states, ...(s.several ? chargers : own ? equipment : s.opened ? openings : s.german ? tankerkoenig : {}), settings: withCars(s.several ? chargers.settings : own && equipment.settings ? equipment.settings : s.german ? tankerkoenig.settings : settings), history, stats },
  );
  // The pictures and the map loaded, and the history drawn
  if (s.tab === "picture") {
    const picker = page.locator("vehicle-panel-picture");
    await picker.locator('[data-act="open"]').click();
    await picker.locator(".paints").waitFor();
    await page.evaluate(() => document.querySelector("vehicle-panel").shadowRoot.querySelector("vehicle-panel-picture").shadowRoot.activeElement?.blur());
    await page.mouse.move(0, 0);
  }
  await page.waitForTimeout(900);
  const box = await page.locator("#root").boundingBox();
  const png = await page.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: s.width || WIDTH, height: s.height || Math.ceil(box.height) }, animations: "disabled" });
  const written = writeIfChanged(`${root}screenshots/${s.file}.png`, png);
  console.log(`screenshots/${s.file}.png${written ? "" : " (unchanged)"}`);
  await page.close();
}

await browser.close();
if (failed) process.exit(1);
