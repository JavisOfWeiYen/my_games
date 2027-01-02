import { HALF_W, KERB_W, PIT_SIDE } from '../core/config.js';
import { buildPitLane } from './PitLane.js';
import { buildScenery } from './Scenery.js';

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return {
    x: 0.5 * (2*p1[0] + (-p0[0]+p2[0])*t + (2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2 + (-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
    y: 0.5 * (2*p1[1] + (-p0[1]+p2[1])*t + (2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2 + (-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3),
  };
}
/** Centreline with tangent, normal, distance and curvature per point; pit lane; roadside props bucketed by point. */
export function buildTrack(def, random) {
  const cp = def.control || [], n = cp.length, raw = [], SUB = 26;
  if (def.line) for (let i = 0; i < def.line.length; i += 2) raw.push({ x: def.line[i], y: def.line[i + 1] });
  for (let i = 0; i < n; i++) {
    const p0 = cp[(i-1+n)%n], p1 = cp[i], p2 = cp[(i+1)%n], p3 = cp[(i+2)%n];
    for (let j = 0; j < SUB; j++) raw.push(catmull(p0, p1, p2, p3, j / SUB));
  }
  const N = raw.length, pts = [];
  let s = 0;
  for (let i = 0; i < N; i++) {
    const a = raw[i], b = raw[(i+1)%N], p = raw[(i-1+N)%N];
    const tx = b.x - p.x, ty = b.y - p.y, tl = Math.hypot(tx, ty) || 1;
    const ux = tx / tl, uy = ty / tl;          // tangent
    if (i > 0) s += Math.hypot(a.x - raw[i-1].x, a.y - raw[i-1].y);
    const b2 = raw[(i+2)%N], n2x = b2.x - a.x, n2y = b2.y - a.y;      // curvature: heading change to the next points
    let dA = Math.atan2(n2y, n2x) - Math.atan2(uy, ux); while (dA > Math.PI) dA -= 2*Math.PI; while (dA < -Math.PI) dA += 2*Math.PI;
    pts.push({ x: a.x, y: a.y, nx: -uy, ny: ux, ux, uy, s, curv: dA });
  }
  const total = s + Math.hypot(raw[N-1].x - raw[0].x, raw[N-1].y - raw[0].y);
  let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;               // minimap bounds
  for (const p of pts) { minx = Math.min(minx, p.x); miny = Math.min(miny, p.y); maxx = Math.max(maxx, p.x); maxy = Math.max(maxy, p.y); }
  const track = { def, name: def.name, laps: def.laps, real: !!def.line, pts, total, minx, miny, maxx, maxy };
  track.pit = buildPitLane(pts);
  track.scenery = buildScenery(track, random);
  // bucket collidable props by point so each car only tests the few props beside it
  track.sceneryBuckets = Array.from({ length: N }, () => []);
  for (const o of track.scenery) if (o.cc) track.sceneryBuckets[o.seg].push(o);
  return track;
}

/**
 * What a car stands on, and where along (`s`) and across (`lat`) the track it is. `who.nearIdx` caches the nearest
 * centreline point, so the search stays local and each car keeps its own place.
 */
export function querySurface(track, px, py, who) {
  const pts = track.pts, N = pts.length, start = who.nearIdx | 0;
  let best = 1e18, bi = 0;
  for (let k = -40; k <= 40; k++) {
    const i = ((start + k) % N + N) % N, p = pts[i], d = (px - p.x) ** 2 + (py - p.y) ** 2;
    if (d < best) { best = d; bi = i; }
  }
  if (best > 90 * 90) { best = 1e18;           // lost — full search
    for (let i = 0; i < N; i++) { const p = pts[i], d = (px - p.x) ** 2 + (py - p.y) ** 2; if (d < best) { best = d; bi = i; } }
  }
  who.nearIdx = bi;
  const p = pts[bi], lat = (px - p.x) * p.nx + (py - p.y) * p.ny, al = Math.abs(lat);
  let surf = 'grass';
  if (al <= HALF_W) surf = 'road';
  else if (al <= HALF_W + KERB_W) surf = 'kerb';
  else { const o = track.pit.off[bi]; if (o > 0.5 && Math.abs(lat * PIT_SIDE - o) < 2.6) surf = 'pit'; }
  return { surf, lat, s: p.s, p };
}
