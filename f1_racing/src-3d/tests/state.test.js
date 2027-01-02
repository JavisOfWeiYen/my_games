import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, lightsOut, frames, carry } from './support/helpers.js';
const snap = g => JSON.stringify([g.allCars.map(c => [c.name, c.x, c.y, c.lap, c.s]), g.champ, g.trackIndex, g.difficulty, g.qualiOn, g.champMode]);

test('while paused (and while racing) the race can not be changed', () => {
  const g = newGame({ rivals: 5, quali: false }); g.setMode(true); g.start(); lightsOut(g); frames(g, 5);
  for (const pause of [true, false]) {
    if (pause) g.togglePause(); const before = snap(g), stored = JSON.stringify(g.storage.data);
    assert.equal(g.setRivals(0), false); assert.equal(g.setDifficulty('hard'), false); assert.equal(g.setQuali(true), false);
    assert.equal(g.setMode(false), false); assert.equal(g.pickTrack(3), false); assert.equal(g.newSeason(), false); assert.equal(g.start(), false);
    assert.equal(snap(g), before); assert.equal(JSON.stringify(g.storage.data), stored); assert.equal(g.allCars.length, 6); assert.equal(g.champ.rivals, 5);
    if (pause) { g.togglePause(); assert.equal(snap(g), before, 'resuming changes nothing'); }
  }
});
test('R in the menu does nothing', () => {
  const g = newGame({ quali: false }); assert.equal(g.restart(), false); frames(g, 5);
  assert.equal(g.state.phase, 'menu'); assert.equal(g.countdown, 0); assert.equal(g.clock.now, 0); assert.equal(g.state.menuVisible, true);
});
test('R while paused closes the pause, drops held keys and old times, and lines up again', () => {
  const g = newGame({ quali: false, rivals: 3 }); g.start(); lightsOut(g); g.input.gas = 1; frames(g, 6); g.togglePause(); g.input.left = 1;
  assert.equal(g.restart(), true); assert.equal(g.state.paused, false); assert.equal(g.state.menuVisible, false);
  assert.ok(Object.values(g.input).every(v => v === 0)); assert.equal(g.lapNow, 0); assert.equal(g.clock.now, 0); assert.ok(g.countdown > 3); assert.equal(g.car.lap, 0); assert.equal(g.telemetry.samples.length, 0);
});
test('nothing but resume, restart and menu works on a pause', () => {
  const g = newGame({ quali: true, rivals: 2 }); g.start(); lightsOut(g); g.togglePause();
  assert.equal(g.endQualifying(), false); assert.equal(g.advance(), false); assert.equal(g.state.phase, 'quali'); assert.equal(g.state.paused, true);
});
test('back to the menu: everything can be changed again, and a new race does not inherit the old grid', () => {
  const g = newGame({ quali: true, rivals: 5 }); g.start(); lightsOut(g); g.endQualifying(); g.advance(); g.togglePause();
  assert.equal(g.toMenu(), true); assert.equal(g.state.menuVisible, true); assert.equal(g.setRivals(1), true); g.setQuali(false); g.pickTrack(5);
  g.start(); g.restart(); assert.equal(g.track.name, 'Monaco'); assert.equal(g.allCars.length, 2); lightsOut(g); frames(g, 3);
});
test('leaving and continuing a championship round keeps the season', () => {
  const g = newGame({ quali: false, rivals: 4 }); g.setMode(true); g.start(); lightsOut(g); g.togglePause(); g.toMenu();
  g.setRivals(0); g.start(); assert.equal(g.allCars.length, 5); assert.equal(g.champ.round, 0); assert.deepEqual(g.champ.pts, {});
});
test('player pit stop: choose, stop in the box, 2.6 s, fresh tyres of that kind, once', () => {
  const g = newGame({ quali: false, rivals: 0, track: 1 }); g.start(); lightsOut(g); carry(g, g.car, -.002, .5); g.car.tyre.wear = .7; g.cycleTyre(); assert.equal(g.pit.next, 'hard');
  const { boxX, boxY } = g.track.pit; Object.assign(g.car, { x: boxX, y: boxY, nearIdx: 8, vx: 0, vy: 0 }); g.input.gas = 1;       // even with the throttle held
  g.frame(.016); assert.ok(g.pit.stop > 2.5); frames(g, 2.5); assert.equal(g.car.tyre.compound, 'medium'); assert.ok(Math.hypot(g.car.x - boxX, g.car.y - boxY) < 1, 'held in the box');
  frames(g, .15); assert.equal(g.car.tyre.compound, 'hard'); assert.ok(g.car.tyre.wear < .01); assert.equal(g.pit.stop, 0); frames(g, .1); assert.equal(g.pit.stop, 0);
});
