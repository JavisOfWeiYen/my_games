import { TH } from './sky.js';
import { THREE, Q, SM, merge, box, rod, tinted, canvasTex, bake } from './util.js';
const mats = {}, LITE = () => Q.level !== 'high';
export const setCarSky = t => { mats.sky = t; };
export function initCarMats(sky) {
  mats.sky = sky || new THREE.CubeTexture(); const hi = Q.level === 'high';
  mats.carbon = new (hi ? THREE.MeshPhysicalMaterial : THREE.MeshLambertMaterial)({ color: hi ? '#15171b' : '#2f3239', ...(hi ? { roughness: .42, metalness: .2, clearcoat: .5, clearcoatRoughness: .3 } : {}), vertexColors: true, side: THREE.DoubleSide });
  mats.rubber = SM({ color: hi ? '#17181a' : '#2c2d31', roughness: .86 });
  mats.black = SM({ color: hi ? '#050608' : '#101216', roughness: .9 });
}
// smooth body from super-ellipse sections [x, yCentre, halfW, halfH, zCentre=0, squareness=2.6]
function loft(sec, K = 28, sub = 5) {
  if (Q.level !== 'high') { K = Math.min(K, 18); sub = 3; }
  const S = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const full = sec.map(s => [s[0], s[1], s[2], s[3], s[4] || 0, s[5] || 2.6]);
  for (let i = 0; i < full.length - 1; i++) for (let j = 0; j < sub; j++) S.push(full[i].map((_, k) => cr((full[i - 1] || full[i])[k], full[i][k], full[i + 1][k], (full[i + 2] || full[i + 1])[k], j / sub)));
  S.push(full[full.length - 1]);
  const pos = [], idx = [], sg = v => Math.sign(v);
  for (const [x, y, w, h, z, n] of S) for (let k = 0; k < K; k++) { const a = k / K * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(x, y + h * sg(s) * Math.abs(s) ** (2 / n), z + w * sg(c) * Math.abs(c) ** (2 / n)); }
  for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + (k + 1) % K; idx.push(a, b, a + K, b, b + K, a + K); }
  for (const e of [0, S.length - 1]) { const c = pos.length / 3; pos.push(S[e][0], S[e][1], S[e][4]); for (let k = 0; k < K; k++) { const a = e * K + k, b = e * K + (k + 1) % K; e ? idx.push(a, b, c) : idx.push(b, a, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  // make sure faces point outward whichever way the sections run
  g.computeVertexNormals(); const p = g.attributes.position, nn = g.attributes.normal; let dot = 0;
  for (let i = 0; i < S.length * K; i++) dot += (p.getY(i) - S[i / K | 0][1]) * nn.getY(i);
  if (dot < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
  return g.toNonIndexed();
}
// curved aerofoil sheet across the car: f(t in -1..1) -> [xLead, yLead, xTrail, yTrail]
function wing(span, f, n = 24, th = .018) {
  if (Q.level !== 'high') n = Math.min(n, 14);
  const pos = [], idx = [], P = 7, C = 6;
  for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, [x0, y0, x1, y1] = f(t);
    for (const sgn of [1, -1]) for (let k = 0; k <= C; k++) { const u = k / C, camber = -Math.sin(u * Math.PI) * .22 * Math.hypot(x1 - x0, y1 - y0); pos.push(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + camber + sgn * th * Math.sin(Math.PI * Math.sqrt(u)), t * span); } }
  const R = (C + 1) * 2;
  for (let i = 0; i < n; i++) for (const o of [0, C + 1]) for (let k = 0; k < C; k++) { const a = i * R + o + k, b = a + 1, c = a + R, d = b + R; o ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g.toNonIndexed();
}
const part = (g, k) => { const n = g.attributes.position.count; g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); if (g.attributes.color) g.deleteAttribute('color'); return g; };
let shared;
function geometry() {
  if (shared) return shared;
  const paint = [], carbon = [];
  paint.push(part(loft([[2.62, .27, .05, .035], [2.5, .29, .10, .06], [2.15, .36, .135, .09], [1.65, .45, .17, .13], [1.15, .51, .22, .165], [.7, .53, .29, .195], [.3, .47, .36, .225], [-.25, .45, .37, .22], [-.7, .42, .34, .2]]), 0));
  // cockpit shoulders / headrest either side of the driver
  for (const s of [-1, 1]) paint.push(part(loft([[.62, .64, .03, .03, s * .24], [.35, .68, .055, .075, s * .305], [-.1, .74, .075, .11, s * .30], [-.5, .76, .09, .13, s * .22], [-.85, .7, .06, .12, s * .1]], 16), 0));
  const cover = loft([[-.42, .86, .115, .10], [-.6, .82, .145, .15], [-1.0, .70, .15, .24], [-1.5, .58, .10, .22], [-2.0, .47, .06, .13], [-2.3, .42, .035, .06]]); paint.push(part(cover, 0));
  for (const s of [-1, 1]) paint.push(part(loft([[.52, .50, .17, .10, s * .53, 3.4], [.3, .47, .235, .155, s * .56, 3.2], [-.25, .42, .25, .19, s * .55, 3], [-.8, .35, .22, .17, s * .46], [-1.35, .28, .15, .12, s * .32], [-1.9, .24, .07, .07, s * .2]]), 1));
  const fin = new THREE.Shape(); fin.moveTo(-.95, .8); fin.lineTo(-1.35, .93); fin.lineTo(-2.0, .82); fin.lineTo(-2.0, .5); fin.lineTo(-1.2, .6); paint.push(part(new THREE.ExtrudeGeometry(fin, { depth: .012, bevelEnabled: false }).translate(0, 0, -.006), 2));
  const fw = (dx, dy, c, rise) => wing(.93, t => { const a = Math.abs(t), k = a < .16 ? 0 : (a - .16) / .84; return [2.80 - dx - .16 * a, .115 + dy * (.35 + .65 * k), 2.80 - dx - c * (.6 + .4 * k) - .14 * a, .115 + dy * (.35 + .65 * k) + rise * k]; }, 32, .012);
  paint.push(part(fw(0, 0, .24, .03), 2), part(fw(.2, .055, .2, .07), 2)); carbon.push(tinted(fw(.36, .13, .16, .1), '#fff'));
  for (const s of [-1, 1]) { paint.push(part(box(.5, .2, .016, 2.46, .19, s * .935), 3)); carbon.push(box(.42, .015, .09, 2.46, .09, s * .9), rod([2.52, .28, s * .06], [2.6, .14, s * .07], .018)); }
  const fl = new THREE.Shape(); fl.moveTo(.85, -.3); fl.lineTo(.62, -.74); fl.lineTo(-1.0, -.76); fl.lineTo(-1.35, -.52); fl.lineTo(-2.15, -.5); fl.lineTo(-2.15, .5); fl.lineTo(-1.35, .52); fl.lineTo(-1.0, .76); fl.lineTo(.62, .74); fl.lineTo(.85, .3);
  carbon.push(box(1.9, .24, .74, -.35, .2, 0, '#777')); carbon.push(tinted(new THREE.ExtrudeGeometry(fl, { depth: .04, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, .055, 0), '#ccc'));
  for (const s of [-1, 1]) { carbon.push(box(1.5, .07, .012, -.2, .12, s * .74), box(.6, .2, .012, -1.95, .16, s * .47)); for (let k = 1; k < 4; k++) carbon.push(box(.5, .16, .01, -1.98, .15, s * k * .11));
    for (const x of [1.65, -1.65]) { const h = x > 0 ? .5 : .42, i = x > 0 ? .15 : .1, o = .72; for (const [dx, y0, y1] of [[.32, h, .47], [-.28, h, .47], [.36, h - .16, .24], [-.3, h - .16, .24]]) carbon.push(rod([x + dx, y0, s * i], [x, y1, s * o], .016)); carbon.push(rod([x + .1, h - .1, s * i], [x + .06, .34, s * o], .012)); }
    carbon.push(rod([-2.1, .3, s * .04], [-2.2, .86, s * .07], .016)); paint.push(part(box(.46, .56, .016, -2.28, .72, s * .515), 3)); }
  paint.push(part(wing(.51, t => [-2.08, .84, -2.36, .89], 8, .02), 2)); carbon.push(tinted(wing(.45, t => [-2.05, .42, -2.26, .47], 6, .012), '#fff'));
  const flap = part(wing(.505, t => [0, 0, -.17, .075], 8, .013), 2);
  // tyres
  const tyre = (w, r) => { const h = w / 2, p = [[.235, -h * .86], [r - .07, -h * .99], [r - .022, -h * .93], [r - .004, -h * .72], [r, -h * .3], [r, h * .3], [r - .004, h * .72], [r - .022, h * .93], [r - .07, h * .99], [.235, h * .86]].map(a => new THREE.Vector2(...a)); return new THREE.LatheGeometry(p, Q.level === 'high' ? 40 : 26).rotateX(Math.PI / 2); };
  const rim = w => { const o = []; for (const s of [-1, 1]) { const g = new THREE.CircleGeometry(.238, 28); if (s < 0) g.rotateY(Math.PI); g.translate(0, 0, s * w * .425); o.push(g); } return merge(o); };
  const ring = (w, r) => merge([-1, 1].map(s => { const g = new THREE.RingGeometry(r - .083, r - .062, 40); if (s < 0) g.rotateY(Math.PI); return g.translate(0, 0, s * (w / 2 * .995 + .002)); }));
  shared = { paint: merge(paint), carbon: merge(carbon), flap, wF: [tyre(.3, .35), rim(.3), ring(.3, .35)], wR: [tyre(.4, .36), rim(.4), ring(.4, .36)] };
  return shared;
}
function paintMat(L, open) {
  const hi = Q.level === 'high', m = new (hi ? THREE.MeshPhysicalMaterial : THREE.MeshPhongMaterial)({ color: '#fff', ...(hi ? { roughness: .38, metalness: .12 } : { shininess: 90, specular: '#777', envMap: mats.sky, combine: THREE.MixOperation, reflectivity: .13 }), ...(hi ? { clearcoat: 1, clearcoatRoughness: .07 } : {}), side: THREE.DoubleSide });
  const C = h => ({ value: new THREE.Color(h) });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { cB: C(L.base), cA: C(L.accent), cW: C(L.wing), cH: C(L.hint || L.accent) });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part; varying float vPart; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart=part; vL=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 cB,cA,cW,cH; varying float vPart; varying vec3 vL; float edge(float d){ float w=fwidth(d); return smoothstep(-w,w,d); }')
      .replace('#include <color_fragment>', `vec3 pc=cB; float z=abs(vL.z);
      if(vPart<.5){ pc=mix(pc,cA,edge(vL.x-2.28)); pc=mix(pc,cH,edge(vL.x-2.19)*(1.-edge(vL.x-2.28)));
        pc=mix(pc,cA,edge(.035-z)*edge(vL.y-.42)*edge(vL.x-.6)*(1.-edge(vL.x-2.0)));
        pc=mix(pc,cA,edge(-1.02-vL.x-(vL.y-.5)*1.3)); }
      else if(vPart<1.5){ float q=vL.y-.33-(vL.x+.3)*.16; pc=mix(cA,cB,edge(q)); pc=mix(pc,cH,edge(q+.004)*(1.-edge(q-.022))); }
      else if(vPart<2.5) pc=cW; else pc=cA;
      ${open ? 'float ox=(vL.x-.03)/.47, oz=vL.z/.245; if(vPart<.5&&vL.y>.5&&ox*ox*ox*ox+oz*oz*oz*oz<1.) discard; if(!gl_FrontFacing&&vPart<.5) pc=vec3(.035,.037,.042);' : ''}
      diffuseColor.rgb*=pc;`); };
  if (!hi) { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nif(!gl_FrontFacing) specularStrength=0.;'); }; }
  m.customProgramCacheKey = () => TH.id + 'livery' + !!open; return m;
}
// tyre + rim + compound ring in one draw call
const wheelGeo = W => merge(W.map((g, i) => part(g.clone().index ? g.toNonIndexed() : g.clone(), i)));
function wheelMat(ring) { const m = new THREE.MeshLambertMaterial({ map: rimTex() }); m.onBeforeCompile = s => { s.uniforms.rc = { value: ring }; s.uniforms.tc = { value: mats.rubber.color };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part; varying float vPart;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart=part;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPart; uniform vec3 rc, tc;').replace('#include <color_fragment>', 'if(vPart<.5) diffuseColor.rgb=tc; else if(vPart>1.5) diffuseColor.rgb=rc;'); }; m.customProgramCacheKey = () => TH.id + 'wheel'; return m; }
const rimTex = () => mats.rimTex || (mats.rimTex = canvasTex(256, 256, (c, w) => { c.fillStyle = '#0c0d10'; c.fillRect(0, 0, w, w); c.translate(128, 128);
  for (let i = 0; i < 10; i++) { c.save(); c.rotate(i / 10 * Math.PI * 2); const g = c.createLinearGradient(-9, 0, 9, 0); g.addColorStop(0, '#30343b'); g.addColorStop(.5, '#7b828d'); g.addColorStop(1, '#25282e'); c.fillStyle = g; c.beginPath(); c.moveTo(-6, -22); c.lineTo(-13, -118); c.lineTo(3, -118); c.lineTo(7, -22); c.fill(); c.restore(); }
  c.lineWidth = 7; c.strokeStyle = '#4d535d'; c.beginPath(); c.arc(0, 0, 120, 0, 7); c.stroke(); c.fillStyle = '#9aa1ad'; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fill(); c.fillStyle = '#d22'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); }));
export function buildCar(c, player, livery) {
  const G = geometry(), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const add = (geo, m, sh = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = sh && !LITE(); o.receiveShadow = true; body.add(o); return o; };
  const pm = paintMat(livery, player); add(G.paint, pm); add(G.carbon, mats.carbon);
  const flap = add(G.flap, pm); flap.position.set(-2.3, .955, 0);
  // dark openings: airbox, sidepod inlets, cockpit well
  const hole = (sx, sy, x, y, z) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 20), mats.black); m.scale.set(sx, sy, 1); m.rotation.y = Math.PI / 2; m.position.set(x, y, z); body.add(m); };
  hole(.1, .085, -.413, .865, 0); for (const s of [-1, 1]) hole(.15, .08, .527, .50, s * .53);
  const well = new THREE.Mesh(new THREE.CircleGeometry(1, 24), mats.black); well.scale.set(.5, .24, 1); well.rotation.x = -Math.PI / 2; well.position.set(.06, player ? .43 : .705, 0); body.add(well);
  if (!player) {
    const hel = new THREE.Mesh(new THREE.SphereGeometry(.145, 24, 18), new THREE.MeshPhysicalMaterial({ color: c.livery.hint || '#e8e4da', roughness: .25, clearcoat: 1 })); hel.scale.set(1.12, 1.05, .95); hel.position.set(-.13, .83, 0); hel.castShadow = !LITE(); body.add(hel);
    const vis = new THREE.Mesh(new THREE.SphereGeometry(.15, 20, 8, Math.PI * .72, Math.PI * .56, Math.PI * .38, Math.PI * .2), new THREE.MeshPhysicalMaterial({ color: '#0a0c10', roughness: .08, clearcoat: 1 })); vis.rotation.y = 0; vis.scale.copy(hel.scale); vis.position.copy(hel.position); body.add(vis);
    const pts = [[-.42, .86, .28], [-.1, .97, .3], [.3, .98, .2], [.48, .95, 0], [.3, .98, -.2], [-.1, .97, -.3], [-.42, .86, -.28]].map(p => new THREE.Vector3(...p));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .026, 8), mats.black); add(rod([.48, .95, 0], [.68, .68, 0], .02), mats.carbon);
    for (const s of [-1, 1]) { add(box(.06, .07, .18, .55, .82, s * .5), mats.carbon); add(rod([.5, .7, s * .28], [.55, .8, s * .46], .01), mats.carbon); }
  }
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, map: canvasTex(256, 128, x => { x.filter = 'blur(11px)'; x.fillStyle = 'rgba(0,0,0,.8)'; x.fillRect(38, 38, 172, 52); x.fillStyle = 'rgba(0,0,0,.75)'; for (const a of [48, 176]) for (const b of [22, 88]) x.fillRect(a, b, 32, 18); }) })); ao.position.set(.15, .02, 0); g.add(ao); let cast = null; if (LITE()) { cast = new THREE.Mesh(ao.geometry, ao.material.clone()); cast.material.opacity = .8; cast.scale.set(.96, 1, 1.05); g.add(cast); }
  const label = new THREE.Mesh(new THREE.PlaneGeometry(.9, .13), SM({ transparent: true, roughness: .4, map: canvasTex(512, 74, (x, w, h) => { x.fillStyle = player ? '#ffc53a' : c.livery.wing === '#15171c' || c.livery.wing === '#1b1d22' || c.livery.base === '#0b1f5e' ? (c.livery.hint || '#fff') : '#fff'; x.font = 'italic 900 58px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.name.toUpperCase(), w / 2, h / 2 + 3); }) }));
  label.rotation.y = -Math.PI / 2; label.position.set(-.18, .03, 0); label.rotation.x = 0; flap.add(label); label.scale.set(.75, .62, 1);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(.03, .11, .07), new THREE.MeshBasicMaterial({ color: '#300' })); lamp.position.set(-2.38, .3, 0); body.add(lamp);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ff2a18', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); glow.scale.setScalar(.9); glow.position.set(-2.45, .3, 0); body.add(glow);
  if (LITE()) { bake(body, o => o.material !== mats.black); }
  const ringM = LITE() ? { color: new THREE.Color('#fd4') } : SM({ color: '#fd4', roughness: .7 }), oneM = LITE() && wheelMat(ringM.color), rimM = SM({ map: rimTex(), roughness: .45, metalness: .5 });
  const wheels = []; for (const f of [1, -1]) for (const s of [-1, 1]) { const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(f * 1.65, f > 0 ? .35 : .36, s * (f > 0 ? .82 : .775)); st.add(sp); const W = f > 0 ? G.wF : G.wR; if (LITE()) { const o = new THREE.Mesh(W.one ||= wheelGeo(W), oneM); o.receiveShadow = true; sp.add(o); } else [mats.rubber, rimM, ringM].forEach((m, i) => { const o = new THREE.Mesh(W[i], m); o.castShadow = !i; o.receiveShadow = true; sp.add(o); }); g.add(st); wheels.push({ st, sp, front: f > 0 }); }
  return { g, body, cast, wheels, flap, lamp, glow, ringM, roll: 0, pitch: 0, pvx: 0, spin: 0, drs: 0 };
}
export const glowTex = () => mats.glow || (mats.glow = canvasTex(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }));

// ---- driver's view: a fixed instrument panel (never turns), a plain round wheel below it, dark gloves ----
export function buildCockpit() {
  const root = new THREE.Group(), facing = (x, y, t) => { const g = new THREE.Group(); g.position.set(x, y, 0); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.sin(t), Math.cos(t), 0), new THREE.Vector3(-Math.cos(t), Math.sin(t), 0))); root.add(g); return g; };
  const hub = facing(.32, .668, .42), wheel = new THREE.Group(), panel = facing(.50, .805, .3); hub.add(wheel);
  const soft = SM({ color: '#25272b', roughness: .95 }), alloy = SM({ color: '#5a5f68', roughness: .5, metalness: .5 }), glove = SM({ color: '#3a3d44', roughness: .85 }), knuckle = SM({ color: '#666b75', roughness: .85 }), suit = SM({ color: '#46536b', roughness: .95 });
  const add = (g, m, p = wheel) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = !LITE(); p.add(o); return o; };
  const rr = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
  // panel: housing, shallow hood, one canvas for everything on its face
  const PW = .36, PH = .116; add(new THREE.ExtrudeGeometry(rr(PW + .02, PH + .018, .03), { depth: .035, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2 }).translate(0, 0, -.04), soft, panel);
  add(new THREE.BoxGeometry(PW - .03, .005, .04).translate(0, PH / 2 + .009, .012), soft, panel);
  for (const s of [-1, 1]) add(rod([s * .125, -.05, -.03], [s * .165, -.13, -.05], .012), soft, panel);
  const cv = document.createElement('canvas'); const cs = LITE() ? .6 : 1; cv.width = 930 * cs; cv.height = 300 * cs; cv.getContext('2d').scale(cs, cs); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 2;
  const face = add(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, fog: false }), panel); face.position.z = .0005; face.castShadow = false;
  // wheel
  const R = .135, hi = Q.level === 'high'; add(new THREE.TorusGeometry(R, .0155, hi ? 14 : 9, hi ? 64 : 40), soft);
  const mk = add(new THREE.TorusGeometry(R, .0161, hi ? 14 : 9, 6, .16), SM({ color: '#3fae83', roughness: .8 })); mk.rotation.z = Math.PI / 2 - .08;
  for (const a of [0, Math.PI, -Math.PI / 2]) { const p = add(new THREE.BoxGeometry(R - .03, .026, .006), alloy); p.position.set(Math.cos(a) * (R / 2 + .012), Math.sin(a) * (R / 2 + .012), -.006); p.rotation.z = a; }
  add(new THREE.CylinderGeometry(.04, .044, .022, 28).rotateX(Math.PI / 2), soft);
  const wrists = [];
  for (const s of [-1, 1]) {
    const h = new THREE.Group(); h.position.set(s * R, .006, 0); wheel.add(h);
    const p = add(new THREE.SphereGeometry(.034, 18, 14), glove, h); p.scale.set(.8, 1.2, .72); p.position.set(s * .015, -.006, -.010);
    for (let k = 0; k < 4; k++) { const f = add(new THREE.CapsuleGeometry(.0098 - k * .0005, .032, 5, 12), glove, h); f.position.set(-s * .001, .027 - k * .0192, .0165); f.rotation.z = Math.PI / 2 + s * .12; f.rotation.y = s * .35; const n = add(new THREE.SphereGeometry(.0088, 8, 6), knuckle, h); n.position.set(s * .019, .029 - k * .0192, .0165); n.scale.set(1, .8, .7); }
    const th = add(new THREE.CapsuleGeometry(.0112, .034, 5, 12), glove, h); th.position.set(-s * .015, .041, .014); th.rotation.z = s * 1.05;
    const w = new THREE.Object3D(); w.position.set(s * .03, -.036, 0); h.add(w);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, 1, 18, 1, true), suit); arm.receiveShadow = true; arm.castShadow = !LITE(); root.add(arm);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.034, .036, .035, 18), glove); root.add(cuff);
    wrists.push({ w, arm, cuff, elbow: new THREE.Vector3(-.12, .44, s * .32) });
  }
  if (LITE()) { bake(wheel); bake(panel, o => o === face); }
  const A = new THREE.Vector3(), D = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return { root, cv, tex, turn(a) { wheel.rotation.z = -a; root.updateMatrixWorld(true);
    for (const r of wrists) { r.w.getWorldPosition(A); root.worldToLocal(A); D.copy(A).sub(r.elbow); const L = D.length(); D.normalize(); r.arm.position.copy(r.elbow).addScaledVector(D, L / 2); r.arm.scale.y = L; r.arm.quaternion.setFromUnitVectors(up, D); r.cuff.position.copy(A).addScaledVector(D, -.012); r.cuff.quaternion.copy(r.arm.quaternion); } } };
}
