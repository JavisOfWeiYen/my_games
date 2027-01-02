import { PIT_SIDE, PIT_OFF, PIT_SPEED } from '../core/config.js';
import { clamp, wrapAngle } from '../core/math.js';
import { inPitLane } from '../tracks/PitLane.js';

// Cornering aggression: the speed² term of the AI's corner-speed model. Tuned for lap time, not tidiness.
const AI_DF = 0.0026;
const aiOut = { gas: 0, brake: 0, left: 0, right: 0, hand: 0, boost: 0, drs: 0 };
/** Reads the track ahead and returns an input like the keyboard would. The same object is reused on every call. */
export function aiDriver(c, track) {
  const o = aiOut; o.gas = o.brake = o.left = o.right = o.hand = o.boost = o.drs = 0;
  const pts = track.pts, N = pts.length, i = c.nearIdx, speed = Math.hypot(c.vx, c.vy), sk = c.skill;
  const spacing = track.total / N;
  // STEER: pure-pursuit a centreline point a short distance ahead (close enough to pull the car
  // back onto the line, not so close it weaves). Distance grows mildly with speed.
  const lead = Math.max(1, Math.min(N >> 1, Math.round((11 + speed * sk.look) / spacing)));
  const aim = pts[(i + lead) % N];
  let da = wrapAngle(Math.atan2(aim.y - c.y, aim.x - c.x) - c.a);
  // PIT: steer onto the lane. A solid pit wall sits between the track and the lane alongside the box, with a
  // gap only over the entry/exit ramps, so on the way IN the car must peel FULLY across before the wall and on
  // the way OUT ease back along the exit ramp. Pursuit-to-a-point + bang-bang steering fishtails here (scrubbing
  // the car to a halt at the wall), so use a PATH-FOLLOWER instead: desired heading = lane tangent + a bounded
  // correction proportional to the lateral error. The correction fades as the error closes, so it converges on
  // the lane smoothly (no weave) without stalling short — decisive but stable at any speed or track spacing.
  if (c._pitState) {
    const plead = Math.max(1, Math.round(20 / spacing)), po = track.pit.off[(i + plead) % N];   // is the lane just ahead?
    if (po > 0) {
      const p = pts[i], curLat = (c.x - p.x) * p.nx + (c.y - p.y) * p.ny;         // signed offset now
      const tgtLat = PIT_SIDE * (c._pitState === 'in' ? PIT_OFF : Math.max(0, track.pit.off[i]));
      const corr = clamp((tgtLat - curLat) * PIT_SIDE * 0.05, -0.6, 0.6);         // crab angle toward the lane (rad, bounded)
      const desired = Math.atan2(p.uy, p.ux) + corr * PIT_SIDE;                   // lane tangent + correction
      da = wrapAngle(desired - c.a);
    }
  }
  // steer in proportion to how far the car points off line, with a small deadband: full-lock micro-corrections
  // would trip the DRS gate on the straights
  const u = clamp(da * 9 - c.av * .22, -1, 1); if (u > .02) o.right = u; else if (u < -.02) o.left = -u;
  // SPEED: scan generously ahead, find the tightest corner AND how far away it is, then drive
  // like a human — stay flat out down the straight and only hit the brakes at the last
  // responsible moment (when the corner finally falls inside the real braking distance),
  // instead of lifting off ~tens of metres early and coasting in.
  const lookDist = speed * speed / sk.brakeDiv + 40;
  const scan = Math.max(3, Math.min(N >> 1, Math.round(lookDist / spacing)));
  let maxCurv = 0, kAt = scan;
  for (let k = 2; k <= scan; k++) { const cu = Math.abs(pts[(i + k) % N].curv); if (cu > maxCurv) { maxCurv = cu; kAt = k; } }
  const radius = maxCurv > 1e-4 ? 1 / maxCurv : 1e4;
  // Recorded human laps show the car holds FAR more speed through FAST/sweeping corners than the
  // old model assumed (player: ~92% full throttle, no braking, 200+ km/h through fast corners) —
  // but tight hairpins are still genuinely slow. So lift the speed-dependent (downforce) grip term
  // rather than a flat multiplier: fast corners gain a lot, slow hairpins barely change (which keeps
  // the AI from carrying too much into a hairpin and sliding off).
  let v = 30; for (let n = 0; n < 8; n++) { const g = sk.gCorner + v * v * AI_DF; v = Math.sqrt(g * 9.8 * radius); }  // each driver takes corners nearer/further from the grip limit
  const straight = maxCurv < 0.02;
  const cornerV = Math.min(v * sk.commit, 120);          // speed it wants to carry through that corner
  const dCorner = kAt * spacing;                         // distance to the tightest point ahead
  // physics braking distance from here down to the corner speed; a smaller safety margin for
  // braver drivers (higher brakeDiv) so they brake later and reach a higher straight-line peak.
  const DECEL = 11;                                      // ~grip-limited deceleration (m/s^2)
  const margin = 1 + 14 / sk.brakeDiv;                   // ~1.6 (cautious) .. ~1.5 (brave)
  const needBrake = Math.max(0, (speed * speed - cornerV * cornerV) / (2 * DECEL)) * margin;
  const atBrakingPoint = speed > cornerV + 1 && dCorner <= needBrake;
  // KEY: stay HARD on the throttle until the braking point, then brake hard — like a human.
  // The old code lifted off and coasted the instant speed exceeded the upcoming corner's
  // speed (even with the corner hundreds of metres away), bleeding speed for free. Now it
  // accelerates flat-out right up to the braking zone, so it reaches its true straight-line peak.
  if (atBrakingPoint) o.brake = 1;                                 // last responsible moment -> brake
  else if (speed < 120 && dCorner > needBrake) o.gas = 1;          // room left before the corner -> flat out
  else if (speed < cornerV - 1) o.gas = 1;                         // through the corner -> hold corner speed
  // STRAIGHT-LINE PACE: open DRS (low drag) and deploy ERS whenever flat out — including the
  // drive out of a corner. step() auto-closes DRS under braking/steering, so this is safe.
  if (o.gas && o.brake === 0 && speed > 25) o.drs = 1;
  if (o.gas && c.ers > 0.05) o.boost = 1;
  // PIT speed control (overlaid on the racing inputs above): on the approach, bleed speed so the car
  // arrives no faster than it can stop; once physically in the lane, obey the limiter and creep to the box
  // slot, then hold the brakes so it never rolls back out unserviced. Corner braking above still applies.
  if (c._pitState === 'in') {
    const total = track.total;
    let ds = c._pitTargetS - c.s;                                   // arc gap to this car's box slot
    if (ds > total / 2) ds -= total; else if (ds < -total / 2) ds += total;
    const p = pts[i], laneHere = inPitLane(track, i, (c.x - p.x) * p.nx + (c.y - p.y) * p.ny);   // actually ON pit asphalt?
    if (!laneHere && ds < 0) ds += total;                           // a slot behind us on the racing line is a lap away
    o.boost = 0; o.drs = 0;                                         // no ERS/DRS in the pit lane
    if (laneHere) {                                                 // fully on pit asphalt: roll in at limiter speed,
      const vT = Math.min(PIT_SPEED, Math.sqrt(2 * 6 * Math.max(0, ds)));   // then ease to a dead stop at the slot
      if (speed > vT + 0.5) { o.gas = 0; o.brake = 1; }
      else if (speed < vT - 1.5 && ds > 1) { o.gas = 1; o.brake = 0; }
      else { o.gas = 0; o.brake = 0; }
    } else if (track.pit.off[i] > 0.5) {                            // in the ramp zone, peeling across to the lane: hold a
      if (speed > 11) { o.gas = 0; o.brake = 1; }                   // low crawl so full steering lock + lateral grip are
      else if (speed < 8) { o.gas = 1; o.brake = 0; }               // available to cut across before the pit wall (index 2)
      else { o.gas = 0; o.brake = 0; }
    } else if (ds < 250) {                                          // approach: bleed to lane speed EARLY, so braking is
      if (speed > PIT_SPEED + 1) { o.gas = 0; o.brake = 1; }        // finished BEFORE the peel zone (hard braking there
      else if (speed < PIT_SPEED - 2) { o.gas = 1; o.brake = 0; }   // steals the lateral grip needed to turn in)
      else { o.gas = 0; o.brake = 0; }
    }
    // ds >= 250 and not in the pit zone yet: still far out -> leave the normal racing inputs untouched
  }
  return o;
}
