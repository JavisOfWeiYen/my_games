import { GATES } from './LapValidator.js';
/** The player's three sector times, all on the race clock (ms). */
export class Sectors {
  reset(now) { this.current = 0; this.begin = now; this.times = [0, 0, 0]; this.best = [0, 0, 0]; this.flash = null; }
  constructor() { this.reset(0); }
  /** a new lap begins at the line */
  newLap(now) { this.current = 0; this.begin = now; this.times = [0, 0, 0]; }
  /** gates at one third and two thirds of the lap end sectors 1 and 2 */
  gate(gate, now) { if (this.current < 2 && gate === (this.current + 1) * GATES / 3) this.finish(now); }
  finish(now) {
    const k = this.current, t = now - this.begin, prev = this.best[k];
    this.times[k] = t;
    this.flash = { i: k, delta: prev ? t - prev : 0, t: now };      // delta to the best, shown for a moment
    if (!prev || t < prev) this.best[k] = t;
    this.begin = now; this.current = (k + 1) % 3;
  }
  /** the line ends sector 3 and the lap; an incomplete set (a gate missed earlier) records nothing */
  lap(now) { if (this.current === 2) this.finish(now); this.newLap(now); }
}
