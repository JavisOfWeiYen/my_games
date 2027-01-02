/** Race time in milliseconds. It only moves when the simulation moves, so pauses, hidden tabs and the start lights never count. */
export class RaceClock {
  #ms = 0;
  get now() { return this.#ms; }
  advance(seconds) { if (seconds > 0) this.#ms += seconds * 1000; return this.#ms; }
  reset() { this.#ms = 0; }
}
