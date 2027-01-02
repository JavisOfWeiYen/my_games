// The 2D view: the other cars, and the player's own cockpit.
import { ctx, view } from '../view.js';
import { SUN_AZ, groundShadow, tint } from './world.js';
import { _horizonY, project } from './camera.js';
import { game } from '../../app.js';
import { rrectP } from '../hud.js';
import { COMPOUNDS } from '../../core/config.js';
import { clamp } from '../../core/math.js';

// rival cars as ground-anchored billboards: project each to its tyre-contact point and scale by
// distance (project's `sc` = pixels-per-metre there). Drawn far -> near so nearer cars overlap.
export function drawCars() {
  const list = [];
  for (const c of game.aiCars) { const p = project(c.x, c.y); if (p && p.fwd < 280) list.push({ c, p }); }
  list.sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { c, p } of list) {
    ctx.globalAlpha = Math.max(0, Math.min(1, (280 - p.fwd) / 70));   // emerge from the haze, no pop-in
    groundShadow(c.x, c.y, 1.1, 4.5, 0.18);                           // long evening shadow
    drawCarSprite(c, p);
  }
  ctx.globalAlpha = 1;
}
// rear-3/4 view of an open-wheeler: front tyres peeking past the sidepods, a proper waisted
// body, helmet under the halo, and a two-tier rear wing whose flap visibly opens with DRS —
// painted in the car's livery so each rival reads as its real-life team.
function drawCarSprite(c, p) {
  const sc = p.sc, w = 2.05 * sc, h = 1.32 * sc, cx = p.x;
  if (cx < -w || cx > view.W + w || w < 1.4) return;                          // off-screen / too tiny to detail
  const L = c.livery, half = w * 0.5;
  // yaw shear: when the rival is angled relative to our view (turning in, sliding), its
  // upper bodywork slides sideways while the tyres stay planted — a cheap 3/4 view
  let relA = c.a - view.camYaw; while (relA > Math.PI) relA -= 2 * Math.PI; while (relA < -Math.PI) relA += 2 * Math.PI;
  const shear = Math.max(-1, Math.min(1, Math.sin(relA) * 1.5)) * w * 0.16;
  // a light high-frequency shimmy at speed so the car reads as alive, not a sticker
  const spd = Math.hypot(c.vx, c.vy);
  const bob = Math.min(1, spd / 30) * Math.sin(view.now * 0.03 + c.name.length * 2.1) * h * 0.015;
  const gy = p.y + bob, topY = gy - h;
  // ground shadow (no bob — it stays on the road)
  ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(cx, p.y, w * 0.58, h * 0.15, 0, 0, 7); ctx.fill();
  // front tyres peeking above/beside the rears — smaller with distance, and swinging
  // wider than the body when the car is angled (the strongest turning cue)
  const tyW = w * 0.27, tyH = h * 0.46, fw = tyW * 0.60, fh = tyH * 0.62, fShear = shear * 1.6;
  ctx.fillStyle = '#07080b';
  rrectP(cx + fShear - half + tyW * 0.08, gy - tyH * 0.62 - fh, fw, fh, fw * 0.3); ctx.fill();
  rrectP(cx + fShear + half - tyW * 0.08 - fw, gy - tyH * 0.62 - fh, fw, fh, fw * 0.3); ctx.fill();
  // rear tyres
  ctx.fillStyle = '#0e1014';
  rrectP(cx - half, gy - tyH, tyW, tyH, Math.min(4, tyW * 0.4)); ctx.fill();
  rrectP(cx + half - tyW, gy - tyH, tyW, tyH, Math.min(4, tyW * 0.4)); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.07)';                               // top sheen on the rubber
  ctx.fillRect(cx - half + tyW * 0.15, gy - tyH * 0.92, tyW * 0.7, Math.max(1, h * 0.03));
  ctx.fillRect(cx + half - tyW * 0.85, gy - tyH * 0.92, tyW * 0.7, Math.max(1, h * 0.03));
  // floor / diffuser spanning the tyres
  ctx.fillStyle = '#111318'; rrectP(cx - w * 0.34, gy - h * 0.15, w * 0.68, h * 0.15, 2); ctx.fill();
  // bodywork: sidepods swelling out at the floor, waisting in at the cockpit, tapering
  // into the engine cover — the top shears with yaw
  ctx.fillStyle = L.base;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.31, gy - h * 0.11);
  ctx.lineTo(cx - w * 0.27, gy - h * 0.36);
  ctx.lineTo(cx + shear * 0.6 - w * 0.13, gy - h * 0.52);
  ctx.lineTo(cx + shear - w * 0.075, topY + h * 0.22);
  ctx.lineTo(cx + shear + w * 0.075, topY + h * 0.22);
  ctx.lineTo(cx + shear * 0.6 + w * 0.13, gy - h * 0.52);
  ctx.lineTo(cx + w * 0.27, gy - h * 0.36);
  ctx.lineTo(cx + w * 0.31, gy - h * 0.11);
  ctx.closePath(); ctx.fill();
  // low-sun modelling: shade near the floor, a warm rim light down the sun-side flank
  ctx.fillStyle = 'rgba(0,0,0,.20)'; ctx.fillRect(cx - w * 0.31, gy - h * 0.17, w * 0.62, h * 0.06);
  let sdA = SUN_AZ - view.camYaw; while (sdA > Math.PI) sdA -= 2 * Math.PI; while (sdA < -Math.PI) sdA += 2 * Math.PI;
  const ss = sdA >= 0 ? 1 : -1;
  ctx.fillStyle = 'rgba(255,214,150,.22)';
  ctx.beginPath();
  ctx.moveTo(cx + ss * w * 0.31, gy - h * 0.11);
  ctx.lineTo(cx + ss * w * 0.27, gy - h * 0.36);
  ctx.lineTo(cx + shear * 0.6 + ss * w * 0.13, gy - h * 0.52);
  ctx.lineTo(cx + shear * 0.6 + ss * w * 0.095, gy - h * 0.52);
  ctx.lineTo(cx + ss * w * 0.225, gy - h * 0.36);
  ctx.lineTo(cx + ss * w * 0.26, gy - h * 0.11);
  ctx.closePath(); ctx.fill();
  // cockpit: helmet with a visor band, framed by the halo hoop
  const hx = cx + shear * 0.8, hy = gy - h * 0.55, hr = Math.max(1.2, w * 0.055);
  ctx.fillStyle = L.hint || '#e8e4da';
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(10,12,16,.7)'; ctx.fillRect(hx - hr, hy - hr * 0.3, hr * 2, hr * 0.55);
  ctx.strokeStyle = '#0c0e12'; ctx.lineWidth = Math.max(1, w * 0.02);
  ctx.beginPath(); ctx.arc(hx, hy + hr * 0.2, hr * 1.8, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  // airbox intake + spine stripe down the engine cover
  ctx.fillStyle = tint(L.base, 0.75); rrectP(cx + shear - w * 0.05, topY + h * 0.24, w * 0.10, h * 0.13, 1); ctx.fill();
  ctx.fillStyle = L.accent; rrectP(cx + shear * 0.85 - w * 0.03, topY + h * 0.38, w * 0.06, h * 0.30, 1); ctx.fill();
  // wing pylon + two-tier rear wing: the upper flap sits closed, and visibly LIES FLAT
  // (thin, raised, brighter) when the DRS is open on the straights
  const wx = cx + shear;
  ctx.fillStyle = '#15181e'; ctx.fillRect(wx - Math.max(1, w * 0.016), topY + h * 0.09, Math.max(2, w * 0.032), h * 0.16);
  const wingY = topY + h * 0.115, wingH = h * 0.085;
  ctx.fillStyle = L.wing; rrectP(wx - half, wingY, w, wingH, 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(wx - half, wingY + wingH, w, Math.max(1, h * 0.035));
  if (c.drs) { ctx.fillStyle = tint(L.wing, 1.35); rrectP(wx - half + w * 0.06, topY + h * 0.005, w * 0.88, Math.max(1, h * 0.025), 1); ctx.fill(); }
  else { ctx.fillStyle = tint(L.wing, 0.8); rrectP(wx - half + w * 0.06, topY + h * 0.045, w * 0.88, h * 0.055, 1); ctx.fill(); }
  // endplates
  ctx.fillStyle = L.accent;
  rrectP(wx - half, topY + h * 0.005, w * 0.055, h * 0.23, 1); ctx.fill();
  rrectP(wx + half - w * 0.055, topY + h * 0.005, w * 0.055, h * 0.23, 1); ctx.fill();
  // rain light: dim by default, blazing with a glow while the rival is on the brakes
  const braking = c.brake > 0.25, lr = Math.max(1, w * 0.035);
  ctx.fillStyle = braking ? '#ff2d23' : 'rgba(255,59,48,.35)';
  ctx.beginPath(); ctx.arc(cx, gy - h * 0.2, lr, 0, 7); ctx.fill();
  if (braking) {
    const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.4;
    ctx.beginPath(); ctx.arc(cx, gy - h * 0.2, lr * 2.4, 0, 7); ctx.fill();
    ctx.globalAlpha = ga;
  }
}
// the player's own front wheels poking into the bottom corners of the view, steering with
// the driver's input — the strongest "you are IN a car" cue the cockpit can give
export function drawFrontTyres() {
  const s = view.H / 600, tw = 86 * s, th = 150 * s, ty = view.H - th * 0.42;
  const ang = clamp(game.car.steer * 1.15, -0.6, 0.6);
  for (const side of [-1, 1]) {
    const txc = view.W / 2 + side * view.W * 0.335;
    ctx.save(); ctx.translate(txc, ty); ctx.rotate(ang);
    // suspension arms reaching in toward the chassis
    ctx.strokeStyle = '#1a1d24'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-side * tw * 0.45, -th * 0.18); ctx.lineTo(-side * tw * 2.1, th * 0.30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-side * tw * 0.45, th * 0.10); ctx.lineTo(-side * tw * 2.0, th * 0.48); ctx.stroke();
    // tyre: dark slick with a soft top highlight
    ctx.fillStyle = '#0b0d11'; rrectP(-tw / 2, -th / 2, tw, th, tw * 0.30); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.06)'; rrectP(-tw / 2 + 4 * s, -th / 2 + 4 * s, tw - 8 * s, th * 0.16, tw * 0.22); ctx.fill();
    // compound-colour sidewall ring on the inner face, like the real allocation stripes
    ctx.strokeStyle = COMPOUNDS[game.car.tyre.compound].col; ctx.lineWidth = 3.5 * s; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.ellipse(-side * (tw / 2 - 4 * s), 0, 4.5 * s, th * 0.30, 0, 0, 7); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}
export function drawWheel() {
  // first-person: an F1-style wheel anchored to the bottom of the screen, rotating
  // with the actual front-wheel angle. Its pivot is below the frame so only the
  // top half shows (as if seen from the driver's seat).
  const R = view.H * 0.40, cx = view.W / 2, cy = view.H + R * 0.42;
  const ang = clamp(game.car.steer * 3.2, -2.0, 2.0);        // amplify the modest road-wheel angle
  // dark cockpit base under the wheel
  ctx.fillStyle = 'rgba(8,10,15,.92)'; ctx.fillRect(0, view.H - R * 0.36, view.W, R * 0.5);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  // rim
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0d0f14'; ctx.lineWidth = R * 0.14;
  ctx.beginPath(); ctx.arc(0, 0, R, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();   // open at the bottom
  ctx.strokeStyle = 'rgba(120,130,150,.18)'; ctx.lineWidth = R * 0.03;               // rim highlight
  ctx.beginPath(); ctx.arc(0, 0, R * 1.05, Math.PI * 1.10, Math.PI * 1.90); ctx.stroke();
  // side grips
  ctx.fillStyle = '#1b1f27';
  rrectP(-R * 0.66, -R * 0.34, R * 0.26, R * 0.62, R * 0.10); ctx.fill();
  rrectP( R * 0.40, -R * 0.34, R * 0.26, R * 0.62, R * 0.10); ctx.fill();
  // spokes + central hub
  ctx.fillStyle = '#15191f';
  rrectP(-R * 0.42, -R * 0.10, R * 0.84, R * 0.20, R * 0.06); ctx.fill();            // horizontal spoke
  rrectP(-R * 0.30, -R * 0.40, R * 0.60, R * 0.62, R * 0.10); ctx.fill();            // hub plate
  // top-centre marker drawn ON the rim (12 o'clock band, like a real F1 wheel) so the steering angle reads clearly
  ctx.strokeStyle = '#46e0a0'; ctx.lineWidth = R * 0.145; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, R, Math.PI * 1.46, Math.PI * 1.54); ctx.stroke();
  ctx.restore();
}
export function vignette() {
  const g = ctx.createRadialGradient(view.W/2, view.H/2, Math.min(view.W,view.H)*0.35, view.W/2, view.H/2, Math.max(view.W,view.H)*0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.W, view.H);
}
// faint white streaks radiating out of the vanishing point at high speed — a sense of velocity.
// Fades in from ~170 km/h; per-frame jitter makes them flicker/stream past.
export function drawSpeedLines() {
  const spd = Math.hypot(game.car.vx, game.car.vy);            // m/s
  const t = (spd - 47) / 26;                         // 0 at ~170 km/h, 1 by ~265 km/h
  if (t <= 0) return;
  const k = Math.min(1, t), cx = view.W / 2, cy = _horizonY, n = 16, base = Math.max(1, view.H / 480);
  ctx.lineCap = 'round'; ctx.strokeStyle = '#eef4ff';
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * 6.2832 + (i % 3) * 0.7, dx = Math.cos(ang), dy = Math.sin(ang);
    const r0 = view.H * (0.42 + 0.30 * Math.random()), len = view.H * (0.06 + 0.20 * k) * (0.5 + Math.random());
    ctx.lineWidth = base * (0.6 + k);
    ctx.globalAlpha = 0.20 * k * (0.4 + 0.6 * Math.random());
    ctx.beginPath(); ctx.moveTo(cx + dx * r0, cy + dy * r0); ctx.lineTo(cx + dx * (r0 + len), cy + dy * (r0 + len)); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
