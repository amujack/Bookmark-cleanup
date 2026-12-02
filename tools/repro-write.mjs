// 在真实 Chrome + 真实 chrome.bookmarks 上跑一次 writeBack，用来复现/验证写入失败。
// 用法：node tools/repro-write.mjs
//
// Chrome 137 之后 --load-extension 被移除，改用 CDP 的 Extensions.loadUnpacked，
// 需要 --enable-unsafe-extension-debugging 与浏览器级 WebSocket。
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CANDIDATES = {
  chrome: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  edge: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
};
const CHROME = CANDIDATES[process.env.BROWSER || 'chrome'] || CANDIDATES.chrome;
if (!CHROME) throw new Error('no chrome/edge found');

const EXT = path.resolve('extension');
const PROFILE = mkdtempSync(path.join(tmpdir(), 'bc-repro-'));
const PORT = 9224;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function connect(url) {
  const ws = new WebSocket(url);
  const pending = new Map();
  let seq = 0;
  const ready = new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res) => {
      seq += 1;
      pending.set(seq, res);
      ws.send(JSON.stringify({ id: seq, method, params }));
    });
  return { ready, send, close: () => ws.close() };
}

async function waitFor(fn, tries = 60) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const v = await fn();
      if (v) return v;
    } catch { /* not ready */ }
    await sleep(300);
  }
  throw new Error(`timeout after ${tries} tries`);
}

const child = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  '--enable-unsafe-extension-debugging',
  `--user-data-dir=${PROFILE}`,
  `--remote-debugging-port=${PORT}`,
  'about:blank'
], { stdio: 'ignore' });

async function main() {
  const version = await waitFor(async () => {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
    return r.ok ? r.json() : null;
  });

  const browser = connect(version.webSocketDebuggerUrl);
  await browser.ready;
  const loaded = await browser.send('Extensions.loadUnpacked', { path: EXT });
  const extId = loaded.result?.id;
  if (!extId) throw new Error('loadUnpacked failed: ' + JSON.stringify(loaded));
  console.log('extension id:', extId);

  const page = await fetch(
    `http://127.0.0.1:${PORT}/json/new?chrome-extension://${extId}/tests/real-write.html`,
    { method: 'PUT' }
  ).then((r) => r.json());

  const tab = connect(page.webSocketDebuggerUrl);
  await tab.ready;
  await sleep(1000);

  const res = await tab.send('Runtime.evaluate', {
    expression: process.env.MODE === 'race3'
      ? '(async()=>{try{return await window.__race3();}catch(e){return "ERR "+e.message;}})()'
      : process.env.MODE === 'kill'
      ? '(async()=>{try{return await window.__killParent();}catch(e){return "ERR "+e.message;}})()'
      : process.env.MODE === 'race2'
      ? '(async()=>{try{return await window.__race2();}catch(e){return "ERR "+e.message;}})()'
      : process.env.MODE === 'race'
      ? '(async()=>{try{return await window.__race();}catch(e){return "ERR "+e.message;}})()'
      : process.env.MODE === 'stress'
      ? '(async()=>{try{return await window.__stress();}catch(e){return "ERR "+e.message;}})()'
      : process.env.MODE === 'twice'
      ? '(async()=>{const a=await window.__run();const b=await window.__run();return a+"\\n=== second run ===\\n"+b;})()'
      : process.env.MODE === 'probe'
      ? 'window.__probe ? window.__probe() : "no __probe"'
      : 'window.__run ? window.__run() : "no __run"',
    awaitPromise: true,
    returnByValue: true
  });
  let value = res.result?.result?.value;
  if (value === 'no __run') {
    const info = await tab.send('Runtime.evaluate', {
      expression: 'JSON.stringify({href: location.href, title: document.title, out: (document.getElementById("out")||{}).textContent, ext: typeof chrome !== "undefined" && !!chrome.bookmarks})',
      returnByValue: true
    });
    value += '\n' + (info.result?.result?.value || JSON.stringify(info.result));
  }
  if (value === undefined) console.log('RAW', JSON.stringify(res).slice(0, 600));
  else console.log(value);

  tab.close();
  browser.close();
}

main()
  .catch((error) => {
    console.error('harness error:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    child.kill();
    await sleep(600);
    try { rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ }
  });
