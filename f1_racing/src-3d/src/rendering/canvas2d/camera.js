// The 2D view: first-person camera at the driver, and ground projection.
import { game } from '../../app.js';
import { ctx, view } from '../view.js';

export const BACK = 1.3, CAMH = 2.7, HORIZON = 0.44, FOCAL_BASE = 330, NEAR = 0.6;
export let _camx = 0, _camy = 0, _focal = FOCAL_BASE, _horizonY = 0, _cyaw = 0, _cc = 1, _ss = 0, _shx = 0, _shy = 0;
/** once per frame, in either renderer: the engine sounds are panned by this heading too */
export function turnCamera(dt) {
  let dA = game.car.a - view.camYaw; while (dA > Math.PI) dA -= 2*Math.PI; while (dA < -Math.PI) dA += 2*Math.PI;
  view.camYaw += dA * Math.min(1, dt * 5);     // smooth yaw so spins don't whip the view
}
export function setupProjection() {
  _cyaw = view.camYaw;
  _cc = Math.cos(view.camYaw); _ss = Math.sin(view.camYaw);
  _camx = game.car.x - _cc * BACK;
  _camy = game.car.y - _ss * BACK;
  _horizonY = view.H * HORIZON;
  _focal = FOCAL_BASE * (view.H / 600);
  // screen-shake: jitter the whole projected world (road/scenery/cars/marks) a few px each frame,
  // scaled by `shake` (set by rumble/impacts). The wheel + HUD draw in absolute coords so they stay
  // rock-steady, which reads as the cockpit vibrating around you.
  const sh = Math.min(game.effects.shake, 7) * (view.H / 600);
  _shx = sh ? (Math.random() * 2 - 1) * sh : 0;
  _shy = sh ? (Math.random() * 2 - 1) * sh : 0;
}
// project a ground point (world, z=0) to screen via the chase camera
export function project(wx, wy) {
  const dx = wx - _camx, dy = wy - _camy;
  const fwd = dx * _cc + dy * _ss;
  if (fwd < NEAR) return null;            // behind the camera
  const right = -dx * _ss + dy * _cc;
  const sc = _focal / fwd;
  return { x: view.W / 2 + right * sc + _shx, y: _horizonY + CAMH * sc + _shy, sc, fwd };
}
// fill a convex world-space polygon (points in {x,y}), Sutherland–Hodgman-clipped to the camera
// near plane so quads that straddle the camera get TRIMMED, not dropped whole. Dropping them was
// punching holes in the foreground road that flashed the green ground through mid-corner.
export function fillPolyW(P, fill) {
  const n = P.length, clip = [];
  let prev = P[n - 1], fprev = (prev.x - _camx) * _cc + (prev.y - _camy) * _ss;
  for (let i = 0; i < n; i++) {
    const cur = P[i], fcur = (cur.x - _camx) * _cc + (cur.y - _camy) * _ss;
    const inPrev = fprev >= NEAR, inCur = fcur >= NEAR;
    if (inCur !== inPrev) {                                   // crosses the near plane -> add the crossing
      const t = (NEAR - fprev) / (fcur - fprev);
      clip.push({ x: prev.x + (cur.x - prev.x) * t, y: prev.y + (cur.y - prev.y) * t });
    }
    if (inCur) clip.push(cur);
    prev = cur; fprev = fcur;
  }
  if (clip.length < 3) return;
  ctx.fillStyle = fill; ctx.beginPath();
  for (let i = 0; i < clip.length; i++) {
    const q = clip[i], fwd = (q.x - _camx) * _cc + (q.y - _camy) * _ss, sc = _focal / fwd;
    const sx = view.W / 2 + (-(q.x - _camx) * _ss + (q.y - _camy) * _cc) * sc + _shx, sy = _horizonY + CAMH * sc + _shy;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.closePath(); ctx.fill();
}
