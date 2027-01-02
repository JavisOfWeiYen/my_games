// The calendar. The order is part of the save format (a season stores the round number, the menu the circuit's index).
// Tracks are pure data: `control` is a list of [x, y] points (metres) a centreline is splined through, `line` a measured
// centreline point by point (flat x, y list), `h` its heights. Shown names and countries are in ui/i18n.js.
import REAL from '../../base/circuits.json' with { type: 'json' };
const real = name => ({ name, laps: 2, h: REAL[name].h, line: REAL[name].line });
export const TRACKS = [
  { name: 'Apex GP', laps: 3, control: [
    [220,820],[900,820],[1180,720],[1330,560],[1240,415],[1370,300],[1180,200],
    [935,250],[820,420],[660,440],[560,355],[420,445],[280,360],[168,490],[180,690],
  ] },
  ...['Spa', 'Sepang', 'Monza', 'Silverstone', 'Monaco'].map(real),
];
