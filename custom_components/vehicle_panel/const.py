"""Constants for the Vehicle Panel integration."""

DOMAIN = "vehicle_panel"
VERSION = "2.14.0"

# Files served by the integration, and the sidebar panel (its own path, not /vehicle_panel,
# so the frontend's panel route never shadows the files)
URL_BASE = f"/{DOMAIN}"
PANEL_URL = f"{URL_BASE}/vehicle-panel.js"
I18N_URL = f"{URL_BASE}/i18n"
VENDOR_URL = f"{URL_BASE}/vendor"
BRANDS_URL = f"{URL_BASE}/brands"
PANEL_PATH = "vehicles"
PANEL_ICON = "mdi:car"
# The sidebar title, in Home Assistant's language (the sidebar has one title for every user)
PANEL_TITLES = {
    "en": "Vehicles",
    "fr": "Voitures",
    "de": "Fahrzeuge",
    "es": "Vehículos",
    "it": "Veicoli",
    "nl": "Voertuigen",
    "pt": "Veículos",
    "pl": "Pojazdy",
    "sr": "Возила",
    "sr-Latn": "Vozila",
    "ro": "Vehicule",
    "da": "Køretøjer",
    "sv": "Fordon",
    "bg": "Превозни средства",
    "ru": "Автомобили",
    "uk": "Автомобілі",
    "hu": "Járművek",
    "sk": "Vozidlá",
    "cs": "Vozidla",
    "sl": "Vozila",
    "lv": "Transportlīdzekļi",
    "el": "Οχήματα",
}

# The supported connected car integrations: their vehicles are offered even without a device_tracker. Not Tesla's: they
# also have energy sites and wall connectors, with sensors, and their cars have a device_tracker.
CAR_DOMAINS = (
    "renault",
    "volvo",
    "skoda",
    "subaru",
    "nissan_leaf",
    "stellantis_vehicles",
    "kia_uvo",
    "mbapi2020",
    "toyota",
    "vag_connect",
    "volkswagencarnet",
    "myskoda",
    "uconnect",
    "polestar_api",
    "fordpass",
)

# Integrations whose entities the setup offers (the panel also reads Vehicle Consumption, Renault Picture and
# Orange Internet On the move devices, found from the vehicle's device)
FUEL_DOMAIN = "carburants_france"
MAINTENANCE_DOMAIN = "maintenance"

# Options of the config entry: the vehicles (one dict each, keyed by device id) and the panel's settings
CONF_VEHICLES = "vehicles"
CONF_FUEL_ENTITIES = "fuel_entities"
CONF_MAINTENANCE_ENTITIES = "maintenance_entities"
CONF_LOW_RANGE = "low_range"
# The vehicles' location (place, map, directions) shown to administrators only
CONF_LOCATION_ADMINS_ONLY = "location_admins_only"
# The vehicles' trips (tab, lists, kilometres day by day) shown to administrators only
CONF_TRIPS_ADMINS_ONLY = "trips_admins_only"
# The chargers of the Charging tab (one dict each: its device, a name), beside those chosen for a vehicle
CONF_CHARGERS = "chargers"
# Sent when the options change, for the panels already open
SIGNAL_SETTINGS = f"{DOMAIN}_settings"
# The header on phones: "normal" (90 px) or "tall" (118 px, the scene under the title)
CONF_PHONE_HEADER = "phone_header"
PHONE_HEADERS = ("normal", "tall")
CONF_DEVICE_ID = "device_id"
# Per vehicle (all optional): a name, plate and its department, the lease contract (and the price of a kilometre
# over it), the tank, the devices of the optional integrations (consumption, data plan, home charger),
# and the entities picked by hand (ent_*)
VEHICLE_KEYS = {
    "name": str,
    "plate": str,
    "plate_department": str,
    "plate_country": str,
    "plate_ev": str,
    "lease_km": int,
    "lease_months": int,
    "lease_start": str,
    "lease_start_km": int,
    "extra_km_price": float,
    "tank_l": int,
    "picture_entity": str,
    # The picture chosen in the panel: an address, or a car of the catalogue (juju35/vehicle-images) and its paint
    "image": str,
    "car": str,
    "paint": str,
    "consumption_device": str,
    "data_device": str,
    "charger_device": str,
    "ent_mileage": str,
    "ent_fuel_level": str,
    "ent_fuel_range": str,
    "ent_battery_level": str,
    "ent_battery_range": str,
    "ent_total_range": str,
    "ent_location": str,
    "ent_plugged_in": str,
    "ent_charge_limit": str,
    "ent_lock": str,
    "tyre_limit": float,
    "co_limit": float,
    "actions": str,
    "style": str,
    "bay": str,
    "door": str,
    "light": str,
    "temp": str,
    "motion": str,
    "co": str,
    "tap": str,
    "hold": str,
}
DEFAULT_LOW_RANGE = 100
