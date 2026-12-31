/* global car, aiCars, allCars, track, W, H, dpr, ctx, view, perf, running, paused, countdown, goFlash, finished, champMode, champScreen, qualiClass, marks, smoke, shake, revInfo, fmt, lap, lapNow, COMPOUNDS, logoImg, input */
import { THREE, Q, noiseTexture, clamp01, lerp } from './util.js';
import { makeSky, sunDir, patchFog, setTheme, TH } from './sky.js';
import { buildWorld, setLeafSun } from './world.js';
import { limits } from './side.js';
window.sideLim = (track, i, s) => { const l = limits(track); return l ? l[s][i] : 21.5; };
import { initCarMats, setCarSky, buildCar, buildCockpit, glowTex } from './car.js';
// quality: a saved choice, else the tier measured on the last visit, else medium until measured below
const LV = ['low', 'mid', 'high'], store = k => { try { return localStorage.getItem('apexgp3d-' + k); } catch (e) { return null; } }, save = (k, v) => { try { localStorage.setItem('apexgp3d-' + k, v); } catch (e) {} };
const forced = new URLSearchParams(location.search).get('q'), choice = LV.includes(forced) ? forced : LV.includes(store('gfx')) ? store('gfx') : 'auto';
Q.level = choice !== 'auto' ? choice : LV.includes(store('gfx-auto3')) ? store('gfx-auto3') : 'mid';
const R3D = window.R3D = { ok: false, view: 'cockpit', auto: true, stats: {} };
try {
  const cv = document.createElement('canvas'); cv.id = 'gl'; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; view.parentNode.insertBefore(cv, view); view.style.position = 'relative';
  const rd = new THREE.WebGLRenderer({ canvas: cv, antialias: Q.level !== 'low', powerPreference: 'high-performance' });
  const dbg = rd.getContext().getExtension('WEBGL_debug_renderer_info'), gpu = String(dbg ? rd.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown').replace(/^ANGLE \((.*)\)$/, '$1'), software = /swiftshader|basic render|llvmpipe|software/i.test(gpu);
  if (software && choice === 'auto') Q.level = 'low';
  const HI = Q.level === 'high', LOW = Q.level === 'low', cap = HI ? 1.5 : LOW ? 1 : 1.25, FLOOR = .8; R3D.level = Q.level; R3D.gpu = gpu;
  rd.toneMapping = THREE.ACESFilmicToneMapping; rd.toneMappingExposure = 1.0; rd.shadowMap.enabled = HI; rd.shadowMap.type = THREE.PCFShadowMap;
  const sun = new THREE.Vector3(1, 0, 0); setLeafSun(sun); let sky = null;
  const scene = new THREE.Scene(), skyU = { value: null }, hemi = new THREE.HemisphereLight(); initCarMats(null); if (!HI) {   // sky goes last, so only the part not covered by anything is shaded
    const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { c: skyU }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww; gl_Position.z*=.999999; }', fragmentShader: 'varying vec3 d; uniform samplerCube c; void main(){ gl_FragColor=vec4(textureCube(c,d).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 8; scene.add(m); } scene.environmentIntensity = HI ? .85 : .5; if (!HI) scene.add(hemi); scene.fog = new THREE.FogExp2('#c9a07c', .00125);
  const cam = new THREE.PerspectiveCamera(62, 1, .06, 9000), light = new THREE.DirectionalLight('#ffd3a0', 4.2); light.castShadow = HI; const SM_ = HI ? 2048 : 1024; light.shadow.mapSize.set(SM_, SM_); light.shadow.normalBias = .025; light.shadow.bias = -.00006; const SR = HI ? 85 : 60; Object.assign(light.shadow.camera, { left: -SR, right: SR, top: SR, bottom: -SR, near: 1, far: 420 }); scene.add(light, light.target);
  const noise = noiseTexture(), time = { value: 0 };
  const logo = new THREE.Texture(logoImg); logo.colorSpace = THREE.SRGBColorSpace; const lr = () => { logo.needsUpdate = true; }; logoImg.complete && logoImg.naturalWidth ? lr() : logoImg.addEventListener('load', lr);
  let world = null, built = null; const cars = new Map(); let cockpit;
  // skid marks: ribbon between successive samples of the same tyre
  const MK = 1600, mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MK * 18), 3).setUsage(THREE.DynamicDrawUsage)); const skid = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: '#0b0b0d', transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: THREE.DoubleSide })); skid.frustumCulled = false; scene.add(skid); let lastMark = null;
  const puff = []; for (let i = 0; i < 170; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#cfd0d4', transparent: true, depthWrite: false })); s.visible = false; scene.add(s); puff.push(s); }
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  // each circuit has its own sun, sky, haze and light; the haze is compiled into the shaders, so cars recompile too
  function dress(name) { const t = setTheme(name); sun.copy(sunDir()); patchFog(sun); const old = sky; sky = makeSky(rd, sun); skyU.value = sky.background; if (HI) scene.background = sky.background; scene.environment = sky.env; hemi.color.set(t.hemiS); hemi.groundColor.set(t.hemiG); hemi.intensity = t.hemiI; light.color.set(t.sun); light.intensity = t.sunI; scene.fog.density = t.fog;
    setCarSky(sky.background); scene.traverse(o => { for (const m of [].concat(o.material || [])) { if (m.envMap && old && m.envMap === old.background) m.envMap = sky.background; m.dispose(); m.needsUpdate = true; } }); if (old) old.dispose(); }
  function rebuild() { if (world) { scene.remove(world.root); world.dispose(); } lastMark = null; mg.setDrawRange(0, 0); dress(track.name); world = buildWorld(track, noise, time, logo); scene.add(world.root); built = track; world.bake(rd); }
  function rig(c) { let r = cars.get(c); if (!r) { r = buildCar(c, c === car, c === car ? { base: '#f0a400', accent: '#14161b', wing: '#14161b', hint: '#d3222a' } : c.livery); if (c === car) { cockpit = buildCockpit(); r.body.add(cockpit.root); } cars.set(c, r); scene.add(r.g); } return r; }
  const V = new THREE.Vector3(), Lk = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YZX'); let last = 0, lean = 0, tilt = null, yaw = null, acc = 0, lat = 0, pv = 0, lcdT = 0, avg = 16, hot = 0, step = 0, hudT = -1e9, menuT = -1e9, scale = 1, ups = 0, fps = 0, size = '', chaseA = null;
  function place(c, dt) {
    const r = rig(c), ca = Math.cos(c.a), sa = Math.sin(c.a), f = world.ground(c.x + ca * 1.6, c.y + sa * 1.6, c.nearIdx), b = world.ground(c.x - ca * 1.6, c.y - sa * 1.6, c.nearIdx), l = world.ground(c.x + sa * .8, c.y - ca * .8, c.nearIdx), q = world.ground(c.x - sa * .8, c.y + ca * .8, c.nearIdx);
    r.g.visible = true; r.g.position.set(c.x, (f + b) / 2, c.y); r.g.rotation.set(Math.atan2(l - q, 1.6) * .8, -c.a, Math.atan2(f - b, 3.2), 'YZX');
    const v = c.vx * ca + c.vy * sa, k = Math.min(1, dt * 7), a = dt > 0 ? (v - r.pvx) / dt : 0; r.pvx = v; const la = v * c.av;
    r.pitch += (Math.max(-.022, Math.min(.018, a * .0009)) - r.pitch) * k; r.roll += (Math.max(-.03, Math.min(.03, la * .0011)) - r.roll) * k; r.body.rotation.set(-r.roll, 0, r.pitch); r.body.position.y = c === car ? 0 : Math.min(1, Math.abs(v) / 40) * Math.sin(perf * .045 + c.name.length) * .003;
    if (r.cast) { const dx = -sun.x * 1.3, dz = -sun.z * 1.3; r.cast.position.set(.15 + dx * ca + dz * sa, .024, -dx * sa + dz * ca); }   // soft shadow on the side away from the sun
    r.spin -= v * dt / .355; for (const w of r.wheels) { w.sp.rotation.z = r.spin; if (w.front) w.st.rotation.y = -c.steer; }
    r.drs += ((c.drs ? 1 : 0) - r.drs) * Math.min(1, dt * 12); r.flap.rotation.z = -r.drs * .5; r.ringM.color.set(COMPOUNDS[c.tyre.compound].col); const on = c.brake > .25; r.lamp.material.color.set(on ? '#ff3020' : '#5a0c08'); r.glow.material.opacity = on ? .85 : 0; return r;
  }
  // same arrangement as the original binnacle: shift lights on top, gear / speed / lap time, pedal bars at the sides
  function lcd() {
    const c = cockpit.cv.getContext('2d'), { kmh, gear, rpm } = revInfo(), F = (w, s) => { c.font = w + ' ' + s + 'px system-ui,-apple-system,"Segoe UI","Microsoft JhengHei",sans-serif'; }, T = (t, x, y, col) => { c.fillStyle = col; c.fillText(t, x, y); }, red = rpm > .93, fl = red && Math.floor(perf / 70) % 2 === 0;
    c.clearRect(0, 0, 930, 300); c.fillStyle = '#101216'; c.beginPath(); c.roundRect(0, 0, 930, 300, 62); c.fill(); c.fillStyle = '#05070a'; c.beginPath(); c.roundRect(138, 12, 654, 276, 24); c.fill(); c.strokeStyle = '#262b33'; c.lineWidth = 3; c.stroke();
    for (let i = 0; i < 15; i++) { const on = fl || rpm >= i / 14 - 1e-9, x = 185 + i * 40; c.fillStyle = on ? (fl ? '#ff5a5f' : i < 5 ? '#37d27a' : i < 10 ? '#ff4d4d' : '#8f7bff') : '#1b2029'; c.beginPath(); c.arc(x, 46, 12, 0, 7); c.fill(); }
    for (const [x, v, col] of [[158, car.throttle, '#37d27a'], [760, car.brake, '#ff5a5f']]) { c.fillStyle = '#1b2029'; c.fillRect(x, 84, 12, 180); c.fillStyle = col; const h = 180 * clamp01(v); c.fillRect(x, 264 - h, 12, h); }
    c.textAlign = 'center'; F(800, 138); T(gear || 'N', 292, 212, red ? '#ff5a5f' : '#46e0a0'); F(800, 138); T(kmh, 550, 212, '#eef2fb'); F(600, 27); T(tr('gear'), 292, 260, '#93a0bb'); T('KM/H', 550, 260, '#93a0bb');
    F(700, 27); [['ERS', car.ersOn, '#3aa6d6'], ['DRS', car.drs, '#37d27a']].forEach(([t, on, col], i) => { const x = i ? 806 : 14, y = 118; c.fillStyle = on ? col : '#1a1e25'; c.beginPath(); c.roundRect(x, y, 110, 62, 12); c.fill(); T(t, x + 55, y + 41, on ? '#06131a' : '#7c879e'); }); cockpit.tex.needsUpdate = true;
  }
  // real GPU time, read back a few frames later so it never stalls; shown next to the fps
  let cpu = 0; const gpuT = (() => { const gl = rd.getContext(), x = gl.getExtension('EXT_disjoint_timer_query_webgl2'), wait = []; let on = null, n = 0; const o = { ms: 0, begin() { if (!x || n++ % 6 || wait.length > 4) return; on = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, on); }, end() { if (on) { gl.endQuery(x.TIME_ELAPSED_EXT); wait.push(on); on = null; } while (wait.length && gl.getQueryParameter(wait[0], gl.QUERY_RESULT_AVAILABLE)) { const q = wait.shift(), v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; if (!gl.getParameter(x.GPU_DISJOINT_EXT) && v > 0 && v < 500) o.ms = o.ms ? o.ms + (v - o.ms) * .15 : v; gl.deleteQuery(q); } } }; let bad = false; o.run = k => { if (!bad) try { o[k](); } catch (e) { bad = true; } }; return o; })(); R3D.gpuT = gpuT;
  let testing = false, waiting = false;
  // compile a new circuit's shaders in the background, so the page stays responsive; starting a race doesn't wait for it
  function warm() { waiting = true; const w = world, t = performance.now(); rd.compile(scene, cam); (function poll() { if (!waiting || w !== world) return; if (performance.now() - t < 8000 && !rd.info.programs.every(p => p.isReady())) return setTimeout(poll, 15); waiting = false; menuT = -1e9; })(); }
  R3D.pending = () => built !== track || waiting;
  R3D.frame = function () {
    if (testing || waiting && !(running && !paused)) return; waiting = false;   // the menu holds back a new circuit until its shaders are ready
    const t0 = performance.now();
    const dt = Math.min(.05, Math.max(0, (perf - last) / 1000)), raw = perf - last; last = perf; time.value = perf / 1000;
    const live = running && !paused;
    if (!live && built === track && perf - menuT < 400 && !finished && !qualiClass) return; menuT = perf;   // menu / pause: a still picture is enough
    // hold about 50 fps: resolution drops in proportion to how late frames are, then shadows go
    if (live && raw > 0 && raw < 1000) { avg += (raw - avg) * .12; fps = 1000 / avg; if (R3D.auto && !HI && gpuT.ms && ++hot > 50) { const g = gpuT.ms, s0 = scale;   // steer by measured GPU time, both ways
      if (avg > 18.5 && g > 12.5) { const lo = ups > 5 ? .7 : FLOOR; if (scale > lo) scale = Math.max(lo, scale * Math.max(.88, Math.sqrt(12 / g))); ups++; }
      else if (avg < 17.6 && g < 9.5 && scale < 1 && ups < 4) scale = Math.min(1, scale * 1.06); if (s0 !== scale) gpuT.ms = 0; hot = 0; }
    else if (R3D.auto && (HI || !gpuT.ms) && ++hot > 90 && avg > 22) { if (!HI && step === 0) { step = 1; for (const c of world.chunks) c.userData.off = true; } else if (scale > FLOOR) scale = Math.max(FLOOR, scale * .9); else if (light.castShadow) light.castShadow = false; hot = 0; } }
    const pr = Math.min(window.devicePixelRatio || 1, cap) * scale, key = W + 'x' + H + '@' + pr; if (key !== size) { size = key; rd.setPixelRatio(pr); rd.setSize(W, H, false); cam.aspect = W / H; }
    if (built !== track) { rebuild(); yaw = tilt = null; lean = acc = pv = 0; if (!live) return warm(); }
    for (const [c, r] of cars) if (!allCars.includes(c)) r.g.visible = false; let me; for (const c of allCars) { const r = place(c, dt); if (c === car) me = r; else r.detail(cam.position.distanceTo(r.g.position)); }
    const spd = Math.hypot(car.vx, car.vy), ch = R3D.view === 'chase', sh = Math.min(shake, 7); if (yaw === null || ch !== chaseA) yaw = car.a; chaseA = ch;
    acc += ((spd - pv) / Math.max(dt, .004) - acc) * Math.min(1, dt * 5); pv = spd;
    cockpit.root.visible = !ch; cars.get(car).view(ch); cockpit.turn(Math.max(-2, Math.min(2, car.steer * 1.75)));
    me.g.updateMatrixWorld(true);
    if (ch) { yaw += wrap(car.a - yaw) * Math.min(1, dt * 5.5); const bx = car.x - Math.cos(yaw) * 6.6, by = car.y - Math.sin(yaw) * 6.6, y = me.g.position.y; cam.position.set(bx, Math.max(y + 2.25, world.ground(bx, by, car.nearIdx) + 1.2), by); Lk.set(car.x + Math.cos(yaw) * 9, y + .75, car.y + Math.sin(yaw) * 9); }
    else { yaw += wrap(car.a + car.steer * .22 - yaw) * Math.min(1, dt * 9); let d = wrap(yaw - car.a); d = Math.max(-.13, Math.min(.13, d)); yaw = car.a + d; V.set(-.20 - Math.max(-.02, Math.min(.03, acc * .0012)), 1.045, 0).applyMatrix4(me.body.matrixWorld); cam.position.copy(V); const p0 = Math.atan2(world.ground(car.x + Math.cos(car.a) * 9, car.y + Math.sin(car.a) * 9, car.nearIdx) - me.g.position.y, 9); if (tilt === null || Math.abs(p0 - tilt) > .3) tilt = p0; const p = tilt += (p0 - tilt) * Math.min(1, dt * 6); Lk.set(V.x + Math.cos(yaw), V.y + Math.tan(p * .85 - .075), V.z + Math.sin(yaw)); }
    if (sh > 2) { const j = (sh - 2) * .004 * Math.sin(perf * .06); cam.position.y += j; Lk.y += j; } cam.lookAt(Lk);   // only grass and impacts are felt, never kerbs or hard cornering
    lean += (Math.max(-.018, Math.min(.018, -car.steer * spd * .0012)) - lean) * Math.min(1, dt * 4); if (!ch) cam.rotateZ(lean);
    const base = ch ? 52 : 60; cam.fov = (W < H ? base + 14 : base) + Math.min(1, spd / 85) * 9; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // shadow box follows the view, snapped to texels so edges don't crawl
    const tx = 2 * SR / SM_, fx = car.x + Math.cos(car.a) * SR * .68, fy = car.y + Math.sin(car.a) * SR * .68; { light.target.position.set(Math.round(fx / tx) * tx, me.g.position.y, Math.round(fy / tx) * tx); light.position.copy(light.target.position).addScaledVector(sun, 230); }
    for (const [o, g] of world.breakables) g.visible = !o.down && (o.x - car.x) ** 2 + (o.y - car.y) ** 2 < (o.t === 'board' ? 360000 : 62500); world.cullTrees(cam); const num = countdown > 0 ? Math.min(5, Math.ceil((3.2 - countdown) / 3.2 * 5 + .01)) : 0; world.lamps.forEach((l, i) => l.material.color.set(i < num ? '#ff2a1c' : '#240504')); for (const c of world.chunks) c.visible = !c.userData.off && Math.hypot(c.userData.x - car.x, c.userData.y - car.y) < 95; for (const [m, w] of world.spins) m.rotation.z = perf * w;
    const mk = marks[marks.length - 1]; if (mk !== lastMark || skid.geometry.drawRange.count === Infinity) { lastMark = mk; const P = mg.attributes.position.array; let n = 0; for (let i = 0; i + 2 < marks.length && n < MK; i++) { const a = marks[i], b = marks[i + 2], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d < .02 || d > 4) continue; const ox = -dy / d * .15, oy = dx / d * .15; a.h ??= world.ground(a.x, a.y, car.nearIdx) + .012; b.h ??= world.ground(b.x, b.y, car.nearIdx) + .012; P.set([a.x + ox, a.h, a.y + oy, a.x - ox, a.h, a.y - oy, b.x + ox, b.h, b.y + oy, a.x - ox, a.h, a.y - oy, b.x - ox, b.h, b.y - oy, b.x + ox, b.h, b.y + oy], n++ * 18); } mg.setDrawRange(0, n * 6); mg.attributes.position.needsUpdate = true; }
    for (let i = 0; i < puff.length; i++) { const s = smoke[i], p = puff[i]; p.visible = !!s; if (s) { s.h ??= world.ground(s.x, s.y, car.nearIdx); p.position.set(s.x, s.h + .25 + (1 - s.life) * 1.5, s.y); p.scale.setScalar(s.sz * 1.15); const near = Math.hypot(s.x - car.x, s.y - car.y); p.material.opacity = s.life * .13 * clamp01((near - 5) / 9); p.visible = near > 5; } }
    if (perf - lcdT > 66) { lcdT = perf; lcd(); }
    gpuT.run('begin'); rd.render(scene, cam); gpuT.run('end'); cpu += (performance.now() - t0 - cpu) * .06; R3D.stats = { calls: rd.info.render.calls, tris: rd.info.render.triangles, scale, level: Q.level };
    if (perf - hudT < (HI ? 30 : 46)) return; hudT = perf;
    // ---- 2-D HUD on top ----
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.fillStyle = 'rgba(9,12,19,.72)'; rrectP(6, 8 * hudK(), 184 * hudK(), 206 * hudK() + hudTop(), 13); ctx.fill(); if (hudTop()) { if (logoImg.complete && logoImg.naturalWidth) ctx.drawImage(logoImg, 16, 17, 150, 150 * logoImg.naturalHeight / logoImg.naturalWidth); ctx.textAlign = 'left'; ctx.fillStyle = '#9fb0cf'; ctx.font = '600 11px system-ui,sans-serif'; ctx.fillText(tr('lapTime'), 16, 72); ctx.fillStyle = '#fff'; ctx.font = '800 30px system-ui,sans-serif'; ctx.fillText(fmt(lapNow), 15, 101); } drawHud();
    if (compact()) { ctx.save(); ctx.scale(hudK(), hudK()); ctx.textAlign = 'right'; if (R3D.view !== 'chase') { ctx.fillStyle = '#fff'; ctx.font = '800 17px system-ui,sans-serif'; ctx.fillText(fmt(lapNow), 180, 30); } if (live) { ctx.fillStyle = '#5a6a88'; ctx.font = '600 11px system-ui,sans-serif'; ctx.fillText(Math.round(fps) + ' fps', 180, 106); } ctx.restore(); }
    ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(234,240,255,.75)'; ctx.font = '600 11px system-ui,sans-serif'; if (live && !compact()) ctx.fillText(Math.round(fps) + ' fps · ' + tr(Q.level) + ' · CPU ' + cpu.toFixed(1) + (gpuT.ms ? ' / GPU ' + gpuT.ms.toFixed(1) : '') + ' ms · ' + Math.round(scale * 100) + '%', 200, 24);
    if (countdown > 0) drawStartLights(); else if (goFlash > 0) drawGo(); if (finished) { if (champScreen) drawChampScreen(); else if (champMode) drawChampResults(); else drawResults(); } if (qualiClass) drawQualiResults();
  };
  const compact = () => H < 520 || W < 700;                              // same limits as the small-screen rules in the page's CSS
  const hudTop = window.hudTop = () => compact() ? 0 : 98;               // small screens have no room for the logo and big lap time
  const hudK = window.hudK = () => H < 520 ? Math.min(1, (H - 158) / 214) : 1;   // sideways: shrink the info block to end above the touch buttons
  // the panel in the car already shows gear and speed; the on-screen binnacle is only for the outside view
  const dash2D = window.drawDash; window.drawLogo = () => {}; window.drawDash = () => { if (R3D.view === 'chase') dash2D(); };
  // the gantry carries the real start lights, so the overlay only needs the count
  window.drawStartLights = () => { const n = Math.max(1, Math.ceil(countdown - .2)), w = 236, h = 46, x = W / 2 - w / 2, y = H * .52; ctx.fillStyle = 'rgba(9,12,19,.78)'; rrectP(x, y, w, h, 13); ctx.fill(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffd24a'; ctx.font = '700 17px system-ui,sans-serif'; ctx.fillText(tr('ready'), x + 20, y + h / 2 + 1); ctx.textAlign = 'right'; ctx.fillStyle = '#ff5a5f'; ctx.font = '900 30px system-ui,sans-serif'; ctx.fillText(n, x + w - 20, y + h / 2 + 1); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; };
  const render2D = window.render; window.render = () => { if (!R3D.ok) return render2D(); try { R3D.frame(); } catch (e) { console.error(e); R3D.ok = false; cv.style.display = 'none'; } };
  if (HI) { const v = document.createElement('div'); v.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.34) 115%)'; view.parentNode.insertBefore(v, view); }
  // measure this machine once, with the real scene, and pick the tier (and starting resolution) from that
  function bench() { const gl = rd.getContext(), px = new Uint8Array(4), run = () => { const t = performance.now(); rd.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; }; run(); run(); const a = [run(), run(), run()].sort((x, y) => x - y)[1]; R3D.bench = a; return a; }
  const pick = document.getElementById('gfxPick'), info = document.getElementById('gfxInfo'); let sel = choice, saved = false;
  const drawPick = () => { pick.innerHTML = ['auto', ...LV].map(q => `<button class="tchip${q === sel ? ' on' : ''}" data-g="${q}">${tr(q)}${q === 'auto' && choice === 'auto' ? ' (' + tr(Q.level) + ')' : ''}</button>`).join(''); };
  const drawInfo = () => { info.textContent = saved ? tr('gfxSaved') : tr('gpu', gpu) + (software ? tr('noGpu') : ''); };
  drawPick(); drawInfo(); addEventListener('langchange', () => { drawPick(); drawInfo(); });
  if (software) document.getElementById('gfxMore').open = true;   // the no-graphics-card warning must not stay folded away
  // applying needs a fresh page, so never do it under a race in progress
  pick.addEventListener('click', e => { const b = e.target.closest('.tchip'); if (!b || b.dataset.g === sel) return; sel = b.dataset.g; save('gfx', sel); drawPick(); if (!started) location.replace(location.pathname); else { saved = true; drawInfo(); } });
  // speed test: times the real scene with one ingredient removed at a time, to show where this graphics chip spends its time
  async function speedTest() {
    const gl = rd.getContext(), x = gl.getExtension('EXT_disjoint_timer_query_webgl2'), box = document.getElementById('gfxTest'); if (!x) { box.textContent = tr('noTimer'); return; }
    const keep = [car.x, car.y, car.a, car.nearIdx], kids = world.root.children, by = f => kids.filter(f), none = [];
    const parts = [[tr('pAll'), none], ...(HI ? [[tr('pSh'), 'sh']] : []), [tr('pTree'), by(o => o.renderOrder === 1)], [tr('pGrass'), world.chunks], [tr('pCar'), [...cars.values()].map(r => r.g)], [tr('pGround'), by(o => o.renderOrder > 1 && o.renderOrder < 5)], [tr('pStand'), by(o => o.renderOrder === 0 && !world.chunks.includes(o))], [tr('pSky'), scene.children.filter(o => o.renderOrder === 8)], [tr('pAA'), 'aa'], [tr('pHalf'), 'px'], [tr('pAgain'), none]], sum = parts.map(() => 0), views = [4, Math.floor(track.pts.length * .4), Math.floor(track.pts.length * .7)];
    const tick = () => new Promise(requestAnimationFrame); let info2 = '', flat;
    const time = async () => { const a = []; for (let k = 0; k < 9; k++) { const q = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, q); rd.render(scene, cam); gl.endQuery(x.TIME_ELAPSED_EXT); let n = 0; do await tick(); while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) && ++n < 60); if (n < 60 && k > 1) a.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); } a.sort((p, q) => p - q); return a[a.length >> 1] || 0; };
    try { for (let v = 0; v < views.length; v++) { const i = views[v], p = track.pts[i], n = track.pts[(i + 1) % track.pts.length]; car.x = p.x; car.y = p.y; car.a = Math.atan2(n.y - p.y, n.x - p.x); car.nearIdx = i; yaw = tilt = null; testing = false; menuT = -1e9; R3D.frame(); testing = true; info2 = rd.domElement.width + '×' + rd.domElement.height;
      for (let k = 0; k < parts.length; k++) { box.textContent = tr('testing', Math.round((v * parts.length + k) / (views.length * parts.length) * 100)); const w = parts[k][1], was = Array.isArray(w) ? w.map(o => o.visible) : 0; if (was) w.forEach(o => { o.visible = false; }); else if (w === 'sh') rd.shadowMap.enabled = false, light.castShadow = false; else if (w === 'aa') rd.setRenderTarget(flat = new THREE.WebGLRenderTarget(rd.domElement.width, rd.domElement.height)); else rd.setPixelRatio(rd.getPixelRatio() * .7071); 
        sum[k] += await time() / views.length; if (was) w.forEach((o, j) => { o.visible = was[j]; }); else if (w === 'sh') { rd.shadowMap.enabled = light.castShadow = true; } else if (w === 'aa') { rd.setRenderTarget(null); flat.dispose(); } else size = '', rd.setPixelRatio(rd.getPixelRatio() / .7071); } }
      box.innerHTML = '<b>' + tr('testDone', tr(Q.level), info2) + '</b><br>' + parts.map((p, k) => p[0] + ' <b>' + sum[k].toFixed(1) + '</b>').join(' · '); R3D.test = sum;
    } catch (e) { box.textContent = tr('testFail', e.message); } finally { rd.setRenderTarget(null); testing = false; [car.x, car.y, car.a, car.nearIdx] = keep; yaw = tilt = null; menuT = -1e9; size = ''; }
  }
  document.getElementById('gfxRun').addEventListener('click', e => { if (started || testing) return; e.target.disabled = true; document.getElementById('ovBtn').disabled = true; speedTest().finally(() => { e.target.disabled = document.getElementById('ovBtn').disabled = false; }); });
  const tog = () => { R3D.view = R3D.view === 'chase' ? 'cockpit' : 'chase'; }; addEventListener('keydown', e => { if ((e.key === 'v' || e.key === 'V') && !e.repeat) tog(); }); document.getElementById('bView').addEventListener('click', tog);
  Object.assign(R3D, { ok: true, rd, scene, cam, light, cars, getWorld: () => world });
  rebuild(); perf = performance.now(); last = perf; window.render(); if (choice === 'auto' && !software) { const ms = bench(), px = rd.domElement.width * rd.domElement.height; let want = Q.level; if (ms > 21) { want = LV[Math.max(0, LV.indexOf(Q.level) - 1)]; if (want === Q.level) scale = Math.max(FLOOR, Math.min(1, Math.sqrt(13 / ms))); } else if (ms < 6 && Q.level !== 'high' && !store('gfx-was-high')) want = LV[LV.indexOf(Q.level) + 1]; if (want !== Q.level) { if (Q.level === 'high') save('gfx-was-high', '1'); save('gfx-auto3', want); if (!forced) location.reload(); } else save('gfx-auto3', want); }
} catch (e) { console.error('3D unavailable, using 2D', e); const g = document.getElementById('gl'); if (g) g.remove(); }
