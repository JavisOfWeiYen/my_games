import { CAR_R } from '../core/config.js';
import { clamp } from '../core/math.js';
/**
 * Car to car: each car is a disc; overlapping pairs are pushed apart and trade a damped impulse (a nudge, not a bounce).
 * Cars being recovered or in the pit lane are ghosts. `onHit(a, b, closingSpeed)` reports each contact.
 */
export function collideCars(cars, onHit) {
  for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) {
    const A = cars[a], B = cars[b];
    if (A._recovering || B._recovering || A._inPit || B._inPit) continue;
    const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), min = CAR_R * 2;
    if (d >= min || d < 1e-4) continue;
    const nx = dx / d, ny = dy / d, push = (min - d) * 0.5;
    A.x -= nx * push; A.y -= ny * push; B.x += nx * push; B.y += ny * push;       // separate (equal mass)
    const vn = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;                           // closing speed along the normal
    if (vn >= 0) continue;
    const j = -(1 + 0.15) * vn / 2;                                              // low restitution -> a thunk
    A.vx -= j * nx; A.vy -= j * ny; B.vx += j * nx; B.vy += j * ny;
    // a glancing hit twists the nose away from the contact; a square rear-end barely yaws
    const impact = Math.min(1, -vn / 16), K = 1.7;
    const sideA = 1 - Math.abs(Math.cos(A.a) * nx + Math.sin(A.a) * ny);         // 1 = pure side hit, 0 = rear/front
    const sideB = 1 - Math.abs(Math.cos(B.a) * nx + Math.sin(B.a) * ny);
    A.av -= Math.sign(Math.cos(A.a) * ny - Math.sin(A.a) * nx) * impact * sideA * K;
    B.av += Math.sign(Math.cos(B.a) * ny - Math.sin(B.a) * nx) * impact * sideB * K;
    onHit?.(A, B, -vn);
  }
}
/** Car to roadside props: solid ones push the car out and scrub speed, breakable ones fall. Returns the hardest solid hit (m/s). */
export function collideScenery(c, track) {
  const bk = track.sceneryBuckets, N = bk.length; let hardest = 0;
  for (let w = -3; w <= 3; w++) for (const o of bk[((c.nearIdx + w) % N + N) % N]) {
    if (o.down || (c._recovering && o.solid) || !o.cc) continue;                 // a car being recovered passes through solid props
    for (const cc of o.cc) {
      const dx = c.x - cc.x, dy = c.y - cc.y, min = cc.r + CAR_R, d = Math.hypot(dx, dy);
      if (d >= min || d < 1e-4) continue;
      const nx = dx / d, ny = dy / d;
      if (o.breakable) { o.down = true; c.vx *= 0.9; c.vy *= 0.9; c.av += (nx * c.vy - ny * c.vx) * 0.02; continue; }
      c.x = cc.x + nx * min; c.y = cc.y + ny * min;
      const vn = c.vx * nx + c.vy * ny;                                          // speed into the prop (outward positive)
      if (vn < 0) { c.vx -= vn * nx; c.vy -= vn * ny; hardest = Math.max(hardest, -vn); }
      const rub = c.ai ? .22 : clamp(-vn * .02 - .01, 0, .22); c.vx *= 1 - rub; c.vy *= 1 - rub; c.av *= 1 - rub * 1.8;
    }
  }
  return hardest;
}
export function standPropsUp(track) { for (const o of track.scenery) if (o.down) o.down = false; }
