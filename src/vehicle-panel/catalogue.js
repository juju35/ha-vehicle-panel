// ── The catalogue: the drawings of juju35/vehicle-images, served by jsDelivr ──
// Nothing is asked to jsDelivr before a car is chosen (`car` in a vehicle's settings) or the catalogue opened in the
// Settings tab. The panel loads the one drawing it shows; the browser keeps it.
import { vpPictureUrl } from "./discovery.js";

export const VP_CATALOGUE = "https://cdn.jsdelivr.net/gh/juju35/vehicle-images@1/";
export const VP_CATALOGUE_REQUEST = "https://github.com/juju35/vehicle-images/issues/new?template=model_request.yml";

// The lights and shades of a drawing, as tones of its paint: a × channel + b (README of vehicle-images)
const VP_TONES = [[1, 0], [0.98, 5.1], [0.93, 17.85], [0.89, 0], [0.75, 63.75], [0.7, 76.5], [0.64, 0], [0.53, 119.85], [0.51, 0]];
const vpTone = (paint, [a, b]) =>
  `#${[0, 2, 4].map((i) => Math.max(0, Math.min(255, Math.round(a * Number.parseInt(paint.slice(i, i + 2), 16) + b))).toString(16).padStart(2, "0")).join("")}`;

/** The drawing in another paint (6 hex digits): each tone of its own paint becomes the same tone of the new one. */
export const vpInPaint = (svg, paint) => {
  const from = /data-paint="([0-9a-f]{6})"/.exec(svg)?.[1];
  if (!from || !paint || from === paint) return svg;
  const own = /data-tones="([\d., ]+)"/.exec(svg)?.[1];
  const tones = own ? own.trim().split(/ +/).map((pair) => pair.split(",").map(Number)) : VP_TONES;
  const map = new Map(tones.map((tone) => [vpTone(from, tone), vpTone(paint, tone)]));
  return svg.replace(/#[0-9a-f]{6}\b/g, (c) => map.get(c) || c);
};

/** A paint ("#1e3f6d" or 1e3f6d) as 6 lower case hex digits, null when it is none. */
export const vpPaint = (paint) => {
  const hex = String(paint ?? "").trim().replace(/^#/, "").toLowerCase();
  return /^[0-9a-f]{6}$/.test(hex) ? hex : null;
};

/** The file of a car, null for anything but a plain id. */
export const vpCarFile = (car) => (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(car ?? "")) ? `${VP_CATALOGUE}cars/${car}.svg` : null);

// Called when a drawing is there, or has failed for the first time: the panels on the page draw themselves again
export const vpDrawingListeners = new Set();
// By car and paint: { url } once it is there, else { fails }, the number of times it could not be loaded
export const vpDrawings = new Map();
const VP_DRAWING_RETRY = [2, 5, 15, 30, 60, 300];

const vpAskDrawing = (key, file, hex) => {
  const load = hex
    ? fetch(file)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((svg) => URL.createObjectURL(new Blob([vpInPaint(svg, hex)], { type: "image/svg+xml" })))
    : new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(file);
        img.onerror = reject;
        img.src = file;
      });
  load
    .then((url) => vpDrawings.set(key, { url }), () => vpDrawings.has(key) && vpDrawingFailed(key, file, hex))
    .then(() => {
      const { url, fails } = vpDrawings.get(key) || {};
      if (url || fails === 1) for (const listener of vpDrawingListeners) listener();
    });
};

// Asked again after 2 s, then less and less often
const vpDrawingFailed = (key, file, hex) => {
  const fails = vpDrawings.get(key)?.fails || 0;
  vpDrawings.set(key, { fails: fails + 1 });
  setTimeout(() => vpDrawings.has(key) && vpAskDrawing(key, file, hex), VP_DRAWING_RETRY[Math.min(fails, VP_DRAWING_RETRY.length - 1)] * 1000);
};

/**
 * The address of a car's drawing, null while it loads for the first time, undefined when there is none (unknown, no
 * internet access): the picture shown instead then stays until the drawing is really there.
 */
export const vpDrawing = (car, paint) => {
  const file = vpCarFile(car);
  const hex = vpPaint(paint);
  if (!file) return undefined;
  const key = `${car}/${hex || ""}`;
  const hit = vpDrawings.get(key);
  if (hit) return hit.url || (hit.fails ? undefined : null);
  // In its own paint, the browser loads the file itself (vpCarFailed is told when it cannot)
  if (!hex) return file;
  vpDrawings.set(key, { fails: 0 });
  vpAskDrawing(key, file, hex);
  return null;
};

/** A picture of the page did not load: a drawing in its own paint is asked again here, the integration's shown meanwhile. */
export const vpCarFailed = (url) => {
  if (!url?.startsWith(`${VP_CATALOGUE}cars/`)) return false;
  const key = `${url.slice(VP_CATALOGUE.length + 5, -4)}/`;
  if (vpDrawings.get(key)?.fails) return true;
  vpDrawingFailed(key, url, null);
  for (const listener of vpDrawingListeners) listener();
  return true;
};

/** The picture chosen in a vehicle's settings: an address (image), a car of the catalogue, undefined when none is. */
export const vpChosenPicture = (cfg) => cfg?.image || vpDrawing(cfg?.car, cfg?.paint);

/** The picture of a vehicle: the one chosen, else its integration's; null without one (or while it loads). */
export const vpVehiclePicture = (hass, v) => {
  const chosen = vpChosenPicture(v.cfg);
  return chosen === undefined ? vpPictureUrl(hass, v.picture) : chosen;
};

export const vpFold = (s) => String(s ?? "").normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");

let vpCatalogueLoad = null;
/** Every car, read once per page and only by the Settings tab. */
export const vpCatalogue = () => {
  vpCatalogueLoad ||= fetch(`${VP_CATALOGUE}cars.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then(({ cars }) => {
      const order = new Intl.Collator("en", { numeric: true });
      return cars
        .filter((c) => vpCarFile(c.id))
        .map((c) => ({ ...c, key: vpFold(c.brand + c.model) }))
        .sort((a, b) => order.compare(a.brand, b.brand) || order.compare(a.model, b.model));
    });
  // Asked again the next time the catalogue is opened
  vpCatalogueLoad.catch(() => {
    vpCatalogueLoad = null;
  });
  return vpCatalogueLoad;
};

/** The car a device looks like (its manufacturer and model): only a suggestion, put first in the catalogue. */
export const vpSuggestCar = (cars, device) => {
  const maker = vpFold(device?.manufacturer);
  const model = vpFold(device?.model);
  let best = null;
  for (const c of cars) {
    const name = vpFold(c.model);
    if ((maker + model).includes(vpFold(c.brand)) && model.includes(name) && (!best || name.length > vpFold(best.model).length)) best = c;
  }
  const same = (c) => maker && (maker.includes(vpFold(c.brand)) || vpFold(c.brand).startsWith(maker));
  return { car: best, brand: best?.brand || cars.find(same)?.brand || "" };
};
