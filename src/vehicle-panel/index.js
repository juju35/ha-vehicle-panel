// Entry point: the modules in their original order. scripts/build-frontend.mjs (scripts/bundle.mjs) concatenates them
// in this order into the single module the integration serves.
import "./core.js";
import "./discovery.js";
import "./model.js";
import "./rich.js";
import "./plate.js";
import "./totem.js";
import "./scene.js";
import "./styles.js";
import "./views.js";
import "./stations.js";
import "./tabs.js";
import "./fold-css.js";
import "./fold.js";
import "./phone.js";
import "./equipment.js";
import "./features.js";
import "./header-icons.js";
import "./header-kit.js";
import "./header-scenes.js";
import "./header.js";
import "./atlas.js";
import "./stations-map.js";
import "./morph.js";
import "./panel.js";
// The assembled module's own exports (the other `export`s only join the modules)
export { VEHICLE_PANEL_VERSION, VP_EN, VP_LANGS, vpFmt, vpLang, vpLoadStrings, vpStringCache, vpT } from "./core.js";
export { vpTyrePos, vpVehicle } from "./discovery.js";
export { vpDaily, vpLease, vpLevel, vpLocked, vpRange, vpStations, vpStatus, vpUrgency, vpWeekly } from "./model.js";
export { vpBest, vpCard, vpCarFuel, vpChecks, vpDirections, vpFuelData, vpLeaseCurve, vpLeaseInfo, vpMaintenanceItems, vpMonthDriven, vpOpen, vpStationsFor, vpWeek } from "./rich.js";
export { vpPlateFormat, vpPlateOption, vpPlateSvg } from "./plate.js";
export { vpLowest, vpOnMap, vpOpeningText, vpPinFuel, vpStationLogo, vpStationPin, vpStationPopup } from "./stations.js";
export { VpStationsMap } from "./stations-map.js";
export { vpTotemSvg } from "./totem.js";
export { vpPhone } from "./phone.js";
export { VehiclePanel } from "./panel.js";
