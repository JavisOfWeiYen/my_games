// Decides when a lap counts. The lap is cut into GATES equal parts; gate 0 is the start/finish line. A lap is complete only
// when every gate has been passed forwards, in order, and then the line. Driving back through a gate takes it away again, so
// going to and fro across the line gains nothing. Gates are positions along the centreline, so the pit lane passes them too.
export const GATES = 12;
// A car can't cover more than this between two checks (cars do 12 m at most; the rest is for the nearest-point search hopping
// across the inside of a hairpin). A longer hop is a shortcut or a repositioned car, and passes no gate.
export const MAX_HOP = 120;

export class LapValidator {
  #s = 0; #passed = 0; #started = false;
  /** Put the car at arc position `s` with no progress, e.g. on the grid behind the line. */
  reset(s) { this.#s = s; this.#passed = 0; this.#started = false; }
  /** gates passed since the lap began, the line included; 0 = behind the line */
  get passed() { return this.#passed; }
  /** crossed the line once, then backed over it */
  get behindLine() { return this.#started && this.#passed === 0; }
  /**
   * The car is now at `s` on a lap of `total` metres. Calls `on(event, gate)` with 'start' (first crossing: timing begins),
   * 'gate' (next gate passed), 'lap' (valid lap complete) or 'invalid' (crossed the line with gates missing).
   */
  update(s, total, on) {
    const part = v => Math.min(GATES - 1, Math.floor(v / (total / GATES))), from = part(this.#s), to = part(s);
    let d = s - this.#s; this.#s = s;
    if (d > total / 2) d -= total; else if (d < -total / 2) d += total;
    const hop = Math.abs(d) > MAX_HOP;
    if (d > 0) for (let g = from; g !== to;) { g = (g + 1) % GATES; this.#forward(g, hop, on); }
    else if (d < 0) for (let g = from; g !== to; g = (g + GATES - 1) % GATES) this.#backward(g, hop);
  }
  #forward(gate, hop, on) {
    if (hop) { if (gate === 0 && this.#passed > 1) { this.#passed = 0; on('invalid', 0); } return; }
    if (gate !== 0) { if (gate === this.#passed) { this.#passed++; on('gate', gate); } return; }
    if (this.#passed === GATES) { this.#passed = 1; on('lap', 0); }
    else if (!this.#started) { this.#started = true; this.#passed = 1; on('start', 0); }
    else if (this.#passed === 0) this.#passed = 1;                 // back where the lap began
    else if (this.#passed > 1) { this.#passed = 1; on('invalid', 0); }
  }
  #backward(gate, hop) { if (!hop && this.#passed > 0 && gate === this.#passed - 1) this.#passed--; }
}
