import { HALF_W, PIT_SIDE, PIT_OFF } from '../core/config.js';
import { clamp, wrapAngle } from '../core/math.js';
import { barrierAt } from '../tracks/sides.js';
import { querySurface } from '../tracks/Track.js';

const towards = (car, p) => wrapAngle(Math.atan2(p.uy, p.ux) - car.a);     // turn needed to face down the track
/** Barriers, the marshals who free a stuck car, and the guide rail of a pitting rival. Returns the jolt of a barrier hit (0 = none). */
export function keepOnTrack(car, dt, track) {
  const lim = querySurface(track, car.x, car.y, car), jolt = barrier(car, lim, dt, track);
  const inPitZone = track.pit.off[car.nearIdx] > 0.5, pitting = car._pitState && inPitZone;
  watchForStuck(car, lim, dt, track, pitting);
  if (car.ai && lim.surf === 'grass' && Math.hypot(car.vx, car.vy) < 7 && !pitting) {   // crawling nose-in: ease it back out
    const lp = lim.p, sg = lim.lat > 0 ? 1 : -1;
    car.a += towards(car, lp) * Math.min(1, dt * 2.5);
    car.vx -= lp.nx * sg * 6 * dt; car.vy -= lp.ny * sg * 6 * dt;
    car.av *= 0.5;
  }
  if (car._recovering) {                                           // slide it back at a bounded rate (a drag, not a teleport)
    const lp = lim.p, sg = lim.lat > 0 ? 1 : -1, targetLat = sg * HALF_W * 0.3;
    const newLat = lim.lat - sg * Math.min(Math.abs(lim.lat - targetLat), 16 * dt);
    car.x = lp.x + lp.nx * newLat; car.y = lp.y + lp.ny * newLat;
    car.a += towards(car, lp) * Math.min(1, dt * 5);
    car.vx *= 0.9; car.vy *= 0.9; car.av *= 0.5;
  }
  // A rival peeling into the lane (or easing out) is slid sideways onto the lane line at a bounded rate. Steering alone
  // fishtails on the sharp move across and scrubs the car to a halt against the pit wall. The player is never guided.
  if (pitting) {
    const lp = lim.p, tgt = PIT_SIDE * (car._pitState === 'out' ? Math.max(0, track.pit.off[car.nearIdx]) : PIT_OFF);
    const dLat = clamp(tgt - lim.lat, -13 * dt, 13 * dt);
    car.x += lp.nx * dLat; car.y += lp.ny * dLat;
    car.a += towards(car, lp) * Math.min(1, dt * 3);
  }
  return jolt;
}
// The whole car stays inside, nose included. It slides along the barrier: only the speed into the wall is taken away.
function barrier(car, lim, dt, track) {
  const wall = barrierAt(track, car.nearIdx, lim.lat > 0 ? 1 : -1) + 1.2, hdg = Math.atan2(lim.p.uy, lim.p.ux) - car.a;
  const limit = wall - .1 - .95 * Math.abs(Math.cos(hdg)) - 2.6 * Math.abs(Math.sin(hdg));
  if (!(Math.abs(lim.lat) > limit)) return 0;
  const sg = lim.lat > 0 ? 1 : -1, lp = lim.p;
  if (car.ai) {
    car.x = lp.x + lp.nx * sg * limit; car.y = lp.y + lp.ny * sg * limit;
    const vn = car.vx * lp.nx + car.vy * lp.ny;
    if (vn * sg > 0) { car.vx -= vn * lp.nx; car.vy -= vn * lp.ny; }
    car.vx *= 0.82; car.vy *= 0.82; car.av *= 0.7;                 // scrub speed but keep yaw so it can rotate
    car.vx -= lp.nx * sg * 2.2; car.vy -= lp.ny * sg * 2.2;        // nudge back onto the track
    return 0;
  }
  if (car._recovering) return 0;
  const back = (Math.abs(lim.lat) - limit) * Math.min(1, dt * 30); car.x -= lp.nx * sg * back; car.y -= lp.ny * sg * back;
  const vn = (car.vx * lp.nx + car.vy * lp.ny) * sg; let jolt = 0;
  if (vn > 0) {
    car.vx -= vn * lp.nx * sg; car.vy -= vn * lp.ny * sg;
    const rub = clamp(vn * .02 - .01, 0, .16); car.vx *= 1 - rub; car.vy *= 1 - rub;
    if (vn > 5) jolt = Math.min(4.5, vn * .3);
  }
  let da = hdg + (Math.cos(hdg) < -.3 ? Math.PI : 0); da = wrapAngle(da);
  if ((Math.cos(car.a) * lp.nx + Math.sin(car.a) * lp.ny) * sg > 0) { car.a += da * Math.min(1, dt * 5); car.av *= 1 - Math.min(1, dt * 5); }   // the nose follows the wall
  return jolt;
}
// A car must never stay stuck against a barrier or a prop. Two signals, both with hysteresis so a flickering surface can't
// restart them: time off track, and time off line without getting anywhere. Once tripped, recovery stays on until the car
// is well inside the road again. Cars meant to be slow and off line (in the pits) are left alone.
function watchForStuck(car, lim, dt, track, pitting) {
  if (lim.surf === 'grass') car._offT += dt; else car._offT = Math.max(0, car._offT - dt * 3);
  let dS = lim.s - car._progS;
  if (dS < -track.total / 2) dS += track.total; else if (dS > track.total / 2) dS -= track.total;
  if ((lim.surf !== 'grass' && Math.abs(lim.lat) < HALF_W * 0.8) || dS > 4) { car._stallT = 0; car._progS = lim.s; }
  else car._stallT += dt;
  if ((lim.surf === 'pit' && car.ai) || pitting) { car._offT = 0; car._stallT = 0; car._progS = lim.s; car._recovering = false; }
  if (car.ai) { if (car._offT > 5.0 || car._stallT > 5.0) car._recovering = true; }
  else {                                                           // the player: only when on the throttle and going nowhere
    const pushing = car.throttle > .5 && !car._pitStop;             // (not while the pit crew holds the car)
    car._pin = pushing && Math.hypot(car.vx, car.vy) < 2.5 ? car._pin + dt : 0;
    car._stuckT = pushing && car._stuckX !== null && Math.hypot(car.x - car._stuckX, car.y - car._stuckY) < 7 ? car._stuckT + dt : 0;
    if (!car._stuckT) { car._stuckX = car.x; car._stuckY = car.y; }
    if (car._pin > 1.3 || car._stuckT > 2.5) { car._recovering = true; car._pin = car._stuckT = 0; }
  }
  if (car._recovering && Math.abs(lim.lat) < HALF_W * 0.8) { car._recovering = false; car._offT = 0; car._stallT = 0; car._progS = lim.s; }
}
