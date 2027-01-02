// Acceptance in a real browser: node tests/browser.mjs [name ...]   (needs Chrome or Edge; CHROME=path to choose one)
// Real: pages, clicks, keys, touch, drawing, storage. Simulated: laps are shortened by carrying cars along the centreline and
// by running game.frame() faster than real time, which the lines below call "carried".
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { pathToFileURL } from 'node:url';
import { launch, serve, sleep } from './support/chrome.mjs';

const here = import.meta.dirname, GAME = path.join(here, '../..'), OUT = path.join(here, 'out'), FILE = path.join(GAME, 'index.html');
// served from the folder above the repository, so the address is the published one: /my_games/f1_racing/ (whatever the folder is called here)
const REPO = path.resolve(GAME, '..'), site = await serve(path.dirname(REPO), url => url.startsWith('/my_games/') && !url.endsWith('/') ? path.join(REPO, url.slice(10)) : url === '/my_games/f1_racing/' ? page_ : null);
let page_ = FILE; const URL_ = site.base + '/my_games/f1_racing/';
const TRACKS = ['Apex GP', 'Spa', 'Sepang', 'Monza', 'Silverstone', 'Monaco'], NO_GL = ['--disable-3d-apis'];
const HELP = `window.T = { get g() { return apexGP.game; },
  carry(c, a, b) { const g = T.g, n = Math.ceil(Math.abs(b - a) * g.track.pts.length); for (let k = 0; k <= n; k++) { const N = g.track.pts.length, i = ((Math.round(N * (a + (b - a) * k / n)) % N) + N) % N, p = g.track.pts[i]; Object.assign(c, { x: p.x, y: p.y, a: Math.atan2(p.uy, p.ux), vx: 0, vy: 0, av: 0, nearIdx: i }); g.frame(.016); } },
  lights() { while (T.g.countdown > 0) T.g.frame(.05); },
  win() { const g = T.g; T.lights(); for (let l = 0; g.state.live && l < 9; l++) T.carry(g.car, l ? .002 : -.002, 1.002); } };`;
const ready = async (p, url) => { await p.open(url); await p.until('!!window.apexGP'); await p.run(HELP); await sleep(400); };
const S = (p, x) => p.run(`(() => { const g = apexGP.game; return ${x}; })()`);
const offlineCopy = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'apexgp-file-')); fs.copyFileSync(FILE, path.join(d, 'index.html')); return d; };
const offline = p => p.S('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
const realErrors = p => p.log.errors.filter(e => !/WebGL|using 2D/.test(e));

// every circuit chosen by click and started; 0 and 7 rivals; the picture is not empty
async function allCircuits(p, gl) {
  for (let i = 0; i < 6; i++) {
    await p.click(`#trackPick [data-i="${i}"]`); await p.until(`apexGP.game.trackIndex === ${i} && !document.querySelector('#fade').classList.contains('on')`, 'circuit ' + i);
    await p.click(`#oppPick [data-n="${i % 2 ? 7 : 0}"]`); if (i === 0) await p.click('#qualiPick [data-q="0"]');
    await p.click('#ovBtn'); assert.equal(await S(p, 'g.state.phase'), 'race'); await p.run('T.lights()'); await p.down('w'); await p.until('apexGP.game.clock.now > 700'); await p.up('w');
    const r = JSON.parse(await S(p, 'JSON.stringify([g.track.name, g.allCars.length, Math.hypot(g.car.vx, g.car.vy), !!apexGP.graphics.three])'));
    assert.equal(r[0], TRACKS[i]); assert.equal(r[1], i % 2 ? 8 : 1); assert.ok(r[2] > 1, 'moves'); assert.equal(r[3], gl);
    await p.press('p'); await p.click('#bMenu'); assert.equal(await S(p, 'g.state.phase'), 'menu');
  }
}
async function keysAndPause(p) {
  await p.press('r'); assert.equal(await S(p, 'g.state.phase'), 'menu', 'R ignored in the menu'); assert.equal(await p.run('getComputedStyle(document.querySelector("#overlay")).display'), 'flex');
  await S(p, 'g.setRivals(5), g.setQuali(true)'); await p.down('Enter'); for (let i = 0; i < 8; i++) await p.down('Enter', true); await p.up('Enter'); assert.equal(await S(p, 'g.state.phase'), 'quali', 'held Enter starts once and skips nothing');
  await p.run('T.lights()'); await p.down('p'); for (let i = 0; i < 7; i++) await p.down('p', true); await p.up('p'); assert.equal(await S(p, 'g.state.paused'), true, 'held P pauses once');
  const before = await S(p, 'JSON.stringify([g.clock.now, g.allCars.map(c => [c.x, c.y, c.lap])])');
  for (const sel of ['#oppPick [data-n="0"]', '#modePick [data-m="1"]', '#trackPick [data-i="4"]', '#diffPick [data-d="hard"]', '#qualiPick [data-q="0"]']) { assert.equal(await p.run(`document.querySelector('${sel}').disabled`), true); await p.click(sel); await p.run(`document.querySelector('${sel}').disabled = false; document.querySelector('${sel}').click()`); }
  await p.press('Enter'); await sleep(900); assert.equal(await S(p, 'JSON.stringify([g.clock.now, g.allCars.map(c => [c.x, c.y, c.lap])])'), before); assert.equal(await S(p, 'g.champMode'), false);
  await p.press('r'); assert.equal(await S(p, 'g.state.paused'), false); assert.equal(await p.run('getComputedStyle(document.querySelector("#overlay")).display'), 'none', 'R closes the pause screen');
  await p.press('p'); await p.click('#bMenu');
}
// Enter after any click in the menu, or with a setup button focused from the keyboard, starts; a focused fold-out only opens
async function enterStarts(p) {
  const back = async () => { await p.press('p'); await p.click('#bMenu'); };
  for (const sel of ['#trackPick .on', '#oppPick .on', '#diffPick .on', '#overlay summary']) { await p.click(sel); await p.press('Enter'); assert.notEqual(await S(p, 'g.state.phase'), 'menu', 'Enter after clicking ' + sel); await back(); }
  await p.run('document.querySelector("#diffPick .on").focus()'); await p.press('Enter'); assert.notEqual(await S(p, 'g.state.phase'), 'menu'); await back();
  await p.run('document.querySelector("#overlay summary").focus()'); await p.press('Enter'); assert.equal(await S(p, 'g.state.phase'), 'menu'); await p.run('document.activeElement.blur()');
}
async function languages(p) {
  for (const [l, html, word] of [['en', 'en', 'RIVALS'], ['vi', 'vi', 'ĐỐI THỦ'], ['zh', 'zh-Hant', '對手']]) {
    await p.run(`(() => { const s = document.querySelector('#langPick'); s.value = '${l}'; s.dispatchEvent(new Event('change')); })()`);
    assert.equal(await p.run('document.documentElement.lang'), html); assert.equal(await p.run('document.querySelector("#oppPick .picklabel").textContent'), word); assert.ok(!(await p.run('document.querySelector("#overlay").innerText')).includes('undefined'));
  }
}
const withBrowser = async (args, opts, fn) => { const b = await launch(args); try { return await fn(await b.page(opts), b); } finally { await b.close(); } };

const TESTS = {
  // the published address, 3D
  site: () => withBrowser([], {}, async p => {
    await ready(p, URL_); assert.ok(await p.run('!!apexGP.graphics.three')); await allCircuits(p, true);
    assert.deepEqual([...new Set(p.log.requests)].filter(u => !u.endsWith('favicon.ico')), [URL_], 'nothing else is loaded'); assert.deepEqual(p.log.errors, []);
  }),
  keys: () => withBrowser([], {}, async p => { await ready(p, URL_); await keysAndPause(p); await enterStarts(p); await languages(p);
    await p.press('Enter'); await p.run('T.lights()'); const v = await p.run('apexGP.graphics.three.view'); await p.press('v'); assert.notEqual(await p.run('apexGP.graphics.three.view'), v); assert.deepEqual(p.log.errors, []);
    await p.run('apexGP.graphics.three.frame = () => { throw new Error("WebGL lost (test)"); }'); await sleep(300); assert.equal(await p.run('apexGP.graphics.three'), null); const t = await S(p, 'g.clock.now'); await sleep(300); assert.ok(await S(p, 'g.clock.now') > t, '2D takes over and the race goes on'); await p.shot(path.join(OUT, 'fallback.png')); }),
  // one HTML file in an empty folder, no network, 3D and then 2D
  file3d: () => offlineRun([], true), file2d: () => offlineRun(NO_GL, false),
  // qualifying -> race -> result, season over a reload, telemetry download (carried)
  season: () => withBrowser([], {}, async (p, b) => {
    const dl = fs.mkdtempSync(path.join(os.tmpdir(), 'apexgp-dl-')); await b.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl });
    await ready(p, URL_); await S(p, 'g.setRivals(7)'); await p.press('Enter'); await p.run('T.win()'); assert.equal(await S(p, 'g.state.phase'), 'quali-result'); await sleep(200); await p.shot(path.join(OUT, 'quali.png'));
    await p.press('Enter'); assert.equal(await S(p, 'g.state.phase'), 'race'); await p.run('T.win()'); assert.equal(await S(p, 'g.state.phase'), 'result'); await sleep(200); await p.shot(path.join(OUT, 'result.png'));
    await p.press('g'); let f; for (let i = 0; i < 40 && !f; i++) { await sleep(100); f = fs.readdirSync(dl).find(n => n.endsWith('.json')); } const t = JSON.parse(fs.readFileSync(path.join(dl, f))); assert.equal(f, 'apex-telemetry-apex-gp.json'); assert.ok(t.samples.length > 500); fs.rmSync(dl, { recursive: true });
    await p.press('p'); await p.click('#bMenu'); await p.click('#modePick [data-m="1"]'); await p.click('#qualiPick [data-q="0"]'); await p.press('Enter'); await p.run('T.win()'); assert.equal(await S(p, 'g.champ.pts.You'), 25); await sleep(200); await p.shot(path.join(OUT, 'champ.png'));
    await p.press('r'); await p.run('T.win()'); assert.equal(await S(p, 'g.champ.pts.You'), 25, 'a round pays once');
    await ready(p, URL_); assert.equal(await S(p, 'g.champMode'), true); assert.equal(await S(p, 'g.champ.round'), 1); assert.equal(await S(p, 'g.track.name'), 'Spa'); assert.match(await p.run('document.querySelector("#ovBtn").textContent'), /2\/6/);
    for (let r = 2; r <= 6; r++) { await p.press('Enter'); await p.run('T.win()'); assert.equal(await S(p, 'g.champ.round'), r); } await p.press('Enter'); await sleep(200); assert.equal(await S(p, 'g.state.phase'), 'champion'); await p.shot(path.join(OUT, 'champion.png')); await p.press('Enter'); assert.equal(await S(p, 'g.state.phase'), 'menu'); assert.equal(await p.run('localStorage.getItem("apexgp-champ6")'), null); assert.deepEqual(p.log.errors, []);
  }),
  // a phone: touch driving, buttons, result button
  touch: () => withBrowser([], { width: 390, height: 844, mobile: true }, async p => {
    await ready(p, URL_); await S(p, 'g.setQuali(false)'); await p.click('#ovBtn'); await p.run('T.lights()'); await sleep(200);
    const off = await p.touch('#bGas', 600); assert.equal(await S(p, 'g.input.gas'), 1); assert.ok(await S(p, 'Math.hypot(g.car.vx, g.car.vy)') > 1); await p.shot(path.join(OUT, 'phone.png')); await off(); await sleep(50); assert.equal(await S(p, 'g.input.gas'), 0);
    // pit stop: the car is put in the box, the 2.6 s of work run in real time
    await S(p, 'Object.assign(g.car, { x: g.track.pit.boxX, y: g.track.pit.boxY, vx: 0, vy: 0, av: 0, nearIdx: 8 })'); await p.click('#bTyre'); const kind = await S(p, 'g.pit.next'); assert.notEqual(kind, 'medium'); await p.until('apexGP.game.pit.stop > 0', 'crew'); await p.shot(path.join(OUT, 'pit.png')); await p.until('apexGP.game.pit.done', 'tyres on'); assert.equal(await S(p, 'g.car.tyre.compound'), kind);
    await p.click('#bPause'); assert.equal(await S(p, 'g.state.paused'), true); await p.click('#ovBtn'); await p.click('#bReset'); assert.ok(await S(p, 'g.countdown') > 2); await p.run('T.win()'); await sleep(300); assert.equal(await p.run('getComputedStyle(document.querySelector("#bNext")).display'), 'block'); await p.click('#bNext'); assert.equal(await S(p, 'g.state.phase'), 'race'); assert.deepEqual(p.log.errors, []);
  }),
  blocked: () => withBrowser(NO_GL, { init: 'Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } });' }, async p => {
    await ready(p, URL_); assert.equal(await p.run('document.querySelectorAll("#trackPick button").length'), 6); await allCircuits(p, false); await languages(p); assert.deepEqual(realErrors(p), []);
  }),
  // saves written by an older index.html at the same address (BASELINE=path to it), then the new one opened
  saves: () => withBrowser(NO_GL, {}, async p => {
    const old = process.env.BASELINE; if (old) page_ = old; await p.open(URL_); await p.until('document.querySelectorAll("#trackPick button").length === 6');
    await p.run(old ? 'setRivals(3); setDifficulty("hard"); setQuali(false); savePick(4); champ = { round: 2, pts: { You: 43, McLaren: 33 }, diff: "hard", rivals: 3 }; saveChamp(); localStorage.setItem(bestKey(2), 101234); localStorage.setItem("apexgp-lang", "vi"); localStorage.setItem("apexgp3d-gfx", "low"); 0'
      : 'Object.entries({ "apexgp-rivals": 3, "apexgp-diff": "hard", "apexgp-quali": "off", "apexgp-track6": 4, "apexgp-champ6": JSON.stringify({ round: 2, pts: { You: 43, McLaren: 33 }, diff: "hard", rivals: 3 }), "apexgp-best:Sepang:real": 101234, "apexgp-lang": "vi", "apexgp3d-gfx": "low" }).forEach(e => localStorage.setItem(...e))');
    page_ = FILE; await ready(p, URL_); const r = JSON.parse(await S(p, 'JSON.stringify([g.champMode, g.champ.round, g.champ.pts.You, g.numRivals, g.difficulty, g.qualiOn, g.singlePick, g.track.name, g.best, document.documentElement.lang])'));
    assert.deepEqual(r, [true, 2, 43, 3, 'hard', false, 4, 'Sepang', 101234, 'vi']); await p.press('Enter'); assert.equal(await S(p, 'g.trackIndex'), 2); assert.equal(await S(p, 'g.allCars.length'), 4);
    await p.open(site.base + '/my_games/f1_racing/the-science.html'); assert.equal(await p.run('document.documentElement.lang'), 'vi'); await p.run('(() => { const s = document.querySelector("#langPick"); s.value = "en"; s.dispatchEvent(new Event("change")); })()'); await ready(p, URL_); assert.equal(await p.run('document.documentElement.lang'), 'en');
    return old ? 'written by the old release' : 'written by hand (no BASELINE given)';
  }),
};
async function offlineRun(args, gl) {
  const dir = offlineCopy();
  try { await withBrowser(args, {}, async p => { await offline(p); await ready(p, pathToFileURL(path.join(dir, 'index.html')).href); await allCircuits(p, gl); if (!gl) await keysAndPause(p); await p.click('#trackPick [data-i="5"]'); await sleep(1500); await p.press('Enter'); assert.notEqual(await S(p, 'g.state.phase'), 'menu', 'Enter starts after clicking the circuit already chosen'); await p.run('T.lights()'); await sleep(300); await p.shot(path.join(OUT, gl ? 'file3d.png' : 'file2d.png'));
    assert.equal(p.log.requests.filter(u => !u.startsWith('file:')).length, 0); assert.deepEqual(realErrors(p), []); }); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TESTS); let failed = 0; const todo = names.filter(n => n !== 'saves');
const one = async n => { const t = Date.now(); try { const note = await TESTS[n](); console.log(`ok   ${n} ${((Date.now() - t) / 1000).toFixed(0)}s ${note ?? ''}`); } catch (e) { failed++; console.log(`FAIL ${n}: ${e.stack.split('\n').slice(0, 8).join('\n')}`); } };
await Promise.all(Array.from({ length: 3 }, async () => { while (todo.length) await one(todo.shift()); }));     // three browsers at a time
if (names.includes('saves')) await one('saves');                                                                // swaps the served page, so it runs alone
site.close(); process.exit(failed ? 1 : 0);
