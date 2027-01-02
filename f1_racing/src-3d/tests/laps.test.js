import test from 'node:test';
import assert from 'node:assert/strict';
import { LapValidator, GATES } from '../src/racing/LapValidator.js';
import { newGame, lightsOut, place, carry, frames } from './support/helpers.js';

const T = 6000;
/** a car moving in 10 m steps; collects the events */
function walker(start = T - 10) {
  const v = new LapValidator(), ev = []; let s = start; v.reset(s);
  const go = (m, hop = 10) => { for (let left = Math.abs(m); left > 0; left -= hop) { s = (s + Math.sign(m) * Math.min(hop, left) + T) % T; v.update(s, T, e => { if (e !== 'gate') ev.push(e); }); } };
  const jump = to => { s = to; v.update(s, T, e => { if (e !== 'gate') ev.push(e); }); };
  return { v, ev, go, jump };
}
test('the first crossing starts timing, a full lap counts once', () => {
  const c = walker(); c.go(20); assert.deepEqual(c.ev, ['start']);
  c.go(T - 20); assert.deepEqual(c.ev, ['start']); c.go(20); assert.deepEqual(c.ev, ['start', 'lap']);
  c.go(T); assert.deepEqual(c.ev, ['start', 'lap', 'lap']);
});
test('going to and fro across the line gains nothing', () => {
  const c = walker(); for (let i = 0; i < 20; i++) { c.go(40); c.go(-40); }
  c.go(40); assert.deepEqual(c.ev, ['start']); assert.equal(c.v.passed, 1);
  c.go(T - 20); c.go(20); assert.deepEqual(c.ev, ['start', 'lap'], 'the lap itself is still valid');
  for (let i = 0; i < 20; i++) { c.go(-80); c.go(80); } assert.deepEqual(c.ev, ['start', 'lap']);
});
test('a lap driven backwards never counts, nor does half a lap and back', () => {
  const c = walker(); c.go(20); c.go(-T * 2); assert.deepEqual(c.ev, ['start']);
  const d = walker(); d.go(20); d.go(T / 2); d.go(-T / 2 - 40); d.go(60); assert.deepEqual(d.ev, ['start']);
});
test('skipped gates make the lap invalid, and the next full lap counts again', () => {
  const c = walker(); c.go(20); c.go(T * .2); c.jump(T * .9); c.go(T * .2); assert.deepEqual(c.ev, ['start', 'invalid']);
  c.go(T); assert.deepEqual(c.ev, ['start', 'invalid', 'lap']);
});
test('a small hop of the nearest-point search is not a shortcut', () => {
  const c = walker(); c.go(20); c.go(T / GATES - 50); c.go(60, 60); c.go(T); assert.deepEqual(c.ev, ['start', 'lap']);
});

test('game: moving the car to and fro across the line finishes nothing and stores nothing', () => {
  const g = newGame({ quali: false, rivals: 0 }); g.start(); lightsOut(g);
  for (const gap of [.003, .01, .1]) for (let i = 0; i < 12; i++) { place(g, g.car, 1 - gap); g.frame(.016); place(g, g.car, gap); g.frame(.016); }
  assert.equal(g.state.phase, 'race'); assert.ok(g.car.lap <= 1); assert.equal(g.best, 0);
  assert.equal(Object.keys(g.storage.data).some(k => k.includes('best')), false);
});
for (const who of ['player', 'rival']) test(`game: ${who} must drive every lap; then the race ends exactly once`, () => {
  const g = newGame({ quali: false, rivals: 1, track: 1 }); g.start(); lightsOut(g);
  const c = who === 'player' ? g.car : g.aiCars[0], other = who === 'player' ? g.aiCars[0] : g.car; let ended = 0;
  g.onChange(() => { if (g.state.finished) ended++; });
  const hold = () => { place(g, other, .5); };
  for (let lap = 0; lap < g.track.laps; lap++) { for (let k = 0; k < 10; k++) { hold(); carry(g, c, lap ? .0 : -.002, .004); carry(g, c, .004, -.004); } assert.equal(c.lap, lap + 1); carry(g, c, -.004, .999); }
  assert.equal(g.state.phase, 'race'); carry(g, c, .999, 1.003); assert.equal(g.state.phase, 'result'); assert.equal(ended, 1); assert.equal(g.standings[0], c);
  g.restart(); assert.equal(g.car.lap, 0); assert.equal(g.aiCars[0].lap, 0); assert.equal(g.car.laps.passed, 0);
});
test('game: backing over the line does not improve the position', () => {
  const g = newGame({ quali: false, rivals: 1 }); g.start(); lightsOut(g); const [a] = g.aiCars;
  carry(g, a, -.002, .03); place(g, a, .03); carry(g, g.car, -.002, .004); carry(g, g.car, .004, -.006); assert.equal(g.position, 2);
});
test('game: qualifying ignores laps with gates missing', () => {
  const g = newGame({ quali: true, rivals: 1 }); g.start(); lightsOut(g);
  for (const c of [g.car, g.aiCars[0]]) { carry(g, c, -.002, .01); for (let i = 0; i < 6; i++) { carry(g, c, .01, -.01); carry(g, c, -.01, .01); } assert.equal(c.qBest, 0); assert.equal(c.lap, 1); }
  assert.equal(g.state.phase, 'quali');
  carry(g, g.car, .01, 1.002); assert.ok(g.car.qBest > 0); assert.equal(g.state.phase, 'quali');
  carry(g, g.car, .002, 1.002); assert.equal(g.state.phase, 'quali-result'); assert.equal(g.best, 0, 'qualifying never sets the record');
});
test('game: driving through the pits completes the lap', () => {
  const g = newGame({ quali: false, rivals: 0 }); g.start(); lightsOut(g); carry(g, g.car, -.002, .96);
  const { lanePts } = g.track.pit; assert.equal(g.car.lap, 1);
  for (const p of lanePts) { g.car.x = p.x; g.car.y = p.y; g.car.vx = g.car.vy = 0; g.car.nearIdx = p.i; g.frame(.016); }
  assert.equal(g.car.lap, 2); assert.ok(g.best > 0);
});
