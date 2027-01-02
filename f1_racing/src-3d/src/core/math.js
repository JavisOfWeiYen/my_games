export const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
/** Smallest signed angle equal to `a` (radians). */
export const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));
