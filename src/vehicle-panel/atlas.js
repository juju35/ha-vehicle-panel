// ── The map of the cars ──
// The map of the vehicle card (ha-vehicle-card): a pin per car with its picture, name and range, its details on a
// tap, home, zoom and full screen. One map for the whole panel, moved into the `.vp-map` of the tab shown, so it is
// neither loaded nor drawn again when the page changes around it.
import { vpMapCard, vpDirLink, VP_ICON_CAR } from "./views.js";
import { VEHICLE_PANEL_VERSION, vpEsc, vpFmt, vpRelative, vpState } from "./core.js";
import { vpGauges } from "./features.js";
import { vpMorph } from "./morph.js";
import { vpRange, vpWhere } from "./model.js";
import { vpSeg } from "./tabs.js";
import { vpPictureUrl } from "./discovery.js";
export const VP_EXTRA_STYLE = `
.equipment{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start;max-width:1060px;width:100%;margin:auto}
@media(max-width:720px){.equipment .minis{grid-template-columns:repeat(2,minmax(0,1fr))}.equipment .mini b{font-size:15px}.equipment{grid-template-columns:minmax(0,1fr)}}
.equipment .mini{padding:14px}.equipment .mini b{font-size:18px;margin-top:5px}
.seg{flex-wrap:wrap}

.make svg{display:block;width:24px;height:24px;fill:currentColor}
.meter{margin:8px 0}.meter .h{font-size:13px;margin:0 0 6px}
.illustration{overflow:hidden;border-radius:12px;background:linear-gradient(#89bfe9,#edf6fa 85%,#a7b3bd 85%);margin-bottom:14px}
.illustration>svg,.illustration>.scene{display:block;width:100%;height:auto;position:static}
.illustration.night{background:linear-gradient(#13284a,#1b3358 85%,#2c323b 85%)}
.illustration.night>.scene{background:none}
.co-alert{outline:2px solid #d93838}
[data-act=gesture],summary{cursor:pointer}
summary .item{display:inline-flex;width:calc(100% - 24px)}
details[open] .s{margin:8px 20px}
@media(max-width:600px){.grid2 .cards{grid-template-columns:1fr!important}.acts{flex-wrap:wrap}}
`;

const VP_CAR_MAP_STYLE = `
.vp-carmap { position:relative; z-index:0; height:100%; background:var(--secondary-background-color, #e5e5e5); }
.vp-carmap:fullscreen { width:100%; height:100%; }
.vp-carmap.pseudo { position:fixed; inset:0; z-index:9999; box-sizing:border-box; padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom); }
.vp-canvas { height:100%; }
.vp-canvas.leaflet-container { font:inherit; background:none; }
.vp-canvas.dark .leaflet-tile-pane { filter:invert(1) hue-rotate(180deg) brightness(.95) contrast(.9); }
.vp-canvas .leaflet-bar { border-color:var(--divider-color, rgba(0,0,0,.2)); }
.vp-canvas .leaflet-bar a { display:flex; align-items:center; justify-content:center; background:var(--card-background-color, #fff); color:var(--primary-text-color, #212121); border-bottom-color:var(--divider-color, #ccc); }
.vp-canvas .leaflet-bar a:hover, .vp-canvas .leaflet-bar a:focus { background:color-mix(in srgb, var(--primary-text-color, #212121) 8%, var(--card-background-color, #fff)); }
.vp-canvas .leaflet-bar a.leaflet-disabled { color:var(--disabled-text-color, #bdbdbd); }
.vp-canvas .leaflet-control-attribution { font-size:11px; background:color-mix(in srgb, var(--card-background-color, #fff) 90%, transparent); color:var(--primary-text-color, #212121); }
.vp-canvas .leaflet-control-attribution a { color:color-mix(in srgb, var(--vp-accent) 50%, var(--primary-text-color, #212121)); }
.vp-canvas .pin { position:absolute; transform:translate(-50%, calc(-100% - 8px - var(--up, 0px))); display:flex; align-items:center; gap:6px; padding:3px 10px 3px 4px; border-radius:18px; white-space:nowrap; cursor:pointer;
  background:var(--card-background-color, #fff); color:var(--primary-text-color, #212121); border:2px solid var(--vp-accent); box-shadow:0 2px 6px rgba(0,0,0,.3); }
.vp-canvas .pin.tip::after { content:""; position:absolute; left:50%; bottom:-9px; transform:translateX(-50%); border:7px solid transparent; border-top:8px solid var(--vp-accent); border-bottom:0; }
.vp-canvas .leaflet-marker-pane .pin img { flex:none; width:50px !important; height:28px !important; max-width:none !important; object-fit:contain; }
.vp-canvas .pin svg { flex:none; width:24px; height:24px; margin-left:6px; color:var(--vp-accent); }
.vp-canvas .pin span { display:flex; flex-direction:column; line-height:1.15; font-size:11px; color:var(--secondary-text-color, #727272); }
.vp-canvas .pin b { font-size:12px; font-weight:500; color:var(--primary-text-color, #212121); }
.vp-canvas .home { position:absolute; transform:translate(-50%, -50%); box-sizing:border-box; width:30px; height:30px; border-radius:50%; display:flex; align-items:center; justify-content:center; background:var(--vp-accent); border:2px solid #fff; box-shadow:0 1px 4px rgba(0,0,0,.35); }
.vp-canvas .leaflet-popup-content-wrapper, .vp-canvas .leaflet-popup-tip { background:var(--card-background-color, #fff); color:var(--primary-text-color, #212121); }
.vp-canvas .leaflet-popup-content { margin:12px 14px; font-size:13px; }
.vp-canvas .leaflet-popup-content .who { display:flex; align-items:center; gap:10px; padding-right:12px; }
.vp-canvas .leaflet-popup-content .photo { flex:none; width:84px; height:52px; object-fit:contain; }
.vp-canvas .leaflet-popup-content .n { font-size:15px; font-weight:500; }
.vp-canvas .leaflet-popup-content .acts { margin-top:10px; flex-wrap:nowrap; }
.vp-canvas .leaflet-popup-content .btn { flex:1; justify-content:center; color:var(--primary-text-color); }
`;

const VP_OSM = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
const VP_IGN = "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}";
// Base maps: `ha` is the vector map of Home Assistant's own map card; `osm` its raster tiles. Both go through Home
// Assistant (its map tiles proxy), the others come from their provider. photo: never darkened by the dark theme.
const VP_LAYERS = {
  ha: { name: "Home Assistant", attribution: VP_OSM },
  osm: { name: "OpenStreetMap", attribution: VP_OSM },
  france: { name: "OSM France", url: "https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png", attribution: `${VP_OSM} · OpenStreetMap France` },
  ign: { name: "IGN", url: `${VP_IGN}&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&FORMAT=image/png`, attribution: "© IGN" },
  aerial: { name: "IGN · Ortho", url: `${VP_IGN}&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image/jpeg`, attribution: "© IGN", photo: true },
};
// The stations map also has the other base maps of the Carburants France card. native: the last zoom level they serve.
export const VP_STATION_LAYERS = {
  ...VP_LAYERS,
  topo: { name: "OpenTopoMap", url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", native: 17, attribution: `${VP_OSM}, SRTM · © <a href="https://opentopomap.org" target="_blank" rel="noopener">OpenTopoMap</a> (CC-BY-SA)` },
  cyclosm: { name: "CyclOSM", url: "https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png", attribution: `<a href="https://www.cyclosm.org" target="_blank" rel="noopener">CyclOSM</a> · ${VP_OSM}` },
  satellite: { name: "Satellite (Esri)", url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", photo: true, attribution: "Tiles © Esri — Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, GIS User Community" },
};
// The access token of the tiles proxy rotates every 30 minutes, two being valid at once
const VP_TOKEN_MS = 20 * 60 * 1000;
const VP_VENDOR = "/vehicle_panel/vendor";

/** The Map tab: the base map picked, the map, then each car's place. */
export const vpAtlas = (ctx) => {
  if (!ctx.vehicles.some((v) => v.ent?.location)) return "";
  const choices = Object.entries(VP_LAYERS).map(([k, l]) => [k, l.name]);
  return `<div class="c"><div class="h"><b>${vpEsc(ctx.t("s_map"))}</b>${vpSeg("base", choices, ctx.base)}</div>
  <div class="vp-map tall"></div></div>${vpMapCard(ctx, false)}`;
};

// MapLibre GL draws the vector map: loaded once, only when that base map is shown
let vpMaplibrePromise = null;
const vpMaplibre = () => {
  vpMaplibrePromise ||= Promise.all([
    import(`${VP_VENDOR}/maplibre-gl.js?v=${VEHICLE_PANEL_VERSION}`),
    fetch(`${VP_VENDOR}/maplibre-gl.css?v=${VEHICLE_PANEL_VERSION}`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.text();
    }),
  ])
    .then(([lib, css]) => {
      lib.setWorkerUrl(`${VP_VENDOR}/maplibre-gl-worker.js?v=${VEHICLE_PANEL_VERSION}`);
      return { lib, css };
    })
    .catch((err) => {
      vpMaplibrePromise = null;
      throw err;
    });
  return vpMaplibrePromise;
};

/** Where a car is: home's own point when it is there, so that a stale or missing position does not matter. */
const vpCarPoint = (hass, v) => {
  const tracker = hass.states[v.ent?.location];
  if (!tracker || ["unknown", "unavailable"].includes(tracker.state)) return null;
  const at = tracker.state === "home" ? vpHomePoint(hass) : null;
  return at || vpPoint(tracker.attributes);
};
const vpPoint = (a) => {
  const ok = Number.isFinite(a?.latitude) && Number.isFinite(a?.longitude) && Math.abs(a.latitude) <= 90 && Math.abs(a.longitude) <= 180;
  return ok ? [a.latitude, a.longitude] : null;
};
const vpHomePoint = (hass) => vpPoint(hass.states["zone.home"]?.attributes) || vpPoint(hass.config);

export const vpFillHtml = (el, html) => {
  if (el._vpHtml === html) return;
  el._vpHtml = html;
  const next = document.createElement("template");
  next.innerHTML = html;
  vpMorph(el, next.content);
};

export class VpCarMap {
  constructor(panel) {
    this.panel = panel;
    // Where the page puts it, and the room left around the pins: they sit above their point and are about 150 px wide
    this.slot = ".vp-map:not(.stations)";
    this.padding = { paddingTopLeft: [90, 100], paddingBottomRight: [90, 30] };
    this.markers = new Map();
    this.el = document.createElement("div");
    this.el.className = "vp-carmap";
    this.el.innerHTML = `<style>${VP_MAP_CSS}${VP_CAR_MAP_STYLE}</style><style class="gl"></style><div class="vp-canvas"></div>`;
    this.canvas = this.el.querySelector(".vp-canvas");
  }

  /** Puts the map in the slot of the page and brings it up to date; without a slot, it waits for the next one. */
  show(ctx) {
    this.ctx = ctx;
    const slot = this.panel.shadowRoot.querySelector?.(this.slot);
    if (!slot) {
      if (this.pseudo) this._setPseudo(false);
      this.el.remove();
      return;
    }
    if (this.el.parentNode !== slot) {
      slot.replaceChildren(this.el);
      this.fitted = false;
    }
    if (!this.map) this._create();
    this._wheel();
    this._loadBase();
    this._draw();
    this._labelFullscreen();
  }

  _create() {
    const L = (this.L = vpLeaflet());
    // No fade: a tile is shown as soon as it is there
    const map = (this.map = L.map(this.canvas, { zoomControl: false, scrollWheelZoom: false, fadeAnimation: false, zoomSnap: 0.25 }));
    // Bottom corners stack upwards: the full screen button, then the zoom above it
    const full = new L.Control({ position: "bottomright" });
    full.onAdd = () => {
      const bar = L.DomUtil.create("div", "leaflet-bar");
      this.fullLink = L.DomUtil.create("a", "", bar);
      this.fullLink.href = "#";
      this.fullLink.setAttribute("role", "button");
      L.DomEvent.disableClickPropagation(bar);
      L.DomEvent.on(this.fullLink, "click", (ev) => {
        L.DomEvent.preventDefault(ev);
        this._toggleFullscreen();
      });
      this._tools?.(bar);
      return bar;
    };
    full.addTo(map);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    this._onFull = () => this._fullscreenChanged();
    this._onKey = (ev) => {
      if (ev.key === "Escape" && this.pseudo) this._setPseudo(false);
    };
    document.addEventListener("fullscreenchange", this._onFull);
    document.addEventListener("webkitfullscreenchange", this._onFull);
    document.addEventListener("keydown", this._onKey);
    this._listenPinch();
    this.resize = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
      if (!this.fitted) this._fit();
    });
    this.resize.observe(this.canvas);
  }

  // ── Pinch on a trackpad ──
  // Leaflet follows two fingers on a touch screen only. On a trackpad, Chrome and Firefox send a wheel with ctrlKey,
  // Safari gesture events of its own; the plain wheel still scrolls the page where _wheel() leaves it to.
  _listenPinch() {
    const { el } = this;
    el.addEventListener("wheel", (ev) => {
      if (!ev.ctrlKey) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (!this.pinch) this._pinchStart(ev);
      const px = ev.deltaMode ? ev.deltaY * 16 : ev.deltaY;
      // A notch of a mouse's wheel (Ctrl held) is worth less than its hundred pixels
      this._pinchTo(this.pinch.zoom - Math.max(-25, Math.min(25, px)) * 0.015);
      clearTimeout(this.pinchTimer);
      this.pinchTimer = setTimeout(() => this._pinchEnd(), 150);
    }, { capture: true, passive: false });
    // Safari on an iPhone or an iPad sends them too, with the touches that Leaflet already follows
    if ("ontouchstart" in window) return;
    const gesture = (type, run) => el.addEventListener(type, (ev) => {
      ev.preventDefault();
      run(ev);
    });
    gesture("gesturestart", (ev) => this._pinchStart(ev));
    gesture("gesturechange", (ev) => this.pinch && this._pinchTo(this.pinch.from + Math.log2(ev.scale)));
    gesture("gestureend", () => this._pinchEnd());
  }

  _pinchStart(ev) {
    const { map } = this;
    map._stop();
    const at = map.mouseEventToContainerPoint(ev);
    this.pinch = { from: map.getZoom(), zoom: map.getZoom(), around: map.containerPointToLatLng(at), off: at.subtract(map.getSize().divideBy(2)) };
    map._moveStart(true, false);
  }

  /** Another zoom, what is under the pointer staying there; drawn once a frame, as Leaflet does for two fingers. */
  _pinchTo(zoom) {
    const { map, pinch } = this;
    if (!Number.isFinite(zoom)) return;
    pinch.zoom = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), zoom));
    pinch.center = map.unproject(map.project(pinch.around, pinch.zoom).subtract(pinch.off), pinch.zoom);
    pinch.frame ||= requestAnimationFrame(() => {
      pinch.frame = null;
      if (this.pinch === pinch && this.map) map._move(pinch.center, pinch.zoom, { pinch: true, round: false });
    });
  }

  /** The end of a pinch: on to the nearest zoom step. */
  _pinchEnd() {
    const { map, pinch } = this;
    this.pinch = null;
    if (!pinch || !map) return;
    cancelAnimationFrame(pinch.frame);
    if (pinch.center) map._animateZoom(pinch.center, map._limitZoom(pinch.zoom), true, map.options.zoomSnap);
    else map._moveEnd(false);
  }

  remove() {
    clearInterval(this.timer);
    clearTimeout(this.pinchTimer);
    this.pinch = null;
    this.resize?.disconnect();
    document.removeEventListener("fullscreenchange", this._onFull);
    document.removeEventListener("webkitfullscreenchange", this._onFull);
    document.removeEventListener("keydown", this._onKey);
    this.map?.remove();
    this.map = null;
    this.el.remove();
  }

  // ── Base map ──
  _token() {
    return this.ctx.hass.callWS({ type: "map_tiles/access_token" }).then((r) => r.token);
  }

  _loadBase() {
    const { base, night } = this.ctx;
    const layer = VP_STATION_LAYERS[base];
    // Only the vector map has a dark version of its own; the raster ones are darkened, aerial pictures left as they are
    const vector = base === "ha" && !this.noVector;
    this.canvas.classList.toggle("dark", night && !layer.photo && !vector);
    const key = vector ? `${base}|${night}` : `${base}|raster`;
    if (key === this.baseKey) return;
    this.baseKey = key;
    clearInterval(this.timer);
    this.tiles?.remove();
    this.tiles = null;
    const current = () => this.map && this.baseKey === key;
    if (vector) {
      this._vector(night, current).catch((err) => {
        if (!current()) return;
        console.info("vehicle-panel: Home Assistant's vector map is unavailable, using raster tiles", err);
        this.noVector = true;
        this._loadBase();
      });
      return;
    }
    const add = (url) => {
      this.tiles = this.L.tileLayer(url, { maxZoom: 19, maxNativeZoom: layer.native, attribution: layer.attribution }).addTo(this.map);
    };
    if (layer.url) return add(layer.url);
    const proxied = () => this._token().then((token) => `/api/map_tiles/raster/{z}/{x}/{y}.png?token=${encodeURIComponent(token)}`);
    proxied()
      .then((url) => {
        if (!current()) return;
        add(url);
        // The tiles shown stay: the new address is for the next ones
        this.timer = setInterval(() => proxied().then((next) => current() && this.tiles.setUrl(next, true), () => {}), VP_TOKEN_MS);
      })
      .catch(() => {
        // Asked again at the next update
        if (current()) this.baseKey = null;
      });
  }

  /** Home Assistant's own style, as its map card draws it: the token goes in a header, so the tiles stay cached. */
  async _vector(night, current) {
    if (!document.createElement("canvas").getContext("webgl2")) throw new Error("WebGL2 not supported");
    const [{ lib, css }, token, style] = await Promise.all([
      vpMaplibre(),
      this._token(),
      fetch(`/static/map/${night ? "dark" : "light"}.json`).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
    ]);
    if (!current()) return;
    this.el.querySelector(".gl").textContent = css;
    let header = token;
    const absolute = (url) => new URL(url, location.href).href;
    if (typeof style.sprite === "string") style.sprite = absolute(style.sprite);
    else if (Array.isArray(style.sprite)) style.sprite = style.sprite.map((s) => ({ ...s, url: absolute(s.url) }));
    this.tiles = vpMaplibreLayer(this.L, lib)
      .maplibreGL({
        style,
        attributionControl: { customAttribution: VP_OSM },
        transformRequest: (url) => {
          const full = new URL(url, location.href);
          const own = full.origin === location.origin && full.pathname.startsWith("/api/map_tiles/");
          return own ? { url: full.href, headers: { "X-Map-Tiles-Token": header } } : { url: full.href };
        },
      })
      .addTo(this.map);
    this.timer = setInterval(() => this._token().then((t) => (header = t), () => {}), VP_TOKEN_MS);
  }

  // ── Cars ──
  _draw() {
    const { ctx, L, map } = this;
    const { hass, t, lang } = ctx;
    const old = this.markers;
    this.markers = new Map();
    const points = [];
    const stack = new Map();
    for (const v of ctx.vehicles) {
      const at = vpCarPoint(hass, v);
      if (!at) continue;
      points.push(at);
      // Cars parked at the same place: one pin above the other
      const n = stack.get(String(at)) || 0;
      stack.set(String(at), n + 1);
      const photo = vpPictureUrl(hass, v.picture);
      const km = vpRange(hass, v);
      const html = `<div class="pin ${n ? "" : "tip"}" style="--up:${n * 42}px" title="${vpEsc(v.name)}">${photo ? `<img src="${vpEsc(photo)}" alt="">` : VP_ICON_CAR}<span><b>${vpEsc(v.name)}</b>${km == null ? "" : `${vpFmt(km, lang)} km`}</span></div>`;
      let m = old.get(v.id);
      if (m) old.delete(v.id);
      else {
        m = L.marker(at, { riseOnHover: true });
        m.body = document.createElement("div");
        m.bindPopup(m.body, { minWidth: 230, maxWidth: 270, autoPanPadding: [10, 10] });
      }
      this.markers.set(v.id, m);
      // The token of a picture changes every few minutes: the pin is the same
      const key = html.replace(/token=[^&"]*/g, "");
      if (m.key !== key) {
        m.key = key;
        m.setIcon(L.divIcon({ className: "", html, iconSize: null, iconAnchor: [0, 0], popupAnchor: [0, -40 - n * 42] }));
      }
      m.setLatLng(at);
      vpFillHtml(m.body, this._popup(v, at, photo));
      if (!map.hasLayer(m)) this.pending = [...(this.pending || []), m];
    }
    for (const m of old.values()) m.remove();
    this._drawHome(points);
    // Another set of cars: all of them in sight again
    this._place(points, [...this.markers.keys()].join());
  }

  /** The home's marker, its point added to those to show. */
  _drawHome(points) {
    const { L, map } = this;
    const { hass, t } = this.ctx;
    const home = vpHomePoint(hass);
    if (home) {
      points.push(home);
      this.home ||= L.marker(home, {
        icon: L.divIcon({ className: "", html: '<div class="home"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#fff" d="M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z"/></svg></div>', iconSize: null, iconAnchor: [0, 0] }),
        zIndexOffset: -1000,
        keyboard: false,
        title: t("at_home"),
      });
      this.home.setLatLng(home);
      if (!map.hasLayer(this.home)) (this.pending ||= []).push(this.home);
    }
  }

  /** The new markers added, once the map is framed on the points when what it shows (`set`) has changed. */
  _place(points, set) {
    const { L, map } = this;
    this.bounds = points.length ? L.latLngBounds(points) : null;
    if (set !== this.set) this.fitted = false;
    this.set = set;
    if (!this.fitted) this._fit();
    for (const m of this.pending || []) m.addTo(map);
    this.pending = null;
  }

  _fit() {
    if (!this.canvas.clientWidth) return; // Not laid out yet: the resize observer comes back
    this.map.invalidateSize({ animate: false });
    if (this.bounds) this.map.fitBounds(this.bounds, { ...this.padding, maxZoom: 15, animate: false });
    // Nothing to show: the map stays where it is, or shows France at first
    else if (!this.framed) this.map.setView([46.5, 2], 5, { animate: false });
    this.fitted = this.framed = true;
  }

  _popup(v, at, photo) {
    const { ctx } = this;
    const { hass, t, lang } = ctx;
    const where = vpWhere(hass, v);
    const last = hass.states[v.ent.location_last_activity]?.state;
    const when = Number.isFinite(Date.parse(last)) ? last : hass.states[v.ent.location].last_updated;
    const mileage = hass.states[v.ent.mileage] ? vpState(hass, v.ent.mileage) : "";
    return `<div class="who">${photo ? `<img class="photo" src="${vpEsc(photo)}" alt="">` : ""}<div><div class="n">${vpEsc(v.name)}</div>${v.model && v.model !== v.name ? `<div class="m">${vpEsc(v.model)}</div>` : ""}
      <div class="m">${vpEsc([where ? (where.home ? t("at_home") : where.zone || t("away")) : "", vpRelative(when, lang, ctx.now)].filter(Boolean).join(" · "))}</div></div></div>
      ${vpGauges(ctx, v)}${mileage ? `<div class="meter"><div class="h"><span>${vpEsc(t("mileage"))}</span><b>${vpEsc(mileage)}</b></div></div>` : ""}
      <div class="acts">${vpDirLink(ctx, ...at)}<button class="btn" data-act="more" data-id="${vpEsc(v.ent.location)}">${vpEsc(t("details"))}</button></div>`;
  }

  // ── Full screen ── (natively where the browser allows it, else, on an iPhone, over the whole window)
  _native() {
    for (const s of [":fullscreen", ":-webkit-full-screen"]) {
      try {
        if (this.el.matches(s)) return true;
      } catch {
        // Selector unknown to this browser
      }
    }
    return false;
  }

  _toggleFullscreen() {
    if (this.pseudo) return this._setPseudo(false);
    if (this._native()) return this.exitFullscreen();
    const ask = this.el.requestFullscreen || this.el.webkitRequestFullscreen;
    if (!ask) return this._setPseudo(true);
    Promise.resolve(ask.call(this.el)).catch(() => this._setPseudo(true));
  }

  exitFullscreen() {
    if (this.pseudo) this._setPseudo(false);
    else if (this._native()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  }

  _setPseudo(on) {
    this.pseudo = on;
    this.el.classList.toggle("pseudo", on);
    this._fullscreenChanged();
  }

  _fullscreenChanged() {
    const on = Boolean(this.pseudo || this._native());
    if (on === Boolean(this.full)) return;
    this.full = on;
    // The size follows in a moment (resize observer): the cars are framed again then
    this.fitted = false;
    this._wheel();
    this._labelFullscreen();
  }

  /** The wheel zooms on the Map tab and in full screen; on the overview it scrolls the page. */
  _wheel() {
    const on = this.full || this.el.parentNode?.classList.contains("tall");
    this.map.scrollWheelZoom[on ? "enable" : "disable"]();
  }

  _labelFullscreen() {
    const label = this.ctx.t(this.full ? "exit_fullscreen" : "fullscreen");
    if (this.fullLink.title === label) return;
    this.fullLink.title = label;
    this.fullLink.setAttribute("aria-label", label);
    const path = this.full
      ? "M14,14H19V16H16V19H14V14M5,14H10V19H8V16H5V14M8,5H10V10H5V8H8V5M19,8V10H14V5H16V8H19Z"
      : "M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z";
    this.fullLink.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="${path}"/></svg>`;
  }
}
