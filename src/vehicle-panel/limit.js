// ── The charge limit of a car (#77) ──
// A slider on the battery bar, for the `number` entity of the limit (in %). Letting go of it asks first, like every
// other action. What is being chosen is in `limit`: {id, value, stage, error}, the stages being drag, ask, busy, sent.
import { vpEsc, vpNum } from "./core.js";
import { vpBar } from "./views.js";

/** The limit of a car: its entity, value (null while away), lowest, highest and step. Null without one in %. */
export const vpChargeLimit = (hass, v) => {
  const id = v.ent?.charge_limit;
  const s = id?.startsWith("number.") ? hass.states?.[id] : null;
  if (!s) return null;
  const a = s.attributes || {};
  const min = Number(a.min ?? 0);
  const max = Number(a.max ?? 100);
  // A limit in kW or amperes has no place on the bar
  if (a.unit_of_measurement !== "%" || !(min >= 0 && max <= 100 && min < max)) return null;
  return { id, value: vpNum(s), min, max, step: Number(a.step) > 0 ? Number(a.step) : 1 };
};

/** What the slider shows: the value being chosen or just sent, until the car says so itself. */
const vpChosen = (limit, chosen) => (chosen?.id === limit.id && !(chosen.stage === "sent" && chosen.value === limit.value) ? chosen : null);

/** The battery bar of a car with its charge limit; the bar alone without one. */
export const vpLimitBar = (ctx, v, pct, color) => {
  const bar = vpBar(pct ?? 0, pct == null ? "transparent" : color);
  const limit = vpChargeLimit(ctx.hass, v);
  if (!limit) return bar;
  const { t, lang } = ctx;
  const n = (x) => x.toLocaleString(lang, { maximumFractionDigits: 1 });
  const chosen = vpChosen(limit, ctx.limit);
  const shown = chosen?.value ?? limit.value;
  const told = shown == null ? "—" : `${n(shown)} %`;
  // A car whose actions are hidden in the settings tells its limit without changing it
  const slider =
    v.cfg.style === "hide" || limit.value == null
      ? shown == null ? "" : `<i class="at" style="left:${shown}%"></i>`
      : `<input type="range" data-limit="${vpEsc(limit.id)}" min="${limit.min}" max="${limit.max}" step="${limit.step}" value="${shown}" style="--lo:${limit.min};--hi:${limit.max}" aria-label="${vpEsc(`${v.name} · ${t("charge_limit")}`)}" aria-valuetext="${vpEsc(told)}" ${chosen?.stage === "busy" ? "disabled" : ""}>`;
  const ask =
    chosen && ["ask", "busy"].includes(chosen.stage)
      ? `<div class="ask" role="group" aria-live="polite"><b>${vpEsc(t("ask_limit", { a: limit.value == null ? "—" : n(limit.value), b: n(chosen.value) }))}</b><span class="acts"><button class="btn" data-act="limit-cancel">${vpEsc(t("cancel"))}</button><button class="btn accent" data-act="limit-set">${vpEsc(t("limit_set"))}</button></span>${chosen.error ? `<div class="s err">${vpEsc(t("action_failed"))}</div>` : ""}</div>`
      : "";
  const note = chosen?.stage === "sent" ? t("limit_sent") : t("limit_range", { a: n(limit.min), b: n(limit.max) });
  return `<div class="limit"><div class="track">${bar}${slider}</div><div class="r"><span class="m">${vpEsc(t("charge_limit"))} <b data-limit-value>${vpEsc(told)}</b></span><span class="m">${vpEsc(note)}</span></div>${ask}</div>`;
};
