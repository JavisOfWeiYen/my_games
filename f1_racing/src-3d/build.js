const fs = require('fs'), D = __dirname + '/base/', REL = process.argv[2] === 'release';   // base/ = the 2D game this build starts from; 'release' writes index.html
let s = fs.readFileSync(D + 'index-2d.html', 'utf8').replace(/\r\n/g, '\n');
const rep = (a, b, all) => { const n = s.split(a).length - 1; if (!n || (n > 1 && !all)) throw Error('patch ' + n + ': ' + a.slice(0, 60)); s = s.split(a).join(b); };
if (!REL) {
rep("'apexgp-", "'apexgp3d-", true);                        // separate saves from the shipped game
rep("('apexgp3d-rivals') ?? 5)", "('apexgp3d-rivals') ?? 1)");
rep("('apexgp3d-quali') ?? 'on')", "('apexgp3d-quali') ?? 'off')");
rep('<title>Apex GP — Racing Sim</title>', '<title>Apex GP 3D 試作版</title>');
rep('<h1>Apex GP</h1>', '<h1>Apex GP 3D</h1>');
}
rep('<button id="bPause">', '<button id="bView">🎥 視角 View</button>\n    <button id="bPause">');
rep(' · R reset · P pause<br>', ' · <b>V 切換視角 view</b> · R reset · P pause<br>');
rep("window.devicePixelRatio || 1, 2)", "window.devicePixelRatio || 1, 1.25)");
// when frames are slow, take more physics steps instead of running the race in slow motion
rep("dt = Math.min(dt, 0.033);", "dt = Math.min(dt, 0.12);");
rep("const sub = 2;", "const sub = Math.max(2, Math.ceil(dt / 0.0167 - 0.05));");
rep('    <button id="ovBtn">', '    <div id="gfxPick"></div>\n    <button id="ovBtn">');
rep("    <div class=\"links\">", "    <p class=\"keys\" id=\"gfxInfo\"></p>\n    <p class=\"keys\"><button class=\"tchip\" id=\"gfxRun\" type=\"button\">⏱ 測速（約 15 秒）</button></p>\n    <p class=\"keys\" id=\"gfxTest\" ></p>\n    <div class=\"links\">");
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
