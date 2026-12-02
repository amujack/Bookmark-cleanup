// 端到端探针：真实 Chrome + 真实 chrome.bookmarks，走完整 UI 流程（导入 -> 刷 -> 写回），
// 写完后直接读书签树，验证“界面说成功”和“书签真的变了”是否一致。
// 用法：node tools/probe-ui-write.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const EXT = path.resolve('extension');
const PROFILE = mkdtempSync(path.join(tmpdir(), 'bc-probe-'));
const PORT = 9226;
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
  throw new Error('timeout');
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
  console.log('extension:', extId);

  const page = await fetch(
    `http://127.0.0.1:${PORT}/json/new?chrome-extension://${extId}/src/app/index.html`,
    { method: 'PUT' }
  ).then((r) => r.json());
  const tab = connect(page.webSocketDebuggerUrl);
  await tab.ready;
  await sleep(1200);

  const evalx = async (expression, awaitPromise = true) => {
    const res = await tab.send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
    if (res.result?.exceptionDetails) return 'EXC ' + JSON.stringify(res.result.exceptionDetails.exception?.description || res.result.exceptionDetails.text);
    return res.result?.result?.value;
  };

  // 1. 造一份“导入的 HTML”会话：6 条在书签栏，2 条在其他书签
  const seed = await evalx(`(async () => {
    const items = Array.from({length:8},(_,i)=>({
      id:'imp_'+i, title:'T'+i, url:'https://ex'+i+'.com/p',
      path: i<6?[]:['FolderA'], rootId: i<6?'1':'2', dateAdded:0
    }));
    await chrome.storage.local.clear();
    await chrome.storage.local.set({
      session:{source:'file',items,folders:[{id:'f1',title:'FolderA',path:[],rootId:'2'}],
        queueIds:items.map(i=>i.id),filterDomain:null,startedAt:Date.now()},
      progress:{cursor:0,decisions:{},deleted:0,moved:0,kept:0},
      settings:{locale:'zh',dedupe:'smart',keep:'oldest',preview:false,autoFrame:false,
        scope: ${process.env.EMPTY_SCOPE ? '{bar:false,other:false,mobile:false}' : '{bar:true,other:true,mobile:false}'}}
    });
    location.reload();
    return 'seeded';
  })()`);
  console.log('seed:', seed);
  await sleep(1800);

  console.log('resume:', await evalx(`(() => {
    const b = document.querySelector('#btnResume');
    if (!b || b.hidden) return 'no resume button: ' + (document.querySelector('#screen-welcome')?.hidden ? 'welcome hidden' : 'welcome shown');
    b.click();
    return 'clicked ' + b.textContent;
  })()`));
  await sleep(1000);

  const state1 = await evalx(`JSON.stringify({
    screen: [...document.querySelectorAll('[data-screen]')].filter(n=>!n.hidden).map(n=>n.id),
    article: document.querySelector('#cardTitle')?.textContent,
    progress: document.querySelector('#swipeProgress')?.textContent
  })`);
  console.log('after seed:', state1);

  // 2. 刷两张：删 1、留 1
  console.log('delete:', await evalx(`document.querySelector('#btnDelete').click(); 'ok'`));
  await sleep(400);
  console.log('keep:', await evalx(`document.querySelector('#btnKeep').click(); 'ok'`));
  await sleep(400);

  // 3. 进入写回页
  console.log('finish:', await evalx(`document.querySelector('#btnFinish').click(); 'ok'`));
  await sleep(800);
  console.log('write screen:', await evalx(`JSON.stringify({
    screen: [...document.querySelectorAll('[data-screen]')].filter(n=>!n.hidden).map(n=>n.id),
    summary: document.querySelector('#writeSummary')?.textContent,
    scope: {bar:document.querySelector('#scopeBar')?.checked, other:document.querySelector('#scopeOther')?.checked}
  })`));

  // 4. 输入 DELETE 并点写入
  if (process.env.NO_SCOPE) {
    console.log('uncheck all:', await evalx(`(() => {
      for (const id of ['#scopeBar','#scopeOther','#scopeMobile']) document.querySelector(id).checked = false;
      const inp = document.querySelector('#confirmInput');
      inp.value = 'DELETE';
      inp.dispatchEvent(new Event('input',{bubbles:true}));
      document.querySelector('#btnWrite').click();
      return 'clicked';
    })()`));
    await sleep(1200);
    console.log('toast:', await evalx(`document.querySelector('#toast')?.textContent`));
    console.log('tree count still:', await evalx(`(async()=>{const t=await chrome.bookmarks.getTree();let n=0;const w=(x)=>{for(const c of x.children||[]){if(c.url)n++;w(c);}};w(t[0]);return n;})()`));
    tab.close(); browser.close(); return;
  }

  console.log('confirm:', await evalx(`(() => {
    const inp = document.querySelector('#confirmInput');
    inp.value = 'DELETE';
    inp.dispatchEvent(new Event('input',{bubbles:true}));
    return JSON.stringify({disabled: document.querySelector('#btnWrite').disabled});
  })()`));
  console.log('click write:', await evalx(`document.querySelector('#btnWrite').click(); 'ok'`));
  await sleep(4000);

  console.log('after write UI:', await evalx(`(async () => JSON.stringify({
    screen: [...document.querySelectorAll('[data-screen]')].filter(n=>!n.hidden).map(n=>n.id),
    done: {before: document.querySelector('#doneBefore')?.textContent, after: document.querySelector('#doneAfter')?.textContent},
    live: document.querySelector('#doneLive')?.textContent,
    warn: document.querySelector('#doneWarn')?.hidden === false ? document.querySelector('#doneWarn')?.textContent : null,
    toast: document.querySelector('#toast')?.textContent,
    hint: document.querySelector('#writeFailHint')?.hidden === false ? document.querySelector('#writeFailHint')?.textContent : null,
    journal: (await new Promise(r=>chrome.storage.local.get('journal',v=>r(v.journal||null))))
  }))()`));

  console.log('tree:', await evalx(`(async () => {
    const tree = await chrome.bookmarks.getTree();
    const out = [];
    const walk = (n, d) => {
      for (const c of n.children||[]) {
        out.push('  '.repeat(d) + (c.children ? '[dir] ' : '') + (c.title||'') + (c.url? ' -> '+c.url : ''));
        walk(c, d+1);
      }
    };
    walk(tree[0], 0);
    return JSON.stringify({count: out.filter(l=>l.includes('->')).length, lines: out});
  })()`));

  tab.close();
  browser.close();
}

main()
  .catch((e) => { console.error('harness:', e.message); process.exitCode = 1; })
  .finally(async () => {
    child.kill();
    await sleep(600);
    try { rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ }
  });
