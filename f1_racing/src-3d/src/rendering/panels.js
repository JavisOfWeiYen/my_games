// Start lights and the result tables, by both renderers.
import { ctx, view } from './view.js';
import { titleOf, tr } from '../ui/i18n.js';
import { fmt, rrectP } from './hud.js';
import { game } from '../app.js';
import { $ } from '../ui/dom.js';
import { TRACKS } from '../tracks/circuits.js';

export function drawStartLights() {
  const num = Math.max(1, Math.ceil(game.countdown - 0.2));   // 3.2..0.2 -> 3, 2, 1
  ctx.fillStyle = 'rgba(6,9,15,.32)'; ctx.fillRect(0, 0, view.W, view.H);
  const cx = view.W / 2, cy = view.H * 0.32, R = Math.min(view.W, view.H) * 0.052;
  for (let i = 0; i < 3; i++) {
    const lit = i < num, lx = cx + (i - 1) * R * 2.6;
    ctx.fillStyle = lit ? '#ff3b30' : 'rgba(120,40,40,.35)';
    ctx.beginPath(); ctx.arc(lx, cy - R * 1.7, R, 0, 7); ctx.fill();
    if (lit) { ctx.globalAlpha = .4; ctx.beginPath(); ctx.arc(lx, cy - R * 1.7, R * 1.5, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = num === 1 ? '#ffd24a' : '#ff5a5f';
  ctx.font = '900 ' + Math.round(R * 3.4) + 'px system-ui, sans-serif';
  ctx.fillText(num, cx, cy + R * 1.4);
  // "GET READY" on a dark pill so it stays readable over the bright chequer/checker zone
  ctx.font = '700 ' + Math.round(R * 0.6) + 'px system-ui, sans-serif';
  const gw = ctx.measureText(tr('ready')).width;
  ctx.fillStyle = 'rgba(6,9,15,.78)';
  rrectP(cx - gw / 2 - R * 0.5, cy + R * 2.75, gw + R, R * 0.95, R * 0.24); ctx.fill();
  ctx.fillStyle = '#ffd24a';
  ctx.fillText(tr('ready'), cx, cy + R * 3.24);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
}
export function drawGo() {
  ctx.globalAlpha = Math.min(1, game.goFlash * 1.8);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#46e0a0'; ctx.font = '900 ' + Math.round(Math.min(view.W, view.H) * 0.16) + 'px system-ui, sans-serif';
  ctx.fillText('GO!', view.W / 2, view.H * 0.32);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.globalAlpha = 1;
}
// Result tables shrink to fit short screens (panelK, from the height the last frame needed). panelHint ends the table:
// the "press Enter" line, or on touch screens the button #bNext in its place.
let panelK = 1;
function panelFit() { ctx.save(); ctx.translate(view.W / 2 * (1 - panelK), 0); ctx.scale(panelK, panelK); }
function panelHint(key, y) {
  const side = view.touch && view.H < 520, b = $('#bNext');
  if (!view.touch) ctx.fillText(tr(key), view.W / 2, y);
  ctx.restore();
  panelK = Math.min(1, (view.H - 8) / (y + (view.touch ? side ? -12 : 40 : 4)), side ? (view.W - 220) / 460 : 1);
  const label = tr(key + '_b'), top = Math.round((y - 8) * panelK) + 'px';
  if (b.textContent !== label) b.textContent = label;
  if (b.style.top !== top) b.style.top = top;
}
export function drawResults() {
  ctx.fillStyle = 'rgba(6,9,15,.80)'; ctx.fillRect(0, 0, view.W, view.H); panelFit();
  const cx = view.W / 2; let y = Math.max(60, view.H * 0.16);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf0ff'; ctx.font = '900 32px system-ui, sans-serif'; ctx.fillText(tr('finish'), cx, y);
  ctx.fillStyle = '#9fb0cf'; ctx.font = '600 14px system-ui, sans-serif'; ctx.fillText(titleOf(game.track) + ' · ' + tr('laps', game.track.laps), cx, y + 24);
  y += 58;
  const rowH = 40, w = Math.min(440, view.W * 0.86), x0 = cx - w / 2;
  (game.standings || []).forEach((c, i) => {
    const isP = c === game.car;
    ctx.fillStyle = isP ? 'rgba(70,224,160,.18)' : 'rgba(20,26,40,.65)'; rrectP(x0, y, w, rowH - 6, 9); ctx.fill();
    if (isP) { ctx.strokeStyle = '#46e0a0'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.fillStyle = i === 0 ? '#ffd24a' : '#eaf0ff'; ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText('P' + (i + 1), x0 + 16, y + 24);
    ctx.fillStyle = c.col; ctx.beginPath(); ctx.arc(x0 + 64, y + 17, 7, 0, 7); ctx.fill();
    ctx.fillStyle = isP ? '#46e0a0' : '#dbe3f2'; ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(isP ? tr('you') : c.name, x0 + 80, y + 23);
    y += rowH;
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#9fb0cf'; ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(tr('bestLap', fmt(game.best)), cx, y + 18);
  ctx.fillStyle = '#7f8ba6'; ctx.font = '600 13px system-ui, sans-serif';
  panelHint('again', y + 42);
  ctx.textAlign = 'left';
}
// championship results panel: this round's finishing order + points gained, then the cumulative
// championship table (player row highlighted). Enter goes to the next round (see advanceChamp).
export function drawChampResults() {
  ctx.fillStyle = 'rgba(6,9,15,.86)'; ctx.fillRect(0, 0, view.W, view.H); panelFit();
  const cx = view.W / 2; let y = Math.max(view.touch && view.H >= 520 ? 80 : 66, view.H * 0.1);   // clear the top button bar
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf0ff'; ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText(tr('roundDone', game.champ.round + '/' + TRACKS.length), cx, y);   // champ.round = the round just completed
  ctx.fillStyle = '#9fb0cf'; ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(titleOf(game.track) + ' · ' + tr('roundPts'), cx, y + 20);
  y += 42;
  const w = Math.min(460, view.W * 0.9), x0 = cx - w / 2;
  const n = (game.standings || []).length;
  const rh = Math.min(30, Math.max(19, (view.H * 0.32) / Math.max(1, n)));
  (game.standings || []).forEach((c, i) => {
    const isP = c === game.car, gain = game.champ.gain[c.name] || 0;
    ctx.fillStyle = isP ? 'rgba(70,224,160,.18)' : 'rgba(20,26,40,.6)'; rrectP(x0, y, w, rh - 5, 7); ctx.fill();
    if (isP) { ctx.strokeStyle = '#46e0a0'; ctx.lineWidth = 1.4; ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.fillStyle = i === 0 ? '#ffd24a' : '#eaf0ff'; ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText('P' + (i + 1), x0 + 12, y + rh / 2 + 2);
    ctx.fillStyle = c.col; ctx.beginPath(); ctx.arc(x0 + 50, y + rh / 2 - 2, 5, 0, 7); ctx.fill();
    ctx.fillStyle = isP ? '#46e0a0' : '#dbe3f2'; ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(isP ? tr('you') : c.name, x0 + 62, y + rh / 2 + 2);
    ctx.textAlign = 'right'; ctx.fillStyle = gain ? '#ffd24a' : '#6f80a0'; ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(gain ? ('+' + gain) : '—', x0 + w - 12, y + rh / 2 + 2);
    y += rh;
  });
  y += 16;
  ctx.textAlign = 'center'; ctx.fillStyle = '#9fb0cf'; ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(tr('table'), cx, y); y += 18;
  const table = game.champTable;
  const rh2 = Math.min(26, Math.max(17, (view.H * 0.28) / Math.max(1, table.length)));
  table.forEach((r, i) => {
    ctx.fillStyle = r.isP ? 'rgba(70,224,160,.18)' : 'rgba(20,26,40,.6)'; rrectP(x0, y, w, rh2 - 4, 6); ctx.fill();
    if (r.isP) { ctx.strokeStyle = '#46e0a0'; ctx.lineWidth = 1.3; ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.fillStyle = i === 0 ? '#ffd24a' : '#eaf0ff'; ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText((i + 1) + '.', x0 + 12, y + rh2 / 2 + 2);
    ctx.fillStyle = r.col; ctx.beginPath(); ctx.arc(x0 + 42, y + rh2 / 2 - 2, 5, 0, 7); ctx.fill();
    ctx.fillStyle = r.isP ? '#46e0a0' : '#dbe3f2'; ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(r.isP ? tr('you') : r.name, x0 + 54, y + rh2 / 2 + 2);
    ctx.textAlign = 'right'; ctx.fillStyle = i === 0 ? '#ffd24a' : '#cdd6ea'; ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText(tr('pts', r.pts), x0 + w - 12, y + rh2 / 2 + 2);
    y += rh2;
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#7f8ba6'; ctx.font = '600 12px system-ui, sans-serif';
  const nextTxt = (game.champ.round >= TRACKS.length) ? 'toChampion' : 'toNext';
  panelHint(nextTxt, y + 20);
  ctx.textAlign = 'left';
}
// end-of-season champion celebration: the champion up top, then the final championship table.
export function drawChampScreen() {
  ctx.fillStyle = 'rgba(6,9,15,.9)'; ctx.fillRect(0, 0, view.W, view.H); panelFit();
  const cx = view.W / 2; let y = Math.max(64, view.H * 0.14);
  const table = game.champTable, champion = table[0];
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd24a'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(tr('champion'), cx, y); y += 40;
  ctx.fillStyle = champion.col; ctx.beginPath(); ctx.arc(cx, y - 2, 12, 0, 7); ctx.fill(); y += 30;
  ctx.fillStyle = '#eaf0ff'; ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText(champion.isP ? tr('you') : champion.name, cx, y); y += 22;
  ctx.fillStyle = '#9fb0cf'; ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(tr('pts', champion.pts) + ' · ' + tr('season', TRACKS.length), cx, y); y += 32;
  const w = Math.min(440, view.W * 0.86), x0 = cx - w / 2;
  const rh = Math.min(32, Math.max(20, (view.H * 0.44) / Math.max(1, table.length)));
  table.forEach((r, i) => {
    ctx.fillStyle = r.isP ? 'rgba(70,224,160,.18)' : 'rgba(20,26,40,.6)'; rrectP(x0, y, w, rh - 5, 7); ctx.fill();
    if (r.isP) { ctx.strokeStyle = '#46e0a0'; ctx.lineWidth = 1.4; ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.fillStyle = i === 0 ? '#ffd24a' : '#eaf0ff'; ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText((i + 1) + '.', x0 + 14, y + rh / 2 + 2);
    ctx.fillStyle = r.col; ctx.beginPath(); ctx.arc(x0 + 48, y + rh / 2 - 2, 6, 0, 7); ctx.fill();
    ctx.fillStyle = r.isP ? '#46e0a0' : '#dbe3f2'; ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(r.isP ? tr('you') : r.name, x0 + 62, y + rh / 2 + 2);
    ctx.textAlign = 'right'; ctx.fillStyle = i === 0 ? '#ffd24a' : '#cdd6ea'; ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(tr('pts', r.pts), x0 + w - 14, y + rh / 2 + 2);
    y += rh;
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#7f8ba6'; ctx.font = '600 13px system-ui, sans-serif';
  panelHint('toMenu', y + 22);
  ctx.textAlign = 'left';
}
// qualifying classification panel: every car's best quali lap and the grid slot it earned.
export function drawQualiResults() {
  ctx.fillStyle = 'rgba(6,9,15,.80)'; ctx.fillRect(0, 0, view.W, view.H); panelFit();
  const cx = view.W / 2; let y = Math.max(view.touch && view.H >= 520 ? 82 : 56, view.H * 0.13);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf0ff'; ctx.font = '900 32px system-ui, sans-serif'; ctx.fillText(tr('qResult'), cx, y);
  ctx.fillStyle = '#9fb0cf'; ctx.font = '600 14px system-ui, sans-serif'; ctx.fillText(titleOf(game.track) + ' · ' + tr('grid'), cx, y + 24);
  y += 54;
  const rows = game.qualiClass || [], rowH = Math.min(36, Math.max(24, (view.H * 0.62) / Math.max(1, rows.length)));
  const w = Math.min(460, view.W * 0.88), x0 = cx - w / 2;
  const pole = rows.find(c => c.qBest) ? rows.find(c => c.qBest).qBest : 0;   // gap reference = pole time
  rows.forEach((c, i) => {
    const isP = c === game.car;
    ctx.fillStyle = isP ? 'rgba(70,224,160,.18)' : 'rgba(20,26,40,.65)'; rrectP(x0, y, w, rowH - 6, 8); ctx.fill();
    if (isP) { ctx.strokeStyle = '#46e0a0'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.fillStyle = i === 0 ? '#ffd24a' : '#eaf0ff'; ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText('P' + (i + 1), x0 + 14, y + rowH / 2 + 2);
    ctx.fillStyle = c.col; ctx.beginPath(); ctx.arc(x0 + 60, y + rowH / 2 - 3, 6, 0, 7); ctx.fill();
    ctx.fillStyle = isP ? '#46e0a0' : '#dbe3f2'; ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(isP ? tr('you') : c.name, x0 + 74, y + rowH / 2 + 2);
    // right-aligned: best quali lap, or a gap to pole, or "無時間 no time"
    ctx.textAlign = 'right'; ctx.font = '700 14px system-ui, sans-serif';
    if (c.qBest) {
      ctx.fillStyle = i === 0 ? '#ffd24a' : '#cdd6ea';
      const label = (i === 0 || !pole) ? fmt(c.qBest) : ('+' + ((c.qBest - pole) / 1000).toFixed(3));
      ctx.fillText(label, x0 + w - 14, y + rowH / 2 + 2);
    } else { ctx.fillStyle = '#6f80a0'; ctx.fillText(tr('noTime'), x0 + w - 14, y + rowH / 2 + 2); }
    y += rowH;
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#7f8ba6'; ctx.font = '600 13px system-ui, sans-serif';
  panelHint('toRace', y + 26);
  ctx.textAlign = 'left';
}
