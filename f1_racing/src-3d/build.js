const fs = require('fs'), D = __dirname + '/base/', REL = process.argv[2] === 'release';   // base/ = the 2D game this build starts from; 'release' writes index.html
let s = fs.readFileSync(D + 'index-2d.html', 'utf8').replace(/\r\n/g, '\n');
const rep = (a, b, all) => { const n = s.split(a).length - 1; if (!n || (n > 1 && !all)) throw Error('patch ' + n + ': ' + a.slice(0, 60)); s = s.split(a).join(b); };
// Real circuits: centrelines and measured heights given point by point. Only one made-up circuit is kept, for practice.
const RC = JSON.parse(fs.readFileSync(D + 'circuits.json', 'utf8')), INFO = { Spa: ['Spa', '比利時 Belgium'], Sepang: ['Sepang', '馬來西亞 Malaysia'], Monza: ['Monza', '義大利 Italy'], Silverstone: ['Silverstone', '英國 Great Britain'], Monaco: ['Monaco', '蔚藍海岸 Riviera'] };
{ const i = s.indexOf("  { name: 'Velocity'"), j = s.indexOf('\n];\n', i); if (i < 0 || j < 0) throw Error('track list'); s = s.slice(0, i) + Object.entries(INFO).map(([k, [n, t]]) => `  { name: '${n}', laps: 2, blurb: '${t}', open: true, h: ${JSON.stringify(RC[k].h)},\n    line: ${JSON.stringify(RC[k].line)} },`).join('\n') + s.slice(j); }
rep("blurb: '混合彎道 · 入門'", "blurb: '虛構練習 Practice'");
// every circuit is shown as English + Chinese; `name` stays the internal key for saves and scenery
rep("let trackIndex = ", "const TITLES = { 'Apex GP': 'Apex GP 頂點', Spa: 'Spa 斯帕', Sepang: 'Sepang 雪邦', Monza: 'Monza 蒙札', Silverstone: 'Silverstone 銀石', Monaco: 'Monaco 摩納哥' }, titleOf = t => TITLES[t.name] || t.name;\nlet trackIndex = ");
rep("fillText(track.name + ' · ", "fillText(titleOf(track) + ' · ", true);
rep("(track.name || '')", "titleOf(track)"); rep('${TRACKS[r].name}</span>', '${titleOf(TRACKS[r])}</span>'); rep('${t.name}<small>', '${titleOf(t)}<small>');
rep("let trackIndex = +(localStorage.getItem('apexgp-track') ?? 1);   // default circuit: Velocity (index 1)", "let trackIndex = Math.min(TRACKS.length - 1, +(localStorage.getItem('apexgp-track') ?? 0) || 0);");
rep("loadTrack(+(localStorage.getItem('apexgp-track') ?? 1));", "loadTrack(trackIndex);");
rep("'apexgp-best:' + TRACKS[i].name", "'apexgp-best:' + TRACKS[i].name + (TRACKS[i].line ? ':real' : '')");   // lap records of the old, shorter versions no longer apply
rep("  const cp = def.control, n = cp.length, raw = [], SUB = 26;", "  const cp = def.control || [], n = cp.length, raw = [], SUB = 26;\n  if (def.line) for (let i = 0; i < def.line.length; i += 2) raw.push({ x: def.line[i], y: def.line[i + 1] });");
rep("localStorage.getItem('apexgp-track') ?? 0", "localStorage.getItem('apexgp-track6') ?? [0, 0, 0, 3, 4, 1, 5][localStorage.getItem('apexgp-track') ?? 0]"); rep("localStorage.setItem('apexgp-track',", "localStorage.setItem('apexgp-track6',");   // last pick, carried over from the former track order
rep("'apexgp-champ'", "'apexgp-champ6'", true);   // a season saved with the former seven-track calendar can't be resumed on this one
rep("      if (Math.random() < 0.40) {", "      if (!track.def.open && Math.random() < 0.40) {");
rep("  for (const side of [-1, 1]) {\n    for (let k = 0; k < 4; k++) {", "  for (const side of track.def.open ? [] : [-1, 1]) {\n    for (let k = 0; k < 4; k++) {");
if (!REL) {
rep("'apexgp-", "'apexgp3d-", true);                        // separate saves from the shipped game
rep("('apexgp3d-rivals') ?? 5)", "('apexgp3d-rivals') ?? 1)");
rep("('apexgp3d-quali') ?? 'on')", "('apexgp3d-quali') ?? 'off')");
rep('<title>Apex GP — Racing Sim</title>', '<title>Apex GP 3D 試作版</title>');
rep('<h1>Apex GP</h1>', '<h1>Apex GP 3D</h1>');
}
rep('<button id="bPause">', '<button id="bView">🎥 視角 View</button>\n    <button id="bPause">');
rep('        <span><kbd>R</kbd>', '        <span><kbd>V</kbd> 切換視角 View</span>\n        <span><kbd>R</kbd>');
rep('第一人稱賽車模擬 First-person racing sim', '第一人稱 3D 賽車模擬 First-person 3D racing sim');
rep("window.devicePixelRatio || 1, 2)", "window.devicePixelRatio || 1, 1.25)");
// when frames are slow, take more physics steps instead of running the race in slow motion
rep("dt = Math.min(dt, 0.033);", "dt = Math.min(dt, 0.12);");
rep("  car.steer += (steerTarget - car.steer) * Math.min(1, dt * 6);", "  // real-scale corners are long and fast: at speed a key press asks for a little less lock, so holding a line does not turn into a zigzag\n  const fast = !car.ai && track.def.line ? clamp((speed - 22) / 38, 0, 1) : 0, SF = window.SF || .25;\n  car.steer += (steerTarget * (1 - SF * fast) - car.steer) * Math.min(1, dt * 6);");
rep("  track.scenery = buildScenery(pts, N);", "  track.scenery = buildScenery(pts, N);\n  if (def.line) track.scenery = track.scenery.filter(o => o.t !== 'board' && !(o.t === 'tyres' && track.name === 'Monaco'));\n  if (def.line && window.sideLim) for (const o of track.scenery) if (o.t === 'tyres') { const p = pts[o.seg], sd = p.curv > 0 ? -1 : 1, l = sideLim(track, o.seg, sd) + 2.1, x = p.x + p.nx * sd * l, y = p.y + p.ny * sd * l; o.cc = null; if (pts.every(q => Math.hypot(q.x - x, q.y - y) > l - 1.5)) { o.x = x; o.y = y; } else o.gone = true; }   // tyre stacks back up the barrier; the barrier does the stopping\n  track.scenery = track.scenery.filter(o => !o.gone);\n  // real circuits have boards on the barriers instead");
// rivals steer in proportion to how far they point off line, instead of full left / full right
rep("  if (da > 0.03) o.right = 1; else if (da < -0.03) o.left = 1;", "  { const K = window.AK || [9, .22], u = clamp(da * K[0] - c.av * K[1], -1, 1); if (u > .02) o.right = u; else if (u < -.02) o.left = -u; }");
// barriers: the whole car stays inside (nose included); it slides along and its nose follows the wall
rep("LIMIT = HALF_W + 12;", "WALL = (window.sideLim ? sideLim(track, car.nearIdx, lim.lat > 0 ? 1 : -1) : HALF_W + 12) + 1.2, hdg = Math.atan2(lim.p.uy, lim.p.ux) - car.a, LIMIT = WALL - .1 - .95 * Math.abs(Math.cos(hdg)) - 2.6 * Math.abs(Math.sin(hdg));");
rep("  if (Math.abs(lim.lat) > LIMIT) {", "  if (!car.ai && Math.abs(lim.lat) > LIMIT && !car._recovering) {\n    const sg = lim.lat > 0 ? 1 : -1, lp = lim.p, back = (Math.abs(lim.lat) - LIMIT) * Math.min(1, dt * 30); car.x -= lp.nx * sg * back; car.y -= lp.ny * sg * back;\n    const vn = (car.vx * lp.nx + car.vy * lp.ny) * sg; if (vn > 0) { car.vx -= vn * lp.nx * sg; car.vy -= vn * lp.ny * sg; const rub = clamp(vn * .02 - .01, 0, .16); car.vx *= 1 - rub; car.vy *= 1 - rub; if (vn > 5) shake = Math.max(shake, Math.min(4.5, vn * .3)); }\n    let da = hdg + (Math.cos(hdg) < -.3 ? Math.PI : 0); da = Math.atan2(Math.sin(da), Math.cos(da)); if ((Math.cos(car.a) * lp.nx + Math.sin(car.a) * lp.ny) * sg > 0) { car.a += da * Math.min(1, dt * 5); car.av *= 1 - Math.min(1, dt * 5); }\n  } else if (car.ai && Math.abs(lim.lat) > LIMIT) {");
// the marshal only steps in for a player who is on the throttle and going nowhere, never while driving across grass
rep("  if (car._offT > 5.0 || car._stallT > 5.0) car._recovering = true;", "  if (!car.ai) { const stuck = car.throttle > .5 && Math.hypot(car.vx, car.vy) < 2.5 && !car._pitStop; car._pin = stuck ? (car._pin || 0) + dt : 0; { const c = car; c._wt = car.throttle > .5 && !car._pitStop && Math.hypot(car.x - (c._wx ?? 1e9), car.y - (c._wy ?? 1e9)) < 7 ? (c._wt || 0) + dt : 0; if (!c._wt) { c._wx = car.x; c._wy = car.y; } } if (car._pin > 1.3 || car._wt > 2.5) { car._recovering = true; car._pin = car._wt = 0; } }\n  else if (car._offT > 5.0 || car._stallT > 5.0) car._recovering = true;");
rep("  if (lim.surf === 'grass' && Math.hypot(car.vx, car.vy) < 7 &&", "  if (car.ai && lim.surf === 'grass' && Math.hypot(car.vx, car.vy) < 7 &&");
rep("  if (surf.surf === 'grass') { gripT", "  if (!car.ai && surf.surf === 'grass') { gripT = .72; resT = 2.6; drvT = .8; }   // slow enough to punish, easy enough to drive out of\n  else if (surf.surf === 'grass') { gripT");
rep("  const grip = (MAX_GRIP + speed * speed * 0.00018) * gripMul * tyreGrip;", "  const slow = track.def.line ? clamp((30 - speed) / 13, 0, 1) : 0, grip = (MAX_GRIP * (1 + (window.GB ?? .3) * slow) + speed * speed * 0.00018) * gripMul * tyreGrip;   // real hairpins are tight: at low speed the front bites harder and the car is freer to rotate");
rep("  let flatF = clamp(CA_F * slipF,", "  let flatF = clamp(CA_F * (1 + (window.FB ?? .4) * slow) * slipF,");
rep("  car.av *= (1 - Math.min(0.92, dt * 3.0));", "  car.av *= (1 - Math.min(0.92, dt * (3.0 - (window.YD ?? 2) * slow)));");
rep("        c.vx *= 0.78; c.vy *= 0.78; c.av *= 0.6; ", "        const rub = c.ai ? .22 : clamp(-vn * .02 - .01, 0, .22); c.vx *= 1 - rub; c.vy *= 1 - rub; c.av *= 1 - rub * 1.8; ");
rep("  if (lim.surf === 'pit' || (car._pitState && inPitZone)) {", "  if ((lim.surf === 'pit' && car.ai) || (car._pitState && inPitZone)) {");
rep("const sub = 2;", "const sub = Math.max(2, Math.ceil(dt / 0.0167 - 0.05));");
// graphics settings fold away next to the controls; the speed-test box stays outside so folding never hides a running test
rep('      </details>\n    </div>', '      </details>\n      <details id="gfxMore">\n        <summary>⚙️ 畫質設定 Graphics</summary>\n        <div id="gfxPick"></div>\n        <p class="keys" id="gfxInfo"></p>\n        <p class="keys"><button class="tchip" id="gfxRun" type="button">⏱ 測速（約 15 秒）</button></p>\n      </details>\n    </div>\n    <p class="keys" id="gfxTest"></p>');
rep('#qualiPick, #modePick, #champBar {', '#qualiPick, #gfxPick, #modePick, #champBar {'); rep('#qualiPick .picklabel,', '#qualiPick .picklabel, #gfxPick .picklabel,');
rep('</style>', '  #bar button, #overlay { backdrop-filter: none !important; }\n  #overlay #gfxTest { position: fixed; left: 50%; top: 12px; transform: translateX(-50%); width: min(620px, 92vw); margin: 0; padding: 14px 18px; border-radius: 12px; background: #0b0f18; border: 1px solid #46e0a0; color: #eaf0ff; font-size: 15px; line-height: 1.8; z-index: 9; box-sizing: border-box; }\n  #overlay #gfxTest:empty { display: none; }\n  @media (min-width: 900px) { #overlay { gap: 11px; padding: 14px; } #overlay p { max-width: 860px; } #trackPick { max-width: 1000px; } }\n  @media (hover: hover) and (pointer: fine) { #pad { display: none; } }\n</style>');
rep("logoImg.src = 'Nankang.png'", "logoImg.src = 'data:image/png;base64," + fs.readFileSync(__dirname + '/../Nankang.png').toString('base64') + "'");
// lap time and sponsor logo live in the top-left block on large screens
rep("function drawHud() {\n", "function drawHud() {\n  ctx.save(); ctx.translate(0, window.hudTop ? hudTop() : 0);\n");
rep("  drawTelemetry();\n  drawDash();", "  drawTelemetry(); ctx.restore();\n  drawDash();");
rep("ctx.fillText(gear === 0 ? 'N' : gear, x0 + pw * 0.18, baseY);", "const big = window.hudTop && hudTop() > 0, gx = x0 + pw * (big ? 0.28 : 0.18), sx = big ? x0 + pw * 0.64 : cxp;\n  ctx.fillText(gear === 0 ? 'N' : gear, gx, baseY);");
rep("ctx.fillText('GEAR 檔', x0 + pw * 0.18,", "ctx.fillText('GEAR 檔', gx,");
rep("ctx.fillText(kmh, cxp, baseY + 3);", "ctx.fillText(kmh, sx, baseY + 3);"); rep("ctx.fillText('KM/H', cxp,", "ctx.fillText('KM/H', sx,");
rep("  ctx.fillStyle = '#eef2fb'; ctx.font = '700 18px system-ui, sans-serif'; ctx.fillText(fmt(lapNow)", "  if (big) return;\n  ctx.fillStyle = '#eef2fb'; ctx.font = '700 18px system-ui, sans-serif'; ctx.fillText(fmt(lapNow)");
const js = require('esbuild').buildSync({ entryPoints: [__dirname + '/src/main.js'], bundle: true, minify: true, format: 'iife', legalComments: 'none', write: false }).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
s = s.replace(/<\/script>\s*<\/body>/, () => '</script>\n<script>\n/* 3D renderer (generated code). Bundles three.js r' + JSON.parse(fs.readFileSync(__dirname+'/node_modules/three/package.json','utf8')).version.split('.')[1] + ' (MIT, https://threejs.org). */\n' + js + '</script>\n</body>');
fs.writeFileSync(__dirname + (REL ? '/../index.html' : '/../apex3d_proto.html'), s); console.log(s.length);
