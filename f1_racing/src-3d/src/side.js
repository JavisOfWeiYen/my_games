// What stands beside each real circuit, noted frame by frame from onboard pole laps: barrier colours, kerbs, painted
// run-off, spectator banks, footbridges, forest edges. Positions are lap fractions; side -1 = left, 1 = right, 0 = both.
import { THREE, SM, canvasTex, rng, box, merge } from './util.js';
import { TH } from './sky.js';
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
const ROWS = { r: ['#b3161f', '#fff', 'VOLTA', 'APEX & CO'], n: ['#14204a', '#eef2ff', 'NORDIC', 'ORBIT LINES'], k: ['#121317', '#f4f4f4', 'APEX GP', 'KITE'], y: ['#f2c40d', '#b8191d', 'SOLARA', 'SOLARA'], g: ['#0c7f45', '#fff', 'KITE', 'APEX 0.0'], b: ['#1b57b8', '#fff', 'NORDIC', 'KITE AIR'], p: ['#5a1238', '#f6e9ee', 'ORBIT', 'VOLTA'], w: ['#e6e6e2', '#c4241c', 'APEX GP', 'VOLTA'], t: 0, c: 0 }, KEYS = Object.keys(ROWS), PAN = 26, RH = 96;
export const styleAt = (S, f, s) => { let r = '-'; for (const [a, b, q, c] of S.walls) if (f >= a && f < b && (!q || q === s)) r = c; return r; };
// how far from the centre the barrier stands, per track point and side (the game's physics uses the same numbers)
const LIMS = new WeakMap();
export function limits(track) {
  let r = LIMS.get(track); if (r) return r; const S = track.def.line && SIDE[track.name], N = track.pts.length; if (!S) { LIMS.set(track, r = null); return r; }
  r = {}; const w = Math.round(45 / (track.total / N));
  for (const s of [-1, 1]) { const a = track.pts.map((p, i) => { if (s > 0) for (let j = -14; j <= 14; j++) if (track.pit.off[(i + j + N) % N] >= 0) return 21.5; if (S.lim < 14) return S.lim; let c = 0; for (let j = -w; j <= w; j++) c = Math.max(c, Math.abs(track.pts[(i + j + N) % N].curv)); return c > .0125 ? 21.5 : S.lim; });
    r[s] = a.map((_, i) => { let m = 0; for (let j = -5; j <= 5; j++) m += a[(i + j + N) % N] / 11; return m; }); }
  LIMS.set(track, r); return r;
}
let atlas = null;
const atlasTex = () => { if (atlas) return atlas; atlas = canvasTex(2048, 1024, (c, W) => { KEYS.forEach((k, r) => { const y = r * RH, v = ROWS[k];
    if (k === 't') for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#e9b90a' : '#b8221c'; c.fillRect(i * 128, y, 128, RH); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(i * 128 + 124, y, 4, RH); }
    else if (k === 'c') { c.fillStyle = '#a9a69c'; c.fillRect(0, y, W, RH); const q = rng(4); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${q() < .5 ? '60,58,52' : '225,222,212'},.12)`; c.fillRect(q() * W, y + q() * RH, 30 + q() * 90, 2 + q() * 8); } c.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 8; i++) c.fillRect(i * 256, y, 4, RH); }
    else { c.fillStyle = v[0]; c.fillRect(0, y, W, RH); c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(0, y, W, 7); c.fillStyle = v[1]; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = 'italic 900 62px system-ui,sans-serif'; for (let i = 0; i < 4; i++) c.fillText(v[2 + i % 2], 256 + i * 512, y + RH / 2 + 3); c.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 4; i++) c.fillRect(i * 512, y, 3, RH); } }); });
  atlas.wrapS = THREE.RepeatWrapping; return atlas; };
const vOf = k => { const r = KEYS.indexOf(k); return [1 - (r * RH + RH - 5) / 1024, 1 - (r * RH + 5) / 1024]; };
// four clumps of trees side by side, each tapering at its ends, so single panels never show a cut edge
const edgeTex = kind => canvasTex(2048, 256, (c, W, H) => { const q = rng(kind.length * 7 + 3), pal = kind === 'pine' ? ['38,62,40', '46,74,46', '30,52,36', '56,82,48', '78,90,44'] : kind === 'palm' ? ['46,84,36', '58,98,42', '38,70,32', '70,106,48'] : ['46,74,32', '56,86,36', '38,64,28', '68,90,40', '80,90,42'], CW = W / 4;
  for (let z = 0; z < 4; z++) for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 15; i++) { const t = (i + .5 + (q() - .5) * .7) / 15, X = z * CW + 34 + t * (CW - 68), edge = Math.min(1, Math.min(t, 1 - t) * 5), top = 14 + pass * 40 + q() * 56 + (1 - edge) * 100, col = pal[q() * pal.length | 0], sh = .62 + pass * .15;
    const f = m => { const [r, g, b] = col.split(',').map(v => v * sh * m | 0); c.fillStyle = `rgb(${r},${g},${b})`; };
    if (kind === 'pine') { for (let y = top; y < H; y += 10) { const w = Math.min(30, 3 + (y - top) * .2); f(.75 + ((y * 7 + i * 13) % 10) / 18); c.beginPath(); c.moveTo(X, y - 12); c.lineTo(X + w + (y * 5 % 6), y + 8); c.lineTo(X - w - (y * 3 % 6), y + 8); c.fill(); } }
    else { const R = 24 + (i * 37 % 10); f(.5); c.fillRect(X - 4, top + R, 8, H); for (let row = 0; row < 3; row++) for (let b = 0; b < 34; b++) { const a = b * 2.4, d = Math.sqrt(b / 34) * R, cy = top + R + row * 46 + Math.sin(a) * d * .85; f(.58 + (1 - Math.sin(a) * d / R) * .24 + (b % 4) * .06); c.beginPath(); c.arc(X + Math.cos(a) * d, cy, 5 + b % 4, 0, 7); c.fill(); } } } });
export function trackside(X, cm) {
  const S = SIDE[X.track.name]; if (!S || !X.track.def.line) return; const { root, L, M, T, track, nearest, terrain, free, take } = X, lim = limits(track), pts = track.pts, N = pts.length;
  const at = (k, s) => { const p = L[k % M], q = pts[p.i], g = (pts[(p.i + 1) % N].s - q.s + T) % T || 1, t = Math.min(1, Math.max(0, (p.s - q.s) / g)), a = lim[s]; return a[p.i] * (1 - t) + a[(p.i + 1) % N] * t + 1.2; };
  const prof = l => l <= 17.5 ? 0 : l <= 20 ? -.06 * (l - 17.5) : -.15 - .375 * (Math.min(l, 22.5) - 20), V = (k, l, y) => { const p = L[k % M]; return [p.x - p.uy * l, p.h + y, p.y + p.ux * l]; }, fr = k => L[k % M].s / T;
  const pit = (k, s) => s > 0 && [-3, 0, 3].some(j => track.pit.off[(L[k % M].i + j + N) % N] >= 0), tun = k => X.tunnel && k >= X.tunnel.a && k < X.tunnel.b;
  const geo = (b, extra) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); if (b.n.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); if (b.u.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); if (b.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); if (!b.n.length) g.computeVertexNormals(); return g; };
  // geometry collected in stretches of 60 rows, so what is off screen is skipped
  const layer = (mat, order) => { let b = null; const l = { q(v, u, c, n) { let o = [0, 1, 2, 1, 3, 2]; const [A, B, D] = v, e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], g = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], x = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; if (!n) { const m = Math.hypot(...x) || 1; n = x.map(q => q / m); } else if (x[0] * n[0] + x[1] * n[1] + x[2] * n[2] < 0) o = [0, 2, 1, 1, 2, 3];
    for (const i of o) { b.p.push(...v[i]); if (u) b.u.push(...u[i]); if (c) b.c.push(c.r, c.g, c.b); b.n.push(...n); } }, cut() { if (b && b.p.length) { const m = new THREE.Mesh(geo(b), mat); m.matrixAutoUpdate = false; m.receiveShadow = true; if (order) m.renderOrder = order; root.add(m); } b = { p: [], u: [], c: [], n: [] }; } }; l.cut(); return l; };
  const boards = layer(new THREE.MeshLambertMaterial({ map: atlasTex(), side: THREE.DoubleSide })), solid = layer(SM({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 })), veil = layer(new THREE.MeshBasicMaterial({ color: '#8d949b', transparent: true, opacity: .17, depthWrite: false, side: THREE.DoubleSide }), 6);
  const flat = layer(SM({ vertexColors: true, side: THREE.DoubleSide, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 3), later = [], rows = cm.map(m => { m.map.wrapS = THREE.RepeatWrapping; return layer(m); }), wood = S.tree && layer(new THREE.MeshBasicMaterial({ map: edgeTex(S.tree[0]), alphaTest: .5, side: THREE.DoubleSide }), 2);
  const C = h => new THREE.Color(h), post = C('#6d737b'), cap = C('#c9ccd0'), grass = C('#4f6c32'), Hh = S.h || 1.15, up = [0, 1, 0]; if (track.name === 'Silverstone') grass.set('#857e42');
  const layers = [boards, solid, veil, flat, ...rows, ...(wood ? [wood] : [])];
  const inside = (k, s, l) => { const p = L[k % M]; return p.ks * s > 0 && 1 / Math.abs(p.ks) < l + 1; };
  const KC = S.kerb.slice(0, 2).map(C), KG = S.kerb[2] && C(S.kerb[2]), kq = [[9.5, .012], [9.8, .055], [10.6, .075], [10.92, .012]];
  // corners: kerb on the inside, on the way in and on the way out
  const Kt = S.lim < 14 ? .012 : .0055, step = T / M, on = { '-1': new Uint8Array(M), 1: new Uint8Array(M) };
  for (let k = 0; k < M; k++) { const c = L[k].ks; if (Math.abs(c) < Kt) continue; const s = Math.sign(c), n1 = Math.round(14 / step), n2 = Math.round((S.lim < 14 ? 0 : 42) / step); for (let j = -n1; j <= n1; j++) on[s][(k + j + M) % M] = 1; if (Math.abs(L[(k + 3) % M].ks) < Kt) for (let j = 0; j <= n2; j++) on[-s][(k + j) % M] = 1; if (Math.abs(L[(k - 3 + M) % M].ks) < Kt) for (let j = -n2 * .7 | 0; j < 0; j++) on[-s][(k + j + M) % M] = 1; }
  for (let k = 0; k < M; k++) { if (k % 120 === 0) layers.forEach(l => l.cut()); const f = fr(k), s0 = L[k].s, s1 = k === M - 1 ? T : L[k + 1].s;
    for (const s of [-1, 1]) {
      if (on[s][k] && !tun(k)) { const c = KC[k % 2]; let cc = c; if (S.kerb[3] && k % 4 === 2) cc = KG; for (let q = 0; q < 3; q++) { const [a, ya] = kq[q], [b, yb] = kq[q + 1]; flat.q([V(k, s * a, ya), V(k, s * b, yb), V(k + 1, s * a, ya), V(k + 1, s * b, yb)], null, cc, up); } if (KG && !inside(k, s, 12.4)) flat.q([V(k, s * 10.92, .014), V(k, s * 12.3, .014), V(k + 1, s * 10.92, .014), V(k + 1, s * 12.3, .014)], null, KG, up); }
      for (const [a, b, q, l0, l1, cs] of S.paint) if (q === s && f >= a && f < b && !inside(k, s, l1)) cs.forEach((c, i) => { const A = l0 + (l1 - l0) * i / cs.length, B = l0 + (l1 - l0) * (i + 1) / cs.length; flat.q([V(k, s * A, .02), V(k, s * B, .02), V(k + 1, s * A, .02), V(k + 1, s * B, .02)], null, C(c), up); });
      if (pit(k, s) || pit(k + 1, s) || tun(k)) continue;
      const la = at(k, s), lb = at(k + 1, s), st = styleAt(S, f, s); if (inside(k, s, la)) continue; const ya = prof(la) - .25, yb = prof(lb) - .25, y1 = Hh + .25;
      if (st !== '-') { const [v0, v1] = vOf(st), u0 = -s * s0 / PAN, u1 = -s * s1 / PAN; boards.q([V(k, s * la, ya), V(k + 1, s * lb, yb), V(k, s * la, ya + y1), V(k + 1, s * lb, yb + y1)], [[u0, v0], [u1, v0], [u0, v1], [u1, v1]], null, null); solid.q([V(k, s * la, ya + y1), V(k + 1, s * lb, yb + y1), V(k, s * (la + .35), ya + y1), V(k + 1, s * (lb + .35), yb + y1)], null, cap, null); }
      if (S.fence && (st !== '-' || S.lim < 14)) { const o = .5, t = 3.5; veil.q([V(k, s * (la + o), ya + y1), V(k + 1, s * (lb + o), yb + y1), V(k, s * (la + o), ya + t), V(k + 1, s * (lb + o), yb + t)]); if (k % 2 === 0) { const p = L[k], A = V(k, s * (la + o), ya), w = .05; solid.q([[A[0] - p.ux * w, A[1], A[2] - p.uy * w], [A[0] + p.ux * w, A[1], A[2] + p.uy * w], [A[0] - p.ux * w, A[1] + t + .15, A[2] - p.uy * w], [A[0] + p.ux * w, A[1] + t + .15, A[2] + p.uy * w]], null, post, null); } solid.q([V(k, s * (la + o), ya + t), V(k + 1, s * (lb + o), yb + t), V(k, s * (la + o), ya + t + .07), V(k + 1, s * (lb + o), yb + t + .07)], null, post, null); }
      if (S.bank.some(([a, b, q]) => q === s && f >= a && f < b)) { const B = la + 3, W = 15, up2 = 6.2, e = V(k, s * (B + W), 0), n = nearest(e[0], e[2]), p = L[k]; if (n.d > B + W - 4 && free(e[0], e[2], 4) && free(p.x - p.uy * s * B, p.y + p.ux * s * B, 2) && !inside(k, s, B + W)) {
        const Bb = lb + 3, nn = [p.uy * s * .75, .66, -p.ux * s * .75]; solid.q([V(k, s * B, -.8), V(k + 1, s * Bb, -.8), V(k, s * (B + W), up2), V(k + 1, s * (Bb + W), up2)], null, grass, up); solid.q([V(k, s * (B + W), up2), V(k + 1, s * (Bb + W), up2), V(k, s * (B + W + 9), -2), V(k + 1, s * (Bb + W + 9), -2)], null, grass, up);
        for (let r = 0; r < 8; r++) { const t = .1 + r * .115, y = -.8 + (up2 + .8) * t - .1, u = s0 / 24 + r * .37, u2 = s1 / 24 + r * .37; rows[r % 3].q([V(k, s * (B + W * t), y), V(k + 1, s * (Bb + W * t), y), V(k, s * (B + W * t), y + 1.35), V(k + 1, s * (Bb + W * t), y + 1.35)], [[u, 0], [u2, 0], [u, 1], [u2, 1]], null, nn); }
        if (k % 2 === 0) later.push([p.x - p.uy * s * (B + W / 2), p.y + p.ux * s * (B + W / 2), W * .75]); } }
    } }
  layers.forEach(l => l.cut()); later.forEach(a => take(...a));
  // forest edge: where the land cover says woodland, a painted row of trees closes the view behind the real ones
  if (wood) for (const [l0, hk] of track.name === 'Sepang' ? [[40, .8], [75, 1], [120, 1.2]] : [[37, .85], [58, 1.15]]) for (const s of [-1, 1]) { let n = 0; for (let k = 0; k + 3 < M; k += 3) { if (n++ % 40 === 0) wood.cut(); const P0 = V(k, s * (l0 + 8), 0), Q0 = V(k + 3, s * (l0 - 5), 0), ex = (A, B) => A.map((v, i) => v + (A[i] - B[i]) * .22), P = ex(P0, Q0), Q = ex(Q0, P0), ok = p => X.cls(p[0], p[2], 'f') && nearest(p[0], p[2]).d > Math.min(60, l0) - 9 && free(p[0], p[2], 2); if (inside(k, s, l0 + 4) || !ok(P) || !ok(Q)) continue; const a = terrain(P[0], P[2]) - .6, b = terrain(Q[0], Q[2]) - .6, H = S.tree[1] * hk, u = ((k / 3 + (s > 0 ? 1 : 0) + (l0 > 41 ? 2 : 0)) % 4 | 0) / 4, u2 = u + .25; wood.q([[P[0], a, P[2]], [Q[0], b, Q[2]], [P[0], a + H, P[2]], [Q[0], b + H, Q[2]]], [[u, .01], [u2, .01], [u, .985], [u2, .985]], null, up); } }
  wood && wood.cut();
  // footbridges and gantries over the road
  for (const [f, st] of S.over) { let k = 0; while (k < M - 1 && L[k].s < f * T) k++; const p = L[k], w = Math.max(at(k, -1), at(k, 1)) + 3, old = st === 'C', y = old ? 6.4 : 6.1, m = new THREE.Matrix4().makeBasis(new THREE.Vector3(-p.uy, 0, p.ux), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-p.ux, 0, -p.uy)).setPosition(p.x, p.h, p.y), col = old ? '#8f8a7e' : '#3a3f47', D = old ? 11 : 3.2;
    const gs = [box(w * 2, old ? 1.1 : .4, D, 0, y, 0, col), box(w * 2, .12, D, 0, y + 2.4, 0, old ? '#a29d90' : '#c9ccd0')]; for (const s of [-1, 1]) { gs.push(box(old ? 2.4 : .7, y + 3, old ? D : 1.2, s * (w - .8), y / 2 - 1.5, 0, col)); if (old) gs.push(box(w * 2, 1.4, .5, 0, y + 1, s * D / 2, '#9a9588')); }
    const g = merge(gs); g.applyMatrix4(m); root.add(new THREE.Mesh(g, X.propM));
    if (!old) { const [v0, v1] = vOf(st); for (const z of [1, -1]) { const a = new THREE.PlaneGeometry(w * 2, 1.9), u = a.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * w * 2 / PAN / 1.6, u.getY(i) ? v1 : v0); a.rotateY(z > 0 ? 0 : Math.PI).translate(0, y + 1.2, z * (D / 2 + .03)).applyMatrix4(m); root.add(new THREE.Mesh(a, new THREE.MeshLambertMaterial({ map: atlasTex(), side: THREE.DoubleSide }))); } } }
}
