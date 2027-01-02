// Puts the page together and keeps it moving.
import { game } from './app.js';
import { view, resizeView } from './rendering/view.js';
import { graphics } from './rendering/renderer.js';
import { turnCamera } from './rendering/canvas2d/camera.js';
import { measureDashZone } from './rendering/hud.js';
import { initLang } from './ui/i18n.js';
import { initMenu } from './ui/menu.js';
import { initInput } from './ui/input.js';
import { updateAudio } from './ui/audio.js';
import { $ } from './ui/dom.js';

const page = $('#game');
function resize() { resizeView(); measureDashZone(); }
function changed() {
  if (game.countdown > 0 || game.state.inMenu) view.camYaw = game.car.a;
  const results = !!(game.state.finished || game.qualiClass);                      // result tables need the room of the driving buttons
  if (results !== page.classList.contains('results')) { page.classList.toggle('results', results); if (view.touch) game.releaseControls(); }   // a hidden button never reports its release
}
let last = null;
function loop(t) {
  requestAnimationFrame(loop);
  const dt = last === null ? 0 : (t - last) / 1000; last = view.now = t;
  game.frame(dt);
  turnCamera(0.016);
  graphics.render();
  updateAudio();
}

initLang(); initMenu(); initInput();
game.onChange(changed); changed();
addEventListener('resize', resize); resize();
graphics.init();
window.apexGP = { game, graphics };                       // for the browser console and tests/browser.mjs; the game itself never reads it
requestAnimationFrame(loop);
