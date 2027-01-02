import { MAX_GRIP, SLOW_GRIP, DOWNFORCE, DRAG, DRS_DRAG } from '../core/config.js';
/** Grip budget before surface and tyres: the base plus downforce. `slow` (0..1) is the low-speed help on real circuits. */
export const gripBudget = (speed, slow) => MAX_GRIP * (1 + SLOW_GRIP * slow) + speed * speed * DOWNFORCE;
/** DRS only opens off the brakes, near straight ahead, above 25 m/s. */
export const drsOpens = (asked, car, speed) => !!asked && car.brake === 0 && Math.abs(car.steer) < 0.08 && speed > 25;
export const dragFactor = drsOpen => DRAG * (drsOpen ? DRS_DRAG : 1);
