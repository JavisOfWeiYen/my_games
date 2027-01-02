// The rules must race exactly as the last release before the refactor did (fixture recorded from that index.html).
// Only change the fixture together with a deliberate change to handling, AI or circuits.
import test from 'node:test';
import assert from 'node:assert/strict';
import trace from './fixtures/legacy-trace.json' with { type: 'json' };
import { Game } from '../src/core/Game.js';
import { Saves, createStore } from '../src/core/Storage.js';
import { aiDriver } from '../src/ai/Driver.js';
import { mulberry, play } from './support/scenario.js';

for (const t of trace) test(`circuit ${t.track}, ${t.rivals} rivals, ${t.difficulty}: same race as before`, () => {
  let seeded = null; const g = new Game({ saves: new Saves(createStore(), { quali: false }), random: () => seeded ? seeded() : .5 });
  seeded = mulberry(t.seed); g.setDifficulty(t.difficulty); g.setRivals(t.rivals); g.pickTrack(t.track); g.loadTrack(t.track); g.start(); while (g.countdown > 0) g.frame(.016);
  const sim = { car: g.car, aiCars: g.aiCars, track: g.track, input: g.input, drive: c => aiDriver(c, g.track), pitDone: () => g.pit.done, finished: () => g.state.finished, frame: ms => g.frame(ms / 1000),
    sample: () => g.allCars.map(c => [c.x, c.y, Math.hypot(c.vx, c.vy), c.lap]) };
  let n = 0;
  play(sim, t, (i, cars) => { const [at, was] = t.samples[n++]; assert.equal(i, at); cars.forEach((c, k) => c.forEach((v, j) => assert.ok(Math.abs(v - was[k][j]) < .002, `frame ${i}, ${g.allCars[k].name}: ${v} instead of ${was[k][j]}`))); });
  assert.equal(n, t.samples.length); assert.ok(Math.abs(g.best - t.best) < .01);
});
