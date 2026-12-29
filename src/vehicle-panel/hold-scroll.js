/**
 * A page that gets shorter while it is scrolled to its end (the chips and buttons of a car that no longer answers) would
 * be pulled down by the browser, and seem to move up. The missing height is left empty under it instead, and goes as
 * the page is scrolled up.
 */
const vpPage = () => globalThis.document?.scrollingElement;
/** The height of what the panel holds, without the one left empty. */
const vpContentHeight = (host) => Math.max(0, ...[...host.shadowRoot.children].map((n) => n.getBoundingClientRect().bottom)) - host.getBoundingClientRect().top;

/** Runs `draw`, the page staying where it is. */
export const vpHoldScroll = (host, draw) => {
  const page = vpPage();
  if (!page?.scrollTop || !host.getBoundingClientRect) {
    if (host.style) host.style.minHeight = "";
    draw();
    return;
  }
  const height = host.getBoundingClientRect().height;
  // What the panel has under its content (its padding), kept as it is
  if (!host.style.minHeight) host.vpFoot = Math.max(0, height - vpContentHeight(host));
  host.style.minHeight = `${height}px`;
  draw();
  vpReleaseScroll(host);
};

/** Gives back the empty height that is no longer needed. */
export const vpReleaseScroll = (host) => {
  const page = vpPage();
  if (!page || !host.style?.minHeight) return;
  const below = page.scrollHeight - page.clientHeight - page.scrollTop;
  const needed = Math.ceil(parseFloat(host.style.minHeight) - Math.max(0, below));
  const next = vpContentHeight(host) + host.vpFoot >= needed ? "" : `${needed}px`;
  if (next !== host.style.minHeight) host.style.minHeight = next;
};
