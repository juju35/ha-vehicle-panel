// ── Each vehicle's entities ──
// Found in the registries the frontend already has (hass.devices, hass.entities): by translation key first (the
// keys of the connected-car integrations), then by the end of the entity ID (English and French slugs), then by
// device class. Renamed entities and entity IDs in another language are found the same way.
import { vpPlateFromName, vpPlateOption } from "./plate.js";

const vpDc = (v) => (s) => s?.attributes?.device_class === v;

/** Volumes of a car that are not the fuel left in its tank: the engine oil on the dipstick (VW Group), the AdBlue, the last fill-up… */
export const VP_NOT_FUEL = /(^|[._ ])(oil|huile|olie|aceite|olio|oleo|olej|ol|oel|(motor)?(ol|oel)(stand|menge)|adblue|urea|coolant|water|washer|refuel|capacity|consumption|used)(?=[._ ]|$)/;

export const VP_ROLES = {
  mode: { domain: "select", keys: ["charge_mode", "charging_mode"], id: /(charge_mode|charging_mode|mode_de_charge)$/ },
  expiry: { domain: "sensor", keys: ["subscription_expiry_at"], id: /subscription_expiry_at$/ },
  active: { domain: "binary_sensor", keys: ["subscription_active"], id: /subscription_active$/ },
  mileage: {
    domain: "sensor",
    keys: ["mileage", "vehicle_state_odometer", "odometer", "odometer_km", "vehicle_vehicle_travelleddistance"],
    id: /(mileage|kilometrage|odometer|odometer_km)$/,
    test: (s) => s?.attributes?.device_class === "distance" && s?.attributes?.state_class === "total_increasing",
  },
  fuel_range: {
    domain: "sensor",
    keys: ["fuel_autonomy", "distance_to_empty_tank", "fuel_driving_range", "fuel_range", "combustion_range_km"],
    id: /(fuel_autonomy|autonomie_en_carburant|autonomie_carburant|range_liquid|fuel_range|range_gas|driving_range_gas)$/,
  },
  // The fuel and the battery together, when the integration does not give the fuel alone (BMW)
  total_range: { domain: "sensor", keys: ["total_range", "vehicle_drivetrain_lastremainingrange"] },
  battery_range: {
    domain: "sensor",
    keys: ["battery_autonomy", "charge_state_battery_range", "charge_state_est_battery_range", "distance_to_empty_battery", "ev_range", "ev_driving_range", "battery_range", "electric_range_km", "autonomy", "vehicle_drivetrain_electricengine_kombiremainingelectricrange"],
    id: /(battery_autonomy|autonomie_de_la_batterie|autonomie_batterie|range_electric|ev_range|electric_range)$/,
  },
  // Any other volume, but not a counter: the fuel used since the car was built is no level
  fuel_quantity: {
    domain: "sensor",
    keys: ["fuel_quantity", "fuel_amount", "fuel_level_liters", "vehicle_drivetrain_fuelsystem_remainingfuel"],
    id: /[._](fuel_quantity|quantite_de_carburant)$/,
    test: (s, e) =>
      ["volume", "volume_storage"].includes(s?.attributes?.device_class) &&
      !/^total/.test(s.attributes.state_class || "") &&
      !VP_NOT_FUEL.test(`${e.translation_key || ""} ${e.entity_id}`),
  },
  fuel_level: { domain: "sensor", keys: ["fuel_level", "fuel", "vehicle_drivetrain_fuelsystem_level"], id: /(fuel_level|tanklevelpercent)$/ },
  battery_level: {
    domain: "sensor",
    keys: ["battery_level", "charge_state_battery_level", "charge_state_usable_battery_level", "battery_charge_level", "ev_battery_level", "ev_battery_percentage", "battery_soc", "battery", "vehicle_drivetrain_batterymanagement_header"],
    id: /(battery_level|niveau_de_batterie|niveau_de_la_batterie|state_of_charge|ev_battery_level|hvbattery_charge)$/,
    test: vpDc("battery"),
  },
  location: { domain: "device_tracker", keys: ["location", "vehicle", "parking_location", "position"], test: () => true },
  location_last_activity: { domain: "sensor", keys: ["location_last_activity"], id: /(location_last_activity|derniere_activite_de_localisation)$/ },
  plugged_in: { domain: "binary_sensor", keys: ["plugged_in", "charge_state_conn_charge_cable", "ev_is_plugged_in", "battery_plugged", "ev_battery_is_plugged_in", "charging_cable"], id: /(plugged_in|branche)$/, test: vpDc("plug") },
  charging: { domain: "binary_sensor", keys: ["charging", "is_charging", "battery_charging", "ev_battery_is_charging", "chargingactive"], id: /(_charging|en_charge)$/, test: vpDc("battery_charging") },
  // The integrations that tell them as a text (BMW)
  charging_text: { domain: "sensor", keys: ["vehicle_drivetrain_electricengine_charging_status"] },
  lock_text: { domain: "sensor", keys: ["vehicle_cabin_door_status"] },
  lock_status: { domain: "binary_sensor", keys: ["lock_status"], id: /(lock_status|verrouillage)$/, test: vpDc("lock") },
  lock: { domain: "lock", keys: ["vehicle_state_locked", "lock", "door_locks", "door_lock"], test: () => true },
  outside_temperature: {
    domain: "sensor",
    keys: ["outside_temperature", "outside_temp", "external_temperature", "ambient_temperature", "climate_state_outside_temp"],
    id: /(outside_temperature|outside_temp|temperature_exterieure|external_temperature)$/,
  },
  doors: { domain: "binary_sensor", keys: ["doors", "door_status", "doors_status", "door_lock_status"], id: /(doors?_status|_doors|portes)$/, test: vpDc("door") },
  charge_time: {
    domain: "sensor",
    keys: ["charging_remaining_time", "charge_state_minutes_to_full_charge", "estimated_charging_time", "ev_time_to_full_charge", "remaining_charge_time", "ev_estimated_current_charge_duration", "time_to_full_charge", "estimated_charging_finish_time", "charging_end_time", "vehicle_drivetrain_electricengine_charging_timeremaining"],
    id: /(charging_remaining_time|time_to_full_charge|temps_de_charge_restant)$/,
    // Another duration of the car (its last trip's, say) is no charging time
    test: (s, e) => s?.attributes?.device_class === "duration" && /charg/.test(`${e.translation_key || ""} ${e.entity_id}`),
  },
  // The level the charge stops at: MG / SAIC and BMW, Renault, Škoda, Tesla, Kia / Hyundai (on a home charger)
  charge_limit: {
    domain: "number",
    keys: ["target_soc", "charge_limit_target", "charge_limit", "charge_state_charge_limit_soc", "ev_charge_limits_ac"],
    id: /(target_soc|soc_cible|ziel_soc|charge_limit|charge_limit_soc|target_state_of_charge|limite_de_charge|ladelimit)$/,
  },
  charge_power: { domain: "sensor", keys: ["charging_power", "charge_state_charger_power", "charging_power_kw", "vehicle_powertrain_electric_battery_charging_power"], id: /(charging_power|puissance_de_charge)$/, test: vpDc("power") },
};

/**
 * The entities that can be picked by hand in a vehicle's settings (`ent_<role>`), when the one found is not the right one or
 * none is: the label, the domains, and what is offered beside the car's own entities (its unit or device class).
 */
export const VP_PICKED = {
  mileage: { label: "mileage", domains: ["sensor"], test: vpDc("distance") },
  fuel_level: { label: "s_ent_fuel_level", domains: ["sensor"], test: (s) => s?.attributes?.unit_of_measurement === "%" },
  fuel_range: { label: "s_ent_fuel_range", domains: ["sensor"], test: vpDc("distance") },
  battery_level: { label: "s_ent_battery_level", domains: ["sensor"], test: vpDc("battery") },
  battery_range: { label: "s_ent_battery_range", domains: ["sensor"], test: vpDc("distance") },
  total_range: { label: "s_ent_total_range", domains: ["sensor"], test: vpDc("distance") },
  location: { label: "location", domains: ["device_tracker"], test: () => true },
  plugged_in: { label: "s_ent_plugged_in", domains: ["binary_sensor"], test: vpDc("plug") },
  charge_limit: { label: "charge_limit", domains: ["number"], test: (s) => s?.attributes?.unit_of_measurement === "%" },
  lock: { label: "s_ent_lock", domains: ["lock", "binary_sensor"], test: (s) => s?.entity_id?.startsWith("lock.") || vpDc("lock")(s) },
};

/** The entities offered for a role: the car's own of its domains, then the matching ones that belong to no device (helpers). */
export const vpPickable = (hass, v, role) => {
  const { domains, test } = VP_PICKED[role];
  const picked = v.cfg[`ent_${role}`];
  const ids = Object.keys(hass.states).filter((id) => domains.includes(id.split(".")[0]));
  const own = ids.filter((id) => hass.entities?.[id]?.device_id === v.id);
  const free = ids.filter((id) => !hass.entities?.[id]?.device_id && test(hass.states[id]));
  return [...new Set([...own, ...free, ...(picked ? [picked] : [])])];
};

export const VP_TYRES = ["front_left_pressure", "front_right_pressure", "rear_left_pressure", "rear_right_pressure"];
export const VP_TYRE_IDS = [
  /front_left|left_front|avant_gauche|row1_wheel_left/,
  /front_right|right_front|avant_droit|row1_wheel_right/,
  /rear_left|left_rear|arriere_gauche|row2_wheel_left/,
  /rear_right|right_rear|arriere_droit|row2_wheel_right/,
];
// Bar per unit of the pressure units Home Assistant converts to
export const VP_BAR = { pa: 1e-5, hpa: 1e-3, kpa: 0.01, cbar: 0.01, mbar: 1e-3, bar: 1, psi: 0.0689476 };
// Integrations whose image entities are not pictures of the car
export const VP_PICTURE_SKIP = ["kia_uvo"];

/** Position of a tyre pressure sensor (index in VP_TYRES), -1 when neither its key nor its ID tells. */
export const vpTyrePos = (reg, id) => {
  const k = VP_TYRES.indexOf(reg?.translation_key);
  return k >= 0 ? k : VP_TYRE_IDS.findIndex((re) => re.test(id) || re.test(reg?.translation_key || ""));
};

// The registry by device and by integration, read once for each registry Home Assistant gives (a new object when it
// changes): a drawing asks for them dozens of times, and a house has thousands of entities
const vpRegistries = new WeakMap();
const vpRegistry = (hass) => {
  const entities = hass?.entities;
  if (!entities) return { devices: new Map(), platforms: new Map() };
  let found = vpRegistries.get(entities);
  if (!found) {
    found = { devices: new Map(), platforms: new Map() };
    const file = (map, key, e) => (map.has(key) ? map.get(key).push(e) : map.set(key, [e]));
    for (const e of Object.values(entities)) {
      if (e.device_id) file(found.devices, e.device_id, e);
      if (e.platform) file(found.platforms, e.platform, e);
    }
    vpRegistries.set(entities, found);
  }
  return found;
};

/** All the registry entries of a device. */
export const vpAllOfDevice = (hass, deviceId) => vpRegistry(hass).devices.get(deviceId) || [];

/** The registry entries of an integration. */
export const vpOfPlatform = (hass, platform) => vpRegistry(hass).platforms.get(platform) || [];

/** The registry entries of a device (hidden ones left out). */
export const vpDeviceEntities = (hass, deviceId) => vpAllOfDevice(hass, deviceId).filter((e) => !e.hidden);

/** The entity of a role among a device's entries: by translation key, then entity ID, then state. */
export const vpFindRole = (hass, list, m) => {
  const inDomain = list.filter((e) => e.entity_id.split(".")[0] === m.domain);
  let hit = inDomain.find((e) => m.keys.includes(e.translation_key));
  if (!hit && m.id) hit = inDomain.find((e) => m.id.test(e.entity_id));
  if (!hit && m.test) hit = inDomain.find((e) => hass.states?.[e.entity_id] && m.test(hass.states[e.entity_id], e));
  return hit?.entity_id;
};

/** The devices with an entity of an integration. */
export const vpDevicesOf = (hass, platform) => {
  const ids = [];
  for (const e of vpOfPlatform(hass, platform)) if (e.device_id && !ids.includes(e.device_id)) ids.push(e.device_id);
  return ids;
};

/** The device of an optional integration that matches a vehicle: its name or model word in the device's texts. */
export const vpMatchDevice = (hass, platform, device) => {
  const words = [device?.name_by_user, device?.name, String(device?.model || "").split(" ")[0]].filter(Boolean).map((w) => w.toLowerCase());
  if (!words.length) return undefined;
  return vpDevicesOf(hass, platform).find((id) => {
    const d = hass.devices?.[id];
    const text = [d?.model, d?.name, d?.name_by_user].join(" ").toLowerCase();
    return words.some((w) => text.includes(w));
  });
};

/** The picture of the car: the Renault Picture sensor, an image entity of the car, or its tracker's picture. */
export const vpPictureEntity = (hass, deviceId) => {
  const mine = vpDeviceEntities(hass, deviceId);
  const renault = mine.filter((e) => e.platform === "renault_picture");
  const r = renault.find((e) => e.entity_id.startsWith("sensor.")) || renault[0];
  if (r) return r.entity_id;
  const images = mine.filter((e) => e.entity_id.startsWith("image.") && !VP_PICTURE_SKIP.includes(e.platform) && !e.disabled_by);
  const image = images.find((e) => /render|picture|image|vehicle|car/.test(`${e.translation_key || ""} ${e.entity_id}`)) || images[0];
  if (image) return image.entity_id;
  const tracker = mine.find((e) => e.entity_id.startsWith("device_tracker.") && hass.states?.[e.entity_id]?.attributes?.entity_picture);
  return tracker?.entity_id || null;
};

export const vpPictureUrl = (hass, id) => {
  const s = id ? hass?.states?.[id] : null;
  if (!s || s.state === "unavailable" || s.state === "unknown") return null;
  return s.attributes?.picture_large || s.attributes?.entity_picture || null;
};

/** The sensors of a Vehicle Consumption device, by what they measure. */
export const vpConsumption = (hass, deviceId) => {
  const list = vpDeviceEntities(hass, deviceId).filter((e) => e.entity_id.startsWith("sensor.") && hass.states?.[e.entity_id]);
  if (!list.length) return null;
  const unit = (e) => String(hass.states[e.entity_id].attributes?.unit_of_measurement || "");
  const dc = (e) => hass.states[e.entity_id].attributes?.device_class;
  // The sensor whose attributes carry the months, trips, refuels and lease (translation key "consumption")
  const card = list.find((e) => e.translation_key === "consumption") || list.find((e) => Array.isArray(hass.states[e.entity_id].attributes?.months));
  const avg = list.find((e) => e !== card && /average/.test(`${e.translation_key || ""} ${e.entity_id}`) && /\/\s?100/.test(unit(e))) || list.find((e) => /\/\s?100/.test(unit(e)));
  return {
    device: deviceId,
    card: card?.entity_id,
    next_service: list.find((e) => e.translation_key === "next_service")?.entity_id,
    average: avg?.entity_id,
    cost: list.find((e) => dc(e) === "monetary")?.entity_id,
    distance: list.find((e) => dc(e) === "distance" && !/total|odometer|mileage/.test(e.entity_id))?.entity_id,
    trips: list.find((e) => /trip|trajet/.test(`${e.translation_key || ""} ${e.entity_id}`) && !unit(e))?.entity_id,
    all: list.map((e) => e.entity_id),
  };
};

/** The sensors of an Orange Internet On the move device: data left (and its percentage), expiry. */
export const vpDataPlan = (hass, deviceId) => {
  const list = vpDeviceEntities(hass, deviceId).filter((e) => e.entity_id.startsWith("sensor.") && hass.states?.[e.entity_id]);
  if (!list.length) return null;
  const by = (re) => list.find((e) => re.test(`${e.translation_key || ""} ${e.entity_id}`))?.entity_id;
  return {
    device: deviceId,
    left: by(/left_data$|donnees_restantes$/),
    percent: by(/left_data_percentage|pourcentage/) || list.find((e) => hass.states[e.entity_id].attributes?.unit_of_measurement === "%")?.entity_id,
    expiry: by(/expiry_date|date_d_?expiration/),
  };
};

// ── OnStar2MQTT: the cars of General Motors, over MQTT ──
// The same in ha-vehicle-card (entity-discovery.js, prefix rn) and ha-vehicle-panel (discovery.js, prefix vp).
// No translation keys there: the car is told by its device (the maker, and "2016 Terrain" as a model), its entities by
// the end of their entity ID, always made from English names.
const VP_ONSTAR_MAKERS = ["buick", "cadillac", "chevrolet", "gmc", "holden", "hummer"];
const VP_ONSTAR_IDS = {
  mileage: /_(odo_read|odometer)(_mi)?$/,
  fuel_range: /_(fuel|gas)_range(_mi)?$/,
  fuel_quantity: /_fuel_(remaining|amount|level_in_(lit|gal))(_gal)?$/,
  fuel_level: /_fuel_level$/,
  battery_level: /_(charge_state|ev_battery_level)$/,
  battery_range: /_ev_range(_mi)?$/,
  outside_temperature: /_ambient_air_temperature(_f)?$/,
};
export const VP_ONSTAR_TYRE = /(_(left|right)_(front|rear)_tire_pressure|_tire_pressure_(left|right)_(front|rear))(_in)?(_psi)?$/;
// Commands that only fetch a document, or that need a value: no buttons unless they are asked for.
export const VP_ONSTAR_HIDDEN = /_command_(dumpdiagnostics|getvehicledetails|getonstarplan|getevchargingmetrics|refreshevchargingmetrics|getvehiclerecallinfo|getwarrantyinfo|setchargeleveltarget)$/;

const vpSlug = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

// The sensors of the last poll and of the commands: a device of its own, named after the car"s.
const VP_ONSTAR_STATUS = " Command Status Monitor Sensors";

/** A car of OnStar2MQTT, among the devices of MQTT. */
export const vpIsOnstar = (hass, deviceId) => {
  const d = hass?.devices?.[deviceId];
  if (!d || !VP_ONSTAR_MAKERS.includes(String(d.manufacturer || "").toLowerCase()) || !/^\d{4} ./.test(d.model || "") || String(d.name || "").endsWith(VP_ONSTAR_STATUS)) return false;
  return vpDeviceEntities(hass, deviceId).some((e) => e.platform === "mqtt" && e.entity_id.startsWith("sensor."));
};

/** What OnStar2MQTT leaves out of the car"s device: its tracker (no device at all), and its last poll (another device). */
export const vpOnstarOutside = (hass, deviceId) => {
  const name = hass.devices?.[deviceId]?.name;
  const out = {};
  if (!name) return out;
  const tracker = new RegExp(`^device_tracker\\.${vpSlug(name)}(_\\d+)?$`);
  for (const e of vpOfPlatform(hass, "mqtt")) {
    if (!e.device_id && tracker.test(e.entity_id)) out.location = e.entity_id;
    else if (e.device_id === deviceId || (e.device_id && hass.devices[e.device_id]?.name === name + VP_ONSTAR_STATUS)) {
    }
  }
  return out;
};

/** The sensor of a role of an OnStar2MQTT car (not the odometers of its trips nor of its charges), if it has one. */
export const vpOnstarRole = (list, role) =>
  list.find((e) => e.entity_id.startsWith("sensor.") && VP_ONSTAR_IDS[role].test(e.entity_id) && !/_ev_(trip|charging)_odometer$/.test(e.entity_id))?.entity_id;

/** Its four tyres, once each: the same pressure is told in kPa and in psi. */
export const vpOnstarTyres = (list) => {
  const at = new Map();
  const psi = (e) => Number(/_psi$/.test(e.entity_id));
  for (const e of list.filter((x) => x.entity_id.startsWith("sensor.") && VP_ONSTAR_TYRE.test(x.entity_id)).sort((a, b) => psi(a) - psi(b))) {
    const pos = vpTyrePos(e, e.entity_id);
    if (!at.has(pos)) at.set(pos, e.entity_id);
  }
  return [...at.values()];
};


/** Everything the panel shows of a vehicle, from its settings (device id, optional devices and name). */
export const vpVehicle = (hass, cfg) => {
  const id = cfg?.device_id;
  const device = hass?.devices?.[id];
  if (!device) return { id, missing: true, cfg: cfg || {} };
  const list = vpDeviceEntities(hass, id);
  const ent = {};
  const onstar = vpIsOnstar(hass, id);
  for (const [role, m] of Object.entries(VP_ROLES)) ent[role] = onstar && VP_ONSTAR_IDS[role] ? vpOnstarRole(list, role) : vpFindRole(hass, list, m);
  // Its tracker belongs to no device
  if (onstar) Object.assign(ent, vpOnstarOutside(hass, id));
  for (const role of Object.keys(VP_PICKED)) {
    const picked = cfg[`ent_${role}`];
    if (!picked || !hass.states?.[picked]) continue;
    // The one picked replaces the others that tell the same
    if (role === "lock") {
      ent.lock = ent.lock_status = ent.lock_text = undefined;
      ent[picked.startsWith("lock.") ? "lock" : "lock_status"] = picked;
    } else ent[role] = picked;
    // The fuel range is then what the battery leaves of the total, unless it is picked too
    if (role === "total_range" && !hass.states[cfg.ent_fuel_range]) ent.fuel_range = undefined;
  }
  const onstarTyres = onstar ? vpOnstarTyres(list) : null;
  const tyres = list
    .filter((e) => (onstarTyres ? onstarTyres.includes(e.entity_id) : e.entity_id.startsWith("sensor.") && (VP_TYRES.includes(e.translation_key) || hass.states?.[e.entity_id]?.attributes?.device_class === "pressure")))
    // The pressures advised (BMW) are not measured
    .filter((e) => !/target/.test(e.translation_key || ""))
    .map((e) => ({ id: e.entity_id, pos: vpTyrePos(e, e.entity_id) }))
    .sort((a, b) => (a.pos < 0 ? 9 : a.pos) - (b.pos < 0 ? 9 : b.pos));
  const buttons = list.filter((e) => e.entity_id.startsWith("button.") && !e.disabled_by && !(onstar && VP_ONSTAR_HIDDEN.test(e.entity_id))).map((e) => e.entity_id);
  const consumptionDevice = cfg.consumption_device || vpMatchDevice(hass, "vehicle_consumption", device);
  const dataDevice = cfg.data_device || vpMatchDevice(hass, "orange_internet_on_the_move", device);
  const picture = cfg.picture_entity || vpPictureEntity(hass, id);
  const charger = cfg.charger_device && hass.devices?.[cfg.charger_device] ? vpDeviceEntities(hass, cfg.charger_device).map((e) => e.entity_id).filter((e) => hass.states?.[e]) : [];
  return {
    id,
    cfg,
    name: cfg.name || device.name_by_user || device.name || id,
    // The plate typed in the settings (written as on its country's plates), else the device's name when it is one
    plate: cfg.plate ? vpPlateOption(cfg.plate, cfg.plate_country) : vpPlateFromName(device.name, cfg.plate_country) || vpPlateFromName(device.name_by_user, cfg.plate_country),
    model: [device.manufacturer, device.model].filter(Boolean).join(" "),
    ent,
    tyres,
    buttons,
    picture,
    consumption: consumptionDevice ? vpConsumption(hass, consumptionDevice) : null,
    data: dataDevice ? vpDataPlan(hass, dataDevice) : null,
    charger,
  };
};

/** The Stations sensors of Carburants France (one per config entry): their stations and fuels in the attributes. */
export const vpStationSources = (hass) =>
  vpOfPlatform(hass, "carburants_france")
    .filter((e) => e.entity_id.startsWith("sensor.") && Array.isArray(hass.states?.[e.entity_id]?.attributes?.stations))
    .map((e) => e.entity_id);

/** The entities of Tankerkönig (built into Home Assistant): a price sensor by station and fuel, and whether it is open. */
export const vpTankerkoenigSources = (hass) =>
  vpOfPlatform(hass, "tankerkoenig")
    .filter((e) => hass.states?.[e.entity_id])
    .map((e) => e.entity_id);

// What the panel reads of Fuel Compare, by translation key: the road fuels, then what is said of the station. The others
// (last reading, problems, services…) change on their own, and reading them would have the page drawn again for nothing.
const VP_FUEL_COMPARE_KEYS = new Set([
  "e10", "unleaded", "petrol", "premium_unleaded", "premium_unleaded_98", "diesel", "premium_diesel", "lpg", "e85", "cng",
  "station_name", "brand", "address", "latitude", "longitude", "station_tracker", "is_open",
]);

/** The entities of Fuel Compare (fuelcompare_ie, many countries) that the panel shows. */
export const vpFuelCompareSources = (hass) =>
  vpOfPlatform(hass, "fuelcompare_ie")
    .filter((e) => e.device_id && VP_FUEL_COMPARE_KEYS.has(e.translation_key) && hass.states?.[e.entity_id])
    .map((e) => e.entity_id);

/**
 * The Carburants France entities of a fuel ({key, name}), by translation key (best price, target price, low price):
 * by their fuel attribute, else by the fuel's key at the end of the entity ID (sp95 is not sp95_e10).
 */
export const vpFuelEntities = (hass, fuel) => {
  const out = {};
  if (!fuel?.key) return out;
  const tail = new RegExp(`_${fuel.key}(?:_\\d+)?$`);
  const list = vpOfPlatform(hass, "carburants_france").filter(
    (e) => ["best_price", "target_price", "low_price"].includes(e.translation_key) && hass.states?.[e.entity_id],
  );
  for (const e of list) if (hass.states[e.entity_id].attributes?.fuel === fuel.name) out[e.translation_key] ||= e.entity_id;
  for (const e of list) if (tail.test(e.entity_id)) out[e.translation_key] ||= e.entity_id;
  return out;
};

/** The sensors of the Maintenance integration that carry its items (attribute maintenance: true). */
export const vpMaintenanceSources = (hass) =>
  vpOfPlatform(hass, "maintenance")
    .filter((e) => hass.states?.[e.entity_id]?.attributes?.maintenance === true)
    .map((e) => e.entity_id);
