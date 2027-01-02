import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { THREE, mergeGeometries };
// quality tier shared by every module; set once before anything is built
export const Q = { level: 'mid' };
export const SM = o => { if (Q.level === 'high') return new THREE.MeshStandardMaterial(o); const { roughness, metalness, envMapIntensity, ...k } = o || {}; return new THREE.MeshLambertMaterial(k); };
export const clamp01 = v => Math.max(0, Math.min(1, v));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function canvasTex(w, h, draw) { const t = new THREE.CanvasTexture(canvas(w, h, draw)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Q.level === 'high' ? 4 : 1; return t; }
// Tileable noise: R broad fbm, G fine grain, B blade-like streaks, A medium blotches.
export function noiseTexture() {
  const S = 512, r = rng(7), d = new Uint8Array(S * S * 4);
  const layer = (fx, fy) => {
    const g = new Float32Array(fx * fy).map(() => r()), o = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S * fx, v = y / S * fy, i = u | 0, j = v | 0, a = smooth(0, 1, u - i), b = smooth(0, 1, v - j), i1 = (i + 1) % fx, j1 = (j + 1) % fy;
      o[y * S + x] = lerp(lerp(g[j * fx + i], g[j * fx + i1], a), lerp(g[j1 * fx + i], g[j1 * fx + i1], a), b);
    }
    return o;
  };
  const mix = ls => { const o = new Float32Array(S * S); let w = 0; for (const [fx, fy, k] of ls) { const l = layer(fx, fy); w += k; for (let i = 0; i < o.length; i++) o[i] += l[i] * k; } for (let i = 0; i < o.length; i++) o[i] = clamp01((o[i] / w - .5) * 1.6 + .5); return o; };
  const ch = [mix([[4, 4, 1], [8, 8, .55], [16, 16, .3], [32, 32, .16], [64, 64, .1]]), mix([[128, 128, .6], [256, 256, 1], [512, 512, .9]]), mix([[256, 48, 1], [180, 96, .8], [512, 128, .6]]), mix([[24, 24, 1], [48, 48, .7], [96, 96, .4]])];
  for (let i = 0; i < S * S; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = ch[c][i] * 255;
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Q.level === 'high' ? 4 : 2; t.needsUpdate = true; return t;
}
export function tinted(g, hex) { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
export function box(w, h, d, x, y, z, hex = '#fff', ry = 0, rz = 0) { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return tinted(g, hex); }
export function rod(a, b, r, hex = '#fff', seg = 6) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, D.length(), Q.level === 'high' ? seg : Math.min(seg, 5), 1, Q.level !== 'high'); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize())); g.translate(...A.add(B).multiplyScalar(.5).toArray()); return tinted(g, hex); }
export const merge = list => mergeGeometries(list.map(g => { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));

// collapse every plain-coloured mesh under a group into one mesh (one draw call); `keep` opts parts out
export function bake(group, keep = () => false) {
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), gs = [], dead = [];
  group.traverse(o => { if (!o.isMesh || keep(o)) return; const g = tinted(o.geometry.clone(), o.material.color); for (const n in g.attributes) if (!['position', 'normal', 'uv', 'color'].includes(n)) g.deleteAttribute(n); g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); gs.push(g); dead.push(o); });
  dead.forEach(o => o.removeFromParent()); const m = new THREE.Mesh(merge(gs), SM({ vertexColors: true, roughness: .85 })); m.receiveShadow = true; group.add(m); return m;
}
