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
export const VP_COUNTRIES = {
  A: { name: "Österreich", eu: 1 }, B: { name: "Belgique", eu: 1 }, BG: { name: "България", eu: 1 },
  HR: { name: "Hrvatska", eu: 1 }, CY: { name: "Κύπρος", eu: 1 }, CZ: { name: "Česko", eu: 1 },
  DK: { name: "Danmark", eu: 1 }, EST: { name: "Eesti", eu: 1 }, FIN: { name: "Suomi", eu: 1 },
  F: { name: "France", eu: 1 }, D: { name: "Deutschland", eu: 1 }, GR: { name: "Ελλάδα", eu: 1 },
  H: { name: "Magyarország", eu: 1 }, IRL: { name: "Éire", eu: 1 }, I: { name: "Italia", eu: 1 },
  LV: { name: "Latvija", eu: 1 }, LT: { name: "Lietuva", eu: 1 }, L: { name: "Luxembourg", eu: 1 },
  M: { name: "Malta", eu: 1 }, NL: { name: "Nederland", eu: 1 }, PL: { name: "Polska", eu: 1 },
  P: { name: "Portugal", eu: 1 }, RO: { name: "România", eu: 1 }, SK: { name: "Slovensko", eu: 1 },
  SLO: { name: "Slovenija", eu: 1 }, E: { name: "España", eu: 1 }, S: { name: "Sverige", eu: 1 },
  // Non-EU Europe: a band flag where it is simple stripes or a cross, else the code alone.
  UA: { name: "Україна", flag: ["h", "#0057b7", "#ffd700"] },
  CH: { name: "Schweiz", flag: ["cross", "#d52b1e", "#ffffff"] },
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
  UK: { name: "United Kingdom" },
};

// The country of a plate: France when none is picked, or one that is not in the list.
export const vpPlateCountry = (country) => (Object.hasOwn(VP_COUNTRIES, country) ? country : "F");

// [code, name] pairs for the country selector, sorted by name; France is the one when none is picked.
export const VP_COUNTRY_OPTIONS = Object.keys(VP_COUNTRIES)
  .filter((code) => code !== "F")
  .map((code) => [code, VP_COUNTRIES[code].name])
  .sort((a, b) => a[1].localeCompare(b[1]));

// A small national flag, drawn in the euroband where the stars would be: equal horizontal
// ("h") or vertical ("v") stripes, a Nordic cross ("nordic", off-centre) or the Swiss
// cross ("cross", centred, its arms short of the edges).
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
  const [field, a, b] = cols, cy = y + h / 2;
  const rect = (cx, rw, rh, col) => `<rect x="${(cx - rw / 2).toFixed(2)}" y="${(cy - rh / 2).toFixed(2)}" width="${rw.toFixed(2)}" height="${rh.toFixed(2)}" fill="${col}"/>`;
  const ground = rect(x + w / 2, w, h, field);
  if (kind === "cross") {
    // 20/32 of the height long, 6/32 wide
    const cx = x + w / 2, l = h * 0.625, t = h * 0.1875;
    return frame(ground + rect(cx, l, t, a) + rect(cx, t, l, a));
  }
  if (kind === "nordic") {
    const bar = (col, t) => rect(x + w / 2, w, t, col) + rect(x + w * 0.38, t, h, col);
    return frame(ground + bar(a, h * 0.22) + bar(b, h * 0.1));
  }
  return "";
}

// Regulation dimensions (arrêté du 9 février 2009, 520 × 110 mm plate, 1 unit = 1 mm):
// usable area 510 × 100 (5 mm border), blue bands 45 × 100 flush with the usable
// edges (spacing 0), characters ≈ 76 mm high with ≥ 5 mm clearance to bands/edges.
export function vpPlateSvg(plate, dept, country, ev) {
  const blue = '#003da5', yellow = '#ffd200';
  const code = vpPlateCountry(country);
  const c = VP_COUNTRIES[code];
  const isFR = code === 'F';
  // Ukraine writes the registration of an electric car in green.
  const ink = ev && code === 'UA' ? '#008a3e' : '#111';
  // The middle of the white area: up to the territorial band in France, to the edge elsewhere.
  const middle = isFR ? 260 : 282.5;
  // Left band emblem: the euro ring of 12 stars for an EU country, else its national flag.
  let emblem = '';
  if (c.eu) {
    let stars = '';
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      stars += vpStar(27.5 + 13 * Math.cos(a), 31 + 13 * Math.sin(a), 3.4);
    }
    emblem = '<g fill="' + yellow + '">' + stars + '</g>';
  } else if (c.flag) {
    emblem = vpFlagSwatch(c.flag, 12, 13, 31, 24);
  }
  // Country code under the emblem: one letter keeps the regulation size, a longer code is fitted.
  const codeText = '<text x="27.5" y="96" text-anchor="middle" fill="#fff" font-size="' + (code.length > 1 ? 34 : 42) + '" font-weight="700" font-family="Arial,sans-serif"' +
    (code.length > 1 ? ' textLength="34" lengthAdjust="spacingAndGlyphs"' : '') + '>' + vpEsc(code) + '</text>';
  // The right territorial band carries a French department emblem; other countries have none.
  let right = '';
  if (isFR && dept) {
    const d = String(dept).toUpperCase();
    const e = vpDeptEmblem(d, 474, 11, 37, 26);
    right = e +
      '<text x="492.5" y="' + (e ? 90 : 72) + '" text-anchor="middle" fill="#fff" font-size="' + (e ? 42 : 50) + '" font-weight="700"' +
      ' font-family="\'Roboto Condensed\',\'Arial Narrow\',Arial,sans-serif" textLength="' + (d.length > 2 ? 37 : 32) + '" lengthAdjust="spacingAndGlyphs">' + vpEsc(d) + '</text>';
  }
  return '<svg class="plate" viewBox="0 0 520 110" role="img" aria-label="' + vpEsc(plate) + '" xmlns="http://www.w3.org/2000/svg">' +
    '<rect x="0" y="0" width="520" height="110" rx="8" fill="#111"/>' +
    '<rect x="5" y="5" width="510" height="100" rx="4" fill="#fff"/>' +
    // Euroband: 45 × 100, flush with the usable area (left edge, 0 mm spacing).
    '<path d="M9 5 H50 V105 H9 a4 4 0 0 1 -4 -4 V9 a4 4 0 0 1 4 -4 Z" fill="' + blue + '"/>' +
    emblem +
    codeText +
    // Territorial band: 45 × 100, flush with the usable area (right edge). France only.
    (isFR ? '<path d="M470 5 H511 a4 4 0 0 1 4 4 V101 a4 4 0 0 1 -4 4 H470 Z" fill="' + blue + '"/>' : '') + right +
    // Registration: ≈ 76 mm cap height, centred between the bands (50 → 470, or 515 without the right one) with ≥ 5 mm clearance.
    '<text x="' + middle + '" y="93" text-anchor="middle" fill="' + ink + '" font-size="107" font-weight="700"' +
    ' font-family="\'Roboto Condensed\',\'Arial Narrow\',\'DIN Condensed\',Arial,sans-serif" textLength="' + Math.min(400, Math.max(1, String(plate).length) * 57) + '" lengthAdjust="spacingAndGlyphs">' + vpEsc(plate) + '</text>' +
    '</svg>';
}

// French SIV plate "GW782EN" → "GW-782-EN"
export function vpPlateFormat(text) {
  const m = String(text || '').replace(/[\s-]/g, '').toUpperCase().match(/^([A-Z]{2})(\d{3})([A-Z]{2})$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

// The plate option, typed by hand for an integration that does not give it: a French SIV plate gets its dashes,
// any other registration, or one of another country, is shown as typed (in capitals).
export function vpPlateOption(text, country) {
  const t = String(text == null ? '' : text).trim().toUpperCase();
  return t ? (vpPlateCountry(country) === 'F' && vpPlateFormat(t) || t) : null;
}
