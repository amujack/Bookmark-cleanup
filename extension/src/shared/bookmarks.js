import { normalizeUrl, domainOf } from './url.js';

export const ROOTS = {
  bar: { id: '1', labelKey: 'report.scopeBar' },
  other: { id: '2', labelKey: 'report.scopeOther' },
  mobile: { id: '3', labelKey: 'report.scopeMobile' }
};

export const ROOT_KEYS = ['bar', 'other', 'mobile'];

/*
 * 根节点 id 并不总是 "1" / "2" / "3"。
 * 从同步、导入或旧的配置文件恢复出来的书签树，根节点会带全局自增 id
 * （实测见过 书签栏=1203、其他书签=1204）。写回如果按 "1"/"2"/"3" 去找，
 * 就会一个根都匹配不上——旧版正是因此弹一句提示、一条书签都没写。
 * 顺序由 Chrome 的模型保证：书签栏、其他书签、移动端书签；id 只能是辅助判断。
 */
export function rootIdsFromTree(root) {
  const children = (root && root.children) || [];
  const canonical = { 1: 'bar', 2: 'other', 3: 'mobile' };
  const ids = { bar: null, other: null, mobile: null };
  children.forEach((node, index) => {
    const id = String(node.id);
    const key = canonical[id] || ROOT_KEYS[index];
    if (key && !ids[key]) ids[key] = id;
  });
  return ids;
}

export async function resolveRootIds() {
  const tree = await chrome.bookmarks.getTree();
  return rootIdsFromTree(tree[0]);
}

export function rootKeyOf(rootId, ids) {
  const id = String(rootId == null ? '' : rootId);
  if (ROOT_KEYS.includes(id)) return id;
  if (ids) {
    for (const key of ROOT_KEYS) {
      if (ids[key] && ids[key] === id) return key;
    }
  }
  if (id === '1') return 'bar';
  if (id === '2') return 'other';
  if (id === '3') return 'mobile';
  return 'bar';
}

/** 把条目上的 rootId（真实 id 或旧会话里的 key）统一成 bar / other / mobile */
export function rootKeyOfItem(item, ids) {
  return rootKeyOf(item && item.rootId, ids);
}

export function flattenBrowserTree(tree) {
  const items = [];
  const folders = [];
  for (const root of tree.children || []) {
    const rootId = root.id;
    collect(root, rootId, [], items, folders);
  }
  return { items, folders };
}

function collect(node, rootId, path, items, folders) {
  for (const child of node.children || []) {
    if (child.url) {
      items.push({
        id: child.id,
        title: child.title || child.url,
        url: child.url,
        path: [...path],
        rootId,
        dateAdded: child.dateAdded || 0
      });
    } else {
      const name = child.title || '';
      folders.push({ id: child.id, title: name, path: [...path], rootId });
      collect(child, rootId, [...path, name], items, folders);
    }
  }
}

export async function loadBrowserBookmarks() {
  const tree = await chrome.bookmarks.getTree();
  const { items, folders } = flattenBrowserTree(tree[0]);
  return { items, folders, tree: tree[0] };
}

export function findDuplicates(items, opts = {}) {
  const map = new Map();
  for (const item of items) {
    if (!item.url) continue;
    const key = normalizeUrl(item.url, opts);
    if (!key) continue;
    const bucket = map.get(key);
    if (bucket) bucket.push(item);
    else map.set(key, [item]);
  }
  const groups = [];
  for (const [key, list] of map) {
    if (list.length > 1) groups.push({ key, items: list });
  }
  groups.sort((a, b) => b.items.length - a.items.length);
  return groups;
}

export function pickKeeper(group, strategy = 'oldest') {
  const list = [...group.items];
  if (strategy === 'deepest') {
    list.sort((a, b) => b.path.length - a.path.length || (a.dateAdded || 0) - (b.dateAdded || 0));
  } else if (strategy === 'longest') {
    list.sort((a, b) => (b.title || '').length - (a.title || '').length);
  } else {
    list.sort((a, b) => (a.dateAdded || 0) - (b.dateAdded || 0));
  }
  return list[0];
}

export function duplicateMarks(items, opts = {}) {
  const groups = findDuplicates(items, opts);
  const marks = new Map();
  for (const group of groups) {
    for (const item of group.items) {
      marks.set(item.id, group.items.length);
    }
  }
  return marks;
}

export function domainStats(items) {
  const map = new Map();
  for (const item of items) {
    const domain = domainOf(item.url);
    if (!domain) continue;
    const entry = map.get(domain) || { domain, count: 0, items: [] };
    entry.count += 1;
    entry.items.push(item);
    map.set(domain, entry);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

export function emptyFolderPaths(folders, items) {
  const used = new Set();
  for (const item of items) {
    for (let i = 1; i <= item.path.length; i += 1) {
      used.add(item.path.slice(0, i).join('\u0000'));
    }
  }
  return folders.filter((folder) => {
    const full = [...folder.path, folder.title].join('\u0000');
    return !used.has(full);
  });
}

export function folderTree(folders, items) {
  const nodes = new Map();
  const root = { name: '', fullPath: [], children: [] };
  const ensure = (pathArr) => {
    const key = pathArr.join('\u0000');
    if (nodes.has(key)) return nodes.get(key);
    const parentPath = pathArr.slice(0, -1);
    const parent = parentPath.length ? ensure(parentPath) : root;
    const node = { name: pathArr[pathArr.length - 1] || '', fullPath: pathArr, children: [], count: 0 };
    parent.children.push(node);
    nodes.set(key, node);
    return node;
  };
  for (const folder of folders) ensure([...folder.path, folder.title]);
  for (const item of items) {
    let node = root;
    for (const part of item.path) node = ensure([...node.fullPath, part]);
    node.count += 1;
    if (item.path.length === 0) root.count += 1;
  }
  return root;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleSeeded(list, seed) {
  const random = mulberry32(seed);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function spreadSameDomain(list, gap = 3) {
  const out = [];
  const pending = [...list];
  while (pending.length) {
    let placed = false;
    for (let i = 0; i < pending.length; i += 1) {
      const candidate = pending[i];
      const recent = out.slice(-gap);
      const clash = recent.some((r) => r.domain === candidate.domain);
      if (!clash) {
        out.push(candidate);
        pending.splice(i, 1);
        placed = true;
        break;
      }
    }
    if (!placed) {
      out.push(pending.shift());
    }
  }
  return out;
}

export function buildQueue(items, { seed = Date.now(), strategy = 'random', filterDomain = null } = {}) {
  let pool = items;
  if (filterDomain) pool = items.filter((item) => domainOf(item.url) === filterDomain);
  const decorated = pool.map((item) => ({ ...item, domain: domainOf(item.url) }));
  let ordered = shuffleSeeded(decorated, seed);
  if (strategy === 'spread') ordered = spreadSameDomain(ordered);
  return ordered;
}

export function applyDecisions(items, decisions) {
  const out = [];
  for (const item of items) {
    const decision = decisions.get(item.id) || decisions[item.id];
    if (decision === 'delete' || decision?.type === 'delete') continue;
    if (decision && typeof decision === 'object' && decision.type === 'move') {
      out.push({ ...item, path: decision.to });
    } else {
      out.push(item);
    }
  }
  return out;
}

export function summarize(items, folders) {
  const duplicates = findDuplicates(items, {});
  const dupItems = duplicates.reduce((sum, group) => sum + group.items.length - 1, 0);
  const empty = emptyFolderPaths(folders, items);
  const domains = domainStats(items);
  return {
    total: items.length,
    folders: folders.length,
    duplicateGroups: duplicates.length,
    duplicateItems: dupItems,
    domains: domains.length,
    emptyFolders: empty.length,
    topDomains: domains.slice(0, 8),
    duplicates,
    empty
  };
}
