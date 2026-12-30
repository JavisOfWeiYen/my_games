import { THREE, Q } from './util.js';
import { THEMES } from './themes.js';
export let TH = THEMES['Apex GP']; TH.id = 'Apex GP';
export const setTheme = name => { TH = THEMES[name] || THEMES['Apex GP']; TH.id = name; return TH; };
export const v3 = a => `vec3(${(a.isColor ? [a.r, a.g, a.b] : a.isVector3 ? [a.x, a.y, a.z] : a).map(n => n.toFixed(5)).join(',')})`;
const lin = h => v3(new THREE.Color(h));
export const sunDir = () => new THREE.Vector3(Math.cos(TH.az) * Math.cos(TH.alt), Math.sin(TH.alt), Math.sin(TH.az) * Math.cos(TH.alt));
// Haze picks up the sun's colour when you look toward it, so fogged ground meets the sky without a seam.
export const haze = () => `vec3 hazeCol(vec3 d, vec3 s){ float k=pow(max(dot(normalize(vec3(d.x,0.,d.z)+1e-5),normalize(vec3(s.x,0.,s.z)))*.5+.5,0.),3.); return mix(${v3(TH.cool)},${v3(TH.warm)},k); }`;
export const fogK = () => (TH.fog * TH.fog).toExponential(5);
export const lightFn = () => `vec3 amb(vec3 n){ return mix(${lin(TH.hemiG)},${lin(TH.hemiS)},n.y*.5+.5)*${(TH.hemiI * .3183).toFixed(5)}; } vec3 dirL(vec3 n,vec3 S){ return max(dot(n,S),0.)*${lin(TH.sun)}*${(TH.sunI * .3183).toFixed(5)}; }`;
// materials compiled for one circuit must not be reused for another: the haze colours are baked into the shader
THREE.Material.prototype.customProgramCacheKey = function () { return this.onBeforeCompile.toString() + TH.id; };
export function patchFog(s) {
  const C = THREE.ShaderChunk; patchFog.tm ||= C.tonemapping_fragment;
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogV, vHz;\n' + haze() + '\n#endif';
  C.fog_vertex = `#ifdef USE_FOG\nvFogV = mvPosition.xyz; vHz = hazeCol((vec4(vFogV,0.)*viewMatrix).xyz,${v3(s)});\n#endif`;
  C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor; varying vec3 vFogV, vHz; uniform float fogDensity;\n#endif';
  C.tonemapping_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb = mix(vHz, gl_FragColor.rgb, exp(-fogDensity*fogDensity*dot(vFogV,vFogV)));\n#endif\n' + patchFog.tm;
  C.fog_fragment = '';
}
export function makeSky(renderer, sun) {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { S: { value: sun } },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 S; ${haze()}
    float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
    void main(){ vec3 v=normalize(d); float h=v.y, c=max(dot(v,S),0.), G=${TH.glow.toFixed(3)};
      vec3 hz=hazeCol(v,S);
      vec3 col=mix(hz, ${v3(TH.mid)}, smoothstep(0.,.32,h)); col=mix(col, ${v3(TH.zen)}, smoothstep(.2,1.,h));
      col+=(vec3(1.,.62,.32)*pow(c,6.)*.28+vec3(1.,.75,.45)*pow(c,60.)*.7)*G;
      if(h>.01){ vec2 p=v.xz/(h+.16)*1.15; float a=fbm(p+3.7), b=fbm(p+3.7+normalize(S.xz)*.16);
        float den=smoothstep(${TH.cloud[0].toFixed(3)},${TH.cloud[1].toFixed(3)},a)*smoothstep(.015,.16,h); float lit=clamp((a-b)*3.2+.55,0.,1.);
        vec3 cc=mix(${v3(TH.cloudD)},${v3(TH.cloudL)},lit)+vec3(1.,.6,.3)*pow(c,8.)*.8*G; col=mix(col,cc,den*.86); }
      vec2 az=normalize(v.xz)*3.; float land=mix(smoothstep(.45,-.15,normalize(v.xz).y),1.,${TH.south.toFixed(1)});
      float r1=(.018+${TH.ridge[0].toFixed(3)}*fbm(az*1.4+9.))*land-.01*(1.-land), r2=(.004+${TH.ridge[1].toFixed(3)}*fbm(az*3.1+2.))*land-.01*(1.-land);
      col=mix(mix(${v3(TH.ridgeC[0])},hz,.55), col, smoothstep(r1-.0012,r1+.0012,h));
      col=mix(mix(${v3(TH.ridgeC[1])},hz,.38), col, smoothstep(r2-.001,r2+.001,h));
      col=mix(col,hz,1.-smoothstep(-.004,.012,h));
      col+=(vec3(1.5,1.05,.65)*pow(c,900.)*2.5+vec3(16.,12.,8.)*smoothstep(.99975,.9999,c)*step(r1,h))*min(1.,G*1.6);
      if(h<-.03) col=mix(col,vec3(.10,.12,.06),smoothstep(-.03,-.25,h));
      gl_FragColor=vec4(col,1.); }` });
  const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), mat));
  const rt = new THREE.WebGLCubeRenderTarget(Q.level === 'low' ? 512 : 1024, Q.level === 'high' ? { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter } : { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F' });
  new THREE.CubeCamera(.1, 50, rt).update(renderer, sc);
  const pm = new THREE.PMREMGenerator(renderer), envRT = pm.fromScene(sc, 0, .1, 50); pm.dispose();
  return { background: rt.texture, env: envRT.texture, dispose() { rt.dispose(); envRT.dispose(); mat.dispose(); sc.children[0].geometry.dispose(); } };
}
