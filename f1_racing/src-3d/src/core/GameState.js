// Where the player is in the flow of the game. Everything that depends on it (which keys work, whether the menu shows,
// what may be changed) asks this object, so the keyboard, the buttons and the picture can never disagree.
export const PHASE = Object.freeze({
  MENU: 'menu', QUALI: 'quali', QUALI_RESULT: 'quali-result', RACE: 'race', RESULT: 'result', CHAMPION: 'champion',
});
const { MENU, QUALI, QUALI_RESULT, RACE, RESULT, CHAMPION } = PHASE;
const NEXT = {
  [MENU]: [QUALI, RACE],
  [QUALI]: [QUALI_RESULT, RACE, MENU],
  [QUALI_RESULT]: [RACE, MENU],
  [RACE]: [RACE, RESULT, MENU],
  [RESULT]: [RACE, QUALI, CHAMPION, MENU],
  [CHAMPION]: [MENU],
};
export class GameState {
  phase = MENU;
  paused = false;
  /** Change phase. Leaving a phase always ends a pause. */
  to(phase) {
    if (!NEXT[this.phase].includes(phase)) throw new Error(`illegal transition ${this.phase} -> ${phase}`);
    this.phase = phase; this.paused = false;
  }
  get inMenu() { return this.phase === MENU; }
  get qualifying() { return this.phase === QUALI; }
  get finished() { return this.phase === RESULT || this.phase === CHAMPION; }
  get champion() { return this.phase === CHAMPION; }
  /** cars are on track and time is running */
  get live() { return (this.phase === QUALI || this.phase === RACE) && !this.paused; }
  /** the picture has to keep moving (the 3D view draws the menu, a pause and the qualifying table far less often) */
  get animated() { return !this.paused && this.phase !== MENU && this.phase !== QUALI_RESULT; }
  get menuVisible() { return this.phase === MENU || this.paused; }
  get canPause() { return this.phase !== MENU && this.phase !== QUALI_RESULT; }
  get canRestart() { return this.phase !== MENU && this.phase !== CHAMPION; }
  /** mode, circuit, rivals, difficulty, qualifying and season are fixed from the start until back in the menu */
  get canEditSetup() { return this.phase === MENU; }
  togglePause() { if (!this.canPause) return false; this.paused = !this.paused; return true; }
}
