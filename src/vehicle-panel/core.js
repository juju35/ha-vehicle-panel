// ── Constants, strings and formatting ──
// The panel's English strings (the other languages are frontend/i18n/<lang>.json, loaded on demand), its
// colours, and the helpers every tab uses: escaping, numbers, dates, the language.

export const VEHICLE_PANEL_VERSION = "2.12.0";

// Languages with a file in frontend/i18n/ (English is built in)
export const VP_LANGS = ["en", "fr", "de", "es", "it", "nl", "pt", "pl", "sr", "sr-Latn", "ro", "da", "sv", "bg", "ru", "uk", "hu", "sk", "cs", "sl", "lv", "el"];

export const VP_TABS = ["overview", "map", "trips", "consumption", "fuel", "charging", "garage", "maintenance", "lease", "settings"];

export const VP_EN = {
  title: "Vehicles",
  s_close: "Close door",
  s_open: "Open door",
  s_fault: "Fault",
  s_archive: "Full CSV on server",

  tab_map: "Map",
  tab_charging: "Charging",
  tab_garage: "Garage",
  s_limit: "Low tyre pressure (bar, 0 = off)",
  s_actions: "Extra actions (comma-separated entity IDs)",
  s_style: "Vehicle details",
  compact: "Compact",
  s_bay: "Parking sensor",
  s_door: "Garage door",
  s_light: "Garage light",
  s_temp: "Garage temperature",
  s_motion: "Motion",
  s_co: "Carbon monoxide",
  s_alert: "CO alert (ppm)",
  s_mode: "Charging mode",
  s_services: "Connected services",
  s_wait: "Waiting",
  s_pause: "Paused",
  s_done: "Charged",
  s_off: "Disconnected",
  s_park: "Parked",
  s_free: "Free",
  s_history: "Rebuild the last 365 days",
  s_csv: "Download CSV",
  s_all: "All dates",
  s_days: "Last 30 days",
  s_map: "Basemap",
  details: "Details",
  fullscreen: "Full screen",
  exit_fullscreen: "Exit full screen",
  s_unknown: "Unavailable",
  s_hide: "Hide vehicle controls",
  s_hold: "Long press on name (entity)",
  s_tap: "Tap on name (entity)",

  tab_overview: "Overview",
  tab_trips: "Trips",
  tab_consumption: "Consumption",
  tab_fuel: "Fuel",
  tab_maintenance: "Maintenance",
  tab_lease: "Lease",
  tab_settings: "Settings",
  vehicles_count: "Vehicles: {n}",
  all_locked: "All locked",
  unlocked: "Unlocked",
  unlocked_count: "Unlocked: {n}",
  low_range: "Low range",
  charging: "Charging",
  plugged: "Plugged in",
  unplugged: "Unplugged",
  locked: "Locked",
  at_home: "At home",
  away: "Away",
  no_vehicle: "No vehicle yet: pick your cars in Settings → Devices & services → Vehicle Panel → Configure.",
  vehicle_missing: "This vehicle is no longer in Home Assistant: pick it again in the integration's options.",
  range: "km range",
  mileage: "Mileage",
  tyres: "Tyres",
  tyres_ok: "OK",
  tyres_check: "Check",
  fuel_level: "Fuel",
  battery: "Battery",
  data_plan: "Data plan",
  updated: "Updated {t}",
  location: "Location",
  today: "Today",
  this_week: "This week",
  last_7_days: "Last 7 days",
  no_history: "No history yet for the mileage of this vehicle.",
  consumption_title: "Consumption · {name}",
  weeks_8: "8 weeks",
  this_week_avg: "this week",
  no_consumption: "No consumption figures for this vehicle: add the Vehicle Consumption integration and pick its device in Settings.",
  cheapest_fuel: "Cheapest fuel",
  stations: "Stations: {n}",
  no_fuel: "No fuel prices: pick the stations of the Carburants France integration in the integration's options, or add Tankerkönig (Germany) or Fuel Compare to Home Assistant.",
  maintenance_title: "Maintenance",
  no_maintenance: "No maintenance entity: pick those of the Maintenance integration in the integration's options.",
  tyre_fl: "Front left",
  tyre_fr: "Front right",
  tyre_rl: "Rear left",
  tyre_rr: "Rear right",
  lease_title: "Lease · {name}",
  lease_on_track: "On track",
  lease_driven: "Driven: {v}",
  lease_projection: "Projection at the end of the contract",
  lease_ended: "Contract ended",
  no_lease: "No lease contract for this vehicle: set its mileage, length and start date in Settings.",
  settings_vehicles: "Vehicles",
  settings_general: "General",
  s_name: "Name",
  s_lease_km: "Lease mileage (km)",
  s_lease_months: "Lease length (months)",
  s_lease_start: "Lease start",
  s_lease_start_km: "Mileage at the start (km)",
  s_lease_vc: "The lease comes from Vehicle Consumption ({v}), which is used instead of the fields below. Change it in the options of that integration.",
  s_lease_vc_open: "Open Vehicle Consumption",
  s_tank: "Tank (L)",
  s_picture: "Picture",
  s_consumption: "Vehicle Consumption device",
  s_data: "Orange Internet On the move device",
  s_low_range: "Low range alert (km)",
  phone_header: "Header on phones",
  phone_normal: "Normal",
  phone_tall: "Tall",
  s_location_admins: "Vehicles' location for administrators only",
  s_location_admins_hint: "The other users don't see the place, the map or the directions to the cars in this panel. Their trackers stay visible elsewhere in Home Assistant.",
  s_trips_admins: "Vehicles' trips for administrators only",
  s_trips_admins_hint: "The other users don't see the Trips tab, the lists of trips or the kilometres day by day in this panel. The totals of the past months stay shown, and the sensors stay visible elsewhere in Home Assistant.",
  s_auto: "Automatic",
  save: "Save",
  saved: "Saved",
  save_failed: "Could not save the settings",
  admin_only: "Only an administrator can change the settings.",
  pick_vehicles: "The vehicles, the fuel stations and the maintenance entities are picked in the integration's options.",
  pressed: "Done",
  directions: "Directions",
  driving: "Driving",
  outside: "{v} outside",
  doors_open: "Doors open",
  doors_closed: "Doors closed",
  open_door: "Door open: {p}",
  open_window: "Window open: {p}",
  open_boot: "Boot open",
  open_bonnet: "Bonnet open",
  open_sunroof: "Sunroof open",
  at_fl: "front left",
  at_fr: "front right",
  at_rl: "rear left",
  at_rr: "rear right",
  alarm_on: "Alarm armed",
  alarm_off: "Alarm off",
  alarm_ringing: "Alarm triggered",
  full_cost: "full ≈ {v}",
  renews: "renews {d}",
  lock: "Lock",
  unlock: "Unlock",
  cheapest_at: "cheapest station {v}, {d}",
  overdue: "overdue",
  overdue_since: "overdue since {d}",
  in_days: "in {n} days",
  soon: "soon",
  done: "Done",
  km_left: "{n} km left",
  station_at: "{s} at {v}",
  tyre_low: "{tyre} tyre at {v}",
  lease_above: "{n} km above the pace",
  lease_below: "{n} km below the pace",
  service: "Service",
  service_in: "service in {n} km",
  service_overdue: "service {n} km overdue",
  service_unknown: "log the last service to follow the next one",
  last_at: "last at {n} km",
  log: "Log",
  to_check: "To check",
  all_good: "Nothing to check",
  now: "Now",
  yesterday: "Yesterday",
  all_cars: "all cars",
  driven: "Driven",
  spent: "Spent",
  average: "Average",
  last_trips: "Last trips",
  where_cars: "Where are the cars",
  recent_trips: "Recent trips",
  no_trips: "No trip yet.",
  this_month: "This month",
  this_month_n: "This month: {n}",
  vs_average: "{v} vs average",
  consumption: "Consumption",
  distance: "Distance",
  cost: "Cost",
  trips: "Trips",
  next_service: "Next service",
  every_km: "every {n} km",
  average_since: "Average since {d}: {v}",
  lowest_in: "lowest in {m}",
  months_12: "12 months",
  refuels: "Refuels",
  charges: "Charges",
  log_refuel: "Log a refuel",
  log_charge: "Log a charge",
  no_refuels: "No refuel yet.",
  trips_7_days: "Trips · last 7 days",
  stations_fuel: "Stations · {f}",
  no_station_fuel: "No followed station sells this fuel.",
  open: "Open",
  open_24: "Open 24/7",
  open_until: "Open · closes {t}",
  closed: "Closed",
  closed_opens: "Closed · opens {t}",
  out_since: "{f} out of stock since {d}",
  out_of_stock: "Out of stock",
  shortage: "Shortage",
  best_change: "Best price {v} against the month",
  avg_30: "30-day average {v}",
  lowest_30: "lowest {v}",
  target_price: "Target price",
  // The red head of the price totem, in capitals like on the real ones
  totem_head: "PRICES",
  cheapest_now: "Cheapest now",
  below: "Below {v}",
  above: "Above {v}",
  under_target: "under your target since {t}",
  over_target: "{v} above your target",
  fill_up: "Fill up · {v}",
  nearest_open: "Nearest open station",
  charging_title: "Charging · {name}",
  charge_end: "done at {t}",
  charge_left: "{t} left",
  charge_time: "Charging time",
  s_chargers: "Chargers",
  s_charger_add: "Add a charger",
  s_charger_remove: "Remove",
  s_charger_of: "Usual charger of {car}",
  charger_free: "Free",
  charger_no_car: "No car plugged in",
  charger_unknown_car: "Unknown car",
  other_cars: "Other cars",
  power: "Power",
  on: "on",
  off: "off",
  tyres_title: "Tyres · {name}",
  tyre_pos_low: "{tyre} low",
  tasks: "Tasks: {n}",
  lease_ends: "{v} · ends {d}",
  expected_today: "Expected today",
  month_of: "month {m} / {t}",
  left_month: "Left this month",
  of_v: "of {v}",
  per_month_end: "Per month to the end",
  pace: "at {v} a month",
  excess_cost: "Excess cost",
  lease_chart: "Mileage against the contract",
  legend_driven: "driven",
  legend_allowance: "allowance",
  legend_projection: "projection",
  ask_press: "Press “{name}” on {car}?",
  ask_lock: "Lock {car}?",
  ask_unlock: "Unlock {car}?",
  ask_done: "Mark “{name}” as done?",
  ask_toggle: "Switch “{name}”?",
  confirm: "Confirm",
  cancel: "Cancel",
  log_service: "Log a service",
  f_liters: "Litres",
  f_energy: "Energy (kWh)",
  f_cost: "Cost",
  f_price: "Price per unit",
  f_odometer: "Mileage (km)",
  f_interval: "Interval (km)",
  need_amount: "Enter the quantity.",
  charge_limit: "Charge limit",
  limit_range: "{a} to {b} %",
  limit_set: "Set",
  limit_sent: "Sent to the car",
  ask_limit: "Charge limit: {a} % → {b} %?",
  action_failed: "That did not work: check the integration.",
  s_plate: "Plate",
  s_plate_department: "Department on the plate",
  s_plate_country: "Country on the plate",
  s_plate_ev: "Electric vehicle (green plate)",
  s_extra_km: "Price of an extra km",
  s_charger: "Home charger device",
  away_count: "Away: {n}",
  below_average: "Below average",
  above_average: "Above average",
  open_count: "Open: {n}",
  overdue_count: "Overdue: {n}",
  soon_count: "Due soon: {n}",
  // The picture and the groups of a vehicle's settings
  pic_auto: "Integration",
  pic_catalogue: "Catalogue",
  pic_own: "My picture",
  pic_change: "Change",
  pic_close: "Close",
  pic_reset: "Default",
  pic_from_auto: "Picture given by the integration",
  pic_none: "The integration gives no picture",
  pic_auto_help: "The default. When the integration gives no picture, the panel draws a generic car.",
  pic_search: "Search a model",
  pic_all: "All brands",
  pic_more: "Show more",
  pic_empty: "No model matches",
  pic_request: "Request a model",
  pic_error: "The catalogue could not be loaded",
  pic_retry: "Try again",
  pic_other_paint: "Any other colour",
  pic_choose: "Choose a picture",
  pic_url: "Or its address",
  pic_own_help: "A transparent background looks best. The file is kept in Home Assistant.",
  pic_cdn: "The drawings are loaded from {h}",
  pic_failed: "Failed: {e}",
  sg_identity: "Name and plate",
  sg_energy: "Energy and tyres",
  sg_devices: "Linked devices",
  s_ent_fuel_level: "Fuel level",
  s_ent_fuel_range: "Fuel range",
  s_ent_battery_level: "Battery level",
  s_ent_battery_range: "Battery range",
  s_ent_total_range: "Total range (fuel and battery)",
  s_ent_plugged_in: "Charging cable",
  s_ent_lock: "Lock status",
  sg_entities: "Entities",
  sg_display: "Display and actions",
  // The stations map of the Fuel tab
  sm_title: "Stations map",
  sm_all_fuels: "All fuels",
  sm_near: "Stations within {r} km",
  sm_near_home: "Stations within {r} km of home",
  sm_city: "Stations: {q}",
  sm_search: "Town or postcode",
  sm_clear: "Clear the search",
  sm_radius: "Search radius",
  sm_locate: "Locate me: stations around me",
  sm_back: "Back to the followed stations",
  sm_you: "You are here",
  sm_none: "No station found.",
  sm_truncated: "Too many stations: the first {n} are shown.",
  sm_no_position: "Position unavailable.",
  sm_followed: "Followed station",
  sm_unavailable: "Prices are unavailable for now (the data source cannot be reached). They will come back with the next refresh.",
  sm_show_one: "Show the out of stock station",
  sm_show_all: "Show the {n} out of stock stations",
  sm_hide_out: "Hide out of stock stations",
  sm_no_price: "No price",
  sm_automate: "24/7 pay at pump",
  sm_opens_day: "Closed · opens {d} at {t}",
};

// Colours of the ha-* charter: accent, and the states (good, warning, error)
export const VP_ACCENT = "#2F6FDE";
export const VP_OK = "#1E8E5A";
export const VP_WARN = "#C77700";
export const VP_ERR = "#D93838";

export const vpEsc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** The language of the panel: the full code when it has a file, then its base, then English (pt-BR → pt). */
export const vpLang = (code) => {
  const c = String(code || "en");
  if (VP_LANGS.includes(c)) return c;
  const base = c.split("-")[0];
  return VP_LANGS.includes(base) ? base : "en";
};

/** A string of `strings` (else English), its {placeholders} filled. */
export const vpT = (strings, key, vars) => {
  let s = strings?.[key] ?? VP_EN[key] ?? key;
  // A function as the replacement, so that "$&" or "$'" in a name from Home Assistant stays as it is
  for (const [k, v] of Object.entries(vars || {})) s = s.replace(`{${k}}`, () => String(v));
  return s;
};

/** A state's number, null when it has none (unavailable, unknown, text). */
export const vpNum = (state) => {
  if (!state || ["unavailable", "unknown", ""].includes(state.state)) return null;
  const n = Number(state.state);
  return Number.isFinite(n) ? n : null;
};

/** A number in the language's format, with up to `digits` decimals; — when there is none. */
export const vpFmt = (n, lang, digits = 0) =>
  n == null || !Number.isFinite(n) ? "—" : Number(n).toLocaleString(lang, { maximumFractionDigits: digits, minimumFractionDigits: 0 });

/** The decimals of a fuel price: thousandths, fewer in a currency of small units (18.95 kr, 1,190 $ in Chile). */
export const vpPriceDigits = (n) => (n >= 100 ? 0 : n >= 10 ? 2 : 3);

/** Kilometres from a distance state in km, m or miles (the panel counts in km). */
export const vpKm = (state) => {
  const n = vpNum(state);
  if (n == null) return null;
  const u = String(state.attributes?.unit_of_measurement || "km").toLowerCase();
  return u === "mi" ? n * 1.609344 : u === "m" ? n / 1000 : n;
};

/** "5 min ago", "in 3 days"… in the language. */
export const vpRelative = (date, lang, now = Date.now()) => {
  const t = new Date(date).getTime();
  if (!Number.isFinite(t)) return "";
  const s = Math.round((t - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  const a = Math.abs(s);
  if (a < 60) return rtf.format(Math.round(s), "second");
  if (a < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (a < 86400) return rtf.format(Math.round(s / 3600), "hour");
  return rtf.format(Math.round(s / 86400), "day");
};

/** A state as Home Assistant shows it (its own formatting when the frontend gives one). */
export const vpState = (hass, id) => {
  const s = hass?.states?.[id];
  if (!s) return "—";
  if (hass.formatEntityState) return hass.formatEntityState(s);
  const u = s.attributes?.unit_of_measurement;
  return `${s.state}${u ? ` ${u}` : ""}`;
};

/** The friendly name of an entity, without the device's name in front of it when it starts with it. */
export const vpName = (hass, id, deviceName) => {
  const name = hass?.states?.[id]?.attributes?.friendly_name || id;
  if (deviceName && name.startsWith(`${deviceName} `)) return name.slice(deviceName.length + 1);
  return name;
};

// Language files already fetched (one request per language and page)
export const vpStringCache = new Map();
export const vpLoadStrings = (lang) => {
  if (lang === "en") return Promise.resolve(VP_EN);
  if (!vpStringCache.has(lang))
    vpStringCache.set(
      lang,
      fetch(`/vehicle_panel/i18n/${lang}.json?v=${VEHICLE_PANEL_VERSION}`)
        .then((r) => (r.ok ? r.json() : VP_EN))
        .catch(() => VP_EN),
    );
  return vpStringCache.get(lang);
};
