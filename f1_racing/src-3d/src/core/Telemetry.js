// Per-frame trace of the player's drive, so a real lap can be exported and analysed.
const MAX_SAMPLES = 60000;
export class Telemetry {
  samples = [];
  clear() { this.samples = []; }
  record(car, lapMs) {
    if (this.samples.length > MAX_SAMPLES) return;
    this.samples.push({
      t: +lapMs.toFixed(0),                                     // race-clock ms since this lap began
      lap: car.lap, s: +car.s.toFixed(1),                       // arc-position along the centreline (m)
      v: +(Math.hypot(car.vx, car.vy) * 3.6).toFixed(1),        // km/h
      thr: +car.throttle.toFixed(2), brk: +car.brake.toFixed(2),
      drs: car.drs, ers: +car.ers.toFixed(2), boost: car.ersOn ? 1 : 0,
      steer: +car.steer.toFixed(3),
      x: +car.x.toFixed(1), y: +car.y.toFixed(1),
    });
  }
  /** the exported file: name and contents */
  export({ track, trackIndex, difficulty }) {
    return {
      name: 'apex-telemetry-' + track.name.toLowerCase().replace(/\s+/g, '-') + '.json',
      data: { track: track.name, trackIndex, total: +track.total.toFixed(1), laps: track.laps, difficulty, samples: this.samples },
    };
  }
}
