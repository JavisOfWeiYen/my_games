// The 2D view: sky, road, pit lane and roadside.
import { ctx, view } from '../view.js';
import { game } from '../../app.js';
import { NEAR, _camx, _camy, _cc, _ss, fillPolyW, project } from './camera.js';
import { HALF_W, KERB_W, PIT_BOX } from '../../core/config.js';
import { rrectP } from '../hud.js';

export function poly4(a, b, c, d, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); }
// interpolated road cross-section ("rib") at parameter t in [0,1] between pts[i] and pts[i+1]
function rib(i, t) {
  const N = game.track.pts.length, a = game.track.pts[i], b = game.track.pts[(i + 1) % N];
  let nx = a.nx + (b.nx - a.nx) * t, ny = a.ny + (b.ny - a.ny) * t;
  const l = Math.hypot(nx, ny) || 1;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, nx: nx / l, ny: ny / l };
}
export function drawRoad() {
  const pts = game.track.pts, N = pts.length, quads = [];
  const FW = (x, y) => (x - _camx) * _cc + (y - _camy) * _ss;   // forward distance of a world point
  for (let n = -4; n < 160; n++) {
    const i = ((game.car.nearIdx + n) % N + N) % N, a = pts[i], b = pts[(i + 1) % N];
    // subdivide the nearby segments: centreline points can be ~26m apart on long straights,
    // so keep the foreground finely ribbed (clipping then trims each rib to the near plane).
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    const sub = n < 16 ? Math.max(1, Math.min(10, Math.round(segLen / 5))) : 1;
    for (let j = 0; j < sub; j++) {
      const r0 = rib(i, j / sub), r1 = rib(i, (j + 1) / sub);
      const f0 = FW(r0.x, r0.y), f1 = FW(r1.x, r1.y);
      if (f0 < NEAR && f1 < NEAR) continue;                     // whole rib-quad behind the camera
      quads.push({ r0, r1, i, j, fwd: Math.min(f0, f1) });
    }
  }
  quads.sort((p, q) => q.fwd - p.fwd);            // far -> near (painter's order)
  const sunFace = Math.max(0, Math.cos(view.camYaw - SUN_AZ));   // how much the camera looks into the sun
  for (const q of quads) {
    const { r0, r1, i, j } = q, HL = HALF_W;
    const f = fogAt(q.fwd), band = Math.floor(i / 4) % 2, gband = Math.floor(i / 2) % 2;
    // raking-light shading: faces angled toward the low sun catch light, faces away fall
    // into shade — quantised to 3 levels so the fog cache stays small
    const dl = r0.nx * SUN_X + r0.ny * SUN_Y;
    const sh = dl > 0.4 ? 1 : dl < -0.4 ? 2 : 0;
    // mowed-grass stripes flanking the road: alternating light/dark bands keyed to the same
    // segment banding as the asphalt, so they recede with perspective. This is what turns the
    // flat green plane into a groomed circuit verge. On the INSIDE of a corner the ribs' normals
    // converge, so the stripe is clamped to ~0.8× the local turn radius to stop it folding over.
    const g1 = HALF_W + KERB_W, curv = pts[i].curv;
    for (const side of [-1, 1]) {
      let ext = 70;
      if (curv * side > 0.02) ext = Math.min(ext, 4.8 / Math.abs(curv));
      const g2 = g1 + ext;
      fillPolyW([{ x: r0.x + r0.nx*side*g1, y: r0.y + r0.ny*side*g1 }, { x: r0.x + r0.nx*side*g2, y: r0.y + r0.ny*side*g2 },
                 { x: r1.x + r1.nx*side*g2, y: r1.y + r1.ny*side*g2 }, { x: r1.x + r1.nx*side*g1, y: r1.y + r1.ny*side*g1 }],
                fogBlend(GRASS_SH[sh][gband ? 0 : 1], f));
    }
    // asphalt (subtle banding)
    const RQ = [{ x: r0.x + r0.nx*HL, y: r0.y + r0.ny*HL }, { x: r0.x - r0.nx*HL, y: r0.y - r0.ny*HL },
                { x: r1.x - r1.nx*HL, y: r1.y - r1.ny*HL }, { x: r1.x + r1.nx*HL, y: r1.y + r1.ny*HL }];
    fillPolyW(RQ, fogBlend(ASPH_SH[sh][band ? 0 : 1], f));
    // rubbered-in racing groove: a soft dark band down the middle of the lap-worn surface
    if (f < 0.7) {
      const ro = HL * 0.38;
      fillPolyW([{ x: r0.x + r0.nx*ro, y: r0.y + r0.ny*ro }, { x: r0.x - r0.nx*ro, y: r0.y - r0.ny*ro },
                 { x: r1.x - r1.nx*ro, y: r1.y - r1.ny*ro }, { x: r1.x + r1.nx*ro, y: r1.y + r1.ny*ro }],
                'rgba(14,15,18,' + (0.20 * (1 - f)).toFixed(3) + ')');
    }
    // white edge lines
    const eo = HALF_W - 0.55, edge = 'rgba(238,242,255,' + (0.8 * (1 - f * 0.85)).toFixed(3) + ')';
    fillPolyW([{ x: r0.x + r0.nx*HL, y: r0.y + r0.ny*HL }, { x: r0.x + r0.nx*eo, y: r0.y + r0.ny*eo },
               { x: r1.x + r1.nx*eo, y: r1.y + r1.ny*eo }, { x: r1.x + r1.nx*HL, y: r1.y + r1.ny*HL }], edge);
    fillPolyW([{ x: r0.x - r0.nx*eo, y: r0.y - r0.ny*eo }, { x: r0.x - r0.nx*HL, y: r0.y - r0.ny*HL },
               { x: r1.x - r1.nx*HL, y: r1.y - r1.ny*HL }, { x: r1.x - r1.nx*eo, y: r1.y - r1.ny*eo }], edge);
    // evening sun-glare sheen: stretches of road running toward the sun catch a warm shine,
    // but only while the camera is actually looking into the sun (forward-scatter)
    if (sunFace > 0.15) {
      const along = Math.abs(pts[i].ux * SUN_X + pts[i].uy * SUN_Y);
      const al = sunFace * along * along * along * 0.12 * (1 - f * 0.6);
      if (al > 0.015) fillPolyW(RQ, 'rgba(255,196,130,' + al.toFixed(3) + ')');
    }
    // kerbs on the inside of corners
    if (Math.abs(pts[i].curv) > 0.02) {
      const side = pts[i].curv > 0 ? 1 : -1, o1 = HALF_W, o2 = HALF_W + KERB_W;
      fillPolyW([{ x: r0.x + r0.nx*side*o1, y: r0.y + r0.ny*side*o1 }, { x: r0.x + r0.nx*side*o2, y: r0.y + r0.ny*side*o2 },
                 { x: r1.x + r1.nx*side*o2, y: r1.y + r1.ny*side*o2 }, { x: r1.x + r1.nx*side*o1, y: r1.y + r1.ny*side*o1 }],
                fogBlend(((i + j) % 2) ? '#e23b3b' : '#eef2fb', f));
    }
    // start/finish checker
    if (i < 2) {
      for (let c = 0; c < 8; c++) {
        const t1 = -HALF_W + 2*HALF_W*(c/8), t2 = -HALF_W + 2*HALF_W*((c+1)/8);
        fillPolyW([{ x: r0.x + r0.nx*t1, y: r0.y + r0.ny*t1 }, { x: r0.x + r0.nx*t2, y: r0.y + r0.ny*t2 },
                   { x: r1.x + r1.nx*t2, y: r1.y + r1.ny*t2 }, { x: r1.x + r1.nx*t1, y: r1.y + r1.ny*t1 }],
                  ((c + i + j) % 2) ? '#10131a' : '#eef2fb');
      }
    }
  }
}
// the pit lane: a narrower ribbon of asphalt easing off the main road, with edge lines,
// a dashed limiter line, and the yellow stop box. Drawn after the road so the merge
// ramps layer on top of the verge.
export function drawPitLane() {
  const pit = game.track.pit; if (!pit) return;
  const LP = pit.lanePts, HW = 2.4;
  const FW = (x, y) => (x - _camx) * _cc + (y - _camy) * _ss;
  for (let k = 0; k + 1 < LP.length; k++) {
    const a = LP[k], b = LP[k + 1];
    const fa = FW(a.x, a.y), fb = FW(b.x, b.y);
    if ((fa < NEAR && fb < NEAR) || Math.min(fa, fb) > 420) continue;
    const pa = game.track.pts[a.i], pb = game.track.pts[b.i];
    const f = fogAt(Math.max(NEAR, Math.min(fa, fb)));
    fillPolyW([{ x: a.x + pa.nx*HW, y: a.y + pa.ny*HW }, { x: a.x - pa.nx*HW, y: a.y - pa.ny*HW },
               { x: b.x - pb.nx*HW, y: b.y - pb.ny*HW }, { x: b.x + pb.nx*HW, y: b.y + pb.ny*HW }],
              fogBlend((k % 2) ? '#33363e' : '#383b44', f));
    // outer edge line + inner dashed limiter line
    const e1 = HW, e2 = HW - 0.4;
    fillPolyW([{ x: a.x + pa.nx*e1, y: a.y + pa.ny*e1 }, { x: a.x + pa.nx*e2, y: a.y + pa.ny*e2 },
               { x: b.x + pb.nx*e2, y: b.y + pb.ny*e2 }, { x: b.x + pb.nx*e1, y: b.y + pb.ny*e1 }],
              'rgba(238,242,255,' + (0.6 * (1 - f * 0.85)).toFixed(3) + ')');
    if (k % 2 === 0)
      fillPolyW([{ x: a.x - pa.nx*e1, y: a.y - pa.ny*e1 }, { x: a.x - pa.nx*e2, y: a.y - pa.ny*e2 },
                 { x: b.x - pb.nx*e2, y: b.y - pb.ny*e2 }, { x: b.x - pb.nx*e1, y: b.y - pb.ny*e1 }],
                'rgba(255,210,74,' + (0.5 * (1 - f * 0.85)).toFixed(3) + ')');
    // the stop box: yellow frame around the box segment
    if (a.i === PIT_BOX) {
      const bx = 1.9;
      fillPolyW([{ x: a.x + pa.nx*bx, y: a.y + pa.ny*bx }, { x: a.x - pa.nx*bx, y: a.y - pa.ny*bx },
                 { x: b.x - pb.nx*bx, y: b.y - pb.ny*bx }, { x: b.x + pb.nx*bx, y: b.y + pb.ny*bx }],
                'rgba(255,210,74,.22)');
      for (const [o1, o2] of [[bx, bx - 0.35], [-(bx - 0.35), -bx]])
        fillPolyW([{ x: a.x + pa.nx*o1, y: a.y + pa.ny*o1 }, { x: a.x + pa.nx*o2, y: a.y + pa.ny*o2 },
                   { x: b.x + pb.nx*o2, y: b.y + pb.ny*o2 }, { x: b.x + pb.nx*o1, y: b.y + pb.ny*o1 }],
                  'rgba(255,210,74,.8)');
    }
  }
}
export function drawMarksP() {
  ctx.fillStyle = 'rgba(18,18,22,.5)';
  for (const m of game.effects.marks) { const p = project(m.x, m.y); if (!p) continue; const s = Math.min(6, Math.max(1, p.sc * 0.5)); ctx.fillRect(p.x - s/2, p.y - s/2, s, s); }
}
export function drawSmokeP() {
  for (const sm of game.effects.smoke) { const p = project(sm.x, sm.y); if (!p) continue; ctx.globalAlpha = sm.life * 0.4; ctx.fillStyle = '#dde2ec'; const r = Math.min(70, p.sc * sm.sz); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
}
// ----- atmosphere: everything fades toward the horizon-glow colour with distance -----
// FOG_RGB matches the sky gradient's horizon stop, so fogged geometry melts INTO the sky
// instead of ending at a hard silhouette line (the old paper-cutout horizon).
const FOG_RGB = [217, 154, 99];
const _fogCache = new Map();                       // '#rrggbb'+step -> blended 'rgb()' (few dozen entries)
export function fogAt(fwd) { return Math.max(0, Math.min(1, (fwd - 70) / 260)); }
// darken (k<1) or lighten toward white (k>1) a '#rrggbb' colour, cached
const _tintCache = new Map();
export function tint(hex, k) {
  const key = hex + '|' + k; let c = _tintCache.get(key);
  if (!c) {
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    const f = v => Math.max(0, Math.min(255, Math.round(k >= 1 ? v + (255 - v) * (k - 1) : v * k)));
    c = 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
    _tintCache.set(key, c);
  }
  return c;
}
export function fogBlend(hex, f) {
  const q = Math.round(f * 10); if (q <= 0) return hex;
  const key = hex + q; let c = _fogCache.get(key);
  if (!c) {
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16), t = (q / 10) * 0.85;
    c = 'rgb(' + Math.round(r + (FOG_RGB[0] - r) * t) + ',' + Math.round(g + (FOG_RGB[1] - g) * t) + ',' + Math.round(b + (FOG_RGB[2] - b) * t) + ')';
    _fogCache.set(key, c);
  }
  return c;
}
// screen-space haze band straddling the horizon line. Drawn AFTER the road but BEFORE
// scenery/cars (near trees tower across the horizon and must not get a tint stripe).
// Below the horizon the ground compresses fast (fwd ~ 1/(y-hz)), so the band is thin there.
export function drawHaze(hz) {
  const up = view.H * 0.075, down = view.H * 0.035;
  let g = ctx.createLinearGradient(0, hz - up, 0, hz + down);
  g.addColorStop(0, 'rgba(217,154,99,0)'); g.addColorStop(0.68, 'rgba(217,154,99,.5)'); g.addColorStop(1, 'rgba(217,154,99,0)');
  ctx.fillStyle = g; ctx.fillRect(0, hz - up, view.W, up + down);
}
// low evening sun: a broad glow + bright core sitting just above the horizon. It holds a
// fixed compass bearing, so it slides with camYaw like the hills — the world has a "west".
export const SUN_AZ = 0.9;
// world-space sun direction, its opposite (shadow direction) and the shadow's perpendicular —
// every long shadow and every lit/shaded face in the scene keys off these
export const SUN_X = Math.cos(SUN_AZ), SUN_Y = Math.sin(SUN_AZ);
export const SHD_X = -SUN_X, SHD_Y = -SUN_Y, SHP_X = SUN_Y, SHP_Y = -SUN_X;
// tapering ground-shadow quad stretching away from the sun, in world space (near-plane clipped)
export function groundShadow(x, y, halfW, len, alpha) {
  const tx = x + SHD_X * len, ty = y + SHD_Y * len, tip = halfW * 0.55;
  fillPolyW([
    { x: x + SHP_X * halfW, y: y + SHP_Y * halfW },
    { x: x - SHP_X * halfW, y: y - SHP_Y * halfW },
    { x: tx - SHP_X * tip, y: ty - SHP_Y * tip },
    { x: tx + SHP_X * tip, y: ty + SHP_Y * tip },
  ], 'rgba(14,18,28,' + alpha + ')');
}
// directionally-shaded surface palettes: [neutral, sun-facing, shaded] × [dark, light]
const ASPH_SH = [['#2b2e35', '#31343c'], ['#30333b', '#373a44'], ['#26292f', '#2c2f36']];
const GRASS_SH = [['#2a441f', '#446839'], ['#2f4a23', '#4b7040'], ['#243c1b', '#3d5e33']];
export function drawSun(hz) {
  let dA = SUN_AZ - view.camYaw; while (dA > Math.PI) dA -= 2 * Math.PI; while (dA < -Math.PI) dA += 2 * Math.PI;
  const x = view.W / 2 + dA * view.W * 0.42, y = hz * 0.88, R = view.H * 0.30;
  if (x < -R || x > view.W + R) return;
  let g = ctx.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, 'rgba(255,214,150,.55)'); g.addColorStop(0.35, 'rgba(255,190,120,.22)'); g.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2);
  ctx.fillStyle = 'rgba(255,238,205,.9)'; ctx.beginPath(); ctx.arc(x, y, view.H * 0.028, 0, 7); ctx.fill();
}
// a few flat cloud streaks: dark stratus up high, warm underlit wisps near the glow.
// Fixed bearings + per-layer parallax speeds — they drift as the car turns, adding sky depth.
const CLOUDS = [
  { az: -1.6, ty: 0.22, w: 0.26, h: 0.014, col: '30,44,78',    a: 0.28, sp: 0.30 },
  { az:  0.2, ty: 0.16, w: 0.20, h: 0.011, col: '30,44,78',    a: 0.24, sp: 0.28 },
  { az:  2.4, ty: 0.30, w: 0.30, h: 0.015, col: '44,56,92',    a: 0.26, sp: 0.34 },
  { az:  0.7, ty: 0.62, w: 0.26, h: 0.010, col: '243,196,146', a: 0.30, sp: 0.42 },
  { az:  1.3, ty: 0.72, w: 0.20, h: 0.008, col: '243,196,146', a: 0.26, sp: 0.46 },
  { az: -2.6, ty: 0.68, w: 0.28, h: 0.009, col: '238,182,132', a: 0.28, sp: 0.44 },
];
export function drawClouds(hz) {
  for (const c of CLOUDS) {
    let dA = c.az - view.camYaw * c.sp * 3; while (dA > Math.PI) dA -= 2 * Math.PI; while (dA < -Math.PI) dA += 2 * Math.PI;
    const x = view.W / 2 + dA * view.W * 0.42, y = hz * c.ty, w = c.w * view.W, h = Math.max(3, c.h * view.H);
    if (x < -w || x > view.W + w) continue;
    ctx.fillStyle = 'rgba(' + c.col + ',' + c.a + ')';
    // three overlapping lobes, tucked in tight so they merge into one soft streak
    ctx.beginPath(); ctx.ellipse(x, y, w * 0.5, h, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x - w * 0.30, y + h * 0.15, w * 0.26, h * 0.8, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + w * 0.32, y + h * 0.10, w * 0.24, h * 0.75, 0, 0, 7); ctx.fill();
  }
}
// layered distant mountains on the horizon. They slide as the car's heading changes
// (parallax keyed to camYaw), giving the world a sense of rotation beyond the track.
// Hazy mauve-blues (not saturated teal) so they sit believably behind the warm haze band.
export function drawHills(hz) {
  const layers = [
    { col: '#8d7d90', h: hz * 0.26, f: 0.0055, sp: 70,  ph: 0.0 },
    { col: '#635d7e', h: hz * 0.16, f: 0.0105, sp: 130, ph: 2.1 },
  ];
  for (const L of layers) {
    const shift = view.camYaw * L.sp;
    ctx.fillStyle = L.col; ctx.beginPath(); ctx.moveTo(0, hz + 1);
    for (let x = 0; x <= view.W; x += 12) {
      const n = Math.sin((x + shift) * L.f) * 0.6 + Math.sin((x + shift) * L.f * 2.3 + L.ph) * 0.4;
      ctx.lineTo(x, hz - (0.45 + 0.55 * (n * 0.5 + 0.5)) * L.h);
    }
    ctx.lineTo(view.W, hz + 1); ctx.closePath(); ctx.fill();
  }
}
// roadside scenery (trees / hoardings / grandstands) as ground-anchored billboards,
// projected and scaled by distance, drawn far -> near so nearer props overlap.
export function drawScenery() {
  if (!game.track.scenery) return;
  const list = [];
  for (const o of game.track.scenery) { if (o.down) continue; const p = project(o.x, o.y); if (p && p.fwd < 360) list.push({ o, p }); }
  list.sort((a, b) => b.p.fwd - a.p.fwd);
  // pass 1: long evening shadows on the ground, so every prop stands under everything else
  for (const { o, p } of list) {
    ctx.globalAlpha = Math.max(0, Math.min(1, (360 - p.fwd) / 110));
    if (o.t === 'tree') groundShadow(o.x, o.y, o.r * 0.95, o.h * 3, 0.18);
    else if (o.t === 'board') groundShadow(o.x, o.y, 3, 7, 0.16);
    else if (o.t === 'marker') groundShadow(o.x, o.y, 0.95, 3.5, 0.16);
    else if (o.t === 'tyres') groundShadow(o.x, o.y, 1.6, 3.5, 0.16);
    else if (o.t === 'gantry') { groundShadow(o.lx, o.ly, 0.5, 16, 0.16); groundShadow(o.rx, o.ry, 0.5, 16, 0.16); }
    else if (o.t === 'stand') {
      const hw = o.w / 2, L = 17;
      fillPolyW([
        { x: o.x - o.tx * hw, y: o.y - o.ty * hw }, { x: o.x + o.tx * hw, y: o.y + o.ty * hw },
        { x: o.x + o.tx * hw + SHD_X * L, y: o.y + o.ty * hw + SHD_Y * L },
        { x: o.x - o.tx * hw + SHD_X * L, y: o.y - o.ty * hw + SHD_Y * L },
      ], 'rgba(14,18,28,.20)');
    }
  }
  // pass 2: the props themselves
  for (const { o, p } of list) {
    // fade props in over the last stretch of draw distance, so they emerge from the haze
    // instead of popping into existence at the cull line
    ctx.globalAlpha = Math.max(0, Math.min(1, (360 - p.fwd) / 110));
    if (o.t === 'tree') drawTree(o, p);
    else if (o.t === 'board') drawBoard(o, p);
    else if (o.t === 'marker') drawMarker(o, p);
    else if (o.t === 'pitsign') drawPitSign(o, p);
    else if (o.t === 'gantry') drawGantry(o, p);
    else if (o.t === 'wall') drawWall(o, p);
    else if (o.t === 'tyres') drawTyres(o, p);
    else drawStand(o, p);
  }
  ctx.globalAlpha = 1;
}
// low pit wall: an extruded face between two ground points, with a bright top cap and a
// sponsor stripe — frames the pit straight the way the grandstands alone can't
function drawWall(o, p) {
  const A = project(o.x1, o.y1), B = project(o.x2, o.y2);
  if (!A || !B) return;
  const hA = 1.05 * A.sc, hB = 1.05 * B.sc;
  ctx.fillStyle = '#a7adb9';
  ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineTo(B.x, B.y - hB); ctx.lineTo(A.x, A.y - hA); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9dde5';                                 // top cap catches the sky
  ctx.beginPath(); ctx.moveTo(A.x, A.y - hA); ctx.lineTo(B.x, B.y - hB); ctx.lineTo(B.x, B.y - hB * 1.14); ctx.lineTo(A.x, A.y - hA * 1.14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(216,59,59,.85)'; ctx.lineWidth = Math.max(1, 0.16 * (A.sc + B.sc) / 2);
  ctx.beginPath(); ctx.moveTo(A.x, A.y - hA * 0.55); ctx.lineTo(B.x, B.y - hB * 0.55); ctx.stroke();
}
// tyre barrier: a 3+2 pyramid of dark rings
function drawTyres(o, p) {
  const sc = p.sc, x = p.x, gy = p.y, r = 0.55 * sc;
  if (r < 1.5 || x < -60 || x > view.W + 60) return;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, gy, r * 2.6, Math.max(1, r * 0.5), 0, 0, 7); ctx.fill();
  const spots = [[-1.9, 0], [0, 0], [1.9, 0], [-0.95, 1], [0.95, 1]];
  ctx.fillStyle = '#13151a';
  for (const [ox, lvl] of spots) { ctx.beginPath(); ctx.arc(x + ox * r, gy - r * 0.95 - lvl * r * 1.65, r, 0, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = Math.max(1, r * 0.16);
  for (const [ox, lvl] of spots) { ctx.beginPath(); ctx.arc(x + ox * r, gy - r * 0.95 - lvl * r * 1.65, r * 0.55, 0, 7); ctx.stroke(); }
}
// braking-distance board: white plate, red cap band, big black metres count — the classic
// trackside cue for where to brake. Doubles as a gameplay aid on corner approach.
function drawMarker(o, p) {
  const sc = p.sc, x = p.x, gy = p.y, w = 1.9 * sc, h = 1.5 * sc, legH = 1.1 * sc;
  if (h < 4 || x < -w || x > view.W + w) return;
  const py = gy - legH - h;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, gy, w * 0.5, Math.max(1, w * 0.1), 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a3f48'; ctx.fillRect(x - Math.max(1, 0.1 * sc) / 2, gy - legH, Math.max(1, 0.1 * sc), legH);
  ctx.fillStyle = '#eef2fb'; rrectP(x - w / 2, py, w, h, Math.min(3, w * 0.08)); ctx.fill();
  ctx.fillStyle = '#d43b3b'; ctx.fillRect(x - w / 2, py, w, h * 0.24);
  if (h > 11) {
    ctx.fillStyle = '#14171d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.max(6, h * 0.52) + 'px system-ui, sans-serif';
    ctx.fillText(o.num, x, py + h * 0.62);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
}
// start/finish gantry: two pillars and a dark beam spanning the road, APEX GP branding.
// Pillar bases are ground-projected; heights rise in metres scaled by each base's own
// pixels-per-metre, so perspective stays correct as you drive at (and under) it.
function drawGantry(o, p) {
  const L = project(o.lx, o.ly), R = project(o.rx, o.ry);
  if (!L || !R) return;                                     // passing under / behind — gone this frame
  const GH = 7.5, BT = 1.4;                                 // clearance + beam thickness (metres)
  const pw = Math.max(2, 0.45 * (L.sc + R.sc) / 2);
  ctx.fillStyle = '#2c313a';
  ctx.fillRect(L.x - pw / 2, L.y - GH * L.sc, pw, GH * L.sc);
  ctx.fillRect(R.x - pw / 2, R.y - GH * R.sc, pw, GH * R.sc);
  const yl = L.y - GH * L.sc, yr = R.y - GH * R.sc;         // beam underside at each pillar
  ctx.fillStyle = '#191d24'; ctx.beginPath();
  ctx.moveTo(L.x, yl - BT * L.sc); ctx.lineTo(R.x, yr - BT * R.sc);
  ctx.lineTo(R.x, yr); ctx.lineTo(L.x, yl); ctx.closePath(); ctx.fill();
  const bw = Math.abs(R.x - L.x);
  if (bw > 70) {
    const fs = Math.max(7, BT * (L.sc + R.sc) / 2 * 0.5);
    ctx.fillStyle = '#eef2ff'; ctx.font = '800 ' + fs + 'px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('APEX GP', (L.x + R.x) / 2, (yl + yr) / 2 - BT * (L.sc + R.sc) / 4);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  }
}
// pit-entry board: yellow plate with "PIT" and an arrow toward the lane
function drawPitSign(o, p) {
  const sc = p.sc, x = p.x, gy = p.y, w = 2.2 * sc, h = 1.3 * sc, legH = 1.4 * sc;
  if (h < 4 || x < -w || x > view.W + w) return;
  const py = gy - legH - h;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, gy, w * 0.5, Math.max(1, w * 0.1), 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a3f48'; ctx.fillRect(x - Math.max(1, 0.1 * sc) / 2, gy - legH, Math.max(1, 0.1 * sc), legH);
  ctx.fillStyle = '#ffd24a'; rrectP(x - w / 2, py, w, h, Math.min(3, w * 0.08)); ctx.fill();
  if (h > 10) {
    ctx.fillStyle = '#14171d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.max(6, h * 0.55) + 'px system-ui, sans-serif';
    ctx.fillText('PIT →', x, py + h * 0.55);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
}
function drawTree(o, p) {
  const sc = p.sc, x = p.x, gy = p.y, h = o.h * sc;
  if (h < 2 || x < -80 || x > view.W + 80) return;
  const cr = o.r * sc, trunkH = h * 0.34, trunkW = Math.max(1, o.r * 0.16 * sc), cy = gy - h + cr * 0.9;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, gy, cr * 0.9, Math.max(1, cr * 0.22), 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#5b3f29'; ctx.fillRect(x - trunkW / 2, gy - trunkH, trunkW, trunkH);
  ctx.fillStyle = o.col;
  if (o.kind === 'pine') {
    // conifer: three stacked fronds tapering to a tip
    for (let k = 0; k < 3; k++) {
      const fw = cr * (1.25 - k * 0.32), fy = gy - trunkH - (h - trunkH) * (k / 3), fh = (h - trunkH) * 0.52;
      ctx.beginPath(); ctx.moveTo(x, fy - fh); ctx.lineTo(x - fw, fy); ctx.lineTo(x + fw, fy); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,220,170,.10)';                 // low-sun rim light on the tip
    ctx.beginPath(); ctx.moveTo(x, gy - h); ctx.lineTo(x - cr * 0.3, gy - h * 0.72); ctx.lineTo(x + cr * 0.3, gy - h * 0.72); ctx.closePath(); ctx.fill();
    return;
  }
  ctx.beginPath(); ctx.arc(x, cy, cr, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x - cr * 0.62, cy + cr * 0.32, cr * 0.74, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x + cr * 0.62, cy + cr * 0.32, cr * 0.74, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,170,.12)'; ctx.beginPath(); ctx.arc(x - cr * 0.34, cy - cr * 0.36, cr * 0.46, 0, 7); ctx.fill();
}
function drawBoard(o, p) {
  const sc = p.sc, x = p.x, gy = p.y, w = 6 * sc, h = 3 * sc, legH = 2.2 * sc;
  if (h < 3 || x < -100 || x > view.W + 100) return;
  const lw = Math.max(1, 0.25 * sc), py = gy - legH - h;
  ctx.fillStyle = '#3a3f48'; ctx.fillRect(x - w * 0.4, gy - legH, lw, legH); ctx.fillRect(x + w * 0.4 - lw, gy - legH, lw, legH);
  ctx.fillStyle = o.col; rrectP(x - w / 2, py, w, h, Math.min(4, w * 0.06)); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = Math.max(1, sc * 0.08); rrectP(x - w / 2, py, w, h, Math.min(4, w * 0.06)); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fillRect(x - w * 0.36, py + h * 0.30, w * 0.72, h * 0.17);
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x - w * 0.30, py + h * 0.58, w * 0.52, h * 0.11);
}
// crowd palette — shared by the baked cache and the live flag overlay
const NEUT = ['#b9b2a4', '#a2988a', '#cbc4b6', '#8d94a0', '#9a9384'];   // skin / clothing greys (dominant)
const POP  = ['#b5544e', '#4a6ea8', '#4f9673', '#c79a4a'];             // desaturated colour pops (rare)
// Bake a stand's STATIC pixels (terrace, plinth, seeded crowd speckle, step-lines, steelwork,
// roof) into its own offscreen canvas ONCE, so the per-frame path is a single drawImage instead
// of ~284 fillRects. Only translate + uniform scale change per frame, so the bake is scale-agnostic
// beyond a fixed reference resolution. Living crowd (flags/flashes) is NOT baked — it stays live in
// drawStand. Same offscreen-canvas idiom as makePatterns().
function buildStandCache(o) {
  const s = Math.min(128, 64 * view.dpr);                                   // px per metre reference scale
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(o.w * 1.08 * s); cv.height = Math.ceil(o.h * s);
  const c = cv.getContext('2d');
  const sc = s, w = o.w * s, h = o.h * s, x0 = w * 0.04, top = 0, gy = h;
  let sd = o.seed >>> 0; const rnd = () => ((sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  // sloped terrace
  c.fillStyle = '#8b93a2'; c.beginPath();
  c.moveTo(x0, gy); c.lineTo(x0 + w, gy); c.lineTo(x0 + w, top + h * 0.55); c.lineTo(x0, top + h * 0.25); c.closePath(); c.fill();
  // concrete plinth along the base, with panel seams — the stand sits on a foundation
  // instead of the crowd speckle bleeding straight into the grass
  const plinthH = Math.max(2, h * 0.11);
  c.fillStyle = '#5c626e'; c.fillRect(x0, gy - plinthH, w, plinthH);
  c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x0, gy - plinthH, w, Math.max(1, plinthH * 0.18));
  if (w > 40) {
    c.fillStyle = 'rgba(10,12,18,.30)';
    for (let k = 1; k < 6; k++) c.fillRect(x0 + (w * k) / 6, gy - plinthH, Math.max(1, sc * 0.03), plinthH);
  }
  // speckled crowd — mostly a muted warm-grey mass with the occasional colour pop, so it reads
  // as a packed stand of people rather than confetti. Dense + small dots = fine texture, not scatter.
  // FIXED seat grid from the stand's real-world size (o.w/o.h in metres), NOT its on-screen size:
  // only the dot SIZE scales with distance. Keeps this O(1) per stand — deriving cols/rows from the
  // pixel width made it O(sc^2), so a stand up close fired tens of thousands of fillRects (frame spike).
  const cols = Math.max(8, Math.round(o.w * 1.6)), rows = Math.max(6, Math.round(o.h * 2.0));
  const dw = Math.max(1, sc * 0.14), dh = Math.max(1, sc * 0.2);
  for (let r = 0; r < rows; r++) for (let cc = 0; cc < cols; cc++) {
    if (rnd() < 0.22) continue;                                          // a scatter of empty seats
    const u = cc / cols, frontY = top + h * 0.25 + (h * 0.30) * u;       // follow the terrace slope
    const px = x0 + u * w + rnd() * (w / cols) * 0.5;
    const pyd = frontY + (gy - frontY) * (r / rows);
    c.fillStyle = rnd() < 0.78 ? NEUT[(rnd() * NEUT.length) | 0] : POP[(rnd() * POP.length) | 0];
    c.fillRect(px, pyd, dw, dh);
  }
  // terrace step-lines over the crowd — the horizontal structure that makes the speckle
  // read as seated ROWS instead of static noise
  if (h > 14) {
    c.strokeStyle = 'rgba(10,12,18,.20)'; c.lineWidth = Math.max(1, sc * 0.045);
    for (let r = 2; r < rows; r += 2) {
      const t = r / rows;
      c.beginPath();
      c.moveTo(x0, (top + h * 0.25) + (gy - (top + h * 0.25)) * t);
      c.lineTo(x0 + w, (top + h * 0.55) + (gy - (top + h * 0.55)) * t);
      c.stroke();
    }
  }
  // roof support columns, planted on the terrace slope in front of the crowd,
  // plus end-frames at both edges — the steelwork that makes it a BUILDING
  if (h > 10) {
    const colW = Math.max(1, sc * 0.10);
    c.fillStyle = '#3a404c';
    for (const u of [0.06, 0.5, 0.94]) {
      const cxp = x0 + u * w, footY = top + h * 0.25 + h * 0.30 * u;
      c.fillRect(cxp - colW / 2, top + h * 0.12, colW, footY - (top + h * 0.12));
    }
    c.fillStyle = '#2e333d';
    c.fillRect(x0 - colW / 2, top + h * 0.12, colW, gy - (top + h * 0.12));           // left end-frame
    c.fillRect(x0 + w - colW / 2, top + h * 0.12, colW, gy - (top + h * 0.12));       // right end-frame
  }
  // roof canopy (warm-lit by the low sun) + shaded lip
  c.fillStyle = '#e7ddca'; c.fillRect(x0 - w * 0.04, top, w * 1.08, Math.max(2, h * 0.16));
  c.fillStyle = 'rgba(0,0,0,.20)'; c.fillRect(x0 - w * 0.04, top + h * 0.16, w * 1.08, Math.max(1, h * 0.035));
  // mip chain: each level is a half-size copy of the previous (downscale ratio always 2, so the
  // one-time bake stays cheap), down to ~32 px wide. drawStand blits the smallest level still >=
  // the on-screen size, so distant stands never force a >2x software downscale of the full canvas.
  const mips = [cv];
  let prev = cv;
  while ((prev.width >> 1) >= 32) {
    const nw = prev.width >> 1, nh = Math.max(1, prev.height >> 1);
    const m = document.createElement('canvas'); m.width = nw; m.height = nh;
    const mc = m.getContext('2d');
    mc.imageSmoothingEnabled = true; mc.imageSmoothingQuality = 'high';
    mc.drawImage(prev, 0, 0, nw, nh);
    mips.push(m); prev = m;
  }
  o._mips = mips; o._cacheDpr = view.dpr;
}
function drawStand(o, p) {
  const sc = p.sc, x = p.x, gy = p.y, w = o.w * sc, h = o.h * sc;
  if (h < 4 || x < -w || x > view.W + w) return;
  const x0 = x - w / 2, top = gy - h;
  // blit the baked static stand in one drawImage (rebuild if dpr changed since bake).
  // pick the smallest mip level whose width still covers the on-screen blit in device pixels,
  // so a near stand uses the full-res level (pixel parity) and a distant one downscales a small
  // source by <2x (cheap on software rasterisers).
  if (!o._mips || o._cacheDpr !== view.dpr) buildStandCache(o);
  const target = w * 1.08 * view.dpr, mips = o._mips;
  let mip = mips[0];
  for (let i = mips.length - 1; i >= 0; i--) { if (mips[i].width >= target) { mip = mips[i]; break; } }
  ctx.drawImage(mip, x0 - w * 0.04, top, w * 1.08, h);
  // life in the crowd: a few team flags waving on the terrace, and camera flashes
  // popping at pseudo-random seats (re-rolled every ~130 ms so they spark and die)
  if (h > 12) {
    const ga = ctx.globalAlpha;
    for (let k = 0; k < 3; k++) {
      let fs = (o.seed ^ (k * 2246822519)) >>> 0;
      const fr = () => ((fs = (fs * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const u = 0.12 + fr() * 0.76, frontY = top + h * 0.25 + h * 0.30 * u;
      const fx = x0 + u * w, fy = frontY + (gy - frontY) * (0.15 + fr() * 0.5);
      const wave = Math.sin(view.now / 260 + fr() * 6.28) * sc * 0.22;
      ctx.fillStyle = '#3a404c'; ctx.fillRect(fx, fy - sc * 0.8, Math.max(1, sc * 0.035), sc * 0.8);
      ctx.fillStyle = POP[(fr() * POP.length) | 0];
      ctx.beginPath(); ctx.moveTo(fx, fy - sc * 0.8); ctx.lineTo(fx, fy - sc * 0.35);
      ctx.lineTo(fx + sc * 0.5 + wave, fy - sc * 0.55); ctx.closePath(); ctx.fill();
    }
    const tick = Math.floor(view.now / 130);
    for (let k = 0; k < 2; k++) {
      let fs = (o.seed ^ ((tick + k * 7919) * 2654435761)) >>> 0;
      const fr = () => ((fs = (fs * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      if (fr() > 0.28) continue;                                      // most ticks: no flash
      const u = fr(), frontY = top + h * 0.25 + h * 0.30 * u;
      const fx = x0 + u * w, fy = frontY + (gy - frontY) * fr();
      ctx.fillStyle = '#fff'; ctx.fillRect(fx, fy, Math.max(1, sc * 0.1), Math.max(1, sc * 0.1));
      ctx.globalAlpha = ga * 0.35;
      ctx.beginPath(); ctx.arc(fx, fy, Math.max(2, sc * 0.3), 0, 7); ctx.fill();
      ctx.globalAlpha = ga;
    }
  }
}
