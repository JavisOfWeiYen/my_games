import { HALF_W, PIT_SIDE, PIT_OFF, PIT_ENTRY, PIT_EXIT, PIT_BOX } from '../core/config.js';
// Pit-lane geometry: an eased offset per centreline index (entry ramp -> full lane -> exit ramp; -1 = no lane here),
// plus an ordered point list for drawing and the box's position.
export function buildPitLane(pts) {
  const N = pts.length, off = new Array(N).fill(-1), lanePts = [], ease = t => t * t * (3 - 2 * t);
  for (let k = PIT_ENTRY; k <= PIT_EXIT; k++) {
    const i = ((k % N) + N) % N;
    let o = PIT_OFF;
    if (k < PIT_ENTRY + 10) o = PIT_OFF * ease((k - PIT_ENTRY) / 10);          // entry ramp
    else if (k > PIT_EXIT - 10) o = PIT_OFF * ease((PIT_EXIT - k) / 10);       // exit ramp
    off[i] = o;
    const p = pts[i];
    lanePts.push({ x: p.x + p.nx * PIT_SIDE * o, y: p.y + p.ny * PIT_SIDE * o, i, o });
  }
  const bp = pts[PIT_BOX];
  return { off, lanePts, boxS: bp.s, boxX: bp.x + bp.nx * PIT_SIDE * PIT_OFF, boxY: bp.y + bp.ny * PIT_SIDE * PIT_OFF };
}
/** is a car at centreline index `i`, lateral offset `lat`, on the pit lane's asphalt and off the track? */
export function inPitLane(track, i, lat) {
  const o = track.pit.off[i];
  return o > 0.5 && Math.abs(lat) > HALF_W && Math.abs(lat * PIT_SIDE - o) < 2.6;
}
