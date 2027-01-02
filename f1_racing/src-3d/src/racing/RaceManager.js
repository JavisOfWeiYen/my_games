import { resetCar } from '../physics/Vehicle.js';
/** Distance raced, comparable between cars. A car that backed over the line has not gained the lap it seems to be at the end of. */
export const progress = (c, track) => (c.lap - (c.laps.behindLine ? 1 : 0)) * track.total + c.s;
export const raceOrder = (cars, track) => cars.slice().sort((a, b) => progress(b, track) - progress(a, track));
export const racePosition = (player, rivals, track) => { const mine = progress(player, track); return 1 + rivals.filter(a => progress(a, track) > mine).length; };
/** Without qualifying the player starts mid-pack; rivals are listed fastest first. */
export const defaultGrid = (player, rivals) => { const f = rivals.slice(); f.splice(Math.floor(f.length / 2), 0, player); return f; };
/** Two staggered columns behind the line, pole first. Lap 0 until the first line crossing. */
export function gridCars(field, track) {
  const pts = track.pts, N = pts.length, spacing = track.total / N;
  field.forEach((c, g) => {
    resetCar(c, track);
    const back = 6 + Math.floor(g / 2) * 9;                         // metres behind the line
    const idx = ((N - Math.round(back / spacing)) % N + N) % N, p = pts[idx], side = (g % 2 ? 1 : -1) * 3.2;
    c.x = p.x + p.nx * side; c.y = p.y + p.ny * side; c.a = Math.atan2(p.uy, p.ux);
    c.nearIdx = idx; c.lap = 0; c.s = p.s; c.laps.reset(p.s);
  });
}
