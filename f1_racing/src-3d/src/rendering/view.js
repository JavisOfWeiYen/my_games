// The screen: the canvas on top (2D view and HUD), its size, and the time of the current frame.
// `now` is browser time and only drives animation; race times come from game.clock.
import { $ } from '../ui/dom.js';
const canvas = $('#view');
export const ctx = canvas.getContext('2d');
export const view = { canvas, W: 0, H: 0, dpr: 1, now: 0, camYaw: 0, touch: false };   // camYaw: smoothed heading; touch: on-screen driving buttons are shown
export function resizeView() {
  const dpr = view.dpr = Math.min(window.devicePixelRatio || 1, 1.25), W = view.W = window.innerWidth, H = view.H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
}
