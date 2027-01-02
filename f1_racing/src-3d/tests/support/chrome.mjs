// A small driver for an installed Chrome or Edge over its debugging port: no packages needed.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http';

const CANDIDATES = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
export const sleep = ms => new Promise(r => setTimeout(r, ms));
/** own empty profile each time, removed afterwards: never touches the person's browser data */
export async function launch(args = []) {
  const exe = CANDIDATES.find(p => p && fs.existsSync(p)); if (!exe) throw new Error('no Chrome or Edge found; set CHROME to its path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apexgp-'));
  const proc = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--window-size=1280,720', ...args, 'about:blank'], { stdio: 'ignore' });
  const portFile = path.join(dir, 'DevToolsActivePort'); let port;
  for (let i = 0; i < 150 && !port; i++) { await sleep(100); try { port = fs.readFileSync(portFile, 'utf8').split('\n')[0]; } catch { /* not yet */ } }
  if (!port) { proc.kill(); throw new Error('browser did not start'); }
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const waiting = new Map(), pages = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const w = waiting.get(d.id); waiting.delete(d.id); d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); } else pages.get(d.sessionId)?.(d.method, d.params); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const n = ++id; waiting.set(n, { ok, no }); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
  async function page({ width = 1280, height = 720, mobile = false, init } = {}) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const S = (m, p) => send(m, p, sessionId), log = { errors: [], requests: [] };
    pages.set(sessionId, (m, p) => {
      if (m === 'Runtime.exceptionThrown') log.errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
      if (m === 'Runtime.consoleAPICalled' && p.type === 'error') log.errors.push(p.args.map(a => a.value ?? a.description).join(' '));
      if (m === 'Network.requestWillBeSent' && !/^(data|blob):/.test(p.request.url)) log.requests.push(p.request.url);
      if (m === 'Page.javascriptDialogOpening') S('Page.handleJavaScriptDialog', { accept: true });
    });
    for (const d of ['Page', 'Runtime', 'Network']) await S(d + '.enable');
    await S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); if (mobile) await S('Emulation.setTouchEmulationEnabled', { enabled: true });
    if (init) await S('Page.addScriptToEvaluateOnNewDocument', { source: init });
    const run = async code => { const r = await S('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const until = async (code, what = code, ms = 20000) => { for (const t = Date.now(); ; await sleep(60)) { let v; try { v = await run(code); } catch { /* page loading */ } if (v) return v; if (Date.now() - t > ms) throw new Error('timed out: ' + what + (log.errors.length ? '\npage errors: ' + log.errors.join('\n') : '')); } };
    const at = sel => run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    const KEYS = { Enter: 13, ' ': 32, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39, ArrowDown: 40, Shift: 16 };
    const key = (type, k, autoRepeat = false) => S('Input.dispatchKeyEvent', { type, key: k, autoRepeat, windowsVirtualKeyCode: KEYS[k] ?? k.toUpperCase().charCodeAt(0), ...(type === 'keyDown' && k === 'Enter' ? { text: '\r' } : {}) });
    return { S, log, run, until,
      open: async url => { await S('Page.navigate', { url }); await until('document.readyState === "complete"'); },
      click: async sel => { const [x, y] = await at(sel); for (const type of ['mousePressed', 'mouseReleased']) await S('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); },
      touch: async (sel, ms = 0) => { const [x, y] = await at(sel); await S('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(ms); return () => S('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); },
      down: (k, rep) => key('keyDown', k, rep), up: k => key('keyUp', k), press: async k => { await key('keyDown', k); await key('keyUp', k); },
      shot: async file => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from((await S('Page.captureScreenshot', { format: 'png' })).data, 'base64')); } };
  }
  return { page, send, close: async () => { try { await send('Browser.close'); } catch { /* closing */ } await sleep(400); for (let i = 0; i < 20; i++) try { fs.rmSync(dir, { recursive: true, force: true }); return; } catch { await sleep(200); } } };
}
/** static files of `root`; `swap(url)` may return another file to serve */
export async function serve(root, swap = () => null) {
  const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png' };
  const srv = http.createServer((q, r) => {
    const url = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = swap(url) ?? path.join(root, url.endsWith('/') ? url + 'index.html' : url);
    if (!swap(url) && !path.resolve(f).startsWith(path.resolve(root))) return r.writeHead(403).end();
    fs.readFile(f, (e, b) => e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TYPE[path.extname(f)] ?? 'application/octet-stream' }).end(b));
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); return { base: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() };
}
