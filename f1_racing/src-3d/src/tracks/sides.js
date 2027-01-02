// What stands beside each real circuit, noted frame by frame from onboard pole laps: barrier colours, kerbs, painted
// run-off, spectator banks, footbridges, forest edges. Positions are lap fractions; side -1 = left, 1 = right, 0 = both.
import { OUTER_LIMIT } from '../core/config.js';
// barrier letters: r red  n navy  k black  y yellow  g green  b blue  p plum  t red/yellow tyre wall  c concrete  w white;  '-' steel rail
export const SIDE = {
  Spa: { lim: 15.6, kerb: ['#c9271c', '#f0bd00', '#1d8a47'], tree: ['pine', 21], fence: 1,
    walls: [[0, .056, 0, 'r'], [.056, .072, -1, 'r'], [.072, .118, -1, 'k'], [.082, .112, 1, 'k'], [.112, .143, 1, 'n'], [.118, .143, -1, 'n'], [.143, .19, -1, 't'], [.165, .222, 1, 't'], [.19, .222, -1, 'g'], [.222, .27, 1, 'g'], [.335, .356, -1, 't'], [.348, .356, 1, 't'], [.356, .38, -1, 'r'], [.356, .372, 1, 'n'], [.38, .41, -1, 'p'], [.38, .41, 1, 't'], [.41, .437, 1, 'r'], [.41, .437, -1, 't'], [.437, .49, 1, 'n'], [.49, .54, 1, 'p'], [.54, .575, 0, 'b'], [.575, .635, -1, 'b'], [.635, .665, 1, 'k'], [.665, .7, -1, 'g'], [.7, .728, 0, 'n'], [.728, .765, 1, 'k'], [.728, .765, -1, 't'], [.79, .86, 1, 'c'], [.875, .94, -1, 'y'], [.88, .935, 1, 't'], [.94, .97, -1, 'y'], [.965, .985, 1, 'r'], [.985, 1, 0, 'r']],
    bank: [[.074, .1, -1], [.112, .14, -1], [.225, .332, -1], [.437, .468, -1], [.488, .535, 1], [.672, .7, -1]],
    paint: [[.057, .075, -1, 10.9, 16, ['#c9271c', '#f0bd00', '#c9271c']], [.138, .16, -1, 11, 17, ['#c4241c', '#dcdcd8', '#c4241c', '#dcdcd8', '#c4241c']], [.162, .182, -1, 10.9, 16.5, ['#c9271c', '#f0bd00', '#c9271c', '#e8e8e4']], [.184, .212, 1, 10.9, 16.5, ['#f0bd00', '#f0bd00', '#c4241c']], [.945, .968, -1, 10.9, 17, ['#f0bd00', '#c4241c', '#1d8a47', '#c4241c', '#f0bd00']], [.966, .982, -1, 10.9, 15, ['#c4241c', '#1d8a47']]],
    over: [[.606, 'b']] },
  Monza: { lim: 15.2, kerb: ['#c4261e', '#e9e9e4', '#1c8048', 1], tree: ['leaf', 19], fence: 1,
    walls: [[0, .148, 0, 'y'], [.148, .18, -1, 'k'], [.148, .18, 1, 'n'], [.18, .262, -1, 'k'], [.18, .262, 1, 'p'], [.262, .3, -1, 'g'], [.3, .368, -1, 'b'], [.368, .43, -1, 'k'], [.385, .43, 1, 'b'], [.43, .47, -1, 'b'], [.47, .515, -1, 'k'], [.655, .69, -1, 'k'], [.69, .715, -1, 'g'], [.69, .765, 1, 'g'], [.865, .92, -1, 'k'], [.88, .92, 1, 'b'], [.92, 1, 0, 'y']],
    bank: [[.345, .372, 1], [.398, .428, 1], [.79, .85, -1]],
    paint: [[.905, .935, -1, 10.9, 15, ['#1c8048', '#dcdcd8', '#8f9492']]],
    over: [[.742, 'p'], [.624, 'C'], [.108, 'y']] },
  Silverstone: { lim: 16.8, kerb: ['#1f2124', '#ecece8', '#138048'], tree: ['leaf', 9], fence: 1,
    walls: [[0, .05, 0, 'p'], [.05, .14, 0, 'k'], [.14, .17, 0, 'r'], [.17, .205, 1, 'y'], [.17, .205, -1, 'k'], [.205, .295, 0, 'n'], [.295, .42, 0, 'k'], [.42, .5, 1, 'b'], [.42, .5, -1, 'k'], [.5, .56, -1, 'r'], [.5, .56, 1, 'w'], [.56, .6, 0, 'k'], [.6, .645, -1, 'y'], [.6, .645, 1, 'k'], [.645, .75, 0, 'b'], [.75, .87, 0, 'y'], [.87, .94, 0, 'n'], [.94, 1, 0, 'p']],
    bank: [[.505, .54, -1]],
    paint: [[.515, .55, -1, 10.9, 17, ['#138048', '#e8e8e4', '#1d3f9a', '#1d3f9a', '#138048']], [.955, .975, -1, 12.2, 16, ['#138048', '#138048']]],
    over: [[.252, 'p'], [.46, 'g']] },
  Sepang: { lim: 16.8, kerb: ['#0f8f86', '#ecefec', '#2a63b5'], tree: ['palm', 13], fence: 1,
    walls: [[0, .1, 0, 'k'], [.1, .16, -1, 'r'], [.16, .19, 1, 'y'], [.19, .25, 0, 'n'], [.25, .33, 0, 'y'], [.33, .4, 0, 'n'], [.4, .47, -1, 'r'], [.4, .47, 1, 'w'], [.47, .585, 0, 'y'], [.585, .64, 0, 'b'], [.64, .75, 0, 'k'], [.75, .8, -1, 'k'], [.75, .8, 1, 'r'], [.8, .895, 0, 'g'], [.895, .95, 0, 'w'], [.95, 1, 0, 'k']],
    bank: [[.292, .325, -1], [.592, .635, -1]],
    paint: [[.478, .505, -1, 10.9, 16.5, ['#f0c400', '#4a4c50', '#e4e4e0', '#c4241c', '#e4e4e0']], [.275, .292, -1, 10.9, 14, ['#0f8f86', '#ecefec']]],
    over: [[.823, 'g']] },
  Monaco: { lim: 12.7, kerb: ['#c0281e', '#e9e6de', null], fence: 1, h: 1.05,
    walls: [[0, .02, 0, 'k'], [.02, .15, 0, 'p'], [.15, .185, 0, 'n'], [.185, .27, 0, 'b'], [.27, .3, -1, 'b'], [.27, .3, 1, 'g'], [.3, .37, 0, 'g'], [.37, .415, 0, 'k'], [.415, .455, -1, 'n'], [.415, .455, 1, 'g'], [.455, .487, 0, 'k'], [.645, .75, 0, 'p'], [.75, .81, 0, 'n'], [.81, .845, 0, 'w'], [.845, .885, 0, 'y'], [.885, .955, 0, 'k'], [.955, 1, 0, 'r']],
    bank: [], paint: [], over: [[.446, 'g'], [.868, 'y'], [.94, 'k']] },
};
export const styleAt = (S, f, s) => { let r = '-'; for (const [a, b, q, c] of S.walls) if (f >= a && f < b && (!q || q === s)) r = c; return r; };
// how far from the centre the barrier stands, per track point and side (the game's physics uses the same numbers)
const LIMS = new WeakMap();
export function limits(track) {
  let r = LIMS.get(track); if (r) return r; const S = track.def.line && SIDE[track.name], N = track.pts.length; if (!S) { LIMS.set(track, r = null); return r; }
  r = {}; const w = Math.round(45 / (track.total / N));
  for (const s of [-1, 1]) { const a = track.pts.map((p, i) => { if (s > 0) for (let j = -14; j <= 14; j++) if (track.pit.off[(i + j + N) % N] >= 0) return OUTER_LIMIT; if (S.lim < 14) return S.lim; let c = 0; for (let j = -w; j <= w; j++) c = Math.max(c, Math.abs(track.pts[(i + j + N) % N].curv)); return c > .0125 ? OUTER_LIMIT : S.lim; });
    r[s] = a.map((_, i) => { let m = 0; for (let j = -5; j <= 5; j++) m += a[(i + j + N) % N] / 11; return m; }); }
  LIMS.set(track, r); return r;
}
/** barrier distance from the centreline at point i, side s (-1 left, 1 right) */
export const barrierAt = (track, i, s) => { const l = limits(track); return l ? l[s][i] : OUTER_LIMIT; };
