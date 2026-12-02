// 生成商店截图：1280×800，5 个界面 × 中英两版，输出到 store-shots/
//
// 做法：起一个本地静态服务托管 extension/，用无头 Chrome 打开
// extension/tests/store.html（左边文案 + 右边真实界面 iframe），等页面自己把
// 目标屏幕切好并置 title=READY 后整屏截图。界面是真实 DOM，不是拼图。
//
// 用法：node tools/make-store-shots.mjs [--only=en]

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const EXT = path.join(ROOT, 'extension');
const OUT = path.join(ROOT, 'store-shots');
const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'google-chrome'
];

const SHOTS = ['report', 'swipe', 'move', 'write', 'resume'];
const LANGS = ['en', 'zh'];
const PORT = 4399;
const CDP_PORT = 4399 + 1;
const WIDTH = 1280;
const HEIGHT = 800;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice('--only='.length).split(',') : null;

function findChrome() {
  for (const candidate of CHROME_CANDIDATES) {
    if (candidate.includes('/') ? existsSync(candidate) : true) {
      if (candidate === 'google-chrome') return candidate;
      if (existsSync(candidate)) return candidate;
    }
  }
  throw new Error('Chrome not found — install Chrome or edit CHROME_CANDIDATES');
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'src/app/index.html';
      const full = path.join(EXT, rel);
      if (!full.startsWith(EXT)) throw new Error('outside root');
      const body = await readFile(full);
      res.writeHead(200, { 'content-type': TYPES[path.extname(full)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('not found');
    }
  });
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve(server)));
}

function connect(url) {
  const ws = new WebSocket(url);
  const pending = new Map();
  let seq = 0;
  const ready = new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      seq += 1;
      pending.set(seq, resolve);
      ws.send(JSON.stringify({ id: seq, method, params }));
    });
  return { ready, send, close: () => ws.close() };
}

async function shoot({ browser, shot, lang }) {
  const query = `shot=${shot}&lang=${lang}`;
  const target = `http://127.0.0.1:${PORT}/tests/store.html?${query}`;
  const page = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?${encodeURIComponent(target)}`, { method: 'PUT' }).then((r) => r.json());
  const tab = connect(page.webSocketDebuggerUrl);
  await tab.ready;
  await tab.send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });

  // 等预览页把目标屏幕渲染好，截图脚本会在完成时把 title 设成 READY
  let ready = false;
  for (let i = 0; i < 200; i += 1) {
    const res = await tab.send('Runtime.evaluate', { expression: 'document.title', returnByValue: true });
    if (res.result?.result?.value === 'READY') {
      ready = true;
      break;
    }
    await sleep(100);
  }
  if (!ready) throw new Error(`${shot}-${lang}: preview never became ready`);

  const png = await tab.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const file = path.join(OUT, `${shot}-${lang}.png`);
  await writeFile(file, Buffer.from(png.result.data, 'base64'));
  await fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${page.id}`).catch(() => {});
  tab.close();
  return file;
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const server = await startServer();
  const profile = mkdtempSync(path.join(tmpdir(), 'bc-shots-'));
  const chrome = findChrome();
  const child = spawn(
    chrome,
    [
      '--headless=new',
      '--hide-scrollbars',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--window-size=${WIDTH},${HEIGHT}`,
      `--user-data-dir=${profile}`,
      `--remote-debugging-port=${CDP_PORT}`,
      'about:blank'
    ],
    { stdio: 'ignore' }
  );

  try {
    let version = null;
    for (let i = 0; i < 80 && !version; i += 1) {
      try {
        const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`);
        if (res.ok) version = await res.json();
      } catch {
        await sleep(200);
      }
    }
    if (!version) throw new Error('Chrome did not expose a debugging port');

    const browser = connect(version.webSocketDebuggerUrl);
    await browser.ready;

    for (const lang of LANGS) {
      for (const shot of SHOTS) {
        if (only && !only.includes(lang)) continue;
        const file = await shoot({ browser, shot, lang });
        console.log('wrote', path.relative(ROOT, file));
      }
    }

    browser.close();
  } finally {
    child.kill();
    server.close();
    await sleep(300);
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      /* windows sometimes keeps the profile locked; harmless */
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
