import { vpMapCard, vpDirLink, VP_ICON_CAR } from "./views.js";
import { vpEsc, vpFmt, vpState, vpRelative } from "./core.js";
import { vpGauges } from "./features.js";
import { vpRange } from "./model.js";
import { vpSeg } from "./tabs.js";
import { vpPictureUrl } from "./discovery.js";
export const VP_EXTRA_STYLE = `
.equipment{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start;max-width:1060px;width:100%;margin:auto}
@media(max-width:720px){.equipment .minis{grid-template-columns:repeat(2,minmax(0,1fr))}.equipment .mini b{font-size:15px}.equipment{grid-template-columns:minmax(0,1fr)}}
.equipment .mini{padding:14px}.equipment .mini b{font-size:18px;margin-top:5px}
.atlas{height:clamp(340px,56vh,720px);border-radius:14px;isolation:isolate;margin-top:12px}
.carpin,.homepin{display:flex;flex-direction:column;align-items:center;background:white;border-radius:12px;color:#234;box-shadow:0 3px 12px #0004}
.carpin img,.carpin svg{height:32px;width:68px;object-fit:contain}
.homepin{font-size:30px;width:40px;margin:auto}.atlas .leaflet-popup-content{color:#234}
.seg{flex-wrap:wrap}

.make svg{display:block;width:24px;height:24px;fill:currentColor}
.meter{margin:8px 0}.meter .h{font-size:13px;margin:0 0 6px}
.illustration{overflow:hidden;border-radius:12px;background:linear-gradient(#89bfe9,#edf6fa 85%,#a7b3bd 85%);margin-bottom:14px}
.illustration>svg,.illustration>.scene{display:block;width:100%;height:auto;position:static}
.co-alert{outline:2px solid #d93838}
[data-act=gesture],summary{cursor:pointer}
summary .item{display:inline-flex;width:calc(100% - 24px)}
details[open] .s{margin:8px 20px}
@media(max-width:600px){.grid2 .cards{grid-template-columns:1fr!important}.acts{flex-wrap:wrap}}
`;
const vpLayers = {
  osm: ["OpenStreetMap", "https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
  france: ["OSM France", "https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png"],
  ign: [
    "IGN",
    "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&FORMAT=image/png",
  ],
  aerial: [
    "IGN · Ortho",
    "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image/jpeg",
  ],
};
export const vpAtlas = (ctx) => {
  if (!ctx.vehicles.some((v) => v.ent?.location)) return "";
  const choices = [["ha", "Home Assistant"], ...Object.entries(vpLayers).map(([k, v]) => [k, v[0]])];
  return `<div class="c"><div class="h"><b>${vpEsc(ctx.t("s_map"))}</b>${vpSeg("base", choices, ctx.base)}</div>
  ${ctx.base === "ha" ? "" : `<style>${VP_MAP_CSS}</style><div class="atlas" data-layer="${vpEsc(ctx.base)}"></div>`}</div>${vpMapCard({ ...ctx, maps: ctx.maps && ctx.base === "ha" })}`;
};
export const vpMountAtlas = (panel, ctx) => {
  const slot = panel.shadowRoot.querySelector?.(".atlas");
  if (panel._atlas && panel._atlas.getContainer() !== slot) {
    panel._atlas.remove();
    panel._atlas = null;
    panel._points = null;
    panel._pointKey = null;
    panel._mapSlot = null;
  }
  if (!slot) return;
  const L = (panel._leaflet ||= vpLeaflet());
  const map = (panel._atlas ||= L.map(slot, { attributionControl: true, fadeAnimation: false }).setView([46.5, 2], 5));
  if (!panel._points || panel._mapSlot !== slot) {
    panel._mapSlot = slot;
    const [, url] = vpLayers[ctx.base];
    const attr =
      ctx.base === "ign" || ctx.base === "aerial"
        ? "© IGN"
        : '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' + (ctx.base === "france" ? " · OpenStreetMap France" : "");
    L.tileLayer(url, { maxZoom: 19, attribution: attr }).addTo(map);
    panel._points = L.layerGroup().addTo(map);
    panel._pointKey = null;
  }
  const { hass, t, lang } = ctx;
  const points = [];
  const add = (attributes, icon, body) => {
    const { latitude: lat, longitude: lon } = attributes || {};
    if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) points.push({ lat, lon, icon, body });
  };
  add(hass.config, '<span class="homepin">⌂</span>', vpEsc(t("at_home")));
  for (const v of ctx.vehicles) {
    const tracker = hass.states[v.ent?.location];
    if (!tracker || ["unknown", "unavailable"].includes(tracker.state)) continue;
    const pos = tracker.state === "home" && Number.isFinite(hass.config?.latitude) ? hass.config : tracker.attributes;
    const photo = vpPictureUrl(hass, v.picture);
    const km = vpRange(hass, v);
    const img = photo ? `<img src="${vpEsc(photo)}" alt="">` : VP_ICON_CAR;
    const icon = `<div class="carpin">${img}<b>${vpEsc(v.name)}</b>${km == null ? "" : vpFmt(km, lang) + " km"}</div>`;
    const body = `<b>${vpEsc(v.name)}</b> · ${vpEsc(vpRelative(tracker.last_updated, lang, ctx.now))}${vpGauges(ctx, v)}${vpEsc(vpState(hass, v.ent.mileage))} ${vpDirLink(ctx, pos?.latitude, pos?.longitude)}`;
    add(pos, icon, body);
  }
  const key = JSON.stringify(points);
  if (key === panel._pointKey) return;
  const first = panel._pointKey === null;
  panel._pointKey = key;
  panel._points.clearLayers();
  points.forEach(({ lat, lon, icon, body }, i) => {
    const n = points.slice(0, i).filter((p) => p.lat === lat && p.lon === lon).length;
    L.marker([lat, lon], { icon: L.divIcon({ className: "pin", html: icon, iconSize: [100, 65], iconAnchor: [50, 65 + n * 68] }) })
      .addTo(panel._points)
      .on("click", () => {
        if (slot.clientWidth < 480) {
          const center = map.project([lat,lon]).subtract([0,72]);
          map.setView(map.unproject(center), map.getZoom(), {animate:false});
        }
      })
      .bindPopup(body, { minWidth: Math.min(190, slot.clientWidth - 70), maxWidth: Math.min(280, slot.clientWidth - 55), autoPanPadding: [15, 20] });
  });
  if (first && points.length)
    map.fitBounds(
      points.map((p) => [p.lat, p.lon]),
      { paddingTopLeft: [60, 150], paddingBottomRight: [60, 50], maxZoom: 15 },
    );
};
