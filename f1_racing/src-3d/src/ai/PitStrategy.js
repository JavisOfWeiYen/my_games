import { PIT_OFF, PIT_TIME, PIT_WEAR, LONG_RACE } from '../core/config.js';
import { querySurface } from '../tracks/Track.js';
import { inPitLane } from '../tracks/PitLane.js';
import { fitFresh } from '../physics/Tyre.js';

/** Which compound to fit, given the laps still to run: soft to sprint to the flag, hard for a long haul. */
export const pitCompound = lapsLeft => lapsLeft <= 1 ? 'soft' : lapsLeft <= 3 ? 'medium' : 'hard';

/**
 * A rival's pit stop: plan it when the tyres are gone and it pays, hold the car for PIT_TIME, fit fresh tyres, release.
 * Steering and braking into the box is done by the driver, which reads `_pitState`. Not used in qualifying.
 */
export function updateRivalPit(c, track, slot, dt) {
  const pit = track.pit, q = querySurface(track, c.x, c.y, c);
  const inLane = c._inPit = inPitLane(track, c.nearIdx, q.lat);
  if (c._pitStop > 0) {                                    // on the jacks
    c.vx = c.vy = c.av = 0;
    c._pitStop -= dt;
    if (c._pitStop <= 0) { c._pitStop = 0; fitFresh(c.tyre, c._pitNext); c._pitState = 'out'; }
    return;
  }
  if (c._pitState === 'out') { if (!inLane) c._pitState = 0; return; }
  if (c._pitState === 'in') {                              // stopped in the lane body -> start the service
    if (inLane && pit.off[c.nearIdx] > PIT_OFF * 0.5 && Math.hypot(c.vx, c.vy) < 2.5) c._pitStop = PIT_TIME;
    return;
  }
  // On the shipped two- and three-lap races no rival pits for normal wear. Two things do warrant a stop, both needing laps
  // left to pay back the ~10 s: a set suddenly spent (wear jumping as it never does in normal running), or a long race.
  const lapsLeft = track.laps - c.lap, wear = c.tyre.wear, spiked = wear - c._wearRef > 0.05;
  c._wearRef = wear;
  if (wear >= PIT_WEAR && ((spiked && lapsLeft >= 1) || (track.laps >= LONG_RACE && lapsLeft >= 2))) {
    c._pitState = 'in';
    c._pitNext = pitCompound(lapsLeft);
    c._pitTargetS = ((pit.boxS + slot * 5) % track.total + track.total) % track.total;   // stop points staggered down the lane, so cars queue instead of stacking
  }
}
