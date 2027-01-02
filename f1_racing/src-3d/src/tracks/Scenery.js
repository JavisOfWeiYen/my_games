import { HALF_W, PIT_SIDE, PIT_ENTRY } from '../core/config.js';
import { barrierAt } from './sides.js';
// Roadside props, generated once per track. Each carries its own collision: `cc` = world-space circles, plus a flag —
// `solid` props (trees, stands, walls) scrub speed, `breakable` ones get knocked down. `seg` is the nearest centreline point.
const TREE_COL  = ['#2f6b34', '#377a3c', '#295c2f', '#41864a', '#33713a'];
const BOARD_COL = ['#d83b3b', '#2e72d8', '#1faf6a', '#e8a92b', '#7a4fd0', '#e8612b'];
export function buildScenery(track, random) {
  const props = allProps(track.pts, track.real, random);
  return track.real ? fitRealCircuit(track, props) : props;
}
// Real circuits have boards on the barriers instead of hoardings, and the tyre stacks stand back against the barrier
// (which does the stopping). A stack that would end up on another part of the road is left out.
function fitRealCircuit(track, props) {
  const { pts } = track;
  return props.filter(o => {
    if (o.t === 'board') return false;
    if (o.t !== 'tyres') return true;
    if (track.name === 'Monaco') return false;
    const p = pts[o.seg], sd = p.curv > 0 ? -1 : 1, l = barrierAt(track, o.seg, sd) + 2.1, x = p.x + p.nx * sd * l, y = p.y + p.ny * sd * l;
    o.cc = null;
    if (!pts.every(q => Math.hypot(q.x - x, q.y - y) > l - 1.5)) return false;
    o.x = x; o.y = y; return true;
  });
}
function allProps(pts, real, random) {
  const N = pts.length;
  const props = [];
  for (let i = 0; i < N; i += 2) {
    const p = pts[i];
    // trees: scattered on the grass either side, set back a random distance so the
    // verge reads as a receding treeline rather than a hard wall. Kept >=5m off the edge
    // so the trunk's collision circle never clips a car using the kerb on a clean line.
    for (const side of [-1, 1]) {
      if (!real && random() < 0.40) {
        const off = HALF_W + 5 + random() * 45;
        const x = p.x + p.nx * side * off, y = p.y + p.ny * side * off;
        props.push({ t: 'tree', x, y, seg: i, solid: true, cc: [{ x, y, r: 1.15 }],
          kind: random() < 0.3 ? 'pine' : 'round',   // two silhouettes so the treeline isn't a row of identical lollipops
          h: 4.5 + random() * 7, r: 1.6 + random() * 1.9,
          col: TREE_COL[(random() * TREE_COL.length) | 0] });
      }
    }
    // advertising hoardings right by the verge, alternating sides — breakable
    if (i % 22 === 0) {
      const side = (i % 44 === 0) ? -1 : 1;
      const x = p.x + p.nx * side * (HALF_W + 2.6), y = p.y + p.ny * side * (HALF_W + 2.6);
      props.push({ t: 'board', x, y, seg: i, breakable: true, down: false, cc: [{ x, y, r: 2.4 }],
        col: BOARD_COL[((i / 22) | 0) % BOARD_COL.length] });
    }
  }
  // braking-distance boards (100m / 50m) on the run-in to every proper corner, placed on
  // the OUTSIDE of the turn (where the braking zone is). "Proper corner" is judged RELATIVE
  // to this track's own curvature distribution — a fixed threshold marks half of Hairpin
  // Park and nothing at all on flowing Velocity.
  const spacing = pts[2].s - pts[1].s || 6;                 // ~metres between centreline points
  const med = pts.map(p => Math.abs(p.curv)).sort((a, b) => a - b)[N >> 1];
  const thr = Math.max(0.04, med * 1.5);                    // corner = clearly tighter than the typical point
  let lastEntry = -1e9;
  for (let i = 0; i < N; i++) {
    const c0 = Math.abs(pts[i].curv), cPrev = Math.abs(pts[(i - 4 + N) % N].curv);
    let ahead = 0; for (let k = 0; k < 6; k++) ahead += Math.abs(pts[(i + k) % N].curv);
    if (c0 > thr && cPrev < thr * 0.7 && ahead > thr * 4.5 && i - lastEntry > 30) {
      lastEntry = i;
      const side = pts[i].curv > 0 ? -1 : 1;                // outside of the corner
      for (const d of [50, 100]) {
        const ib = ((i - Math.round(d / spacing)) % N + N) % N, p = pts[ib];
        if (Math.abs(p.curv) > thr * 0.9) continue;         // don't plant a board mid-corner
        const x = p.x + p.nx * side * (HALF_W + 2.0), y = p.y + p.ny * side * (HALF_W + 2.0);
        props.push({ t: 'marker', x, y, seg: ib, breakable: true, down: false, num: d,
          cc: [{ x, y, r: 1.1 }] });
      }
    }
  }
  // tyre barriers hugging the outside of the sharpest corners — stacked black rings
  // where a car is most likely to sail off
  for (let i = 0; i < N; i++) {
    if (Math.abs(pts[i].curv) < thr * 1.25 || i % 3) continue;      // only real corners, spaced stacks
    const p = pts[i], side = p.curv > 0 ? -1 : 1;                   // outside of the turn
    const x = p.x + p.nx * side * (HALF_W + 3.4), y = p.y + p.ny * side * (HALF_W + 3.4);
    props.push({ t: 'tyres', x, y, seg: i, solid: true, cc: [{ x, y, r: 1.5 }] });
  }
  // low pit wall framing the start/finish straight, in front of the grandstands.
  // Ends at k=12 so it never blocks the pit-exit merge ramp (idx 14..24).
  for (const side of [-1, 1]) {
    for (let k = 2; k <= 12; k += 2) {
      const p = pts[k % N], q = pts[(k + 2) % N], off = HALF_W + 1.8;
      const x1 = p.x + p.nx * side * off, y1 = p.y + p.ny * side * off;
      const x2 = q.x + q.nx * side * off, y2 = q.y + q.ny * side * off;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      props.push({ t: 'wall', x: mx, y: my, seg: k % N, solid: true, x1, y1, x2, y2,
        cc: [{ x: (x1 + mx) / 2, y: (y1 + my) / 2, r: 1.2 }, { x: (x2 + mx) / 2, y: (y2 + my) / 2, r: 1.2 }] });
    }
  }
  // pit-entry sign just before the lane peels off
  {
    const i = ((PIT_ENTRY - 3) % N + N) % N, p = pts[i];
    const x = p.x + p.nx * PIT_SIDE * (HALF_W + 2.2), y = p.y + p.ny * PIT_SIDE * (HALF_W + 2.2);
    props.push({ t: 'pitsign', x, y, seg: i, breakable: true, down: false, cc: [{ x, y, r: 1.0 }] });
  }
  // grandstands flanking the pit straight (start/finish, around index 0) — solid wall,
  // approximated by three collision circles laid along the track tangent.
  for (const side of real ? [] : [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const idx = (3 + k * 5) % N, p = pts[idx], w = 16;
      const x = p.x + p.nx * side * (HALF_W + 12), y = p.y + p.ny * side * (HALF_W + 12);   // set back clear of the pit lane
      const cc = [-0.33, 0, 0.33].map(f => ({ x: x + p.ux * w * f, y: y + p.uy * w * f, r: w * 0.22 }));
      props.push({ t: 'stand', x, y, seg: idx, solid: true, cc,
        w, h: 7, tx: p.ux, ty: p.uy, seed: (idx * 2654435761 + (side > 0 ? 17 : 91)) >>> 0 });
    }
  }
  // start/finish gantry spanning the road just past the line
  {
    const p = pts[1], off = HALF_W + 1.2;
    const lx = p.x + p.nx * off, ly = p.y + p.ny * off, rx = p.x - p.nx * off, ry = p.y - p.ny * off;
    props.push({ t: 'gantry', x: p.x, y: p.y, seg: 1, lx, ly, rx, ry, solid: true,
      cc: [{ x: lx, y: ly, r: 0.7 }, { x: rx, y: ry, r: 0.7 }] });
  }
  return props;
}
