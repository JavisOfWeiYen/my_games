import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, lightsOut, carry, frames } from './support/helpers.js';
const near = (a, b, tol = 20) => assert.ok(Math.abs(a - b) <= tol, `${a} should be about ${b}`);

test('drive 2 s, pause 10 s, drive 1 s: the lap clock says 3 s', () => {
  const g = newGame({ quali: false, rivals: 0 }); g.start(); lightsOut(g);
  frames(g, 2); g.togglePause(); frames(g, 10); near(g.lapNow, 2000); g.togglePause(); frames(g, 1);
  near(g.lapNow, 3000); near(g.telemetry.samples.at(-1).t, 3000); near(g.clock.now, 3000);
});
test('pausing again and again adds nothing', () => {
  const g = newGame({ quali: false, rivals: 0 }); g.start(); lightsOut(g);
  for (let i = 0; i < 10; i++) { frames(g, .2); g.togglePause(); frames(g, 3); g.togglePause(); } near(g.lapNow, 2000, 100);
});
test('the start lights wait during a pause and never count as race time', () => {
  const g = newGame({ quali: false, rivals: 0 }); g.start(); frames(g, 1); const left = g.countdown;
  g.togglePause(); frames(g, 10); assert.equal(g.countdown, left); g.togglePause(); lightsOut(g); assert.equal(g.clock.now, 0); frames(g, 1); near(g.lapNow, 1000);
});
test('a hidden tab (one huge frame) is not caught up', () => {
  const g = newGame({ quali: false, rivals: 0 }); g.start(); lightsOut(g); frames(g, 2); g.frame(60); near(g.lapNow, 2000, 130); frames(g, 1); near(g.lapNow, 3000, 130);
});
test('lap, sectors and qualifying times leave the pause out, and agree', () => {
  const run = pause => {
    const g = newGame({ quali: true, rivals: 0 }); g.start(); lightsOut(g); const splits = []; const rec = () => splits.push(...g.sectors.times.filter(Boolean));
    carry(g, g.car, -.002, .2); if (pause) { g.togglePause(); frames(g, 30); g.togglePause(); } carry(g, g.car, .2, .9); rec(); carry(g, g.car, .9, 1.002);
    return { lap: g.car.qBest, s12: splits, flash: g.sectors.best.reduce((a, b) => a + b) };
  };
  const a = run(false), b = run(true); near(a.lap, b.lap, 1); assert.deepEqual(a.s12.map(Math.round), b.s12.map(Math.round)); near(b.flash, b.lap, 1);
});
