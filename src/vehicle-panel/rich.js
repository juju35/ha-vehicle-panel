// ── What the richer tabs compute ──
// The figures of the integrations the panel builds on: Vehicle Consumption (months, trips, refuels, lease),
// Carburants France, Tankerkönig and Fuel Compare (stations, opening hours, shortages, best price) and Maintenance (its
// items), and the list of what to check on the overview.
import { vpKm, vpName, vpNum } from "./core.js";
import { vpAllOfDevice, vpFuelCompareSources, vpFuelEntities, vpMaintenanceSources, vpOfPlatform, vpStationSources, vpTankerkoenigSources } from "./discovery.js";
import { vpIsCharging, vpLease, vpLocked, vpRange, vpTyres } from "./model.js";

const VP_DAY_MS = 86400000;
// Labels of the tyre positions (index of VP_TYRES)
export const VP_TYRE_KEYS = ["tyre_fl", "tyre_fr", "tyre_rl", "tyre_rr"];

/** The attributes of a vehicle's Vehicle Consumption sensor (months, trips, refuels, lease…), null without one. */
export const vpCard = (hass, v) => (v?.consumption?.card ? hass.states?.[v.consumption.card]?.attributes || null : null);

/** Whether the car is driving now (Vehicle Consumption sees its odometer move). */
export const vpDriving = (hass, v) => vpCard(hass, v)?.driving === true;

const VP_WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// Overseas departments by postcode; the rest of France is on Paris time
const VP_STATION_ZONES = { 971: "America/Guadeloupe", 972: "America/Martinique", 973: "America/Cayenne", 974: "Indian/Reunion", 975: "America/Miquelon", 976: "Indian/Mayotte" };
// One clock per time zone: making one takes far longer than reading it
const vpClocks = new Map();
const vpClock = (timeZone, now) => {
  if (!vpClocks.has(timeZone)) vpClocks.set(timeZone, new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", weekday: "short", hour: "numeric", minute: "numeric" }));
  const at = Object.fromEntries(vpClocks.get(timeZone).formatToParts(now).map((p) => [p.type, p.value]));
  return { today: VP_WEEKDAYS.indexOf(at.weekday), min: Number(at.hour) * 60 + Number(at.minute) };
};
const vpHm = (s) => {
  const [h, m] = String(s || "").split(":").map(Number);
  return Number.isFinite(h) ? h * 60 + (Number.isFinite(m) ? m : 0) : null;
};

/**
 * Whether a station is open now, from its hours (day 1 = Monday) at its own local time, a range past midnight running
 * into the next day: when it closes, or when it opens next (`days` from today, `day` 0 = Monday). `pump`: cards are
 * taken at the pump at any time, `closes` then being the end of the staffed hours. Null when it gives no hours.
 */
export const vpOpen = (station, now = Date.now()) => {
  // Tankerkönig and Fuel Compare tell whether it is open, not its hours
  if (typeof station?.open_now === "boolean") return { open: station.open_now };
  const pump = Boolean(station?.automate_24_24);
  const hours = Array.isArray(station?.hours) ? station.hours : [];
  if (!hours.length) return pump ? { open: true, always: true, pump } : null;
  const { today, min } = vpClock(VP_STATION_ZONES[String(station.postcode || "").slice(0, 3)] || "Europe/Paris", now);
  // The ranges of the day `n` days from today, in minutes
  const day = (n) => {
    const d = hours.find((h) => h.day === ((today + n + 7) % 7) + 1);
    return (d && !d.closed ? d.ranges || [] : []).map(([from, to]) => ({ from, to, a: vpHm(from), b: vpHm(to) })).filter((r) => r.a != null && r.b != null);
  };
  if (VP_WEEKDAYS.every((_, n) => day(n).some((r) => r.a === 0 && r.b >= 1439))) return { open: true, always: true };
  const current = day(-1).find((r) => r.b <= r.a && min < r.b) || day(0).find((r) => min >= r.a && (r.b <= r.a || min < r.b));
  if (pump) return { open: true, always: true, pump, ...(current ? { closes: current.to } : {}) };
  if (current) return { open: true, closes: current.to };
  const later = day(0).find((r) => r.a > min);
  if (later) return { open: false, opens: later.from };
  const days = [1, 2, 3, 4, 5, 6, 7].find((n) => day(n).length);
  return days ? { open: false, opens: day(days)[0].from, days, day: (today + days) % 7 } : { open: false };
};

// The fuels of Tankerkönig (attribute fuel_type), as they are called in Germany. Keys of their own: a price in Germany is
// never set against one in France.
const VP_TANKERKOENIG_FUELS = { e10: { key: "super_e10", name: "Super E10" }, e5: { key: "super_e5", name: "Super E5" }, diesel: { key: "diesel", name: "Diesel" } };

/** The distance between two points, in km (haversine). */
const vpDistance = (a, b) => {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

/** The distance from home to a point, null when either is not known. */
const vpFromHome = (hass, at) => {
  const home = hass?.states?.["zone.home"]?.attributes;
  return at && Number.isFinite(home?.latitude) && Number.isFinite(home?.longitude) ? vpDistance(home, at) : null;
};

/** Whether the logos served by Carburants France can be used too (the panel has its own for the other countries). */
const vpFrenchLogos = (hass) => Boolean(hass.config?.components?.includes("carburants_france"));

/**
 * Adds the stations of Tankerkönig to those of Carburants France, in the same shape: a device by station, a sensor by
 * fuel, a binary sensor for open or closed. Their position is there only with its "show stations on map" option.
 */
const vpAddTankerkoenig = (hass, data) => {
  const stations = new Map();
  const sold = new Set();
  const open = {};
  for (const id of vpTankerkoenigSources(hass)) {
    const device = hass.entities[id].device_id;
    const st = hass.states[id];
    if (id.startsWith("binary_sensor.")) {
      if (["on", "off"].includes(st.state)) open[device] = st.state === "on";
      continue;
    }
    const a = st.attributes || {};
    const fuel = Object.hasOwn(VP_TANKERKOENIG_FUELS, a.fuel_type) ? VP_TANKERKOENIG_FUELS[a.fuel_type] : null;
    if (!fuel || !device) continue;
    sold.add(fuel);
    if (!stations.has(device)) {
      const at = Number.isFinite(a.latitude) && Number.isFinite(a.longitude) ? { latitude: a.latitude, longitude: a.longitude } : null;
      stations.set(device, {
        station_id: `tankerkoenig_${device}`,
        station_name: a.station_name || hass.devices?.[device]?.name || a.brand || "",
        brand: a.brand || "",
        address: [a.street, a.house_number].filter(Boolean).join(" "),
        postcode: a.postcode,
        city: a.city,
        ...at,
        distance: vpFromHome(hass, at),
        logos: vpFrenchLogos(hass),
        fuels: {},
      });
    }
    const price = vpNum(st);
    stations.get(device).fuels[fuel.key] = { price, available: price != null, unpriced: price == null, updated: st.last_changed, sensor: id };
  }
  for (const [device, s] of stations) s.open_now = open[device];
  return { fuels: [...data.fuels, ...Object.values(VP_TANKERKOENIG_FUELS).filter((f) => sold.has(f))], stations: [...data.stations, ...stations.values()] };
};

// The road fuels of Fuel Compare, by translation key: the name short enough for the totem, the pump colour and what it is
// sold by. The rest (heating oil, AdBlue, served prices, products by name) is left out.
const VP_FUEL_COMPARE = {
  e10: { short: "E10", color: "#009A3E" },
  unleaded: { short: "Unleaded", color: "#00A651" },
  petrol: { short: "Petrol", color: "#00A651" },
  premium_unleaded: { short: "Premium", color: "#00703C" },
  premium_unleaded_98: { short: "Prem. 98", color: "#00703C" },
  diesel: { short: "Diesel", color: "#E8A000" },
  premium_diesel: { short: "Diesel +", color: "#B97700" },
  lpg: { short: "LPG", color: "#C62828" },
  e85: { short: "E85", color: "#0057A8" },
  cng: { short: "CNG", color: "#6A1B9A", per: "kg" },
};

/**
 * Adds the stations of Fuel Compare, in the same shape: a device by station, a sensor by fuel. A fuel is set apart by its
 * currency too: a price in pounds is never set against one in euros. A national average has neither an address, a brand
 * nor a position: it is no station to drive to, and is left out.
 */
const vpAddFuelCompare = (hass, data) => {
  const devices = new Map();
  const fuels = new Map();
  for (const entity of vpFuelCompareSources(hass)) {
    const e = hass.entities[entity];
    if (!devices.has(e.device_id)) devices.set(e.device_id, { said: {}, fuels: {} });
    const d = devices.get(e.device_id);
    const st = hass.states[entity];
    const key = e.translation_key;
    if (key === "station_tracker") {
      // Without a position (unavailable), the one of its sensors stays
      if (Number.isFinite(st.attributes?.latitude) && Number.isFinite(st.attributes?.longitude)) Object.assign(d.said, { latitude: st.attributes.latitude, longitude: st.attributes.longitude });
    }
    else if (key === "is_open") d.open = { on: true, off: false }[st.state];
    else if (["brand", "address", "station_name"].includes(key)) d.said[key] = ["unknown", "unavailable"].includes(st.state) ? "" : st.state;
    else if (["latitude", "longitude"].includes(key)) d.said[key] ??= vpNum(st);
    else if (Object.hasOwn(VP_FUEL_COMPARE, key) && vpNum(st) != null) {
      // A fuel the station does not sell has a sensor too, unavailable
      const { short, color, per } = VP_FUEL_COMPARE[key];
      const currency = String(st.attributes?.unit_of_measurement || "€").split("/")[0];
      const id = `fc_${key}_${[...currency].map((c) => c.codePointAt(0).toString(36)).join("")}`;
      const device = hass.devices?.[e.device_id];
      if (!fuels.has(id)) fuels.set(id, { key: id, base: `fc_${key}`, name: vpName(hass, entity, device?.name_by_user || device?.name), short, color });
      d.fuels[id] = { price: vpNum(st), available: true, updated: st.last_changed, sensor: entity, currency, per };
    }
  }
  const stations = [];
  for (const [device, d] of devices) {
    const { latitude, longitude, brand, address, station_name } = d.said;
    const at = Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
    if (!Object.keys(d.fuels).length || !(at || brand || address)) continue;
    const known = hass.devices?.[device];
    stations.push({
      station_id: `fuelcompare_${device}`,
      station_name: known?.name_by_user || station_name || known?.name || brand || address,
      brand: brand || "",
      address: address || "",
      ...at,
      distance: vpFromHome(hass, at),
      logos: vpFrenchLogos(hass),
      fuels: d.fuels,
      open_now: d.open,
    });
  }
  const sold = Object.keys(VP_FUEL_COMPARE).flatMap((k) => [...fuels.values()].filter((f) => f.base === `fc_${k}` && stations.some((s) => s.fuels[f.key])));
  return { fuels: [...data.fuels, ...sold], stations: [...data.stations, ...stations] };
};

/** The fuels and stations of every Carburants France entry (a station followed twice counted once). */
export const vpFuelData = (hass) => {
  const fuels = [];
  const stations = new Map();
  for (const id of vpStationSources(hass)) {
    const a = hass.states[id].attributes;
    for (const f of a.fuels || []) if (f?.key && !fuels.some((x) => x.key === f.key)) fuels.push(f);
    for (const s of a.stations || []) if (s?.station_id != null && !stations.has(s.station_id)) stations.set(s.station_id, s);
  }
  return vpAddFuelCompare(hass, vpAddTankerkoenig(hass, { fuels, stations: [...stations.values()] }));
};

/** The stations selling a fuel: in stock by price (cheapest first), then those out of stock. */
export const vpStationsFor = (data, fuel, now = Date.now()) =>
  data.stations
    .filter((s) => s.fuels?.[fuel])
    .map((s) => {
      const f = s.fuels[fuel];
      const lat = Number(s.latitude);
      const lon = Number(s.longitude);
      return {
        id: s.station_id,
        name: s.station_name || s.brand || s.address || String(s.station_id),
        brand: s.brand || "",
        logo: /^https:\/\//.test(String(s.logo || "")) ? s.logo : null,
        distance: Number.isFinite(Number(s.distance)) && s.distance != null ? Number(s.distance) : null,
        lat: Number.isFinite(lat) ? lat : null,
        lon: Number.isFinite(lon) ? lon : null,
        price: Number.isFinite(Number(f.price)) && f.price != null ? Number(f.price) : null,
        currency: f.currency,
        per: f.per,
        // A closed station of Tankerkönig has no price: it is not a shortage
        available: f.unpriced || (f.available !== false && !f.rupture),
        rupture: !f.unpriced && (!!f.rupture || f.available === false),
        sensor: f.sensor || null,
        logos: s.logos,
        where: [s.address, s.city].filter(Boolean).join(", "),
        since: f.rupture_since || null,
        open: vpOpen(s, now),
      };
    })
    .sort((a, b) => (a.available !== b.available ? (a.available ? -1 : 1) : (a.price ?? 99) - (b.price ?? 99)));

// The fuels of Carburants France, then of Tankerkönig and Fuel Compare, each fuel type of Vehicle Consumption can take, the
// usual one first (in many countries the "unleaded" of the pumps is E10)
const VP_FUEL_KEYS = {
  petrol: ["e10", "sp95", "sp98", "super_e10", "super_e5", "fc_e10", "fc_unleaded", "fc_petrol", "fc_premium_unleaded"],
  e10: ["e10", "super_e10", "fc_e10", "fc_unleaded", "fc_petrol"],
  sp95: ["sp95", "super_e5", "fc_unleaded", "fc_petrol"],
  sp98: ["sp98", "fc_premium_unleaded_98", "fc_premium_unleaded"],
  diesel: ["gazole", "diesel", "fc_diesel"],
  lpg: ["gplc", "fc_lpg"],
  e85: ["e85", "e10", "fc_e85"],
};

/** The fuel a car takes among those followed: from its Vehicle Consumption fuel type (null when none is that fuel: the
 *  price of another one would be wrong), else the first followed. */
export const vpCarFuel = (hass, v, data) => {
  const keys = VP_FUEL_KEYS[vpCard(hass, v)?.fuel_type];
  if (!keys) return data.fuels[0] || null;
  return keys.map((k) => data.fuels.find((f) => (f.base || f.key) === k)).find(Boolean) || null;
};

/** The cheapest station selling a fuel, in stock and open now when its hours tell. */
export const vpCheapestFor = (data, fuel, now = Date.now()) =>
  fuel ? vpStationsFor(data, fuel.key, now).find((s) => s.available && s.price != null && s.open?.open !== false) || null : null;

/** The price sensor of a station and a fuel (for its 30-day line), from its station_id and fuel attributes. */
export const vpPriceSensor = (hass, stationId, fuelName) =>
  vpOfPlatform(hass, "carburants_france").find((e) => {
    if (e.translation_key !== "price") return false;
    const a = hass.states?.[e.entity_id]?.attributes;
    return a && String(a.station_id) === String(stationId) && a.fuel === fuelName;
  })?.entity_id;

/** The best price of a fuel ({key, name}) and its 30-day figures, the target price and whether the price is under it. */
export const vpBest = (hass, fuel) => {
  const ids = vpFuelEntities(hass, fuel);
  const best = hass.states?.[ids.best_price];
  const target = vpNum(hass.states?.[ids.target_price]);
  const a = best?.attributes || {};
  return {
    price: vpNum(best),
    average: a.average_30d ?? null,
    lowest: a.lowest_30d ?? null,
    change: a.change_30d ?? null,
    target,
    targetId: ids.target_price,
    low: ids.low_price ? hass.states?.[ids.low_price]?.state === "on" : target != null && vpNum(best) != null && vpNum(best) <= target,
    lowSince: ids.low_price ? hass.states?.[ids.low_price]?.last_changed : null,
  };
};

/** A link to the directions to a point in Google Maps (numbers only, so never anything else than an https URL). */
export const vpDirections = (lat, lon) =>
  Number.isFinite(lat) && Number.isFinite(lon) ? `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lon.toFixed(6)}` : null;

/** The Maintenance items of the vehicle category, the most urgent first, without duplicates across entries. */
export const vpMaintenanceItems = (hass) => {
  const out = [];
  for (const id of vpMaintenanceSources(hass))
    for (const item of hass.states[id].attributes.items || [])
      if (item?.category === "vehicle" && !item.ignored && !out.some((x) => x.id === item.id)) out.push(item);
  const rank = { overdue: 0, soon: 1, ok: 2, unavailable: 3 };
  return out.sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || (a.days_left ?? 1e6) - (b.days_left ?? 1e6));
};

/** Whether an item can be marked done from the panel (a task, or a consumable with a reset). */
export const vpCanDone = (item) => !!item && (String(item.id).startsWith("task:") || item.can_reset === true);

/** The next service of Vehicle Consumption: km left (negative once overdue), interval, last service. */
export const vpService = (hass, v) => {
  const s = hass.states?.[v?.consumption?.next_service];
  if (!s) return null;
  const a = s.attributes || {};
  return { left: vpNum(s), interval: a.interval ?? null, last: a.last_service ?? null, lastKm: a.last_service_odometer ?? null, overdue: a.overdue === true || (vpNum(s) ?? 1) < 0 };
};

const vpMonthsBetween = (from, to) => (to - from) / (VP_DAY_MS * 30.4375);

/** The lease Vehicle Consumption has for a vehicle, used instead of the panel's settings; null without one. */
export const vpFiledLease = (hass, v) => {
  const vc = vpCard(hass, v)?.lease;
  return vc && vc.allowance > 0 && vc.driven != null ? vc : null;
};

/**
 * The lease of a vehicle: the status of Vehicle Consumption when it has the lease, else computed from the panel's
 * settings. Null without a contract (such a car is not on the Lease tab).
 */
export const vpLeaseInfo = (hass, v, now = Date.now()) => {
  if (!v || v.missing) return null;
  const vc = vpFiledLease(hass, v);
  const price = Number(v.cfg?.extra_km_price);
  if (vc) {
    const start = Date.parse(`${vc.start}T00:00:00`);
    const end = Date.parse(`${vc.end}T00:00:00`);
    const overage = vc.overage ?? (vc.projected != null ? Math.max(0, vc.projected - vc.allowance) : null);
    return {
      km: vc.allowance,
      months: vc.months,
      month: vc.month,
      start,
      end,
      driven: vc.driven,
      expected: vc.prorata,
      balance: vc.balance ?? vc.driven - vc.prorata,
      projection: vc.projected,
      pace: vc.pace,
      perMonth: vc.per_month_left,
      overage,
      cost: vc.overage_cost ?? (price > 0 && overage != null ? overage * price : null),
      ended: vc.ended === true,
    };
  }
  const l = vpLease(hass, v, now);
  if (!l) return null;
  const start = Date.parse(`${v.cfg.lease_start}T00:00:00`);
  const endDate = new Date(start);
  endDate.setMonth(endDate.getMonth() + l.months);
  const overage = l.projection != null ? Math.max(0, l.projection - l.km) : null;
  return {
    km: l.km,
    months: l.months,
    month: Math.min(l.months, Math.floor(l.elapsed) + 1),
    start,
    end: endDate.getTime(),
    driven: l.driven,
    expected: l.expected,
    balance: l.driven - l.expected,
    projection: l.projection,
    pace: l.elapsed > 0.5 ? l.driven / l.elapsed : null,
    perMonth: l.ended ? null : l.allowance,
    overage,
    cost: price > 0 && overage != null ? overage * price : null,
    ended: l.ended,
  };
};

/** Whether a lease is above its pace and heads over its allowance. */
export const vpLeaseOver = (l) => !l.ended && l.balance > 0 && l.projection > l.km;

/** The month key YYYY-MM of a date (local time). */
export const vpMonthKey = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

/**
 * Kilometres driven this month: Vehicle Consumption's month, else the mileage statistics (the month's first
 * reading). Null when neither tells.
 */
export const vpMonthDriven = (hass, v, stats, now = Date.now()) => {
  const card = vpCard(hass, v);
  if (card?.month && card.month.month === vpMonthKey(now) && card.month.distance != null) return card.month.distance;
  const rows = stats?.[v.ent?.mileage];
  const mileage = vpKm(hass.states?.[v.ent?.mileage]);
  if (!rows?.length || mileage == null) return null;
  const startOfMonth = new Date(now);
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const before = rows.filter((r) => Number(r.start) < startOfMonth.getTime()).at(-1);
  return before?.state != null ? Math.max(0, mileage - Number(before.state)) : null;
};

/**
 * The mileage against the contract, for the chart: the driven km at each month end (from the monthly statistics of
 * the mileage sensor), the allowance line and the projection to the end. Points as [time, km driven].
 */
export const vpLeaseCurve = (hass, v, lease, stats, now = Date.now()) => {
  const rows = (stats?.[v.ent?.mileage] || []).filter((r) => r.state != null && Number(r.start) >= lease.start - 31 * VP_DAY_MS);
  const startKm = Number(v.cfg?.lease_start_km);
  const mileage = vpKm(hass.states?.[v.ent?.mileage]);
  const origin = Number.isFinite(startKm) && startKm > 0 ? startKm : mileage != null ? mileage - lease.driven : null;
  const driven = [[lease.start, 0]];
  if (origin != null)
    for (const r of rows) {
      const t = Number(r.end ?? Number(r.start) + 30 * VP_DAY_MS);
      if (t > lease.start && t < now) driven.push([t, Math.max(0, Number(r.state) - origin)]);
    }
  driven.push([Math.min(now, lease.end), lease.driven]);
  const projection = lease.projection != null && now < lease.end ? [[now, lease.driven], [lease.end, lease.projection]] : null;
  return { driven, projection, allowance: [[lease.start, 0], [lease.end, lease.km]] };
};

/** Months elapsed between two times (for the axis of the lease chart). */
export const vpSpanMonths = (from, to) => Math.max(1, Math.round(vpMonthsBetween(from, to)));

/** The trips of every vehicle with Vehicle Consumption, newest first, the one being driven marked live. */
export const vpAllTrips = (hass, vehicles) => {
  const out = [];
  for (const v of vehicles) {
    const card = vpCard(hass, v);
    if (!card) continue;
    const live = card.driving && card.trip && !card.trip.end ? card.trip : null;
    if (live) out.push({ ...live, vehicle: v, live: true });
    for (const t of card.trips || []) if (!live || t.start !== live.start) out.push({ ...t, vehicle: v });
  }
  return out.sort((a, b) => (b.live ? 1 : 0) - (a.live ? 1 : 0) || String(b.start).localeCompare(String(a.start)));
};

/** Whether a vehicle comes from BavarianData, which files the places of its trips. */
export const vpFilesTrips = (hass, v) =>
  Boolean(hass.services?.bavariandata?.get_trips) && vpAllOfDevice(hass, v.id).some((e) => e.platform === "bavariandata");

const VP_MIN = 60000;
const vpPlaceLabel = (p) => (p?.label && p.label !== "Unknown" ? p.label : null);

const vpZone = (r) => (r && r.s !== "not_home" ? r.s : null);

/** The start and end of the trips around one, so that its places are not theirs. */
const vpAround = (hass, trip, start, end) => {
  const card = vpCard(hass, trip.vehicle);
  const others = [...(card?.trips || []), ...(card?.trip ? [card.trip] : [])].filter((o) => o.start !== trip.start);
  const before = others.map((o) => Date.parse(o.end)).filter((x) => x <= start);
  const after = others.map((o) => Date.parse(o.start)).filter((x) => x >= end);
  return { before: Math.max(start - 10 * VP_MIN, ...before), after: Math.min(end + 15 * VP_MIN, ...after) };
};

/**
 * The zones a trip started and ended in, from its tracker's history ([{s, lu}], read at `readAt`): `from` and `to` are null
 * away from any zone, `to` undefined while it is not known. Many trackers tell a move late, some only once parked: a zone left
 * a few minutes before the start, or reached a few minutes after the end, is the trip's, but not beyond the trips around it.
 */
const vpZones = (hass, history, trip, start, end, readAt) => {
  const rows = history.filter((r) => !["unavailable", "unknown"].includes(r.s));
  const { before, after } = vpAround(hass, trip, start, end ?? start);
  const i = rows.findLastIndex((r) => r.lu * 1000 <= start);
  const from = vpZone(rows[i]) || (i > 0 && rows[i].lu * 1000 >= before ? vpZone(rows[i - 1]) : null);
  if (end == null || readAt < end) return { from };
  const last = rows.findLast((r) => r.lu * 1000 <= after);
  // Not moved since the start: back in the same zone, or a position still to come
  if (!last || last.lu * 1000 <= start) return { from, to: readAt < after ? undefined : vpZone(last) };
  return { from, to: vpZone(last) };
};

/**
 * Where a trip started and ended, null when neither is known: the places filed by the car's integration (streets, zones), else
 * the Home Assistant zones its tracker was in. Nothing is asked to an address service. Its consumption too, when filed.
 */
export const vpTripPlaces = (ctx, trip) => {
  const v = trip.vehicle;
  if (!v?.ent?.location || ctx.hideTrips) return null;
  const { hass, t } = ctx;
  const start = Date.parse(trip.start);
  const end = trip.end ? Date.parse(trip.end) : null;
  const until = end ?? ctx.now;
  // The filed trips that make this one: mostly within it, or most of it, not one that only touches it
  const filed = (ctx.places?.[v.id] || []).filter((f) => {
    const common = Math.min(f.end, until) - Math.max(f.start, start);
    return common > 0 && 2 * common >= Math.min(f.end - f.start, until - start);
  });
  const zones = vpZones(hass, ctx.tracks?.[v.ent.location] || [], trip, start, end, ctx.placesAt ?? ctx.now);
  const named = (zone) => (zone === "home" ? hass.states["zone.home"]?.attributes?.friendly_name || t("at_home") : zone);
  const from = filed[0]?.from || named(zones.from);
  const filedTo = end == null ? undefined : filed.at(-1)?.to;
  const to = filedTo || named(zones.to);
  const arrival = to || (to === undefined && !filed.length ? "…" : t("away"));
  return { route: from || to ? [from || t("away"), end == null ? "…" : arrival] : null, energy: filed.length === 1 ? filed[0].energy : null };
};

/** The trips filed by BavarianData (its get_trips action), oldest first, in the panel's own shape. */
export const vpFiledTrips = (trips) =>
  (Array.isArray(trips) ? trips : [])
    .map((f) => ({ start: Date.parse(f.start), end: Date.parse(f.end), from: vpPlaceLabel(f.start_place), to: vpPlaceLabel(f.end_place), energy: f.consumption_kwh_per_100km ?? null }))
    .filter((f) => Number.isFinite(f.start) && Number.isFinite(f.end))
    // One filed at its arrival, its start unknown, has no length
    .map((f) => (f.end > f.start ? f : { ...f, start: f.end - VP_MIN }))
    .sort((a, b) => a.start - b.start);

/** The last 7 days of the trips of every vehicle: distance, cost and average consumption. */
export const vpWeek = (hass, vehicles, now = Date.now()) => {
  const from = now - 7 * VP_DAY_MS;
  let distance = 0;
  let fuel = 0;
  let energy = 0;
  let cost = null;
  let n = 0;
  for (const t of vpAllTrips(hass, vehicles)) {
    if (Date.parse(t.start) < from) continue;
    n++;
    distance += Number(t.distance) || 0;
    fuel += Number(t.fuel) || 0;
    energy += Number(t.energy) || 0;
    if (t.cost != null) cost = (cost || 0) + Number(t.cost);
  }
  // The average of the main energy: fuel when any was used, else electricity
  const used = fuel > 0 ? fuel : energy;
  return n ? { distance, cost, average: distance >= 5 && used > 0 ? (used / distance) * 100 : null, unit: fuel > 0 ? "L/100" : "kWh/100", trips: n } : null;
};

/** Electric vehicles may report zero fuel alongside their actual energy consumption. */
export const vpUsesEnergy = (card, row) => (row.kind ?? card?.kind) === "electric" || (row.fuel_consumption == null && row.energy_consumption != null);

/**
 * A vehicle's card as the user may see it: with the trips hidden, the last complete month instead of the current one
 * (whose totals tell its first trip) and no trips.
 */
export const vpShownCard = (ctx, v) => {
  const card = vpCard(ctx.hass, v);
  if (!card || !ctx.hideTrips) return card;
  const months = (card.months || []).filter((m) => m.month < vpMonthKey(ctx.now));
  return { ...card, months, month: months.at(-1) || {}, trips: [], trip: null };
};

/** The values of the 12-month chart for a metric: consumption, distance, cost or CO₂ (oldest first). */
export const vpMonthly = (card, metric) =>
  (card?.months || []).slice(-12).map((m) => ({
    month: m.month,
    value:
      metric === "distance" ? m.distance : metric === "cost" ? m.cost : metric === "co2" ? m.co2 : ((vpUsesEnergy(card, m) ? m.energy_consumption : m.fuel_consumption) ?? null),
  }));

/** The position of a low tyre (key of its label), the first one under the vehicle threshold (default 1.9 bar). */
export const vpLowTyre = (hass, v) => {
  const ty = vpTyres(hass, v);
  const low = ty?.list.find((t) => t.bar < (v.cfg?.tyre_limit ?? 1.9));
  return low ? { key: low.pos >= 0 ? VP_TYRE_KEYS[low.pos] : null, bar: low.bar, id: low.id } : null;
};

/**
 * What to check, the most urgent first: overdue and soon maintenance (with Done), a car with a low range (with the
 * directions to the cheapest open station), an unlocked car (with Lock), a low tyre, a lease above the pace and the
 * next service (with Log).
 */
export const vpChecks = (hass, vehicles, settings, now = Date.now()) => {
  const out = [];
  for (const item of vpMaintenanceItems(hass))
    if (item.status === "overdue" || item.status === "soon") out.push({ tone: item.status === "overdue" ? "err" : "warn", kind: "maintenance", item });
  const data = vpFuelData(hass);
  for (const v of vehicles) {
    if (v.missing) continue;
    const range = vpRange(hass, v);
    const charging = vpIsCharging(hass, v);
    if (range != null && range < settings.low_range && !charging) out.push({ tone: "warn", kind: "range", v, range, station: vpCheapestFor(data, vpCarFuel(hass, v, data), now) });
    if (vpLocked(hass, v) === false && !vpDriving(hass, v)) out.push({ tone: "warn", kind: "unlocked", v });
    const tyre = vpLowTyre(hass, v);
    if (tyre) out.push({ tone: "warn", kind: "tyre", v, tyre });
    const lease = vpLeaseInfo(hass, v, now);
    if (lease && vpLeaseOver(lease)) out.push({ tone: "warn", kind: "lease", v, lease });
    const service = vpService(hass, v);
    if (service?.left != null && (service.overdue || service.left < 1500)) out.push({ tone: service.overdue ? "err" : "info", kind: "service", v, service });
  }
  const rank = { err: 0, warn: 1, info: 2 };
  return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
};
