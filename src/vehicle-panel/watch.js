// ── What a drawing read ──
// Home Assistant gives a new hass several times a second, for any entity of the house. The states a drawing reads are
// noted while it is made, so that the page is worked out again only when one of them changed.

// What the panel reads of hass besides the states: each is a new object when it changes
const VP_READ = ["entities", "devices", "areas", "config", "user", "themes", "locale", "language", "services", "localize", "formatEntityState"];
// Relative times ("12 seconds ago"), opening hours: worked out again this often without any change
const VP_TICK_MS = 10000;

const vpTick = () => Math.floor(Date.now() / VP_TICK_MS);

/** `hass` with its states noted as they are read: { hass, same(next) }, whether `next` would draw the same page. */
export const vpWatch = (hass) => {
  const states = hass.states || {};
  const read = new Set();
  let all = false;
  const tick = vpTick();
  const note = (id) => {
    if (typeof id === "string") read.add(id);
  };
  const noted = new Proxy(states, {
    get: (target, id) => {
      note(id);
      return target[id];
    },
    has: (target, id) => {
      note(id);
      return id in target;
    },
    getOwnPropertyDescriptor: (target, id) => {
      note(id);
      return Reflect.getOwnPropertyDescriptor(target, id);
    },
    // Listed whole: any change counts
    ownKeys: (target) => {
      all = true;
      return Reflect.ownKeys(target);
    },
  });
  return {
    hass: { ...hass, states: noted },
    same: (next) => {
      if (vpTick() !== tick || VP_READ.some((key) => next[key] !== hass[key])) return false;
      const now = next.states || {};
      if (now === states) return true;
      if (all) return false;
      for (const id of read) if (now[id] !== states[id]) return false;
      return true;
    },
  };
};
