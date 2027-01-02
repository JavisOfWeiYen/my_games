// The overlay: main menu, and the pause screen (the same panel with the race's settings locked).
import { game } from '../app.js';
import { TRACKS } from '../tracks/circuits.js';
import { graphics } from '../rendering/renderer.js';
import { view } from '../rendering/view.js';
import { tr, titleOf, blurbOf } from './i18n.js';
import { initAudio } from './audio.js';
import { $ } from './dom.js';

const overlay = $('#overlay'), fade = $('#fade'), heading = $('#overlay h1'), GAME_TITLE = heading.textContent;
const picks = { mode: $('#modePick'), track: $('#trackPick'), champ: $('#champBar'), opp: $('#oppPick'), diff: $('#diffPick'), quali: $('#qualiPick') };

// ----- preview of another circuit -----
// Building one takes a moment, so the choice shows at once: the button lights up with a spinner and the old view fades out,
// then the circuit is built, and the new view fades in once it has been drawn.
let next = null, previewId = 0;
const fading = () => fade.classList.contains('on');
function preview(i) {
  if (next === null && i === game.trackIndex) return;
  const id = ++previewId; next = i;
  fade.classList.add('on'); renderTracks();
  setTimeout(() => { if (id === previewId) { commit(); requestAnimationFrame(shown); } }, 170);
  function shown() {
    if (id !== previewId) return;
    if (graphics.pending) return requestAnimationFrame(shown);
    requestAnimationFrame(() => requestAnimationFrame(() => { if (id === previewId) endPreview(); }));
  }
}
function commit() { if (next === null) return; const i = next; next = null; game.loadTrack(i); view.camYaw = game.car.a; }
function endPreview() { previewId++; fade.classList.remove('on'); renderTracks(); }

// ----- drawing -----
const label = key => `<span class="picklabel">${tr(key)}</span>`;
const chip = (on, attr, html, cls = 'tchip') => `<button class="${cls}${on ? ' on' : ''}" ${attr}${game.state.canEditSetup ? '' : ' disabled'}>${html}</button>`;
function renderTracks() {
  const cur = next ?? game.trackIndex;
  picks.track.style.display = game.champMode ? 'none' : '';                       // in a championship the round decides
  picks.track.innerHTML = TRACKS.map((t, i) => chip(i === cur, `data-i="${i}"`, `${titleOf(t)}<small>${blurbOf(t)}</small>`, i === cur && fading() ? 'tchip busy' : 'tchip')).join('');
}
function renderSeason() {
  if (!game.champMode) { picks.champ.innerHTML = ''; return; }
  const r = game.nextRound;
  picks.champ.innerHTML = `<span class="picklabel">🏆 ${tr('round', (r + 1) + '/' + TRACKS.length)} · ${titleOf(TRACKS[r])}</span>`
    + (game.champ?.underway ? chip(false, 'id="champNew"', tr('newSeason')) : '');
}
export function renderMenu() {
  const { paused } = game.state;
  overlay.classList.toggle('hidden', !game.state.menuVisible);
  if (!game.state.menuVisible) return;
  heading.textContent = paused ? tr('paused') : GAME_TITLE;
  $('#ovText').textContent = tr(paused ? 'breather' : 'tagline');
  picks.mode.innerHTML = label('mode') + chip(!game.champMode, 'data-m="0"', tr('single')) + chip(game.champMode, 'data-m="1"', tr('champ'));
  picks.opp.innerHTML = label('rivals') + Array.from({ length: game.rivals.length + 1 }, (_, n) => chip(n === game.numRivals, `data-n="${n}"`, n, 'nchip')).join('');
  picks.diff.innerHTML = label('level') + ['easy', 'hard'].map(d => chip(d === game.difficulty, `data-d="${d}"`, tr(d))).join('');
  picks.quali.innerHTML = label('quali') + [1, 0].map(v => chip(!!v === game.qualiOn, `data-q="${v}"`, tr(v ? 'on' : 'off'))).join('');
  renderTracks(); renderSeason();
  $('#ovBtn').textContent = paused ? tr('resume')
    : !game.champMode ? tr(game.qualiOn ? 'goQuali' : 'goRace')
    : game.champ?.underway ? tr('goOn', (game.nextRound + 1) + '/' + TRACKS.length) : tr('goChamp');
  $('#bMenu').style.display = paused ? '' : 'none'; $('#bMenu').textContent = tr('toMenu_b');
  $('#gfxRun').disabled = paused;
}

/** the menu's start button (also Enter) */
export function startGame() {
  if (!game.state.inMenu || $('#ovBtn').disabled) return;                         // disabled: a speed test is running
  if (fading()) { commit(); endPreview(); }                                       // don't wait for the preview
  initAudio(); game.start();
}
export function initMenu() {
  const on = (el, sel, fn) => el.addEventListener('click', e => { const b = e.target.closest(sel); if (b) fn(b.dataset); });
  on(picks.track, '.tchip', d => { if (game.pickTrack(+d.i)) preview(+d.i); });
  on(picks.opp, '.nchip', d => game.setRivals(+d.n));
  on(picks.diff, '.tchip', d => game.setDifficulty(d.d));
  on(picks.quali, '.tchip', d => game.setQuali(d.q === '1'));
  on(picks.mode, '.tchip', d => { if (game.setMode(d.m === '1')) preview(game.menuTrack); });
  on(picks.champ, '#champNew', () => { if (game.newSeason()) preview(game.menuTrack); });
  $('#ovBtn').addEventListener('click', () => { if (game.state.paused) game.togglePause(); else startGame(); });
  $('#bMenu').addEventListener('click', e => { e.currentTarget.blur(); game.toMenu(); });   // it hides itself: a quick Enter must start the race
  overlay.addEventListener('click', e => { if (e.detail) e.target.closest('button, summary')?.blur(); });   // after a mouse click or tap, Enter must still start the race
  game.onChange(renderMenu); addEventListener('langchange', renderMenu);
  renderMenu();
}
