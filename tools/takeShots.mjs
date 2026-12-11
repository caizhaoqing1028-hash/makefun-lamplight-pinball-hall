// Screenshots of the game itself: serves game/, opens each scene of shots.json in headless
// Chrome at 1280 x 720 over the DevTools protocol, waits for the frame to settle and saves it
// as a JPEG under 256 KiB in screenshots/ (or --out <dir>). Nothing is edited after capture.
//   node tools/takeShots.mjs [--out dir] [--only name] [--url "?shot=cover"]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, mkdtempSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i === -1 ? dflt : args[i + 1]; };
const outDir = opt('out', join(here, 'screenshots'));
const only = opt('only', null);
const single = opt('url', null);
const port = 8051;
const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((p) => existsSync(p));

const shots = single ? [{ name: opt('name', 'probe.jpg'), query: single, wait: Number(opt('wait', 2500)) }]
  : JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8')).filter((s) => !only || s.name === only);

const server = spawn(process.execPath, [join(here, 'serve.ts'), '--port', String(port)], { stdio: 'ignore' });
const profile = mkdtempSync(join(tmpdir(), 'lamplight-shots-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9339', `--user-data-dir=${profile}`,
  '--hide-scrollbars', '--mute-audio', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:9339/json/list')).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id); }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const n = ++id;
    waiting.set(n, resolve);
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  return new Promise((resolve) => { ws.onopen = () => resolve({ send, close: () => ws.close() }); });
}

try {
  await sleep(600);
  const cdp = await connect(await target());
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  mkdirSync(outDir, { recursive: true });
  for (const s of shots) {
    await cdp.send('Page.navigate', { url: `http://localhost:${port}/${s.query}` });
    await sleep(s.wait ?? 3000);
    let quality = 90;
    let data;
    for (;;) {
      const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality, clip: { x: 0, y: 0, width: 1280, height: 720, scale: 1 } });
      data = Buffer.from(r.result.data, 'base64');
      if (data.length <= 255 * 1024 || quality <= 40) break;
      quality -= 4;
    }
    writeFileSync(join(outDir, s.name), data);
    console.log(`${s.name}: ${(data.length / 1024).toFixed(0)} KiB at quality ${quality} (${s.query})`);
  }
  cdp.close();
} finally {
  chrome.kill();
  server.kill();
}
