import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, "..", "extension", "src", "app", "index.html")
OUT = os.path.join(HERE, "..", "extension", "tests", "preview.html")

STUB = r"""
<script type="module">
// Test-only stub: fakes chrome.* so the real UI can be rendered outside the browser test.
window.addEventListener('error', (e) => { document.title = 'ERR: ' + e.message; });
window.addEventListener('unhandledrejection', (e) => { document.title = 'REJ: ' + (e.reason && e.reason.message || e.reason); });

const tree = { id: '0', title: '', children: [
  { id: '1', title: 'Bookmarks bar', children: [
    { id: '10', title: 'Work', children: [
      { id: '101', url: 'https://stripe.com/docs/api', title: 'Stripe API reference', dateAdded: 1650000000000 },
      { id: '102', url: 'https://developer.mozilla.org/en-US/docs/Web/API/URL', title: 'URL — MDN Web Docs', dateAdded: 1652000000000 },
      { id: '103', url: 'https://web.dev/articles/inp', title: 'Interaction to Next Paint (INP)', dateAdded: 1654000000000 }
    ]},
    { id: '11', title: 'Design', children: [
      { id: '111', url: 'https://www.figma.com/blog/design-systems/', title: 'Design systems, when they work', dateAdded: 1660000000000 },
      { id: '112', url: 'https://type-scale.com/', title: 'Type Scale — a visual calculator', dateAdded: 1662000000000 }
    ]},
    { id: '12', url: 'https://news.ycombinator.com/', title: 'Hacker News', dateAdded: 1664000000000 },
    { id: '13', url: 'https://www.zhihu.com/question/123456', title: '如何评价浏览器书签管理？', dateAdded: 1666000000000 },
    { id: '14', url: 'https://www.zhihu.com/question/123456?utm_source=wechat', title: '如何评价浏览器书签管理？', dateAdded: 1667000000000 },
    { id: '15', url: 'https://github.com/microsoft/playwright', title: 'microsoft/playwright: Browser automation', dateAdded: 1668000000000 }
  ]},
  { id: '2', title: 'Other bookmarks', children: [
    { id: '20', title: 'Reading', children: [
      { id: '201', url: 'https://paulgraham.com/greatwork.html', title: 'How to do great work', dateAdded: 1670000000000 },
      { id: '202', url: 'https://longreads.com/2023/01/01/the-quiet-web/', title: 'The quiet web', dateAdded: 1671000000000 }
    ]},
    { id: '21', title: 'Empty folder', children: [] }
  ]},
  { id: '3', title: 'Mobile bookmarks', children: [] }
]};

const flat = new Map();
const index = (node, path) => {
  flat.set(node.id, node);
  for (const child of node.children || []) index(child, path);
};
index(tree, []);

const localeParam = new URLSearchParams(location.search).get('lang');
const settings = { locale: localeParam === 'zh' ? 'zh' : 'en', dedupe: 'smart', keep: 'oldest', preview: true, autoFrame: false, scope: { bar: true, other: true, mobile: false } };
const store = { settings };

window.chrome = {
  runtime: {
    getURL: (p) => origin + '/' + String(p).replace(/^\.?\/+/, ''),
    getManifest: () => ({ version: '1.1.0' }),
    openOptionsPage: () => {},
    onMessage: { addListener: () => {} }
  },
  storage: { local: {
    get: async (k) => (typeof k === 'string' ? { [k]: store[k] } : { ...store }),
    set: async (o) => Object.assign(store, o),
    remove: async (k) => { (Array.isArray(k) ? k : [k]).forEach((x) => delete store[x]); }
  }},
  permissions: { contains: async () => false, request: async () => false },
  tabs: { create: () => {} },
  bookmarks: {
    getTree: async () => [JSON.parse(JSON.stringify(tree))],
    getChildren: async (id) => (flat.get(id)?.children || []).map((c) => ({ ...c, children: undefined }))
  }
};
</script>
"""

DRIVE = r"""
const params = new URLSearchParams(location.search);
const target = params.get('screen');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, tries = 120) => {
  for (let i = 0; i < tries; i += 1) {
    if (fn()) return true;
    await wait(50);
  }
  return false;
};

const ready = await until(() => (document.querySelector('#browserDesc') || {}).textContent?.length > 0);
if (!ready) document.title = 'BOOT TIMEOUT';

if (target === 'report') {
  document.querySelector('#btnScan').click();
  await until(() => !document.querySelector('#screen-report').hidden);
} else if (target === 'swipe') {
  document.querySelector('#btnScan').click();
  await until(() => !document.querySelector('#screen-report').hidden);
  document.querySelector('#btnStart').click();
  await until(() => !document.querySelector('#screen-swipe').hidden);
} else if (target === 'write') {
  document.querySelector('#btnScan').click();
  await until(() => !document.querySelector('#screen-report').hidden);
  document.querySelector('#btnStart').click();
  await until(() => !document.querySelector('#screen-swipe').hidden);
  for (let i = 0; i < 3; i += 1) {
    document.querySelector('#btnDelete').click();
    await wait(300);
  }
  await until(() => !document.querySelector('#roundEnd').hidden);
  document.querySelector('#btnSwipeBack').click();
  await until(() => !document.querySelector('#screen-report').hidden);
  document.querySelector('#btnStart').click();
  await until(() => !document.querySelector('#screen-swipe').hidden);
  await until(() => !document.querySelector('#roundEnd').hidden, 400);
  document.querySelector('#btnFinish').click();
  await until(() => !document.querySelector('#screen-write').hidden);
} else if (target === 'stop') {
  document.querySelector('#btnScan').click();
  await until(() => !document.querySelector('#screen-report').hidden);
  document.querySelector('#btnStart').click();
  await until(() => !document.querySelector('#screen-swipe').hidden);
  document.querySelector('#btnDelete').click();
  await wait(350);
  document.querySelector('#btnKeep').click();
  await wait(350);
  document.querySelector('#btnStop').click();
  await until(() => !document.querySelector('#screen-write').hidden);
} else if (target === 'stopback') {
  document.querySelector('#btnScan').click();
  await until(() => !document.querySelector('#screen-report').hidden);
  document.querySelector('#btnStart').click();
  await until(() => !document.querySelector('#screen-swipe').hidden);
  document.querySelector('#btnDelete').click();
  await wait(350);
  document.querySelector('#btnKeep').click();
  await wait(350);
  document.querySelector('#btnStop').click();
  await until(() => !document.querySelector('#screen-write').hidden);
  document.querySelector('#btnBackToSwipe').click();
  await until(() => !document.querySelector('#screen-swipe').hidden);
} else if (target === 'resume') {
  document.querySelector('#btnScan').click();
  await until(() => !document.querySelector('#screen-report').hidden);
  document.querySelector('#btnStart').click();
  await until(() => !document.querySelector('#screen-swipe').hidden);
  document.querySelector('#btnDelete').click();
  await wait(350);
  document.querySelector('#btnKeep').click();
  await wait(350);
  document.querySelector('#btnSwipeBack').click();
  await until(() => !document.querySelector('#screen-report').hidden);
}
"""

html = open(APP, encoding="utf-8").read()
html = html.replace('href="app.css"', 'href="../src/app/app.css"')
html = html.replace('src="../../assets/', 'src="../assets/')
html = html.replace('href="../../assets/', 'href="../assets/')
html = html.replace('<script type="module" src="app.js"></script>', STUB + '<script type="module">' + DRIVE + '</script>' + '<script type="module" src="../src/app/app.js"></script>')
html = html.replace("<title>Bookmark Cleanup</title>", "<title>Bookmark Cleanup — UI preview</title>")
open(OUT, "w", encoding="utf-8").write(html)
print("wrote", OUT)
