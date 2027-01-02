import test from 'node:test';
import assert from 'node:assert/strict';
import { Saves, createStore } from '../src/core/Storage.js';
import { TRACKS } from '../src/tracks/circuits.js';
import { Game } from '../src/core/Game.js';
import { fakeStorage, newGame, lightsOut } from './support/helpers.js';
const savesOn = (data, opts) => new Saves(createStore(() => fakeStorage(data)), opts);

test('storage blocked entirely: defaults, all six circuits, and choices last for the visit', () => {
  const saves = new Saves(createStore(() => { throw new DOMException('blocked', 'SecurityError'); })), g = new Game({ saves });
  assert.equal(TRACKS.length, 6); assert.equal(g.numRivals, 5); assert.equal(g.qualiOn, true);
  for (let i = 0; i < 6; i++) { assert.ok(g.pickTrack(i)); g.loadTrack(i); assert.equal(g.track.name, TRACKS[i].name); }
  g.setRivals(2); assert.equal(saves.rivals, 2); g.setQuali(false); g.start(); lightsOut(g); assert.equal(g.state.phase, 'race');
  saves.season = { round: 1, pts: {}, diff: 'easy', rivals: 2 }; saves.season = null; assert.equal(saves.season, null);
});
test('a full or read-only storage keeps working from memory', () => {
  const s = fakeStorage({ 'apexgp-rivals': '3' }); s.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  const saves = new Saves(createStore(() => s)); assert.equal(saves.rivals, 3); saves.rivals = 6; assert.equal(saves.rivals, 6);
});
test('the key names and formats of the released game', () => {
  const data = {}, s = savesOn(data); s.rivals = 4; s.difficulty = 'hard'; s.quali = false; s.track = 3; s.lang = 'vi';
  s.setBest(TRACKS[0], 61234.4); s.setBest(TRACKS[1], 150000); s.season = { round: 2, pts: { You: 43 }, diff: 'hard', rivals: 4 };
  assert.deepEqual(data, { 'apexgp-rivals': '4', 'apexgp-diff': 'hard', 'apexgp-quali': 'off', 'apexgp-track6': '3', 'apexgp-lang': 'vi',
    'apexgp-best:Apex GP': '61234', 'apexgp-best:Spa:real': '150000', 'apexgp-champ6': '{"round":2,"pts":{"You":43},"diff":"hard","rivals":4}' });
});
test('the trial build keeps its own saves and defaults', () => {
  const data = { 'apexgp-rivals': '7', 'apexgp-track6': '4' }, s = savesOn(data, { prefix: 'apexgp3d-', rivals: 1, quali: false });
  assert.equal(s.rivals, 1); assert.equal(s.quali, false); assert.equal(s.track, 0); s.rivals = 2; assert.equal(data['apexgp-rivals'], '7'); assert.equal(data['apexgp3d-rivals'], '2');
});
test('the circuit picked in the former seven-track game is found again', () => {
  const was = ['Apex GP', 'Apex GP', 'Apex GP', 'Monza', 'Silverstone', 'Spa', 'Monaco'];
  was.forEach((name, i) => assert.equal(TRACKS[savesOn({ 'apexgp-track': String(i) }).track].name, name));
  assert.equal(savesOn({ 'apexgp-track': '5', 'apexgp-track6': '2' }).track, 2, 'the newer key wins'); assert.equal(savesOn({}).track, 0);
});
test('nonsense in storage falls back instead of breaking the game', () => {
  for (const bad of ['', 'NaN', 'null', '-1', '99', '2.5', '{}', '[]', 'undefined']) {
    const s = savesOn({ 'apexgp-rivals': bad, 'apexgp-track6': bad, 'apexgp-track': bad, 'apexgp-diff': bad, 'apexgp-quali': bad, 'apexgp-champ6': bad, 'apexgp-best:Apex GP': bad });
    assert.equal(s.rivals, 5); assert.equal(s.track, 0); assert.equal(s.difficulty, 'easy'); assert.equal(s.quali, true); assert.equal(s.season, null); assert.equal(s.best(TRACKS[0], 1000), 0); new Game({ saves: s });
  }
  for (const j of ['{"round":1}', '{"round":"x","pts":{}}', '{"round":9,"pts":{}}', '{"round":1,"pts":[1]}', '{"round":1,']) assert.equal(savesOn({ 'apexgp-champ6': j }).season, null);
  assert.deepEqual(savesOn({ 'apexgp-champ6': '{"round":1,"pts":{"You":25,"X":"many","Y":-3},"diff":"?","rivals":99}' }).season, { round: 1, pts: { You: 25 }, diff: 'easy', rivals: 5 });
});
test('records: a real one is kept, an impossible one (left by the old lap bug) is ignored but not deleted', () => {
  const g = newGame({ storage: fakeStorage({ 'apexgp-best:Apex GP': '64', 'apexgp-best:Spa:real': '143210', 'apexgp-best:Spa': '70000' }) });
  assert.equal(g.best, 0); assert.equal(g.storage.data['apexgp-best:Apex GP'], '64'); g.loadTrack(1); assert.equal(g.best, 143210);
});
