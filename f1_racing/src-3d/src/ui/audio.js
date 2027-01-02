// Engine sounds: the player's own, and one quieter voice per rival, louder the closer it is.
import { game } from '../app.js';
import { view } from '../rendering/view.js';
import { revInfo } from '../rendering/hud.js';
let actx, master, eOsc, eOsc2, eGain, eLfo, eLfoGain, audioReady = false, rivalVoices = [];
/** call from a click or key press: browsers only let sound start there */
export function initAudio() {
  if (actx) { actx.resume(); return; }
  try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = actx.createGain(); master.gain.value = 0.45; master.connect(actx.destination);
  const real = new Float32Array([0, 1, 0.5, 0.34, 0.42, 0.26, 0.2, 0.14]);
  const wave = actx.createPeriodicWave(real, new Float32Array(real.length));
  const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1600;
  eGain = actx.createGain(); eGain.gain.value = 0;
  eOsc = actx.createOscillator(); eOsc.setPeriodicWave(wave); eOsc.frequency.value = 55;
  eOsc2 = actx.createOscillator(); eOsc2.type = 'sine'; eOsc2.frequency.value = 27;
  const sub = actx.createGain(); sub.gain.value = 0.5;
  eOsc.connect(f); eOsc2.connect(sub); sub.connect(f); f.connect(eGain); eGain.connect(master);
  eLfo = actx.createOscillator(); eLfo.type = 'sawtooth'; eLfo.frequency.value = 25;
  eLfoGain = actx.createGain(); eLfoGain.gain.value = 0; eLfo.connect(eLfoGain); eLfoGain.connect(eGain.gain);
  // one quieter, panned voice per rival in the pool -> you hear cars near you, placed left/right
  rivalVoices = game.rivals.map(() => {
    const o = actx.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = 60;
    const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200;
    const g = actx.createGain(); g.gain.value = 0;
    const pan = actx.createStereoPanner ? actx.createStereoPanner() : null;
    o.connect(lp); lp.connect(g);
    if (pan) { g.connect(pan); pan.connect(master); } else { g.connect(master); }
    o.start();
    return { o, g, pan };
  });
  eOsc.start(); eOsc2.start(); eLfo.start(); audioReady = true;
}
export function updateAudio() {
  if (!audioReady) return;
  const live = game.state.live, now = actx.currentTime;
  // drive the engine note from the same gear/rpm the tach shows, so the pitch
  // climbs through a gear and drops on the up-shift (matching the dashboard)
  const { gear, rpm, speed } = revInfo();
  const spd = Math.min(1, speed / 92);
  const fr = 52 + gear * 6 + rpm * 150 + game.car.throttle * 15;
  eOsc.frequency.setTargetAtTime(fr, now, 0.05);
  eOsc2.frequency.setTargetAtTime(fr * 0.5, now, 0.05);
  eLfo.frequency.setTargetAtTime(Math.max(8, fr * 0.5), now, 0.05);
  const vol = live ? 0.06 + spd * 0.10 : 0;
  eGain.gain.setTargetAtTime(vol, now, 0.08);
  eLfoGain.gain.setTargetAtTime(live ? vol * 0.5 : 0, now, 0.08);
  // rival engines: pitch from each rival's speed, volume from how close it is, panned left/right
  const cs = Math.cos(view.camYaw), sn = Math.sin(view.camYaw);
  for (let i = 0; i < rivalVoices.length; i++) {
    const v = rivalVoices[i];
    if (!live || i >= game.aiCars.length) { v.g.gain.setTargetAtTime(0, now, 0.15); continue; }   // inactive rival -> silent
    const a = game.rivals[i];
    const dx = a.x - game.car.x, dy = a.y - game.car.y, dist = Math.hypot(dx, dy);
    const rspd = Math.hypot(a.vx, a.vy);
    v.o.frequency.setTargetAtTime(48 + Math.min(1, rspd / 70) * 150 + (a.throttle || 0) * 15, now, 0.1);
    const near = Math.max(0, 1 - dist / 48);                    // audible within ~48 m
    v.g.gain.setTargetAtTime(near * near * 0.06, now, 0.12);
    if (v.pan) v.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, (-dx * sn + dy * cs) / 18)), now, 0.12);
  }
}
