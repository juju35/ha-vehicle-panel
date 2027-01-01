import { vpSettingsTab, vpTripRow } from "../src/vehicle-panel/views.js";
import { vpMonthly } from "../src/vehicle-panel/rich.js";
// The sidebar panel: languages, what it finds of each vehicle, what the tabs compute and the HTML they draw.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { after, test } from "node:test";
import { chargers, devices, entities, equipment, fuelCompare, history, legacy, NOW, openings, settings, states, stats, tankerkoenig } from "../scripts/mock-states.mjs";
import { element, lib } from "./load.mjs";

const i18n = new URL("../custom_components/vehicle_panel/frontend/i18n/", import.meta.url);
const placeholders = (s) => (String(s).match(/\{\w+\}/g) || []).sort();
const hass = (extra = {}) => ({ states, devices, entities, language: "en", ...extra });
const vehicle = (id, h = hass()) => lib.vpVehicle(h, settings.vehicles.find((v) => v.device_id === id));

// The drawings that could not be loaded are not asked again once the tests are over
after(() => lib.vpDrawings.clear());

test("every language file has one string per English key, with its placeholders", () => {
  const files = readdirSync(i18n).map((f) => f.replace(/\.json$/, ""));
  assert.deepEqual([...files].sort(), lib.VP_LANGS.filter((l) => l !== "en").sort());
  for (const lang of files) {
    const strings = JSON.parse(readFileSync(new URL(`${lang}.json`, i18n), "utf8"));
    assert.deepEqual(Object.keys(strings).sort(), Object.keys(lib.VP_EN).sort(), lang);
    for (const [k, v] of Object.entries(strings)) {
      assert.ok(v.trim(), `${lang}.${k}`);
      assert.deepEqual(placeholders(v), placeholders(lib.VP_EN[k]), `${lang}.${k}`);
    }
  }
});

test("the language resolves to the full code, then its base, then English", () => {
  for (const [code, lang] of [["fr-FR", "fr"], ["sr-Latn", "sr-Latn"], ["pt-BR", "pt"], ["ja", "en"], [undefined, "en"]]) assert.equal(lib.vpLang(code), lang);
  assert.equal(lib.vpT(null, "vehicles_count", { n: 2 }), "Vehicles: 2");
  assert.equal(lib.vpFmt(1234.5, "en", 1), "1,234.5");
  assert.equal(lib.vpFmt(null, "en"), "—");
});

test("a vehicle's entities are found from its device: range, mileage, lock, tyres, buttons, picture and devices", () => {
  const v = vehicle("espace");
  assert.equal(v.name, "Espace");
  assert.equal(v.model, "Renault Espace VI");
  assert.equal(v.ent.mileage, "sensor.espace_mileage");
  assert.equal(v.ent.fuel_range, "sensor.espace_fuel_autonomy");
  assert.equal(v.ent.lock_status, "binary_sensor.espace_lock_status");
  assert.deepEqual(v.tyres.map((t) => t.pos), [0, 1, 2, 3]);
  assert.deepEqual(v.buttons.sort(), ["button.espace_flash_lights", "button.espace_sound_horn"]);
  assert.equal(v.picture, "sensor.espace_picture");
  assert.equal(v.consumption.average, "sensor.espace_consumption_average");
  assert.ok(v.data);
  assert.equal(v.consumption.card, "sensor.espace_consumption");
  assert.equal(v.consumption.next_service, "sensor.espace_next_service");
  assert.equal(v.ent.outside_temperature, "sensor.espace_outside_temperature");
  assert.equal(v.ent.doors, "binary_sensor.espace_doors");
  assert.equal(vehicle("captur").consumption.card, "sensor.captur_consumption");
  assert.equal(lib.vpVehicle(hass(), { device_id: "captur", consumption_device: "none" }).consumption, null);
  assert.deepEqual(lib.vpVehicle(hass(), { device_id: "gone" }).missing, true);
});

test("range, level, lock and status", () => {
  const h = hass();
  const espace = vehicle("espace");
  const captur = vehicle("captur");
  assert.equal(lib.vpRange(h, espace), 612);
  assert.equal(Math.round(lib.vpLevel(h, espace).pct), 67);
  assert.equal(lib.vpLocked(h, espace), true);
  assert.equal(lib.vpStatus(h, espace, 100).key, "locked");
  assert.equal(lib.vpStatus(h, captur, 100).key, "low_range");
  const open = { ...states, "binary_sensor.espace_lock_status": { ...states["binary_sensor.espace_lock_status"], state: "on" } };
  assert.equal(lib.vpStatus(hass({ states: open }), espace, 100).key, "unlocked");
  assert.equal(lib.vpStatus(h, { missing: true }, 100).key, "vehicle_missing");
});

test("the lease: driven, expected at the date, projection and monthly allowance", () => {
  const l = lib.vpLease(hass(), vehicle("espace"), NOW);
  assert.equal(l.driven, 27840);
  assert.ok(Math.abs(l.elapsed - 22.2) < 0.1, String(l.elapsed));
  assert.ok(Math.abs(l.expected - 27750) < 150, String(l.expected));
  assert.ok(l.projection > 60000 && l.ahead);
  assert.ok(Math.abs(l.allowance - (60000 - 27840) / (48 - l.elapsed)) < 1e-6);
  assert.equal(lib.vpLease(hass(), vehicle("captur"), NOW), null);
});

test("daily distances and weekly averages come from the history", () => {
  const days = lib.vpDaily(history["sensor.espace_mileage"], 7, NOW);
  assert.equal(days.length, 7);
  assert.ok(days.every((d) => d.km == null || d.km >= 0));
  assert.ok(days.reduce((a, d) => a + (d.km || 0), 0) > 0);
  const weeks = lib.vpWeekly(history["sensor.espace_consumption_average"], 8, NOW);
  assert.equal(weeks.length, 8);
  assert.ok(weeks.every((w) => w == null || (w > 5 && w < 8)));
  assert.deepEqual(lib.vpWeekly([], 2, NOW), [null, null]);
});

test("fuel stations sorted by price, maintenance urgency", () => {
  assert.deepEqual(lib.vpStations(hass(), legacy.fuel_entities).map((s) => s.id), legacy.fuel_entities);
  assert.equal(lib.vpUrgency(states["sensor.wiper_blades"], NOW), "overdue");
  assert.equal(lib.vpUrgency(states["sensor.technical_inspection_captur"], NOW), "soon");
  assert.equal(lib.vpUrgency(states["sensor.winter_tyres"], NOW), "ok");
  assert.equal(lib.vpUrgency({ state: "2026-01-01T00:00:00Z", attributes: { device_class: "timestamp" } }, NOW), "overdue");
  assert.equal(lib.vpUrgency(null), "ok");
});

const panelFor = (h, s = settings) => {
  const Panel = element("vehicle-panel");
  const p = new Panel();
  p._hass = h;
  p._settings = s;
  p._history = history;
  p._stats = stats;
  return p;
};

test("Carburants France: stations by price, open now from the hours, shortages last, directions", () => {
  const data = lib.vpFuelData(hass());
  assert.deepEqual(data.fuels.map((f) => f.key), ["e10", "gazole"]);
  const list = lib.vpStationsFor(data, "e10", NOW);
  assert.deepEqual(list.map((s) => s.name), ["Station A", "Station B", "Station C", "Station D"]);
  assert.equal(list[3].rupture, true);
  assert.equal(list[1].open.always, true);
  // In Paris, whatever the zone of the tests
  const at = (h) => Date.parse(`2026-11-26T${String(h).padStart(2, "0")}:30:00+01:00`);
  const hours = { hours: [1, 2, 3, 4, 5, 6, 7].map((day) => ({ day, closed: false, ranges: [["07:00", "12:00"]] })) };
  assert.deepEqual(lib.vpOpen(hours, at(9)), { open: true, closes: "12:00" });
  assert.deepEqual(lib.vpOpen(hours, at(5)), { open: false, opens: "07:00" });
  assert.equal(lib.vpOpen(hours, at(13)).opens, "07:00");
  assert.equal(lib.vpOpen({}, NOW), null);
  assert.equal(lib.vpDirections(48.1, -1.68), "https://www.google.com/maps/dir/?api=1&destination=48.100000,-1.680000");
  assert.equal(lib.vpDirections(Number.NaN, 1), null);
});

test("the plate: the device's name when it is a French plate, else the one typed; its department and emblem", () => {
  assert.equal(vehicle("espace").plate, "AB-123-CD");
  assert.equal(vehicle("captur").plate, "FT-208-QM");
  assert.equal(lib.vpVehicle(hass(), { device_id: "captur", plate: " ab 12 cd " }).plate, "AB 12 CD");
  assert.equal(lib.vpPlateFormat("Espace"), null);
  const svg = lib.vpPlateSvg("AB-123-CD", "35");
  assert.ok(svg.includes(">35<") && svg.includes('fill="#000"'), "Brittany's flag");
  assert.ok(!lib.vpPlateSvg('<b>"x', "<i>").includes("<b>"));
  assert.ok(!lib.vpPlateSvg("AB-123-CD").includes("textLength=\"32\""));
});

test("the plate of another country: its colours, bands and format, no department, green for an electric Ukrainian car", () => {
  const plate = (cfg) => lib.vpVehicle(hass(), { device_id: "captur", ...cfg }).plate;
  assert.equal(plate({ plate: "ab 123 cd", plate_country: "I" }), "AB 123 CD");
  assert.equal(plate({ plate: "ab 123 cd", plate_country: "F" }), "AB-123-CD");
  for (const [code, typed, written] of [["I", "ab123cd", "AB 123 CD"], ["B", "1abc234", "1-ABC-234"], ["L", "ab1234", "AB 1234"], ["E", "1234abc", "1234 ABC"], ["P", "aa00aa", "AA-00-AA"], ["UK", "ab12cde", "AB12 CDE"], ["CH", "zh123456", "ZH 123456"], ["D", "b ab 1234", "B AB 1234"]])
    assert.equal(plate({ plate: typed, plate_country: code }), written, code);
  // The device's name (EF456GH), read in the country's own format
  assert.equal(plate({ plate_country: "I" }), "EF 456 GH");
  assert.equal(plate({ plate_country: "D" }), null);
  assert.equal(lib.vpPlateFromName("MODEL3", "P"), null);
  assert.equal(lib.vpPlateSvg("AB-123-CD", "35", "F"), lib.vpPlateSvg("AB-123-CD", "35"));
  assert.equal(lib.vpPlateSvg("AB-123-CD", "35", "??"), lib.vpPlateSvg("AB-123-CD", "35"));
  assert.ok(lib.vpPlateSvg("AB-123-CD", "35").includes('x="260"'));
  const stars = (svg) => (svg.match(/<polygon/g) || []).length;
  const italy = lib.vpPlateSvg("AB 123 CD", "35", "I");
  assert.ok(italy.includes(">I<") && italy.includes("M470 5 H511") && italy.includes('x="260"') && !italy.includes(">35<"));
  assert.equal(stars(italy), 12);
  const ukraine = lib.vpPlateSvg("AA 1234 BB", "", "UA", "1");
  assert.ok(ukraine.includes("#0057b7") && ukraine.includes("#008a3e"));
  assert.equal(stars(ukraine), 0);
  assert.ok(!lib.vpPlateSvg("AA 1234 BB", "", "UA").includes("#008a3e"));
  assert.ok(!italy.includes("#008a3e") && !lib.vpPlateSvg("AB 123 CD", "", "I", "1").includes("#008a3e"), "green in Ukraine only");
  assert.ok(lib.vpPlateSvg("34 ABC 123", "", "TR").includes(">TR<"));
  for (const code of ["constructor", "toString", ""]) assert.equal(lib.vpPlateSvg("AB-123-CD", "35", code), lib.vpPlateSvg("AB-123-CD", "35"), code);
  assert.ok(lib.vpPlateSvg("B AB 1234", "", "D").includes('x="282.5"'), "centred on the white area");
  for (const code of ["L", "NL"]) assert.ok(lib.vpPlateSvg("AB 1234", "", code).includes('rx="4" fill="#ffd200"'), code);
  assert.match(lib.vpPlateSvg("1-ABC-234", "", "B"), /fill="#a6192e"[^>]*>1-ABC-234</);
  assert.ok(lib.vpPlateSvg("W 12345 A", "", "A").includes('fill="#c8102e"'), "Austria's stripes");
  for (const code of ["CH", "UK"]) assert.ok(!lib.vpPlateSvg("AB 123", "", code).includes("M9 5 H50"), `${code}: no blue band`);
});

test("the plate's settings follow its country: the department in France, the electric car in Ukraine", () => {
  const draw = (cfg) => {
    const h = hass({ user: { is_admin: true } });
    const v = lib.vpVehicle(h, { device_id: "captur", plate: "AA 1234 BB", plate_department: "35", ...cfg });
    return vpSettingsTab({ hass: h, lang: "en", t: (k) => lib.vpT(null, k), settings, vehicles: [v], uid: "t" });
  };
  const shown = (html) => ["plate_department", "plate_ev"].filter((k) => html.includes(`data-k="${k}"`));
  const summary = (html) => /<summary><b>Name and plate<\/b><span>([^<]*)/.exec(html)[1];
  assert.deepEqual(shown(draw({})), ["plate_department"]);
  assert.equal(summary(draw({})), "AA 1234 BB · 35");
  assert.deepEqual(shown(draw({ plate_country: "UA" })), ["plate_ev"]);
  assert.equal(summary(draw({ plate_country: "UA" })), "AA 1234 BB · UA");
  assert.deepEqual(shown(draw({ plate_country: "I" })), []);
});

test("each car's fuel and the entities of a fuel (SP95 is not SP95-E10)", () => {
  const data = lib.vpFuelData(hass());
  assert.equal(lib.vpCarFuel(hass(), vehicle("captur"), data).key, "e10");
  const diesel = { ...states, "sensor.espace_consumption": { ...states["sensor.espace_consumption"], attributes: { ...states["sensor.espace_consumption"].attributes, fuel_type: "diesel" } } };
  assert.equal(lib.vpCarFuel(hass({ states: diesel }), vehicle("espace"), data).key, "gazole");
  const h = hass({
    entities: { ...entities, "sensor.carburants_best_price_sp95": { entity_id: "sensor.carburants_best_price_sp95", platform: "carburants_france", translation_key: "best_price" } },
    states: { ...states, "sensor.carburants_best_price_sp95": { entity_id: "sensor.carburants_best_price_sp95", state: "1.801", attributes: {} } },
  });
  assert.equal(lib.vpBest(h, { key: "sp95", name: "SP95" }).price, 1.801);
  assert.equal(lib.vpBest(h, { key: "e10", name: "SP95-E10" }).price, 1.739);
  assert.equal(lib.vpT(null, "ask_lock", { car: "A$'B" }), "Lock A$'B?");
});

test("Vehicle Consumption: the lease status, this month, the week, the curve against the contract", () => {
  const h = hass();
  const espace = vehicle("espace");
  const l = lib.vpLeaseInfo(h, espace, NOW);
  assert.equal(l.km, 60000);
  assert.equal(l.balance, 89);
  assert.equal(l.perMonth, 1237);
  assert.equal(l.overage, 193);
  assert.ok(Math.abs(l.cost - 15.44) < 1e-9);
  assert.equal(lib.vpMonthDriven(h, espace, stats, NOW), 1184);
  // Without Vehicle Consumption: from the panel's settings, this month from the statistics
  const plain = lib.vpVehicle(h, { ...settings.vehicles[0], consumption_device: "none" });
  const p = lib.vpLeaseInfo(h, plain, NOW);
  assert.equal(p.driven, 27840);
  assert.ok(p.cost > 0 && p.month === 23, JSON.stringify(p));
  assert.equal(lib.vpMonthDriven(h, plain, stats, NOW), 27840 - 26656);
  assert.equal(lib.vpLeaseInfo(h, vehicle("captur"), NOW), null);
  const curve = lib.vpLeaseCurve(h, espace, l, stats, NOW);
  assert.ok(curve.driven.length > 10);
  assert.ok(curve.driven.every(([t, km], i) => i === 0 || (t >= curve.driven[i - 1][0] && km >= 0)));
  assert.equal(curve.projection[1][1], 60193);
  const week = lib.vpWeek(h, [espace, vehicle("captur")], NOW);
  assert.ok(week.distance > 200 && week.average > 5 && week.average < 8, JSON.stringify(week));
});

test("settings: the lease of Vehicle Consumption is told, and the panel's own fields are off (#62)", () => {
  const p = panelFor(hass({ user: { is_admin: true } }), structuredClone(settings));
  const html = (id) => {
    p._settingsOf = id;
    return p._body({ ...p._ctx(), settingsOf: id }, "settings");
  };
  const field = (h, k) => new RegExp(`<input [^>]*data-k="${k}"[^>]*>`).exec(h)[0];
  const espace = html("espace");
  const filed = lib.vpCard(hass(), vehicle("espace")).lease;
  assert.ok(espace.includes(`${lib.vpFmt(filed.allowance, "en")} km`) && espace.includes('href="/config/integrations/integration/vehicle_consumption"'));
  for (const k of ["lease_km", "lease_months", "lease_start", "lease_start_km"]) assert.ok(field(espace, k).includes("disabled"), k);
  assert.ok(!field(espace, "extra_km_price").includes("disabled"), "still used for the cost");
  const captur = html("captur");
  assert.ok(!captur.includes('class="note filed"') && !field(captur, "lease_km").includes("disabled"));
});

test("what to check: overdue maintenance of the vehicles first, low range, low tyre, lease, service", () => {
  const h = hass();
  const items = lib.vpMaintenanceItems(h);
  assert.deepEqual(items.map((i) => i.id), ["task:wipers", "task:inspection", "task:oil"]);
  const checks = lib.vpChecks(h, [vehicle("espace"), vehicle("captur")], settings, NOW);
  assert.deepEqual(checks.map((c) => c.kind), ["maintenance", "maintenance", "lease", "range", "tyre"]);
  assert.equal(checks[3].station.name, "Station A");
  assert.equal(checks[4].tyre.key, "tyre_rl");
});

test("the Lease tab lists only the cars with a contract and is hidden when none has one", () => {
  const p = panelFor(hass());
  const html = p._body(p._ctx(), "lease");
  assert.ok(html.includes("Espace") && !html.includes("Captur"));
  assert.ok(p._tabs(p._ctx()).includes("lease"));
  const noLease = { ...settings, vehicles: settings.vehicles.map((v) => ({ device_id: v.device_id, consumption_device: "none" })) };
  const q = panelFor(hass(), noLease);
  assert.ok(!q._tabs(q._ctx()).includes("lease"));
});

test("every tab draws, and names from Home Assistant are escaped", () => {
  const evil = '<img src=x onerror="alert(1)">';
  const h = hass({
    states: { ...states, "sensor.winter_tyres": { ...states["sensor.winter_tyres"], attributes: { friendly_name: evil } } },
    devices: { ...devices, espace: { ...devices.espace, name_by_user: evil } },
  });
  const p = panelFor(h);
  const tabs = ["overview", "trips", "consumption", "fuel", "maintenance", "lease", "settings"];
  for (const tab of tabs) {
    const html = p._frame(p._ctx(), tabs, tab, p._body(p._ctx(), tab));
    assert.ok(!html.includes(evil), tab);
    assert.ok(html.includes('data-tab="settings"'), tab);
  }
});

test("the location can be for administrators only: another user's panel has no place, map or directions to the cars", () => {
  const admin = panelFor(hass({ user: { is_admin: true } }), { ...settings, location_admins_only: true });
  assert.ok(admin._vehicles()[0].ent.location);
  const user = panelFor(hass({ user: { is_admin: false } }), { ...settings, location_admins_only: true });
  const ctx = user._ctx();
  assert.ok(ctx.vehicles.every((v) => !v.ent.location && !v.ent.location_last_activity));
  const overview = user._body(ctx, "overview");
  assert.ok(!overview.includes(lib.VP_EN.where_cars) && !overview.includes(lib.VP_EN.at_home), "no place nor map");
  assert.ok(!user._body(ctx, "trips").includes(lib.VP_EN.location));
  const open = panelFor(hass({ user: { is_admin: false } }));
  assert.ok(open._vehicles()[0].ent.location, "shown to everyone by default");
  open._onInput({ composedPath: () => [{ dataset: { g: "location_admins_only" }, checked: true }] });
  assert.equal(open._ctx().settings.location_admins_only, true);
});

test("the trips can be for administrators only: another user's panel has no Trips tab, list of trips nor daily kilometres", () => {
  const only = { ...settings, trips_admins_only: true };
  const shown = (p) => ["overview", "consumption"].map((tab) => p._body({ ...p._ctx(), now: NOW }, tab)).join("");
  const marks = ["last_trips", "recent_trips", "trips_7_days", "last_7_days"].map((k) => lib.VP_EN[k]);
  const admin = panelFor(hass({ user: { is_admin: true } }), only);
  assert.ok(admin._tabs(admin._ctx()).includes("trips"));
  for (const mark of marks) assert.ok(shown(admin).includes(mark), mark);
  const user = panelFor(hass({ user: { is_admin: false } }), only);
  assert.ok(!user._tabs(user._ctx()).includes("trips"));
  for (const mark of [...marks, "data-trip"]) assert.ok(!shown(user).includes(mark), mark);
  // The distance of the trip being driven, and the number of trips
  const driving = `${lib.VP_EN.driving} · 12 km`;
  const count = `<span class="m">${lib.VP_EN.trips}</span>`;
  for (const mark of [driving, count]) assert.ok(shown(admin).includes(mark) && !shown(user).includes(mark), mark);
  assert.ok(shown(user).includes(lib.VP_EN.driving), "the state stays");
  // The last complete month instead of the current one, in the tab, its header and the lease
  assert.ok(shown(admin).includes("1,184 km") && shown(admin).includes(lib.VP_EN.this_month));
  assert.ok(!shown(user).includes("1,184 km") && !shown(user).includes(lib.VP_EN.this_month));
  assert.ok(shown(user).includes("October") && shown(user).includes("1,230 km"));
  assert.ok(shown(user).includes('class="ghost"') && shown(user).includes('class="mini ghost"') && !shown(admin).includes("ghost"), "dashed in place of the current month");
  const lease = (p) => p._body({ ...p._ctx(), now: NOW }, "lease");
  assert.ok(lease(admin).includes(lib.VP_EN.left_month) && !lease(user).includes(lib.VP_EN.left_month));
  user._cveh = "captur";
  assert.ok(!shown(user).includes("640 km"), "a car without a past month");
  user._cveh = undefined;
  const open = panelFor(hass({ user: { is_admin: false } }));
  assert.ok(open._tabs(open._ctx()).includes("trips"), "shown to everyone by default");
  open._onInput({ composedPath: () => [{ dataset: { g: "trips_admins_only" }, checked: true }] });
  assert.equal(open._ctx().settings.trips_admins_only, true);
});

test("trips for administrators only: the trip sensors are left out by what they are, not by the car's name", () => {
  const all = { ...states, "sensor.road_trip_cost": { state: "42", attributes: { friendly_name: "Cost of the van" } }, "sensor.road_trip_distance": { state: "9", attributes: { friendly_name: "Trip distance" } } };
  delete all["sensor.espace_consumption"];
  const own = (key) => ({ ...entities["sensor.espace_next_service"], entity_id: `sensor.road_trip_${key === "cost_per_km" ? "cost" : "distance"}`, translation_key: key });
  const h = hass({ states: all, entities: { ...entities, "sensor.road_trip_cost": own("cost_per_km"), "sensor.road_trip_distance": own("distance_trip") }, user: { is_admin: false } });
  const p = panelFor(h, { ...settings, trips_admins_only: true });
  const html = p._body(p._ctx(), "consumption");
  assert.ok(html.includes("Cost of the van") && !html.includes("Trip distance"));
  p._settings = settings;
  assert.ok(p._body(p._ctx(), "consumption").includes("Trip distance"));
});

test("the trips setting is saved, reaches an open panel, and spares the mileage history", async () => {
  const sent = [];
  let push;
  let stopped = 0;
  const connection = { subscribeMessage: async (cb) => { push = cb; return () => stopped++; } };
  const callWS = async (m) => { sent.push(m); return { ok: true, settings: { ...settings, trips_admins_only: true } }; };
  const admin = panelFor(hass({ user: { is_admin: true }, callWS }));
  admin._onInput({ composedPath: () => [{ dataset: { g: "trips_admins_only" }, checked: true }] });
  await admin._save();
  assert.equal(sent.find((m) => m.type === "vehicle_panel/update_settings").trips_admins_only, true);
  const asked = () => sent.filter((m) => m.type === "history/history_during_period").flatMap((m) => m.entity_ids).includes("sensor.espace_mileage");
  assert.ok(asked(), "an administrator's panel reads the mileage");
  sent.length = 0;
  const user = panelFor(hass({ user: { is_admin: false }, callWS, connection }));
  user._subscribe();
  assert.ok(user._tabs(user._ctx()).includes("trips"));
  push({ settings: { ...settings, trips_admins_only: true } });
  assert.ok(!user._tabs(user._ctx()).includes("trips"));
  assert.ok(sent.length && !asked(), "the mileage of the week is not read");
  user.disconnectedCallback();
  await new Promise((r) => setTimeout(r));
  assert.equal(stopped, 1);
});

test("without a vehicle the panel says where to pick them", () => {
  const p = panelFor(hass(), { vehicles: [], fuel_entities: [], maintenance_entities: [], low_range: 100 });
  assert.ok(p._body(p._ctx(), "overview").includes(lib.VP_EN.no_vehicle.slice(0, 20)));
});

test("actions are asked first in the panel: a button, Done, a refuel; saving sends the draft", async () => {
  const calls = [];
  const p = panelFor(
    hass({
      callService: async (...a) => calls.push(a),
      callWS: async (m) => {
        calls.push(m);
        return { ok: true, settings };
      },
    }),
  );
  p.attachShadow({ mode: "open" });
  const el = (dataset) => ({ dataset });
  p._act(el({ act: "press", id: "button.espace_sound_horn", v: "espace", label: "Sound horn" }));
  assert.equal(calls.length, 0);
  assert.ok(p._dialogHtml().includes("Sound horn"));
  await p._confirm();
  clearTimeout(p._pressTimer);
  assert.deepEqual(calls[0], ["button", "press", { entity_id: "button.espace_sound_horn" }]);
  assert.equal(p._dialog, null);
  p._act(el({ act: "done", id: "task:wipers", label: "Wiper blades" }));
  p._act(el({ act: "cancel" }));
  assert.equal(p._dialog, null);
  p._act(el({ act: "done", id: "task:wipers", label: "Wiper blades" }));
  await p._confirm();
  assert.deepEqual(calls[1], ["maintenance", "done", { item: "task:wipers" }]);
  p._act(el({ act: "refuel", v: "espace" }));
  assert.equal(p._dialog.fields[0].label, "f_liters");
  p._dialog.fields[0].value = "";
  await p._confirm();
  assert.equal(p._dialog.error, "need_amount");
  p._dialog.fields[0].value = "40,5";
  p._dialog.fields[1].value = "70";
  await p._confirm();
  assert.deepEqual(calls[2], ["vehicle_consumption", "add_refuel", { config_entry_id: "vc_espace", liters: 40.5, cost: 70, price: 1.739, odometer: 27840 }]);
  p._act(el({ act: "log", v: "espace" }));
  await p._confirm();
  assert.deepEqual(calls[3], ["vehicle_consumption", "log_service", { config_entry_id: "vc_espace", odometer: 27840, interval: 15000 }]);
  p._onInput({ composedPath: () => [{ dataset: { v: "captur", k: "lease_km" }, value: "40000" }] });
  p._onInput({ composedPath: () => [{ dataset: { g: "low_range" }, value: "80" }] });
  p._historyAt = Date.now();
  await p._save();
  const msg = calls.find((c) => c.type === "vehicle_panel/update_settings");
  assert.equal(msg.low_range, 80);
  assert.equal(msg.vehicles.find((v) => v.device_id === "captur").lease_km, "40000");
  assert.equal(p._saveState, "saved");
});

test("a language file is fetched with the version, so an update never shows a cached older one", async () => {
  const urls = [];
  const saved = globalThis.fetch;
  globalThis.fetch = async (url) => {
    urls.push(url);
    return { ok: true, json: async () => ({ title: "Voitures" }) };
  };
  try {
    lib.vpStringCache.delete("fr");
    assert.equal((await lib.vpLoadStrings("fr")).title, "Voitures");
  } finally {
    globalThis.fetch = saved;
  }
  assert.deepEqual(urls, [`/vehicle_panel/i18n/fr.json?v=${lib.VEHICLE_PANEL_VERSION}`]);
});

test("the price totem: the cheapest price of every fuel followed, dashes when out of stock everywhere", () => {
  const svg = lib.vpTotemSvg([{ key: "e10", name: "E10", price: 1.739 }, { key: "gplc", name: "GPLc", price: null }, { key: "x", name: "<b>Bio", price: 2 }], "fr", "<i>PRIX");
  assert.ok(svg.includes(">SP95-E10<") && svg.includes(">1,739<") && svg.includes(">----<"));
  assert.ok(!svg.includes("<b>") && !svg.includes("<i>") && svg.includes("PRIX<") && svg.includes("#C62828"));
  const p = panelFor(hass());
  const html = p._body(p._ctx(), "fuel");
  assert.ok(html.includes(lib.VP_EN.cheapest_now) && html.includes('class="totem"'));
  // Its head is in the user's language, on the tab and in the top bar
  assert.ok(html.includes(">PRICES</text>") && !html.includes("PRIX"));
  assert.equal(p._ctx().t("totem_head"), "PRICES");
});

test("the version is the same in the bundle and in package.json", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(lib.VEHICLE_PANEL_VERSION, pkg.version);
});

test("charter: no filled button, tabs underlined, option chosen in outline, dialog at the top, 10 px tiles", () => {
  const css = readFileSync(new URL("../src/vehicle-panel/styles.js", import.meta.url), "utf8");
  const rule = (sel) =>
    [...css.matchAll(new RegExp(`(?:^|[}\\n])\\s*${sel.replace(/[.()]/g, "\\$&")} \\{([^}]*)\\}`, "g"))].map((m) => m[1]).join(";");
  assert.match(rule(".btn"), /background:transparent/);
  assert.match(rule(".btn"), /border:1px solid color-mix\(in srgb, var\(--primary-text-color, #212121\) 18%, transparent\)/);
  assert.match(rule(".btn"), /border-radius:18px/);
  for (const sel of [".btn.accent", ".btn.err", ".btn.done", ".tab.active", ".seg button.on, .opts button.on"]) {
    assert.ok(rule(sel), sel);
    assert.doesNotMatch(rule(sel), /background/, sel);
  }
  assert.match(rule(".btn.accent"), /60%/);
  assert.match(rule(".tab.active"), /inset 0 -2px 0/);
  assert.match(rule(".dialog"), /top:24px/);
  assert.doesNotMatch(rule(".dialog"), /top:50%/);
  for (const sel of [".t", ".mini"]) assert.match(rule(sel), /border-radius:10px/, sel);
});

test("electric trips and months use energy even with a zero fuel reading", () => {
  const trip = { start: new Date(NOW).toISOString(), distance: 12, vehicle: { consumption: { card: "sensor.ev" } }, fuel_consumption: 0, energy_consumption: 13.5 };
  const card = { kind: "electric", months: [trip] };
  const ctx = { hass: hass({ states: { "sensor.ev": { attributes: card } } }), lang: "en", now: NOW, t: (key) => key };
  assert.match(vpTripRow(ctx, trip, false), /13\.5 kWh\/100 km/);
  assert.equal(vpMonthly(card, "consumption")[0].value, 13.5);
  assert.doesNotMatch(vpTripRow(ctx, { ...trip, energy_consumption: null }, false), /L\/100/);
  card.kind = "fuel";
  assert.match(vpTripRow(ctx, trip, false), /0 L\/100 km/);
});

test("2.0: conditional tabs honour tracker privacy and configured bays", () => {
  const hidden = panelFor(hass({ user: {is_admin:false} }), {...settings,location_admins_only:true});
  assert.ok(!hidden._tabs(hidden._ctx()).includes("map"));
  const p = panelFor(hass(),{...settings, vehicles:[{device_id:"espace",bay:"binary_sensor.bay"}]});
  assert.ok(p._tabs(p._ctx()).includes("garage"));
  assert.ok(p._body(p._ctx(),"garage").includes(lib.VP_EN.s_unknown));
  assert.ok(p._tabs(p._ctx()).includes("map"));
  assert.ok(!p._tabs(p._ctx()).includes("charging"));
});

test("2.0: a plug-in hybrid has independent gauges, histories and service calls",async()=>{
  const h=structuredClone(hass());
  const calls=[];
  h.callService=async(...args)=>calls.push(args);
  const card=h.states["sensor.espace_consumption"].attributes;
  card.kind="plugin_hybrid";
  card.charges=[{time:"2026-11-25T10:00:00Z",energy:11.2,cost:3}];
  for(const [key,value] of [["battery_level","66"],["battery_autonomy","42"]]){
    const id="sensor.espace_"+key;
    h.entities[id]={entity_id:id,device_id:"espace",translation_key:key};
    h.states[id]={entity_id:id,state:value,attributes:{}};
  }
  const p=panelFor(h);
  p.attachShadow({mode:"open"});
  const ctx=p._ctx();
  assert.ok(p._tabs(ctx).includes("charging"));
  assert.match(p._body(ctx,"charging"),/66 % · 42 km/);
  const html=p._body(ctx,"consumption");
  assert.match(html,/data-act="charge"/);
  assert.match(html,/data-act="refuel"/);
  assert.match(html,/11.2 kWh/);
  p._act({dataset:{act:"charge",v:"espace"}});
  assert.equal(calls.length,0);
  p._dialog.fields[0].value=11;
  await p._confirm();
  assert.equal(calls[0][1],"add_charge");
  assert.equal(calls[0][2].energy,11);
});

test("2.0: tyre overrides and the garage door confirmation", async()=>{
  const calls=[];
  const h=structuredClone(hass());
  h.states["cover.garage"]={entity_id:"cover.garage",state:"closed",attributes:{}};
  h.callService=async(...args)=>calls.push(args);
  const p=panelFor(h,{...settings,vehicles:[{device_id:"captur",tyre_limit:0,door:"cover.garage"}]});
  p.attachShadow({mode:"open"});
  const ctx=p._ctx();
  assert.ok(!lib.vpChecks(h,ctx.vehicles,ctx.settings,NOW).some(x=>x.kind==="tyre"));
  assert.match(p._body(ctx,"garage"),/open_cover/);
  p._act({dataset:{act:"extra",v:"captur",id:"cover.garage",o:"open_cover"}});
  assert.equal(calls.length,0);
  await p._confirm();
  assert.deepEqual(calls[0],["cover","open_cover",{entity_id:"cover.garage"}]);
});

test("2.0: new settings and actions are translated in every locale", () => {
  for (const lang of lib.VP_LANGS.filter((code) => code !== "en")) {
    const table = JSON.parse(readFileSync(new URL(`${lang}.json`, i18n), "utf8"));
    for (const key of ["s_history", "s_actions", "s_tap", "s_hold", "s_hide", "s_archive", "s_limit"]) {
      assert.notEqual(table[key], lib.VP_EN[key], `${lang}.${key}`);
    }
  }
});

test("2.0: shortcuts cannot open a cover implicitly or import missing history", () => {
  const h = structuredClone(hass({ user: { is_admin: true } }));
  h.states["cover.garage"] = { entity_id: "cover.garage", state: "closed", attributes: {} };
  const p = panelFor(h, { ...settings, vehicles: [{ device_id: "espace", tap: "cover.garage", consumption_device: "none" }] });
  const events = [];
  p.dispatchEvent = (event) => events.push(event.type);
  p._act({ dataset: { act: "gesture", v: "espace" } });
  assert.deepEqual(events, ["hass-more-info"]);
  for (const act of ["csv", "archive", "rebuild", "charge", "refuel"]) p._act({ dataset: { act, v: "espace" } });
  assert.ok(!p._dialog);
});

test("phones: the header is drawn up to the screen's edges, taller when chosen", () => {
  const set = {};
  const host = (width) => ({ clientWidth: width, parentElement: {}, style: { setProperty: (k, v) => { set[k] = v; } }, toggleAttribute: (k, v) => { set[k] = v; } });
  const before = globalThis.getComputedStyle;
  globalThis.getComputedStyle = () => ({ paddingTop: "47px", paddingRight: "84px", paddingLeft: "0px" });
  try {
    lib.vpPhone(host(382), "tall");
    assert.deepEqual(set, { "--ph-t": "47px", "--ph-r": "84px", "--ph-l": "0px", "ph-tall": true });
    lib.vpPhone(host(382), "normal");
    assert.equal(set["ph-tall"], false);
    lib.vpPhone(host(1200), "tall");
    assert.equal(set["ph-tall"], false);
  } finally {
    globalThis.getComputedStyle = before;
  }
});

test("the top bar: each tab has its name, its status and its scene, drawn the same twice", () => {
  const p = panelFor(hass());
  const seen = new Set();
  for (const tab of ["overview", "map", "trips", "consumption", "fuel", "charging", "garage", "maintenance", "lease", "settings"]) {
    const banner = () => p._frame(p._ctx(), [], tab, "").match(/<div class="banner[\s\S]*?(?=<nav)/)[0];
    const html = banner();
    assert.ok(html.includes(`class="htitle">${lib.VP_EN[tab === "overview" ? "title" : `tab_${tab}`]}<`), tab);
    assert.equal(html, banner(), tab);
    assert.doesNotMatch(html, /undefined|NaN|\[object/, tab);
    seen.add(html.match(/vp-bscene[\s\S]*?<\/svg>/)[0]);
    // The Captur is low on range: told on every tab, by the status of the overview and of the fuel tab
    assert.equal(html.includes('class="halert'), !["overview", "fuel"].includes(tab), tab);
  }
  assert.equal(seen.size, 10);
});

test("the top bar draws without a vehicle, a picture or a figure, by day and by night", () => {
  const bare = { vehicles: [], fuel_entities: [], maintenance_entities: [], low_range: 100 };
  const empty = { espace: { id: "espace", name: "<b>Car" } };
  for (const [h, s] of [[hass(), bare], [hass({ states: {}, entities: {}, devices: empty, themes: { darkMode: true } }), { ...bare, vehicles: [{ device_id: "espace" }] }]]) {
    const p = panelFor(h, s);
    for (const tab of ["overview", "map", "trips", "consumption", "fuel", "charging", "garage", "maintenance", "lease", "settings"]) {
      const html = p._frame(p._ctx(), [], tab, "");
      assert.doesNotMatch(html, /undefined|NaN|<b>Car/, tab);
    }
  }
});

test("the top bar follows the garage doors, the charge and an unlocked car", () => {
  const h = structuredClone(hass());
  const set = (id, state, attributes = {}) => (h.states[id] = { entity_id: id, state, attributes });
  set("cover.a", "open");
  set("cover.b", "closed");
  set("binary_sensor.bay", "on");
  set("sensor.co", "3", { unit_of_measurement: "ppm" });
  set("sensor.box_status", "charging");
  h.devices.box = { id: "box", name: "Box" };
  h.entities["sensor.box_status"] = { entity_id: "sensor.box_status", device_id: "box", translation_key: "status" };
  h.states["lock.captur_doors"].state = "unlocked";
  const p = panelFor(h, { ...settings, vehicles: [{ device_id: "espace", door: "cover.a", bay: "binary_sensor.bay", co: "sensor.co", charger_device: "box" }, { device_id: "captur", door: "cover.b" }] });
  const pill = (tab) => p._frame(p._ctx(), [], tab, "").match(/class="pill (\w+)"><span class="dot"><\/span>([^<]*)/)?.slice(1);
  assert.deepEqual(pill("garage"), ["warn", "Espace · Open"]);
  assert.deepEqual(pill("charging"), ["info", "Charging"]);
  assert.match(p._frame(p._ctx(), [], "garage", ""), /Captur · Unlocked/);
  h.states["cover.a"].state = "closed";
  assert.deepEqual(pill("garage"), ["ok", "Closed"]);
  h.states["sensor.co"].state = "80";
  assert.equal(pill("garage")[0], "err");
  h.states["sensor.box_status"].state = "error";
  assert.deepEqual(pill("charging"), ["err", "Fault"]);
});

test("charging: what is left and when it is done, from minutes, hours or the time itself (#55)", () => {
  const h = hass(structuredClone({ states: equipment.states, entities: equipment.entities, devices: equipment.devices }));
  const id = "sensor.city_car_charging_remaining_time";
  const now = Date.parse("2026-01-15T12:00:00Z");
  const p = panelFor(h, equipment.settings);
  const ctx = () => ({ ...p._ctx(), now });
  const at = (ms) => new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(ms);
  const time = (state, attributes, last_updated) => {
    h.states[id] = { entity_id: id, state, attributes, last_updated };
    const c = ctx();
    return lib.vpChargeTime(c, c.vehicles.find((v) => v.id === "city_car"));
  };
  const min = { device_class: "duration", unit_of_measurement: "min" };
  assert.deepEqual(JSON.parse(JSON.stringify(time("38", min))), { left: "38 min left", end: `done at ${at(now + 38 * 60000)}` });
  assert.equal(time("1.5", { unit_of_measurement: "h" }).left, "1 h 30 left");
  assert.equal(time("2700", { unit_of_measurement: "s" }).left, "45 min left");
  assert.equal(time("2026-01-15T13:16:00Z", { device_class: "timestamp" }).left, "1 h 16 left", "Tesla gives the time itself");
  // Read 10 minutes ago: the end does not move with the clock; once past, the reading counts from now
  assert.equal(time("38", min, "2026-01-15T11:50:00Z").left, "28 min left");
  assert.equal(time("38", min, "2026-01-15T11:00:00Z").left, "38 min left");
  for (const state of ["0", "", "unknown", "unavailable"]) assert.equal(time(state, min), null, state);
  time("38", min);
  assert.match(p._body(ctx(), "overview"), /Charging[^<]* · 38 min left · done at \d/);
  assert.match(p._body(ctx(), "charging"), /Charging time<\/span><b class="">38 min left<\/b><span class="m ">done at \d/);
  h.states["binary_sensor.city_car_charging"].state = "off";
  assert.equal(time("38", min), null);
});

test("openings: doors, windows, boot, bonnet, sunroof and alarm of each integration (#55)", () => {
  const make = (list, country) => {
    const h = { states: {}, entities: {}, config: { country } };
    for (const [entity_id, translation_key, state, attributes = {}] of list) {
      h.states[entity_id] = { entity_id, state, attributes };
      h.entities[entity_id] = { entity_id, translation_key, device_id: "car" };
    }
    return lib.vpOpenings(h, Object.values(h.entities));
  };
  const texts = (o) => lib.vpOpenList(o, (k, v) => lib.vpT("en", k, v)).map((x) => x.text);
  const opening = { device_class: "opening" };
  const enumOf = { device_class: "enum", options: ["closed", "intermediate", "open", "invalid"] };
  const bmw = (over = {}) =>
    [
      ["binary_sensor.b_1", "vehicle_cabin_door_row1_driver_isopen", "off", opening],
      ["binary_sensor.b_2", "vehicle_cabin_door_row1_passenger_isopen", "on", opening],
      ["binary_sensor.b_3", "vehicle_cabin_door_row2_passenger_isopen", "unknown", opening],
      ["sensor.b_4", "vehicle_cabin_window_row2_driver_status", "intermediate", enumOf],
      ["sensor.b_5", "vehicle_cabin_window_row1_driver_status", "invalid", enumOf],
      ["sensor.b_6", "vehicle_cabin_door_status", "secured", { options: ["secured", "unlocked"] }],
      ["sensor.b_7", "vehicle_cabin_sunroof_status", "closed", enumOf],
      ["sensor.b_8", "vehicle_cabin_sunroof_overallstatus", "open_tilt", { options: ["open", "open_tilt", "closed"] }],
      ["binary_sensor.b_9", "vehicle_body_trunk_isopen", "off", opening],
      ["binary_sensor.b_10", "vehicle_body_trunk_door_isopen", "on", opening],
      ["binary_sensor.b_11", "vehicle_body_trunk_islocked", "on", { device_class: "lock" }],
      ["binary_sensor.b_12", "vehicle_body_trunk_window_isopen", "on", opening],
      ["binary_sensor.b_13", "vehicle_body_hood_isopen", "off", opening],
      ["sensor.b_14", "vehicle_vehicle_antitheftalarmsystem_alarm_armstatus", "doorstiltcabin", {}],
      ["binary_sensor.b_15", "vehicle_vehicle_antitheftalarmsystem_alarm_ison", "off", {}],
    ].map((e) => (over[e[0]] ? [e[0], e[1], over[e[0]], e[3]] : e));
  const o = make(bmw(), "DE");
  assert.deepEqual([o.door.fl.open, o.door.fr.open, o.door.rr.open, o.window.rl.open, o.window.fl.open, o.bonnet.open], [false, true, null, true, null, false]);
  assert.deepEqual([...texts(o)], ["Door open: front right", "Window open: rear left", "Boot open", "Sunroof open"]);
  assert.equal(o.alarm.state, "on");
  assert.deepEqual([...texts(make(bmw(), "GB"))].slice(0, 2), ["Door open: front left", "Window open: rear right"], "the driver sits on the right");
  assert.equal(make(bmw({ "sensor.b_14": "unarmed" })).alarm.state, "off");
  assert.equal(make(bmw({ "binary_sensor.b_15": "on" })).alarm.state, "ringing");
  assert.equal(make(bmw({ "sensor.b_14": "unavailable" })).alarm, undefined);
  const door = { device_class: "door" };
  const window = { device_class: "window" };
  const at = (list) => {
    const r = make(list);
    return ["door", "window"].flatMap((k) => Object.keys(r[k]).map((p) => `${k} ${p}`)).concat(["boot", "bonnet", "sunroof"].filter((k) => r[k]));
  };
  const four = ["door fl", "door fr", "door rl", "door rr"];
  // Renault, Volvo, Kia and Hyundai, Tesla: every name in its place, and nothing else
  assert.deepEqual(at([["binary_sensor.r1", "driver_door_status", "on", door], ["binary_sensor.r2", "passenger_door_status", "off", door], ["binary_sensor.r3", "rear_left_door_status", "off", door], ["binary_sensor.r4", "rear_right_door_status", "off", door], ["binary_sensor.r5", "hatch_status", "off", door], ["binary_sensor.r6", "lock_status", "off", { device_class: "lock" }]]), [...four, "boot"]);
  assert.deepEqual(at([["binary_sensor.v1", "door_front_left", "on", door], ["binary_sensor.v2", "window_rear_right", "on", window], ["binary_sensor.v3", "tailgate", "off", door], ["binary_sensor.v4", "hood", "off", door], ["binary_sensor.v5", "sunroof", "off", window], ["binary_sensor.v6", "tank_lid", "on", door]]), ["door fl", "window rr", "boot", "bonnet", "sunroof"]);
  assert.deepEqual(at([["binary_sensor.k1", "back_left_door_is_open", "on", door], ["binary_sensor.k2", "front_right_window_is_open", "on", window], ["binary_sensor.k3", "ev_charge_port_door_is_open", "on", door], ["binary_sensor.k4", "back_window_heater_is_on", "on", {}], ["binary_sensor.k5", "front_left_door_is_locked", "on", { device_class: "lock" }]]), ["door rl", "window fr"]);
  assert.deepEqual(at([["binary_sensor.t1", "vehicle_state_pf", "on", door], ["binary_sensor.t2", "vehicle_state_dr", "on", door], ["binary_sensor.t3", "vehicle_state_rp_window", "on", window], ["cover.t4", "vehicle_state_rt", "open", {}], ["cover.t5", "charge_state_charge_port_door_open", "open", {}]]), ["door fr", "door rl", "window rr", "boot"]);
  // Without a key: the entity ID, in English or French
  assert.deepEqual(at([["binary_sensor.clio_porte_avant_gauche", undefined, "on", door], ["binary_sensor.clio_vitre_arriere_droite", undefined, "on", window]]), ["door fl", "window rr"]);
  assert.equal(make([["alarm_control_panel.car", undefined, "armed_away"]]).alarm.state, "on");
});

test("overview: what is open and the alarm, with the car seen from above only then (#55)", () => {
  const h = hass(structuredClone({ states: openings.states, entities: openings.entities, devices }));
  const body = () => {
    const p = panelFor(h, structuredClone(settings));
    return p._body(p._ctx(), "overview");
  };
  const html = body();
  assert.ok(html.includes("Door open: front right</span>") && html.includes("Window open: rear left</span>") && html.includes("Alarm off</span>"));
  assert.equal(html.match(/class="carplan"/g).length, 1);
  assert.match(html, /aria-label="Door open: front right · Window open: rear left"/);
  assert.equal(html.match(/class="door"/g).length, 1);
  assert.equal(html.match(/class="glass open"/g).length, 1);
  for (const id of Object.keys(openings.states)) if (/espace_(door|window)_/.test(id)) h.states[id].state = "off";
  assert.ok(!body().includes('class="carplan"') && !body().includes("Door open"));
});

test("charging: the car plugged in is drawn with its own picture, else the drawn one (#55)", () => {
  const h = hass(structuredClone({ states: equipment.states, entities: equipment.entities, devices: equipment.devices }));
  const set = structuredClone(equipment.settings);
  const mine = set.vehicles.find((v) => v.device_id === "city_car");
  const body = () => panelFor(h, set)._body(panelFor(h, set)._ctx(), "charging");
  const cable = /<path id="c[^"]*" d="([^"]+)"/;
  delete mine.car;
  const drawn = body();
  assert.doesNotMatch(drawn, /<image /);
  mine.image = '/local/my "car".png';
  const own = body();
  assert.match(own, /<image href="\/local\/my &quot;car&quot;\.png"/);
  assert.notEqual(cable.exec(own)[1], cable.exec(drawn)[1], "the cable goes to the picture's rear wing");
  // Not plugged in: the charger alone
  h.states["binary_sensor.city_car_charging"].state = "off";
  h.states["binary_sensor.city_car_plugged_in"].state = "off";
  h.states["sensor.charger_status"].state = "available";
  assert.doesNotMatch(body(), /<image /);
});

test("several chargers: a card each with the car plugged in, the other cars apart", () => {
  const h = hass(structuredClone({ states: chargers.states, entities: chargers.entities, devices: chargers.devices }));
  const p = panelFor(h, structuredClone(chargers.settings));
  const plugs = () => {
    const c = p._ctx();
    return lib.vpPlugs(h, c.chargers, c.vehicles).map((r) => [r.c.name, r.state, r.unknown ? "?" : r.car?.name || null]);
  };
  assert.deepEqual(plugs(), [["Garage", "charging", "City car"], ["Carport", "done", "Captur E-Tech"], ["Driveway", "idle", null]]);
  const html = p._body(p._ctx(), "charging");
  assert.equal(html.match(/data-charger="/g).length, 3);
  assert.match(html, /<b>City car<\/b> <span class="m">· 1 h \d\d left · done at/);
  assert.match(html, /data-act="press" data-id="button.garage_box_pause" data-label="Pause" data-of="Garage">Pause</);
  assert.match(html, /data-act="press" data-id="button.carport_box_unlock"/);
  assert.match(html, /No car plugged in/);
  assert.match(html, /Other cars[\s\S]*Espace E-Tech<\/b> · 41 % · 168 km · Unplugged/);
  assert.match(p._frame(p._ctx(), [], "charging", ""), /Charging · 1\/3[\s\S]*Garage · City car · 64 %/);
  // Two cars plugged in for one charger that has no usual car: nobody knows
  h.states["binary_sensor.ev_espace_plugged_in"].state = "on";
  assert.deepEqual(plugs()[1], ["Carport", "done", "?"]);
  assert.match(p._body(p._ctx(), "charging"), /Unknown car/);
  // The usual one settles it; unplugged, it leaves its place
  p._settings.vehicles[2].charger_device = "carport_box";
  assert.deepEqual(plugs()[1], ["Carport", "done", "Espace E-Tech"]);
  h.states["binary_sensor.ev_espace_plugged_in"].state = "off";
  assert.deepEqual(plugs()[1], ["Carport", "done", "Captur E-Tech"]);
  // A free charger has no car, even its usual one plugged in somewhere else
  h.states["sensor.garage_box_status"].state = "available";
  assert.deepEqual(plugs()[0], ["Garage", "idle", null]);
  // A car plugged in away from home is not on a charger of the house: the other one plugged in is
  h.entities = { ...h.entities, "device_tracker.ev_captur": { entity_id: "device_tracker.ev_captur", device_id: "ev_captur", translation_key: "location", platform: "renault" } };
  h.states["device_tracker.ev_captur"] = { entity_id: "device_tracker.ev_captur", state: "not_home", attributes: {} };
  assert.deepEqual(plugs()[1], ["Carport", "done", "City car"]);
});

test("chargers: by car with a single one, by charger when it has none or two; a charger that tells nothing", () => {
  const h = hass(structuredClone({ states: chargers.states, entities: chargers.entities, devices: chargers.devices }));
  const by = (vehicles, listed = []) => {
    const c = panelFor(h, { ...chargers.settings, vehicles, chargers: listed })._ctx();
    return [c.chargers.map((x) => x.id), lib.vpByCharger(c.chargers, c.vehicles)];
  };
  const city = { device_id: "city_car", charger_device: "garage_box" };
  assert.deepEqual(by([city]), [["garage_box"], false]);
  assert.deepEqual(by([city, { device_id: "ev_captur", charger_device: "garage_box" }]), [["garage_box"], true]);
  assert.deepEqual(by([{ device_id: "city_car" }], [{ device_id: "garage_box" }]), [["garage_box"], true]);
  assert.deepEqual(by([{ device_id: "city_car" }]), [[], false]);
  for (const id of ["status", "power"]) delete h.states[`sensor.garage_box_${id}`];
  const c = panelFor(h, { ...chargers.settings, vehicles: [city] })._ctx();
  assert.deepEqual(lib.vpPlugs(h, c.chargers, c.vehicles).map((r) => [r.state, r.car?.name]).slice(0, 1), [["charging", "City car"]], "as its car says");
  // A device that is gone stays in the settings, and says so
  const gone = panelFor(h, { ...chargers.settings, chargers: [{ device_id: "gone", name: "<b>Old" }, { device_id: "drive_box" }] });
  assert.match(gone._body(gone._ctx(), "charging"), /&lt;b&gt;Old<\/b><span class="tag ">Unavailable/);
});

test("chargers in the settings: added, named, removed, saved", async () => {
  const h = hass(structuredClone({ states: chargers.states, entities: chargers.entities, devices: chargers.devices }));
  h.user = { is_admin: true };
  const sent = [];
  h.callWS = async (msg) => (sent.push(structuredClone(JSON.parse(JSON.stringify(msg)))), { ok: true, settings: p._settings });
  const p = panelFor(h, { ...structuredClone(chargers.settings), chargers: [{ device_id: "drive_box" }] });
  p._render = () => {};
  p._fetchHistory = () => {};
  p._settingsOf = "general";
  const form = () => p._body(p._ctx(), "settings");
  assert.match(form(), /data-charger-name="drive_box"/);
  assert.match(form(), /Usual charger of City car/, "the one of a car is there by itself, and is removed from the car");
  assert.doesNotMatch(form(), /charger-remove" data-id="garage_box"/);
  assert.match(form(), /<option value="carport_box">/);
  assert.doesNotMatch(form(), /<option value="(city_car|drive_box)">/, "neither a car nor one already there");
  p._onInput({ type: "change", composedPath: () => [{ dataset: { chargerAdd: "" }, value: "carport_box" }] });
  p._onInput({ type: "change", composedPath: () => [{ dataset: { chargerName: "carport_box" }, value: "Under the carport" }] });
  p._onInput({ type: "change", composedPath: () => [{ dataset: { chargerName: "garage_box" }, value: "Garage left" }] });
  p._act({ dataset: { act: "charger-remove", id: "drive_box" } });
  assert.match(form(), /value="Under the carport"/);
  await p._save();
  assert.deepEqual(sent.at(-1).chargers, [{ device_id: "carport_box", name: "Under the carport" }, { device_id: "garage_box", name: "Garage left" }]);
});

test("the charging power comes from the home charger when the car gives none, never from its limit", () => {
  const h = hass(structuredClone({ states: equipment.states, entities: equipment.entities, devices: equipment.devices }));
  const id = "sensor.charger_max_power";
  h.entities = { [id]: { entity_id: id, device_id: "home_charger", translation_key: "max_power" }, ...h.entities };
  h.states[id] = { entity_id: id, state: "22", attributes: { device_class: "power", unit_of_measurement: "kW" } };
  const p = panelFor(h, equipment.settings);
  const sub = () => p._frame(p._ctx(), [], "charging", "").match(/class="hsub">([^<]*)/)[1];
  assert.match(sub(), /^City car · 64 % · 7\.4 kW · 1 h 20 left · done at \d/);
  h.states["sensor.charger_power"].state = "unavailable";
  assert.doesNotMatch(sub(), /kW/);
});

test("the pictures of the charging and garage tabs are of the night in the dark theme", () => {
  for (const darkMode of [true, false]) {
    const p = panelFor(hass({ ...equipment, themes: { darkMode } }), equipment.settings);
    for (const tab of ["charging", "garage"]) assert.equal(p._body(p._ctx(), tab).includes('class="illustration night"'), darkMode, tab);
  }
});

const mapCtx = (over = {}) => ({ lang: "en", now: NOW, t: (k, vars) => lib.vpT(null, k, vars), ...over });
const mapFuels = [{ key: "e10", name: "SP95-E10" }, { key: "gazole", name: "Gazole" }];

test("the stations map: stations out of every fuel hidden, the fuel of a pin, the best price", () => {
  const out = { station_id: 9, station_name: "Out", latitude: 48, longitude: -1, fuels: { e10: { available: false, rupture: "temporaire" } } };
  const { stations } = lib.vpFuelData(hass());
  const data = { fuels: mapFuels, stations: [...stations, out, { ...out, station_id: 10, latitude: null }] };
  assert.deepEqual([lib.vpOnMap(data).shown.length, lib.vpOnMap(data).hidden, lib.vpOnMap(data, true).shown.length], [4, 1, 5]);
  assert.deepEqual(lib.vpLowest(stations, mapFuels), { e10: 1.739, gazole: 1.689 });
  assert.equal(lib.vpPinFuel(stations[0], mapFuels).key, "gazole");
  assert.equal(lib.vpPinFuel(stations[0], mapFuels, mapFuels[0]).price, 1.739);
  const said = { fuels: mapFuels, best: lib.vpLowest(stations, mapFuels), count: 4 };
  assert.match(lib.vpStationPin(mapCtx(), stations[0], said), /class="fpin best".*brands\/leclerc\.png.*1\.689 €/);
  assert.match(lib.vpStationPin(mapCtx(), stations[3], { ...said, picked: mapFuels[0] }), /class="fpin out".*Out of stock/);
  assert.match(lib.vpStationPin(mapCtx(), stations[2], { ...said, picked: mapFuels[1] }), /class="fpin none".*—/);
  // A lone station is not the best one
  assert.doesNotMatch(lib.vpStationPin(mapCtx(), stations[0], { ...said, count: 1 }), /fpin best/);
});

test("the stations map: logos from the brand, then the name, then the web over https only", () => {
  const file = (s) => lib.vpStationLogo(s)?.src.split("/").at(-1);
  assert.equal(file({ brand: "Total Access" }), "total_access.png");
  assert.equal(file({ brand: "TotalEnergies" }), "totalenergies.png");
  assert.equal(file({ station_name: "Intermarché Cesson" }), "intermarche.png");
  assert.equal(file({ brand: "Super U" }), "hyper_u.png");
  assert.equal(lib.vpStationLogo({ brand: "Unknown", logo: "https://x.test/a.png" }).src, "https://x.test/a.png");
  assert.equal(lib.vpStationLogo({ brand: "Unknown", logo: "javascript:alert(1)" }), null);
});

test("the logos of the stations outside France come with the panel, without Carburants France", () => {
  const folder = new URL("../custom_components/vehicle_panel/frontend/brands/", import.meta.url);
  const src = (brand, station_name) => lib.vpStationLogo({ brand, station_name, logos: false })?.src;
  const names = {
    Agip: "agip", ARAL: "aral", AVIA: "avia", BP: "bp", "Circle K": "circle_k", ELF: "elf", ENI: "eni", Enilive: "eni", ESSO: "esso", Gulf: "gulf", HEM: "hem", Hoyer: "hoyer",
    Aramco: "aramco", ARCO: "arco", CALTEX: "caltex", Chevron: "chevron", FINA: "fina", Mobil: "mobil", PEMEX: "pemex", Repsol: "repsol", TEXACO: "texaco",
    JET: "jet", "OIL!": "oil", OMV: "omv", Q1: "q1", Shell: "shell", star: "star", ORLEN: "star", Tamoil: "tamoil", TotalEnergies: "totalenergies", TOTAL: "totalenergies", Westfalen: "westfalen",
  };
  for (const [brand, file] of Object.entries(names)) {
    assert.equal(src(brand), `/vehicle_panel/brands/${file}.png`, brand);
    assert.ok(existsSync(new URL(`${file}.png`, folder)), file);
  }
  assert.deepEqual(readdirSync(folder).sort(), [...new Set(Object.values(names))].map((f) => `${f}.png`).sort());
  assert.equal(src("", "Aral Tankstelle"), "/vehicle_panel/brands/aral.png");
  // Whole words only: these are not stations of Fina, Mobil, Arco nor Shell
  for (const name of ["Final Stop Garage", "Mobile Home Park", "Arcola Village", "Shellharbour Fuel"]) assert.equal(src("", name), undefined, name);
  assert.equal(src("Independent", "Texaco Mill Road"), "/vehicle_panel/brands/texaco.png");
  assert.equal(src("", "Circle K Dublin"), "/vehicle_panel/brands/circle_k.png");
  assert.equal(src("", "E.Leclerc Rennes"), undefined);
  assert.equal(lib.vpStationLogo({ station_name: "E.Leclerc Rennes" }).src, "/carburants_france_static/brands/leclerc.png");
  // A town is not a brand, and nothing is asked to Carburants France nor to the web
  assert.equal(src("", "Starnberger Tankstelle"), undefined);
  assert.equal(src("Leclerc"), undefined);
  assert.equal(lib.vpStationLogo({ brand: "Unknown", logo: "https://x.test/a.png", logos: false }), null);
});

test("the stations map: opening at the station's time, past midnight, pay at pump, another day", () => {
  const at = (iso, s) => lib.vpOpeningText(mapCtx(), lib.vpOpen(s, Date.parse(iso)));
  const day = (d, ...ranges) => ({ day: d, closed: false, ranges });
  // Thursday 26 November 2026, 18:30 in Paris
  const hours = [day(4, ["07:00", "21:00"])];
  assert.deepEqual(at("2026-11-26T17:30:00Z", { hours }), { key: "open", text: "Open · closes 21:00" });
  assert.equal(at("2026-11-26T20:30:00Z", { hours }).key, "closed");
  assert.equal(at("2026-11-26T20:30:00Z", { hours, automate_24_24: true }).text, "24/7 pay at pump");
  assert.equal(at("2026-11-26T03:30:00Z", { hours, postcode: "97400" }).text, "Open · closes 21:00");
  assert.equal(at("2026-11-26T04:30:00Z", { hours }).text, "Closed · opens 07:00");
  assert.equal(at("2026-11-27T00:30:00Z", { hours: [day(4, ["22:00", "02:00"])] }).text, "Open · closes 02:00");
  assert.equal(at("2026-11-26T20:30:00Z", { hours: [day(1, ["08:00", "12:00"])] }).text, "Closed · opens Mon at 08:00");
  assert.equal(at("2026-11-26T20:30:00Z", { hours: [1, 2, 3, 4, 5, 6, 7].map((d) => day(d, ["00:00", "23:59"])) }).text, "Open 24/7");
  assert.equal(at("2026-11-26T20:30:00Z", {}), null);
});

test("the stations map: details escaped, prices with their age, and the card of the Fuel tab", () => {
  const s = { station_id: 1, station_name: "<b>A</b>", brand: "Avia", address: "1 rue <i>", city: "SAINT-MALO", distance: 2.14, latitude: 48.1, longitude: -1.6, followed: true, fuels: { e10: { available: true, price: 1.7, updated: new Date(NOW - 7200000).toISOString() }, gazole: { available: false, rupture: "temporaire" } } };
  const html = lib.vpStationPopup(mapCtx(), s, { fuels: mapFuels, best: { e10: 1.7 }, count: 2, searched: true });
  assert.doesNotMatch(html, /<b>A|<i>,/);
  for (const text of ["&lt;b&gt;A", "Saint-Malo · 2.1 km", "1.700 €", "2 hours ago", "Out of stock", "Followed station", "destination=48.100000,-1.600000"]) assert.ok(html.includes(text), text);
  const p = panelFor(hass());
  const tab = p._body(p._ctx(), "fuel");
  assert.match(tab, /Stations map.*Stations: 4/s);
  assert.match(tab, /class="vp-map stations"/);
  assert.match(tab, /data-mfuel="gazole"/);
  p._stationsMap = { results: { mode: "city", query: "renn", place: "Rennes", stations: [], fuels: [] } };
  assert.match(p._body(p._ctx(), "fuel"), /Stations: Rennes.*No station found/s);
  // Without Carburants France, no map; installed without a station followed, the map for its search
  const none = { ...hass(), entities: {} };
  assert.doesNotMatch(panelFor(none)._body(panelFor(none)._ctx(), "fuel"), /vp-map/);
  const bare = panelFor({ ...none, config: { components: ["carburants_france"] } });
  assert.match(bare._body(bare._ctx(), "fuel"), /vp-map stations/);
});

// The map without its drawing: what a search asks, shows and leaves behind
const searchMap = (callWS, extra = {}) => {
  const map = Object.create(lib.VpStationsMap.prototype);
  const h = { ...hass(), callWS, ...extra };
  return Object.assign(map, { seq: 0, radius: 5, map: {}, renders: 0, input: { value: "" }, clear: {}, radii: { value: "5" }, ctx: mapCtx({ hass: h }), panel: { _render: () => map.renders++ } });
};
const answer = (place, more = {}) => ({ place, stations: [], fuels: mapFuels, ...more });

test("the stations map: a town searched after a pause, only the last answer shown", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const asked = [];
  const map = searchMap((msg) => new Promise((resolve) => asked.push({ msg, resolve })));
  for (const text of ["r", "re", "ren"]) {
    map.input.value = text;
    map._typed();
    t.mock.timers.tick(300);
  }
  t.mock.timers.tick(600);
  assert.deepEqual(asked.map((a) => a.msg), [{ type: "carburants_france/search", query: "ren", fuels: ["e10", "gazole"] }]);
  const second = map._town("brest");
  asked[1].resolve(answer("Brest"));
  await second;
  asked[0].resolve(answer("Rennes"));
  await Promise.resolve();
  assert.equal(map.results.place, "Brest");
  // Left while a search runs: its answer is ignored
  const third = map._town("nantes");
  map.input.value = "";
  map._typed();
  asked[2].resolve(answer("Nantes"));
  await third;
  assert.deepEqual([map.results, map.busy], [null, null]);
});

test("the stations map: a search that fails shows no other town, and its message goes with the field", async () => {
  let fail = false;
  const map = searchMap(async (msg) => {
    if (fail) throw new Error("API down");
    return answer(msg.query);
  });
  await map._town("rennes");
  fail = true;
  await map._town("brest");
  assert.deepEqual([map.results, map.error, map.busy], [null, "API down", null]);
  map._clearTown();
  assert.equal(map.error, null);
});

test("the stations map: around home without a position, a radius that fails goes back to the one shown", async () => {
  let fail = false;
  const asked = [];
  const map = searchMap(async (msg) => {
    asked.push(msg);
    if (fail) throw new Error("API down");
    return answer(null);
  });
  await map._toggleNear();
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual([asked[0].latitude, asked[0].radius, map.results.mode, map.results.home], [48.0965, 5, "near", true]);
  fail = true;
  map.radius = 20;
  await map._around();
  assert.deepEqual([asked[1].radius, map.radius, map.radii.value, map.results.radius, map.error], [20, 5, 5, 5, "API down"]);
  await map._toggleNear();
  assert.deepEqual([map.results, map.error, map.position], [null, null, null]);
});

test("the stations map: the user's person before home, no position at all", async () => {
  const person = { entity_id: "person.a", attributes: { user_id: "u", latitude: 47, longitude: -2 } };
  const near = (over) => searchMap(null, over)._locate();
  assert.deepEqual(await near({ user: { id: "u" }, states: { ...states, "person.a": person } }), { latitude: 47, longitude: -2, home: false });
  assert.equal((await near({ user: { id: "x" }, states: { ...states, "person.a": person } })).home, true);
  const map = searchMap(null, { states: {} });
  await map._toggleNear();
  assert.deepEqual([map.error, map.busy], ["Position unavailable.", null]);
});

test("the Fuel tab: a list cut short is said, brand logos in the list, open past midnight counted as open", () => {
  const p = panelFor(hass());
  p._stationsMap = { results: { mode: "near", radius: 50, stations: [{}, {}], fuels: [], truncated: true } };
  const tab = p._body(p._ctx(), "fuel");
  assert.match(tab, /Too many stations: the first 2 are shown\./);
  assert.match(tab, /<img class="logo " src="\/carburants_france_static\/brands\/leclerc\.png"/);
  const night = { hours: [{ day: 4, closed: false, ranges: [["22:00", "02:00"]] }] };
  for (const iso of ["2026-11-26T22:30:00Z", "2026-11-27T00:30:00Z"]) assert.deepEqual(lib.vpOpen(night, Date.parse(iso)), { open: true, closes: "02:00" });
  assert.equal(lib.vpOpen(night, Date.parse("2026-11-27T01:30:00Z")).open, false);
});

test("the maps: a trackpad pinch zooms around the pointer and leaves the plain wheel alone", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const frames = [];
  globalThis.requestAnimationFrame = (run) => frames.push(run);
  globalThis.cancelAnimationFrame = () => {};
  t.after(() => {
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });
  const point = { subtract: () => point, divideBy: () => point };
  const calls = [];
  const map = {
    options: { zoomSnap: 0.25 }, getZoom: () => 13, getMinZoom: () => 0, getMaxZoom: () => 14, _limitZoom: (z) => Math.round(z * 4) / 4,
    _stop() {}, mouseEventToContainerPoint: () => point, containerPointToLatLng: () => point, getSize: () => point, project: () => point, unproject: () => point,
    _moveStart: () => calls.push("start"), _move: (_c, z) => calls.push(z), _animateZoom: (_c, z) => calls.push(["end", z]),
  };
  const heard = {};
  const cars = Object.assign(Object.create(lib.VpStationsMap.prototype), { map, el: { addEventListener: (type, run) => (heard[type] = run) } });
  cars._listenPinch();
  const event = (more) => ({ prevented: false, preventDefault() { this.prevented = true; }, stopPropagation() {}, ...more });
  const plain = event({ deltaY: -10 });
  heard.wheel(plain);
  assert.deepEqual([plain.prevented, calls.length], [false, 0]);
  const pinch = event({ deltaY: -20, deltaMode: 0, ctrlKey: true });
  heard.wheel(pinch);
  frames.shift()();
  t.mock.timers.tick(200);
  assert.deepEqual([pinch.prevented, calls], [true, ["start", 13.3, ["end", 13.25]]]);
  // Safari's own events, up to the last zoom level
  calls.length = 0;
  heard.gesturestart(event());
  heard.gesturechange(event({ scale: 8 }));
  heard.gestureend(event());
  assert.deepEqual(calls, ["start", ["end", 14]]);
});

test("2.7: a vehicle's picture is its integration's until another one is chosen", () => {
  const h = hass();
  const of = (cfg) => lib.vpVehiclePicture(h, lib.vpVehicle(h, { device_id: "espace", ...cfg }));
  assert.equal(of({}), h.states["sensor.espace_picture"].attributes.entity_picture);
  assert.equal(of({ car: "renault-clio" }), `${lib.VP_CATALOGUE}cars/renault-clio.svg`);
  assert.equal(of({ car: "renault-clio", image: "/local/a.png" }), "/local/a.png");
  assert.equal(of({ car: "../x" }), of({}), "only a plain id");
  assert.equal(lib.vpPaint("#1E3F6D"), "1e3f6d");
  assert.equal(lib.vpPaint('red"'), null);
});

test("2.7: a repainted drawing is fetched once; without internet access the integration's picture comes back", async () => {
  const h = hass();
  const saved = [globalThis.fetch, URL.createObjectURL];
  const asked = [];
  const of = (cfg) => lib.vpVehiclePicture(h, lib.vpVehicle(h, { device_id: "espace", ...cfg }));
  const settle = () => new Promise((resolve) => { setImmediate(resolve); });
  try {
    URL.createObjectURL = () => "blob:car";
    globalThis.fetch = async (url) => { asked.push(url); return { ok: true, text: async () => '<svg data-paint="a1a5ab"/>' }; };
    assert.equal(of({ car: "renault-clio", paint: "#ff0000" }), null);
    of({ car: "renault-clio", paint: "#ff0000" });
    await settle();
    assert.equal(of({ car: "renault-clio", paint: "#ff0000" }), "blob:car");
    assert.equal(asked.length, 1);
    globalThis.fetch = async () => { throw new Error("offline"); };
    assert.equal(of({ car: "renault-zoe", paint: "#ff0000" }), null);
    await settle();
    assert.equal(of({ car: "renault-zoe", paint: "#ff0000" }), of({}));
  } finally {
    [globalThis.fetch, URL.createObjectURL] = saved;
    lib.vpDrawings.clear();
  }
});

test("2.7.1: the integration's picture stays while a drawing is asked again, and a drawing in its own paint falls back too", async () => {
  const h = hass();
  const saved = [globalThis.fetch, URL.createObjectURL, globalThis.setTimeout, globalThis.Image];
  const later = [];
  let online = false;
  let drawn = 0;
  const listener = () => { drawn += 1; };
  const of = (cfg) => lib.vpVehiclePicture(h, lib.vpVehicle(h, { device_id: "espace", ...cfg }));
  const settle = () => new Promise((resolve) => { setImmediate(resolve); });
  try {
    lib.vpDrawingListeners.add(listener);
    URL.createObjectURL = () => "blob:car";
    globalThis.setTimeout = (fn, ms) => later.push({ fn, ms });
    globalThis.fetch = async () => { if (!online) throw new Error("offline"); return { ok: true, text: async () => '<svg data-paint="a1a5ab"/>' }; };
    globalThis.Image = class { set src(url) { (online ? Promise.resolve(url) : Promise.reject(new Error("offline"))).then(() => this.onload(), () => this.onerror()); } };
    const own = { car: "renault-clio" };
    const file = of(own);
    assert.equal(lib.vpCarFailed("/local/car.png"), false);
    assert.equal(lib.vpCarFailed(file), true);
    assert.equal(lib.vpCarFailed(file), true, "shown at several places, asked once");
    for (const cfg of [own, { car: "renault-clio", paint: "#ff0000" }]) {
      of(cfg);
      await settle();
      const before = drawn;
      for (const ms of [2000, 5000]) {
        assert.equal(later.length, 1);
        const retry = later.pop();
        assert.equal(retry.ms, ms);
        retry.fn();
        assert.equal(of(cfg), of({}), "no empty place while it is asked again");
        await settle();
      }
      assert.equal(drawn, before, "nothing changed: not drawn again");
      online = true;
      later.pop().fn();
      await settle();
      assert.equal(drawn, before + 1);
      assert.equal(of(cfg), cfg.paint ? "blob:car" : file);
      online = false;
    }
  } finally {
    [globalThis.fetch, URL.createObjectURL, globalThis.setTimeout, globalThis.Image] = saved;
    lib.vpDrawingListeners.delete(listener);
    lib.vpDrawings.clear();
  }
});

test("2.7: the drawing's tones follow the paint", () => {
  assert.equal(lib.vpInPaint('<svg data-paint="646464" data-tones="1,0 0.5,0"><a b="#646464" c="#323232" d="#707070"/></svg>', "c80000"),
    '<svg data-paint="646464" data-tones="1,0 0.5,0"><a b="#c80000" c="#640000" d="#707070"/></svg>');
});

test("2.7: the Settings tab shows one vehicle at a time; a picture is saved with the rest, and can be removed", async () => {
  const sent = [];
  const cars = { ...settings, vehicles: settings.vehicles.map((v) => ({ ...v, image: "/local/old.png" })) };
  const p = panelFor(hass({ user: { is_admin: true }, callWS: async (m) => { sent.push(m); return { ok: true, settings: cars }; } }), cars);
  p.attachShadow({ mode: "open" });
  assert.match(p._body(p._ctx(), "settings"), /<vehicle-panel-picture data-vehicle="espace">/);
  p._settingsOf = "captur";
  const html = p._body(p._ctx(), "settings");
  assert.match(html, /<vehicle-panel-picture data-vehicle="captur">/);
  assert.doesNotMatch(html, /data-g="low_range"/);
  p._settingsOf = "general";
  assert.match(p._body(p._ctx(), "settings"), /data-g="low_range"/);
  p._onPicture("captur", { car: "renault-captur", paint: "#be1f2c" });
  p._onPicture("espace", {});
  p._historyAt = Date.now();
  await p._save();
  const [espace, captur] = sent.find((m) => m.type === "vehicle_panel/update_settings").vehicles;
  assert.ok(!("image" in espace) && !("car" in espace));
  assert.deepEqual([captur.car, captur.paint, captur.image], ["renault-captur", "#be1f2c", undefined]);
  assert.equal(captur.plate, "ft208qm");
});

test("the period picked changes the chart of the trips and its title, not only the list (#52)", () => {
  const p = panelFor(hass({ user: { is_admin: true } }));
  const now = Date.now;
  Date.now = () => NOW;
  try {
    const midnight = (n) => new Date(new Date(NOW).setHours(0, 0, 0, 0) - n * 86400000).getTime();
    p._days = { "sensor.espace_mileage": Array.from({ length: 30 }, (_, i) => ({ start: midnight(29 - i), change: 10 })) };
    const tile = (period) => {
      p._period = period;
      return p._body(p._ctx(), "trips").split('<div class="c">')[1];
    };
    const bars = (html) => (/<div class="chart">(.*?)<\/div><div class="axis">/s.exec(html)[1].match(/style="height/g) || []).length;
    const title = (html) => /<\/b><span>([^<]*)/.exec(html)[1];
    assert.deepEqual([undefined, 7, 30, 0].map((x) => title(tile(x))), ["Last 7 days", "Last 7 days", "Last 30 days", "12 months"]);
    assert.deepEqual([7, 30, 0].map((x) => bars(tile(x))), [7, 30, 12]);
    assert.ok(tile(0).includes(`${lib.vpFmt(14654, "en")} km`), "the total of the 12 months");
  } finally {
    Date.now = now;
  }
});

test("30 days: the statistics of each day, the last 7 days from the history when it has them", () => {
  const day = (n) => new Date(new Date(NOW).setHours(0, 0, 0, 0) - n * 86400000).getTime();
  const rows = [{ start: day(20), change: 42 }, { start: day(0), change: 1 }, { start: day(3), change: -5 }];
  const days = lib.vpDaily30(history["sensor.espace_mileage"], rows, NOW);
  assert.equal(days.length, 30);
  assert.equal(days[9].km, 42);
  assert.equal(days[8].km, null);
  assert.equal(days[29].km, lib.vpDaily(history["sensor.espace_mileage"], 7, NOW)[6].km);
});

test("where a trip started and ended: the zones of the tracker, or the places its integration filed (#47)", () => {
  const v = vehicle("espace");
  const id = v.ent.location;
  const start = "2026-11-26T08:00:00Z";
  const s = Date.parse(start) / 1000;
  const ctx = (extra) => ({ hass: hass(), t: (k) => lib.vpT(null, k), now: NOW, ...extra });
  const trip = { start, end: "2026-11-26T08:20:00Z", vehicle: v };
  const route = (rows, tr = trip) => lib.vpTripPlaces(ctx({ tracks: { [id]: rows } }), tr).route;
  assert.deepEqual(route([{ s: "home", lu: s - 9000 }, { s: "not_home", lu: s + 60 }, { s: "Office", lu: s + 1190 }]), ["Home", "Office"]);
  // The tracker left the zone just before the mileage moved, and came in late
  assert.deepEqual(route([{ s: "home", lu: s - 9000 }, { s: "not_home", lu: s - 120 }, { s: "Office", lu: s + 1500 }]), ["Home", "Office"]);
  assert.deepEqual(route([{ s: "home", lu: s - 9000 }, { s: "not_home", lu: s + 60 }]), ["Home", "Away"]);
  assert.deepEqual(route([{ s: "home", lu: s - 9000 }, { s: "not_home", lu: s + 60 }], { ...trip, end: null }), ["Home", "…"]);
  assert.equal(route([{ s: "not_home", lu: s - 9000 }]), null);
  assert.equal(route([]), null);
  // BavarianData: two of its trips in one of the panel's, "Unknown" left out
  const filed = lib.vpFiledTrips([
    { start: "2026-11-26T08:12:00Z", end: "2026-11-26T08:19:00Z", start_place: { label: "Shop" }, end_place: { label: "Main Street, Town" } },
    { start: "2026-11-26T07:59:00Z", end: "2026-11-26T08:10:00Z", start_place: { label: "Home" }, end_place: { label: "Shop" }, consumption_kwh_per_100km: 20.5 },
    { start: "2026-11-26T12:00:00Z", end: "2026-11-26T12:00:00Z", start_place: null, end_place: { label: "Unknown" } },
    { start: "2026-11-26T13:00:00Z", end: null },
  ]);
  assert.equal(filed.length, 3);
  const places = (tr) => lib.vpTripPlaces(ctx({ places: { espace: filed } }), tr);
  assert.deepEqual(places(trip), { route: ["Home", "Main Street, Town"], energy: null });
  assert.equal(places({ ...trip, end: "2026-11-26T08:11:00Z" }).energy, 20.5);
  // Hidden with the trips or the location
  assert.equal(lib.vpTripPlaces(ctx({ places: { espace: filed }, hideTrips: true }), trip), null);
  assert.equal(lib.vpTripPlaces(ctx({ places: { espace: filed } }), { ...trip, vehicle: { ...v, ent: { ...v.ent, location: undefined } } }), null);
});

test("the places are asked to BavarianData for its cars, to the recorder for the others, and escaped", async () => {
  const asked = [];
  const bmw = { ...entities, "sensor.espace_bmw": { entity_id: "sensor.espace_bmw", device_id: "espace", platform: "bavariandata" } };
  const trip = states["sensor.espace_consumption"].attributes.trips[0];
  const callWS = async (m) => {
    asked.push(m);
    if (m.type !== "call_service") return {};
    return { response: { trips: [{ start: trip.start, end: trip.end, start_place: { label: "<b>Home" }, end_place: { label: "Main Street" } }] } };
  };
  const h = hass({ user: { is_admin: true }, callWS, services: { bavariandata: { get_trips: {} } } });
  const p = panelFor({ ...h, entities: bmw });
  p._historyAt = 0;
  await p._fetchHistory();
  const trackers = asked.filter((m) => m.type === "history/history_during_period").flatMap((m) => m.entity_ids).filter((x) => x.startsWith("device_tracker."));
  assert.deepEqual(trackers, ["device_tracker.captur_location"]);
  assert.deepEqual(asked.filter((m) => m.type === "call_service").map((m) => [m.service, m.service_data.device_id, m.return_response]), [["get_trips", "espace", true]]);
  p._period = 0;
  const html = p._body(p._ctx(), "trips");
  assert.ok(html.includes("&lt;b&gt;Home → Main Street"));
  asked.length = 0;
  const user = panelFor({ ...h, user: { is_admin: false } }, { ...settings, location_admins_only: true });
  user._historyAt = 0;
  await user._fetchHistory();
  assert.ok(!JSON.stringify(asked).includes("device_tracker.") && !asked.some((m) => m.type === "call_service"), "nothing asked when the location is hidden");
});

test("VW Group: the engine oil, the AdBlue and the last fill-up are not the fuel in the tank (juju35/ha-vehicle-card#145)", () => {
  const litres = { unit_of_measurement: "L", device_class: "volume_storage", state_class: "measurement" };
  const make = (list) => {
    const hass = {
      states: Object.fromEntries(list.map(([entity_id, , state, attributes]) => [entity_id, { entity_id, state: String(state), attributes }])),
      entities: Object.fromEntries(list.map(([entity_id, translation_key]) => [entity_id, { entity_id, translation_key, device_id: "seat", platform: "vag_connect" }])),
      devices: { seat: { id: "seat", name: "Leon", manufacturer: "SEAT" } }, language: "en",
    };
    return [hass, lib.vpVehicle(hass, { device_id: "seat", tank_l: 50 })];
  };
  const others = [
    ["sensor.leon_niveau_d_huile", "oil_level_liters", 1, litres],
    ["sensor.leon_adblue", undefined, 9, litres],
    ["sensor.leon_olstand", undefined, 1, litres],
    ["sensor.leon_last_refuel_quantity", "last_refuel_quantity", 38, { unit_of_measurement: "L" }],
  ];
  // The fuel level away for a while: the oil does not take its place
  const [hass, car] = make([...others, ["sensor.leon_fuel_level", "fuel_level", "unavailable", { unit_of_measurement: "%" }]]);
  assert.equal(car.ent.fuel_quantity, undefined);
  assert.equal(lib.vpLevel(hass, car), null);
  // Any other volume is still found, whatever its name
  const [h2, v2] = make([...others, ["sensor.leon_reservoir", undefined, 25, litres]]);
  assert.deepEqual(lib.vpLevel(h2, v2), { kind: "fuel", pct: 50 });
});

test("BavarianData: fuel, ranges, battery, cable, charging and lock of a BMW plug-in hybrid; entities picked by hand (#48)", () => {
  const list = [
    ["sensor.b_obfcm_fuel", "vehicle_drivetrain_fuelsystem_consumptionoverlifetime_overall_fuel", 640, { device_class: "volume", state_class: "total_increasing", unit_of_measurement: "L" }],
    ["sensor.b_obfcm_km", "vehicle_drivetrain_fuelsystem_consumptionoverlifetime_overall_referencedistance", 9000, { device_class: "distance", state_class: "total_increasing", unit_of_measurement: "km" }],
    ["sensor.b_12v", "vehicle_electricalsystem_battery_stateofcharge", 90, { device_class: "battery", unit_of_measurement: "%" }],
    ["sensor.b_tankfullstand_in", "vehicle_drivetrain_fuelsystem_level", 81, { unit_of_measurement: "%" }],
    ["sensor.b_tank", "vehicle_drivetrain_fuelsystem_remainingfuel", 48, { device_class: "volume_storage", unit_of_measurement: "L" }],
    ["sensor.b_range", "vehicle_drivetrain_lastremainingrange", 615, { device_class: "distance", unit_of_measurement: "km" }],
    ["sensor.b_ev", "vehicle_drivetrain_electricengine_kombiremainingelectricrange", 15, { device_class: "distance", unit_of_measurement: "km" }],
    ["sensor.b_soc", "vehicle_drivetrain_batterymanagement_header", 22, { device_class: "battery", unit_of_measurement: "%" }],
    ["sensor.b_km", "vehicle_vehicle_travelleddistance", 12924, { device_class: "distance", state_class: "total_increasing", unit_of_measurement: "km" }],
    ["sensor.b_doors", "vehicle_cabin_door_status", "secured", {}],
    ["sensor.b_charging", "vehicle_drivetrain_electricengine_charging_status", "nocharging", {}],
    ["binary_sensor.b_trunk", "vehicle_body_trunk_islocked", "on", { device_class: "lock" }],
    ["binary_sensor.b_cable", "charging_cable", "off", { device_class: "plug" }],
    ["device_tracker.b", "car", "home", {}],
    ["sensor.b_hr", "vehicle_chassis_axle_row2_wheel_right_tire_pressure", 240, { device_class: "pressure", unit_of_measurement: "kPa" }],
    ["sensor.b_vl", "vehicle_chassis_axle_row1_wheel_left_tire_pressure", 230, { device_class: "pressure", unit_of_measurement: "kPa" }],
    ["sensor.b_vl_soll", "vehicle_chassis_axle_row1_wheel_left_tire_pressuretarget", 250, { device_class: "pressure", unit_of_measurement: "kPa" }],
  ];
  const st = Object.fromEntries(list.map(([entity_id, , state, attributes]) => [entity_id, { entity_id, state: String(state), attributes }]));
  const reg = Object.fromEntries(list.map(([entity_id, translation_key]) => [entity_id, { entity_id, translation_key, device_id: "bmw", platform: "bavariandata" }]));
  const make = (over = {}, cfg = {}) => {
    const h = { states: { ...st, ...over }, entities: reg, devices: { bmw: { id: "bmw", name: "BMW 530e", manufacturer: "BMW" } }, language: "en" };
    return [h, lib.vpVehicle(h, { device_id: "bmw", tank_l: 60, ...cfg })];
  };
  const [h, v] = make();
  assert.deepEqual(lib.vpLevel(h, v), { kind: "fuel", pct: 81 });
  assert.equal(v.ent.fuel_quantity, "sensor.b_tank");
  assert.equal(v.ent.mileage, "sensor.b_km");
  assert.equal(v.ent.battery_level, "sensor.b_soc");
  assert.equal(lib.vpRange(h, v), 615, "the battery's range is not counted twice");
  assert.equal(lib.vpLocked(h, v), true, "the doors, not the tailgate");
  assert.equal(lib.vpIsCharging(h, v), false);
  assert.deepEqual(v.tyres.map((x) => [x.id, x.pos]), [["sensor.b_vl", 0], ["sensor.b_hr", 3]]);
  const [h2, v2] = make({ "sensor.b_charging": { ...st["sensor.b_charging"], state: "chargingactive" }, "sensor.b_doors": { ...st["sensor.b_doors"], state: "selectivelocked" } });
  assert.equal(lib.vpIsCharging(h2, v2), true);
  assert.equal(lib.vpLocked(h2, v2), false);
  // Without the level nor the litres, the counter is no level
  const rest = Object.fromEntries(Object.entries(reg).filter(([id]) => !["sensor.b_tank", "sensor.b_tankfullstand_in"].includes(id)));
  assert.equal(lib.vpVehicle({ ...h, entities: rest }, { device_id: "bmw" }).ent.fuel_quantity, undefined);
  const electric = Object.fromEntries(Object.entries(rest).filter(([id]) => id !== "sensor.b_ev"));
  const he = { ...h, entities: electric };
  const ve = lib.vpVehicle(he, { device_id: "bmw" });
  assert.equal(lib.vpRange(he, ve), 615, "without fuel, the total is the battery's");
  // The fuel level unavailable for a while: the range stays the whole one
  const [hu, vu] = make({ "sensor.b_tankfullstand_in": { ...st["sensor.b_tankfullstand_in"], state: "unavailable" }, "sensor.b_tank": { ...st["sensor.b_tank"], state: "unavailable" } });
  assert.equal(lib.vpRange(hu, vu), 615);
  // A total picked by hand wins over a fuel range found, not over one picked
  const found = { ...h, entities: { ...reg, "sensor.b_wrong": { entity_id: "sensor.b_wrong", translation_key: "fuel_range", device_id: "bmw" } }, states: { ...st, "sensor.b_wrong": { ...st["sensor.b_range"], entity_id: "sensor.b_wrong" } } };
  assert.equal(lib.vpRange(found, lib.vpVehicle(found, { device_id: "bmw", ent_total_range: "sensor.b_range" })), 615);
  assert.equal(lib.vpRange(found, lib.vpVehicle(found, { device_id: "bmw", ent_total_range: "sensor.b_range", ent_fuel_range: "sensor.b_wrong" })), 630);
  // Picked by hand: a helper, a lock in place of the doors; one that is gone is left out
  const helpers = {
    "sensor.my_fuel": { entity_id: "sensor.my_fuel", state: "50", attributes: { unit_of_measurement: "%" } },
    "sensor.my_text": { entity_id: "sensor.my_text", state: "x", attributes: {} },
    "lock.car": { entity_id: "lock.car", state: "unlocked", attributes: {} },
  };
  const [h3, v3] = make(helpers, { ent_fuel_level: "sensor.my_fuel", ent_lock: "lock.car", ent_mileage: "sensor.gone" });
  assert.equal(lib.vpLevel(h3, v3).pct, 50);
  assert.equal(lib.vpLocked(h3, v3), false);
  assert.equal(v3.ent.mileage, "sensor.b_km");
  const offered = lib.vpPickable(h3, v3, "fuel_level");
  assert.ok(offered.includes("sensor.b_tankfullstand_in") && offered.includes("sensor.my_fuel") && !offered.includes("sensor.my_text"));
  const admin = { ...h3, user: { is_admin: true } };
  const html = vpSettingsTab({ hass: admin, lang: "en", t: (k) => lib.vpT(null, k), settings, vehicles: [v3], uid: "t" });
  assert.match(html, /data-k="ent_fuel_level">.*?<option value="sensor\.my_fuel" selected>/s);
  assert.ok(html.includes("<b>Entities</b><span>Mileage · Fuel level · Lock status</span>"));
  // The tile: the range of each energy, and the cable
  const p = panelFor(h, { ...settings, vehicles: [{ device_id: "bmw", tank_l: 60 }] });
  const tile = p._body(p._ctx(), "overview");
  assert.ok(tile.includes("81 % · 600 km") && tile.includes("22 % · 15 km") && tile.includes(">Unplugged<"));
});

test("a trip's places are not those of the trips around it, nor guessed before they are known", () => {
  const S = Date.parse("2026-11-26T08:00:00Z");
  const iso = (min) => new Date(S + min * 60000).toISOString();
  const trips = [[9, 18], [0, 6]].map(([a, b]) => ({ start: iso(a), end: iso(b) }));
  const h = hass();
  const key = "sensor.espace_consumption";
  h.states = { ...h.states, [key]: { ...h.states[key], attributes: { ...h.states[key].attributes, driving: false, trip: null, trips } } };
  const v = vehicle("espace", h);
  const route = (rows, trip, readAt = 600) =>
    lib.vpTripPlaces({ hass: h, t: (k) => lib.vpT(null, k), now: NOW, placesAt: S + readAt * 60000, tracks: { [v.ent.location]: rows.map(([s, min]) => ({ s, lu: S / 1000 + min * 60 })) } }, { ...trip, vehicle: v })?.route ?? null;
  const [second, first] = trips;
  const short = [["home", -500], ["not_home", 1], ["Office", 18]];
  assert.deepEqual(route(short, first), ["Home", "Away"], "a stop of 3 minutes");
  assert.deepEqual(route(short, second), ["Away", "Office"]);
  // Read before the end of the trip, or before its position came in
  assert.deepEqual(route([["home", -500]], second, 10), ["Home", "…"]);
  assert.deepEqual(route([["home", -500]], second, 20), ["Home", "…"]);
  assert.deepEqual(route([["home", -500]], second, 600), ["Home", "Home"], "a round trip");
  // A tracker that tells its position only once parked, or lost for a while
  assert.deepEqual(route([["home", -500], ["Office", 20]], second), ["Home", "Office"]);
  assert.deepEqual(route([["home", -500], ["unavailable", 8], ["home", 10], ["Office", 18]], second), ["Home", "Office"]);
});

test("a trip filed by BavarianData that only touches the panel's one is not part of it", () => {
  const v = vehicle("espace");
  const S = Date.parse("2026-11-26T08:00:00Z");
  const file = (a, b, from, to, kwh) => ({ start: new Date(S + a * 60000).toISOString(), end: new Date(S + b * 60000).toISOString(), start_place: { label: from }, end_place: { label: to }, consumption_kwh_per_100km: kwh });
  const places = { espace: lib.vpFiledTrips([file(-30, 1, "Gym", "Home", 30), file(0, 20, "Home", "Office", 18)]) };
  const trip = { start: new Date(S).toISOString(), end: new Date(S + 20 * 60000).toISOString(), vehicle: v };
  assert.deepEqual(lib.vpTripPlaces({ hass: hass(), t: (k) => lib.vpT(null, k), now: NOW, places }, trip), { route: ["Home", "Office"], energy: 18 });
});

test("the panel left open: the places asked again when a trip ends, everything after 10 minutes, the charts first", async () => {
  const asked = [];
  let answer;
  const slow = new Promise((resolve) => {
    answer = resolve;
  });
  const callWS = async (m) => {
    asked.push(m);
    if (m.type === "history/history_during_period" && m.entity_ids.includes("device_tracker.espace_location")) await slow;
    return m.type === "history/history_during_period" ? { "sensor.espace_mileage": history["sensor.espace_mileage"] } : {};
  };
  const h = hass({ user: { is_admin: true }, callWS });
  const p = panelFor(h);
  // The vehicles of the last render (there is no page here)
  p._shown = p._vehicles();
  p._historyAt = 0;
  p._history = {};
  const done = p._fetchHistory();
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.ok(p._history["sensor.espace_mileage"], "the charts don't wait for the positions");
  answer();
  await done;
  const count = () => asked.filter((m) => m.type === "history/history_during_period" && m.entity_ids.some((x) => x.startsWith("device_tracker."))).length;
  const before = asked.length;
  p.hass = { ...h };
  assert.equal(asked.length, before, "nothing asked while no trip ends");
  const key = "sensor.espace_consumption";
  const card = h.states[key].attributes;
  const places = count();
  p.hass = { ...h, states: { ...h.states, [key]: { ...h.states[key], attributes: { ...card, trips: [{ ...card.trips[0], start: card.trips[0].end, end: new Date(Date.parse(card.trips[0].end) + 60000).toISOString() }, ...card.trips] } } } };
  assert.ok(count() > places, "a trip has ended");
  const stats = () => asked.filter((m) => m.type === "recorder/statistics_during_period").length;
  const n = stats();
  p._historyAt -= 11 * 60000;
  p.hass = { ...h };
  assert.ok(stats() > n, "after 10 minutes");
  await new Promise((resolve) => setTimeout(resolve, 5));
});

test("the days of the charts are the right ones when the clocks change", () => {
  const zone = process.env.TZ;
  process.env.TZ = "Europe/Paris";
  try {
    for (const [month, date] of [[2, 31], [9, 28]]) {
      const days = lib.vpDaily([], 7, new Date(2026, month, date, 12).getTime()).map((d) => [d.day.getDate(), d.day.getHours()]);
      assert.deepEqual(days, Array.from({ length: 7 }, (_, i) => [date - 6 + i, 0]));
    }
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});

test("a level away for a while keeps its place, with a dash; one never known is not shown", () => {
  const pct = { unit_of_measurement: "%" };
  const km = { unit_of_measurement: "km", device_class: "distance" };
  const list = [["sensor.leon_fuel_level", "fuel_level", "62", pct], ["sensor.leon_range", "combustion_range_km", "340", km]];
  const entities = Object.fromEntries(list.map(([entity_id, translation_key]) => [entity_id, { entity_id, translation_key, device_id: "seat", platform: "vag_connect" }]));
  const panel = () => {
    const el = new lib.VehiclePanel();
    el._settings = { vehicles: [{ device_id: "seat" }], fuel_entities: [], maintenance_entities: [], low_range: 100 };
    return (away) => {
      const states = Object.fromEntries(list.map(([entity_id, , state, attributes]) => [entity_id, { entity_id, state: away ? "unavailable" : state, attributes }]));
      el._hass = { states, entities, devices: { seat: { id: "seat", name: "Leon", manufacturer: "SEAT" } }, language: "en", locale: { language: "en" }, user: { is_admin: true }, themes: {} };
      return el._body(el._ctx(), "overview");
    };
  };
  const bars = (html) => (html.match(/class="bar /g) || []).length;
  const draw = panel();
  const before = draw(false);
  assert.match(before, /62 %/);
  const after = draw(true);
  assert.equal(bars(after), bars(before));
  assert.equal((after.match(/class="big"/g) || []).length, (before.match(/class="big"/g) || []).length);
  assert.match(after, /<b class="">—<\/b>/);
  assert.doesNotMatch(after, /NaN|undefined|null/);
  assert.equal(draw(false), before);
  assert.equal(bars(panel()(true)), 0);
});

test("Tankerkönig: its stations by price, a closed one without a price is no shortage, the car's fuel, no map without a position", () => {
  const h = { ...hass(), ...tankerkoenig };
  const data = lib.vpFuelData(h);
  assert.deepEqual(data.fuels.map((f) => f.name), ["Super E10", "Super E5", "Diesel"]);
  const list = lib.vpStationsFor(data, "super_e10", NOW);
  assert.deepEqual(list.map((s) => [s.name, s.price, s.open.open, s.rupture]), [["JET Bergstraße", 1.629, true, false], ["HEM Ringstraße", 1.639, true, false], ["Aral Tankstelle", 1.659, true, false], ["Shell Bahnhof", null, false, false]]);
  assert.equal(list[0].sensor, "sensor.jet_e10");
  assert.equal(list[0].where, "Bergstraße 48, Köln");
  const p = panelFor(h, tankerkoenig.settings);
  const tab = p._body(p._ctx(), "fuel");
  assert.match(tab, /JET Bergstraße<\/b><span class="sub ">Open · Bergstraße 48, Köln/);
  assert.match(tab, /Shell Bahnhof<\/b><span class="sub m">Closed · Bahnhofstraße 3, Köln[\s\S]*?—</);
  assert.doesNotMatch(tab, /vp-map|Shortage|carburants_france_static/);
  assert.match(tab, /<img class="logo " src="\/vehicle_panel\/brands\/jet\.png"/);
  assert.match(tab, /1\.569/);
});

test("Tankerkönig: the position gives the distance and the map; a closed station stays on it; its text is escaped", () => {
  const at = (id, latitude, extra = {}) => ({ ...tankerkoenig.states[id], attributes: { ...tankerkoenig.states[id].attributes, latitude, longitude: -1.668, ...extra } });
  const states = { ...tankerkoenig.states, "sensor.jet_e10": at("sensor.jet_e10", 48.1965, { station_name: "<img src=x>" }), "sensor.shell_e10": at("sensor.shell_e10", 48.1) };
  const h = { ...hass(), ...tankerkoenig, states };
  const data = lib.vpFuelData(h);
  assert.ok(Math.abs(lib.vpStationsFor(data, "super_e10", NOW)[0].distance - 11.12) < 0.01);
  assert.deepEqual([lib.vpOnMap(data).shown.length, lib.vpOnMap(data).hidden], [2, 0]);
  const shell = data.stations.find((s) => s.brand === "Shell");
  const said = { fuels: data.fuels, best: {}, count: 2 };
  assert.match(lib.vpStationPin(mapCtx(), shell, said), /<img class="" src="\/vehicle_panel\/brands\/shell\.png"[\s\S]*No price/);
  assert.match(lib.vpStationPopup(mapCtx(), shell, said), /Bahnhofstraße 3, Köln[\s\S]*opening closed">Closed/);
  const p = panelFor(h, tankerkoenig.settings);
  const tab = p._body(p._ctx(), "fuel");
  assert.match(tab, /vp-map stations/);
  assert.match(tab, /11\.1 km/);
  assert.doesNotMatch(tab, /<img src=x>/);
  // With both integrations, the fuels of each apart, and a search asks Carburants France for its own only
  const both = lib.vpFuelData({ ...hass(), states: { ...hass().states, ...states }, entities: { ...hass().entities, ...tankerkoenig.entities } });
  assert.deepEqual(both.fuels.map((f) => f.key), ["e10", "gazole", "super_e10", "super_e5", "diesel"]);
});

test("Fuel Compare: its stations in their currency, their brand, address and opening; a national average is no station", () => {
  const h = { ...hass(), ...fuelCompare };
  const data = lib.vpFuelData(h);
  assert.deepEqual(data.fuels.map((f) => f.name), ["Unleaded", "Premium unleaded", "Diesel", "Premium diesel"]);
  assert.deepEqual(data.stations.map((s) => s.station_name), ["Texaco Mill Road", "BP Ring Road", "Esso Park Lane"]);
  const list = lib.vpStationsFor(data, data.fuels[0].key, NOW);
  assert.deepEqual(list.map((s) => [s.price, s.currency, s.open.open, s.where]), [[1.369, "£", true, "Mill Road 12"], [1.389, "£", true, "Ring Road 48"], [1.399, "£", false, "Park Lane 3"]]);
  assert.equal(list[0].sensor, "sensor.texaco_unleaded");
  assert.ok(list[0].distance > 0);
  // A fuel that is not sold there is not said to be out of stock
  assert.deepEqual(lib.vpStationsFor(data, data.fuels[2].key, NOW).map((s) => s.brand), ["Texaco", "BP"]);
  const p = panelFor(h, fuelCompare.settings);
  const tab = p._body(p._ctx(), "fuel");
  assert.match(tab, /1\.369 £\/L/);
  assert.doesNotMatch(tab, /1\.\d+ €|Shortage|carburants_france_static|National average/);
  assert.match(tab, /brands\/texaco\.png/);
  assert.match(tab, /vp-map stations/);
  assert.match(tab, />Unleaded<\/text>[\s\S]*>Premium<\/text>/);
  assert.match(tab, /≈ \d+ £/);
  const pin = lib.vpStationPin(mapCtx(), data.stations[0], { fuels: data.fuels, best: {}, count: 3 });
  assert.match(pin, /1\.369 £/);
});

test("Fuel Compare: two currencies are never compared, small units have no thousandths, texts are escaped", () => {
  const states = { ...fuelCompare.states };
  const set = (id, state, attributes = {}) => {
    states[id] = { ...states[id], state, attributes: { ...states[id].attributes, ...attributes } };
  };
  set("sensor.bp_ring_unleaded", "1190", { unit_of_measurement: "<$>", friendly_name: "BP Ring Road <b>x" });
  set("sensor.bp_ring_address", "<img src=x>");
  const h = { ...hass(), ...fuelCompare, states };
  const data = lib.vpFuelData(h);
  const unleaded = data.fuels.filter((f) => f.base === "fc_unleaded");
  assert.equal(unleaded.length, 2);
  assert.deepEqual(unleaded.map((f) => lib.vpStationsFor(data, f.key, NOW).length), [2, 1]);
  const p = panelFor(h, fuelCompare.settings);
  p._fuel = unleaded[1].key;
  const tab = p._body(p._ctx(), "fuel");
  assert.match(tab, /1,190 &lt;\$&gt;\/L/);
  assert.doesNotMatch(tab, /<img src=x>|<b>x|<\$>/);
});

test("Fuel Compare: what the panel does not show is not read, a tracker without a position leaves the one of the sensors", () => {
  const add = (h, id, translation_key, state) => ({ ...h, entities: { ...h.entities, [id]: { entity_id: id, device_id: "fc_texaco", platform: "fuelcompare_ie", translation_key } }, states: { ...h.states, [id]: { entity_id: id, state, attributes: {} } } });
  let h = add({ ...hass(), ...fuelCompare }, "sensor.texaco_last_successful_fetch", "last_successful_fetch", "2026-12-30T10:00:00Z");
  h = add(add(h, "sensor.texaco_latitude", "latitude", "48.2"), "sensor.texaco_longitude", "longitude", "-1.6");
  h.states = { ...h.states, "device_tracker.texaco_location": { entity_id: "device_tracker.texaco_location", state: "unavailable", attributes: {} } };
  const read = [];
  const states = new Proxy(h.states, { get: (o, id) => (read.push(id), o[id]) });
  const [texaco] = lib.vpFuelData({ ...h, states }).stations;
  assert.deepEqual([texaco.latitude, texaco.longitude], [48.2, -1.6]);
  assert.ok(read.includes("sensor.texaco_unleaded") && !read.includes("sensor.texaco_last_successful_fetch"));
});

test("a fill-up is told in the currency of the station, on the Overview too", () => {
  const p = panelFor({ ...hass(), ...fuelCompare }, fuelCompare.settings);
  assert.match(p._body(p._ctx(), "overview"), /\d+ £/);
  const france = panelFor(hass());
  const html = france._body(france._ctx(), "overview");
  assert.match(html, /€\d+/);
  assert.doesNotMatch(html, /£/);
});

test("a car's fuel among those followed: the grades of Vehicle Consumption, in each integration", () => {
  const of = (fuel_type, keys) => {
    const h = { states: { "sensor.car": { attributes: { fuel_type } } } };
    return lib.vpCarFuel(h, { consumption: { card: "sensor.car" } }, { fuels: keys.map((key) => (key.startsWith("fc_") ? { key: `${key}_x`, base: key } : { key })) })?.key;
  };
  const france = ["gazole", "e10", "sp98", "sp95"];
  assert.deepEqual(["e10", "sp95", "sp98", "diesel", "petrol"].map((f) => of(f, france)), ["e10", "sp95", "sp98", "gazole", "e10"]);
  assert.deepEqual(["e10", "sp95", "diesel"].map((f) => of(f, ["super_e5", "diesel", "super_e10"])), ["super_e10", "super_e5", "diesel"]);
  assert.deepEqual(["e10", "sp95", "sp98", "lpg"].map((f) => of(f, ["fc_diesel", "fc_unleaded", "fc_premium_unleaded", "fc_lpg"])), ["fc_unleaded_x", "fc_unleaded_x", "fc_premium_unleaded_x", "fc_lpg_x"]);
  // The price of another fuel would be wrong; without a fuel type, the first one followed
  assert.equal(of("lpg", ["super_e10", "diesel"]), undefined);
  assert.equal(of(undefined, ["super_e10", "diesel"]), "super_e10");
});

test("a state the page does not read is not drawn again; one it reads, the registry or the time are", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const h = hass();
  const states = { ...h.states, "sensor.other": { entity_id: "sensor.other", state: "1", attributes: {} } };
  const base = { ...h, states };
  const watch = lib.vpWatch(base);
  assert.equal(watch.hass.states["sensor.espace_mileage"], states["sensor.espace_mileage"]);
  assert.equal(watch.hass.states["sensor.not_there_yet"], undefined);
  const next = (id, state) => ({ ...base, states: { ...states, [id]: { entity_id: id, state, attributes: {} } } });
  assert.equal(watch.same(next("sensor.other", "2")), true);
  assert.equal(watch.same(next("sensor.espace_mileage", "2")), false);
  assert.equal(watch.same(next("sensor.not_there_yet", "2")), false, "it came");
  assert.equal(watch.same({ ...base, entities: { ...base.entities } }), false);
  assert.equal(watch.same({ ...base, themes: { darkMode: true } }), false);
  t.mock.timers.tick(10000);
  assert.equal(watch.same(base), false, "the relative times");
  // Listed whole: any change counts
  const whole = lib.vpWatch(base);
  assert.ok(Object.values(whole.hass.states).length > 1);
  assert.equal(whole.same(next("sensor.other", "2")), false);
});

test("the panel on a new hass: worked out again only for what it reads, on every tab", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  for (const tab of ["overview", "trips", "consumption", "fuel", "maintenance", "lease"]) {
    const h = hass({ user: { is_admin: true } });
    const p = panelFor(h);
    p._historyAt = Date.now();
    p.shadowRoot = { innerHTML: "", querySelector: () => null, querySelectorAll: () => [] };
    p._route = { path: `/${tab}` };
    p._attachFold = () => {};
    let drawn = 0;
    const body = p._body;
    p._body = function (...args) {
      drawn++;
      return body.apply(this, args);
    };
    p._render();
    assert.equal(drawn, 1, tab);
    p.hass = { ...h, states: { ...h.states, "light.kitchen": { entity_id: "light.kitchen", state: "on", attributes: {} } } };
    assert.equal(drawn, 1, `${tab}: another entity`);
    p.hass = { ...h, states: { ...h.states, "sensor.captur_mileage": { ...h.states["sensor.captur_mileage"], state: "99999" } } };
    assert.equal(drawn, 2, `${tab}: the car's mileage`);
  }
});

test("another fuel: the prices of its stations alone are asked, once", async () => {
  const asked = [];
  const h = hass({ callWS: async (m) => (asked.push(m), {}) });
  const p = panelFor({ ...h, ...tankerkoenig, callWS: h.callWS }, tankerkoenig.settings);
  p._historyAt = 0;
  await p._fetchHistory();
  const prices = () => asked.filter((m) => m.type === "history/history_during_period" && m.entity_ids.some((x) => x.startsWith("sensor.jet_"))).map((m) => m.entity_ids.find((x) => x.startsWith("sensor.jet_")));
  assert.deepEqual(prices(), ["sensor.jet_e10"]);
  asked.length = 0;
  p._fuel = "diesel";
  await p._fetchPrices();
  assert.equal(asked.length, 1);
  assert.deepEqual(prices(), ["sensor.jet_diesel"]);
  p._fuel = "super_e10";
  await p._fetchPrices();
  p._fuel = "diesel";
  await p._fetchPrices();
  assert.equal(asked.length, 1, "both are there");
});

test("charge limit: a slider on the battery bar, asked then sent (#77)", async () => {
  const h = structuredClone(hass({ ...equipment }));
  const calls = [];
  h.callService = async (...args) => calls.push(args);
  const id = "number.city_car_charge_limit";
  const p = panelFor(h, equipment.settings || settings);
  p.attachShadow({ mode: "open" });
  const draw = () => p._body(p._ctx(), "charging");
  assert.match(draw(), /<input type="range" data-limit="number.city_car_charge_limit" min="40" max="100" step="10" value="80"/);
  assert.match(draw(), /Charge limit <b data-limit-value>80 %<\/b><\/span><span class="m">40 to 100 %/);
  const slide = (value, done) => p._onLimit({ dataset: { limit: id }, value: String(value), setAttribute() {}, closest: () => null }, done);
  // Nothing is asked while it is dragged, and a drawing meanwhile keeps the value chosen
  slide(90, false);
  assert.match(draw(), /value="90"/);
  assert.doesNotMatch(draw(), /limit-set/);
  slide(90, true);
  assert.match(draw(), /Charge limit: 80 % → 90 %\?/);
  assert.equal(calls.length, 0);
  p._act({ dataset: { act: "limit-cancel" } });
  assert.match(draw(), /value="80"/);
  // Back to the value it has: nothing to ask
  slide(80, true);
  assert.equal(p._limit, null);
  slide(90, true);
  await p._act({ dataset: { act: "limit-set" } });
  assert.deepEqual(calls, [["number", "set_value", { entity_id: id, value: 90 }]]);
  assert.match(draw(), /90 %<\/b><\/span><span class="m">Sent to the car/);
  h.states[id] = { ...h.states[id], state: "90" };
  assert.match(draw(), /90 %<\/b><\/span><span class="m">40 to 100 %/);
  // Refused: it is said, and can be tried again
  h.callService = async () => { throw new Error("offline"); };
  slide(60, true);
  await p._act({ dataset: { act: "limit-set" } });
  assert.match(draw(), /90 % → 60 %\?.*limit-set.*That did not work/s);
  p.disconnectedCallback();
});

test("charge limit: found by its key, its ID or the settings, in % only, and only shown with the actions hidden (#77)", () => {
  const limitOf = (key, entity, attributes = {}, state = "80", cfg = {}) => {
    const h = structuredClone(hass({ ...equipment }));
    delete h.entities["number.city_car_charge_limit"];
    h.entities[entity] = { entity_id: entity, device_id: "city_car", translation_key: key };
    h.states[entity] = { entity_id: entity, state, attributes: { unit_of_measurement: "%", min: 50, max: 100, step: 5, ...attributes } };
    const v = lib.vpVehicle(h, { device_id: "city_car", ...cfg });
    return { h, v, limit: lib.vpChargeLimit(h, v) };
  };
  for (const key of ["target_soc", "charge_limit", "charge_limit_target", "charge_state_charge_limit_soc", "ev_charge_limits_ac"]) assert.equal(limitOf(key, "number.x").limit?.value, 80, key);
  for (const id of ["number.mg4_target_soc", "number.mg4_soc_cible", "number.model_3_charge_limit", "number.id_3_target_state_of_charge"]) assert.equal(limitOf(null, id).limit?.id, id);
  for (const id of ["number.x_charge_limit_min", "number.x_climate_target_temperature"]) assert.equal(limitOf(null, id).limit, null, id);
  assert.equal(limitOf(null, "number.own", {}, "70", { ent_charge_limit: "number.own" }).limit.value, 70);
  // Amperes, or no bounds to draw
  assert.equal(limitOf("charge_limit", "number.x", { unit_of_measurement: "A", max: 32 }).limit, null);
  assert.equal(limitOf("charge_limit", "number.x", { min: 100 }).limit, null);
  // Away: told as such, with nothing to slide
  const ctx = (h) => ({ hass: h, lang: "en", t: (k, vars) => lib.vpT(null, k, vars) });
  const away = limitOf("target_soc", "number.x", {}, "unavailable");
  assert.match(lib.vpLimitBar(ctx(away.h), away.v, 60, "red"), /data-limit-value>—</);
  assert.doesNotMatch(lib.vpLimitBar(ctx(away.h), away.v, 60, "red"), /<input/);
  const hidden = limitOf("target_soc", "number.x", {}, "80", { style: "hide", name: "<i>" });
  assert.match(lib.vpLimitBar(ctx(hidden.h), hidden.v, 60, "red"), /class="at" style="left:80%"/);
  assert.doesNotMatch(lib.vpLimitBar(ctx(hidden.h), hidden.v, 60, "red"), /<input/);
  const named = limitOf("target_soc", "number.x", {}, "80", { name: '"><i>' });
  assert.doesNotMatch(lib.vpLimitBar(ctx(named.h), named.v, 60, "red"), /"><i>/);
});

test("a car of OnStar2MQTT: its entities by their names, its tracker without a device, and the tyre it reports", () => {
  const P = "2016_gmc_terrain";
  const e = {};
  const s = {};
  const put = (id, state, attributes = {}, device_id = "gm") => {
    e[id] = { entity_id: id, platform: "mqtt", ...(device_id ? { device_id } : {}) };
    s[id] = { entity_id: id, state: String(state), attributes };
  };
  put(`sensor.${P}_ev_trip_odometer`, 3);
  put(`sensor.${P}_odo_read`, 32150, { device_class: "distance", unit_of_measurement: "km" });
  put(`sensor.${P}_fuel_level_status`, "GOOD");
  put(`sensor.${P}_fuel_level`, 70, { unit_of_measurement: "%" });
  put(`sensor.${P}_fuel_range`, 485, { device_class: "distance", unit_of_measurement: "km" });
  for (const [at, psi, color] of [["left_front", 35, "GREEN"], ["right_front", 35, "GREEN"], ["left_rear", 33, "YELLOW"], ["right_rear", 35, "GREEN"]]) {
    put(`sensor.${P}_${at}_tire_pressure_in_psi`, psi, { unit_of_measurement: "psi", status_color: color });
    put(`sensor.${P}_${at}_tire_pressure`, Math.round(psi * 6.89476), { unit_of_measurement: "kPa", status_color: color });
    put(`sensor.${P}_${at}_tire_pressure_status`, "TPM_STATUS_NOMINAL");
  }
  put(`button.${P}_command_lockdoor`, "unknown");
  put(`button.${P}_command_getwarrantyinfo`, "unknown");
  put(`device_tracker.${P}`, "home", { latitude: 1, longitude: 2 }, null);
  const gm = { id: "gm", name: "2016 GMC Terrain", model: "2016 Terrain", manufacturer: "GMC" };
  const h = { states: s, entities: e, devices: { gm }, language: "en" };
  const v = lib.vpVehicle(h, { device_id: "gm" });
  assert.deepEqual([v.ent.mileage, v.ent.fuel_level, v.ent.fuel_range, v.ent.location], [`sensor.${P}_odo_read`, `sensor.${P}_fuel_level`, `sensor.${P}_fuel_range`, `device_tracker.${P}`]);
  assert.deepEqual(v.tyres.map((t) => [t.pos, /psi/.test(t.id)]), [[0, false], [1, false], [2, false], [3, false]]);
  assert.deepEqual(v.buttons, [`button.${P}_command_lockdoor`]);
  // 2.3 bar, above the threshold: the car says it is low all the same
  const low = lib.vpChecks(h, [v], {}, NOW).find((c) => c.kind === "tyre");
  assert.equal(low?.tyre.key, "tyre_rl");
});
