// ── The chargers ──
// Several chargers in the Charging tab: a card each, with the car plugged into it. They are those of the settings
// (`chargers`), and those chosen for a car (`charger_device`), which is then the car that usually charges there.
import { vpEsc, vpNum, vpState } from "./core.js";
import { vpVehiclePicture } from "./catalogue.js";
import { vpDeviceEntities } from "./discovery.js";
import { evScene, evStateOf } from "./equipment.js";
import { vpAnimate, vpEVLabel, vpEVState, vpExtras, vpIsEV, vpChargerButtons } from "./features.js";
import { vpChargeTime, vpIsCharging, vpLevel, vpRanges, vpWhere } from "./model.js";
import { vpChargerParts, vpMini } from "./tabs.js";
import { vpLimitBar } from "./limit.js";

/** The chargers, in the order of the settings, then those only chosen for a car: { id, name, ents, listed, missing }. */
export const vpChargers = (hass, settings, vehicles) => {
  const listed = (settings?.chargers || []).filter((c) => c?.device_id);
  const ids = [...new Set([...listed.map((c) => c.device_id), ...vehicles.map((v) => v.cfg?.charger_device).filter((id) => id && hass.devices?.[id])])];
  return ids.map((id) => {
    const own = listed.find((c) => c.device_id === id);
    const device = hass.devices?.[id];
    return {
      id,
      name: own?.name || device?.name_by_user || device?.name || id,
      device: device?.name_by_user || device?.name || "",
      ents: device ? vpDeviceEntities(hass, id).map((e) => e.entity_id).filter((e) => hass.states?.[e]) : [],
      listed: Boolean(own),
      missing: !device,
    };
  });
};

/** The power sensor among a charger's entities (not its limits). */
export const vpChargerPower = (hass, ents) =>
  ents.find((id) => hass.states[id]?.attributes?.device_class === "power" && !/max|min|limit|avail|rated|nominal/.test(hass.entities[id]?.translation_key || id) && vpNum(hass.states[id]) != null);

/** What a charger says of itself: its status sensor, else the power it gives; null when it tells nothing. */
export const vpChargerState = (hass, c) => {
  const id = c.ents.find((e) => e.startsWith("sensor.") && /status|state|etat/.test(hass.entities[e]?.translation_key || e));
  const raw = String(hass.states[id]?.state || "").toLowerCase();
  if (/paused|suspended/.test(raw)) return "paused";
  const known = evStateOf(raw) || (raw === "charging" ? "charging" : /waiting|connected|preparing/.test(raw) ? "waiting" : null);
  if (known) return known;
  const power = hass.states[vpChargerPower(hass, c.ents)];
  const kw = power ? vpNum(power) / (String(power.attributes?.unit_of_measurement || "").toLowerCase() === "w" ? 1000 : 1) : 0;
  return kw > 0.1 ? "charging" : null;
};

/** Whether a car says it is plugged in; null when it does not tell. */
const vpPlugged = (hass, v) => {
  if (vpIsCharging(hass, v)) return true;
  return { on: true, off: false }[hass.states[v.ent.plugged_in]?.state] ?? null;
};

/**
 * Each charger with its state and its car: the one that usually charges there, unless it says it is unplugged; else the only
 * car plugged in, not away, that is on no other charger. `unknown` when a car is there and nothing tells which one.
 */
export const vpPlugs = (hass, chargers, vehicles) => {
  const cars = vehicles.filter((v) => !v.missing);
  const taken = new Set();
  const rows = chargers.map((c) => ({ c, state: vpChargerState(hass, c), car: null, unknown: false }));
  for (const row of rows) {
    if (row.state === "idle") continue;
    const usual = cars.filter((v) => v.cfg.charger_device === row.c.id && !taken.has(v) && vpPlugged(hass, v) !== false);
    let found = usual.filter((v) => vpPlugged(hass, v));
    if (found.length > 1 && row.state === "charging") found = found.filter((v) => vpIsCharging(hass, v));
    // A car that does not tell whether it is plugged in: the charger does
    if (!found.length && row.state && row.state !== "error") found = usual;
    if (found.length !== 1) continue;
    [row.car] = found;
    taken.add(row.car);
  }
  const alone = rows.filter((r) => !r.car && r.state && !["idle", "error"].includes(r.state));
  const free = cars.filter((v) => !taken.has(v) && vpPlugged(hass, v) && vpWhere(hass, v)?.home !== false);
  if (alone.length === 1 && free.length === 1) [alone[0].car] = free;
  for (const row of rows) {
    // A charger that tells nothing is as its car says
    if (!row.state) row.state = row.car ? vpEVState(hass, { ...row.car, charger: [] }) : "offline";
    row.unknown = !row.car && alone.includes(row);
  }
  return rows;
};

/** A card per charger, unless there is only one and it is a single car's: the tab is then by car, as without any. */
export const vpByCharger = (chargers, vehicles) => chargers.length > 1 || (chargers.length === 1 && vehicles.filter((v) => v.cfg?.charger_device === chargers[0].id).length !== 1);

/** A charger's state in words: free rather than disconnected. */
export const vpChargerLabel = (t, state) => t(state === "idle" ? "charger_free" : vpEVLabel(state));

const VP_CHARGER_TONES = { error: "err", charging: "ok", done: "ok", waiting: "warn", paused: "warn" };

/** A car's level and range, and how long its charge still takes. */
const vpCarCharge = (ctx, v) => {
  const { hass, lang } = ctx;
  const pct = vpNum(hass.states[v.ent.battery_level]) ?? (vpLevel(hass, v)?.kind === "battery" ? vpLevel(hass, v).pct : null);
  const range = vpRanges(hass, v).battery;
  const time = vpChargeTime(ctx, v);
  const n = (x) => Math.round(x).toLocaleString(lang);
  return { pct, figures: [pct != null ? `${n(pct)} %` : "", range != null ? `${n(range)} km` : ""].filter(Boolean).join(" · "), time: [time?.left, time?.end].filter(Boolean).join(" · ") };
};

const vpChargerCard = (ctx, row, i) => {
  const { hass, t, night } = ctx;
  const { c, car, state } = row;
  const label = vpChargerLabel(t, state);
  const scene = evScene({ state: state === "paused" ? "waiting" : state, dark: night, night, uid: `${ctx.uid}ch${i}`, label, animate: vpAnimate(), img: car && vpVehiclePicture(hass, car) });
  let who = "";
  if (car) {
    const { pct, figures, time } = vpCarCharge(ctx, car);
    who = `<div class="plugged"><div class="r"><span><b>${vpEsc(car.name)}</b>${time ? ` <span class="m">· ${vpEsc(time)}</span>` : ""}</span><b>${vpEsc(figures)}</b></div>${pct != null ? vpLimitBar(ctx, car, pct, "var(--vp-ok)") : ""}</div>`;
  } else who = `<div class="note">${vpEsc(t(c.missing ? "s_unknown" : row.unknown ? "charger_unknown_car" : state === "offline" ? "s_unknown" : "charger_no_car"))}</div>`;
  const power = vpChargerPower(hass, c.ents);
  const { minis, ctrls } = vpChargerParts(ctx, c.ents.filter((id) => id !== power), c.device, power ? [vpMini(t("power"), vpEsc(vpState(hass, power)))] : []);
  const acts = car?.cfg.style === "hide" ? [] : [...vpChargerButtons(ctx, c.ents, state, c.name, c.device), ...ctrls, ...(car ? vpExtras(ctx, car) : [])];
  return `<div class="c" data-charger="${vpEsc(c.id)}"><div class="illustration ${night ? "night" : ""}">${scene}</div><div class="h"><b>${vpEsc(c.name)}</b><span class="tag ${VP_CHARGER_TONES[state] || ""}">${vpEsc(label)}</span></div>${who}${minis.length ? `<div class="minis">${minis.join("")}</div>` : ""}${acts.length ? `<div class="acts">${acts.join("")}</div>` : ""}</div>`;
};

/** The Charging tab by charger, then the electric cars that are on none of them. */
export const vpChargersView = (ctx) => {
  const { hass, t } = ctx;
  const rows = vpPlugs(hass, ctx.chargers, ctx.vehicles);
  const others = ctx.vehicles.filter((v) => vpIsEV(v) && !rows.some((r) => r.car === v));
  const line = (v) => {
    const { figures, time } = vpCarCharge(ctx, v);
    const plugged = vpPlugged(hass, v);
    const text = vpIsCharging(hass, v) ? t("charging") : plugged == null ? "" : t(plugged ? "plugged" : "unplugged");
    return `<div class="item ${plugged ? "good" : ""}"><span class="dot"></span><span class="txt"><b>${vpEsc(v.name)}</b>${vpEsc([figures, text, time].filter(Boolean).map((x) => ` · ${x}`).join(""))}</span></div>`;
  };
  return `<div class="chargers">${rows.map((r, i) => vpChargerCard(ctx, r, i)).join("")}${others.length ? `<div class="c"><div class="h"><b>${vpEsc(t("other_cars"))}</b></div><div class="list">${others.map(line).join("")}</div></div>` : ""}</div>`;
};

/** The chargers in the general settings: their names, those to remove, and the devices that can be added. */
export const vpChargersForm = (ctx, devices) => {
  const { t, chargers, vehicles } = ctx;
  const cars = new Set(vehicles.map((v) => v.id));
  const known = new Set(chargers.map((c) => c.id));
  const free = devices.filter(([id]) => !known.has(id) && !cars.has(id));
  const rows = chargers.map((c) => {
    const usual = vehicles.filter((v) => v.cfg?.charger_device === c.id).map((v) => v.name || v.id);
    return `<div class="item charger"><label class="f"><span>${vpEsc(c.missing ? `${c.name} · ${t("s_unknown")}` : c.device)}</span><input type="text" maxlength="60" data-charger-name="${vpEsc(c.id)}" value="${vpEsc(ctx.chargerNames?.[c.id] ?? "")}" placeholder="${vpEsc(c.device || c.name)}"></label>${
      usual.length ? `<span class="s m">${vpEsc(t("s_charger_of", { car: usual.join(", ") }))}</span>` : `<button class="btn" data-act="charger-remove" data-id="${vpEsc(c.id)}">${vpEsc(t("s_charger_remove"))}</button>`
    }</div>`;
  });
  return `<div class="h"><b>${vpEsc(t("s_chargers"))}</b></div>${rows.length ? `<div class="list">${rows.join("")}</div>` : ""}${
    free.length ? `<div class="form"><label class="f">${vpEsc(t("s_charger_add"))}<select data-charger-add><option value=""></option>${free.map(([id, name]) => `<option value="${vpEsc(id)}">${vpEsc(name)}</option>`).join("")}</select></label></div>` : ""
  }`;
};
