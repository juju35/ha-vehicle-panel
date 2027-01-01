// ── The sidebar panel ──
import { vpAtlas, VpCarMap, VP_EXTRA_STYLE } from "./atlas.js";
import { VpStationsMap } from "./stations-map.js";
import { vpChargers } from "./chargers.js";
import { vpCharging, vpGarage, vpHasGarage, vpIsEV, vpRunExtra, vpCSV } from "./features.js";
import { VEHICLE_PANEL_VERSION, VP_TABS, vpName, vpEsc, vpKm, vpLang, vpNum, vpLoadStrings, vpT } from "./core.js";
import { vpPictureUrl, vpVehicle } from "./discovery.js";
import { vpCarFailed, vpDrawingListeners } from "./catalogue.js";
import { vpCard, vpFiledTrips, vpFilesTrips, vpFuelData, vpLeaseInfo, vpPriceSensor, vpService, vpStationsFor } from "./rich.js";
import { vpHoldScroll, vpReleaseScroll } from "./hold-scroll.js";
import { vpMorph } from "./morph.js";
import { vpHeader } from "./header.js";
import { VP_HEADER_STYLE } from "./header-scenes.js";
import { vpFailedLogos } from "./stations.js";
import { VP_STYLE } from "./styles.js";
import { vpWatch } from "./watch.js";
import { vpPanelFold } from "./fold.js";
import { VP_PHONE_CSS, vpPhoneWatch } from "./phone.js";
import { vpConsumptionTab, vpFuelTab, vpLeaseTab, vpMaintenanceTab, vpTrips } from "./tabs.js";
import { vpOverview, vpSettingsTab } from "./views.js";

// Contrast (ha-* charter: soft-shadowed cards): the cards stand out from the page and their rows from the cards, in a
// light theme (deeper soft shadow, rows tinted from the text colour) as in a dark one (cards raised a step with a thin
// edge). An adopted stylesheet, so it survives every render and comes after the panel's own styles.
const HA_PANEL_CONTRAST_CSS = `:host { --ha-card-box-shadow:0 1px 3px rgba(31,35,40,.10), 0 12px 30px rgba(47,111,222,.16); --secondary-background-color:color-mix(in srgb, var(--primary-text-color, #1f2328) 7%, var(--card-background-color, #fff)); --vp-soft:var(--secondary-background-color); --vp-shadow:var(--ha-card-box-shadow); }
:host(.contrast-dark) { --card-background-color:color-mix(in srgb, #fff 12%, var(--primary-background-color, #111)); --ha-card-background:var(--card-background-color); --secondary-background-color:color-mix(in srgb, #fff 19%, var(--primary-background-color, #111)); --ha-card-box-shadow:inset 0 0 0 1px rgba(255,255,255,.08), 0 10px 26px rgba(0,0,0,.45); }
.c { box-shadow:var(--ha-card-box-shadow); }`;

/** Applies the contrast stylesheet once the shadow root exists, and follows Home Assistant's dark mode. */
function haPanelContrast(el, hass) {
  el.classList?.toggle("contrast-dark", Boolean(hass?.themes?.darkMode));
  const root = el.shadowRoot;
  if (el._contrastSheet) return;
  if (!root) {
    // The shadow root comes with the first render: try again right after it
    setTimeout(() => el.shadowRoot && !el._contrastSheet && haPanelContrast(el, hass), 0);
    return;
  }
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(HA_PANEL_CONTRAST_CSS);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    el._contrastSheet = sheet;
  } catch (_err) {
    // No constructable stylesheet (tests): the panel keeps its own styles
  }
}

const VP_VIEWS = { overview: vpOverview, map: vpAtlas, charging: vpCharging, garage: vpGarage, trips: vpTrips, consumption: vpConsumptionTab, fuel: vpFuelTab, maintenance: vpMaintenanceTab, lease: vpLeaseTab, settings: vpSettingsTab };
// The history behind the charts is fetched again after this long
const VP_HISTORY_TTL = 10 * 60 * 1000;

export class VehiclePanel extends HTMLElement {
  constructor() {
    super();
    this._settings = null;
    this._kept = new Map();
    this._strings = null;
    this._history = {};
    this._historyAt = 0;
    this._draft = null;
    this._uid = `vp${Math.random().toString(36).slice(2, 7)}`;
  }

  set hass(hass) {
    haPanelContrast(this, hass);
    const first = !this._hass;
    this._hass = hass;
    if (first) this._init();
    // Nothing the page shows changed (another entity of the house): not worked out again
    if (!this._watch?.same(hass)) this._render();
    if (!first) this._follow();
    this._menu();
  }

  get hass() {
    return this._hass;
  }

  set narrow(v) {
    this._narrow = v;
    this._menu();
  }

  /** Home Assistant's menu button (shown on a narrow screen or with the sidebar hidden) needs hass and narrow. */
  _menu() {
    const menu = this.shadowRoot?.querySelector?.("ha-menu-button");
    if (!menu) return;
    menu.hass = this._hass;
    menu.narrow = this._narrow;
  }

  set route(route) {
    this._route = route;
    this._render();
  }

  set panel(panel) {
    this._panel = panel;
  }

  _lang() {
    return vpLang(this._hass?.locale?.language || this._hass?.language);
  }

  _t(key, vars) {
    return vpT(this._strings, key, vars);
  }

  _tab() {
    const seg = String(this._route?.path || "").split("/").filter(Boolean)[0];
    return VP_TABS.includes(seg) ? seg : "overview";
  }

  async _init() {
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.addEventListener("pointerdown",ev=>{
        clearTimeout(this._holdTimer);
        this._held = false;
        this._origin = [ev.clientX, ev.clientY];
        const el=ev.target.closest?.('[data-act="gesture"]');
        const v=el && this._vehicle(el.dataset.v);
        if (v?.cfg.hold) this._holdTimer = setTimeout(() => {
          if (!el.isConnected || this._dialog) return;
          this._held = true;
          vpRunExtra(this, v, v.cfg.hold);
        }, 600);
      });
      this.shadowRoot.addEventListener("pointermove", (ev) => {
        if (this._origin && Math.hypot(ev.clientX - this._origin[0], ev.clientY - this._origin[1]) > 10) clearTimeout(this._holdTimer);
      });
      for (const type of ["pointerup", "pointercancel", "pointerleave"]) this.shadowRoot.addEventListener(type, () => {
        this._origin = null;
        clearTimeout(this._holdTimer);
      });
      this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
      // A brand's logo in the list of stations that does not load: its initial instead (error does not bubble)
      this.shadowRoot.addEventListener("error", (ev) => {
        if (vpCarFailed(ev.target.getAttribute?.("src") || ev.target.getAttribute?.("href"))) return;
        if (ev.target.matches?.(".sveh img")) ev.target.style.visibility = "hidden";
        if (!ev.target.matches?.("img.logo")) return;
        vpFailedLogos.add(ev.target.getAttribute("src"));
        this._render();
      }, true);
      this.shadowRoot.addEventListener("input", (ev) => this._onInput(ev));
      this.shadowRoot.addEventListener("picture-changed", (ev) => this._onPicture(ev.target.dataset.vehicle, ev.detail.value));
      this.shadowRoot.addEventListener("change", (ev) => this._onInput(ev));
      this.shadowRoot.addEventListener("keydown", (ev) => {
        if(ev.target.dataset?.act==="gesture" && ["Enter"," "].includes(ev.key)){ev.preventDefault();this._act(ev.target);}
        if (!this._dialog) return;
        if (ev.key === "Escape") this._close();
        else if (ev.key === "Enter" && ev.composedPath()[0]?.tagName === "INPUT") this._confirm();
      });
    }
    const lang = this._lang();
    const [strings, res] = await Promise.all([vpLoadStrings(lang), this._hass.callWS({ type: "vehicle_panel/settings" }).catch(() => null)]);
    this._strings = strings;
    this._settings = res?.settings || { vehicles: [], fuel_entities: [], maintenance_entities: [], low_range: 100 };
    this._sig = null;
    this._render();
    this._fetchHistory();
    this._subscribe();
  }

  /** The settings saved elsewhere, followed while the panel is on the page. */
  _subscribe() {
    if (this._unsub || !this._settings || this.isConnected === false || !this._hass?.connection?.subscribeMessage) return;
    const sub = this._hass.connection.subscribeMessage((msg) => this._onSettings(msg.settings), { type: "vehicle_panel/subscribe_settings" });
    this._unsub = sub;
    // Not known by the integration until Home Assistant restarts after an update
    sub.catch(() => {
      if (this._unsub === sub) this._unsub = null;
    });
  }

  _onSettings(settings) {
    if (!settings || JSON.stringify(settings) === JSON.stringify(this._settings)) return;
    this._settings = settings;
    this._kept = new Map();
    // What an administrator is typing in the Settings tab is kept
    if (!this._draft) this._settingsDirty = true;
    this._sig = null;
    this._render();
    this._historyAt = 0;
    this._fetchHistory();
  }

  /**
   * The vehicles of the settings. When their location is for administrators only, another user's panel drops the
   * trackers (no place, map or directions to the cars): the panel only, the trackers stay readable elsewhere.
   */
  _vehicles(hass = this._hass) {
    const hide = this._settings?.location_admins_only === true && !hass?.user?.is_admin;
    return (this._settings?.vehicles || []).map((cfg) => {
      const v = vpVehicle(hass, this._draftOf(cfg));
      return hide && !v.missing ? { ...v, ent: { ...v.ent, location: undefined, location_last_activity: undefined } } : v;
    });
  }

  /** Trips for administrators only: another user's panel has no Trips tab, list of trips nor kilometres of the week. */
  _hideTrips() {
    return this._settings?.trips_admins_only === true && !this._hass?.user?.is_admin;
  }

  _draftOf(cfg) {
    return this._draft?.vehicles?.[cfg.device_id] ? { ...cfg, ...this._draft.vehicles[cfg.device_id] } : cfg;
  }

  /**
   * The recorder's data behind the charts: the mileage (8 days), the average consumption (8 weeks), the 30-day price
   * of the stations of the fuel shown, and the monthly mileage statistics (this month, and the lease contracts).
   */
  async _fetchHistory() {
    if (!this._hass?.callWS || Date.now() - this._historyAt < VP_HISTORY_TTL) return;
    this._historyAt = Date.now();
    const vs = this._vehicles().filter((v) => !v.missing);
    const now = Date.now();
    const ask = (ids, days) => this._ask(ids, days, now);
    // On their own: the charts don't wait for a month of positions
    const places = this._fetchPlaces(vs);
    const prices = this._priceSensors();
    const monthStart = new Date(now);
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const from = Math.min(monthStart.getTime() - 86400000, ...vs.map((v) => vpLeaseInfo(this._hass, v, now)?.start).filter(Number.isFinite));
    const mileages = vs.map((v) => v.ent.mileage).filter(Boolean);
    const stats = mileages.length
      ? this._hass
          .callWS({ type: "recorder/statistics_during_period", start_time: new Date(from - 31 * 86400000).toISOString(), period: "month", statistic_ids: mileages, types: ["state"], units: { distance: "km" } })
          .catch(() => ({}))
      : Promise.resolve({});
    const shown = this._hideTrips() ? [] : mileages;
    const days = shown.length
      ? this._hass
          .callWS({ type: "recorder/statistics_during_period", start_time: new Date(now - 31 * 86400000).toISOString(), period: "day", statistic_ids: shown, types: ["change"], units: { distance: "km" } })
          .catch(() => ({}))
      : Promise.resolve({});
    const [miles, cons, price, st, byDay] = await Promise.all([ask(this._hideTrips() ? [] : mileages, 8), ask(vs.map((v) => v.consumption?.average).filter(Boolean), 56), ask(prices, 30), stats, days]);
    this._history = { ...miles, ...cons, ...price };
    this._priced = new Set(prices);
    this._stats = st || {};
    this._days = byDay || {};
    this._sig = null;
    this._render();
    // Another fuel picked meanwhile
    await Promise.all([places, this._fetchPrices()]);
  }

  /** The price sensors of the stations of the fuel shown. */
  _priceSensors() {
    const data = vpFuelData(this._hass);
    const fuel = data.fuels.find((f) => f.key === this._fuel) || data.fuels[0];
    return fuel ? vpStationsFor(data, fuel.key).map((s) => s.sensor || vpPriceSensor(this._hass, s.id, fuel.name)).filter(Boolean) : [];
  }

  /** Another fuel shown: the 30-day prices of its stations alone, asked once until the next reading of the history. */
  async _fetchPrices() {
    const missing = this._priced ? this._priceSensors().filter((id) => !this._priced.has(id)) : [];
    if (!missing.length || !this._hass?.callWS) return;
    const priced = this._priced;
    for (const id of missing) priced.add(id);
    const prices = await this._ask(missing, 30, Date.now());
    // The whole history was read again meanwhile: it has its own
    if (priced !== this._priced) return;
    this._history = { ...this._history, ...prices };
    this._sig = null;
    this._render();
  }

  /** The recorder's history of entities over the last `days` days, {} when it can't be read. */
  async _ask(ids, days, now) {
    if (!ids.length) return {};
    try {
      return await this._hass.callWS({
        type: "history/history_during_period",
        start_time: new Date(now - days * 86400000).toISOString(),
        end_time: new Date(now).toISOString(),
        entity_ids: ids,
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
    } catch {
      return {};
    }
  }

  /** What tells that a trip has ended: when those listed did. */
  _tripsKey(vehicles) {
    return this._hideTrips() ? "" : vehicles.map((v) => (vpCard(this._hass, v)?.trips || []).map((tr) => tr.end).join()).join("|");
  }

  /** While the panel stays open: the recorder's data every 10 minutes, and the places as soon as a trip has ended. */
  _follow() {
    if (!this._settings || !this._historyAt) return;
    const vs = (this._shown || []).filter((v) => !v.missing);
    if (Date.now() - this._historyAt >= VP_HISTORY_TTL) this._fetchHistory();
    else if (this._tripsKey(vs) !== this._placesKey) this._fetchPlaces(vs);
  }

  /** Where the trips listed started and ended: filed by the car's integration, else the zones of its tracker. */
  async _fetchPlaces(vehicles) {
    this._placesKey = this._tripsKey(vehicles);
    const run = (this._placesRun || 0) + 1;
    this._placesRun = run;
    const now = Date.now();
    const places = {};
    const tracks = {};
    if (!this._hideTrips())
      await Promise.all(
        vehicles.map(async (v) => {
          const trips = vpCard(this._hass, v)?.trips || [];
          const first = Math.min(...trips.map((tr) => Date.parse(tr.start)).filter(Number.isFinite));
          if (!v.ent.location || !Number.isFinite(first)) return;
          const from = Math.max(first, now - 31 * 86400000) - 3600000;
          if (vpFilesTrips(this._hass, v))
            places[v.id] = await this._hass
              .callWS({ type: "call_service", domain: "bavariandata", service: "get_trips", service_data: { device_id: v.id, from: new Date(from).toISOString().slice(0, 10) }, return_response: true })
              .then((r) => vpFiledTrips(r?.response?.trips))
              .catch(() => []);
          if (places[v.id]?.length) return;
          const rows = (await this._ask([v.ent.location], (now - from) / 86400000, now))?.[v.ent.location] || [];
          // A position sent every few seconds: only the changes of zone are kept
          tracks[v.ent.location] = rows.filter((r, i) => i === 0 || r.s !== rows[i - 1].s);
        }),
      );
    // Asked again since: the later answer is the good one
    if (run !== this._placesRun) return;
    this._places = places;
    this._tracks = tracks;
    this._placesAt = now;
    this._sig = null;
    this._render();
  }

  /** The chargers of the settings, as edited in the Settings tab. */
  _chargerList() {
    return this._draft?.chargers || this._settings?.chargers || [];
  }

  _ctx(hass = this._hass) {
    const vehicles = this._vehicles(hass);
    const listed = this._chargerList();
    return {
      hass,
      lang: this._lang(),
      t: (k, vars) => this._t(k, vars),
      settings: {
        ...this._settings,
        ...(this._draft?.low_range != null ? { low_range: this._draft.low_range } : {}),
        ...(this._draft?.location_admins_only != null ? { location_admins_only: this._draft.location_admins_only } : {}),
        ...(this._draft?.trips_admins_only != null ? { trips_admins_only: this._draft.trips_admins_only } : {}),
        ...(this._draft?.phone_header ? { phone_header: this._draft.phone_header } : {}),
      },
      hideTrips: this._hideTrips(),
      vehicles,
      chargers: vpChargers(hass, { chargers: listed }, vehicles),
      chargerNames: Object.fromEntries(listed.map((c) => [c.device_id, c.name || ""])),
      kept: this._kept,
      history: this._history,
      night: !!hass?.themes?.darkMode,
      now: Date.now(),
      uid: this._uid,
      pressed: this._pressed,
      limit: this._limit,
      saveState: this._saveState,
      settingsOf: this._settingsOf,
      stats: this._stats || {},
      period: this._period ?? 7,
      days: this._days || {},
      places: this._places || {},
      tracks: this._tracks || {},
      placesAt: this._placesAt,
      base: this._base || "ha",
      cveh: this._cveh,
      metric: this._metric,
      fuel: this._fuel,
      mapFuel: this._mapFuel || "all",
      fuelBase: this._fuelBase || "ha",
      stationsMap: this._stationsMap || {},
    };
  }

  connectedCallback() {
    // A drawing of the catalogue is there: the tiles, the bar, the map and the list of the settings show it
    this._onDrawing ||= () => {
      this._settingsDirty = true;
      this._sig = null;
      this._render();
    };
    vpDrawingListeners.add(this._onDrawing);
    this._onScroll ||= () => vpReleaseScroll(this);
    globalThis.addEventListener?.("scroll", this._onScroll, { passive: true });
    this._subscribe();
    if (!this._fold && this.shadowRoot?.querySelector?.(".banner")) {
      this._attachFold();
      this._render();
    }
  }

  disconnectedCallback() {
    vpDrawingListeners.delete(this._onDrawing);
    globalThis.removeEventListener?.("scroll", this._onScroll);
    this._unsub?.then((unsub) => unsub()).catch(() => {});
    this._unsub = null;
    clearTimeout(this._holdTimer);
    clearTimeout(this._limitTimer);
    this._limit = null;
    this._map?.remove();
    this._map = null;
    this._stationsMap?.remove();
    this._stationsMap = null;
    this._fold?.detach();
    this._fold = null;
  }

  /**
   * The top bar folds on scroll into one sticky bar with the tabs as icon pills, as on the other ha-* panels (see
   * vpPanelFold). Attached again when the page is rewritten (another tab), folded straight away if it was.
   */
  _attachFold(folded = false) {
    this._fold?.detach();
    this._fold = vpPanelFold(this, {
      top: ".banner",
      tabs: ".tabs",
      tab: ".tab",
      key: (b) => b.dataset.tab,
      icons: {
        overview: "mdi:view-dashboard-outline",
        map: "mdi:map", charging: "mdi:ev-station", garage: "mdi:garage",
        trips: "mdi:map-marker-path",
        consumption: "mdi:chart-line",
        fuel: "mdi:gas-station",
        maintenance: "mdi:wrench-outline",
        lease: "mdi:file-document-outline",
        settings: "mdi:cog",
      },
      name: ".banner .htitle",
      sub: ".banner .hsub",
      icon: ".banner .hicon",
      status: ".banner .pill",
      accent: "var(--vp-accent)",
      // The car icon is outlined (stroke): no fill in the folded bar
      css: '.pf-ic svg[fill="none"] { fill:none; }',
      folded,
      menu: () => ({ hass: this._hass, narrow: this._narrow, show: true }),
    });
  }

  /** The tabs shown: Lease only when a car has a contract, Trips unless they are for administrators only… */
  _tabs(ctx) {
    const lease = ctx.vehicles.some((v) => vpLeaseInfo(ctx.hass, v, ctx.now));
    const visible = { lease, trips: !ctx.hideTrips, map: ctx.vehicles.some(v=>v.ent?.location), garage: ctx.vehicles.some(vpHasGarage), charging: ctx.chargers.length > 0 || ctx.vehicles.some(vpIsEV) };
    return VP_TABS.filter(k=>visible[k]!==false);
  }

  _render() {
    if (!this.shadowRoot || !this._hass || !this._settings) return;
    // A dialog with fields stays as it is while it is open, so that what is typed in it is kept
    if (this._dialog?.fields && this._sig && this.shadowRoot.querySelector?.(".dialog")) return;
    this._watch = vpWatch(this._hass);
    const ctx = this._ctx(this._watch.hass);
    this._shown = ctx.vehicles;
    const tabs = this._tabs(ctx);
    const tab = tabs.includes(this._tab()) ? this._tab() : "overview";
    // The Settings tab is drawn again only when its tab, draft or vehicles change (not on every state), so that a
    // field being typed in keeps its focus.
    let body;
    if (tab === "settings" && this._settingsHtml && this._lastTab === "settings" && !this._settingsDirty) body = this._settingsHtml;
    else body = this._body(ctx, tab);
    if (tab === "settings") {
      this._settingsHtml = body;
      this._settingsDirty = false;
    }
    const html = this._frame(ctx, tabs, tab, body);
    if (html !== this._sig) {
      this._sig = html;
      const banner = this.shadowRoot.querySelector?.(".banner");
      const inPlace = Boolean(banner) && this._lastTab === tab;
      this._lastTab = tab;
      if (inPlace) {
        const page = document.createElement("template");
        page.innerHTML = html;
        vpHoldScroll(this, () => vpMorph(this.shadowRoot, page.content));
        if (!this._fold) this._attachFold();
      } else {
        const folded = Boolean(this.hasAttribute?.("pf-folded"));
        if (this.style) this.style.minHeight = "";
        this.shadowRoot.innerHTML = html;
        const nav=this.shadowRoot.querySelector?.(".tabs");
        const active=nav?.querySelector(".active");
        if(active && nav.scrollWidth>nav.clientWidth)nav.scrollLeft=active.offsetLeft-nav.offsetLeft-(nav.clientWidth-active.offsetWidth)/2;
        this._attachFold(folded);
      }
      this._menu();
      const dialog = this.shadowRoot.querySelector?.(".dialog");
      if (dialog && !dialog.contains(this.shadowRoot.activeElement)) dialog.querySelector("[data-autofocus]")?.focus();
    }
    this._setupPicture();
    if (this._map || this.shadowRoot.querySelector?.(".vp-map:not(.stations)")) (this._map ||= new VpCarMap(this)).show(ctx);
    if (this._stationsMap || this.shadowRoot.querySelector?.(".vp-map.stations")) (this._stationsMap ||= new VpStationsMap(this)).show(ctx);
  }

  /** The picture part of the vehicle shown in the Settings tab. */
  _setupPicture() {
    const el = this.shadowRoot.querySelector?.("vehicle-panel-picture");
    const v = el?.setup && this._vehicle(el.dataset.vehicle);
    if (!v || v.missing) return;
    const { image, car, paint } = v.cfg;
    el.hass = this._hass;
    el.setup({
      t: (key) => this._t(key),
      lang: this._lang(),
      device: this._hass.devices[v.id],
      name: v.name,
      auto: vpPictureUrl(this._hass, v.picture),
      value: image ? { image } : car ? { car, ...(paint ? { paint } : {}) } : {},
    });
  }

  /** Another picture: kept with the other changes, until they are saved. */
  _onPicture(id, value) {
    this._draft ||= { vehicles: {} };
    this._draft.vehicles[id] = { ...this._draft.vehicles[id], image: "", car: "", paint: "", ...value };
    this._saveState = null;
    this._settingsDirty = true;
    this._sig = null;
    this._render();
  }

  _body(ctx, tab) {
    if (!ctx.vehicles.length && tab !== "settings") return `<div class="c"><div class="note">${vpEsc(this._t("no_vehicle"))}</div></div>`;
    return VP_VIEWS[tab](ctx);
  }

  _frame(ctx, tabs, tab, body) {
    const nav = tabs.map((k) => `<button class="tab ${k === tab ? "active" : ""}" data-tab="${k}" role="tab" aria-selected="${k === tab}">${vpEsc(this._t(`tab_${k}`))}</button>`).join("");
    this._phone?.();
    return `<style>${VP_STYLE}${VP_HEADER_STYLE}${VP_EXTRA_STYLE}${VP_PHONE_CSS}</style>
      ${vpHeader(ctx, tab)}
      <nav class="tabs" role="tablist">${nav}</nav>
      <main>${body}</main>${this._dialogHtml()}`;
  }

  /** The dialog asked before an action: a question, or a small form (refuel, service). */
  _dialogHtml() {
    const d = this._dialog;
    if (!d) return "";
    const fields = (d.fields || [])
      .map(
        (f, i) =>
          `<label class="f">${vpEsc(this._t(f.label))}<input type="number" min="0" step="any" inputmode="decimal" name="${vpEsc(f.name)}" value="${vpEsc(f.value ?? "")}" ${i === 0 ? "data-autofocus" : ""}></label>`,
      )
      .join("");
    return `<div class="scrim" data-act="cancel"></div><div class="dialog" role="dialog" aria-modal="true" aria-label="${vpEsc(d.title || d.text)}">
      ${d.title ? `<b>${vpEsc(d.title)}</b>` : ""}${d.text ? `<div class="s">${vpEsc(d.text)}</div>` : ""}
      ${fields ? `<div class="form">${fields}</div>` : ""}${d.error ? `<div class="s err">${vpEsc(this._t(d.error))}</div>` : ""}
      <div class="acts end"><button class="btn" data-act="cancel">${vpEsc(this._t("cancel"))}</button><button class="btn ${d.danger ? "err" : "accent"}" data-act="ok" ${fields ? "" : "data-autofocus"}>${vpEsc(this._t(d.ok || "confirm"))}</button></div></div>`;
  }

  _onClick(ev) {
    const path = ev.composedPath();
    const el = path.find((n) => n?.dataset && (n.dataset.period || n.dataset.base || n.dataset.tab || n.dataset.act || n.dataset.save !== undefined || n.dataset.cveh || n.dataset.metric || n.dataset.fuel || n.dataset.mfuel || n.dataset.stop !== undefined || n.dataset.sveh));
    if (!el || el.dataset.stop !== undefined) return;
    if (el.dataset.period) return this._set("_period",Number(el.dataset.period));
    if (el.dataset.base) return this._set("_base",el.dataset.base);
    if (el.dataset.tab) return this._go(el.dataset.tab);
    if (el.dataset.save !== undefined) return this._save();
    if (el.dataset.sveh) {
      this._settingsDirty = true;
      return this._set("_settingsOf", el.dataset.sveh);
    }
    if (el.dataset.cveh) return this._set("_cveh", el.dataset.cveh);
    if (el.dataset.metric) return this._set("_metric", el.dataset.metric);
    if (el.dataset.mfuel) return this._set("_mapFuel", el.dataset.mfuel);
    if (el.dataset.fuel) {
      this._set("_fuel", el.dataset.fuel);
      return this._fetchPrices();
    }
    return this._act(el);
  }

  _set(key, value) {
    this[key] = value;
    this._sig = null;
    this._render();
  }

  _vehicle(id) {
    return this._vehicles().find((v) => v.id === id);
  }

  /** An action of a button: asked first in the panel, then run. */
  _act(el) {
    const { act, id, v: vid, label, o } = el.dataset;
    const t = (k, vars) => this._t(k, vars);
    const v = vid ? this._vehicle(vid) : null;
    const call = (domain, service, data) => () => this._hass.callService(domain, service, data);
    if (act === "gesture" && v) {
      if (this._held) { this._held=false; return; }
      return vpRunExtra(this,v,v.cfg.tap);
    }
    if (act === "more" && id) {
      this._map?.exitFullscreen();
      return this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true }));
    }
    if (act === "extra" && v) return vpRunExtra(this,v,id,o);
    if (["csv", "archive", "rebuild", "charge", "refuel"].includes(act)) {
      const current = vpCard(this._hass, v);
      if (!current || (act !== "csv" && !current.entry_id)) return;
    }
    if (act === "csv" && v) {
      const file=new Blob(["\ufeff",vpCSV(this._ctx(),vpCard(this._hass,v))],{type:"text/csv;charset=utf-8"});
      const a=document.createElement("a");
      a.href=URL.createObjectURL(file);
      a.download=v.name+".csv";
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
      return;
    }
    if (act === "archive" && v && this._hass.user?.is_admin) {
      const card=vpCard(this._hass,v);
      const path=`exports/vehicle-${Date.now()}.csv`;
      return this._open({text:`${t("s_archive")} · ${v.name} → /config/${path} ?`,run:call("vehicle_consumption","export",{config_entry_id:card.entry_id,path})});
    }
    if (act === "rebuild" && v && this._hass.user?.is_admin) {
      const card=vpCard(this._hass,v);
      return this._open({text:t("s_history")+" · "+v.name+" ?",run:call("vehicle_consumption","import_history",{config_entry_id:card.entry_id,days:365})});
    }
    if (act === "charger-remove") return this._editChargers(this._chargerList().filter((c) => c.device_id !== id));
    if (act === "limit-cancel") return this._set("_limit", null);
    if (act === "limit-set") return this._setLimit();
    if (act === "cancel") return this._close();
    if (act === "ok") return this._confirm();
    if (act === "press") return this._open({ text: t("ask_press", { name: label, car: v?.name || el.dataset.of || "" }), run: () => this._press(id) });
    if (act === "lock") return this._open({ text: t("ask_lock", { car: v?.name || "" }), ok: "lock", run: call("lock", "lock", { entity_id: id }) });
    if (act === "unlock") return this._open({ text: t("ask_unlock", { car: v?.name || "" }), ok: "unlock", danger: true, run: call("lock", "unlock", { entity_id: id }) });
    if (act === "done") return this._open({ text: t("ask_done", { name: label }), ok: "done", run: call("maintenance", "done", { item: id }) });
    if (act === "toggle") return this._open({ text: t("ask_toggle", { name: label }), run: call("switch", "toggle", { entity_id: id }) });
    if (act === "select") return this._open({text:vpName(this._hass,id)+" → "+o+" ?",run:call("select","select_option",{entity_id:id,option:o})});
    if (act === "number") {
      const s = this._hass.states[id];
      if (vpNum(s) == null) return;
      const step = Number(s?.attributes?.step) || 1;
      const next = Math.min(Number(s?.attributes?.max ?? Infinity), Math.max(Number(s?.attributes?.min ?? -Infinity), vpNum(s) + Number(o) * step));
      return this._open({text:vpName(this._hass,id)+" → "+next+" ?",run:call("number","set_value",{entity_id:id,value:next})});
    }
    if (["charge","refuel"].includes(act) && v) {
      const card = vpCard(this._hass, v);
      const charge = act === "charge";
      const mileage = vpKm(this._hass.states[v.ent.mileage]);
      return this._open({
        title: t(charge ? "log_charge" : "log_refuel"),
        text: v.name,
        ok: "save",
        fields: [
          { name: "amount", label: charge ? "f_energy" : "f_liters" },
          { name: "cost", label: "f_cost" },
          { name: "price", label: "f_price", value: charge ? card?.electricity_price : card?.fuel_price },
          { name: "odometer", label: "f_odometer", value: mileage != null ? Math.round(mileage) : "" },
        ],
        run: (f) => {
          if (!(f.amount > 0)) throw new Error("need_amount");
          const data = { config_entry_id: card.entry_id, [charge ? "energy" : "liters"]: f.amount };
          for (const k of ["cost", "price", "odometer"]) if (f[k] != null) data[k] = f[k];
          return this._hass.callService("vehicle_consumption", charge ? "add_charge" : "add_refuel", data);
        },
      });
    }
    if (act === "log" && v) {
      const card = vpCard(this._hass, v);
      const service = vpService(this._hass, v);
      const mileage = vpKm(this._hass.states[v.ent.mileage]);
      return this._open({
        title: t("log_service"),
        text: v.name,
        ok: "save",
        fields: [
          { name: "odometer", label: "f_odometer", value: mileage != null ? Math.round(mileage) : "" },
          { name: "interval", label: "f_interval", value: service?.interval ?? "" },
        ],
        run: (f) => {
          if (!card?.entry_id) throw new Error("save_failed");
          const data = { config_entry_id: card.entry_id };
          if (f.odometer != null) data.odometer = f.odometer;
          if (f.interval != null) data.interval = f.interval;
          return this._hass.callService("vehicle_consumption", "log_service", data);
        },
      });
    }
  }

  _open(dialog) {
    this._dialog = dialog;
    this._sig = null;
    this._render();
  }

  _close() {
    this._dialog = null;
    this._sig = null;
    this._render();
  }

  /** The dialog's fields as numbers (empty ones left out), then its action; an error keeps it open. */
  async _confirm() {
    const d = this._dialog;
    if (!d || d.busy) return;
    const values = {};
    for (const f of d.fields || []) {
      const input = this.shadowRoot.querySelector?.(`.dialog input[name="${f.name}"]`);
      const raw = input ? input.value : f.value;
      f.value = raw;
      const n = raw === "" || raw == null ? null : Number(String(raw).replace(",", "."));
      if (n != null && Number.isFinite(n)) values[f.name] = n;
    }
    d.busy = true;
    try {
      await d.run(values);
      this._dialog = null;
    } catch (err) {
      d.error = err?.message === "need_amount" ? "need_amount" : "action_failed";
      d.busy = false;
    }
    this._sig = null;
    this._render();
  }

  _go(tab) {
    const base = this._panel?.url_path || "vehicles";
    const path = `/${base}${tab === "overview" ? "" : `/${tab}`}`;
    history.pushState(null, "", path);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    this._route = { path: tab === "overview" ? "" : `/${tab}` };
    this._settingsDirty = true;
    this._render();
  }

  /** The chargers edited in the Settings tab, kept with the rest of the draft until it is saved. */
  _editChargers(list, draw = true) {
    this._draft ||= { vehicles: {} };
    this._draft.chargers = list;
    this._saveState = null;
    if (!draw) return;
    this._settingsDirty = true;
    this._set("_sig", null);
  }

  /** A charger's name, kept in the list; one only chosen for a car joins the list with its name. */
  _nameCharger(id, name, draw) {
    const list = this._chargerList();
    const next = list.some((c) => c.device_id === id) ? list.map((c) => (c.device_id === id ? { ...c, name } : c)) : [...list, { device_id: id, name }];
    this._editChargers(next, draw);
  }

  /** The slider of a charge limit: its value follows the finger, and is asked once let go. */
  _onLimit(el, done) {
    const id = el.dataset.limit;
    const value = Number(el.value);
    clearTimeout(this._limitTimer);
    if (done) return this._set("_limit", value === vpNum(this._hass.states[id]) ? null : { id, value, stage: "ask" });
    this._limit = { id, value, stage: "drag" };
    const text = `${value.toLocaleString(this._lang(), { maximumFractionDigits: 1 })} %`;
    el.setAttribute("aria-valuetext", text);
    const shown = el.closest(".limit")?.querySelector("[data-limit-value]");
    if (shown) shown.textContent = text;
  }

  /** The limit confirmed is sent; the slider keeps it until the car tells it, a minute at most. */
  async _setLimit() {
    const { id, value, stage } = this._limit || {};
    if (stage !== "ask") return;
    this._set("_limit", { id, value, stage: "busy" });
    let next = { id, value, stage: "sent" };
    try {
      await this._hass.callService("number", "set_value", { entity_id: id, value });
    } catch {
      next = { id, value, stage: "ask", error: true };
    }
    // Left the page, or another choice made meanwhile
    if (this._limit?.stage !== "busy" || this._limit.id !== id) return;
    this._set("_limit", next);
    if (next.stage === "sent") this._limitTimer = setTimeout(() => this._set("_limit", null), 60000);
  }

  async _press(id) {
    await this._hass.callService("button", "press", { entity_id: id });
    this._pressed = id;
    clearTimeout(this._pressTimer);
    this._pressTimer = setTimeout(() => {
      this._pressed = null;
      this._sig = null;
      this._render();
    }, 2500);
  }

  _onInput(ev) {
    const el = ev.composedPath()[0];
    if (!el?.dataset || el.closest?.(".dialog")) return;
    if (el.dataset.limit) return this._onLimit(el, ev.type === "change");
    if (el.dataset.fbase !== undefined) {
      if (ev.type === "change") this._set("_fuelBase", el.value);
      return;
    }
    if (el.dataset.chargerAdd !== undefined) {
      if (ev.type === "change" && el.value) this._editChargers([...this._chargerList(), { device_id: el.value }]);
      return;
    }
    if (el.dataset.chargerName) return this._nameCharger(el.dataset.chargerName, el.value, ev.type === "change");
    this._draft ||= { vehicles: {} };
    if (el.dataset.g === "low_range") this._draft.low_range = el.value === "" ? null : Number(el.value);
    else if (el.dataset.g === "location_admins_only") this._draft.location_admins_only = el.checked === true;
    else if (el.dataset.g === "trips_admins_only") this._draft.trips_admins_only = el.checked === true;
    else if (el.dataset.g === "phone_header") this._draft.phone_header = el.value;
    else if (el.dataset.v && el.dataset.k) {
      const v = (this._draft.vehicles[el.dataset.v] ||= {});
      v[el.dataset.k] = el.type === "checkbox" ? (el.checked ? "1" : "") : el.value;
    }
    this._saveState = null;
    // The name and the figures beside the groups follow, once the field is left
    if (ev.type === "change" && el.dataset.k) {
      this._settingsDirty = true;
      this._sig = null;
      this._render();
    }
  }

  /** The draft merged into the settings and sent; the panel follows the saved settings. */
  async _save() {
    const vehicles = (this._settings.vehicles || []).map((cfg) => {
      const merged = { ...cfg, ...(this._draft?.vehicles?.[cfg.device_id] || {}) };
      for (const k of Object.keys(merged)) if (merged[k] === "") delete merged[k];
      return merged;
    });
    const msg = { type: "vehicle_panel/update_settings", vehicles };
    if (this._draft?.low_range != null && Number.isFinite(this._draft.low_range)) msg.low_range = Math.round(this._draft.low_range);
    if (typeof this._draft?.location_admins_only === "boolean") msg.location_admins_only = this._draft.location_admins_only;
    if (typeof this._draft?.trips_admins_only === "boolean") msg.trips_admins_only = this._draft.trips_admins_only;
    if (this._draft?.chargers) msg.chargers = this._draft.chargers;
    if (this._draft?.phone_header) msg.phone_header = this._draft.phone_header;
    try {
      const res = await this._hass.callWS(msg);
      if (!res?.ok) throw new Error(res?.error || "failed");
      this._settings = res.settings;
      this._kept = new Map();
      this._draft = null;
      this._saveState = "saved";
    } catch {
      this._saveState = "save_failed";
    }
    this._settingsDirty = true;
    // Drawn afresh, so that the fields show what was saved rather than what was typed
    this._lastTab = this._sig = null;
    this._historyAt = 0;
    this._fetchHistory();
    this._render();
  }
}

export const VEHICLE_PANEL_LOADED = VEHICLE_PANEL_VERSION;
// Home Assistant paints the custom panel's wrapper (ha-panel-custom) with the page color, as an inline style: make it
// transparent, and drop the panel's own page tint while the theme paints a page background behind every page
// (ha-panel-background), so that background shows behind the panel.
{
  const followThemeBackground = (el) =>
    el.toggleAttribute("theme-background", getComputedStyle(el).getPropertyValue("--ha-panel-background").trim() !== "");
  const connected = VehiclePanel.prototype.connectedCallback;
  VehiclePanel.prototype.connectedCallback = function (...args) {
    const wrapper = this.parentElement;
    if (wrapper?.localName === "ha-panel-custom") wrapper.style.backgroundColor = "transparent";
    followThemeBackground(this);
    return connected?.apply(this, args);
  };
  const hass = Object.getOwnPropertyDescriptor(VehiclePanel.prototype, "hass");
  Object.defineProperty(VehiclePanel.prototype, "hass", {
    ...hass,
    set(value) {
      hass.set.call(this, value);
      if (value?.themes !== this._themesSeen) {
        this._themesSeen = value?.themes;
        followThemeBackground(this);
      }
    },
  });
}
vpPhoneWatch(VehiclePanel, (panel) => panel._settings?.phone_header);
if (!customElements.get("vehicle-panel")) customElements.define("vehicle-panel", VehiclePanel);
