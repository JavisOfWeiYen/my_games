// Qualifying rules: an out-lap, then timed laps; each car keeps its best.
export const resetQualifying = cars => { for (const c of cars) { c.qBest = 0; c.qLapStart = null; } };
/** A car crossed the line at `now` (race clock). `complete`: the lap it finished was valid. */
export function qualifyingLine(c, now, complete) {
  if (complete && c.qLapStart !== null) { const t = now - c.qLapStart; if (!c.qBest || t < c.qBest) c.qBest = t; }
  c.qLapStart = now;
}
/** Fastest first. Cars without a time go to the back: rivals in field order, then the player. */
export function classify(cars, player) {
  const timed = cars.filter(c => c.qBest).sort((a, b) => a.qBest - b.qBest);
  const noTime = cars.filter(c => !c.qBest).sort((a, b) => (a === player ? 1 : 0) - (b === player ? 1 : 0));
  return [...timed, ...noTime];
}
