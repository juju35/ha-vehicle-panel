// ── The stations of the Fuel tab's map ──
// What the map of the Carburants France card (carburants-france-map-card) says of a station, copied here as the
// repositories stay independent (change both by hand): its logo, the price on its pin, its opening and its details.
import { vpEsc, vpPriceDigits, vpRelative } from "./core.js";
import { vpOpen } from "./rich.js";
import { VP_FUEL_COLORS } from "./totem.js";
import { vpDirLink } from "./views.js";

// The logos of the brands: file, then the names it stands for when they differ, in lower case without accents nor
// punctuation. A name of 4 letters or more also matches the start of a longer one: any for a brand ("Carrefour Market"),
// whole words for the name of a station (Fina is not the brand of "Final Stop Garage").
// Served by the panel (frontend/brands): the stations outside France, where Carburants France is not installed.
const VP_OWN_BRANDS =
  "agip aral aramco arco avia bp caltex chevron circle_k:circlek elf eni:eni,enilive esso fina gulf hem hoyer jet mobil oil omv pemex q1 " +
  "repsol shell star:star,orlen,orlenstar,starorlen tamoil texaco totalenergies:totalenergies,total westfalen";
// Served by Carburants France (frontend/brands)
const VP_BRAND_FILES =
  "total_access:totalaccess,totalenergiesaccess 8_a_huit:8ahuit,8a8,huitahuit aldi_nord:aldi atac auchan bricomarche carrefour " +
  "casino:casino,petitcasino colruyt cora costco dyneff elan fulli g20 geant_casino:geantcasino,geant " +
  "hyper_u:hyperu,superu,uexpress,systemeu,marcheu,utile,u intermarche leader_price:leaderprice leclerc:eleclerc,leclerc lidl " +
  "match:match,supermarchematch maximarche migrol monoprix netto proxi renault roady rompetrol spar vito weldom";
// The longest name first: "totalaccess" before "total"
const VP_BRANDS = [[VP_OWN_BRANDS, true], [VP_BRAND_FILES, false]]
  .flatMap(([files, own]) => files.split(" ").map((b) => ({ file: b.split(":")[0], names: b.split(":").pop(), own })))
  .flatMap(({ file, names, own }) => names.split(",").map((name) => ({ name, file, own })))
  .sort((a, b) => b.name.length - a.name.length);
const vpPlain = (text) => String(text || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** What a brand can be the start of: its text, and that text up to each of its words, all without spaces. */
const vpStarts = (text) => vpPlain(text).split(/[^a-z0-9]+/).filter(Boolean).reduce((all, word) => [...all, (all.at(-1) || "") + word], []);
// "Star" is also a word like any other, and begins the names of towns (Starnberg)
const vpLong = (name) => name.length >= 4 && name !== "star";
// The logos that are a tile of their own, and the one in white
const VP_LOGO_CLASS = { total_access: "own", hoyer: "own", omv: "own", roady: "dark" };
// Logos that failed to load: their initials straight away the next time
export const vpFailedLogos = new Set();

/** A station's logo: the one shipped for its brand or its name, else the one found on the web. Without Carburants France
 *  (logos: false), only those of the panel. */
export const vpStationLogo = (s) => {
  for (const text of [s.brand, s.station_name]) {
    const starts = vpStarts(text);
    const key = starts.at(-1);
    const hit = key && VP_BRANDS.find((b) => key === b.name || (vpLong(b.name) && (text === s.brand ? key.startsWith(b.name) : starts.includes(b.name))));
    if (hit && (hit.own || s.logos !== false)) return { src: `${hit.own ? "/vehicle_panel" : "/carburants_france_static"}/brands/${hit.file}.png`, cls: VP_LOGO_CLASS[hit.file] || "" };
  }
  return s.logos !== false && /^https:\/\//.test(String(s.logo || "")) ? { src: s.logo, cls: "" } : null;
};

const vpInitials = (name) => {
  const words = String(name || "").replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || "").slice(0, 2)).toUpperCase() || "⛽";
};

/** The colour behind a brand's initials, always the same one for a brand. */
const vpBrandColor = (name) => {
  const colors = ["#1565c0", "#2e7d32", "#c62828", "#6a1b9a", "#b45309", "#00838f", "#4e342e", "#283593"];
  return colors[[...String(name || "")].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0) % colors.length];
};

/** The badge of a fuel in its pump colour, with its EU identifier (EN 16942) unless its name says it. */
const vpFuelBadge = (f) => {
  const label = f.short || { gazole: "Gazole", sp95: "SP95", sp98: "SP98", e10: "SP95", e85: "E85", gplc: "GPLc", super_e10: "E10", super_e5: "E5", diesel: "Diesel" }[f.key];
  if (!label) return `<span>${vpEsc(f.name)}</span>`;
  const code = { gazole: "B7", sp95: "E5", sp98: "E5", e10: "E10" }[f.key];
  return `<span class="fbadge ${vpEsc(f.key)}" style="--fb:${f.color || VP_FUEL_COLORS[f.key]}" title="${vpEsc(f.name)}">${label}${code ? `<i>${code}</i>` : ""}</span>`;
};

/** The lowest price in stock of each fuel. */
export const vpLowest = (stations, fuels) => {
  const best = {};
  for (const { key } of fuels)
    for (const s of stations) {
      const f = s.fuels?.[key];
      if (f?.available && Number.isFinite(f.price) && !(best[key] <= f.price)) best[key] = f.price;
    }
  return best;
};

/** The stations with a position; those out of every fuel are left out (and counted) unless asked for. */
export const vpOnMap = (data, all) => {
  const placed = data.stations.filter((s) => Number.isFinite(s.latitude) && Number.isFinite(s.longitude));
  const stocked = placed.filter((s) => data.fuels.some((f) => s.fuels?.[f.key]?.available || s.fuels?.[f.key]?.unpriced));
  return { shown: all ? placed : stocked, hidden: placed.length - stocked.length };
};

/** The fuel a pin shows: the one picked, else the cheapest in stock, else one that is out (a shortage first). */
export const vpPinFuel = (s, fuels, picked) => {
  if (picked) return { ...picked, ...s.fuels?.[picked.key], sold: Boolean(s.fuels?.[picked.key]) };
  const sold = fuels.filter((f) => s.fuels?.[f.key]).map((f) => ({ ...f, ...s.fuels[f.key], sold: true }));
  return sold.filter((f) => f.available).sort((a, b) => a.price - b.price)[0] || sold.find((f) => f.rupture) || sold[0] || { sold: false };
};

/** A price on the map, in the currency of its station. */
const vpFuelPrice = ({ price, currency = "€" }, lang) => `${new Intl.NumberFormat(lang, { minimumFractionDigits: vpPriceDigits(price), maximumFractionDigits: vpPriceDigits(price) }).format(price)} ${currency}`;

/** A station's pin: its logo, its name and its price, in green for the best one, in amber when it is out of stock. */
export const vpStationPin = (ctx, s, { fuels, picked, best, count }) => {
  const f = vpPinFuel(s, fuels, picked);
  const cls = !f.sold ? "none" : !f.available ? (f.rupture ? "out" : "") : count > 1 && best[f.key] === f.price ? "best" : "";
  const price = !f.sold ? "—" : f.available ? vpFuelPrice(f, ctx.lang) : ctx.t(f.rupture ? "out_of_stock" : "sm_no_price");
  const logo = vpStationLogo(s);
  const name = s.brand || s.station_name;
  const initials = vpEsc(vpInitials(name));
  const mark = logo && !vpFailedLogos.has(logo.src)
    ? `<img class="${logo.cls}" src="${vpEsc(logo.src)}" alt="" referrerpolicy="no-referrer" data-initials="${initials}" data-color="${vpBrandColor(name)}">`
    : `<span class="ini" style="background:${vpBrandColor(name)}">${initials}</span>`;
  return `<div class="fpin ${cls}" title="${vpEsc([s.station_name, f.name].filter(Boolean).join(" · "))}">${mark}<span class="ptext"><b>${vpEsc(s.station_name)}</b><span class="price">${!picked && f.available ? `${vpFuelBadge(f)} ` : ""}${vpEsc(price)}</span></span></div>`;
};

/** What to say of a station's opening (vpOpen): {key, text}, null when it gives no hours. */
export const vpOpeningText = (ctx, o) => {
  const { t, lang } = ctx;
  if (!o) return null;
  if (o.open) {
    if (!o.closes && !o.always && !o.pump) return { key: "open", text: t("open") };
    if (o.closes) return { key: "open", text: t("open_until", { t: o.closes }) };
    return o.pump ? { key: "pump", text: t("sm_automate") } : { key: "open", text: t("open_24") };
  }
  if (!o.opens) return { key: "closed", text: t("closed") };
  if (!(o.days > 1)) return { key: "closed", text: t("closed_opens", { t: o.opens }) };
  // 5 January 2026 is a Monday
  const day = new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" }).format(Date.UTC(2026, 0, 5 + o.day, 12));
  return { key: "closed", text: t("sm_opens_day", { d: day, t: o.opens }) };
};

/** A station's details: brand, address, distance, opening, every price with its age, and the way there. */
export const vpStationPopup = (ctx, s, { fuels, best, count, searched }) => {
  const { t, lang, now } = ctx;
  const opening = vpOpeningText(ctx, vpOpen(s, now));
  const rows = fuels
    .filter((f) => s.fuels?.[f.key])
    .map((f) => {
      const x = s.fuels[f.key];
      const value = x.available ? `<b class="${count > 1 && best[f.key] === x.price ? "good" : ""}">${vpEsc(vpFuelPrice(x, lang))}</b>` : `<span class="${x.rupture ? "warn" : "m"}">${vpEsc(t(x.rupture ? "out_of_stock" : "sm_no_price"))}</span>`;
      const since = x.available ? x.updated : x.rupture ? x.rupture_since : x.rupture_end;
      return `<tr><td>${vpFuelBadge(f)}</td><td>${value}</td><td class="m">${vpEsc(since ? vpRelative(since, lang, now) : "")}</td></tr>`;
    })
    .join("");
  const city = String(s.city || "");
  const place = city && city === city.toUpperCase() ? city.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (m) => m.toUpperCase()) : city;
  const address = [s.address, place].filter(Boolean).join(", ");
  const distance = s.distance != null && Number.isFinite(Number(s.distance)) ? `${new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(s.distance)} km` : "";
  return `<div class="n">${vpEsc(s.station_name)}</div>${s.brand ? `<div class="m">${vpEsc(s.brand)}</div>` : ""}${searched && s.followed ? `<div class="followed">★ ${vpEsc(t("sm_followed"))}</div>` : ""}
    <div class="m">${vpEsc([address, distance].filter(Boolean).join(" · "))}</div>${opening ? `<div class="opening ${opening.key}">${vpEsc(opening.text)}</div>` : ""}
    ${rows ? `<table><tbody>${rows}</tbody></table>` : ""}<div class="acts">${vpDirLink(ctx, s.latitude, s.longitude)}</div>`;
};
