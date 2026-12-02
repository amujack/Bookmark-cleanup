// 在真实 Chrome 里打开扩展内的测试页，输出结果并返回退出码。
// 用法：node tools/run-ext-test.mjs tests/writer.html
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const EXT = path.resolve('extension');
const PAGE = process.argv[2] || 'tests/writer.html';
const PROFILE = mkdtempSync(path.join(tmpdir(), 'bc-test-'));
const PORT = 9228;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function connect(url) {
  const ws = new WebSocket(url);
  const pending = new Map();
  let seq = 0;
  const ready = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const events = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') events.push('EXC: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    if (m.method === 'Runtime.consoleAPICalled') events.push('LOG: ' + m.params.args.map(a=>a.value ?? a.description ?? '').join(' '));
  };
  const send = (method, params = {}) => new Promise((res) => {
    seq += 1; pending.set(seq, res); ws.send(JSON.stringify({ id: seq, method, params }));
  });
  return { ready, send, events, close: () => ws.close() };
}

const child = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--enable-unsafe-extension-debugging', `--user-data-dir=${PROFILE}`,
  `--remote-debugging-port=${PORT}`, 'about:blank'
], { stdio: 'ignore' });

async function main() {
  let version = null;
  for (let i = 0; i < 60 && !version; i += 1) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) version = await r.json(); } catch { /* wait */ }
    if (!version) await sleep(300);
  }
  const browser = connect(version.webSocketDebuggerUrl);
  await browser.ready;
  const loaded = await browser.send('Extensions.loadUnpacked', { path: EXT });
  const id = loaded.result?.id;
  const page = await fetch(`http://127.0.0.1:${PORT}/json/new?chrome-extension://${id}/${PAGE}`, { method: 'PUT' }).then((r) => r.json());
  const tab = connect(page.webSocketDebuggerUrl);
  await tab.ready;
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Page.reload');
  await sleep(3500);
  const res = await tab.send('Runtime.evaluate', {
    expression: 'JSON.stringify({title: document.title, out: document.querySelector("#out")?.textContent || ""})',
    returnByValue: true
  });
  const data = JSON.parse(res.result.result.value || '{}');
  console.log(data.out);
  console.log('\ntitle:', data.title);
  if (tab.events.length) console.log('events://n' + tab.events.join('\n'));
  process.exitCode = /^PASS/.test(data.title || '') ? 0 : 1;
  tab.close();
  browser.close();
}

main()
  .catch((e) => { console.error('harness:', e.message); process.exitCode = 1; })
  .finally(async () => {
    child.kill();
    await sleep(500);
    try { rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ }
  });
