// ── The map of the stations ──
// The Fuel tab's map, with what the map card of Carburants France does: a pin per station with its logo and price, its
// details on a tap, the stations of a town or around you (asked from the integration, nothing is added to it), those
// out of stock on demand, zoom and full screen. The base maps, home and full screen are those of the cars' map.
import { VpCarMap, vpFillHtml } from "./atlas.js";
import { vpEsc } from "./core.js";
import { vpFuelCompareSources, vpStationSources, vpTankerkoenigSources } from "./discovery.js";
import { vpFuelData } from "./rich.js";
import { vpFailedLogos, vpLowest, vpOnMap, vpStationPin, vpStationPopup } from "./stations.js";

const VP_RADII = [1, 2, 5, 10, 15, 20, 30, 50];
const vpIcon = (path, size = 20) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path fill="currentColor" d="${path}"/></svg>`;
const VP_SEARCH = "M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z";
const VP_CLOSE = "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";
const VP_LOCATE = "M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M3.05,13H1V11H3.05C3.5,6.83 6.83,3.5 11,3.05V1H13V3.05C17.17,3.5 20.5,6.83 20.95,11H23V13H20.95C20.5,17.17 17.17,20.5 13,20.95V23H11V20.95C6.83,20.5 3.5,17.17 3.05,13M12,5A7,7 0 0,0 5,12A7,7 0 0,0 12,19A7,7 0 0,0 19,12A7,7 0 0,0 12,5Z";

const VP_STATIONS_MAP_STYLE = `
.fpin { position:absolute; transform:translate(-50%, -50%); display:flex; align-items:center; gap:5px; padding:3px 8px 3px 3px; border-radius:16px; white-space:nowrap; cursor:pointer; font-size:13px; font-weight:500; font-variant-numeric:tabular-nums;
  background:var(--card-background-color, #fff); color:var(--primary-text-color, #212121); border:2px solid var(--secondary-text-color, #727272); box-shadow:0 1px 4px rgba(0,0,0,.35); }
.fpin.best { border-color:var(--vp-ok); } .fpin.best .price { color:color-mix(in srgb, var(--vp-ok) 70%, var(--primary-text-color)); }
.fpin.out { border-color:var(--vp-warn); } .fpin.out .price { color:color-mix(in srgb, var(--vp-warn) 70%, var(--primary-text-color)); }
.fpin.none { opacity:.6; }
.vp-canvas .leaflet-marker-pane .fpin img { flex:none; box-sizing:border-box; width:auto !important; height:22px !important; max-width:52px !important; max-height:22px !important; padding:3px 5px !important; border-radius:6px; object-fit:contain; background:#fff; }
.vp-canvas .leaflet-marker-pane .fpin img.own { width:22px !important; padding:0 !important; border-radius:0; background:none; }
.vp-canvas .leaflet-marker-pane .fpin img.dark { background:#1f2a37; }
.fpin .ini { flex:none; width:22px; height:22px; border-radius:50%; display:grid; place-items:center; color:#fff; font-size:10px; font-weight:700; }
.fpin .ptext { display:flex; flex-direction:column; line-height:1.15; min-width:0; }
.fpin .ptext b { max-width:130px; overflow:hidden; text-overflow:ellipsis; font-size:11px; font-weight:500; }
.fbadge { display:inline-flex; align-items:center; gap:4px; height:18px; padding:0 7px; border-radius:9px; background:var(--fb); color:#fff; font-size:11px; font-weight:700; line-height:1; white-space:nowrap; vertical-align:middle; }
.fbadge.gazole { color:#1a1a1a; }
.fbadge:has(i) { padding-right:2px; }
.fbadge i { display:inline-grid; place-items:center; box-sizing:border-box; min-width:14px; height:14px; padding:0 2px; border-radius:7px; background:#fff; color:#1a1a1a; font-size:9px; font-style:normal; }
.fpin .fbadge { height:14px; padding:0 5px; gap:2px; font-size:9px; } .fpin .fbadge:has(i) { padding-right:2px; }
.fpin .fbadge i { min-width:11px; height:11px; font-size:7px; }
.me { position:absolute; transform:translate(-50%, -50%); box-sizing:border-box; width:22px; height:22px; border-radius:50%; background:var(--vp-accent); border:3px solid #fff; box-shadow:0 0 0 6px color-mix(in srgb, var(--vp-accent) 25%, transparent), 0 1px 4px rgba(0,0,0,.35); }
.vp-canvas path.area { stroke:var(--vp-accent); stroke-width:1.5; stroke-opacity:.7; fill:var(--vp-accent); fill-opacity:.06; }
.vp-canvas .leaflet-popup-content table { margin-top:6px; } .vp-canvas .leaflet-popup-content td { padding:3px 8px 3px 0; border:0; } .vp-canvas .leaflet-popup-content td:last-child { padding-right:0; text-align:right; font-size:11px; }
.opening { margin-top:4px; font-size:12px; --c:var(--vp-ok); color:color-mix(in srgb, var(--c) 75%, var(--primary-text-color)); } .opening.pump { --c:var(--vp-accent); } .opening.closed { --c:var(--vp-err); }
.followed { margin-top:2px; font-size:12px; color:color-mix(in srgb, var(--vp-accent) 75%, var(--primary-text-color)); }
.outs { box-sizing:border-box; height:30px; padding:0 11px; border-radius:18px; border:1px solid color-mix(in srgb, var(--primary-text-color, #212121) 18%, transparent); background:color-mix(in srgb, var(--card-background-color, #fff) 95%, transparent); color:var(--primary-text-color, #212121); box-shadow:0 1px 4px rgba(0,0,0,.3); font-size:13px; font-weight:500; cursor:pointer; }
.outs[hidden] { display:none; }
.vp-canvas .leaflet-bar a.locate { color:var(--vp-accent); }
.vp-canvas .leaflet-bar a.locate.on { background:color-mix(in srgb, var(--vp-accent) 18%, var(--card-background-color, #fff)); }
.locate.busy svg { animation:vp-locate 1s ease-in-out infinite; }
@keyframes vp-locate { 50% { opacity:.3; } }
@media (prefers-reduced-motion: reduce) { .locate.busy svg { animation:none; opacity:.5; } }
.search { position:absolute; z-index:1000; top:10px; left:10px; box-sizing:border-box; width:230px; max-width:calc(100% - 20px); height:34px; display:flex; align-items:center; gap:6px; padding:0 4px 0 10px; border-radius:17px;
  background:color-mix(in srgb, var(--card-background-color, #fff) 95%, transparent); color:var(--secondary-text-color); box-shadow:0 1px 4px rgba(0,0,0,.3); }
.pseudo .search { top:calc(10px + env(safe-area-inset-top)); }
.search:focus-within { outline:2px solid var(--vp-accent); outline-offset:-2px; }
.search[hidden], .locate[hidden] { display:none !important; }
.search > svg { flex:none; }
.search input { flex:1; width:0; min-width:0; border:0; outline:0; background:none; font:inherit; font-size:13px; color:var(--primary-text-color); }
.search input::placeholder { color:var(--secondary-text-color); opacity:1; }
.search input::-webkit-search-cancel-button { display:none; }
.search button { flex:none; width:22px; height:22px; display:grid; place-items:center; padding:0; border:0; border-radius:50%; background:none; color:inherit; cursor:pointer; }
.search button[hidden] { display:none; }
.search select { flex:none; height:26px; padding:0 4px; border:0; border-radius:13px; font:inherit; font-size:12px; background:var(--secondary-background-color, #eee); color:var(--primary-text-color); cursor:pointer; }
`;

export class VpStationsMap extends VpCarMap {
  constructor(panel) {
    super(panel);
    this.slot = ".vp-map.stations";
    // The pins are centred on their point and about 170 px wide
    this.padding = { paddingTopLeft: [100, 56], paddingBottomRight: [100, 48] };
    this.radius = 5;
    this.seq = 0;
    this.el.querySelector("style").append(VP_STATIONS_MAP_STYLE);
    // A logo that does not load becomes its initials (error does not bubble: caught on its way down)
    this.canvas.addEventListener("error", (ev) => this._logoFailed(ev.target), true);
    this._searchbar();
  }

  show(ctx) {
    super.show({ ...ctx, base: ctx.fuelBase });
    // Another tab: the details do not stay open
    if (!this.el.parentNode) this.map?.closePopup();
  }

  remove() {
    clearTimeout(this.typing);
    this.seq++;
    document.removeEventListener("pointerdown", this._onDown, true);
    document.removeEventListener("pointerup", this._onUp, true);
    super.remove();
  }

  /** What the page says around the map changes with it (title, number of stations, note). */
  _changed() {
    if (this.map) this.panel._render();
  }

  _logoFailed(img) {
    if (img.tagName !== "IMG" || !img.closest(".fpin")) return;
    vpFailedLogos.add(img.getAttribute("src"));
    const badge = document.createElement("span");
    badge.className = "ini";
    badge.style.background = img.dataset.color;
    badge.textContent = img.dataset.initials;
    img.replaceWith(badge);
  }

  // ── Search ──
  _searchbar() {
    const bar = document.createElement("div");
    bar.className = "search";
    this.searchbar = bar;
    bar.innerHTML = `${vpIcon(VP_SEARCH, 16)}<input type="search" autocomplete="off" spellcheck="false"><button type="button" hidden>${vpIcon(VP_CLOSE, 16)}</button><select>${VP_RADII.map((r) => `<option value="${r}" ${r === this.radius ? "selected" : ""}>${r} km</option>`).join("")}</select>`;
    this.el.append(bar);
    this.input = bar.querySelector("input");
    this.clear = bar.querySelector("button");
    this.radii = bar.querySelector("select");
    // Not a field of the panel's settings
    for (const type of ["input", "change"]) bar.addEventListener(type, (ev) => ev.stopPropagation());
    this.input.addEventListener("input", () => this._typed());
    this.input.addEventListener("keydown", (ev) => {
      const query = this.input.value.trim();
      if (ev.key === "Enter" && query) {
        clearTimeout(this.typing);
        this._town(query);
      } else if (ev.key === "Escape" && this.input.value) {
        // Clears the field without leaving the full screen
        ev.preventDefault();
        ev.stopPropagation();
        this._clearTown();
      }
    });
    this.clear.addEventListener("click", () => {
      this._clearTown();
      this.input.focus({ preventScroll: true });
    });
    this.radii.addEventListener("change", () => {
      this.radius = Number(this.radii.value);
      if (this.position) this._around();
    });
  }

  _typed() {
    clearTimeout(this.typing);
    const query = this.input.value.trim();
    this.clear.hidden = !this.input.value;
    if (!query) return this._leaveTown();
    // A town typed turns "Locate me" off at once
    if (this._near()) this._reset();
    // One request per pause in the typing, not per letter
    if (query.length > 1) this.typing = setTimeout(() => this._town(query), 600);
  }

  _clearTown() {
    clearTimeout(this.typing);
    this.input.value = "";
    this.clear.hidden = true;
    this._leaveTown();
  }

  /** The field is empty: its town goes, and what was said of a search that failed. */
  _leaveTown() {
    if (this.results?.mode === "city" || this.busy === "city" || this.error) this._reset();
  }

  _near() {
    return this.results?.mode === "near" || this.busy === "near";
  }

  /** Back to the stations followed; the answer of a search still running is ignored. */
  _reset() {
    this.seq++;
    this.results = this.busy = this.error = this.position = null;
    this._changed();
  }

  _town(query) {
    this.position = null;
    this._search("city", { query }, { query });
  }

  _around() {
    const { latitude, longitude, home } = this.position;
    const { radius } = this;
    this._search("near", { latitude, longitude, radius }, { latitude, longitude, radius, home });
  }

  async _toggleNear() {
    if (this._near()) return this._reset();
    this._clearTown();
    const seq = ++this.seq;
    this.busy = "near";
    this.error = null;
    this._changed();
    const position = await this._locate();
    if (seq !== this.seq) return;
    if (position) {
      this.position = position;
      this._around();
      return;
    }
    this.busy = null;
    this.error = this.ctx.t("sm_no_position");
    this._changed();
  }

  /** The browser's position (HTTPS or the companion app), else the user's person, else home; null without any. */
  async _locate() {
    const here = await new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition((p) => resolve(p.coords), () => resolve(null), { timeout: 10000, maximumAge: 60000 });
    });
    if (here) return { latitude: here.latitude, longitude: here.longitude };
    const { states, user } = this.ctx.hass;
    const person = Object.values(states).find((s) => s.entity_id.startsWith("person.") && user?.id && s.attributes.user_id === user.id && s.attributes.latitude != null);
    const at = (person || states["zone.home"])?.attributes;
    return at?.latitude == null ? null : { latitude: at.latitude, longitude: at.longitude, home: !person };
  }

  /** Asks Carburants France, which knows the names and the logos; the last request asked is the one shown. */
  async _search(mode, params, about) {
    const seq = ++this.seq;
    this.busy = mode;
    this.error = null;
    this._changed();
    const { hass } = this.ctx;
    // Its own fuels only: it does not know those of Tankerkönig
    const own = vpStationSources(hass).flatMap((id) => (hass.states[id].attributes.fuels || []).map((f) => f?.key));
    const fuels = [...new Set(own.filter(Boolean))];
    try {
      const { stations, fuels: sold, place, truncated } = await hass.callWS({ type: "carburants_france/search", ...params, ...(fuels.length ? { fuels } : {}) });
      if (seq !== this.seq) return;
      this.results = { ...about, mode, stations, fuels: sold, place, truncated };
      this.all = false;
    } catch (err) {
      if (seq !== this.seq) return;
      this.error = String(err?.message || err);
      // The map never shows another search than the one asked: another radius goes back to the one shown, and a town
      // not found leaves the stations followed
      if (mode === "near" && this.results?.mode === "near") this.radii.value = this.radius = this.results.radius;
      else this.results = null;
    }
    this.busy = null;
    this._changed();
  }

  // ── Map ──
  _create() {
    super._create();
    const outs = new this.L.Control({ position: "bottomleft" });
    outs.onAdd = () => {
      this.outs = this.L.DomUtil.create("button", "outs");
      this.outs.type = "button";
      this.L.DomEvent.disableClickPropagation(this.outs);
      this.outs.addEventListener("click", () => {
        this.all = !this.all;
        this._changed();
      });
      return this.outs;
    };
    outs.addTo(this.map);
    // A tap elsewhere (pressed and released outside the map) closes the details and hides those out of stock again
    const outside = (ev) => !ev.composedPath().includes(this.el);
    this._onDown = (ev) => {
      this.pressedOut = outside(ev);
    };
    this._onUp = (ev) => {
      if (!this.pressedOut || !outside(ev) || !this.el.isConnected) return;
      this.map.closePopup();
      if (!this.all) return;
      this.all = false;
      // After the click that this tap makes: the page does not move under it
      setTimeout(() => this._changed(), 0);
    };
    document.addEventListener("pointerdown", this._onDown, true);
    document.addEventListener("pointerup", this._onUp, true);
  }

  /** "Locate me", under the full screen button. */
  _tools(bar) {
    const { L } = this;
    this.locate = L.DomUtil.create("a", "locate", bar);
    this.locate.href = "#";
    this.locate.setAttribute("role", "button");
    this.locate.innerHTML = vpIcon(VP_LOCATE);
    L.DomEvent.on(this.locate, "click", (ev) => {
      L.DomEvent.preventDefault(ev);
      this._toggleNear();
    });
  }

  _labels() {
    const { t, hass } = this.ctx;
    const near = this._near();
    // The searches are asked to Carburants France
    const search = Boolean(vpStationSources(hass).length || hass.config?.components?.includes("carburants_france"));
    for (const el of [this.searchbar, this.locate]) if (el.hidden === search) el.hidden = !search;
    const label = (el, text) => {
      if (el.title === text) return;
      el.title = text;
      el.setAttribute("aria-label", text);
    };
    label(this.input, t("sm_search"));
    if (this.input.placeholder !== this.input.title) this.input.placeholder = this.input.title;
    label(this.clear, t("sm_clear"));
    label(this.radii, t("sm_radius"));
    label(this.locate, t(near ? "sm_back" : "sm_locate"));
    this.locate.classList.toggle("on", near);
    this.locate.classList.toggle("busy", this.busy === "near");
    if (this.locate.getAttribute("aria-pressed") !== String(near)) this.locate.setAttribute("aria-pressed", String(near));
  }

  _draw() {
    const { ctx, results } = this;
    const { hass, t } = ctx;
    this._labels();
    // Home Assistant updates many times a second: drawn again when the stations or their looks changed, and every
    // minute for the opening hours
    const seen = [results, this.all, ctx.mapFuel, ctx.lang, t("sm_title"), Math.floor(ctx.now / 60000), hass.states["zone.home"], ...[...vpStationSources(hass), ...vpTankerkoenigSources(hass), ...vpFuelCompareSources(hass)].map((id) => hass.states[id])];
    if (this.fitted && this.seen?.length === seen.length && seen.every((x, i) => x === this.seen[i])) return;
    this.seen = seen;
    const { L, map } = this;
    const data = results || vpFuelData(hass);
    const { shown, hidden } = vpOnMap(data, this.all);
    const said = { fuels: data.fuels, picked: data.fuels.find((f) => f.key === ctx.mapFuel), best: vpLowest(shown, data.fuels), count: shown.length, searched: Boolean(results) };
    this.outs.hidden = !hidden;
    this.outs.textContent = this.all ? t("sm_hide_out") : hidden === 1 ? t("sm_show_one") : t("sm_show_all", { n: hidden });
    this.pending = [];
    const points = [];
    const old = this.markers;
    this.markers = new Map();
    for (const s of shown) {
      const at = [s.latitude, s.longitude];
      points.push(at);
      let m = old.get(s.station_id);
      if (m) old.delete(s.station_id);
      else {
        m = L.marker(at, { riseOnHover: true });
        m.body = document.createElement("div");
        // The details are written when they are opened, not for every station, and kept clear of the search field
        m.bindPopup(() => {
          m.fill();
          return m.body;
        }, { minWidth: 220, maxWidth: 280, autoPanPaddingTopLeft: [10, 54], autoPanPaddingBottomRight: [10, 10] });
      }
      this.markers.set(s.station_id, m);
      m.fill = () => vpFillHtml(m.body, vpStationPopup(this.ctx, s, said));
      const html = vpStationPin(ctx, s, said);
      if (m.key !== html) {
        m.key = html;
        m.setIcon(L.divIcon({ className: "", html, iconSize: null, iconAnchor: [0, 0], popupAnchor: [0, -14] }));
      }
      m.setZIndexOffset(html.startsWith('<div class="fpin best"') ? 1000 : 0);
      m.setLatLng(at);
      if (m.isPopupOpen()) m.fill();
      if (!map.hasLayer(m)) this.pending.push(m);
    }
    for (const m of old.values()) m.remove();
    this._drawArea(points);
    this._place(points, [results?.mode, results?.radius, ...this.markers.keys()].join());
  }

  /** Around you: the area searched and where from. Otherwise home, only with the stations followed. */
  _drawArea(points) {
    const { L, map, results } = this;
    const near = results?.mode === "near" ? results : null;
    if (this.area?.near !== near) {
      this.area?.layer.remove();
      this.area = null;
    }
    if (results) this.home?.remove();
    else this._drawHome(points);
    if (!near) return;
    const at = [near.latitude, near.longitude];
    const metres = near.radius * 1000;
    if (!this.area) {
      const layer = L.layerGroup([
        // Its colours are in the styles: an SVG attribute does not take the theme's variables
        L.circle(at, { radius: metres, interactive: false, className: "area" }),
        L.marker(at, { icon: L.divIcon({ className: "", html: `<div class="me" title="${vpEsc(this.ctx.t(near.home ? "at_home" : "sm_you"))}"></div>`, iconSize: null, iconAnchor: [0, 0] }), zIndexOffset: -1000, keyboard: false }),
      ]);
      this.area = { near, layer };
    }
    if (!map.hasLayer(this.area.layer)) this.pending.push(this.area.layer);
    const box = L.latLng(at).toBounds(metres * 2);
    points.push(box.getSouthWest(), box.getNorthEast());
  }
}
