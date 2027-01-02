import { makeCar } from '../physics/Vehicle.js';
// Pool of up to 7 rivals styled after real 2026 F1 teams (liveries from their actual cars; see research
// spec). Ordered fastest-first so a small grid is the front-runners. The player picks how many race.
export const makeRivals = () => [
  makeCar({ ai: true, name: 'McLaren', col: '#ff7a00',                  // papaya orange + anthracite, teal hint
    livery: { base: '#ff7a00', accent: '#16181d', wing: '#ff7a00', hint: '#13b6a6' },
    skill: { gCorner: 4.15, brakeDiv: 24, look: 0.42, commit: 1.08 } }),
  makeCar({ ai: true, name: 'Red Bull', col: '#1f4fd6',                 // electric blue, yellow nose, red hint
    livery: { base: '#0b1f5e', accent: '#ffd400', wing: '#0b1f5e', hint: '#e2362c' },
    skill: { gCorner: 4.05, brakeDiv: 23, look: 0.43, commit: 1.06 } }),
  makeCar({ ai: true, name: 'Ferrari', col: '#d40000',                  // rosso corsa red + white (312T tribute)
    livery: { base: '#d40000', accent: '#f2f2f2', wing: '#d40000', hint: '#f2f2f2' },
    skill: { gCorner: 4.00, brakeDiv: 22, look: 0.44, commit: 1.04 } }),
  makeCar({ ai: true, name: 'Mercedes', col: '#cfd6df',                 // silver with black rear, teal hint
    livery: { base: '#cfd6df', accent: '#15171c', wing: '#15171c', hint: '#00d2be' },
    skill: { gCorner: 3.82, brakeDiv: 21, look: 0.45, commit: 1.02 } }),
  makeCar({ ai: true, name: 'Aston Martin', col: '#00a37a',            // British racing green + lime
    livery: { base: '#00594f', accent: '#c8e000', wing: '#00594f', hint: '#c8e000' },
    skill: { gCorner: 3.65, brakeDiv: 20, look: 0.46, commit: 1.00 } }),
  makeCar({ ai: true, name: 'Alpine', col: '#ff4fa3',                   // blue + BWT pink
    livery: { base: '#1f6fd6', accent: '#ff4fa3', wing: '#1f6fd6', hint: '#ff4fa3' },
    skill: { gCorner: 3.50, brakeDiv: 18, look: 0.48, commit: 0.97 } }),
  makeCar({ ai: true, name: 'Audi', col: '#e8112d',                     // carbon black + Audi red + titanium
    livery: { base: '#1b1d22', accent: '#e8112d', wing: '#1b1d22', hint: '#c8ccd2' },
    skill: { gCorner: 3.35, brakeDiv: 17, look: 0.50, commit: 0.95 } }),
];
// Hard = aggressive: brakes much later and runs nearer (sometimes past) the grip limit. Not guaranteed to stay on track.
export function applyDifficulty(rivals, difficulty) {
  for (const c of rivals) {
    const b = c.baseSkill;
    c.skill = difficulty === 'hard'
      ? { gCorner: b.gCorner + 0.45, brakeDiv: b.brakeDiv + 5, look: b.look, commit: b.commit + 0.08 }
      : { ...b };
  }
}
