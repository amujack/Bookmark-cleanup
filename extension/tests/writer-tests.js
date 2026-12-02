// MV3 扩展页的 CSP 不允许内联脚本，所以测试代码放在这个外部模块里。
window.addEventListener('unhandledrejection', (e) => {
  document.querySelector('#out').textContent = 'REJECT: ' + ((e.reason && (e.reason.stack || e.reason.message)) || e.reason);
});
window.addEventListener('error', (e) => {
  document.querySelector('#out').textContent = 'ERROR: ' + e.message;
});

window.addEventListener('unhandledrejection', (e) => { document.querySelector('#out').textContent = 'REJECT: ' + ((e.reason && (e.reason.stack || e.reason.message)) || e.reason); });
window.addEventListener('error', (e) => { document.querySelector('#out').textContent = 'ERROR: ' + e.message; });
let seq = 1000;
let nodes = new Map();
let ROOT_IDS = ['1', '2', '3'];

function makeNode(id, title, url = null) {
  return { id, title, url, children: [] };
}
function reset(ids = ['1', '2', '3']) {
  seq = 1000;
  ROOT_IDS = ids;
  nodes = new Map();
  nodes.set('0', makeNode('0', ''));
  for (const id of ids) nodes.set(id, makeNode(id, 'root' + id));
  nodes.get('0').children = [...ids];
}
function find(id) {
  return nodes.get(id);
}
function detach(id) {
  const node = find(id);
  for (const parent of nodes.values()) {
    const i = parent.children.indexOf(id);
    if (i >= 0) parent.children.splice(i, 1);
  }
  return node;
}
function cloneShallow(id) {
  const n = find(id);
  return { id: n.id, title: n.title, url: n.url, parentId: null };
}

chrome.storage = {
  local: {
    _data: {},
    async get(key) {
      if (typeof key === 'string') return { [key]: this._data[key] };
      return { ...this._data };
    },
    async set(obj) {
      Object.assign(this._data, obj);
    },
    async remove(keys) {
      (Array.isArray(keys) ? keys : [keys]).forEach((k) => delete this._data[k]);
    }
  }
};

chrome.bookmarks = {
  async getTree() {
    return [{ id: '0', title: '', children: ROOT_IDS.map(cloneShallow) }];
  },
  async getChildren(id) {
    const node = find(id);
    return node ? node.children.map(cloneShallow) : [];
  },
  async create({ parentId, title, url }) {
    const id = String(++seq);
    const node = makeNode(id, title || '', url || null);
    nodes.set(id, node);
    find(parentId).children.push(id);
    return cloneShallow(id);
  },
  async move(id, { parentId, index }) {
    detach(id);
    const parent = find(parentId);
    if (typeof index === 'number') parent.children.splice(index, 0, id);
    else parent.children.push(id);
    return cloneShallow(id);
  },
  async removeTree(id) {
    const node = find(id);
    if (!node) return;
    detach(id);
    const drop = (n) => {
      n.children.forEach((c) => {
        const child = find(c);
        if (child) drop(child);
        nodes.delete(c);
      });
    };
    drop(node);
    nodes.delete(id);
  }
};

const { writeBack } = await import('../src/shared/writer.js');

const lines = [];
let pass = 0;
let fail = 0;
function eq(name, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    pass += 1;
    lines.push(`ok   ${name}`);
  } else {
    fail += 1;
    lines.push(`FAIL ${name}\n     got ${a}\n     want ${e}`);
  }
}

function titlesOf(rootId) {
  const out = [];
  const walk = (id, prefix) => {
    for (const childId of find(id).children) {
      const n = find(childId);
      if (n.url) out.push(prefix + n.title);
      else {
        out.push(prefix + n.title + '/');
        walk(childId, prefix + n.title + '/');
      }
    }
  };
  walk(rootId, '');
  return out;
}

// seed existing bookmarks in bar + other
async function seed() {
  reset();
  await chrome.bookmarks.create({ parentId: '1', title: 'Old one', url: 'https://old.example/1' });
  await chrome.bookmarks.create({ parentId: '1', title: 'Old two', url: 'https://old.example/2' });
  await chrome.bookmarks.create({ parentId: '2', title: 'Keep me', url: 'https://keep.example/' });
  await chrome.bookmarks.create({ parentId: '3', title: 'Mobile', url: 'https://mobile.example/' });
}

await seed();
let progressCalls = 0;
const result = await writeBack(
  [
    { title: 'New A', url: 'https://new.example/a', path: [], rootId: '1' },
    { title: 'New B', url: 'https://new.example/b', path: ['Work'], rootId: '1' },
    { title: 'New C', url: 'https://new.example/c', path: ['Work', 'Deep'], rootId: '1' }
  ],
  { bar: true, other: false, mobile: false },
  () => {
    progressCalls += 1;
  }
);

eq('writeBack reports success', result.ok, true);
eq('progress fired per bookmark', progressCalls >= 3, true);
eq('bar replaced with new items', titlesOf('1'), ['New A', 'Work/', 'Work/New B', 'Work/Deep/', 'Work/Deep/New C']);
eq('other bookmarks untouched', titlesOf('2'), ['Keep me']);
eq('mobile bookmarks untouched', titlesOf('3'), ['Mobile']);
eq('no staging folder left behind', titlesOf('1').some((t) => t.includes('staging')), false);

await seed();
await writeBack(
  [
    { title: 'Only', url: 'https://only.example/', path: ['Reading'], rootId: '2' }
  ],
  { bar: false, other: true, mobile: false }
);
eq('bar untouched when unchecked', titlesOf('1').length, 2);
eq('other replaced when checked', titlesOf('2'), ['Reading/', 'Reading/Only']);

// rollback path: force a failure mid-write by breaking create()
await seed();
const before = JSON.stringify(titlesOf('1'));
const originalCreate = chrome.bookmarks.create;
let calls = 0;
chrome.bookmarks.create = async (arg) => {
  calls += 1;
  if (calls === 4) throw new Error('simulated failure');
  return originalCreate(arg);
};
let threw = false;
try {
  await writeBack(
    [
      { title: 'A', url: 'https://a.example/', path: [], rootId: '1' },
      { title: 'B', url: 'https://b.example/', path: ['X'], rootId: '1' },
      { title: 'C', url: 'https://c.example/', path: ['X'], rootId: '1' }
    ],
    { bar: true, other: false, mobile: false }
  );
} catch {
  threw = true;
}
chrome.bookmarks.create = originalCreate;
eq('writeBack throws on failure', threw, true);
eq('original tree survives a failed write', JSON.stringify(titlesOf('1')), before);

// 上次写入被打断留下的暂存目录，开写前应被清掉
await seed();
await chrome.bookmarks.create({ parentId: '1', title: '__bookmark_cleanup_staging__' });
await writeBack(
  [{ title: 'Fresh', url: 'https://fresh.example/', path: [], rootId: '1' }],
  { bar: true, other: false, mobile: false }
);
eq('stale staging folder swept before writing', titlesOf('1').some((t) => t.includes('staging')), false);

// 另一个标签页正在写：必须拒绝，且一根书签都不许动
await seed();
const beforeLock = JSON.stringify(titlesOf('1'));
const lockAt = Date.now();
await chrome.storage.local.set({ writeLock: { token: 'other-tab', at: lockAt } });
let busyError = null;
try {
  await writeBack(
    [{ title: 'Nope', url: 'https://nope.example/', path: [], rootId: '1' }],
    { bar: true, other: false, mobile: false }
  );
} catch (error) {
  busyError = error;
}
eq('concurrent write rejected', busyError && busyError.message, 'write-busy');
eq('rejected write leaves the tree untouched', JSON.stringify(titlesOf('1')), beforeLock);
await chrome.storage.local.remove('writeLock');

// 成功写入后锁要释放，失败时也不能把锁留在那里
eq('lock released after success', (await chrome.storage.local.get('writeLock')).writeLock, undefined);

// 过期锁（比如上次标签页崩了）不该永久挡住写入
await seed();
await chrome.storage.local.set({ writeLock: { token: 'stale', at: Date.now() - 10 * 60 * 1000 } });
let staleOk = false;
try {
  await writeBack(
    [{ title: 'After stale', url: 'https://after.example/', path: [], rootId: '1' }],
    { bar: true, other: false, mobile: false }
  );
  staleOk = true;
} catch { /* ignore */ }
eq('stale lock ignored', staleOk, true);
await chrome.storage.local.remove('writeLock');

// 失败时要带上出错阶段，UI 靠它判断原始书签是否可能被动过
await seed();
let phaseError = null;
let phaseCalls = 0;
chrome.bookmarks.create = async (arg) => {
  phaseCalls += 1;
  if (phaseCalls === 4) throw new Error('simulated failure');
  return originalCreate(arg);
};
try {
  await writeBack(
    [
      { title: 'A', url: 'https://a.example/', path: [], rootId: '1' },
      { title: 'B', url: 'https://b.example/', path: ['X'], rootId: '1' }
    ],
    { bar: true, other: false, mobile: false }
  );
} catch (error) {
  phaseError = error;
}
chrome.bookmarks.create = originalCreate;
eq('failure carries its phase', phaseError && phaseError.phase, 'emit');
eq('emit failure does not flag the tree as changed', phaseError && phaseError.treeMayBeChanged, false);


// 空列表 / 全在范围外：必须直接拒绝，不能“清空原节点然后报成功”
await seed();
const beforeEmpty = JSON.stringify(titlesOf('1'));
let emptyError = null;
try {
  await writeBack([], { bar: true, other: true, mobile: false });
} catch (error) {
  emptyError = error;
}
eq('empty write is refused', emptyError && emptyError.message, 'nothing-to-write');
eq('empty write leaves the tree untouched', JSON.stringify(titlesOf('1')), beforeEmpty);
await chrome.storage.local.remove('writeLock');

await seed();
const beforeOutside = JSON.stringify(titlesOf('1'));
let outsideError = null;
try {
  await writeBack([{ title: 'M', url: 'https://m.example/', path: [], rootId: '3' }], { bar: true, other: false, mobile: false });
} catch (error) {
  outsideError = error;
}
eq('out-of-scope only write is refused', outsideError && outsideError.message, 'nothing-to-write');
eq('out-of-scope refusal leaves the tree untouched', JSON.stringify(titlesOf('1')), beforeOutside);
await chrome.storage.local.remove('writeLock');

// 范围外条目要被如实报成 skipped，而不是悄悄消失
await seed();
const mixed = await writeBack(
  [
    { title: 'In scope', url: 'https://in.example/', path: [], rootId: '1' },
    { title: 'Out of scope', url: 'https://out.example/', path: [], rootId: '3' }
  ],
  { bar: true, other: false, mobile: false }
);
eq('skipped items are reported', mixed.skipped, 1);
eq('only in-scope items are written', mixed.written, 1);

// 暂存区条数对不上时必须中止，绝不能继续清空原节点
await seed();
const beforeMismatch = JSON.stringify(titlesOf('1'));
let mismatchError = null;
const realCreate = chrome.bookmarks.create;
let created = 0;
chrome.bookmarks.create = async (arg) => {
  const node = await realCreate(arg);
  created += 1;
  if (created === 3) {
    // 用一条替身把暂存区的书签悄悄删掉，模拟“写进去的东西没了”
    const kids = await chrome.bookmarks.getChildren(arg.parentId);
    const victim = kids.find((k) => k.url || k.id !== node.id);
    if (victim) await chrome.bookmarks.removeTree(victim.id === node.id ? (kids.find((k) => k.id !== node.id) || node).id : victim.id);
  }
  return node;
};
try {
  await writeBack([{ title: 'A', url: 'https://a.example/', path: [], rootId: '1' }], { bar: true, other: false, mobile: false });
} catch (error) {
  mismatchError = error;
}
chrome.bookmarks.create = realCreate;
eq('count mismatch aborts before clearing', Boolean(mismatchError && /staging-count-mismatch/.test(mismatchError.message)), true);
eq('count mismatch leaves the original tree intact', JSON.stringify(titlesOf('1')), beforeMismatch);


// 根节点 id 不是 1/2/3 的配置：从同步/导入恢复出来的书签树就是这种
reset(['1203', '1204']);
await chrome.bookmarks.create({ parentId: '1203', title: 'Old', url: 'https://old.example/' });
const custom = await writeBack(
  [{ title: 'New', url: 'https://new.example/', path: [], rootId: '1203' }],
  { bar: true, other: true, mobile: false }
);
eq('non-standard root ids: write succeeds', custom.written, 1);
eq('non-standard root ids: bar replaced in place', titlesOf('1203'), ['New']);
eq('non-standard root ids: other untouched', titlesOf('1204'), []);

// 旧会话里的条目还带着 '1'，也要能落到真实的书签栏
reset(['1203', '1204']);
await chrome.bookmarks.create({ parentId: '1203', title: 'Old', url: 'https://old.example/' });
const legacy = await writeBack(
  [{ title: 'Legacy', url: 'https://legacy.example/', path: [], rootId: '1' }],
  { bar: true, other: false, mobile: false }
);
eq('legacy rootId 1 maps to the real bar', titlesOf('1203'), ['Legacy']);
eq('legacy write reports one bookmark', legacy.written, 1);

document.querySelector('#out').innerHTML =
  lines.map((l) => (l.startsWith('FAIL') ? `<span class="fail">${l}</span>` : `<span class="ok">${l}</span>`)).join('\n') +
  `\n\n${pass} passed, ${fail} failed`;
document.title = fail === 0 ? `PASS ${pass}` : `FAIL ${fail}`;
