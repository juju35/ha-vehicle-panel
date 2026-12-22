// ── What the top bar's scenes are drawn with ──
// Shapes, the sky, trees, the house, a car on the road and the white labels. A scene is a string of SVG in a 500 × 80
// frame, its ground at y 80; what is behind it runs over the whole width of the bar (see header.js).
import { vpEsc } from "./core.js";
import { VP_HK_ICONS } from "./header-icons.js";
import { vpDrawnCar } from "./scene.js";

// The ids of a scene's gradients: the same ones each time a scene is drawn (else the page would change at every state)
let hkPrefix = "hk";
let hkCount = 0;
export const hkStart = (prefix) => {
  hkPrefix = prefix;
  hkCount = 0;
};
export const hkId = () => `${hkPrefix}h${hkCount++}_`;

export const HK_TONES = { ok: "#2f9e44", warn: "#f08c00", err: "#e03131", info: "#1c7ed6", idle: "#7b8794" };
export const hkDefs = (s) => `<defs>${s}</defs>`;
export const hkGrad = (id, a, b, h) => `<linearGradient id="${id}" x1="0" y1="0" x2="${h ? 1 : 0}" y2="${h ? 0 : 1}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
export const hkR = (x, y, w, h, fill, rx = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${rx ? ` rx="${rx}"` : ""} ${more}/>`;
export const hkC = (x, y, r, fill, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
export const hkF = (d, fill, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
export const hkL = (d, stroke, w = 1.4, more = "") => `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const hkA = (cls, c) => `<g class="${cls}">${c}</g>`;
export const hkShade = (x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="1.8" fill="#0b1d33" opacity=".2"/>`;
export const hkGlow = (x, y, rx, ry, c, o = 0.5) => {
  const u = hkId();
  return `${hkDefs(`<radialGradient id="${u}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`)}<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${u})"/>`;
};
export const hkIcon = (name, x, y, size, fill) => `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})"><path d="${VP_HK_ICONS[name]}" fill="${fill}"/></g>`;

/** The width of a text in em, near enough to size a label. */
export const hkWidth = (s) => [...String(s)].reduce((a, c) => a + (/[ilj.,' :1·|]/.test(c) ? 0.3 : /[mwMW%@]/.test(c) ? 0.88 : /[A-Z0-9€]/.test(c) ? 0.62 : c > "\u2e7f" ? 1 : 0.56), 0);

/**
 * A text of the scene, from Home Assistant or the panel's strings (escaped here), squeezed into `max` when wider.
 * `o`: anchor (start, middle, end), weight, max.
 */
export const hkT = (x, y, size, fill, text, o = {}) => {
  const fit = o.max && hkWidth(text) * size > o.max ? ` textLength="${o.max}" lengthAdjust="spacingAndGlyphs"` : "";
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${o.weight || 700}" fill="${fill}" text-anchor="${o.anchor || "middle"}"${fit}>${vpEsc(text)}</text>`;
};

/** A white label (dark by night): a round icon in the colour of its tone, and a short text; centred on `cx`. */
export const hkTag = (cx, y, icon, text, tone, n) => {
  const w = text ? hkWidth(text) * 9.2 + 25 : 16;
  const x = cx - w / 2;
  return `<g>${hkR(x, y + 0.8, w, 16, "#0b1d33", 8, 'opacity=".16"')}${hkR(x, y, w, 16, n ? "#22314a" : "#fff", 8, n ? 'stroke="#fff" stroke-opacity=".2" stroke-width=".8"' : "")}${hkC(x + 8, y + 8, 6, HK_TONES[tone])}${hkIcon(icon, x + 8, y + 8, 8.6, "#fff")}${text ? hkT(x + 17.5, y + 11.4, 9.2, n ? "#fff" : "#1d2f45", text, { anchor: "start" }) : ""}</g>`;
};
export const hkTile = (x, y, w, h, n, stroke) => hkR(x, y + 1.2, w, h, "#0b1d33", 6, 'opacity=".14"') + hkR(x, y, w, h, n ? "#1f2c43" : "#fff", 6, stroke ? `stroke="${stroke}" stroke-width="1.6"` : n ? 'stroke="#fff" stroke-opacity=".14"' : 'stroke="#c9d6e4" stroke-width=".8"');

/** A round check, exclamation mark or cross. */
export const hkMark = (x, y, tone) => {
  const sign = tone === "ok" ? "M-3 .2l2.2 2.3l4.2 -4.8" : tone === "err" ? "M-2.7 -2.7l5.4 5.4M2.7 -2.7l-5.4 5.4" : "M0 -3.6V.8M0 3.5v.1";
  return `<g transform="translate(${x} ${y})"><g class="${tone === "ok" ? "" : "hk-pulse"}">${hkC(0, 0, 7, "#fff")}${hkC(0, 0, 5.4, HK_TONES[tone])}${hkL(sign, "#fff", 1.8, 'transform="scale(.8)"')}</g></g>`;
};

/** A gauge open at the bottom, `p` from 0 to 1. */
export const hkGauge = (cx, cy, r, p, color, w, back) => {
  const at = (q) => {
    const a = Math.PI * (0.8 + 1.4 * q);
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  };
  const arc = (q) => `M${at(0)}A${r} ${r} 0 ${1.4 * q > 1 ? 1 : 0} 1 ${at(q)}`;
  return hkL(arc(1), back, w) + (p > 0.01 ? hkL(arc(Math.min(1, p)), color, w) : "");
};
export const hkSpeed = (x, n) => hkA("hk-dash", hkL(`M${x} 48h20M${x + 6} 58h26M${x} 68h16`, n ? "#8fb2dc" : "#fff", 1.8));

/**
 * A car standing on the ground `gy`, centred on `cx`: its picture, `w` the width of the whole image, or the drawn
 * car. The MyRenault renders keep the same margins around every car (wheels at 82 % of the height); another picture
 * is taken as cut out close to the car.
 */
export const hkCar = (car, cx, gy, w, ride) => {
  if (!car) return "";
  const num = (v) => Number(v.toFixed(1));
  const box = car.renault ? [cx - w * 0.485, gy - w * 0.4645, w, w * 0.5625] : [cx - w * 0.36, gy - w * 0.42, w * 0.72, w * 0.43];
  const drawn = w * 0.0165;
  const art = car.img
    ? `<image href="${vpEsc(car.img)}" x="${num(box[0])}" y="${num(box[1])}" width="${num(box[2])}" height="${num(box[3])}" preserveAspectRatio="xMidYMax meet"/>`
    : vpDrawnCar(num(cx - 20 * drawn), num(gy - 1.4 * drawn), num(drawn), car.slot);
  return ride ? hkA("hk-ride", art) : art;
};

// Drawings kept as they were made, one per line
export const hkHouse=(x,y,s,n)=>{const u=hkId(),lit=n,R=(n?["#b8461c","#93300f"]:["#ff6a2a","#f6461a"]);
 const g=(k,a,b,h)=>hkGrad(u+k,a,b,h);
 const W=n?["#2a4666","#2c3e56"]:["#3f6790","#48607f"],V=n?["#233b58","#26374d"]:["#375a80","#405874"];
 const win=(x0,w)=>{const p=(w-40)/2;return `<rect x="${x0}" y="412" width="${w}" height="138" rx="4" fill="${n?"#7a4b0b":"#a5680f"}"/><rect x="${x0+12}" y="423" width="${p}" height="118" fill="url(#${u}g)"/><rect x="${x0+28+p}" y="423" width="${p}" height="118" fill="url(#${u}g)"/><path d="M${x0+12} 482H${x0+w-12}" stroke="${n?"#7a4b0b":"#a5680f"}" stroke-width="5"/><path d="M${x0+24} 536L${x0+p} 440M${x0+40+p} 536L${x0+w-22} 440" stroke="#fff" stroke-width="9" opacity="${lit?.4:.18}"/>`};
 const st=n?"#5b7fc0":"#cfe0ff";
 const pv=[756,820,948,1012].map(a=>`<path d="M${a} 197h62l60 103h-62Z" fill="url(#${u}p)" stroke="${st}" stroke-width="5"/>`).join("")+`<path d="M786 249H913M978 249H1105" stroke="${st}" stroke-width="4"/>`;
 const edge=(n?"#d0662f":"#ff9a4a"),low=(n?"#7a270b":"#dd3a10");
 const door=`<path d="M880 414H1010V668H880Z" fill="#1b3350"/><rect x="882" y="420" width="112" height="250" fill="url(#${u}d)"/><rect x="917" y="465" width="42" height="44" fill="${lit?"#ffe680":"#8fb0c0"}"/><circle cx="894" cy="556" r="8" fill="#e6c25a"/>`;
 return hkDefs(g("w",...W)+g("v",...V)+g("r",...R)+g("p",...(n?["#1a3f88","#12306c"]:["#1f63dc","#1450bd"]))+g("c",...(n?["#666c76","#858b95"]:["#8f8f8f","#b9b9b9"]),1)+g("g",...(lit?["#fff0a0","#ffd94a"]:n?["#33475e","#22334a"]:["#cfe6f5","#93bfdf"]))+g("d",...(n?["#0f9c86","#0a7f6d"]:["#17d0b4","#0bb79c"])))+
 `<g transform="translate(${(x-863*s).toFixed(2)} ${(y-690*s).toFixed(2)}) scale(${s})"><ellipse cx="863" cy="692" rx="470" ry="16" fill="#0b2239" opacity=".22"/><path d="M445 350L638 190L820 350V690H445Z" fill="url(#${u}w)"/><path d="M820 345H1285V690H820Z" fill="url(#${u}v)"/><path d="M820 345H1285V378H820Z" fill="#0c1f38" opacity=".3"/><path d="M445 420h375M445 480h375M445 560h375M445 620h375M820 420h465M820 560h465M820 620h465" stroke="#0c1f38" stroke-width="3" opacity=".13"/><path d="M676 82H772V190H730L676 160Z" fill="url(#${u}c)"/><rect x="661" y="45" width="126" height="38" rx="7" fill="${n?"#767c86":"#a6a6a6"}"/><path d="M638 160H1085L1312 345V356H832Z" fill="url(#${u}r)"/><path d="M700 212h440M765 270h447M812 322h465" stroke="#5c1500" stroke-width="3" opacity=".14"/><path d="M830 342H1312V357H830Z" fill="${low}"/><path d="M414 345L638 163L834 340V357H820L638 197L446 357H414Z" fill="url(#${u}r)"/><path d="M416 344L638 164L832 341" stroke="${edge}" stroke-width="6" fill="none"/>${pv}<circle cx="638" cy="286" r="25" fill="${lit?"#ffe27a":"#17304f"}" stroke="#5a7796" stroke-width="5"/>${win(531,210)}${win(1057,178)}${door}<rect x="855" y="669" width="177" height="21" rx="3" fill="#8593a3"/></g>`+(n?`<radialGradient id="${u}h"><stop offset="0" stop-color="#ffd45a" stop-opacity=".38"/><stop offset="1" stop-color="#ffd45a" stop-opacity="0"/></radialGradient><ellipse cx="${x-230*s}" cy="${y-205*s}" rx="${250*s}" ry="${200*s}" fill="url(#${u}h)"/><ellipse cx="${x+285*s}" cy="${y-205*s}" rx="${230*s}" ry="${200*s}" fill="url(#${u}h)"/>`:"")};

export const hkCloud=(x,y,s,t="day",op=1)=>{const u=hkId(),T={day:["#ffffff","#cfe1f2","#b7cfe6"],night:["#5a6f92","#36486a","#2c3c5b"],warm:["#fffaf0","#ffd9b0","#f3bf92"]}[t];
 return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${op}"><defs><linearGradient id="${u}" gradientUnits="userSpaceOnUse" x1="0" y1="-20" x2="0" y2="8"><stop offset="0" stop-color="${T[0]}"/><stop offset=".45" stop-color="${T[0]}"/><stop offset="1" stop-color="${T[1]}"/></linearGradient></defs><g fill="url(#${u})"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${t==="day"?1:.22}"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${T[2]}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g>`};

export const hkSun=(x,y,r=7.5,k="#ffb400")=>{const u=hkId();return hkDefs(`<radialGradient id="${u}"><stop offset="0" stop-color="#ffdf70" stop-opacity=".75"/><stop offset=".4" stop-color="#ffdf70" stop-opacity=".3"/><stop offset="1" stop-color="#ffdf70" stop-opacity="0"/></radialGradient><radialGradient id="${u}b" cx=".38" cy=".35"><stop offset="0" stop-color="#fff3ad"/><stop offset="1" stop-color="${k}"/></radialGradient>`)+`<circle cx="${x}" cy="${y}" r="${r*3}" fill="url(#${u})"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${u}b)"/>`};

export const hkMoon=(x,y,r=6.5)=>{const u=hkId();return hkDefs(`<radialGradient id="${u}"><stop offset="0" stop-color="#dfe8ff" stop-opacity=".4"/><stop offset="1" stop-color="#dfe8ff" stop-opacity="0"/></radialGradient>`)+`<circle cx="${x}" cy="${y}" r="${r*3}" fill="url(#${u})"/><circle cx="${x}" cy="${y}" r="${r}" fill="#f1ecd2"/><g fill="#d6cfae" opacity=".8"><circle cx="${x-2}" cy="${y-1.5}" r="${r*.24}"/><circle cx="${x+2.2}" cy="${y+1.4}" r="${r*.3}"/><circle cx="${x-.6}" cy="${y+3.4}" r="${r*.15}"/></g>`};

export const hkTree=(x,y,s,n)=>{const u=hkId();return hkDefs(hkGrad(u,...(n?["#3c6b45","#234a35"]:["#a8cf3f","#6fae28"])))+`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="13" ry="2" fill="#0b2239" opacity=".2"/><path d="M-1.8 0L-1.2 -17H1.2L1.8 0Z" fill="${n?"#4a3020":"#6e4027"}"/><g fill="url(#${u})"><circle cx="-8" cy="-22" r="8"/><circle cx="8" cy="-21" r="8.5"/><circle cx="-4" cy="-31" r="9"/><circle cx="6" cy="-32" r="8"/><circle cx="0" cy="-24" r="9"/></g><path d="M0 -14V-28M0 -20L-5 -25M0 -22L5 -27" stroke="${n?"#4a3020":"#6e4027"}" stroke-width="1.3" stroke-linecap="round"/><g fill="none" stroke="${n?"#5c8f60":"#d3ea7a"}" stroke-width="1.2" stroke-linecap="round" opacity=".8"><path d="M-10 -34a7 7 0 0 1 5 -4.500M3 -38a6 6 0 0 1 6 0M-14 -25a6 6 0 0 1 2 -3"/></g></g>`};

export const hkBush=(x,y,s,n)=>{const u=hkId();return hkDefs(hkGrad(u,...(n?["#35633f","#204632"]:["#8cc63a","#5a9e24"])))+`<g transform="translate(${x} ${y}) scale(${s})" fill="url(#${u})"><circle cx="-6" cy="-3.500" r="4.500"/><circle cx="0" cy="-6" r="5.500"/><circle cx="6.500" cy="-4" r="5"/><rect x="-10.500" y="-4" width="22" height="4" rx="2"/></g>`};
