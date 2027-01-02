// One scripted drive, used twice: to record how the pre-refactor release behaved (fixtures/legacy-trace.json) and to check
// that the current rules still produce the same race. The player follows the AI line, leaves the road now and then, and pits.
export const SCENARIOS = [0, 1, 2, 3, 4, 5].map(track => ({ track, rivals: [7, 7, 5, 7, 3, 7][track], difficulty: track % 2 ? 'hard' : 'easy', seed: 1000 + track, frames: 9000 }));
export const frameMs = i => i % 97 === 0 ? 100 : i % 31 === 0 ? 50 : 16;
export function mulberry(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** `sim`: { car, aiCars, track, input, drive(car) -> AI input, pitDone(), frame(ms), finished(), sample() } */
export function play(sim, { frames }, onSample, every = 300) {
  for (let i = 1; i <= frames && !sim.finished(); i++) {
    Object.assign(sim.input, sim.drive(sim.car));
    const k = i % 700; if (k > 640) { sim.input.right = i % 1400 > 700 ? 1 : 0; sim.input.left = 1 - sim.input.right; sim.input.gas = 1; sim.input.brake = 0; }   // off the road, into the barrier
    if (k > 100 && k < 110) sim.input.hand = 1;
    if (i === 1200 && sim.aiCars[0]) sim.aiCars[0].tyre.wear = .9;                                  // a tyre suddenly gone: this rival pits
    if (i === 2000) { sim.car._pitState = 'in'; sim.car._pitTargetS = sim.track.pit.boxS; }          // the player pits too
    if (sim.car._pitState === 'in' && sim.pitDone()) sim.car._pitState = 'out';
    if (sim.car._pitState === 'out' && sim.track.pit.off[sim.car.nearIdx] < 0) sim.car._pitState = 0;
    sim.frame(frameMs(i));
    if (i % every === 0 || sim.finished()) onSample(i, sim.sample());
  }
}
