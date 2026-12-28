// ── French licence plate (SVG, 520 × 110 mm proportions) ──
// Copied from ha-vehicle-card (the repositories stay independent): change both by hand.
// Department → traditional public-domain emblem drawn in the territorial band.
// Official modern region logos are protected designs and are not reproduced;
// departments whose region has no traditional emblem show the number only.
import { vpEsc } from "./core.js";

export const VP_DEPT_EMBLEM = {};
(() => {
  const m = {
    bzh: ['22', '29', '35', '56'],
    occ: ['09', '11', '12', '30', '31', '32', '34', '46', '48', '65', '66', '81', '82'],
    idf: ['75', '77', '78', '91', '92', '93', '94', '95'],
    prv: ['04', '05', '06', '13', '83', '84'],
    cor: ['2A', '2B', '20'],
    bgn: ['21', '25', '39', '58', '70', '71', '89', '90'],
  };
  for (const k in m) for (let i = 0; i < m[k].length; i++) VP_DEPT_EMBLEM[m[k][i]] = k;
})();

export function vpStar(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.4 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `<polygon points="${pts.join(' ')}"/>`;
}

// Gwenn-ha-du: 9 stripes, ermine canton.
export function vpBreizhFlag(x, y, w, h) {
  let out = `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>`;
  const sh = h / 9;
  for (let i = 0; i < 9; i += 2) out += `<rect x="${x}" y="${(y + i * sh).toFixed(2)}" width="${w}" height="${sh.toFixed(2)}" fill="#000"/>`;
  const cw = w * 0.42, ch = sh * 5;
  out += `<rect x="${x}" y="${y}" width="${cw.toFixed(2)}" height="${ch.toFixed(2)}" fill="#fff"/>`;
  for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 3; c2++) {
    if ((r + c2) % 2) continue;
    out += `<circle cx="${(x + cw * (c2 + 0.5) / 3).toFixed(2)}" cy="${(y + ch * (r + 0.5) / 3).toFixed(2)}" r="${(sh * 0.45).toFixed(2)}" fill="#000"/>`;
  }
  return `${out}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#fff" stroke-width="0.8"/></g>`;
}

// Croix occitane: yellow cross pattée with 12 pommels on red.
export function vpOccitanFlag(x, y, w, h) {
  const cx = x + w / 2, cy = y + h / 2, s = Math.min(w, h);
  const arm = s * 0.16, L = s * 0.4, flare = s * 0.3, r = s * 0.055;
  let out = `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#c8102e"/><g transform="translate(${cx} ${cy})" fill="#ffd200">`;
  for (let i = 0; i < 4; i++) {
    out += `<g transform="rotate(${i * 90})"><path d="M ${-arm / 2} 0 L ${-flare / 2} ${-L} L ${flare / 2} ${-L} L ${arm / 2} 0 Z"/>`;
    out += `<circle cx="${-flare / 2}" cy="${-L - r * 1.4}" r="${r}"/><circle cx="0" cy="${-L - r * 1.4}" r="${r}"/><circle cx="${flare / 2}" cy="${-L - r * 1.4}" r="${r}"/></g>`;
  }
  return `${out}</g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#fff" stroke-width="0.8"/></g>`;
}

// Heraldic fleur-de-lys, drawn in a 10 × 12 box centred on (0, 0).
export const VP_LYS = '<path d="M0,-6 C1.4,-4 1.4,-1.6 0,0.6 C-1.4,-1.6 -1.4,-4 0,-6 Z' +
  ' M-4.6,-2.4 C-2.4,-2.6 -1.2,-1 -0.9,0.6 L-3,0.6 C-4.6,-0.2 -5.2,-1.2 -4.6,-2.4 Z' +
  ' M4.6,-2.4 C2.4,-2.6 1.2,-1 0.9,0.6 L3,0.6 C4.6,-0.2 5.2,-1.2 4.6,-2.4 Z' +
  ' M-3.4,1.4 H3.4 V2.6 H-3.4 Z M-1,3.4 C-0.4,4.6 0.4,4.6 1,3.4 L1.2,5.6 H-1.2 Z"/>';

// Île-de-France: azure, three gold fleurs-de-lys (2 + 1).
export function vpIdfFlag(x, y, w, h) {
  let out = `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#003da5"/><g fill="#ffd200">`;
  const pts = [[0.27, 0.3], [0.73, 0.3], [0.5, 0.73]];
  for (let i = 0; i < 3; i++) out += `<g transform="translate(${(x + w * pts[i][0]).toFixed(2)} ${(y + h * pts[i][1]).toFixed(2)}) scale(${(h / 23).toFixed(3)})">${VP_LYS}</g>`;
  return `${out}</g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#fff" stroke-width="0.8"/></g>`;
}

// Provence: or, four pallets gules.
export function vpProvenceFlag(x, y, w, h) {
  let out = `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ffd200"/>`;
  const pw = w / 9;
  for (let i = 0; i < 4; i++) out += `<rect x="${(x + pw * (2 * i + 1)).toFixed(2)}" y="${y}" width="${pw.toFixed(2)}" height="${h}" fill="#c8102e"/>`;
  return `${out}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#fff" stroke-width="0.8"/></g>`;
}

// Corsica: white, black Moor's head with white bandana.
export function vpCorsicaFlag(x, y, w, h) {
  const s = h / 32;
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>` +
    `<g transform="translate(${(x + w / 2).toFixed(2)} ${(y + h / 2).toFixed(2)}) scale(${s.toFixed(3)})">` +
    '<path fill="#000" d="M0,-11 C6,-11 9,-6.5 9,-1.5 C9,3.5 7,7 5,8.5 L5,11 L-3,11 C-3,9.5 -3.4,8.4 -4.2,7.4 L-7,7.4 L-5.2,4.8 C-7.4,4.2 -8.6,2.6 -8.2,0.8 L-9.6,-0.4 L-8,-1.2 L-8.8,-3 L-7,-3.2 C-6,-8 -3.6,-11 0,-11 Z"/>' +
    '<path fill="#fff" d="M-8.6,-5.6 L8.8,-8 L9.2,-4.6 L-8.2,-2.2 Z M8,-7.6 L12,-9.8 L12.4,-6.6 L8.4,-4.4 Z"/>' +
    `</g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#bbb" stroke-width="0.8"/></g>`;
}

// Burgundy (ancient): bendy of six, or and azure, within a bordure gules.
export function vpBurgundyFlag(x, y, w, h) {
  let out = `<g><clipPath id="vp-bgn"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>` +
    `<g clip-path="url(#vp-bgn)"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ffd200"/>`;
  const bw = (w + h) / 6;
  for (let i = 0; i < 7; i += 2) {
    const x0 = x - h + i * bw;
    out += `<path d="M${x0.toFixed(2)} ${y + h} l${h} ${-h} l${bw.toFixed(2)} 0 l${-h} ${h} Z" fill="#003da5"/>`;
  }
  return `${out}</g><rect x="${(x + 1).toFixed(2)}" y="${(y + 1).toFixed(2)}" width="${w - 2}" height="${h - 2}" fill="none" stroke="#c8102e" stroke-width="2.4"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#fff" stroke-width="0.8"/></g>`;
}

export function vpDeptEmblem(dept, x, y, w, h) {
  switch (VP_DEPT_EMBLEM[dept]) {
    case 'bzh': return vpBreizhFlag(x, y, w, h);
    case 'occ': return vpOccitanFlag(x, y, w, h);
    case 'idf': return vpIdfFlag(x, y, w, h);
    case 'prv': return vpProvenceFlag(x, y, w, h);
    case 'cor': return vpCorsicaFlag(x, y, w, h);
    case 'bgn': return vpBurgundyFlag(x, y, w, h);
    default: return '';
  }
}

// ── European countries ──
// The international registration code of each country and whether it is in the EU.
// An EU plate carries the euroband (a ring of 12 stars + the code); a non-EU one a
// national band: a simple flag drawn where feasible, else the code alone. As with the
// French regions above, a coat of arms or an intricate flag is not reproduced — only
// the field colours are, or nothing.
//   bg, fg: the background and the characters; ev: the characters of an electric car
//   right: a blank "blue" or "yellow" right band, or France's "dept"; stripes: red lines above and below (Austria)
//   band: "uk" (Union flag over UK) or "ch" (Swiss flag), without a blue band
//   format: a registration of that country as its plates write it; fromName: too specific to be a model's name
export const VP_COUNTRIES = {
  A: { name: "Österreich", eu: 1, stripes: "#c8102e" },
  B: { name: "Belgique", eu: 1, fg: "#a6192e", format: [/^(\d)([A-Z]{3})(\d{3})$/, "$1-$2-$3"], fromName: 1 },
  BG: { name: "България", eu: 1 },
  HR: { name: "Hrvatska", eu: 1 }, CY: { name: "Κύπρος", eu: 1 }, CZ: { name: "Česko", eu: 1 },
  DK: { name: "Danmark", eu: 1 }, EST: { name: "Eesti", eu: 1 }, FIN: { name: "Suomi", eu: 1 },
  F: { name: "France", eu: 1, right: "dept", format: [/^([A-Z]{2})(\d{3})([A-Z]{2})$/, "$1-$2-$3"], fromName: 1 },
  D: { name: "Deutschland", eu: 1 }, GR: { name: "Ελλάδα", eu: 1 },
  H: { name: "Magyarország", eu: 1 }, IRL: { name: "Éire", eu: 1 }, 
  I: { name: "Italia", eu: 1, right: "blue", format: [/^([A-Z]{2})(\d{3})([A-Z]{2})$/, "$1 $2 $3"], fromName: 1 },
  LV: { name: "Latvija", eu: 1 }, LT: { name: "Lietuva", eu: 1 }, 
  L: { name: "Luxembourg", eu: 1, bg: "#ffd200", format: [/^([A-Z]{2})(\d{4})$/, "$1 $2"] },
  M: { name: "Malta", eu: 1 }, NL: { name: "Nederland", eu: 1, bg: "#ffd200" }, PL: { name: "Polska", eu: 1 },
  P: { name: "Portugal", eu: 1, right: "yellow", format: [/^([A-Z0-9]{2})([A-Z0-9]{2})([A-Z0-9]{2})$/, "$1-$2-$3"] },
  RO: { name: "România", eu: 1 }, SK: { name: "Slovensko", eu: 1 },
  SLO: { name: "Slovenija", eu: 1 }, S: { name: "Sverige", eu: 1 },
  E: { name: "España", eu: 1, format: [/^(\d{4})([A-Z]{3})$/, "$1 $2"], fromName: 1 },
  // Non-EU Europe: a band flag where it is simple stripes or a cross, else the code alone.
  UA: { name: "Україна", flag: ["h", "#0057b7", "#ffd700"], ev: "#008a3e" },
  CH: { name: "Schweiz", band: "ch", format: [/^([A-Z]{2})(\d{1,6})$/, "$1 $2"] },
  N: { name: "Norge", flag: ["nordic", "#ba0c2f", "#ffffff", "#00205b"] },
  IS: { name: "Ísland", flag: ["nordic", "#02529c", "#ffffff", "#dc1e35"] },
  MC: { name: "Monaco", flag: ["h", "#ce1126", "#ffffff"] },
  MD: { name: "Moldova", flag: ["v", "#0046ae", "#ffd200", "#cc092f"] },
  SRB: { name: "Србија", flag: ["h", "#c6363c", "#0c4076", "#ffffff"] },
  NMK: { name: "Северна Македонија" },
  AL: { name: "Shqipëria" },
  BIH: { name: "Bosna i Hercegovina" },
  MNE: { name: "Crna Gora" },
  RUS: { name: "Россия", flag: ["h", "#ffffff", "#0039a6", "#d52b1e"] },
  BY: { name: "Беларусь", flag: ["h", "#c8313e", "#4aa657"] },
  TR: { name: "Türkiye" },
  GE: { name: "საქართველო" },
  AM: { name: "Հայաստան", flag: ["h", "#d90012", "#0033a0", "#f2a800"] },
  AZ: { name: "Azərbaycan", flag: ["h", "#00b5e2", "#ef3340", "#509e2f"] },
  AND: { name: "Andorra", flag: ["v", "#10069f", "#fedf00", "#d50032"] },
  FL: { name: "Liechtenstein", flag: ["h", "#002b7f", "#cf142b"] },
  RSM: { name: "San Marino", flag: ["h", "#ffffff", "#5eb6e4"] },
  UK: { name: "United Kingdom", band: "uk", format: [/^([A-Z]{2}\d{2})([A-Z]{3})$/, "$1 $2"], fromName: 1 },
};

// The country of a plate: France when none is picked, or one that is not in the list.
export const vpPlateCountry = (country) => (Object.hasOwn(VP_COUNTRIES, country) ? country : "F");

// [code, name] pairs for the country selector, sorted by name; France is the one when none is picked.
export const VP_COUNTRY_OPTIONS = Object.keys(VP_COUNTRIES)
  .filter((code) => code !== "F")
  .map((code) => [code, VP_COUNTRIES[code].name])
  .sort((a, b) => a[1].localeCompare(b[1]));

// A small national flag, drawn in the euroband where the stars would be: equal horizontal
// ("h") or vertical ("v") stripes, or a Nordic cross ("nordic", off-centre).
export function vpFlagSwatch(spec, x, y, w, h) {
  if (!spec?.length) return "";
  const kind = spec[0], cols = spec.slice(1);
  const frame = (inner) => `<g>${inner}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#fff" stroke-width="0.8"/></g>`;
  if (kind === "h") {
    const n = cols.length, sh = h / n;
    return frame(cols.map((c, i) => `<rect x="${x}" y="${(y + i * sh).toFixed(2)}" width="${w}" height="${(sh + 0.4).toFixed(2)}" fill="${c}"/>`).join(""));
  }
  if (kind === "v") {
    const n = cols.length, sw = w / n;
    return frame(cols.map((c, i) => `<rect x="${(x + i * sw).toFixed(2)}" y="${y}" width="${(sw + 0.4).toFixed(2)}" height="${h}" fill="${c}"/>`).join(""));
  }
  if (kind !== "nordic") return "";
  const [field, a, b] = cols, cy = y + h / 2;
  const rect = (cx, rw, rh, col) => `<rect x="${(cx - rw / 2).toFixed(2)}" y="${(cy - rh / 2).toFixed(2)}" width="${rw.toFixed(2)}" height="${rh.toFixed(2)}" fill="${col}"/>`;
  const bar = (col, t) => rect(x + w / 2, w, t, col) + rect(x + w * 0.38, t, h, col);
  return frame(rect(x + w / 2, w, h, field) + bar(a, h * 0.22) + bar(b, h * 0.1));
}

// Union flag (simplified), for the UK band.
export function vpUnionFlag(x, y, w, h) {
  const box = `x="${x}" y="${y}" width="${w}" height="${h}"`;
  const lines = (d, col, t) => `<path d="${d}" stroke="${col}" stroke-width="${t.toFixed(2)}"/>`;
  const saltire = `M${x} ${y} L${x + w} ${y + h} M${x + w} ${y} L${x} ${y + h}`;
  const cross = `M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}`;
  return `<g><clipPath id="vp-uk"><rect ${box}/></clipPath><g clip-path="url(#vp-uk)"><rect ${box} fill="#012169"/>` +
    `${lines(saltire, "#fff", h / 5)}${lines(saltire, "#c8102e", h / 15)}${lines(cross, "#fff", h / 3)}${lines(cross, "#c8102e", h / 5)}</g></g>`;
}

// Swiss flag: white cross on red, square.
export function vpSwissFlag(x, y, s) {
  const a = s / 32;
  return `<g><rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#da291c"/><path fill="#fff" d="M${x + 13 * a} ${y + 6 * a} h${6 * a} v${7 * a} h${7 * a} v${6 * a} h${-7 * a} v${7 * a} h${-6 * a} v${-7 * a} h${-7 * a} v${-6 * a} h${7 * a} Z"/></g>`;
}

// Regulation dimensions (arrêté du 9 février 2009, 520 × 110 mm plate, 1 unit = 1 mm):
// usable area 510 × 100 (5 mm border), blue bands 45 × 100 flush with the usable
// edges (spacing 0), characters ≈ 76 mm high with ≥ 5 mm clearance to bands/edges.
// Other countries keep these proportions with their own colours and bands (VP_COUNTRIES).
export function vpPlateSvg(plate, dept, country, ev) {
  const blue = '#003da5', yellow = '#ffd200';
  const code = vpPlateCountry(country);
  const c = VP_COUNTRIES[code];
  const ink = (ev && c.ev) || c.fg || '#111';
  const codeText = (y, fill, size, length) => '<text x="27.5" y="' + y + '" text-anchor="middle" fill="' + fill + '" font-size="' + size + '" font-weight="700" font-family="Arial,sans-serif"' +
    (length ? ' textLength="' + length + '" lengthAdjust="spacingAndGlyphs"' : '') + '>' + vpEsc(code) + '</text>';
  let left;
  if (c.band === 'uk') left = vpUnionFlag(10, 14, 35, 24) + codeText(92, ink, 34, 34);
  else if (c.band === 'ch') left = vpSwissFlag(12, 39, 32);
  else {
    // The emblem: the ring of 12 stars for an EU country, else its national flag.
    let emblem = '';
    if (c.eu) {
      let stars = '';
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        stars += vpStar(27.5 + 13 * Math.cos(a), 31 + 13 * Math.sin(a), 3.4);
      }
      emblem = '<g fill="' + yellow + '">' + stars + '</g>';
    } else if (c.flag) emblem = vpFlagSwatch(c.flag, 12, 13, 31, 24);
    // Euroband: 45 × 100, flush with the usable area (left edge, 0 mm spacing); the country's code under the emblem,
    // one letter at the regulation size, a longer code fitted.
    left = '<path d="M9 5 H50 V105 H9 a4 4 0 0 1 -4 -4 V9 a4 4 0 0 1 4 -4 Z" fill="' + blue + '"/>' + emblem +
      codeText(96, '#fff', code.length > 1 ? 34 : 42, [0, 0, 34, 38][code.length]);
  }
  // Right band: 45 × 100, flush with the usable area (right edge); France writes the department there.
  let right = '';
  if (c.right) {
    right = '<path d="M470 5 H511 a4 4 0 0 1 4 4 V101 a4 4 0 0 1 -4 4 H470 Z" fill="' + (c.right === 'yellow' ? yellow : blue) + '"/>';
    if (c.right === 'dept' && dept) {
      const d = String(dept).toUpperCase();
      const e = vpDeptEmblem(d, 474, 11, 37, 26);
      right += e +
        '<text x="492.5" y="' + (e ? 90 : 72) + '" text-anchor="middle" fill="#fff" font-size="' + (e ? 42 : 50) + '" font-weight="700"' +
        ' font-family="\'Roboto Condensed\',\'Arial Narrow\',Arial,sans-serif" textLength="' + (d.length > 2 ? 37 : 32) + '" lengthAdjust="spacingAndGlyphs">' + vpEsc(d) + '</text>';
    }
  }
  const stripes = c.stripes
    ? '<clipPath id="vp-plate-in"><rect x="5" y="5" width="510" height="100" rx="4"/></clipPath><g clip-path="url(#vp-plate-in)" fill="' + c.stripes + '">' +
      '<rect x="5" y="5" width="510" height="12"/><rect x="5" y="93" width="510" height="12"/></g>'
    : '';
  // Registration: ≈ 76 mm cap height (smaller between Austria's stripes), centred between the bands with ≥ 5 mm clearance.
  const x1 = right ? 470 : 515, size = stripes ? 88 : 107, wide = stripes ? 47 : 57;
  return '<svg class="plate" viewBox="0 0 520 110" role="img" aria-label="' + vpEsc(plate) + '" xmlns="http://www.w3.org/2000/svg">' +
    '<rect x="0" y="0" width="520" height="110" rx="8" fill="#111"/>' +
    '<rect x="5" y="5" width="510" height="100" rx="4" fill="' + (c.bg || '#fff') + '"/>' + stripes + left + right +
    '<text x="' + (50 + x1) / 2 + '" y="' + (stripes ? 87 : 93) + '" text-anchor="middle" fill="' + ink + '" font-size="' + size + '" font-weight="700"' +
    ' font-family="\'Roboto Condensed\',\'Arial Narrow\',\'DIN Condensed\',Arial,sans-serif" textLength="' + Math.min(x1 - 70, Math.max(1, String(plate).length) * wide) + '" lengthAdjust="spacingAndGlyphs">' + vpEsc(plate) + '</text>' +
    '</svg>';
}

// A registration written as on its country's plates ("GW782EN" → "GW-782-EN" in France), null when it is not in its usual format
export function vpPlateFormat(text, country) {
  const f = VP_COUNTRIES[vpPlateCountry(country)].format;
  const t = String(text || '').replace(/[\s-]/g, '').toUpperCase();
  return f?.[0].test(t) ? t.replace(f[0], f[1]) : null;
}

// The plate read from the device's name: only in the formats too specific to be mistaken for a model's name
// (Portugal's, Luxembourg's and Switzerland's would match "MODEL3", "EV6"…).
export const vpPlateFromName = (name, country) => (VP_COUNTRIES[vpPlateCountry(country)].fromName ? vpPlateFormat(name, country) : null);

// The plate option, typed by hand for an integration that does not give it: a registration in its country's usual format
// is written as on its plates (a French one gets its dashes), any other is shown as typed (in capitals).
export function vpPlateOption(text, country) {
  const t = String(text == null ? '' : text).trim().toUpperCase();
  return t ? (vpPlateFormat(t, country) || t) : null;
}
