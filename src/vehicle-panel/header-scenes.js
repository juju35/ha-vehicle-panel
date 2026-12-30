// ── The top bar's scene of each tab ──
// One place per tab: in front of the house, the map, a country road, the dashboard, the fuel station, the charger under
// a solar carport, the garage, the workshop, the showroom, the car's plan. Each takes what it shows from header.js
// (plain values, a missing one left out) and `n`, whether it is night; it returns { back, behind, scene }: what runs
// over the whole width behind it, what is drawn left of the scene too, and the scene (500 × 80, the ground at y 80).
import { evScene, EV_VEHICLES } from "./equipment.js";
import {
  HK_TONES,
  hkA,
  hkBush,
  hkC,
  hkCar,
  hkCloud,
  hkDefs,
  hkF,
  hkGauge,
  hkGlow,
  hkHouse,
  hkIcon,
  hkId,
  hkL,
  hkMark,
  hkMoon,
  hkR,
  hkShade,
  hkSpeed,
  hkSun,
  hkT,
  hkTag,
  hkTile,
  hkTree,
} from "./header-kit.js";
import { vpPlateSvg } from "./plate.js";
import { VP_FUEL_COLORS, VP_TOTEM_LABELS } from "./totem.js";

const HK_NIGHT = "linear-gradient(90deg, #1b2f52 0%, #15284a 40%, #0f1f3d 75%, #0a1830 100%)";
const HK_DAY = "linear-gradient(90deg, #f1f8ff 0%, #e2f1fd 40%, #c3e2f9 75%, #a9d5f4 100%)";
// The sky or the wall of each tab, by day and by night, and its ground (a class of VP_HEADER_STYLE)
export const HK_PLACES = {
  overview: [HK_DAY, HK_NIGHT, "road"],
  map: ["#f6faff", "#111c30", "road"],
  trips: ["linear-gradient(90deg, #fff8ec 0%, #fdeed6 45%, #fbdcb4 78%, #f8c893 100%)", "linear-gradient(90deg, #2a2748 0%, #2b2a50 45%, #3b2f58 78%, #5a3b5e 100%)", "road"],
  consumption: ["linear-gradient(90deg, #effaf5 0%, #ddf3e9 45%, #bfe6d8 100%)", "linear-gradient(90deg, #15332f 0%, #122b2c 45%, #0c1f26 100%)", "dash"],
  fuel: [HK_DAY, HK_NIGHT, "slabs"],
  charging: ["linear-gradient(90deg, #f0fbff 0%, #dcf4fb 45%, #b6e4f3 100%)", "linear-gradient(90deg, #12304a 0%, #0f2740 45%, #0a1a30 100%)", "slabs"],
  garage: ["linear-gradient(90deg, #f6f7ff 0%, #e8ecfd 45%, #ccd8f8 100%)", "linear-gradient(90deg, #20264c 0%, #1b2145 45%, #121735 100%)", "slabs"],
  maintenance: ["linear-gradient(90deg, #fbf6ee 0%, #f6ead8 45%, #eedcc0 100%)", "linear-gradient(90deg, #33291f 0%, #2b2320 45%, #211c1f 100%)", "checks"],
  lease: ["linear-gradient(90deg, #f7f5ff 0%, #ece7fc 45%, #d6cdf5 100%)", "linear-gradient(90deg, #2a2348 0%, #231d40 45%, #181330 100%)", "polished"],
  settings: ["linear-gradient(90deg, #f0f5fb 0%, #dfeaf7 45%, #c6daf0 100%)", "linear-gradient(90deg, #17294a 0%, #132444 45%, #0d1a36 100%)", "ink"],
};

/** Hills over the whole width: [path in a 900 × 80 frame, colour by day, by night]. */
const hkHills = (n, list) =>
  `<svg width="100%" height="80" viewBox="0 0 900 80" preserveAspectRatio="none">${list.map(([d, day, night]) => hkF(d, n ? night : day)).join("")}</svg>`;
/** A pattern over the whole width, above the ground and up to the top of a tall header. */
const hkPattern = (w, h, content, y = 0) => {
  const u = hkId();
  return `${hkDefs(`<pattern id="${u}" y="${y}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${content}</pattern>`)}<rect x="0" y="-80" width="100%" height="160" fill="url(#${u})"/>`;
};
const HK_STARS = [[-210, 12], [-262, 30], [-130, 9], [-74, 24], [-32, 9], [6, 12], [48, 8], [94, 10], [138, 22], [180, 8], [226, 18], [268, 6], [314, 22], [350, 11]];
const hkStars = (n) => (n ? `<g fill="#fff" opacity=".8">${HK_STARS.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${(0.6 + (i % 3) * 0.2).toFixed(1)}"/>`).join("")}</g>` : "");
const hkOrb = (n, x, y, r, color) => (n ? hkMoon(x, y, 7) : hkSun(x, y, r, color));
const HK_GREEN = [["M0 70Q90 56 190 64T380 54T560 60T900 50V80H0Z", "#bfe3b4", "#214454"], ["M0 77Q120 66 260 72T500 66T900 70V80H0Z", "#8fcb70", "#22503d"]];

// ── In front of the house: the cars, each with its range and its lock ──
const hkOverview = (d, n) => {
  const sky = n ? "night" : "day";
  const three = d.cars.length > 2;
  // Up to three cars: [centre, picture width, label's top]
  const places = three ? [[220, 118, 14], [326, 118, 14], [432, 118, 14]] : [[238, 152, 3], [402, 150, 8]];
  const lamp = `${n ? hkGlow(316, 26, 26, 30, "#ffd27a", 0.55) : ""}${hkR(305, 20, 2.2, 60, n ? "#7d8793" : "#5f6b7a", 1)}${hkL("M306 21q0 -5 6 -5h4", n ? "#7d8793" : "#5f6b7a", 2)}${hkR(312, 14.6, 10, 3.4, n ? "#ffe7a6" : "#5f6b7a", 1.5)}`;
  return {
    back: hkHills(n, HK_GREEN),
    scene: [
      hkStars(n),
      hkOrb(n, 478, 15, 8.5),
      hkA("hk-drift", hkCloud(188, 17, 0.7, sky) + (three ? "" : hkCloud(344, 20, 0.6, sky))),
      hkTree(22, 80, 1.35, n),
      hkTree(158, 80, 1.05, n),
      hkHouse(92, 80, 0.107, n),
      three ? "" : lamp,
      hkBush(176, 80, 1, n),
      hkBush(488, 80, 1.2, n),
      ...d.cars.map((c, i) => {
        const [x, w] = places[i];
        return (c.driving ? hkSpeed(x + w * 0.36, n) : "") + hkCar(c, x, 85, w, c.driving);
      }),
      ...d.cars.map((c, i) => (c.icon ? hkTag(places[i][0], places[i][2], c.icon, c.label, c.tone, n) : "")),
    ].join(""),
  };
};

// ── The map: the cars are its pins, those away joined to the home by the way ──
const HK_BLOCKS = [[32, 24, 22, 12], [60, 22, 16, 15], [138, 52, 26, 12], [170, 56, 18, 13], [168, 18, 30, 12], [258, 18, 24, 10], [263, 54, 22, 14], [368, 2, 26, 8], [142, -2, 20, 10]];
const hkMap = (d, n) => {
  const k = (day, night) => (n ? night : day);
  const blue = k("#2f6fde", "#7fb0ff");
  const u = hkId();
  const [land, clear] = k(["#f6faff", "#f6faff"], ["#111c30", "#111c30"]);
  const streets =
    hkR(-392, -80, 900, 160, k("#eaeee6", "#17243a")) +
    hkF("M-92 -80H100L38 20L-62 34L-106 6Z", k("#bfe3ae", "#1f4a3a")) +
    hkF("M298 34L438 22L468 80H308Z", k("#bfe3ae", "#1f4a3a")) +
    hkL("M-392 58C-272 40 -182 74 -62 60S108 30 208 44S388 8 520 18", k("#9fd0f0", "#1f4f7d"), 13) +
    hkL("M-392 14H520M-392 40L520 70M-272 -40L-212 80M-142 -40L-156 80M-32 -40L18 80M128 -40L100 80M218 -40L248 80M348 -40L324 80M468 -40L488 80M38 4L520 -12", k("#fff", "#3a4c69"), 4.4) +
    hkL("M-392 78L28 20L520 48", k("#ffd98a", "#8a6a2c"), 6) +
    `<g fill="${k("#d5dad2", "#24344f")}">${HK_BLOCKS.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5"/>`).join("")}</g>` +
    // It fades into the colour of the bar, under the title
    hkDefs(`<linearGradient id="${u}"><stop offset="0" stop-color="${land}"/><stop offset=".78" stop-color="${land}"/><stop offset="1" stop-color="${clear}" stop-opacity="0"/></linearGradient>`) +
    `<rect x="-420" y="-80" width="496" height="160" fill="url(#${u})"/>`;
  const pin = (c, x, y) =>
    hkF(`M${x - 7} ${y - 11}L${x} ${y}L${x + 7} ${y - 11}Z`, blue) + hkR(x - 39, y - 54, 78, 45, blue, 11) + hkR(x - 37.2, y - 52.2, 74.4, 41.4, k("#fff", "#dfe8f5"), 9.4) + hkCar(c, x, y - 14, 90);
  const home = d.cars.filter((c) => c.home).slice(0, 2);
  const away = d.cars.filter((c) => !c.home).slice(0, home.length > 1 ? 1 : 2);
  const homeX = home.length > 1 ? [92, 180] : [128];
  const awayX = away.length > 1 ? [276, 372] : [360];
  const way = "M128 66C170 34 220 76 262 52S330 40 356 56";
  const compass = `<g transform="translate(464 34)">${hkC(0, 0, 18, k("#fff", "#22314a"), 'stroke="#0b1d33" stroke-opacity=".15"')}${hkF("M0 -14L4.5 0H-4.5Z", "#e03131")}${hkF("M0 14L4.5 0H-4.5Z", k("#9aa8b8", "#8fa2bd"))}${hkC(0, 0, 1.8, "#fff")}</g>`;
  return {
    back: "",
    scene: [
      streets,
      away.length ? hkL(way, "#fff", 5) + hkA("hk-way", hkL(way, blue, 2.8)) : "",
      hkC(128, 68, 12, "#fff") + hkC(128, 68, 10, blue) + hkIcon("home", 128, 67.6, 13, k("#fff", "#10203a")),
      ...home.map((c, i) => pin(c, homeX[i], 56)),
      ...away.map((c, i) => pin(c, awayX[i], 63)),
      away.length === 1 && away[0].distance ? hkTag(home.length > 1 ? 270 : 244, home.length > 1 ? 58 : 12, "distance", away[0].distance, "info", n) : "",
      compass,
    ].join(""),
  };
};

// ── A country road: the last trips on the signs, the kilometres of the day on the milestone ──
const hkTrips = (d, n) => {
  const pole = n ? "#7d8793" : "#8a93a0";
  const cloud = n ? "night" : "warm";
  const sign = (y, color, [label, value], right) =>
    hkF(right ? `M22 ${y}h78l9 8.5l-9 8.5H22Z` : `M100 ${y}H22l-9 8.5l9 8.5h78Z`, color, 'stroke="#fff" stroke-width="1.4"') +
    hkT(right ? 27 : 24, y + 12, 9.2, "#fff", label, { anchor: "start", max: 38 }) +
    hkT(right ? 98 : 95, y + 12, 9.2, "#fff", value, { anchor: "end", max: 32 });
  return {
    back: hkHills(n, [
      ["M330 80L430 22L476 50L548 8L620 54L668 30L740 62L820 34L900 60V80Z", "#d7b9b4", "#3f4468"],
      ["M548 8L530 18.5l9 3l7 -5l8 6l9 -3ZM430 22L414 31.5l9 1l7 -4l9 5l7 -1Z", "#fff", "#b8bfd8"],
      ["M0 72Q120 58 260 66T520 58T760 62T900 56V80H0Z", "#c3d58a", "#2f4a50"],
      ["M0 77Q160 68 330 74T640 68T900 72V80H0Z", "#9cc663", "#28503f"],
    ]),
    scene: [
      hkStars(n),
      hkOrb(n, 470, 20, 10, "#ff9a3c"),
      hkA("hk-drift", hkCloud(196, 15, 0.7, cloud) + hkCloud(352, 12, 0.55, cloud)),
      d.signs.length ? hkR(59, 6, 4, 74, pole, 1.5) : "",
      d.signs[0] ? sign(10, "#1f7a3f", d.signs[0], true) : "",
      d.signs[1] ? sign(31, "#1c5fb0", d.signs[1], false) : "",
      hkBush(28, 80, 1, n),
      hkTree(446, 80, 1.15, n),
      hkTree(474, 80, 1.5, n),
      d.driving ? hkSpeed(282, n) : "",
      hkCar(d.car, 216, 85, 154, d.driving),
      d.km
        ? hkShade(378, 80, 24) +
          hkF("M356 80V46Q356 24 378 24T400 46V80Z", n ? "#c9cfd8" : "#fbfaf4") +
          hkF("M356 47Q356 24 378 24T400 47Z", "#e23b34") +
          hkT(378, 41, 10, "#fff", "KM") +
          hkT(378, 64, 17, "#1d2733", d.km, { max: 38 }) +
          hkT(378, 74.5, 7, "#4a5867", d.when, { max: 38 })
        : "",
    ].join(""),
  };
};

// ── The dashboard: the consumption and the range on the cluster, the weeks or months on the screen ──
const hkConsumption = (d, n) => {
  const color = d.high ? "#ffa94d" : "#4cd98a";
  const dial = (x, p, c, text, unit) =>
    hkC(x, 41, 31, "#131d2b", 'stroke="#33445c" stroke-width="1.6"') + hkGauge(x, 41, 26, p, c, 4.5, "#26354a") + hkT(x, 45, 15, "#fff", text, { max: 38 }) + hkT(x, 56, 6.6, "#a9bacf", unit, { max: 38 });
  const top = Math.max(...d.bars.map((v) => v ?? 0), d.line || 0) || 1;
  const step = 156 / Math.max(1, d.bars.length);
  const chart = d.bars
    .map((v, i) => {
      const h = v == null ? 1.5 : Math.max(2, (v / top) * 38);
      const last = i === d.bars.length - 1;
      return hkR((320 + i * step).toFixed(1), (61 - h).toFixed(1), (step * 0.68).toFixed(1), h.toFixed(1), last ? (d.high ? HK_TONES.warn : HK_TONES.ok) : n ? "#3f5f86" : "#b4d0ee", 2);
    })
    .join("");
  const line = d.line ? hkL(`M318 ${(61 - (d.line / top) * 38).toFixed(1)}H476`, n ? "#ff9a9a" : "#e03131", 1.1, 'stroke-dasharray="3 3" opacity=".75"') : "";
  const shell = n ? "#0d131c" : "#2b333f";
  return {
    back: hkHills(n, [["M0 66Q140 50 300 60T600 50T900 56V80H0Z", "#aadcb8", "#1d4a40"], ["M0 75Q200 64 420 70T900 66V80H0Z", "#86c88f", "#1a4034"]]),
    scene: [
      hkF("M-4 80Q0 2 40 2H244Q284 2 288 80Z", shell) + hkR(6, 6, 272, 70, "#0b111a", 32),
      dial(46, d.level, color, d.value, d.unit),
      dial(238, d.rangeLevel, "#5aa9ff", d.range, d.rangeUnit),
      hkCar(d.car, 142, 66, 96),
      d.diff ? hkT(142, 19, 8, color, d.diff, { max: 74 }) : "",
      hkShade(396, 80, 60) + hkR(388, 66, 16, 14, shell) + hkR(308, 3, 176, 66, shell, 7) + hkR(312, 7, 168, 58, n ? "#17263a" : "#f7fbff", 4),
      hkT(319, 17.5, 8, n ? "#dbe7f5" : "#24405f", d.period, { anchor: "start", max: 90 }),
      hkT(473, 17.5, 8, d.high ? (n ? "#ffc078" : "#a85800") : n ? "#7fe0a3" : "#1b7a3e", d.value, { anchor: "end", max: 50 }),
      chart + line,
    ].join(""),
  };
};

// ── The fuel station: the totem with the followed fuels, the car to fill at the pump ──
const hkFuel = (d, n) => {
  const k = (day, night) => (n ? night : day);
  const u = hkId();
  const pump = (x) =>
    hkShade(x + 13, 80, 18) +
    hkR(x, 30, 27, 50, k("#f7f9fb", "#c5ccd6"), 3) +
    hkR(x, 30, 27, 7, "#d6262b", 3) +
    hkR(x + 3.5, 40, 20, 13, "#14202e", 1.5) +
    hkT(x + 21.5, 49.4, 7, "#7dffb0", d.pump, { anchor: "end", max: 16.5 }) +
    ["#E8A000", "#009A3E", "#0057A8"].map((c, i) => hkR(x + 3.5 + i * 7.5, 57, 5, 9, c, 1)).join("") +
    hkR(x - 3, 77, 33, 3, k("#aab4bf", "#4a5563"), 1);
  const row = (r, i) => {
    const y = 16.5 + i * 11.6;
    return (
      hkR(11, y, 66, 10.4, r.shown ? (d.good ? "#0f5a2e" : "#33404f") : "#0c1219", 1.5) +
      hkR(11, y, 3, 10.4, VP_FUEL_COLORS[r.key] || "#8a96a3") +
      hkT(16.5, y + 7.6, 6.4, "#fff", VP_TOTEM_LABELS[r.key] || r.name, { anchor: "start", max: 31 }) +
      hkT(75.5, y + 8.2, 8.4, "#ffe14d", r.price, { anchor: "end", max: 26 })
    );
  };
  const h = 16 + d.rows.length * 11.6;
  const totem = d.rows.length
    ? hkShade(44, 80, 26) + hkR(39, h, 10, 80 - h, k("#6b7684", "#8b95a3")) + hkR(8, 2, 72, h, "#1a222d", 5, 'stroke="#fff" stroke-width="1.2"') + hkF("M8 14V7q0 -5 5 -5H75q5 0 5 5v7Z", "#d6262b") + hkT(44, 11.4, 8.5, "#fff", d.head, { max: 62 }) + d.rows.map(row).join("")
    : hkTree(44, 80, 1.5, n);
  const shop =
    hkR(398, 34, 92, 46, k("#eef2f6", "#39465a")) +
    hkR(394, 28, 100, 8, k("#d6262b", "#a02226"), 1.5) +
    hkR(404, 41, 48, 28, k("#a9d8f5", "#ffdf8f"), 1.5) +
    hkR(460, 42, 22, 38, k("#7fb9de", "#ffd46b"), 1) +
    hkL("M428 41V69M404 60H452M471 42V80", k("#fff", "#6b5a36"), 1.4) +
    [408, 416, 433, 441].map((x, i) => hkR(x, 61, 6, 8, ["#f08c00", "#2f9e44", "#1c7ed6", "#e03131"][i], 1)).join("");
  const canopy =
    (n ? hkDefs(`<linearGradient id="${u}" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".22"/><stop offset="1" stop-color="#ffe9a8" stop-opacity=".06"/></linearGradient>`) + hkF("M130 18H372L396 80H106Z", `url(#${u})`) : "") +
    hkR(134, 14, 6, 66, k("#c3ccd6", "#6b7787")) +
    hkR(364, 14, 6, 66, k("#c3ccd6", "#6b7787")) +
    hkR(104, 3, 288, 13, k("#fff", "#dfe5ec"), 2) +
    hkR(104, 11, 288, 5, "#d6262b") +
    [160, 205, 250, 295, 340].map((x) => hkR(x - 9, 16, 18, 2.4, k("#e3e9ef", "#fff3b8"), 1)).join("");
  return {
    back: hkHills(n, [["M0 72Q150 60 330 66T640 60T900 62V80H0Z", "#b5dbab", "#1d3a4a"]]),
    scene: [
      hkStars(n),
      n ? hkMoon(484, 14, 6) : hkSun(484, 14, 7.5),
      hkCloud(430, 15, 0.5, n ? "night" : "day"),
      totem,
      shop,
      canopy,
      pump(148),
      pump(330),
      hkCar(d.car, 256, 84, 136),
      d.car ? hkL("M330 48C318 40 316 74 306 60", "#1b232e", 2.6) : "",
      d.tag ? hkTag(256, 17, d.tag.icon, d.tag.text, d.tag.tone, n) : "",
    ].join(""),
  };
};

// ── The charger and its car, under a solar carport, beside the battery ──
const hkCharging = (d, n) => {
  const k = (day, night) => (n ? night : day);
  const color = { charging: "#2f80ed", waiting: "#e8a33d", done: "#2e9d5a", error: "#e5484d" }[d.state] || "#9aa3ae";
  const u = hkId();
  const steel = k("#8b97a5", "#7d8a9b");
  // The charger's own drawing (equipment.js), its energy already on the way when it appears
  const charger = evScene({ state: d.state, dark: n, night: n, backdrop: false, uid: hkId(), label: "", animate: d.animate, img: d.img })
    .replace('<svg class="scene" viewBox="0 0 200 80" role="img" aria-label=""', '<svg x="150" y="3.2" width="226" height="90" overflow="visible" viewBox="0 0 200 80"')
    .replace(/begin="([\d.]+)s"/g, (_, s) => `begin="${(s - 1.8).toFixed(2)}s"`);
  const fill = (76 * Math.min(100, Math.max(0, d.pct ?? 0))) / 100;
  const battery =
    hkShade(56, 80, 34) +
    hkR(24, 6, 26, 7, steel, 2) +
    hkR(62, 6, 26, 7, steel, 2) +
    hkR(14, 11, 84, 66, k("#fff", "#22314a"), 8, `stroke="${steel}" stroke-width="2.6"`) +
    hkDefs(`<clipPath id="${u}"><rect x="18" y="15" width="76" height="58" rx="5"/></clipPath>`) +
    `<g clip-path="url(#${u})">${hkA(d.state === "charging" ? "hk-glow" : "", hkR(18, 15, fill.toFixed(1), 58, color, 0, 'opacity=".28"'))}${hkR(18, 64.9, fill.toFixed(1), 9, color)}</g>` +
    hkT(56, d.note ? 47 : 51, 22, k("#16304d", "#fff"), d.pct == null ? "—" : `${Math.round(d.pct)} %`, { weight: 800, max: 70 }) +
    (d.note ? hkT(56, 60, 8, k("#42526a", "#c3cfde"), d.note, { max: 70 }) : "");
  const cells = Array.from({ length: 11 }, (_, i) => `M${(172 + i * 23.6).toFixed(1)} ${(13.8 - i * 1.08).toFixed(1)}v6`).join("");
  const carport =
    hkR(402, 10, 5, 70, k("#8d99a7", "#5f6d80")) + hkF("M146 15L430 2V8L146 21Z", k("#1d56c4", "#1a3f88")) + hkL(cells, k("#cfe0ff", "#5b7fc0"), 0.9) + hkL("M146 21L430 8", k("#dfe6ee", "#7d8a9b"), 1.6) + hkR(150, 21, 60, 59, k("#efe3cf", "#3a3a44")) + hkR(150, 72, 60, 8, k("#b9ab96", "#2a2c36"));
  return {
    back: hkHills(n, [["M0 70Q130 58 300 65T620 58T900 60V80H0Z", "#b9e0c0", "#1c4452"], ["M0 77Q220 68 480 73T900 70V80H0Z", "#93cf90", "#1d4d40"]]),
    scene: [hkStars(n), hkOrb(n, 118, 17, 9), n ? "" : hkA("hk-dash", hkL("M130 22L166 14", "#ffb400", 1.6)), battery, carport, hkA("hk-live", charger), hkBush(424, 80, 1, n), hkTree(462, 80, 1.55, n)].join(""),
  };
};

// ── The front of the garage: a door per car, following its sensor, the parked car seen inside ──
const hkGarage = (d, n) => {
  const k = (day, night) => (n ? night : day);
  const panel = k("#e3e8ee", "#7c879a");
  const groove = k("#b4bdc9", "#5b6577");
  const one = d.bays.length < 2;
  const bay = (b, x) => {
    const u = hkId();
    // What shows of the door: 54 px closed, its last 8 px when open
    const shown = 8 + 46 * (1 - b.open);
    const inside =
      b.open > 0
        ? hkR(x, 26, 142, 54, k("#3c4658", "#232a38")) +
          (b.light ? hkF(`M${x + 32} 34H${x + 110}L${x + 142} 80H${x}Z`, "#ffe6a8", 'opacity=".28"') : "") +
          hkR(x + 48, 35, 46, 2.6, b.light ? "#fff3c4" : "#8d96a6", 1) +
          hkR(x + 4, 48, 26, 2, "#7b879b") +
          hkR(x + 6, 40, 5, 8, "#f08c00", 1) +
          hkR(x + 13, 42, 6, 6, "#4dabf7", 1) +
          hkR(x + 21, 41, 5, 7, "#e03131", 1) +
          hkR(x + 4, 61, 24, 2, "#7b879b") +
          hkR(x + 8, 53, 14, 8, "#8d6e4f", 1) +
          `<g stroke="#c8d0dc" stroke-width="1.4" fill="none"><circle cx="${x + 128}" cy="49" r="6"/><circle cx="${x + 128}" cy="63" r="6"/></g>` +
          (b.parked ? hkCar(b.car, x + 72, 81, 112) : "")
        : "";
    const door =
      hkR(x, 26, 142, shown.toFixed(1), panel) +
      hkL([1, 2, 3, 4].map((i) => (26 + shown - i * 10.8 > 27 ? `M${x} ${(26 + shown - i * 10.8).toFixed(1)}h142` : "")).join(""), groove, 1) +
      (b.open > 0 ? hkR(x, (25 + shown).toFixed(1), 142, 1.2, groove) : [0, 1, 2, 3, 4].map((i) => hkR(x + 9 + i * 26.4, 29, 18, 5.4, k("#8fc3e6", b.light ? "#ffd98a" : "#59647a"), 1)).join("") + hkR(x + 64, 74, 14, 2, k("#59647a", "#2b3240"), 1));
    return `${hkR(x - 4, 23, 150, 57, k("#fff", "#6b7183"))}${hkDefs(`<clipPath id="${u}"><rect x="${x}" y="26" width="142" height="54"/></clipPath>`)}${inside}<g clip-path="url(#${u})">${door}</g>`;
  };
  const label = (b, x) => (b.label ? hkTag(x + 71, b.open > 0 ? 3 : 46, b.open > 0 ? "garageOpen" : "garage", b.label, b.open > 0 ? "warn" : "ok", n) : "");
  // A single garage has a window in place of the second door
  const window_ = hkR(300, 32, 98, 32, k("#fff", "#6b7183"), 2) + hkR(304, 36, 90, 24, k("#a9d8f5", "#ffdf8f"), 1) + hkL("M334 36V60M364 36V60", k("#fff", "#6b7183"), 2) + hkR(296, 64, 106, 3, k("#d9cfbd", "#3a3d4a"), 1) + hkBush(322, 80, 1.1, n) + hkBush(372, 80, 1.1, n);
  const lit = n || d.light;
  return {
    back: hkHills(n, [["M0 70Q150 56 320 64T640 56T900 60V80H0Z", "#c4dfc0", "#22405a"]]),
    scene: [
      hkStars(n),
      hkOrb(n, 480, 15, 8),
      hkTree(18, 80, 1.3, n) + hkTree(472, 80, 1.35, n),
      hkR(40, 18, 404, 62, k("#f3ece0", "#4a4d5c")) + hkL("M40 32h404M40 46h404M40 60h404", k("#e2d8c6", "#40434f"), 0.8),
      hkF("M26 20L60 -4H424L458 20Z", k("#5b6780", "#333c50")) + hkL("M36 13H448M46 6H438M56 -1H428", k("#4b5670", "#28303f"), 0.9) + hkR(26, 18.6, 432, 3.4, k("#8d97a8", "#59647a"), 1),
      d.bays[0] ? bay(d.bays[0], 64) : "",
      one ? window_ : bay(d.bays[1], 278),
      lit ? hkGlow(242, 44, 24, 24, "#ffd27a", n ? 0.7 : 0.35) : "",
      hkR(237, 36, 10, 14, k("#3a4252", "#20262f"), 2) + hkR(239.4, 39, 5.2, 8, lit ? "#ffe7a6" : "#dfe5ec", 1),
      d.temp ? hkR(228, 57, 28, 13, k("#fff", "#dfe5ee"), 3, 'stroke="#aeb8c5" stroke-width=".8"') + hkT(242, 66.4, 7.6, "#1d2f45", d.temp, { max: 24 }) : "",
      hkBush(430, 80, 0.95, n) + hkBush(52, 80, 0.85, n),
      d.bays[0] ? label(d.bays[0], 64) : "",
      one ? "" : label(d.bays[1], 278),
    ].join(""),
  };
};

// ── The workshop: the car concerned on the lift, its tyres, the task due on the tool board ──
const hkMaintenance = (d, n) => {
  const k = (day, night) => (n ? night : day);
  const post = (x) => hkR(x, 4, 11, 76, "#1f6fd1", 1.5) + hkR(x + 2.4, 6, 2, 72, "#fff", 0, 'opacity=".25"') + hkR(x - 5, 76, 21, 4, "#174f96", 1) + hkR(x - 1, 50, 13, 8, "#f5b921", 1);
  const tyre = (y) => hkR(16, y, 52, 14, k("#262b31", "#15181c"), 6) + hkL(`M22 ${y + 4.5}h40M22 ${y + 9.5}h40`, k("#4b525b", "#343a42"), 1.3);
  const tool = k("#6b7787", "#b9c3d0");
  const trolley =
    hkShade(326, 80, 26) +
    hkR(300, 34, 52, 40, "#d6322f", 3) +
    [38, 47, 56, 65].map((y) => hkR(303.5, y, 45, 7, "#b32522", 1.2) + hkR(318, y + 2.4, 16, 1.8, "#f3d2d1", 0.9)).join("") +
    hkC(308, 77, 3.4, "#22262b") +
    hkC(344, 77, 3.4, "#22262b") +
    hkR(298, 31.4, 56, 3.4, "#8f1d1b", 1) +
    hkL("M306 31V20M304 19q2 -4 4 0", k("#7b8794", "#aeb8c5"), 2.4) +
    hkR(315, 18, 12, 13.4, "#f08c00", 1.6) +
    hkR(318.5, 14.4, 5, 4, "#7a4300", 1) +
    hkR(333, 24, 15, 7.4, "#1c7ed6", 1.5);
  const board =
    hkR(372, 5, 116, 40, k("#fff", "#3b3431"), 4, `stroke="${k("#c49a68", "#6b533c")}" stroke-width="2"`) +
    hkIcon("wrench", 388, 25, 24, tool) +
    hkIcon("driver", 412, 25, 24, "#e8590c") +
    hkIcon("hammer", 437, 25, 24, k("#7a5a3c", "#c59a6b")) +
    hkIcon(d.task, 465, 26, 27, d.tone === "ok" || !d.tone ? tool : HK_TONES[d.tone]) +
    (d.tone ? hkMark(484, 9, d.tone) : "");
  const bench =
    hkR(368, 54, 124, 5, k("#c98f52", "#7a5636"), 1.5) +
    hkR(374, 59, 6, 21, k("#a06e3a", "#5b4029")) +
    hkR(480, 59, 6, 21, k("#a06e3a", "#5b4029")) +
    hkR(388, 62, 34, 14, k("#4b5867", "#2b333d"), 2) +
    hkR(434, 60.5, 38, 15.5, k("#2f9e44", "#256e35"), 2) +
    hkR(438, 58.6, 5, 2, "#1b232e") +
    hkR(463, 58.6, 5, 2, "#e03131") +
    hkT(453, 71, 7, "#fff", "12 V");
  return {
    back: hkPattern(22, 12, `<path d="M0 .5H22M0 6.5H22M5 .5V6.5M16 6.5V12.5" stroke="${k("#b58a5a", "#000")}" opacity="${k(0.2, 0.3)}" fill="none"/>`) + `<rect x="0" y="72" width="100%" height="8" fill="${k("#d9a86c", "#4a3420")}" opacity=".55"/>`,
    scene: [
      hkShade(42, 80, 34) + tyre(66) + tyre(51.5) + tyre(37),
      d.tyre ? hkTag(42, 14, "tyre", d.tyre.text, d.tyre.tone, n) : "",
      (n ? hkF("M150 0H234L262 80H122Z", "#ffe6a8", 'opacity=".1"') : "") + hkR(166, 0, 52, 3.4, k("#fff", "#fff3c4"), 1),
      post(104) + post(270) + hkF("M110 55H138L142 60H110ZM275 55H247L243 60H275Z", "#174f96") + hkR(110, 58, 165, 4, "#f5b921", 1),
      hkCar(d.car, 193, 59, 142),
      trolley,
      board,
      bench,
    ].join(""),
  };
};

// ── The showroom: the leased car, its contract, the time and the kilometres side by side, the key ──
const hkLease = (d, n) => {
  const k = (day, night) => (n ? night : day);
  const text = k("#24304a", "#fff");
  const muted = k("#4d5870", "#c9c5e0");
  const tone = d.over ? HK_TONES.warn : HK_TONES.ok;
  const bar = (y, [label, value, p], color) =>
    hkT(299, y, 8.4, text, label, { anchor: "start", max: 50 }) + hkT(409, y, 8.4, text, value, { anchor: "end", max: 56 }) + hkR(299, y + 3.6, 110, 7, k("#e6e2f2", "#443b6b"), 3.5) + hkR(299, y + 3.6, (110 * Math.min(1, Math.max(0, p))).toFixed(1), 7, color, 3.5);
  const spot = (x) => hkF(`M${x - 5} 0H${x + 5}L${x + 34} 76H${x - 34}Z`, k("#fff", "#e7dcff"), `opacity="${k(0.45, 0.09)}"`) + hkF(`M${x - 6} -2h12l-2.5 6h-7Z`, k("#5b5278", "#9b90c4"));
  const plinth = `<ellipse cx="120" cy="79" rx="104" ry="7" fill="${k("#8f82bd", "#6a5fa0")}"/><ellipse cx="120" cy="76" rx="104" ry="7" fill="${k("#efebfb", "#8d82c2")}"/><ellipse cx="120" cy="76" rx="84" ry="5" fill="none" stroke="${k("#c3b8e6", "#b3a9e2")}"/>`;
  const contract = `<g transform="rotate(-3 258 42)">${hkR(234, 6, 48, 70, k("#fff", "#e9e6f5"), 3, 'stroke="#b9b0d6" stroke-width=".9"')}${hkR(234, 6, 48, 13, "#6741d9", 3)}${hkT(258, 15.6, 8.6, "#fff", d.title, { max: 42 })}${hkL("M240 26h36M240 32h36M240 38h26M240 46h36M240 52h20", "#a9a3c2", 1.8)}${hkL("M243 68q4 -9 7 -2t6 -3q3 -4 4 1t9 -2", "#1c4fa8", 1.6)}</g>`;
  const key = hkA("hk-sway", `${hkL("M456 4v12", muted, 1.4)}${hkC(456, 20, 6, "none", `stroke="${k("#8d97a8", "#c3cbd8")}" stroke-width="2.2"`)}<g transform="translate(456 24)">${hkR(-15, 2, 30, 46, k("#2b3040", "#11151f"), 9, 'stroke="#fff" stroke-opacity=".25"')}${hkIcon("lock", 0, 13, 10, "#fff")}${hkIcon("unlock", 0, 25.5, 10, "#fff")}${hkIcon("carBack", 0, 38, 10, "#fff")}</g>`);
  return {
    // The panes of the shop front, each with its reflection
    back: hkPattern(82, 160, `<rect width="76" height="152" fill="${k("#fff", "#3a3263")}" opacity=".5"/><path d="M12 152L62 0H76L26 152Z" fill="#fff" opacity="${k(0.6, 0.05)}"/>`, -80) + `<rect x="0" y="72" width="100%" height="8" fill="${k("#b9aede", "#453c70")}" opacity=".6"/>`,
    scene: [
      spot(56) + spot(120) + spot(184),
      plinth,
      hkCar(d.car, 120, 79, 160),
      hkShade(258, 80, 22) + contract,
      hkTile(291, 6, 126, 68, n, d.over ? HK_TONES.warn : ""),
      bar(18, d.time, "#7950f2"),
      bar(39, d.distance, tone),
      hkT(299, 66, 8.2, d.over ? k("#a85800", "#ffc078") : k("#1b7a3e", "#7fe0a3"), d.note, { anchor: "start", max: 110 }),
      key,
    ].join(""),
  };
};

// ── The car's plan on graph paper, sliders, gears and its plate ──
const hkSettings = (d, n) => {
  const k = (day, night) => (n ? night : day);
  const ink = k("#1c5296", "#bcd8ff");
  const v = EV_VEHICLES.estate;
  const spokes = (x) => [0, 1, 2, 3, 4].map((i) => i * 1.257 - 1.57).map((a) => `M${(x + 3 * Math.cos(a)).toFixed(1)} ${(146 + 3 * Math.sin(a)).toFixed(1)}L${(x + 11 * Math.cos(a)).toFixed(1)} ${(146 + 11 * Math.sin(a)).toFixed(1)}`).join("");
  const wheel = (x) => hkC(x, 146, v.r, k("#e6f0fb", "#17294a"), `stroke="${ink}" stroke-width="1.8"`) + hkC(x, 146, 11, "none", `stroke="${ink}" stroke-width="1.2"`) + hkC(x, 146, 3, ink) + hkL(spokes(x), ink, 1.2);
  const slider = (y, p, color) => hkR(313, y, 78, 4, k("#d3deeb", "#3a4c6e"), 2) + hkR(313, y, 78 * p, 4, color, 2) + hkC(313 + 78 * p, y + 2, 5.4, k("#fff", "#e6eefb"), `stroke="${color}" stroke-width="2.4"`);
  const grid = (size, opacity) => hkPattern(size, size, `<path d="M0 .5H${size}M.5 0V${size}" stroke="${k("#4a7ab8", "#7fa8e6")}" opacity="${opacity}" fill="none"/>`);
  return {
    back: grid(10, k(0.16, 0.12)) + grid(50, k(0.26, 0.2)),
    scene: [
      `<g transform="translate(-150.7 -71.8) scale(.92)">${hkF(`${v.body}Z`, k("#fff", "#24406b"), 'opacity=".55"')}${hkL(`${v.body}Z`, ink, 1.9)}${hkL(v.glass, ink)}${hkL(v.pillars + v.cpillar, ink, 1.6)}${hkL(v.doors + v.shoulder + v.crease + v.head + v.tail, ink, 0.9)}${wheel(v.R)}${wheel(v.F)}</g>`,
      hkL("M31 5H237M31 1.5v7M237 1.5v7M250 10V79M246.5 10h7M246.5 79h7", ink, 1),
      d.name ? hkR(104, 0, 60, 10, k("#dce9f8", "#152848")) + hkT(134, 8, 8.4, ink, d.name, { max: 54 }) : "",
      hkTile(300, 6, 104, 68, n) + slider(19, 0.35, "#1c7ed6") + slider(36, 0.7, "#2f9e44") + slider(53, 0.5, "#f08c00"),
      hkA("hk-spin", hkIcon("settings", 454, 28, 50, k("#4a6fa3", "#8fb2e6"))) + hkA("hk-spin hk-back", hkIcon("settings", 487, 53, 28, k("#7f9cc4", "#5f80b3"))),
      d.plate ? vpPlateSvg(d.plate, d.department, d.country, d.ev).replace('<svg class="plate"', '<svg x="414" y="60" width="78" height="16.5"') : "",
    ].join(""),
  };
};

export const HK_SCENES = { overview: hkOverview, map: hkMap, trips: hkTrips, consumption: hkConsumption, fuel: hkFuel, charging: hkCharging, garage: hkGarage, maintenance: hkMaintenance, lease: hkLease, settings: hkSettings };

export const VP_HEADER_STYLE = `
  /* The ground: a 10 px strip edge to edge, one per place */
  .ground { position:absolute; left:0; right:0; bottom:0; height:10px; }
  .ground.road { background:repeating-linear-gradient(90deg, rgba(255,255,255,.9) 0 12px, transparent 12px 21px) 0 5px / 100% 1.5px no-repeat, #6f7882; box-shadow:inset 0 1.4px 0 #c1c7ce; }
  .night .ground.road { background:repeating-linear-gradient(90deg, rgba(255,255,255,.5) 0 12px, transparent 12px 21px) 0 5px / 100% 1.5px no-repeat, #2e343d; box-shadow:inset 0 1.4px 0 #565f6b; }
  .ground.dash { background:repeating-linear-gradient(90deg, rgba(255,159,67,.85) 0 7px, transparent 7px 11px) 0 5px / 100% 1.2px no-repeat, #3a4350; box-shadow:inset 0 1.4px 0 #5a6573; }
  .night .ground.dash { background-color:#1d242e; box-shadow:inset 0 1.4px 0 #3a4656; }
  .ground.slabs { background:repeating-linear-gradient(90deg, #98a2ad 0 75px, #818c98 75px 76px); box-shadow:inset 0 1.4px 0 #c3cad2; }
  .night .ground.slabs { background:repeating-linear-gradient(90deg, #333b46 0 75px, #272e38 75px 76px); box-shadow:inset 0 1.4px 0 #4d5765; }
  .ground.checks { background:conic-gradient(#5f6872 25%, #eceff2 0 50%, #5f6872 0 75%, #eceff2 0) 0 0 / 20px 10px; box-shadow:inset 0 1px 0 rgba(0,0,0,.2); }
  .night .ground.checks { background:conic-gradient(#1a1d22 25%, #2c3037 0 50%, #1a1d22 0 75%, #2c3037 0) 0 0 / 20px 10px; }
  .ground.polished { background:#cfc8e2; box-shadow:inset 0 1.4px 0 #f3f0fb; } .night .ground.polished { background:#3a3358; box-shadow:inset 0 1.4px 0 #5d5484; }
  .ground.ink { background:#5b7fae; box-shadow:inset 0 1.4px 0 #86a6d0; } .night .ground.ink { background:#24406b; box-shadow:inset 0 1.4px 0 #3f5f90; }
  .hk-dash path { stroke-dasharray:3 4; animation:hk-dash 1.4s linear infinite; } .hk-way path { stroke-dasharray:6 5; animation:hk-way 1.6s linear infinite; }
  .hk-pulse { transform-box:fill-box; transform-origin:center; animation:hk-pulse 1.8s ease-in-out infinite; }
  .hk-spin { transform-box:fill-box; transform-origin:center; animation:hk-spin 12s linear infinite; } .hk-back { animation-direction:reverse; animation-duration:9s; }
  .hk-sway { transform-box:fill-box; transform-origin:50% 0; animation:hk-sway 3.6s ease-in-out infinite; }
  .hk-drift { animation:hk-drift 9s ease-in-out infinite alternate; } .hk-ride { animation:hk-ride 5s ease-in-out infinite alternate; } .hk-glow { animation:hk-glow 2.6s ease-in-out infinite; }
  @keyframes hk-dash { to { stroke-dashoffset:-14; } } @keyframes hk-way { to { stroke-dashoffset:-22; } } @keyframes hk-pulse { 50% { transform:scale(1.12); } }
  @keyframes hk-spin { to { transform:rotate(360deg); } } @keyframes hk-sway { 0%, 100% { transform:rotate(-5deg); } 50% { transform:rotate(5deg); } }
  @keyframes hk-drift { to { transform:translateX(10px); } } @keyframes hk-ride { to { transform:translateX(5px); } } @keyframes hk-glow { 50% { opacity:.45; } }
  @media (prefers-reduced-motion: reduce) { .banner [class^="hk-"], .banner [class^="hk-"] path { animation:none; } }
`;
