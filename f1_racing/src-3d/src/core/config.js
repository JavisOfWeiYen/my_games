// Every tuned number of the game. Physics in SI-ish units, track in metres.
export const MASS = 780, INERTIA = 1500;                // higher inertia = steadier, less snap-spin
export const A = 1.25, B = 1.55, WHEELBASE = A + B;     // CG-to-front, CG-to-rear
export const CA_F = -5.0, CA_R = -7.2;                  // much stiffer rear = strong understeer bias (stable)
export const MAX_GRIP = 3.3;                            // base friction (×weight)
export const ENGINE = 11500, BRAKE_F = 9000;            // N — ENGINE is the low-speed traction-limited force cap
export const POWER = 235000;                            // W — above ~20 m/s drive force = POWER/v, so acceleration tapers with speed
export const ROLL = 560, RESIST = 42, DRAG = 0.45;      // rolling drag (longitudinal); lateral scrub; air drag (sets top speed)
export const DOWNFORCE = 0.00018;                       // extra grip per (m/s)²
export const MAX_STEER = 0.52;                          // rad at low speed
export const MAX_SPEED = 100;                           // m/s, hard cap
export const HALF_W = 9.5, KERB_W = 1.4;                // track half-width, kerb width
export const G = 9.8;
export const CAR_R = 1.8;                               // collision disc of a car
export const OUTER_LIMIT = HALF_W + 12;                 // barrier distance where a circuit gives none of its own

// Real circuits only. At speed a key press asks for a little less lock, so holding a line does not turn into a zigzag;
// at low speed the front bites harder and the car is freer to rotate, because real hairpins are tight.
export const FAST_STEER_CUT = .25, SLOW_GRIP = .3, SLOW_FRONT = .4, SLOW_YAW_FREE = 2;

// ----- pit lane: a service road beside the start/finish straight, behind the pit wall -----
export const PIT_SIDE = 1;                              // which side of the centreline the lane lives on
export const PIT_OFF = 14.4;                            // lane centre offset from track centre (m)
export const PIT_ENTRY = -10, PIT_EXIT = 24;            // centreline points (relative to index 0) the lane spans
export const PIT_BOX = 8;                               // point of the stop box
export const PIT_SPEED = 25;                            // limiter, m/s (~90 km/h)
export const PIT_TIME = 2.6;                            // seconds stationary for a tyre change
export const PIT_WEAR = 0.6;                            // AI: a stop needs the set worn past this
export const LONG_RACE = 6;                             // laps from which AI run routine stops (no shipped race is this long)

export const FUEL_MASS = 110;                           // kg of fuel in a full tank
export const COMPOUNDS = {                              // grip vs durability + ideal working temperature
  soft:   { key: 'S', grip: 1.10, wear: 1.9, opt: 98, col: '#ff5a5f' },
  medium: { key: 'M', grip: 1.00, wear: 1.0, opt: 88, col: '#ffd24a' },
  hard:   { key: 'H', grip: 0.92, wear: 0.55, opt: 78, col: '#dfe6f2' },
};
export const COMPOUND_ORDER = ['soft', 'medium', 'hard'];
export const ERS_BOOST = 4600;                          // extra drive force (N) while deploying
export const DRS_DRAG = 0.55;                           // drag multiplier when DRS is open

export const CHAMP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4];   // P1..P8
export const COUNTDOWN = 3.2;                           // seconds of start lights
export const QUALI_LAPS = 2;                            // timed laps after the out-lap
export const MAX_FRAME = 0.12;                          // s — a longer frame (hidden tab, hiccup) is cut to this, never caught up
export const SUBSTEP = 0.0167;                          // s — slow frames take more physics steps instead of slow motion
