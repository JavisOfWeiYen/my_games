import { CHAMP_POINTS } from '../core/config.js';
/**
 * One season: the calendar driven once, points per round. The saved form is { round, pts, diff, rivals }, where `round` counts
 * COMPLETED rounds (= index of the next one), `pts` is keyed by car name, and diff / rivals are fixed at the season's start.
 */
export class Championship {
  gain = {};                 // points per car in the round just finished
  #awarded = false;          // this round's points are banked: racing it again must not pay twice
  constructor(saved, rounds) { Object.assign(this, { ...saved, pts: { ...saved.pts }, rounds }); }
  static fresh(diff, rivals, rounds) { return new Championship({ round: 0, pts: {}, diff, rivals }, rounds); }
  get complete() { return this.round >= this.rounds; }
  get underway() { return this.round > 0 && !this.complete; }
  beginRound() { this.#awarded = false; }
  /** Bank the round once. Returns false if it was already banked. */
  award(standings) {
    if (this.#awarded) return false;
    this.#awarded = true; this.gain = {};
    standings.forEach((c, i) => {
      const p = CHAMP_POINTS[i] || 0;
      this.gain[c.name] = p;
      if (p) this.pts[c.name] = (this.pts[c.name] || 0) + p;
    });
    this.round++;
    return true;
  }
  /** every car with points or in the field, best first (the player wins ties) */
  table(cars, player) {
    const names = new Set([...Object.keys(this.pts), ...cars.map(c => c.name)]);
    return [...names].map(name => ({ name, col: cars.find(c => c.name === name)?.col ?? '#8892a6', pts: this.pts[name] || 0, isP: name === player.name }))
      .sort((a, b) => b.pts - a.pts || (b.isP ? 1 : 0) - (a.isP ? 1 : 0));
  }
  toJSON() { const { round, pts, diff, rivals } = this; return { round, pts, diff, rivals }; }
}
