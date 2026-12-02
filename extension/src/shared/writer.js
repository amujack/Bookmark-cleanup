import { getJournal, setJournal, setSnapshot, getSnapshot } from './store.js';

const STAGING_TITLE = '__bookmark_cleanup_staging__';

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
  const rootIds = selectedRootIds(scope);
  if (!rootIds.length) throw new Error('scope-empty');

  const total = items.length;
  let done = 0;
  let stagingId = null;

  await setJournal({ status: 'writing', startedAt: Date.now(), rootIds });

  try {
    const staging = await chrome.bookmarks.create({ parentId: rootIds[0], title: STAGING_TITLE });
    stagingId = staging.id;

    const buckets = new Map();
    for (const rootId of rootIds) {
      const sub = await chrome.bookmarks.create({ parentId: stagingId, title: rootId });
      buckets.set(rootId, sub.id);
    }

    for (const rootId of rootIds) {
      const list = items.filter((item) => (item.rootId || '1') === rootId);
      await emitTree(buildTree(list), buckets.get(rootId), () => {
        done += 1;
        onProgress(done, total);
      });
    }

    const created = await chrome.bookmarks.getChildren(stagingId);
    if (created.length !== rootIds.length) throw new Error('staging-verify-failed');

    for (const rootId of rootIds) {
      const children = await chrome.bookmarks.getChildren(rootId);
      for (const child of children) {
        if (child.id === stagingId) continue;
        await chrome.bookmarks.removeTree(child.id);
      }
    }

    for (const rootId of rootIds) {
      const children = await chrome.bookmarks.getChildren(buckets.get(rootId));
      let index = 0;
      for (const child of children) {
        await chrome.bookmarks.move(child.id, { parentId: rootId, index });
        index += 1;
      }
    }

    await chrome.bookmarks.removeTree(stagingId);
    stagingId = null;
    await setJournal({ status: 'done', finishedAt: Date.now(), written: total });
    return { ok: true, written: total };
  } catch (error) {
    if (stagingId) {
      try {
        await chrome.bookmarks.removeTree(stagingId);
      } catch {
        /* staging may already be gone */
      }
    }
    await setJournal({
      status: 'failed',
      at: Date.now(),
      error: String((error && error.message) || error)
    });
    throw error;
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
      const children = await chrome.bookmarks.getChildren(rootId);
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
