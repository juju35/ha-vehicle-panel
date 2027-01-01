import { vpEsc, vpFmt, vpNum, vpName, vpState, vpRelative } from "./core.js";
import { vpIsCharging, vpLevel, vpRanges } from "./model.js";
import { vpBar, vpTripRow } from "./views.js";
import { vpMini, vpSeg, vpChargingCard } from "./tabs.js";
import { vpLimitBar } from "./limit.js";
import { vpByCharger, vpChargersView } from "./chargers.js";
import { vpVehiclePicture } from "./catalogue.js";
import { evScene, gaScene, gaDoor, evStateOf } from "./equipment.js";
// Presentation shared within this panel only.
export const vpLogo = (hass, v) => {
  const name = (hass.devices[v.id].manufacturer || "")
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  const key = { vw: "volkswagen", mercedesbenz: "mercedes", ds: "dsautomobiles" }[name] || name;
  return Object.hasOwn(VP_LOGOS, key) ? `<span class="make">${VP_LOGOS[key]}</span>` : "";
};
/**
 * What a vehicle showed since the panel was opened: a value away for a while keeps its place, with a dash, so that the
 * page gets no shorter and one scrolled to its end does not move up. Returns the last value known, null without any.
 */
export const vpKept = (ctx, v, key, value) => {
  const id = `${v.id} ${key}`;
  if (value != null) ctx.kept?.set(id, value);
  return value ?? ctx.kept?.get(id) ?? null;
};
export const vpGauges = (ctx, v) => {
  const { hass, t, lang } = ctx;
  const level = vpLevel(hass, v);
  const ranges = vpRanges(hass, v);
  return [
    ["fuel_level", ranges.fuel, level?.kind === "fuel" ? level.pct : null],
    ["battery", ranges.battery, vpNum(hass.states[v.ent.battery_level])],
  ]
    .map(([key, km, value]) => {
      const bar = vpKept(ctx, v, `${key} %`, value) != null;
      if (!bar && vpKept(ctx, v, `${key} km`, km) == null) return "";
      const label = [value == null ? "" : vpFmt(value, lang) + " %", km == null ? "" : vpFmt(km, lang) + " km"].filter(Boolean).join(" · ") || "—";
      const color = value < 20 ? "var(--vp-warn)" : key === "battery" ? "#23ab83" : "var(--vp-accent)";
      const draw = (x) => (key === "battery" ? vpLimitBar(ctx, v, x, color) : vpBar(x ?? 0, x == null ? "transparent" : color));
      return `<div class="meter"><div class="h"><span>${vpEsc(t(key))}</span><b>${vpEsc(label)}</b></div>${bar ? draw(value) : ""}</div>`;
    })
    .join("");
};
export const vpServices = ({ hass, now, t, lang }, v) => {
  const date = Date.parse(hass.states[v.ent.expiry]?.state);
  const state = hass.states[v.ent.active]?.state;
  if (!Number.isFinite(date) && !["on", "off"].includes(state)) return "";
  const days = Math.ceil((date - now) / 86400000);
  const info = Number.isFinite(days) ? new Date(date).toLocaleDateString(lang) + " · " + new Intl.RelativeTimeFormat(lang).format(days, "day") : "";
  return `<div class="s ${days <= 30 || state === "off" ? "warn" : ""}">${vpEsc([t("s_services"), ["on", "off"].includes(state) ? t(state) : "", info].filter(Boolean).join(" · "))}</div>`;
};
export const vpGesture = (v) =>
  v.cfg.style !== "hide" && (v.cfg.tap || v.cfg.hold) ? `role="button" tabindex="0" data-act="gesture" data-v="${vpEsc(v.id)}"` : "";
/** The sensor of the charging power: the car's, else the home charger's (not its limits). */
export const vpPowerSensor = (hass, v) =>
  [v.ent.charge_power, ...v.charger.filter((id) => hass.states[id]?.attributes?.device_class === "power" && !/max|min|limit|avail|rated|nominal/.test(hass.entities[id]?.translation_key || id))].find((id) => vpNum(hass.states[id]) != null);
const vpAction = (v, id, label, service = "") =>
  `<button class="btn" data-act="extra" data-id="${vpEsc(id)}" data-label="${vpEsc(label)}" data-v="${vpEsc(v.id)}" data-o="${service}">${vpEsc(label)}</button>`;
export const vpExtras = ({ hass, t }, v) => {
  const buttons = (v.cfg.actions || "")
    .split(",")
    .map((x) => x.trim())
    .filter((id) => hass.states[id])
    .map((id) => vpAction(v, id, vpName(hass, id)));
  const mode = hass.states[v.ent.mode];
  if (Array.isArray(mode?.attributes?.options))
    buttons.push(
      `<span class="opts">${vpEsc(t("s_mode"))} ${mode.attributes.options.map((o) => `<button class="${mode.state === o ? "on" : ""}" data-act="select" data-id="${vpEsc(v.ent.mode)}" data-o="${vpEsc(o)}">${vpEsc(o)}</button>`).join("")}</span>`,
    );
  return buttons;
};
export const vpRunExtra = (panel, v, id, service) => {
  const state = panel.hass.states[id];
  if (!state || !v) return;
  const domain = id.split(".")[0];
  // Only an explicit garage command may move a cover. A generic shortcut opens its details.
  if (domain === "cover" && !["open_cover","close_cover"].includes(service))
    return panel.dispatchEvent(new CustomEvent("hass-more-info", {detail:{entityId:id}, bubbles:true, composed:true}));
  if (["lock", "cover", "climate"].includes(domain) && ["unknown","unavailable"].includes(state.state)) return;
  const action = {
    light: "toggle",
    switch: "toggle",
    script: "turn_on",
    scene: "turn_on",
    button: "press",
    input_button: "press",
    climate: state.state === "off" ? "turn_on" : "turn_off",
    lock: state.state === "locked" ? "unlock" : "lock",
    cover: service,
  }[domain];
  if (!action) return panel.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true }));
  const label = panel.hass.localize?.("component." + domain + ".services." + action + ".name") || action;
  panel._open({
    text: panel._t("ask_press", { name: label + " · " + vpName(panel.hass, id), car: v.name }),
    run: () => panel.hass.callService(domain, action, { entity_id: id }),
  });
};
export const vpInPeriod = (ctx, tr) => !ctx.period || Date.parse(tr.start) >= ctx.now - ctx.period * 86400000;
export const vpHistoryTools = (ctx, v, card) => {
  if (!card) return "";
  const { t } = ctx;
  return `<div class="acts">${vpSeg(
    "period",
    [
      ["0", t("s_all")],
      ["7", t("last_7_days")],
      ["30", t("s_days")],
    ],
    String(ctx.period),
  )}
  <button class="btn" data-act="csv" data-v="${vpEsc(v.id)}">${vpEsc(t("s_csv"))}</button>
  ${card.entry_id && ctx.hass.user?.is_admin ? `<button class="btn" data-act="archive" data-v="${vpEsc(v.id)}">${vpEsc(t("s_archive"))}</button><button class="btn" data-act="rebuild" data-v="${vpEsc(v.id)}">${vpEsc(t("s_history"))}</button>` : ""}</div>`;
};
export const vpTripDetails = (ctx, tr) =>
  `<details data-trip="${vpEsc(tr.start)}"><summary>${vpTripRow(ctx, tr, false)}</summary><div class="s">${vpEsc([new Date(tr.start).toLocaleString(ctx.lang), tr.end ? new Date(tr.end).toLocaleString(ctx.lang) : "", ...["fuel", "energy", "co2", "odometer"].map((k, i) => (tr[k] != null ? tr[k] + [" L", " kWh", " kg CO₂", " km"][i] : ""))].filter(Boolean).join(" · "))}</div></details>`;
export const vpCSV = (ctx, card) => {
  const keys = [
    "start",
    "end",
    "time",
    "distance",
    "fuel",
    "liters",
    "energy",
    "cost",
    "price",
    "co2",
    "odometer",
    "fuel_consumption",
    "energy_consumption",
  ];
  const rows = [["type", ...keys]];
  for (const kind of ["trips", "refuels", "charges"])
    for (const row of card[kind] || []) {
      if (vpInPeriod(ctx, { start: row.start || row.time })) rows.push([kind, ...keys.map((k) => row[k] ?? "")]);
    }
  return rows
    .map((row) =>
      row
        .map(
          (x) =>
            '"' +
            String(x)
              .replace(/^[\s]*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
};
export const vpIsEV = (v) => !v.missing && !!(v.ent.charging || v.ent.charging_text || v.ent.plugged_in || v.ent.battery_range || v.ent.mode || v.ent.charge_power || v.charger.length);
export const vpHasGarage = (v) => !v.missing && ["door", "light", "temp", "motion", "co", "bay"].some((k) => v.cfg[k]);
export const vpEVState = (hass, v) => {
  const value = (id) => hass.states[id]?.state;
  const status = v.charger.find((id) => id.startsWith("sensor.") && /status|state|etat/.test(hass.entities[id]?.translation_key || id));
  const raw = String(value(status) || "").toLowerCase();
  if (/paused|suspended/.test(raw)) return "paused";
  const resolved = evStateOf(raw);
  if (resolved) return resolved;
  if (raw === "charging" || vpIsCharging(hass, v)) return "charging";
  if (/waiting|connected|preparing/.test(raw) || value(v.ent.plugged_in) === "on") return "waiting";
  return value(v.ent.plugged_in) === "off" ? "idle" : "offline";
};
/** The string of a charging state. */
export const vpEVLabel = (state) => ({ error: "s_fault", charging: "charging", waiting: "s_wait", paused: "s_pause", done: "s_done", idle: "s_off" })[state] || "s_unknown";
export const vpAnimate = () => !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
/** The buttons of a charger that make sense in its state: stop, start again, release the cable. */
export const vpChargerButtons = ({ hass }, ents, state, of, device) =>
  ents
    .filter((id) => id.startsWith("button.") && hass.states[id].state !== "unavailable")
    .filter((id) => {
      const key = hass.entities[id]?.translation_key || id;
      return state === "charging"
        ? /stop|pause/.test(key)
        : state === "done"
          ? /unlock|release/.test(key)
          : ["waiting", "paused"].includes(state) && /start|resume/.test(key);
    })
    .map((id) => `<button class="btn" data-act="press" data-id="${vpEsc(id)}" data-label="${vpEsc(vpName(hass, id, device))}" data-of="${vpEsc(of)}">${vpEsc(vpName(hass, id, device))}</button>`);
export const vpCharging = (ctx) => (vpByCharger(ctx.chargers, ctx.vehicles) ? vpChargersView(ctx) : vpChargingByCar(ctx));
const vpChargingByCar = (ctx) =>
  `<div class="col">${ctx.vehicles
    .filter(vpIsEV)
    .map((v, i) => {
      const { hass, t, night } = ctx;
      const state = vpEVState(hass, v);
      const label = t(vpEVLabel(state));
      const scene = evScene({ state: state === "paused" ? "waiting" : state, dark: night, night, uid: ctx.uid + "ev" + i, label, animate: vpAnimate(), img: vpVehiclePicture(hass, v) });
      const actions = vpChargerButtons(ctx, v.charger, state, v.name);
      return `<div class="equipment"><div class="c"><div class="illustration ${night ? "night" : ""}">${scene}</div><div class="h"><b>${vpEsc(v.name)}</b><span class="tag">${vpEsc(label)}</span></div>${vpGauges(ctx, v)}<div class="acts">${v.cfg.style === "hide" ? "" : actions.join("") + vpExtras(ctx, v).join("")}</div></div>${vpChargingCard(ctx, v)}</div>`;
    })
    .join("")}</div>`;
export const vpGarage = (ctx) =>
  `<div class="equipment">${ctx.vehicles
    .filter(vpHasGarage)
    .map((v, i) => {
      const { hass, t, night } = ctx;
      const read = (k) => hass.states[v.cfg[k]];
      const door = gaDoor(read("door"));
      const bay = read("bay"),
        parked = bay?.state === "on";
      const light = read("light")?.state === "on";
      const co = read("co");
      const ppm = co?.attributes?.unit_of_measurement?.toLowerCase() === "ppm" ? vpNum(co) : null;
      const high = ppm != null && ppm >= (v.cfg.co_limit ?? 35);
      const scene = gaScene({
        night,
        open: door?.open,
        moving: ["opening", "closing"].includes(door?.state) ? door.state : null,
        light,
        cars: parked ? 1 : 0,
        animate: vpAnimate(),
        uid: ctx.uid + "ga" + i,
      });
      const controls = [];
      if (v.cfg.door?.startsWith("cover.") && ["open", "closed"].includes(door?.state))
        controls.push(
          vpAction(
            v,
            v.cfg.door,
            t(door.state === "open" ? "s_close" : "s_open"),
            door.state === "open" ? "close_cover" : "open_cover",
          ),
        );
      if (read("light")) controls.push(vpAction(v, v.cfg.light, t("s_light")));
      const metrics = ["bay", "door", "light", "temp", "co", "motion"]
        .filter((k) => v.cfg[k])
        .map((k) => {
          const st = read(k);
          const value =
            !st || ["unknown", "unavailable"].includes(st.state)
              ? t("s_unknown")
              : k === "bay"
                ? t(parked ? "s_park" : "s_free")
                : hass.formatEntityState?.(st) || (["on", "off", "open", "closed"].includes(st.state) ? t(st.state) : vpState(hass, v.cfg[k]));
          return vpMini(
            t("s_" + k),
            vpEsc(value),
            st?.last_changed ? vpRelative(st.last_changed, ctx.lang, ctx.now) : "",
            k === "co" && high ? "err" : "",
          );
        });
      return `<div class="c ${high ? "co-alert" : ""}"><div class="illustration ${night ? "night" : ""}"><svg viewBox="0 0 230 80">${scene}</svg></div><div class="h"><b>${vpEsc(v.name)}</b>${high ? '<strong class="err">⚠ CO</strong>' : ""}</div><div class="minis two">${metrics.join("")}</div><div class="acts">${controls.join("")}</div></div>`;
    })
    .join("")}</div>`;
