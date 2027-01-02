import { PIT_TIME, COMPOUND_ORDER } from '../core/config.js';
import { querySurface } from '../tracks/Track.js';
import { inPitLane } from '../tracks/PitLane.js';
import { fitFresh } from '../physics/Tyre.js';

/** The player's pit stop: notice the lane, hold the car in the box while the crew works, fit the chosen tyres, release. */
export class PlayerPit {
  next = 'medium'; done = false; inLane = false;
  constructor(car) { this.car = car; }
  /** seconds of service left, 0 = not being serviced */
  get stop() { return this.car._pitStop; }
  reset() { this.car._pitStop = 0; this.done = false; this.inLane = false; this.next = this.car.tyre.compound; }
  /** choose the compound for the next stop; the change itself only happens in the box */
  cycle() { this.next = COMPOUND_ORDER[(COMPOUND_ORDER.indexOf(this.next) + 1) % COMPOUND_ORDER.length]; }
  update(track, dt) {
    const { car } = this;
    if (car._pitStop > 0) {
      car.vx = car.vy = car.av = 0;
      car._pitStop -= dt;
      if (car._pitStop <= 0) { car._pitStop = 0; fitFresh(car.tyre, this.next); this.done = true; }   // no second service until out of the box
      return;
    }
    const q = querySurface(track, car.x, car.y, car);
    this.inLane = car._inPit = inPitLane(track, car.nearIdx, q.lat);       // _inPit: rivals pass through
    const nearBox = Math.abs(q.s - track.pit.boxS) < 5;
    if (this.inLane && nearBox && !this.done && Math.hypot(car.vx, car.vy) < 2.5) car._pitStop = PIT_TIME;
    if (!nearBox) this.done = false;
  }
}
