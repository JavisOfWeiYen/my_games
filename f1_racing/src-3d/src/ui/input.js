// Keyboard and on-screen buttons. Both call the same game methods, and those decide what is allowed in the current state.
import { game } from '../app.js';
import { graphics } from '../rendering/renderer.js';
import { startGame } from './menu.js';
import { initAudio } from './audio.js';
import { $ } from './dom.js';

const DRIVE = { arrowup: 'gas', w: 'gas', arrowdown: 'brake', s: 'brake', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', ' ': 'hand', shift: 'boost', f: 'drs' };
const COMMANDS = {
  p: () => game.togglePause(),
  r: () => game.restart(),
  t: () => game.cycleTyre(),
  g: exportTelemetry,
  v: () => graphics.three?.toggleView(),
};
function advance() { initAudio(); game.advance(); }

function exportTelemetry() {
  const { name, data } = game.exportTelemetry(), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

function keydown(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;                                 // browser shortcuts
  const key = e.key.toLowerCase();
  if (COMMANDS[key]) { e.preventDefault(); if (!e.repeat) COMMANDS[key](); return; }   // holding a key acts once
  if (key === 'enter') return enter(e);
  const k = DRIVE[key]; if (!k || game.state.menuVisible) return;
  game.input[k] = 1; e.preventDefault();
}
function enter(e) {
  if (e.repeat) return e.preventDefault();
  // links and fold-outs keep their own Enter, and so do the pause screen's buttons; in the menu Enter always starts (Space presses a button)
  if (e.target.closest?.(game.state.paused ? 'a, summary, button' : 'a, summary')) return;
  e.preventDefault();
  if (game.state.inMenu) startGame();
  else if (game.state.qualifying) game.endQualifying();
  else if (game.qualiClass || (game.state.finished && game.champMode)) advance(); // after a single race only R (or the button) runs it again
}
function hold(sel, key) {
  const el = $(sel), off = e => { e.preventDefault(); game.input[key] = 0; };
  el.addEventListener('pointerdown', e => { e.preventDefault(); game.input[key] = 1; try { el.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } });
  el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off);
}
export function initInput() {
  addEventListener('keydown', keydown);
  addEventListener('keyup', e => { const k = DRIVE[e.key.toLowerCase()]; if (k) { game.input[k] = 0; if (!game.state.menuVisible) e.preventDefault(); } });
  // losing focus swallows the keyup of a held key
  const release = () => game.releaseControls();
  addEventListener('blur', release); document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
  hold('#bGas', 'gas'); hold('#bBrake', 'brake'); hold('#bLeft', 'left'); hold('#bRight', 'right'); hold('#bHand', 'hand'); hold('#bErs', 'boost'); hold('#bDrs', 'drs');
  const click = (sel, fn) => $(sel).addEventListener('click', e => { e.currentTarget.blur(); fn(); });   // don't keep the focus: Enter would press it again
  click('#bReset', COMMANDS.r); click('#bPause', COMMANDS.p); click('#bView', COMMANDS.v); click('#bTelem', exportTelemetry); click('#bTyre', COMMANDS.t); click('#bNext', advance);
}
