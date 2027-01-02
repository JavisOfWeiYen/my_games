import { TH } from './sky.js';
import { MESH } from './carmesh.js';
import { THREE, Q, SM, merge, box, rod, tinted, canvasTex, bake } from './util.js';
const mats = {}, LITE = () => Q.level !== 'high';
export const setCarSky = t => { mats.sky = t; };
export function initCarMats(sky) {
  mats.sky = sky || new THREE.CubeTexture(); const hi = Q.level === 'high';
  mats.carbon = new (hi ? THREE.MeshPhysicalMaterial : THREE.MeshLambertMaterial)({ color: hi ? '#15171b' : '#2f3239', ...(hi ? { roughness: .42, metalness: .2, clearcoat: .5, clearcoatRoughness: .3 } : {}), vertexColors: true, side: THREE.DoubleSide });
  mats.rubber = SM({ color: hi ? '#17181a' : '#2c2d31', roughness: .86 });
  mats.black = SM({ color: hi ? '#050608' : '#101216', roughness: .9 });
}
// ---- bodywork modelled in Blender (blender/model.py), three levels of detail, light occlusion stored per corner ----
const raw = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
let shared;
function unpack(m, flip) { const p = raw(m.p, Int16Array), d = raw(m.d, Int8Array), a = raw(m.a, Uint8Array), k = raw(m.k, Uint8Array), i = raw(m.i, Uint16Array).slice(), n = m.n, P = new Float32Array(n * 3), N = new Float32Array(n * 3), X = new Float32Array(n * 2);
  for (let v = 0; v < n; v++) { for (let c = 0; c < 3; c++) { const s = flip && c === 2 ? -1 : 1; P[v * 3 + c] = p[v * 3 + c] / 1e4 * s; N[v * 3 + c] = d[v * 3 + c] / 127 * s; } X[v * 2] = k[v]; X[v * 2 + 1] = a[v] / 255; }
  if (flip) for (let t = 0; t < i.length; t += 3) { const q = i[t]; i[t] = i[t + 1]; i[t + 1] = q; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('pt', new THREE.BufferAttribute(X, 2)); g.setIndex(new THREE.BufferAttribute(i, 1)); return g; }
const without = (g, f) => { const o = new THREE.BufferGeometry(), a = g.index.array, k = g.attributes.pt, r = []; for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); for (let t = 0; t < a.length; t += 3) if (!f(k.getX(a[t]))) r.push(a[t], a[t + 1], a[t + 2]); o.setIndex(r); return o; };
// the front brake ducts turn with the wheels, so they are taken out of the body and hung on the steering hubs
const hubs = g => { const p = g.attributes.position, a = g.index.array, l = [[], [], []]; for (let t = 0; t < a.length; t += 3) { let h = 1, z = 0; for (let c = 0; c < 3; c++) { const v = a[t + c], q = p.getZ(v); z += q; if (Math.abs(q) < .645 || Math.hypot(p.getX(v) - 1.65, p.getY(v) - .35) > .262) h = 0; } l[h ? z > 0 ? 1 : 2 : 0].push(a[t], a[t + 1], a[t + 2]); }
  const mk = (ix, s) => { const o = new THREE.BufferGeometry(); if (!s) { for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(ix); return o; } for (const k in g.attributes) { const A = g.attributes[k], v = new Float32Array(ix.length * A.itemSize); ix.forEach((q, i) => { for (let c = 0; c < A.itemSize; c++) v[i * A.itemSize + c] = A.getComponent(q, c) - (k === 'position' ? [1.65, .35, s * .82][c] : 0); }); o.setAttribute(k, new THREE.BufferAttribute(v, A.itemSize)); } o.setIndex(ix.map((_, i) => i)); return o; }; return [mk(l[0], 0), mk(l[1], 1), mk(l[2], -1)]; };
const seen = g => { const o = new THREE.BufferGeometry(), p = g.attributes.position, n = g.attributes.normal, a = g.index.array, r = [], E = [-.12, 1.02]; for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); for (let t = 0; t < a.length; t += 3) { let x = -9, f = 0; for (let c = 0; c < 3; c++) { const v = a[t + c], dx = E[0] - p.getX(v), dy = E[1] - p.getY(v), dz = -p.getZ(v); x = Math.max(x, p.getX(v)); if (n.getX(v) * dx + n.getY(v) * dy + n.getZ(v) * dz > -.18 * Math.hypot(dx, dy, dz)) f = 1; } if (f && x > -.35) r.push(a[t], a[t + 1], a[t + 2]); } o.setIndex(r); return o; };
// far-away wheel: tyre, rim face and compound ring in about 200 triangles
function farWheel(r, w, side) { const h = w / 2, S = 16, pr = [[.24, -h * .8, 10], [r - .05, -h * .98, 10], [r, -h * .62, 10], [r, h * .62, 10], [r - .05, h * .98, 10], [r - .066, h, 13], [.24, h * .9, 10], [.2, h * .6, 11], [0, h * .75, 11]], P = [], N = [], X = [], I = [];
  pr.forEach(([rr, z, k], j) => { const a = pr[Math.max(0, j - 1)], b = pr[Math.min(pr.length - 1, j + 1)], dr = b[0] - a[0], dz = b[1] - a[1], q = Math.hypot(dr, dz); for (let i = 0; i <= S; i++) { const t = i / S * Math.PI * 2; P.push(rr * Math.cos(t), rr * Math.sin(t), z * side); N.push(dz / q * Math.cos(t), dz / q * Math.sin(t), -dr / q * side); X.push(k, 1); } });
  for (let j = 0; j < pr.length - 1; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1; side > 0 ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('pt', new THREE.Float32BufferAttribute(X, 2)); g.setIndex(I); return g; }
function geometry() {
  if (shared) return shared; const L = [0, 1, 2].map(l => unpack(MESH['L' + l])), [b0, ...hub] = hubs(L[0]); L[0] = b0;
  const W = (t, r, w) => [1, -1].map(side => [unpack(MESH[t + 0], side < 0), unpack(MESH[t + 1], side < 0), farWheel(r, w, side)]);
  return shared = { L, hub, own: without(L[0], k => k === 8 || k === 9), own1: seen(without(L[0], k => k === 8 || k === 9)), flap: unpack(MESH.flap), wF: W('FR', .35, .3), wR: W('RR', .36, .4) };
}
// one material for the whole car: the colour, gloss and pattern of each part are picked in the shader
const LIVERY = `
  float wd(float d){ float w=fwidth(d)+1e-5; return clamp(d/w+.5,0.,1.); }
  vec3 paint(vec3 p){ float z=abs(p.z), w=.128-.036*p.x; vec3 c=cB;
    float fr=wd(p.x-.45), side=wd(.62-p.x)*wd(z-.16), q=p.y-.13*p.x-.392, t=p.x+1.15*p.y+.62;
    c=mix(c,cH,max(max(fr*wd(w+.012-z),side*wd(.016-q)),wd(.03-t))); return mix(c,cA,max(max(fr*wd(w-z),side*wd(-q)),wd(-t))); }`;
const PICK = `
  float gl=1.; vec3 pc; int k=int(vP.x+.5);
  if(k==0){ pc=paint(vL); } else if(k==1) pc=cW; else if(k==2) pc=cE; else if(k==8) pc=cB;
  else if(k==3||k==9){ vec2 u=floor(vL.xz*70.); float n=mod(u.x+u.y,2.), f=clamp(1.2-fwidth(vL.x)*55.,0.,1.); pc=vec3(.019,.020,.023)*(1.+.55*n*f); gl=.35; }
  else if(k==4){ pc=vec3(.012,.013,.015); gl=.6; } else if(k==5){ pc=vec3(.026,.027,.031); gl=.05; } else if(k==7){ pc=vec3(.24,.23,.21); gl=.8; }
  else if(k==10){ pc=tc; gl=.04; } else if(k==11){ pc=vec3(.060,.063,.072); gl=.15; } else if(k==12){ pc=vec3(.55,.02,.02); gl=.6; } else if(k==13){ pc=rc; gl=.05; }
  else { pc=vec3(.004); gl=0.; }
  if((k==0||k==3||k==4||k==5||k==9)&&abs(vL.z)<.215&&vL.x>-.41&&vL.x<.56&&vL.y<.73&&vL.y>.2){ pc=vec3(.016,.017,.020); gl=0.; }
  float ao=vP.y; diffuseColor.rgb*=pc*mix(.22,1.,ao);`;
function carMat(L, ring, side = THREE.FrontSide) {
  const hi = Q.level === 'high', C = h => ({ value: new THREE.Color(h) }), m = new (hi ? THREE.MeshPhysicalMaterial : THREE.MeshPhongMaterial)({ color: '#fff', side, ...(hi ? { roughness: .4, metalness: .1, clearcoat: 1, clearcoatRoughness: .06 } : { shininess: 110, specular: '#8a8a8a', envMap: mats.sky, combine: THREE.MixOperation, reflectivity: .5 }) });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { cB: C(L.base), cA: C(L.accent), cW: C(L.wing), cH: C(L.hint || L.accent), cE: C(L.plate || (L.wing === L.base ? L.accent : L.base)), rc: { value: ring }, tc: C(hi ? '#17181a' : '#26272a') });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 pt; varying vec2 vP; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=pt; vL=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 cB,cA,cW,cH,cE,rc,tc; varying vec2 vP; varying vec3 vL;' + LIVERY).replace('#include <color_fragment>', PICK);
    if (hi) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.88,.34,gl);').replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n').replace('material.clearcoat = clearcoat;', 'material.clearcoat = clearcoat*gl*ao;');
    else s.fragmentShader = s.fragmentShader.replace('#include <specularmap_fragment>', 'float specularStrength=gl*smoothstep(.15,.75,ao);').replace('#include <envmap_fragment>', '{ float q=1.-abs(dot(normalize(vViewPosition),normal)); specularStrength*=.12+.88*q*q*q; }\n#include <envmap_fragment>'); };
  m.customProgramCacheKey = () => TH.id + 'car' + Q.level; return m;
}
const NUM = { You: 17, McLaren: 4, 'Red Bull': 1, Ferrari: 16, Mercedes: 63, 'Aston Martin': 14, Alpine: 10, Audi: 27 };
// racing number on the nose, fin and both wings: one small texture, one draw call
function decals(n, player) { const P = [], U = [], q = (c, x, y, w, h) => { const o = (a, b) => [0, 1, 2].map(i => c[i] + x[i] * a * w / 2 + y[i] * b * h / 2), v = [o(-1, -1), o(1, -1), o(1, 1), o(-1, 1)], t = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...v[i]); U.push(...t[i]); } };
  for (const s of [1, -1]) { q([-2.17, .82, s * .5215], [s, 0, 0], [0, 1, 0], .25, .17); q([-1.68, .80, s * .0085], [s, 0, 0], [0, 1, 0], .19, .125); q([2.20, .20, s * .98], [s, 0, 0], [0, 1, 0], .14, .09); }
  q([1.02, .651, 0], [0, 0, -1], [-.99, .12, 0], .19, .13);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
  return new THREE.Mesh(g, SM({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.FrontSide, map: canvasTex(128, 90, (x, w, h) => { x.fillStyle = '#f4f4ef'; x.font = 'italic 900 84px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, w / 2 - 3, h / 2 + 5); }) })); }
export function buildCar(c, player, livery) {
  const G = geometry(), g = new THREE.Group(), body = new THREE.Group(), ring = new THREE.Color('#fd4'), M = carMat(livery, ring), MW = carMat(livery, ring, THREE.DoubleSide); g.add(body);
  const shell = new THREE.Mesh(player ? G.own : G.L[0], M); shell.castShadow = !LITE(); shell.receiveShadow = true;
  const flap = new THREE.Mesh(G.flap.clone().translate(2.245, -.905, 0), M); flap.position.set(-2.245, .905, 0); flap.castShadow = !LITE();
  if (!player) {
    const hel = new THREE.Mesh(new THREE.SphereGeometry(.142, 18, 12), SM({ color: c.livery.hint || '#e8e4da', roughness: .25 })); hel.scale.set(1.12, 1.05, .95); hel.position.set(-.13, .84, 0); body.add(hel);
    const vis = new THREE.Mesh(new THREE.SphereGeometry(.147, 14, 5, Math.PI * .72, Math.PI * .56, Math.PI * .38, Math.PI * .2), SM({ color: '#0a0c10', roughness: .08 })); vis.scale.copy(hel.scale); vis.position.copy(hel.position); body.add(vis);
    const tor = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), SM({ color: '#2b3140', roughness: .9 })); tor.scale.set(.8, .75, 1); tor.position.set(-.13, .60, 0); body.add(tor); bake(body); 
  }
  body.add(shell, flap);
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, map: aoTex() })); ao.position.set(.15, .02, 0); g.add(ao); let cast = null; if (LITE()) { cast = new THREE.Mesh(ao.geometry, ao.material.clone()); cast.material.opacity = .8; cast.scale.set(.96, 1, 1.05); g.add(cast); }
  const label = new THREE.Mesh(new THREE.PlaneGeometry(.78, .11), SM({ transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: canvasTex(512, 74, (x, w, h) => { x.fillStyle = player ? '#ffc53a' : c.livery.wing === '#15171c' || c.livery.wing === '#1b1d22' || c.livery.base === '#0b1f5e' ? (c.livery.hint || '#fff') : '#fff'; x.font = 'italic 900 58px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(player ? 'APEX GP' : c.name.toUpperCase(), w / 2, h / 2 + 3); }) }));
  label.matrixAutoUpdate = false; label.matrix.makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-.83, .56, 0), new THREE.Vector3(-.56, -.83, 0)).setPosition(-.082, -.027, 0); flap.add(label);
  const num = decals(player ? 17 : NUM[c.name] || 9, player); body.add(num);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(.012, .085, .062), new THREE.MeshBasicMaterial({ color: '#300' })); lamp.position.set(-2.238, .3375, 0); body.add(lamp);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ff2a18', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); glow.scale.setScalar(.9); glow.position.set(-2.4, .34, 0); body.add(glow);
  const wheels = []; for (const f of [1, -1]) for (const s of [-1, 1]) { const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(f * 1.65, f > 0 ? .35 : .36, s * (f > 0 ? .82 : .775)); st.add(sp); const W = (f > 0 ? G.wF : G.wR)[s > 0 ? 0 : 1], o = new THREE.Mesh(W[0], MW), hub = f > 0 && new THREE.Mesh(G.hub[s > 0 ? 0 : 1], M); if (hub) st.add(hub); o.castShadow = !LITE(); o.receiveShadow = true; sp.add(o); g.add(st); wheels.push({ st, sp, o, W, hub, front: f > 0 }); }
  let lod = 0; const detail = d => { const l = player ? 0 : d < 13 ? 0 : d < 42 ? 1 : 2; if (l === lod) return; lod = l; shell.geometry = G.L[l]; for (const w of wheels) { w.o.geometry = w.W[l]; if (w.hub) w.hub.visible = l === 0; } num.visible = l < 2; };
  return { g, body, cast, view: ch => { shell.geometry = ch ? G.own : G.own1; flap.visible = num.visible = ch; }, wheels, flap, lamp, glow, detail, ringM: { color: ring }, roll: 0, pitch: 0, pvx: 0, spin: 0, drs: 0 };
}
const aoTex = () => mats.ao || (mats.ao = canvasTex(256, 128, x => { x.filter = 'blur(11px)'; x.fillStyle = 'rgba(0,0,0,.8)'; x.fillRect(38, 38, 172, 52); x.fillStyle = 'rgba(0,0,0,.75)'; for (const a of [48, 176]) for (const b of [22, 88]) x.fillRect(a, b, 32, 18); }));
export const glowTex = () => mats.glow || (mats.glow = canvasTex(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }));

// ---- driver's view: a fixed instrument panel (never turns), a plain round wheel below it ----
export function buildCockpit() {
  const root = new THREE.Group(), facing = (x, y, t) => { const g = new THREE.Group(); g.position.set(x, y, 0); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.sin(t), Math.cos(t), 0), new THREE.Vector3(-Math.cos(t), Math.sin(t), 0))); root.add(g); return g; };
  const hub = facing(.32, .668, .42), wheel = new THREE.Group(), panel = facing(.50, .805, .3); hub.add(wheel);
  const soft = SM({ color: '#25272b', roughness: .95 }), alloy = SM({ color: '#5a5f68', roughness: .5, metalness: .5 });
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
  if (LITE()) { bake(wheel); bake(panel, o => o === face); }
  return { root, cv, tex, turn(a) { wheel.rotation.z = -a; } };
}
