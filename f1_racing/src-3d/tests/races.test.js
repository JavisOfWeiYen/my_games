// Whole sessions, driven by the AI driver in the player's seat as fast as the machine allows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, autopilot, carry, lightsOut, place } from './support/helpers.js';

test('a complete race driven lap by lap: times add up, a record is stored', () => {
  const g = newGame({ quali: false, rivals: 3, track: 5 }); g.start(); autopilot(g, () => g.state.finished);
  assert.ok(Math.max(...g.allCars.map(c => c.lap)) === g.track.laps + 1); assert.equal(g.standings.length, 4); assert.equal(g.car.lap >= 1, true);
  if (g.car.lap >= 2) { assert.ok(g.best > 60000 && g.best < 200000, 'best ' + g.best); assert.equal(g.storage.data['apexgp-best:Monaco:real'], String(Math.round(g.best))); }
  const t = g.telemetry.samples; assert.ok(t.length > 5000); assert.equal(g.exportTelemetry().name, 'apex-telemetry-monaco.json'); assert.deepEqual(Object.keys(g.exportTelemetry().data), ['track', 'trackIndex', 'total', 'laps', 'difficulty', 'samples']);
});
test('qualifying to race: two timed laps, grid by time, a restart keeps that grid', () => {
  const g = newGame({ quali: true, rivals: 2, track: 0 }); g.start(); assert.equal(g.state.phase, 'quali'); autopilot(g, () => g.qualiClass);
  const q = g.qualiClass.map(c => c.qBest); assert.ok(g.car.qBest > 30000); assert.deepEqual(q.filter(Boolean), q.filter(Boolean).sort((a, b) => a - b)); assert.equal(g.best, 0);
  const order = g.qualiClass.map(c => c.name); g.advance(); assert.equal(g.state.phase, 'race');
  const grid = () => { const at = c => { const p = g.track.pts[c.nearIdx]; return [c.s, (c.x - p.x) * p.nx + (c.y - p.y) * p.ny]; }; return g.allCars.slice().sort((a, b) => at(b)[0] - at(a)[0] || at(a)[1] - at(b)[1]).map(c => c.name); }; assert.deepEqual(grid(), order); g.restart(); assert.deepEqual(grid(), order);
});
function win(g) { lightsOut(g); for (let l = 0; l < g.track.laps; l++) { for (const c of g.aiCars) place(g, c, .5); carry(g, g.car, l ? .002 : -.002, 1.002); } }
test('championship: each round pays once, also after a restart, and the season survives a reload', () => {
  let g = newGame({ quali: false, rivals: 7 }); g.setMode(true); g.start(); win(g);
  assert.equal(g.state.phase, 'result'); assert.equal(g.champ.pts.You, 25); assert.equal(g.champ.round, 1);
  g.restart(); win(g); assert.equal(g.champ.pts.You, 25, 'racing the same round again pays nothing'); assert.equal(g.champ.round, 1);
  const total = Object.values(g.champ.pts).reduce((a, b) => a + b); assert.equal(total, 98);
  g = newGame({ storage: g.storage }); assert.equal(g.champMode, true); assert.equal(g.nextRound, 1); assert.equal(g.track.name, 'Spa'); assert.equal(g.numRivals, 7);
  for (let r = 1; r < 6; r++) { if (r === 1) g.start(); else g.advance(); assert.equal(g.trackIndex, r); win(g); assert.equal(g.champ.pts.You, 25 * (r + 1)); }
  g.advance(); assert.equal(g.state.phase, 'champion'); assert.equal(g.champTable[0].name, 'You'); assert.equal(g.restart(), false);
  g.advance(); assert.equal(g.state.phase, 'menu'); assert.equal('apexgp-champ6' in g.storage.data, false);
});
for (const rivals of [0, 7]) test(`all six circuits start with ${rivals} rivals`, () => {
  for (let i = 0; i < 6; i++) { const g = newGame({ quali: false, rivals, track: i }); g.start(); assert.equal(g.allCars.length, rivals + 1); lightsOut(g); autopilot(g, () => g.clock.now > 8000); assert.ok(g.allCars.every(c => Number.isFinite(c.x) && c.lap === 1)); }
});
