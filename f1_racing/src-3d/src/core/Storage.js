// Saves. Key names and formats are a contract with the saves players already have: see README before changing any.
/**
 * A localStorage-like store that never throws. `getBackend` is called on every access because merely reading
 * window.localStorage throws when the browser blocks it. What can't be written is kept in memory for this visit.
 */
export function createStore(getBackend = () => null) {
  const mem = new Map();
  return {
    get(key) {
      if (mem.has(key)) return mem.get(key);
      try { return getBackend()?.getItem(key) ?? null; } catch { return null; }
    },
    set(key, value) {
      const v = String(value);
      try { const b = getBackend(); if (b) { b.setItem(key, v); mem.delete(key); return true; } } catch { /* blocked or full */ }
      mem.set(key, v); return false;
    },
    remove(key) {
      try { const b = getBackend(); if (b) { b.removeItem(key); mem.delete(key); return true; } } catch { /* blocked */ }
      mem.set(key, null); return false;
    },
  };
}

const int = (v, lo, hi) => { if (v === null || v === undefined || String(v).trim() === '') return null; const n = Number(v); return Number.isInteger(n) && n >= lo && n <= hi ? n : null; };
// 'apexgp-track' counted the seven circuits of the 2D game: where each of them is in today's list (0 = the practice track)
const FORMER_TRACKS = [0, 0, 0, 3, 4, 1, 5];

/** The player's choices, records and season. `prefix` keeps the trial build's races apart from the released game's. */
export class Saves {
  constructor(store, { prefix = 'apexgp-', rivals = 5, quali = true, trackCount = 6, maxRivals = 7 } = {}) {
    Object.assign(this, { store, prefix, defaults: { rivals, quali }, trackCount, maxRivals });
  }
  #get(k) { return this.store.get(this.prefix + k); }
  #set(k, v) { this.store.set(this.prefix + k, v); }

  get rivals() { return int(this.#get('rivals'), 0, this.maxRivals) ?? this.defaults.rivals; }
  set rivals(n) { this.#set('rivals', n); }
  get difficulty() { return this.#get('diff') === 'hard' ? 'hard' : 'easy'; }
  set difficulty(d) { this.#set('diff', d); }
  get quali() { const v = this.#get('quali'); return v === 'on' ? true : v === 'off' ? false : this.defaults.quali; }
  set quali(on) { this.#set('quali', on ? 'on' : 'off'); }
  get track() {
    return int(this.#get('track6'), 0, this.trackCount - 1) ?? FORMER_TRACKS[int(this.#get('track'), 0, FORMER_TRACKS.length - 1) ?? 0];
  }
  set track(i) { this.#set('track6', i); }

  /** Lap records of the old, shorter versions of the real circuits no longer apply, hence ':real'. */
  #bestKey(def) { return 'best:' + def.name + (def.line ? ':real' : ''); }
  /** ms, or 0 for none. A time below `minMs` can't have been driven (an old bug could store one) and is ignored. */
  best(def, minMs = 0) { const n = Number(this.#get(this.#bestKey(def))); return Number.isFinite(n) && n > 0 && n >= minMs ? n : 0; }
  setBest(def, ms) { this.#set(this.#bestKey(def), Math.round(ms)); }

  /** { round, pts, diff, rivals } or null. A season of the former seven-round calendar was saved as 'champ' and can't be resumed. */
  get season() {
    let j; try { j = JSON.parse(this.#get('champ6') ?? 'null'); } catch { return null; }
    if (!j || typeof j !== 'object' || int(j.round, 0, this.trackCount) === null || !j.pts || typeof j.pts !== 'object' || Array.isArray(j.pts)) return null;
    const pts = {}; for (const [name, p] of Object.entries(j.pts)) if (typeof p === 'number' && Number.isFinite(p) && p >= 0) pts[name] = p;
    return { round: Number(j.round), pts, diff: j.diff === 'hard' ? 'hard' : 'easy', rivals: int(j.rivals, 0, this.maxRivals) ?? this.rivals };
  }
  set season(s) { if (s) this.#set('champ6', JSON.stringify(s)); else this.store.remove(this.prefix + 'champ6'); }

  get langKey() { return this.prefix + 'lang'; }
  get lang() { return this.#get('lang'); }
  set lang(l) { this.#set('lang', l); }
}
