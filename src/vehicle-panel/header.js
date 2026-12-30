// ── The top bar ──
// Each tab has its own: its name, a status pill, a line of figures and its scene (header-scenes.js), all from the same
// computations as the tab itself. A car left unlocked or low on range is told on every tab, beside the line.
import { vpEsc, vpFmt, vpKm, vpNum, vpPriceDigits, vpRelative, vpState } from "./core.js";
import { vpByCharger, vpChargerLabel, vpChargerPower, vpPlugs } from "./chargers.js";
import { gaDoor } from "./equipment.js";
import { vpAnimate, vpEVLabel, vpEVState, vpHasGarage, vpIsEV, vpPowerSensor } from "./features.js";
import { VP_HK_ICONS } from "./header-icons.js";
import { hkStart } from "./header-kit.js";
import { HK_PLACES, HK_SCENES } from "./header-scenes.js";
import { vpChargeTime, vpDaily, vpIsCharging, vpLevel, vpLocked, vpRange, vpRanges, vpStations, vpStatus, vpTyres, vpUrgency, vpWeekly, vpWhere } from "./model.js";
import { vpVehiclePicture } from "./catalogue.js";
import {
  vpAllTrips,
  vpBest,
  vpCard,
  vpDriving,
  vpFuelData,
  vpLeaseInfo,
  vpLeaseOver,
  vpLowTyre,
  vpMaintenanceItems,
  vpMonthly,
  vpShownCard,
  vpService,
  vpStationsFor,
  vpUsesEnergy,
} from "./rich.js";
import { VP_ICON_CAR, vpHeadStatus, vpUnitPrice } from "./views.js";

const vpKmText = (n, lang) => `${vpFmt(n, lang)} km`;
const vpHour = (date, lang) => new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(new Date(date));
const vpLow = (ctx, v) => {
  const range = vpRange(ctx.hass, v);
  return range != null && range < ctx.settings.low_range && !vpIsCharging(ctx.hass, v);
};
const vpJoin = (...parts) => parts.filter(Boolean).join(" · ");
const vpCars = (ctx) => ctx.vehicles.filter((v) => !v.missing);

/** A car as the scenes draw it: its picture, whether it is a MyRenault render, its colour when drawn. */
const vpSceneCar = (ctx, v) =>
  v && {
    img: vpVehiclePicture(ctx.hass, v),
    renault: !v.cfg?.image && !v.cfg?.car && ctx.hass.entities?.[v.picture]?.platform === "renault_picture",
    slot: Math.max(0, ctx.vehicles.indexOf(v)) % 3 + 1,
  };

// What each tab's bar says: { status: { tone, text }, sub, scene } (the scene's values, see header-scenes.js)
const VP_HEADS = {
  overview: (ctx) => {
    const { hass, t, lang } = ctx;
    const cars = vpCars(ctx);
    return {
      status: vpHeadStatus(ctx),
      sub: vpJoin(t("vehicles_count", { n: cars.length }), cars.map((v) => v.name).join(", ")),
      scene: {
        cars: cars.slice(0, 3).map((v) => {
          const range = vpRange(hass, v);
          const key = vpStatus(hass, v, ctx.settings.low_range).key;
          const electric = vpLevel(hass, v)?.kind === "battery";
          const icon = { unlocked: "unlock", low_range: electric ? "bolt" : "fuel", charging: "bolt", plugged: "bolt", locked: "lock" }[key] || (range != null ? "car" : null);
          return { ...vpSceneCar(ctx, v), driving: vpDriving(hass, v), icon, label: range != null ? vpKmText(range, lang) : "", tone: { unlocked: "warn", low_range: "warn", charging: "info", plugged: "info", locked: "ok" }[key] || "idle" };
        }),
      },
    };
  },

  map: (ctx) => {
    const { hass, t, lang } = ctx;
    const home = hass.states["zone.home"]?.attributes;
    const cars = vpCars(ctx)
      .map((v) => ({ v, where: vpWhere(hass, v), at: hass.states[v.ent.location]?.attributes }))
      .filter((x) => x.where);
    const away = cars.filter((x) => !x.where.home);
    return {
      status: away.length ? { tone: "info", text: t("away_count", { n: away.length }) } : cars.length ? { tone: "ok", text: t("at_home") } : null,
      sub: cars.map(({ v, where }) => `${v.name}: ${where.home ? t("at_home") : where.zone || t("away")}`).join(" · "),
      scene: {
        cars: cars.map(({ v, where, at }) => {
          const km = where.home ? null : vpCrow(home, at);
          return { ...vpSceneCar(ctx, v), home: where.home, distance: km != null ? `${vpFmt(km, lang, km < 10 ? 1 : 0)} km` : "" };
        }),
      },
    };
  },

  trips: (ctx) => {
    const { hass, t, lang } = ctx;
    const cars = vpCars(ctx);
    const trips = vpAllTrips(hass, cars);
    const live = trips[0]?.live ? trips[0] : null;
    const ended = trips.filter((tr) => !tr.live);
    const today = new Date(ctx.now).toDateString();
    const days = cars.map((v) => (v.ent.mileage ? vpDaily(ctx.history[v.ent.mileage], 7, ctx.now).at(-1)?.km : null)).filter((km) => km != null);
    const driven = days.length
      ? days.reduce((a, b) => a + b, 0)
      : trips.length
        ? trips.filter((tr) => new Date(tr.start).toDateString() === today).reduce((a, tr) => a + (Number(tr.distance) || 0), 0)
        : null;
    const day = new Intl.DateTimeFormat(lang, { month: "short", day: "numeric" });
    const signs = ended.slice(0, 2).map((tr) => [ctx.now - Date.parse(tr.start) < 2 * 86400000 ? vpHour(tr.start, lang) : day.format(new Date(tr.start)), vpKmText(tr.distance, lang)]);
    const minutes = live ? Math.max(0, Math.round((ctx.now - Date.parse(live.start)) / 60000)) : 0;
    const last = ended[0];
    return {
      status: live ? { tone: "ok", text: t("driving") } : driven != null ? { tone: "idle", text: `${t("today")} · ${vpKmText(driven, lang)}` } : null,
      sub: live
        ? vpJoin(live.vehicle.name, vpKmText(live.distance, lang), `${minutes} min`)
        : last
          ? vpJoin(last.vehicle.name, vpKmText(last.distance, lang), vpRelative(last.end || last.start, lang, ctx.now))
          : cars.map((v) => v.name).join(", "),
      scene: {
        driving: Boolean(live),
        car: vpSceneCar(ctx, live?.vehicle || last?.vehicle || cars[0]),
        signs,
        km: live ? vpFmt(live.distance, lang) : driven != null ? vpFmt(driven, lang) : "",
        when: t(live ? "driving" : "today"),
      },
    };
  },

  consumption: (ctx) => {
    const { hass, t, lang } = ctx;
    const cars = ctx.vehicles.filter((v) => v.consumption);
    const v = cars.find((x) => x.id === ctx.cveh) || cars[0];
    const card = vpShownCard(ctx, v);
    const month = card?.month || {};
    const energy = card ? vpUsesEnergy(card, month) : false;
    const of = (row) => (energy ? row?.energy_consumption : row?.fuel_consumption);
    const sensor = v?.consumption.average ? hass.states[v.consumption.average] : null;
    const average = card ? (of(card.total) ?? null) : null;
    const value = (card ? of(month) : null) ?? average ?? vpNum(sensor);
    const unit = card ? (energy ? "kWh/100 km" : "L/100 km") : sensor?.attributes?.unit_of_measurement || "L/100 km";
    const diff = card && of(month) != null && average ? of(month) - average : null;
    const high = diff != null && diff > average * 0.03;
    const weeks = v?.consumption.average ? vpWeekly(ctx.history[v.consumption.average], 8, ctx.now) : [];
    const weekly = weeks.filter((x) => x != null).length > 2;
    const bars = weekly ? weeks : card ? vpMonthly(card, "consumption").map((m) => m.value) : [];
    const range = v ? vpRange(hass, v) : null;
    const level = v ? vpLevel(hass, v) : null;
    return {
      status: diff == null ? null : high ? { tone: "warn", text: t("above_average") } : { tone: "ok", text: t(diff < 0 ? "below_average" : "average") },
      sub: v ? vpJoin(v.name, value != null ? `${vpFmt(value, lang, 1)} ${unit}` : "") : "",
      scene: {
        car: vpSceneCar(ctx, v),
        high,
        value: vpFmt(value, lang, 1),
        unit,
        // Half the dial for the average, or for 7 L (18 kWh) without one
        level: value == null ? 0 : value / (2 * (average || (energy ? 18 : 7))),
        diff: diff == null ? "" : `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${vpFmt(Math.abs(diff), lang, 1)} ${energy ? "kWh" : "L"}`,
        range: vpFmt(range, lang),
        rangeUnit: t("range"),
        rangeLevel: level ? level.pct / 100 : 0,
        bars,
        line: average,
        period: bars.length ? t(weekly ? "weeks_8" : "months_12") : "",
      },
    };
  },

  fuel: (ctx) => {
    const { hass, t, lang } = ctx;
    const cars = vpCars(ctx);
    const data = vpFuelData(hass);
    const fuel = data.fuels.find((f) => f.key === ctx.fuel) || data.fuels[0];
    const cheapest = (f) => vpStationsFor(data, f.key, ctx.now).find((s) => s.available && s.price != null);
    const station = fuel ? cheapest(fuel) : null;
    const price = station?.price ?? vpStations(hass, ctx.settings.fuel_entities)[0]?.price ?? null;
    const best = fuel ? vpBest(hass, fuel) : null;
    const under = best?.low === true;
    const burns = cars.filter((v) => vpLevel(hass, v)?.kind !== "battery");
    const low = burns.find((v) => vpLow(ctx, v));
    const euros = (n) => vpFmt(n, lang, vpPriceDigits(n));
    // The fuel shown on the tab always has its row
    const rows = data.fuels.length > 4 && data.fuels.indexOf(fuel) > 3 ? [...data.fuels.slice(0, 3), fuel] : data.fuels.slice(0, 4);
    const target = best?.target != null ? t("below", { v: `${euros(best.target)} €` }) : "";
    const pct = low ? vpLevel(hass, low)?.pct : null;
    return {
      status: low ? { tone: "warn", text: t("low_range") } : under && target ? { tone: "ok", text: target } : null,
      sub: vpJoin(fuel?.name, price != null ? vpUnitPrice({ ...station, price }, lang) : "", station?.distance != null ? `${vpFmt(station.distance, lang, 1)} km` : ""),
      scene: {
        good: under,
        head: t("totem_head"),
        rows: rows.map((f) => ({ key: f.key, name: f.name, short: f.short, color: f.color, price: cheapest(f) ? euros(cheapest(f).price) : "----", shown: f === fuel })),
        pump: price != null ? euros(price) : "----",
        car: vpSceneCar(ctx, low || burns[0]),
        tag: low ? { icon: "fuel", tone: "warn", text: vpJoin(pct != null ? `${vpFmt(pct, lang)} %` : "", vpKmText(vpRange(hass, low), lang)) } : under && target ? { icon: "down", tone: "ok", text: target } : null,
      },
    };
  },

  charging: (ctx) => {
    const { hass, t, lang } = ctx;
    const rank = ["error", "charging", "paused", "waiting", "done", "idle", "offline"];
    const plugs = vpByCharger(ctx.chargers, ctx.vehicles) ? vpPlugs(hass, ctx.chargers, ctx.vehicles) : null;
    const all = plugs ? plugs.map((r) => ({ v: r.car, state: r.state, c: r.c })) : ctx.vehicles.filter(vpIsEV).map((v) => ({ v, state: vpEVState(hass, v) }));
    const [first] = all.sort((a, b) => rank.indexOf(a.state) - rank.indexOf(b.state));
    if (!first) return { status: null, sub: "", scene: { state: "offline", animate: false } };
    const { v, state, c } = first;
    const pct = v ? vpNum(hass.states[v.ent.battery_level]) : null;
    const sensor = c ? vpChargerPower(hass, c.ents) : vpPowerSensor(hass, v);
    const power = sensor ? vpState(hass, sensor) : "";
    const time = v && state === "charging" ? vpChargeTime(ctx, v) : null;
    const range = v ? vpRanges(hass, v).battery : null;
    const text = c ? vpChargerLabel(t, state) : t(vpEVLabel(state));
    // Several chargers: how many are charging
    const busy = plugs?.length > 1 && state === "charging" ? ` · ${plugs.filter((r) => r.state === "charging").length}/${plugs.length}` : "";
    return {
      status: { tone: { error: "err", charging: "info", done: "ok", waiting: "warn", paused: "warn" }[state] || "idle", text: text + busy },
      sub: vpJoin(c?.name, v?.name, pct != null ? `${vpFmt(pct, lang)} %` : "", state === "charging" ? power : range != null ? vpKmText(range, lang) : "", time?.left, time?.end),
      scene: { state: state === "paused" ? "waiting" : state, pct, img: v && vpVehiclePicture(hass, v), note: state === "charging" && power ? power : text, animate: vpAnimate() },
    };
  },

  garage: (ctx) => {
    const { hass, t } = ctx;
    const known = (id) => id && hass.states[id] && !["unknown", "unavailable"].includes(hass.states[id].state);
    const bays = [];
    for (const v of ctx.vehicles.filter(vpHasGarage)) {
      const door = gaDoor(hass.states[v.cfg.door]);
      const parked = hass.states[v.cfg.bay]?.state === "on";
      // Two cars behind the same door: one door, with the car that is there
      const same = v.cfg.door ? bays.find((b) => b.door === v.cfg.door) : null;
      if (same) {
        if (parked && !same.parked) Object.assign(same, { v, parked });
        continue;
      }
      // Without a door sensor, the bay is open to see whether the car is there
      const open = door ? door.open : v.cfg.bay ? 1 : 0;
      bays.push({ v, door: v.cfg.door, known: Boolean(door), open, parked, light: hass.states[v.cfg.light]?.state === "on" });
    }
    const cars = ctx.vehicles.filter(vpHasGarage);
    const temp = cars.map((v) => v.cfg.temp).find(known);
    const co = cars.find((v) => {
      const s = hass.states[v.cfg.co];
      return s?.attributes?.unit_of_measurement?.toLowerCase() === "ppm" && vpNum(s) != null && vpNum(s) >= (v.cfg.co_limit ?? 35);
    });
    const doors = bays.filter((b) => b.known);
    const opened = doors.filter((b) => b.open > 0);
    const parked = cars.filter((v) => hass.states[v.cfg.bay]?.state === "on");
    const name = (b) => (doors.length > 1 ? `${b.v.name} · ` : "");
    return {
      status: co
        ? { tone: "err", text: `CO · ${vpState(hass, co.cfg.co)}` }
        : opened.length
          ? { tone: "warn", text: opened.length === 1 ? `${name(opened[0])}${t("open")}` : t("open_count", { n: opened.length }) }
          : doors.length
            ? { tone: "ok", text: t("closed") }
            : null,
      sub: vpJoin(parked.length ? `${parked.map((v) => v.name).join(", ")}: ${t("s_park")}` : cars.some((v) => known(v.cfg.bay)) ? t("s_free") : "", temp ? vpState(hass, temp) : ""),
      scene: {
        // An open door first, so that it is always seen
        bays: [...bays].sort((a, b) => Number(b.known && b.open > 0) - Number(a.known && a.open > 0)).slice(0, 2).map((b) => ({ open: b.open, parked: b.parked, light: b.light, car: vpSceneCar(ctx, b.v), label: b.known ? t(b.open > 0 ? "open" : "closed") : "" })),
        light: cars.some((v) => hass.states[v.cfg.light]?.state === "on"),
        temp: temp ? `${vpFmt(vpNum(hass.states[temp]), ctx.lang)}°` : "",
      },
    };
  },

  maintenance: (ctx) => {
    const { hass, t, lang } = ctx;
    const cars = vpCars(ctx);
    const services = cars.map((v) => ({ v, s: vpService(hass, v) })).filter((x) => x.s?.left != null);
    const plain = (ctx.settings.maintenance_entities || []).filter((id) => hass.states[id]).map((id) => ({ name: hass.states[id].attributes?.friendly_name || id, status: vpUrgency(hass.states[id], ctx.now) }));
    const items = [...vpMaintenanceItems(hass), ...plain];
    const late = items.filter((i) => i.status === "overdue");
    const soon = items.filter((i) => i.status === "soon");
    const lateService = services.find((x) => x.s.overdue);
    const count = late.length + services.filter((x) => x.s.overdue).length;
    const urgent = late[0] || (lateService ? null : soon[0]);
    const flat = cars.find((v) => vpLowTyre(hass, v));
    const mine = urgent?.device ? cars.find((v) => [v.name, hass.devices?.[v.id]?.name].includes(urgent.device)) : null;
    const v = mine || (urgent ? null : lateService?.v) || flat || cars[0];
    const tyres = v ? vpTyres(hass, v) : null;
    const low = v ? vpLowTyre(hass, v) : null;
    const lowText = flat ? vpLowTyre(hass, flat) : null;
    const next = [...services].sort((a, b) => a.s.left - b.s.left)[0];
    const bar = (n) => `${vpFmt(n, lang, 1)} bar`;
    const any = items.length || services.length || tyres;
    const tone = count ? "err" : soon.length || flat ? "warn" : any ? "ok" : null;
    const what = String(`${urgent?.id || ""} ${urgent?.name || ""}`).toLowerCase();
    const task = [["wiper", /wiper|essuie|wisch/], ["tyre", /tyre|tire|pneu|reifen/], ["oil", /\boil|huile|vidange|öl/], ["check", /inspect|contr[oô]l|\bct\b|t[uü]v/]].find(([, re]) => re.test(what))?.[0] || "task";
    return {
      status: count ? { tone: "err", text: t("overdue_count", { n: count }) } : soon.length ? { tone: "warn", text: t("soon_count", { n: soon.length }) } : flat ? { tone: "warn", text: t("tyres_check") } : any ? { tone: "ok", text: t("all_good") } : null,
      sub: vpJoin(
        urgent ? vpJoin(urgent.device && urgent.short ? urgent.short : urgent.name, urgent.device) : "",
        lateService && !urgent ? `${lateService.v.name}: ${t("service_overdue", { n: vpFmt(-lateService.s.left, lang) })}` : "",
        lowText ? (lowText.key ? t("tyre_low", { tyre: t(lowText.key), v: bar(lowText.bar) }) : `${flat.name}: ${bar(lowText.bar)}`) : "",
        !urgent && !lateService && !lowText && next ? `${next.v.name}: ${t("service_in", { n: vpFmt(next.s.left, lang) })}` : "",
      ),
      scene: {
        car: vpSceneCar(ctx, v),
        tyre: tyres ? { text: bar(low ? low.bar : Math.min(...tyres.list.map((x) => x.bar))), tone: low ? "warn" : "ok" } : null,
        task: items.length || services.length ? task : "task",
        tone,
      },
    };
  },

  lease: (ctx) => {
    const { hass, t, lang } = ctx;
    const [first] = ctx.vehicles
      .map((v) => ({ v, l: vpLeaseInfo(hass, v, ctx.now) }))
      .filter((x) => x.l)
      .sort((a, b) => Number(vpLeaseOver(b.l)) - Number(vpLeaseOver(a.l)));
    if (!first) return { status: null, sub: "", scene: { title: t("tab_lease"), time: ["", "", 0], distance: ["", "", 0], note: "" } };
    const { v, l } = first;
    const over = vpLeaseOver(l);
    const text = l.ended ? t("lease_ended") : Math.abs(l.balance) < 1 ? t("lease_on_track") : t(l.balance > 0 ? "lease_above" : "lease_below", { n: vpFmt(Math.abs(l.balance), lang) });
    const ends = new Intl.DateTimeFormat(lang, { month: "short", year: "numeric" }).format(l.end);
    return {
      status: { tone: l.ended ? "idle" : over ? "warn" : "ok", text },
      sub: vpJoin(v.name, `${vpFmt(l.driven, lang)} / ${vpKmText(l.km, lang)}`),
      scene: {
        car: vpSceneCar(ctx, v),
        over,
        title: t("tab_lease"),
        time: [ends, t("month_of", { m: l.month, t: l.months }), l.month / l.months],
        distance: [t("distance"), vpKmText(l.driven, lang), l.driven / l.km],
        note: text,
      },
    };
  },

  settings: (ctx) => {
    const cars = vpCars(ctx);
    const plate = cars.find((v) => v.plate);
    return {
      status: null,
      sub: vpJoin(ctx.t("vehicles_count", { n: cars.length }), cars.map((v) => v.name).join(", ")),
      scene: { name: (plate || cars[0])?.name || "", plate: plate?.plate, department: plate?.cfg.plate_department, country: plate?.cfg.plate_country, ev: plate?.cfg.plate_ev },
    };
  },
};

/** The distance as the crow flies between two points (their latitude and longitude attributes), in km. */
const vpCrow = (a, b) => {
  const [la, lo, lb, lp] = [a?.latitude, a?.longitude, b?.latitude, b?.longitude].map((x) => (x == null ? Number.NaN : (Number(x) * Math.PI) / 180));
  const h = Math.sin((lb - la) / 2) ** 2 + Math.cos(la) * Math.cos(lb) * Math.sin((lp - lo) / 2) ** 2;
  return Number.isFinite(h) ? 12742 * Math.asin(Math.min(1, Math.sqrt(h))) : null;
};

/** A car unlocked, else low on range: told on the tabs whose own status says something else. */
const vpHeadAlert = (ctx, tab) => {
  if (tab === "overview") return null;
  const { hass, t } = ctx;
  const cars = vpCars(ctx);
  const say = (list, icon, one, many) => ({ icon, text: list.length === 1 ? `${list[0].name} · ${t(one)}` : many });
  const unlocked = cars.filter((v) => vpLocked(hass, v) === false);
  if (unlocked.length) return say(unlocked, "unlock", "unlocked", t("unlocked_count", { n: unlocked.length }));
  const low = tab === "fuel" ? [] : cars.filter((v) => vpLow(ctx, v));
  return low.length ? say(low, vpLevel(hass, low[0])?.kind === "battery" ? "bolt" : "fuel", "low_range", t("low_range")) : null;
};

const vpPath = (name) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${VP_HK_ICONS[name]}"/></svg>`;

/** The top bar of a tab. */
export const vpHeader = (ctx, tab) => {
  const { t, night } = ctx;
  hkStart(`${ctx.uid}${tab}`);
  const { status, sub, scene } = VP_HEADS[tab](ctx);
  const alert = vpHeadAlert(ctx, tab);
  const [day, dark, ground] = HK_PLACES[tab];
  const place = HK_SCENES[tab](scene, night);
  return `<div class="banner at-${tab} ${night ? "night" : ""}" style="background:${night ? dark : day}"><svg class="vp-back" width="100%" height="80" aria-hidden="true">${place.back}</svg><div class="ground ${ground}"></div>
        <svg class="vp-bscene" viewBox="0 0 500 80" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${place.scene}</svg>
        <div class="htext"><ha-menu-button></ha-menu-button>
          <div class="hicon ${status?.tone || "idle"}">${tab === "overview" ? VP_ICON_CAR : vpPath(tab)}</div>
          <div class="tt"><div class="trow"><span class="htitle">${vpEsc(t(tab === "overview" ? "title" : `tab_${tab}`))}</span>${status ? `<span class="pill ${status.tone}"><span class="dot"></span>${vpEsc(status.text)}</span>` : ""}</div>
          <div class="hrow"><span class="hsub">${vpEsc(sub)}</span>${alert ? `<span class="halert ${sub.length + alert.text.length > 44 ? "short" : ""}" title="${vpEsc(alert.text)}" role="img" aria-label="${vpEsc(alert.text)}">${vpPath(alert.icon)}<span>${vpEsc(alert.text)}</span></span>` : ""}</div></div></div></div>`;
};
