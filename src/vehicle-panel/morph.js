// ── Drawing the page again in place ──
// A state of Home Assistant changes many times a minute, and a line such as "12 seconds ago" with it. Rewriting the
// whole page each time makes it blink (pictures, map, animations, focus), so only what differs is changed.

import { vpCarFailed } from "./catalogue.js";

// Nodes another part of the panel fills (the map, Home Assistant's menu button): their content is left alone
const VP_FILLED = "ha-menu-button, .vp-map";
// What the folding bar adds to the page (see vpPanelFold): not in the panel's HTML
const VP_FOLD_NODES = "#pf-style, .pf-sense, .pf-fold";

const vpKind = (n) => {
  if (n.nodeType !== 1) return n.nodeName;
  const own = n.classList.contains("vp-map") ? "map" : "";
  return [n.namespaceURI, n.nodeName, own, n.getAttribute("data-vehicle") || "", n.getAttribute("data-trip") || ""].join("|");
};

/** A picture changed once the new one is loaded, so that its place is never empty meanwhile. */
const vpSwapPicture = (el, name, url) => {
  if (el._vpNext === url) return;
  el._vpNext = url;
  const img = new Image();
  img.onload = () => {
    if (el._vpNext === url) el.setAttribute(name, url);
  };
  img.onerror = () => {
    if (el._vpNext === url) el._vpNext = null;
    vpCarFailed(url);
  };
  img.src = url;
};

const vpMorphAttributes = (el, next) => {
  for (const { name, value } of [...next.attributes]) {
    let wanted = value;
    // The classes of the folding bar stay
    if (name === "class") wanted = [value.trim(), ...[...el.classList].filter((c) => c.startsWith("pf-"))].join(" ");
    const current = el.getAttribute(name);
    if (current === wanted || (name === "class" && current?.trim() === wanted)) {
      // Back to the picture shown: one still loading is no longer wanted
      if (name === "href" && el._vpNext) el._vpNext = null;
      continue;
    }
    if (name === "href" && el.localName === "image") vpSwapPicture(el, name, value);
    else el.setAttribute(name, wanted);
    if (name === "value" && el.localName === "input") el.value = value;
  }
  for (const { name } of [...el.attributes]) {
    // A trip opened by the user stays open
    if (!next.hasAttribute(name) && !(name === "open" && el.localName === "details")) el.removeAttribute(name);
  }
};

/** Makes the children of `node` those of `next`, keeping the nodes that are already there. */
export const vpMorph = (node, next) => {
  const old = [...node.childNodes].filter((n) => !n.matches?.(VP_FOLD_NODES));
  const wanted = [...next.childNodes];
  wanted.forEach((w, i) => {
    const n = old[i];
    if (!n) {
      node.appendChild(w);
    } else if (vpKind(n) !== vpKind(w) || (n.matches?.(".illustration, .hk-live") && !n.isEqualNode(w))) {
      // A charger or garage scene is drawn again when it changes, so that its animations start from the beginning
      n.replaceWith(w);
    } else if (n.nodeType !== 1) {
      if (n.data !== w.data) n.data = w.data;
    } else if (!n.matches(VP_FILLED)) {
      vpMorphAttributes(n, w);
      vpMorph(n, w);
    }
  });
  for (const n of old.slice(wanted.length)) n.remove();
};
