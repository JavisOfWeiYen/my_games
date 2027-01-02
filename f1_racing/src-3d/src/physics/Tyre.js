import { COMPOUNDS, A, B, WHEELBASE, CA_F, CA_R, G, SLOW_FRONT } from '../core/config.js';
import { clamp } from '../core/math.js';

export const freshTyre = compound => ({ compound, wear: 0, temp: 80 });   // wear 0..1, temp °C
export function fitFresh(tyre, compound) { tyre.compound = compound; tyre.wear = 0; tyre.temp = 80; }

/** Grip multiplier of a tyre. Off-temperature tyres lose grip (floor 0.70, so the car is always drivable), worn ones up to 30%. */
export function tyreGrip(tyre) {
  const comp = COMPOUNDS[tyre.compound], tempGrip = clamp(1 - ((tyre.temp - comp.opt) / 80) ** 2, 0.70, 1);
  return comp.grip * tempGrip * (1 - tyre.wear * 0.30);
}
/** Front and rear slip angles. */
export function slipAngles(vlong, vlat, av, steer) {
  const eps = 2.0, rot = Math.atan2(av * B, Math.abs(vlong) + eps), side = Math.atan2(vlat, Math.abs(vlong) + eps);
  return { slipF: side + Math.atan2(av * A, Math.abs(vlong) + eps) - steer * Math.sign(vlong || 1), slipR: side - rot };
}
/**
 * Forces per axle. Lateral: Fy = Ca * slipAngle; Ca is negative, so the force OPPOSES the slip (self-stabilising) — don't
 * negate it. Longitudinal: brake bias 45/55, engine on the rear. The friction circle then caps the sum, so you can't brake
 * and turn (or power and turn) at the limit at once.
 */
export function axleForces({ slipF, slipR, grip, mass, drive, brk, sgn, slow, hand }) {
  const wF = mass * G * (B / WHEELBASE), wR = mass * G * (A / WHEELBASE);
  const dW = clamp(((drive - brk * sgn) / mass) * 0.03, -0.35, 0.35);      // weight transfer: accel -> rear, brake -> front
  const loadF = wF * (1 - dW), loadR = wR * (1 + dW);
  let flatF = clamp(CA_F * (1 + SLOW_FRONT * slow) * slipF, -grip, grip) * loadF;
  let flatR = clamp(CA_R * slipR, -grip, grip) * loadR;
  let longF = -brk * 0.45 * sgn, longR = drive - brk * 0.55 * sgn;
  { const m = grip * loadF, c = Math.hypot(longF, flatF); if (c > m) { const s = m / c; longF *= s; flatF *= s; } }
  { const m = grip * loadR, c = Math.hypot(longR, flatR); if (c > m) { const s = m / c; longR *= s; flatR *= s; } }
  if (hand) flatR *= 0.55;                                                 // handbrake breaks the rear loose
  return { flatF, flatR, longF, longR };
}
/** Temperature and wear. `load` is the lateral g through the tyres. */
export function ageTyre(tyre, { speed, load, slipMag }, dt) {
  if (speed > 1.5) {
    const heat = 30 + load * 12 + slipMag * 38;                            // working temperature from load + sliding
    const cool = (tyre.temp - 25) * (0.32 + speed * 0.006);                // air cooling, stronger at speed
    tyre.temp = clamp(tyre.temp + (heat - cool) * dt, 25, 170);
    tyre.wear = Math.min(1, tyre.wear + COMPOUNDS[tyre.compound].wear * (0.003 + slipMag * 0.02) * dt);
  } else tyre.temp += (25 - tyre.temp) * 0.05 * dt;                        // cool toward ambient when parked
}
