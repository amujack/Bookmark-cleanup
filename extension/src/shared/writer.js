import { getJournal, setJournal, setSnapshot, getSnapshot } from './store.js';

const STAGING_TITLE = '__bookmark_cleanup_staging__';
const LOCK_KEY = 'writeLock';
const LOCK_TTL = 2 * 60 * 1000;
const DAMAGING_PHASES = new Set(['clear', 'move', 'cleanup']);

const PHASE_LABEL = {
  init: 'preparing',
  staging: 'creating the staging folder',
  emit: 'creating bookmarks',
  verify: 'verifying the staging folder',
  clear: 'removing the old bookmarks',
  move: 'moving the new bookmarks into place',
  cleanup: 'cleaning up'
};

/** 带阶段信息的写入错误：UI 用 phase 判断原始书签是否可能已经被改动 */
export class WriteError extends Error {
  constructor(message, phase, cause) {
    super(message);
    this.name = 'WriteError';
    this.phase = phase;
    this.cause = cause;
  }

  get treeMayBeChanged() {
    return DAMAGING_PHASES.has(this.phase);
  }
}

function serializeNode(node) {
  return {
    id: node.id,
    title: node.title || '',
    url: node.url || null,
    dateAdded: node.dateAdded || 0,
    children: (node.children || []).map(serializeNode)
  };
}

export async function snapshotCurrentTree() {
  const tree = await chrome.bookmarks.getTree();
  const snapshot = { savedAt: Date.now(), tree: serializeNode(tree[0]) };
  await setSnapshot(snapshot);
  return snapshot;
}

/*
 * 写锁：两个标签页同时点“覆盖写入”时，后一个会先清空根节点，把前一个的暂存目录
 * 一起删掉，前一个随即以 "Can't find parent bookmark for id." 失败，而根节点已经被
 * 清空（测试里复现过：4000 条只剩 5 条）。所以写入必须串行。
 */
async function acquireLock() {
  const token = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const { writeLock } = await chrome.storage.local.get(LOCK_KEY);
  if (writeLock && Date.now() - (writeLock.at || 0) < LOCK_TTL) {
    throw new WriteError('write-busy', 'init');
  }
  await chrome.storage.local.set({ [LOCK_KEY]: { token, at: Date.now() } });
  const check = await chrome.storage.local.get(LOCK_KEY);
  if (!check.writeLock || check.writeLock.token !== token) {
    throw new WriteError('write-busy', 'init');
  }
  return token;
}

async function releaseLock(token) {
  const { writeLock } = await chrome.storage.local.get(LOCK_KEY);
  if (writeLock && writeLock.token === token) await chrome.storage.local.remove(LOCK_KEY);
}

async function presentRootIds() {
  const tree = await chrome.bookmarks.getTree();
  return new Set(((tree[0] && tree[0].children) || []).map((node) => node.id));
}

/** 上一次写入中途被打断时，暂存目录会留在书签栏里；开写前先清掉 */
async function sweepStaleStaging(rootIds) {
  for (const rootId of rootIds) {
    let children = [];
    try {
      children = await chrome.bookmarks.getChildren(rootId);
    } catch {
      continue;
    }
    for (const child of children) {
      if (child.title !== STAGING_TITLE) continue;
      try {
        await chrome.bookmarks.removeTree(child.id);
      } catch {
        /* 已经不在了 */
      }
    }
  }
}

function buildTree(items) {
  const root = { entries: [], folders: new Map() };
  for (const item of items) {
    let node = root;
    for (const part of item.path) {
      let next = node.folders.get(part);
      if (!next) {
        next = { name: part, entries: [], folders: new Map() };
        node.folders.set(part, next);
        node.entries.push({ kind: 'folder', name: part });
      }
      node = next;
    }
    node.entries.push({ kind: 'bookmark', item });
  }
  return root;
}

async function countUrls(parentId) {
  let count = 0;
  const children = await chrome.bookmarks.getChildren(parentId);
  for (const child of children) {
    count += child.url ? 1 : await countUrls(child.id);
  }
  return count;
}

async function emitTree(node, parentId, tick) {
  for (const entry of node.entries) {
    if (entry.kind === 'bookmark') {
      await chrome.bookmarks.create({
        parentId,
        title: entry.item.title || entry.item.url,
        url: entry.item.url
      });
      tick();
    } else {
      const folder = await chrome.bookmarks.create({ parentId, title: entry.name });
      await emitTree(node.folders.get(entry.name), folder.id, tick);
    }
  }
}

export function selectedRootIds(scope) {
  const ids = [];
  if (scope.bar) ids.push('1');
  if (scope.other) ids.push('2');
  if (scope.mobile) ids.push('3');
  return ids;
}

export async function writeBack(items, scope, onProgress = () => {}) {
  const requested = selectedRootIds(scope);
  if (!requested.length) throw new WriteError('scope-empty', 'init');

  const present = await presentRootIds();
  const rootIds = requested.filter((id) => present.has(id));
  if (!rootIds.length) throw new WriteError('scope-missing', 'init');

  // 只写回落在勾选范围里的条目。范围外的条目保持原样，但要如实报给用户，
  // 不能让它们凭空消失（旧版是直接过滤掉，界面却按总数报“已写入”）。
  const targets = (items || []).filter((item) => rootIds.includes(item.rootId || '1'));
  const skipped = (items || []).length - targets.length;
  const total = targets.length;
  if (!total) throw new WriteError('nothing-to-write', 'init');

  const token = await acquireLock();

  let done = 0;
  let stagingId = null;
  let phase = 'init';

  await setJournal({ status: 'writing', startedAt: Date.now(), rootIds });

  try {
    await sweepStaleStaging(rootIds);

    phase = 'staging';
    const staging = await chrome.bookmarks.create({ parentId: rootIds[0], title: STAGING_TITLE });
    stagingId = staging.id;

    const buckets = new Map();
    for (const rootId of rootIds) {
      const sub = await chrome.bookmarks.create({ parentId: stagingId, title: rootId });
      buckets.set(rootId, sub.id);
    }

    phase = 'emit';
    for (const rootId of rootIds) {
      const list = targets.filter((item) => (item.rootId || '1') === rootId);
      await emitTree(buildTree(list), buckets.get(rootId), () => {
        done += 1;
        onProgress(done, total);
      });
    }

    phase = 'verify';
    const created = await chrome.bookmarks.getChildren(stagingId);
    if (created.length !== rootIds.length) throw new Error('staging-verify-failed');
    // 关键校验：清空原节点前，暂存区里的书签数必须和目标数一致。
    // 少一条都不行——否则下一步“清空 + 搬移”就是不可逆的数据丢失。
    let staged = 0;
    for (const rootId of rootIds) staged += await countUrls(buckets.get(rootId));
    if (staged !== total) throw new Error(`staging-count-mismatch: ${staged}/${total}`);

    phase = 'clear';
    for (const rootId of rootIds) {
      const children = await chrome.bookmarks.getChildren(rootId);
      for (const child of children) {
        if (child.id === stagingId) continue;
        await chrome.bookmarks.removeTree(child.id);
      }
    }

    phase = 'move';
    for (const rootId of rootIds) {
      const children = await chrome.bookmarks.getChildren(buckets.get(rootId));
      let index = 0;
      for (const child of children) {
        await chrome.bookmarks.move(child.id, { parentId: rootId, index });
        index += 1;
      }
    }

    phase = 'cleanup';
    await chrome.bookmarks.removeTree(stagingId);
    stagingId = null;

    let written = 0;
    for (const rootId of rootIds) written += await countUrls(rootId);
    await setJournal({ status: 'done', finishedAt: Date.now(), written, expected: total, skipped });
    return { ok: true, written, expected: total, skipped };
  } catch (error) {
    if (stagingId) {
      try {
        await chrome.bookmarks.removeTree(stagingId);
      } catch {
        /* 暂存区可能已被删掉 */
      }
    }
    const wrapped = error instanceof WriteError
      ? error
      : new WriteError(`${PHASE_LABEL[phase] || phase}: ${(error && error.message) || error}`, phase, error);
    await setJournal({
      status: 'failed',
      at: Date.now(),
      phase,
      error: wrapped.message
    });
    throw wrapped;
  } finally {
    await releaseLock(token);
  }
}

async function emitRaw(node, parentId) {
  for (const child of node.children || []) {
    if (child.url) {
      await chrome.bookmarks.create({ parentId, title: child.title || child.url, url: child.url });
    } else {
      const folder = await chrome.bookmarks.create({ parentId, title: child.title || '' });
      await emitRaw(child, folder.id);
    }
  }
}

export async function restoreSnapshot() {
  const snapshot = await getSnapshot();
  if (!snapshot || !snapshot.tree) throw new Error('no-snapshot');

  await setJournal({ status: 'restoring', at: Date.now() });
  try {
    for (const rootId of ['1', '2', '3']) {
      let children = [];
      try {
        children = await chrome.bookmarks.getChildren(rootId);
      } catch {
        continue;
      }
      for (const child of children) {
        await chrome.bookmarks.removeTree(child.id);
      }
    }
    for (const root of snapshot.tree.children || []) {
      const target = ['1', '2', '3'].includes(root.id) ? root.id : '2';
      await emitRaw(root, target);
    }
    await setJournal({ status: 'done', restoredAt: Date.now() });
    return { ok: true, savedAt: snapshot.savedAt };
  } catch (error) {
    await setJournal({ status: 'failed', at: Date.now(), error: String((error && error.message) || error) });
    throw error;
  }
}

export async function pendingWrite() {
  const journal = await getJournal();
  if (!journal) return null;
  if (journal.status === 'writing' || journal.status === 'restoring') return journal;
  return null;
}

export async function clearJournal() {
  await setJournal(null);
}
