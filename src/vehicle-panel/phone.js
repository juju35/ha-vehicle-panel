// ── Phones: the header ──
// Home Assistant keeps a panel clear of the screen's edges (the status bar, a camera or a status capsule at the side) by
// padding around it. The header, the tabs and the folded bar are drawn up to the edges all the same, their content
// staying clear: the padding is measured on the element around the panel and handed to the styles as `--ph-t`, `--ph-r`
// and `--ph-l` (0 where there is none). With `phone_header: tall`, a panel under 600 px gets a 128 px header, the scene
// under the title and the buttons (`ph-tall` on the panel).
export const vpPhone = (host, choice) => {
  const around = host.parentElement;
  const style = around && typeof getComputedStyle === "function" ? getComputedStyle(around) : null;
  const px = (side) => Math.max(0, Math.round(Number.parseFloat(style?.[`padding${side}`]) || 0));
  // Not laid out yet (its first render): the page's width, until the next measure
  const width = host.clientWidth || globalThis.innerWidth || 0;
  for (const [name, side] of [["t", "Top"], ["r", "Right"], ["l", "Left"]]) host.style?.setProperty?.(`--ph-${name}`, `${px(side)}px`);
  host.toggleAttribute?.("ph-tall", choice === "tall" && width > 0 && width < 600);
};

/** Keeps the header measured: when the panel comes in, when the window changes, and on `_phone()` after a new setting. */
export const vpPhoneWatch = (Panel, choice) => {
  const { connectedCallback, disconnectedCallback } = Panel.prototype;
  Panel.prototype._phone = function () {
    vpPhone(this, choice(this));
  };
  Panel.prototype.connectedCallback = function (...args) {
    this._onPhone ??= () => this._phone();
    globalThis.addEventListener?.("resize", this._onPhone);
    this._phone();
    return connectedCallback?.apply(this, args);
  };
  Panel.prototype.disconnectedCallback = function (...args) {
    globalThis.removeEventListener?.("resize", this._onPhone);
    return disconnectedCallback?.apply(this, args);
  };
};

export const VP_PHONE_CSS = `
  .banner { margin:calc(-1 * var(--ph-t,0px)) calc(-1 * var(--ph-r,0px)) 0 calc(-1 * var(--ph-l,0px)); }
  /* A see-through border at the sides: the row's background runs under it, no tab does. */
  .tabs, .pf-fold { margin-inline:calc(-1 * var(--ph-l,0px)) calc(-1 * var(--ph-r,0px)); border-inline:0 solid transparent;
    border-left-width:var(--ph-l,0px); border-right-width:var(--ph-r,0px); }
  .pf-fold { padding-top:var(--ph-t,0px); }
  .banner { height:calc(90px + var(--ph-t,0px)); }
  :host(:not([theme-background])) { box-shadow:var(--ph-r,0px) 0 0 0 color-mix(in srgb, var(--vp-accent) 4%, var(--primary-background-color, #f3f6fc)); }
  .vp-bscene { right:calc(8px + var(--ph-r,0px)); }
  .htext { top:var(--ph-t,0px); left:calc(8px + var(--ph-l,0px)); right:calc(min(500px, 100% - 392px) + 12px + var(--ph-r,0px)); }
  @container vp-bar (max-width: 640px) { .htext { right:calc(8px + var(--ph-r,0px)); } }
  :host([ph-tall]) .banner { height:calc(128px + var(--ph-t,0px)); }
  :host([ph-tall]) .htext { bottom:72px; }
  :host([ph-tall]) .hsub { display:block; }
  :host([ph-tall]) .halert { padding:2px 4px; } :host([ph-tall]) .halert > span { display:none; }
  /* The map fades out under the title */
  :host([ph-tall]) .banner.at-map::after { content:""; position:absolute; inset:0 0 72px; background:linear-gradient(#f6faff 80%, transparent); }
  :host([ph-tall]) .banner.at-map.night::after { background:linear-gradient(#111c30 80%, transparent); }
  :host([ph-tall]) .htext { z-index:1; }
  :host([ph-tall]) .vp-bscene { display:block; right:calc(4px + var(--ph-r,0px)); height:62px; width:calc(100% - 8px - var(--ph-r,0px) - var(--ph-l,0px)); max-width:500px; }
`;
