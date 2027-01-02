// What driving leaves behind for the picture: skid marks, tyre smoke, and the jolts the camera feels. Nothing here feeds back into the race.
import { A } from './config.js';
export class Effects {
  marks = []; smoke = []; shake = 0;
  constructor(random) { this.random = random; }
  jolt(v) { this.shake = Math.max(this.shake, v); }
  /** a tyre is sliding; the marks are laid under the player's car */
  slide(car) {
    const { random, smoke, marks } = this, cs = Math.cos(car.a), sn = Math.sin(car.a);
    for (const side of [-0.62, 0.62]) marks.push({ x: car.x - cs * 1.4 - sn * side, y: car.y - sn * 1.4 + cs * side });
    if (marks.length > 1600) marks.splice(0, marks.length - 1600);
    if (smoke.length < 140 && random() < 0.6)
      smoke.push({ x: car.x - cs * 1.6, y: car.y - sn * 1.6, life: 1, sz: 1.4 + random() * 1.6, vx: (random() - .5) * 2, vy: (random() - .5) * 2 });
  }
  /** front-tyre lock-up: smoke ahead of the camera, so it shows from the cockpit */
  lockup(car) {
    const { random, smoke } = this, cs = Math.cos(car.a), sn = Math.sin(car.a), fwd = A + 0.2;
    for (let i = 0; i < 2 && smoke.length < 170; i++) {
      const side = (random() - 0.5) * 2.6;
      smoke.push({ x: car.x + cs * fwd - sn * side, y: car.y + sn * fwd + cs * side, life: 1, sz: 1.3 + random() * 1.8, vx: (random() - .5) * 3, vy: (random() - .5) * 3 });
    }
  }
  /** once per displayed frame, also while paused */
  age() {
    const { smoke } = this;
    for (const s of smoke) { s.x += s.vx * 0.02; s.y += s.vy * 0.02; s.sz += 0.06; s.life -= 0.02; }
    for (let i = smoke.length - 1; i >= 0; i--) if (smoke[i].life <= 0) smoke.splice(i, 1);
    this.shake *= Math.pow(0.02, 0.016);
  }
}
