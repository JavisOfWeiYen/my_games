// The 2D view, used where WebGL is not available or has failed.
import { drawChampResults, drawChampScreen, drawGo, drawQualiResults, drawResults, drawStartLights } from '../panels.js';
import { game } from '../../app.js';
import { drawHud } from '../hud.js';
import { drawCars, drawFrontTyres, drawSpeedLines, drawWheel, vignette } from './cars.js';
import { drawClouds, drawHaze, drawHills, drawMarksP, drawPitLane, drawRoad, drawScenery, drawSmokeP, drawSun } from './world.js';
import { HORIZON, setupProjection } from './camera.js';
import { ctx, view } from '../view.js';

export function render() {
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  const hz = view.H * HORIZON;
  // golden-hour sky: deep dusk blue overhead melting into a warm glow at the horizon.
  // Every other outdoor colour (fog, hills, haze band) keys off this palette so the
  // whole scene reads as ONE time of day instead of mismatched layers.
  let sky = ctx.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, '#141e3c'); sky.addColorStop(0.55, '#3b4f76'); sky.addColorStop(0.85, '#8a6a72'); sky.addColorStop(1, '#d99a63');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, view.W, hz + 1);
  drawSun(hz);
  drawClouds(hz);
  drawHills(hz);
  let gr = ctx.createLinearGradient(0, hz, 0, view.H);
  gr.addColorStop(0, '#4d5a43'); gr.addColorStop(0.12, '#2f4c29'); gr.addColorStop(1, '#20361b');
  ctx.fillStyle = gr; ctx.fillRect(0, hz, view.W, view.H - hz);
  setupProjection();
  drawRoad();
  drawPitLane();
  drawHaze(hz);
  drawScenery();
  drawMarksP();
  drawCars();
  drawSmokeP();
  drawSpeedLines();
  drawFrontTyres();
  vignette();
  drawWheel();
  drawHud();
  if (game.countdown > 0) drawStartLights();
  else if (game.goFlash > 0) drawGo();
  if (game.state.finished) { if (game.state.champion) drawChampScreen(); else if (game.champMode) drawChampResults(); else drawResults(); }
  if (game.qualiClass) drawQualiResults();
}
