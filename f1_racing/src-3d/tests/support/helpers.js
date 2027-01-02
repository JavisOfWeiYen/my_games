import { Game } from '../../src/core/Game.js';
import { Saves, createStore } from '../../src/core/Storage.js';
import { aiDriver } from '../../src/ai/Driver.js';
import { mulberry } from './scenario.js';

/** a localStorage stand-in holding plain strings; `data` can be inspected */
export function fakeStorage(data = {}) {
  return { data, getItem: k => Object.hasOwn(data, k) ? data[k] : null, setItem: (k, v) => { data[k] = String(v); }, removeItem: k => { delete data[k]; } };
}
/** a game on its own storage. Options: any of the saved settings, plus `storage`. */
export function newGame({ storage = fakeStorage(), rivals, quali, diff, track } = {}) {
  const d = { rivals, diff, track6: track, quali: quali === undefined ? undefined : quali ? 'on' : 'off' };
  for (const k in d) if (d[k] !== undefined) storage.setItem('apexgp-' + k, d[k]);
  const game = new Game({ saves: new Saves(createStore(() => storage)), random: mulberry(7) });
  game.storage = storage; return game;
}
export const frames = (game, seconds, dt = .016) => { for (let n = Math.round(seconds / dt); n > 0; n--) game.frame(dt); };
export const lightsOut = game => { while (game.countdown > 0) game.frame(.016); };
/** put a car at a fraction of the lap, standing still on the centreline */
export function place(game, car, f) {
  const { pts } = game.track, i = ((Math.round(pts.length * f) % pts.length) + pts.length) % pts.length, p = pts[i];
  car.x = p.x; car.y = p.y; car.a = Math.atan2(p.uy, p.ux); car.vx = car.vy = car.av = 0; car.nearIdx = i;
}
/** carry a car along the centreline from one lap fraction to another (may exceed 1, may go backwards), one frame per centreline point */
export function carry(game, car, from, to, dt = .016) {
  const n = Math.max(1, Math.ceil(Math.abs(to - from) * game.track.pts.length));
  for (let k = 0; k <= n; k++) { place(game, car, from + (to - from) * k / n); game.frame(dt); }
}
/** let the AI drive the player's car until `done()` */
export function autopilot(game, done, limit = 900) {
  for (let t = 0; !done(); t += .016) {
    if (t > limit) throw new Error('not finished after ' + limit + ' s');
    if (game.state.live) Object.assign(game.input, aiDriver(game.car, game.track));
    game.frame(.016);
  }
}
