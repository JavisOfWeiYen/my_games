// The whole game without a screen: state, rules and time. Browser code feeds it input and frame times, calls the methods under
// "what the player can do", and draws what it finds here. Both renderers read this one object. Nothing in it touches the DOM,
// so tests run it as is (see tests/).
import { COUNTDOWN, MAX_FRAME, SUBSTEP, QUALI_LAPS } from './config.js';
import { GameState, PHASE } from './GameState.js';
import { RaceClock } from './RaceClock.js';
import { Effects } from './Effects.js';
import { Telemetry } from './Telemetry.js';
import { TRACKS } from '../tracks/circuits.js';
import { buildTrack, querySurface } from '../tracks/Track.js';
import { makeCar, step, applyInput } from '../physics/Vehicle.js';
import { collideCars, collideScenery, standPropsUp } from '../physics/Collision.js';
import { makeRivals, applyDifficulty } from '../ai/rivals.js';
import { aiDriver } from '../ai/Driver.js';
import { updateRivalPit } from '../ai/PitStrategy.js';
import { gridCars, defaultGrid, raceOrder, racePosition } from '../racing/RaceManager.js';
import { Sectors } from '../racing/Sectors.js';
import { PlayerPit } from '../racing/PitStop.js';
import { Championship } from '../racing/Championship.js';
import { classify, resetQualifying, qualifyingLine } from '../racing/Qualifying.js';

const clampInt = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.trunc(n) || 0));

export class Game {
  state = new GameState();
  clock = new RaceClock();
  input = { gas: 0, brake: 0, left: 0, right: 0, hand: 0, boost: 0, drs: 0 };
  car = makeCar({ name: 'You', col: '#ffd24a' });     // the player
  rivals = makeRivals();                              // everyone who could race, fastest first
  sectors = new Sectors();
  telemetry = new Telemetry();
  pit = new PlayerPit(this.car);
  countdown = 0; goFlash = 0;                         // start lights, and "GO!" fading out
  lapStart = 0; lapNow = 0; best = 0;                 // ms: lap began at (race clock), lap so far, stored record
  standings = null; qualiClass = null;                // finishing order; qualifying table while it is shown
  #gridOrder = null;                                  // the grid qualifying produced, reused by a restart
  #listeners = [];

  /** `saves`: see Storage.js. `random` only shapes scenery and smoke, never the racing. */
  constructor({ saves, random = Math.random }) {
    this.saves = saves; this.random = random; this.effects = new Effects(random);
    this.trackIndex = this.singlePick = saves.track;
    this.difficulty = saves.difficulty; this.qualiOn = saves.quali;
    const season = saves.season;
    this.champ = season && new Championship(season, TRACKS.length);
    this.champMode = !!this.champ && !this.champ.complete;        // a season under way is what the menu offers first
    if (this.champMode) this.difficulty = this.champ.diff;
    this.#field(this.champMode ? this.champ.rivals : saves.rivals);
    applyDifficulty(this.rivals, this.difficulty);
    this.loadTrack(this.champMode ? this.champ.round : this.trackIndex);
  }
  /** `fn()` runs after every change of phase, pause or setup */
  onChange(fn) { this.#listeners.push(fn); }
  #changed() { for (const f of this.#listeners) f(); return true; }

  // ----- setup: only from the menu -----
  #field(n) { this.numRivals = clampInt(n, 0, this.rivals.length); this.aiCars = this.rivals.slice(0, this.numRivals); this.allCars = [this.car, ...this.aiCars]; }
  setRivals(n) {
    if (!this.state.canEditSetup) return false;
    this.#field(n); this.saves.rivals = this.numRivals; this.grid(); return this.#changed();
  }
  setDifficulty(d) {
    if (!this.state.canEditSetup) return false;
    this.#level(d); return this.#changed();
  }
  #level(d) { this.difficulty = d === 'hard' ? 'hard' : 'easy'; applyDifficulty(this.rivals, this.difficulty); this.saves.difficulty = this.difficulty; }
  setQuali(on) {
    if (!this.state.canEditSetup) return false;
    this.qualiOn = !!on; this.saves.quali = this.qualiOn; return this.#changed();
  }
  setMode(champ) {
    if (!this.state.canEditSetup) return false;
    this.champMode = !!champ; return this.#changed();
  }
  /** remember the circuit for single races (the menu builds it a moment later, see loadTrack) */
  pickTrack(i) {
    if (!this.state.canEditSetup) return false;
    this.singlePick = i; this.saves.track = i; return true;
  }
  newSeason() {
    if (!this.state.canEditSetup) return false;
    this.champ = null; this.saves.season = null; return this.#changed();
  }
  /** the circuit the menu should show: the coming round, or the single-race pick */
  get menuTrack() { return this.champMode ? this.nextRound : this.singlePick; }
  get nextRound() { return this.champ && !this.champ.complete ? this.champ.round : 0; }
  loadTrack(i) {
    if (this.state.live) return false;
    this.trackIndex = i; this.track = buildTrack(TRACKS[i], this.random);
    this.best = this.saves.best(TRACKS[i], this.track.total * 8);     // 8 ms per metre = 450 km/h: nobody has driven faster
    this.grid(); this.lapNow = 0; this.clock.reset();
    return true;
  }
  grid(order) { gridCars(order || defaultGrid(this.car, this.aiCars), this.track); }

  // ----- what the player can do; each returns false when it makes no sense right now -----
  /** the big button of the menu */
  start() {
    if (!this.state.inMenu) return false;
    return this.champMode ? this.#startRound() : this.#startSession(this.singlePick);
  }
  togglePause() { if (!this.state.togglePause()) return false; this.releaseControls(); return this.#changed(); }
  /** same grid again, straight to the race; qualifying is never repeated */
  restart() {
    if (!this.state.canRestart) return false;
    this.#race(this.#gridOrder); return this.#changed();
  }
  /** carry on from a table: qualifying -> race, round -> next round / champion -> menu. A single race is simply run again. */
  advance() {
    const { state } = this;
    if (state.paused) return false;
    if (state.phase === PHASE.QUALI_RESULT) { this.#race(this.#gridOrder); return this.#changed(); }
    if (state.champion) return this.toMenu();
    if (!state.finished) return false;
    if (!this.champMode) return this.restart();
    if (this.champ.complete) { state.to(PHASE.CHAMPION); return this.#changed(); }
    return this.#startRound();
  }
  /** stop qualifying early: cars keep the times they have */
  endQualifying() {
    if (!this.state.qualifying || this.state.paused) return false;
    this.qualiClass = classify(this.allCars, this.car); this.#gridOrder = this.qualiClass.slice();
    this.state.to(PHASE.QUALI_RESULT); return this.#changed();
  }
  toMenu() {
    const { state } = this;
    if (state.inMenu) return false;
    if (state.champion) { this.champ = null; this.saves.season = null; }     // the season is over
    state.to(PHASE.MENU);
    this.countdown = this.goFlash = 0; this.standings = this.qualiClass = this.#gridOrder = null;
    this.releaseControls();
    if (this.trackIndex !== this.menuTrack) this.loadTrack(this.menuTrack); else this.grid();
    this.pit.reset();
    return this.#changed();
  }
  cycleTyre() { this.pit.cycle(); }
  /** let go of every control, so a key or button whose release never arrived can't keep acting */
  releaseControls() { for (const k in this.input) this.input[k] = 0; }

  #startRound() {
    if (!this.champ || this.champ.complete) this.champ = Championship.fresh(this.difficulty, this.numRivals, TRACKS.length);
    this.#level(this.champ.diff); this.#field(this.champ.rivals); this.saves.rivals = this.numRivals;   // the season's own settings
    this.champ.beginRound();
    this.saves.season = this.champ;                                  // from now on it can be resumed
    return this.#startSession(this.champ.round);
  }
  #startSession(trackIndex) {
    if (this.trackIndex !== trackIndex) this.loadTrack(trackIndex);
    this.#gridOrder = null;
    if (this.qualiOn) { resetQualifying(this.allCars); this.state.to(PHASE.QUALI); this.#lineUp(this.allCars); }
    else this.#race(null);
    return this.#changed();
  }
  #race(order) { this.state.to(PHASE.RACE); this.#lineUp(order); }
  // cars on the grid, everything back to zero, start lights on
  #lineUp(order) {
    this.releaseControls(); this.grid(order);
    this.clock.reset(); this.lapStart = this.lapNow = 0; this.countdown = COUNTDOWN; this.goFlash = 0;
    this.standings = this.qualiClass = null;
    this.telemetry.clear(); standPropsUp(this.track); this.sectors.reset(0); this.pit.reset();
  }

  // ----- time -----
  /** One displayed frame, `dt` seconds after the last one. */
  frame(dt) {
    if (this.state.live) {
      dt = Math.min(dt, MAX_FRAME);
      if (this.countdown > 0) {
        this.countdown -= dt;
        if (this.countdown <= 0) { this.countdown = 0; this.goFlash = 0.8; }      // lights out: the race clock starts now
      } else { this.clock.advance(dt); this.#simulate(dt); }
    }
    if (this.goFlash > 0 && !this.state.paused) this.goFlash = Math.max(0, this.goFlash - dt);
    this.effects.age();
  }
  #simulate(dt) {
    const { car, aiCars, allCars, track, input, effects } = this, sub = Math.max(2, Math.ceil(dt / SUBSTEP - 0.05));
    applyInput(car, input, dt);
    for (let i = 0; i < sub; i++) {
      const r = this.#drive(car, input, dt / sub);
      if (r.jolt) effects.jolt(r.jolt);
      if (i < sub - 1) continue;
      if (r.surf === 'grass' && r.speed > 25) effects.jolt(2.6);                  // bouncing over grass
      else if (r.surf === 'kerb' && r.speed > 16) effects.jolt(1.1);              // clattering over a kerb
      if (car.brake > 0.4 && r.slipMag > 0.22 && r.speed > 14) effects.jolt(1.3); // lock-up judder
    }
    for (const a of aiCars) { const o = aiDriver(a, track); applyInput(a, o, dt); for (let i = 0; i < sub; i++) this.#drive(a, o, dt / sub); }
    collideCars(allCars, (a, b, v) => { if (a === car || b === car) effects.jolt(Math.min(4.5, v * 0.4)); });
    for (const c of allCars) { const hit = collideScenery(c, track); if (c === car && hit > 6) effects.jolt(Math.min(4.5, hit * 0.35)); }
    this.lapNow = this.clock.now - this.lapStart;
    this.#progress(car);
    this.pit.update(track, dt);
    for (const a of aiCars) this.#progress(a);
    aiCars.forEach((a, slot) => { if (this.state.qualifying) a._inPit = false; else updateRivalPit(a, track, slot, dt); });
    this.telemetry.record(car, this.lapNow);
  }
  #drive(c, input, dt) {
    const r = step(c, input, dt, this.track);
    if (r.sliding) this.effects.slide(this.car);       // as it has always been: a sliding rival smokes at the player's car
    if (r.lockup) this.effects.lockup(this.car);
    return r;
  }
  #progress(c) {
    c.s = querySurface(this.track, c.x, c.y, c).s;
    c.laps.update(c.s, this.track.total, (event, gate) => {
      if (event === 'gate') { if (c === this.car) this.sectors.gate(gate, this.clock.now); }
      else if (event !== 'invalid') this.#line(c, event === 'lap');      // a lap with gates missing counts for nothing; its clock runs on
    });
  }
  // a car crossed the line: its first lap begins, or a valid lap is complete
  #line(c, complete) {
    const { state, clock, track } = this, now = clock.now;
    c.lap++;                                           // 0 -> 1 is the start; 1 -> 2.. complete laps
    if (state.qualifying) qualifyingLine(c, now, complete);
    if (c === this.car) {
      if (complete) this.sectors.lap(now); else this.sectors.newLap(now);
      // only a real race may set the circuit's record
      if (complete && state.phase === PHASE.RACE && (this.best === 0 || this.lapNow < this.best)) { this.best = this.lapNow; this.saves.setBest(track.def, this.best); }
      this.lapStart = now; this.lapNow = 0;
      standPropsUp(track);
      if (state.qualifying && c.lap > QUALI_LAPS) return void this.endQualifying();
    }
    // the first car home, player or rival, ends the race
    if (state.phase === PHASE.RACE && c.lap > track.laps) this.#finish();
  }
  #finish() {
    this.standings = raceOrder(this.allCars, this.track);
    if (this.champMode && this.champ?.award(this.standings)) this.saves.season = this.champ;
    this.state.to(PHASE.RESULT); this.#changed();
  }

  get position() { return racePosition(this.car, this.aiCars, this.track); }
  get champTable() { return this.champ ? this.champ.table(this.allCars, this.car) : []; }
  exportTelemetry() { return this.telemetry.export(this); }
}
