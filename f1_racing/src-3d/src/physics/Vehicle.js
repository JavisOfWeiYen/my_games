import { MASS, INERTIA, A, B, ENGINE, BRAKE_F, POWER, ROLL, RESIST, DRAG, MAX_STEER, MAX_SPEED, G, FUEL_MASS, ERS_BOOST,
  PIT_SPEED, FAST_STEER_CUT, SLOW_YAW_FREE } from '../core/config.js';
import { clamp } from '../core/math.js';
import { querySurface } from '../tracks/Track.js';
import { freshTyre, tyreGrip, slipAngles, axleForces, ageTyre } from './Tyre.js';
import { gripBudget, drsOpens, dragFactor } from './Aerodynamics.js';
import { keepOnTrack } from './TrackLimits.js';
import { LapValidator } from '../racing/LapValidator.js';

/** One factory builds every car, player and rivals alike: step() treats them the same apart from the `ai` exceptions noted there. */
export function makeCar(opts = {}) {
  const sk = opts.skill || { gCorner: 3.6, brakeDiv: 19, look: 0.45, commit: 1.0 }, col = opts.col || '#ffd24a';
  return {
    x: 0, y: 0, a: 0, vx: 0, vy: 0, av: 0, steer: 0, throttle: 0, brake: 0, hand: 0,
    tyre: freshTyre(opts.compound || 'medium'),
    fuel: 1, ers: 0.7,                                 // 1 = full tank; 0..1 battery charge
    ersOn: false, drs: 0,                              // live state for the HUD
    sgrip: 1, sres: 1, sdrv: 1,                        // smoothed surface grip / resistance / drive multipliers
    nearIdx: 0,                                        // cached nearest centreline index (see querySurface)
    _offT: 0, _recovering: false,                      // marshal recovery: off-track time, and "being brought back"
    _stallT: 0, _progS: 0,                             // time with almost no progress while off line, and where that began
    _pin: 0, _stuckT: 0, _stuckX: null, _stuckY: null, // the player's own, quicker stuck detector
    // rivals' pit state: 0 = racing, 'in' = heading for the box, 'out' = serviced, rejoining
    _pitState: 0, _pitStop: 0, _pitNext: null, _pitTargetS: 0, _inPit: false, _wearRef: 0,
    lap: 0, s: 0, laps: new LapValidator(),            // laps started (0 = on the grid), arc position, lap checkpoints
    qBest: 0, qLapStart: null,                         // qualifying: best timed lap, and when the current one began (race clock, ms)
    ai: !!opts.ai, name: opts.name || 'You', col,
    livery: opts.livery || { base: col, accent: '#15171c', wing: col },
    // gCorner = how near the grip limit it corners; brakeDiv = how late it brakes (bigger = later); look = steering
    // lookahead; commit = throttle confidence near the corner speed. `skill` is live, `baseSkill` the Easy baseline.
    skill: { ...sk }, baseSkill: { ...sk },
  };
}
export function resetCar(car, track) {
  const p = track.pts[0];
  car.x = p.x; car.y = p.y; car.a = Math.atan2(p.uy, p.ux);
  car.vx = car.vy = car.av = car.steer = 0;
  car.throttle = car.brake = 0; car.sgrip = car.sres = car.sdrv = 1;
  car.tyre.wear = 0; car.tyre.temp = 80;        // fresh set of the current compound
  car.fuel = 1; car.ers = 0.7; car.ersOn = false; car.drs = 0;
  car.nearIdx = 0; car._offT = 0; car._recovering = false; car._stallT = 0; car._progS = 0;
  car._pin = 0; car._stuckT = 0; car._stuckX = car._stuckY = null;
  car._pitState = 0; car._pitStop = 0; car._pitNext = null; car._pitTargetS = 0; car._inPit = false; car._wearRef = 0;
}
/** Ease throttle and brake toward the input source (keys, buttons or the AI driver). */
export function applyInput(car, input, dt) {
  car.throttle += (input.gas - car.throttle) * Math.min(1, dt * 9);
  if (Math.abs(input.gas - car.throttle) < 0.02) car.throttle = input.gas;
  car.brake += (input.brake - car.brake) * Math.min(1, dt * 14);
  if (Math.abs(input.brake - car.brake) < 0.02) car.brake = input.brake;
  car.hand = input.hand;
}
// grip, rolling resistance and drive on each surface
function surfaceFactors(surf, car, vlong) {
  switch (surf) {
    case 'grass': return car.ai ? [0.62, 4.5, 0.6]
      : [.72, 2.6, .8];                         // player: slow enough to punish, easy enough to drive out of
    case 'kerb': return [0.85, 1.6, 1];
    case 'pit': return [1, vlong > PIT_SPEED ? 9 : 1.2, vlong > PIT_SPEED ? 0 : 0.8];   // asphalt with an automatic limiter
    default: return [1, 1, 1];
  }
}
/** Advance one car by `dt` seconds (two-axle slip model). Returns what the rest of the game wants to know about the step. */
export function step(car, input, dt, track) {
  // steering: ease toward input, with less authority at speed. +steer = right (canvas y points down)
  const speed = Math.hypot(car.vx, car.vy);
  const steerTarget = (input.right - input.left) * MAX_STEER * (1 - Math.min(0.55, speed / 105));
  const fast = !car.ai && track.real ? clamp((speed - 22) / 38, 0, 1) : 0;
  car.steer += (steerTarget * (1 - FAST_STEER_CUT * fast) - car.steer) * Math.min(1, dt * 6);

  const cs = Math.cos(car.a), sn = Math.sin(car.a);
  let vlong = cs * car.vx + sn * car.vy, vlat = -sn * car.vx + cs * car.vy;     // velocity in the car's frame

  // the surface sets grip and resistance, smoothed so crossing a boundary doesn't snap the handling
  const surf = querySurface(track, car.x, car.y, car), [gripT, resT, drvT] = surfaceFactors(surf.surf, car, vlong);
  car.sgrip += (gripT - car.sgrip) * Math.min(1, dt * 6);
  car.sres  += (resT  - car.sres ) * Math.min(1, dt * 6);
  car.sdrv  += (drvT  - car.sdrv ) * Math.min(1, dt * 6);

  const m = MASS + car.fuel * FUEL_MASS;                                  // heavier with fuel -> slower, more inertia
  const boosting = !!input.boost && car.ers > 0 && car.throttle > 0, drsOpen = drsOpens(input.drs, car, speed);
  car.ersOn = boosting; car.drs = drsOpen ? 1 : 0;
  const slow = track.real ? clamp((30 - speed) / 13, 0, 1) : 0;
  const grip = gripBudget(speed, slow) * car.sgrip * tyreGrip(car.tyre);

  const { slipF, slipR } = slipAngles(vlong, vlat, car.av, car.steer), sgn = Math.sign(vlong || 1), fuelOut = car.fuel <= 0;
  const engineForce = fuelOut ? 0 : car.throttle * Math.min(ENGINE, POWER / Math.max(Math.abs(vlong), 6));
  const drive = engineForce * car.sdrv + (boosting ? ERS_BOOST : 0);
  const brk = car.brake * BRAKE_F + (car.hand ? BRAKE_F * 0.9 : 0);
  const { flatF, flatR, longF, longR } = axleForces({ slipF, slipR, grip, mass: m, drive, brk, sgn, slow, hand: car.hand });

  const ftr = longF + longR, dragF = dragFactor(drsOpen);
  const roll = ROLL * car.sres * (vlong / (Math.abs(vlong) + 4));         // gentle near standstill -> no sudden slowdown when lifting
  const fx = ftr - Math.sin(car.steer) * flatF - roll - dragF * vlong * Math.abs(vlong);
  const fy = Math.cos(car.steer) * flatF + flatR - (RESIST * car.sres) * vlat - DRAG * vlat * Math.abs(vlat);
  const torque = A * Math.cos(car.steer) * flatF - B * flatR;

  // integrate in the car's frame
  const ax = fx / m, ay = fy / m;
  vlong += ax * dt; vlat += ay * dt;
  car.av += (torque / INERTIA) * dt;
  if (Math.abs(vlong) < 0.6 && !car.throttle && Math.abs(vlat) < 0.6) { vlong *= 0.7; vlat *= 0.7; car.av *= 0.6; }   // settle
  car.av *= (1 - Math.min(0.92, dt * (3.0 - SLOW_YAW_FREE * slow)));      // yaw damping (kills spin oscillation)
  const maxYaw = Math.max(0.5, 2.4 - speed * 0.026);
  car.av = clamp(car.av, -maxYaw, maxYaw);                                // hard anti-spin, tighter at speed

  car.vx = cs * vlong - sn * vlat;
  car.vy = sn * vlong + cs * vlat;
  const sp = Math.hypot(car.vx, car.vy); if (sp > MAX_SPEED) { car.vx *= MAX_SPEED / sp; car.vy *= MAX_SPEED / sp; }
  car.a += car.av * dt;
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  const jolt = keepOnTrack(car, dt, track);

  const slipMag = Math.abs(slipF) + Math.abs(slipR);
  const sliding = (slipMag > 0.32 && speed > 8) || (car.hand && speed > 6) || (surf.surf === 'grass' && speed > 12);
  const lockup = car.brake > 0.4 && speed > 14 && slipMag > 0.22;         // front tyres locking under heavy braking

  ageTyre(car.tyre, { speed, load: (Math.abs(flatF) + Math.abs(flatR)) / (m * G), slipMag }, dt);
  if (boosting) car.ers = Math.max(0, car.ers - 0.17 * dt);               // ~6 s of full deploy from a full battery
  else if (car.brake > 0 && speed > 5) car.ers = Math.min(1, car.ers + 0.13 * dt);   // harvest under braking
  else car.ers = Math.min(1, car.ers + 0.015 * dt);
  if (!fuelOut) car.fuel = Math.max(0, car.fuel - (0.0010 + car.throttle * 0.0022) * dt);

  return { surf: surf.surf, speed, slipMag, sliding, lockup, jolt };
}
