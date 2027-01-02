// Everything drawn over the picture while driving, by both renderers.
import { ctx, view } from './view.js';
import { game } from '../app.js';
import { $ } from '../ui/dom.js';
import { titleOf, tr } from '../ui/i18n.js';
import { clamp } from '../core/math.js';
import { COMPOUNDS } from '../core/config.js';
import { logoImg, logoReady } from './logo.js';

let lastDash = null;                 // binnacle rect stashed by drawDash so drawLogo can sit beside it
export function rrectP(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
export function fmt(ms) { if (!ms) return '--:--.--'; const t = ms/1000; const m = Math.floor(t/60); return m + ':' + (t%60).toFixed(2).padStart(5,'0'); }
// engine state shared by the dash, the wheel and the audio
export function revInfo() {
  const speed = Math.hypot(game.car.vx, game.car.vy);
  const gear = speed < 1 ? 0 : Math.min(8, 1 + Math.floor(speed / 12));
  let rpm;
  if (gear === 0) rpm = game.car.throttle ? 0.30 : 0.10;            // idle / blip in neutral
  else rpm = Math.min(1, 0.14 + ((speed - (gear - 1) * 12) / 12) * 0.88);
  return { speed, kmh: Math.round(speed * 3.6), gear, rpm };
}
// cockpit instrument binnacle, centred just above the steering wheel
// The strip of screen the binnacle may use: between the touch buttons, or above them where they leave no room (upright phones).
let dashZone = { l: 0, r: 0, b: 0 };
export function measureDashZone() {
  const box = s => $(s).getBoundingClientRect(), right = box('#bRight'), hand = box('#bHand');
  view.touch = !!right.width; $('#game').classList.toggle('touch', view.touch);
  dashZone = !right.width ? { l: 6, r: view.W - 6, b: view.H - 6 }                                             // no touch buttons
    : hand.bottom <= right.top ? { l: box('#bTyre').right + 8, r: view.W - 8, b: hand.top - 8 }
    : { l: right.right + 6, r: hand.left - 6, b: view.H - 6 };
}
// `brief`: gear and speed only, when the lap time is already shown large
function drawDash(brief) {
  const { kmh, gear, rpm } = revInfo();
  const z = dashZone, ph = 90, pw = Math.min(380, Math.max(view.W * 0.64, 240), z.r - z.l), cxp = clamp(view.W / 2, z.l + pw / 2, z.r - pw / 2);
  const x0 = cxp - pw / 2, y0 = z.b - ph;
  lastDash = { x0, y0, pw, ph };
  ctx.fillStyle = 'rgba(9,12,19,.85)'; rrectP(x0, y0, pw, ph, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(140,160,200,.12)'; ctx.lineWidth = 1.5; rrectP(x0 + 0.8, y0 + 0.8, pw - 1.6, ph - 1.6, 15); ctx.stroke();
  // shift lights — a strip of round LEDs across the top of the binnacle, F1-wheel style:
  // 5 green -> 5 red -> 5 purple lighting left to right with RPM, ALL flashing past the
  // redline. Replaces the old rectangular segment bar (same row, same footprint).
  const seg = 15, bx = x0 + 28, bw = pw - 56, by = y0 + 13, bh = 11, cw = bw / seg;
  const flash = rpm > 0.93 && Math.floor(view.now / 70) % 2 === 0;
  const ledR = Math.min(bh / 2 + 1, cw / 2 - 1.5);
  for (let i = 0; i < seg; i++) {
    const f = i / (seg - 1), on = rpm >= f - 1e-9;
    let col = i < 5 ? '#37d27a' : i < 10 ? '#ff4d4d' : '#8f7bff';
    if (flash) col = '#ff5a5f';
    const lx = bx + cw * (i + 0.5), ly = by + bh / 2;
    ctx.fillStyle = (on || flash) ? col : 'rgba(150,165,195,.14)';
    ctx.beginPath(); ctx.arc(lx, ly, ledR, 0, 7); ctx.fill();
    if (on || flash) {                                   // soft glow so lit LEDs pop at a glance
      ctx.globalAlpha = 0.30;
      ctx.beginPath(); ctx.arc(lx, ly, ledR * 1.9, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(159,176,207,.6)'; ctx.font = '600 9px system-ui, sans-serif';
  ctx.fillText('RPM', x0 + 14, by + 10);
  // throttle / brake vertical bars flanking the cluster
  const barH = ph - 40, byb = y0 + ph - 12;
  ctx.fillStyle = 'rgba(150,165,195,.12)'; ctx.fillRect(x0 + 14, byb - barH, 4, barH); ctx.fillRect(x0 + pw - 18, byb - barH, 4, barH);
  ctx.fillStyle = '#37d27a'; const th = barH * clamp(game.car.throttle, 0, 1); ctx.fillRect(x0 + 14, byb - th, 4, th);
  ctx.fillStyle = '#ff5a5f'; const bh2 = barH * clamp(game.car.brake, 0, 1); ctx.fillRect(x0 + pw - 18, byb - bh2, 4, bh2);
  // gear (left) · speed (centre) · live lap time (right)
  const baseY = y0 + 58;
  ctx.textAlign = 'center';
  ctx.fillStyle = rpm > 0.93 ? '#ff5a5f' : '#46e0a0'; ctx.font = '800 38px system-ui, sans-serif';
  const gx = x0 + pw * (brief ? 0.28 : 0.18), sx = brief ? x0 + pw * 0.64 : cxp;
  ctx.fillText(gear === 0 ? 'N' : gear, gx, baseY);
  ctx.fillStyle = '#7f8ba6'; ctx.font = '600 9px system-ui, sans-serif'; ctx.fillText(tr('gear'), gx, y0 + ph - 10);
  ctx.fillStyle = '#eef2fb'; ctx.font = '800 44px system-ui, sans-serif'; ctx.fillText(kmh, sx, baseY + 3);
  ctx.fillStyle = '#7f8ba6'; ctx.font = '600 10px system-ui, sans-serif'; ctx.fillText('KM/H', sx, y0 + ph - 10);
  if (brief) return;
  ctx.fillStyle = '#eef2fb'; ctx.font = '700 18px system-ui, sans-serif'; ctx.fillText(fmt(game.lapNow), x0 + pw * 0.82, baseY - 8);
  ctx.fillStyle = '#7f8ba6'; ctx.font = '600 9px system-ui, sans-serif'; ctx.fillText(tr('lapN', game.car.lap), x0 + pw * 0.82, y0 + ph - 10);
}
// telemetry bars (top-left): ERS battery, fuel, tyre compound/wear/temp, DRS
function drawTelemetry() {
  const x = 14, w = 156; let y = 122;   // start below the P / LAP / BEST / sectors / track-name block (ends ~y106)
  const row = (label, frac, col, valTxt, glow) => {
    ctx.textAlign = 'left'; ctx.fillStyle = '#9fb0cf'; ctx.font = '600 10px system-ui, sans-serif'; ctx.fillText(label, x, y - 2);
    ctx.textAlign = 'right'; ctx.fillStyle = '#7f8ba6'; ctx.fillText(valTxt, x + w, y - 2); ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(120,135,165,.22)'; rrectP(x, y, w, 7, 3); ctx.fill();
    if (glow) { ctx.globalAlpha = 0.35; ctx.fillStyle = col; rrectP(x, y, w, 7, 3); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.fillStyle = col; rrectP(x, y, w * clamp(frac, 0, 1), 7, 3); ctx.fill();
    y += 24;
  };
  row('ERS', game.car.ers, game.car.ersOn ? '#7af0ff' : '#3aa6d6', Math.round(game.car.ers * 100) + '%', game.car.ersOn);
  row(tr('fuel'), game.car.fuel, game.car.fuel < 0.12 ? '#ff5a5f' : '#9be88a', Math.round(game.car.fuel * 100) + '%', false);
  // tyre: compound chip + remaining-life bar + temperature
  const comp = COMPOUNDS[game.car.tyre.compound], tw = game.car.tyre;
  ctx.textAlign = 'left'; ctx.fillStyle = '#9fb0cf'; ctx.font = '600 10px system-ui, sans-serif'; ctx.fillText(tr('tyre'), x, y - 2);
  const dT = Math.abs(tw.temp - comp.opt), tcol = dT < 12 ? '#9be88a' : dT < 28 ? '#ffd24a' : '#ff5a5f';
  ctx.textAlign = 'right'; ctx.fillStyle = tcol; ctx.fillText(Math.round(tw.temp) + '°C', x + w, y - 2); ctx.textAlign = 'left';
  ctx.fillStyle = comp.col; ctx.beginPath(); ctx.arc(x + 7, y + 3, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#10131a'; ctx.font = '800 9px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(comp.key, x + 7, y + 6.5); ctx.textAlign = 'left';
  const wx = x + 20, ww = w - 20, life = 1 - tw.wear, lcol = life > 0.5 ? '#9be88a' : life > 0.2 ? '#ffd24a' : '#ff5a5f';
  ctx.fillStyle = 'rgba(120,135,165,.22)'; rrectP(wx, y, ww, 7, 3); ctx.fill();
  ctx.fillStyle = lcol; rrectP(wx, y, ww * clamp(life, 0, 1), 7, 3); ctx.fill();
  y += 22;
  // DRS pill (green when open) + the compound armed for the next pit stop (cycled with T)
  ctx.fillStyle = game.car.drs ? '#37d27a' : 'rgba(120,135,165,.18)'; rrectP(x, y, 46, 15, 4); ctx.fill();
  ctx.fillStyle = game.car.drs ? '#06210f' : '#8595b2'; ctx.font = '800 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('DRS', x + 23, y + 11); ctx.textAlign = 'left';
  const nc = COMPOUNDS[game.pit.next];
  ctx.fillStyle = 'rgba(120,135,165,.18)'; rrectP(x + 52, y, 74, 15, 4); ctx.fill();
  ctx.fillStyle = '#8595b2'; ctx.font = '700 9px system-ui, sans-serif'; ctx.fillText(tr('pitTyre'), x + 58, y + 11);
  ctx.fillStyle = nc.col; ctx.beginPath(); ctx.arc(x + 112, y + 7.5, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#10131a'; ctx.font = '800 8px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(nc.key, x + 112, y + 10.5); ctx.textAlign = 'left';
}
/**
 * `top`: room left above the info block for the logo and the big lap time; `scale`: size of the block;
 * `dash`, `logo`: draw the instrument panel / the sponsor decal (the 3D cockpit has its own).
 */
const FULL = { top: 0, scale: 1, dash: true, logo: true };
export function drawHud({ top, scale, dash, logo } = FULL) {
  ctx.save(); ctx.translate(0, top); ctx.scale(scale, scale);
  // top-left: lap count + best lap (the live lap time lives on the dash)
  ctx.textAlign = 'left';
  if (game.state.qualifying) {                                    // quali: position is meaningless — show the session state
    ctx.fillStyle = '#ffd24a'; ctx.font = '800 16px system-ui, sans-serif'; ctx.fillText(tr('qSession'), 16, 30);
    ctx.fillStyle = '#9fb0cf'; ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(game.car.lap < 1 ? tr('outLap') : tr('lapN', Math.min(game.car.lap, 2) + ' / 2'), 16, 50);
    ctx.fillStyle = '#6f80a0'; ctx.font = '600 12px system-ui, sans-serif'; ctx.fillText(tr('best', fmt(game.car.qBest)), 16, 70);
  } else {
    ctx.fillStyle = '#eaf0ff'; ctx.font = '800 16px system-ui, sans-serif'; ctx.fillText('P' + game.position + ' / ' + game.allCars.length, 16, 30);
    ctx.fillStyle = '#9fb0cf'; ctx.font = '600 12px system-ui, sans-serif'; ctx.fillText(tr('lapN', Math.max(1, game.car.lap) + (game.track.laps ? ' / ' + game.track.laps : '')), 16, 50);
    ctx.fillStyle = '#6f80a0'; ctx.font = '600 12px system-ui, sans-serif'; ctx.fillText(tr('best', fmt(game.best)), 16, 70);
  }
  // sector splits: this lap's completed sectors, green when they're the session best
  ctx.font = '600 11px system-ui, sans-serif';
  for (let k = 0; k < 3; k++) {
    const t = game.sectors.times[k], isBest = t && game.sectors.best[k] && t <= game.sectors.best[k] + 1;
    ctx.fillStyle = t ? (isBest ? '#46e0a0' : '#9fb0cf') : '#4a5878';
    ctx.fillText('S' + (k + 1) + ' ' + (t ? (t / 1000).toFixed(2) : '--.-'), 16 + k * 58, 88);
  }
  // split-delta popup for ~2.5 s after each sector crossing
  if (game.sectors.flash && game.clock.now - game.sectors.flash.t < 2500 && game.sectors.flash.delta) {
    const d = game.sectors.flash.delta / 1000;
    ctx.fillStyle = d <= 0 ? '#46e0a0' : '#ff5a5f'; ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText((d <= 0 ? '' : '+') + d.toFixed(2), 16 + 3 * 58, 88);
  }
  ctx.fillStyle = '#5a6a88'; ctx.font = '600 11px system-ui, sans-serif'; ctx.fillText('🏁 ' + titleOf(game.track), 16, 106);
  drawTelemetry(); ctx.restore();
  if (dash) drawDash(top > 0);
  if (logo) drawLogo();
  drawMinimap();
  // pit-lane UI: limiter banner while in the lane, wrench countdown while being serviced
  if (game.pit.stop > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6,9,15,.55)'; rrectP(view.W / 2 - 110, view.H * 0.24, 220, 64, 14); ctx.fill();
    ctx.fillStyle = '#ffd24a'; ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText('🔧 ' + Math.max(0, game.pit.stop).toFixed(1), view.W / 2, view.H * 0.24 + 42);
    ctx.textAlign = 'left';
  } else if (game.pit.inLane) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,210,74,.92)'; rrectP(view.W / 2 - 92, 14, 184, 26, 8); ctx.fill();
    ctx.fillStyle = '#14171d'; ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(tr('pitLimit'), view.W / 2, 32);
    ctx.textAlign = 'left';
  }
}
// sponsor decal on the dark cockpit, just left of the instrument binnacle. Sized to the gap
// between the binnacle and the bottom-left steering buttons, so it scales down on narrow
// phones and shows large on a notebook; hidden entirely if there's genuinely no room.
function drawLogo() {
  if (!logoReady || !lastDash) return;
  const { x0, y0, ph } = lastDash;
  const leftX = 190;                             // just right of the bottom-left ◀▶ steering buttons
  // keep the logo clear of the steering wheel: find the wheel's left edge at the logo's height
  const R = view.H * 0.40, cyW = view.H + R * 0.42, yMid = y0 + ph * 0.5, dyc = cyW - yMid;
  const wheelLeft = dyc < R ? view.W / 2 - Math.sqrt(R * R - dyc * dyc) : view.W / 2;
  const rightLimit = Math.min(x0 - 14, wheelLeft - 12);   // clear the binnacle AND the wheel rim
  const avail = rightLimit - leftX;
  if (avail < 64) return;                        // no usable room -> skip cleanly
  const w = Math.min(avail, 200 * (view.H / 600)), h = w * (236 / 1004);
  const y = y0 + (ph - h) / 2;
  ctx.save(); ctx.globalAlpha = 0.95; ctx.drawImage(logoImg, leftX, y, w, h); ctx.restore();
}
function drawMinimap() {
  const pad = 14, size = Math.min(132, view.W - 196 - pad), x0 = view.W - size - pad, y0 = pad;
  const tw = game.track.maxx - game.track.minx, th = game.track.maxy - game.track.miny;
  const sc = (size - 16) / Math.max(tw, th);
  ctx.fillStyle = 'rgba(12,16,26,.55)'; rrectP(x0, y0, size, size, 14); ctx.fill();
  const mx = x0 + (size - tw * sc) / 2, my = y0 + (size - th * sc) / 2;
  const TX = p => mx + (p.x - game.track.minx) * sc, TY = p => my + (p.y - game.track.miny) * sc;
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath();
  const pts = game.track.pts; for (let i = 0; i <= pts.length; i++) { const p = pts[i % pts.length]; i ? ctx.lineTo(TX(p), TY(p)) : ctx.moveTo(TX(p), TY(p)); } ctx.stroke();
  // start/finish dot
  ctx.fillStyle = '#46e0a0'; ctx.beginPath(); ctx.arc(TX(pts[0]), TY(pts[0]), 3, 0, 7); ctx.fill();
  // rivals first, then the player on top (bigger, outlined)
  for (const c of game.aiCars) { ctx.fillStyle = c.col; ctx.beginPath(); ctx.arc(mx + (c.x - game.track.minx) * sc, my + (c.y - game.track.miny) * sc, 3, 0, 7); ctx.fill(); }
  ctx.fillStyle = game.car.col; ctx.beginPath(); ctx.arc(mx + (game.car.x - game.track.minx) * sc, my + (game.car.y - game.track.miny) * sc, 4.4, 0, 7); ctx.fill();
  ctx.strokeStyle = '#0a0e16'; ctx.lineWidth = 1.5; ctx.stroke();
}
