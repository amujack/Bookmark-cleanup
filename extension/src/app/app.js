import { initI18n, t, applyI18n, toggleLang } from '../shared/i18n.js';
import {
  getSettings,
  setSettings,
  getSession,
  setSession,
  getProgress,
  setProgress,
  clearSession,
  setInsights,
  browserLabel
} from '../shared/store.js';
import * as bm from '../shared/bookmarks.js';
import { readBookmarkFile, exportBookmarkHtml, downloadText, stamp } from '../shared/html-io.js';
import { writeBack, snapshotCurrentTree, restoreSnapshot, pendingWrite } from '../shared/writer.js';
import { probePage, faviconUrl, posterTint } from '../shared/preview.js';
import { hostOf, domainOf } from '../shared/url.js';

const $ = (sel) => document.querySelector(sel);

const state = {
  source: 'browser',
  items: [],
  folders: [],
  summary: null,
  queue: [],
  cursor: 0,
  decisions: new Map(),
  undoStack: [],
  deleted: 0,
  moved: 0,
  kept: 0,
  deduped: 0,
  writing: false,
  initialTotal: 0,
  dupCounts: new Map(),
  domainCounts: new Map(),
  finalItems: [],
  backupDone: false,
  animating: false
};

let settings = null;
let previewToken = 0;
let wheelAccum = 0;
let wheelLockUntil = 0;
let toastTimer = null;

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => {
      el.hidden = true;
    }, 220);
  }, 2600);
}

function show(name) {
  document.querySelectorAll('[data-screen]').forEach((section) => {
    section.hidden = section.id !== `screen-${name}`;
  });
  if (name !== 'swipe') {
    $('#frame').removeAttribute('src');
    previewToken += 1;
  }
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

/* ---------------- data ---------------- */

async function scanBrowser() {
  try {
    const { items, folders } = await bm.loadBrowserBookmarks();
    if (!items.length) {
      toast(t('err.noBookmarks'));
      return;
    }
    enterData(items, folders, 'browser');
  } catch (error) {
    toast(String((error && error.message) || error));
  }
}

function enterData(items, folders, source) {
  state.source = source;
  state.items = items;
  state.folders = folders;
  state.initialTotal = items.length;
  state.decisions = new Map();
  state.deduped = 0;
  const summary = bm.summarize(items, folders);
  state.summary = summary;
  setInsights({
    total: summary.total,
    folders: summary.folders,
    dupes: summary.duplicateItems,
    domains: summary.domains,
    at: Date.now()
  });
  renderReport();
  show('report');
}

function scopeText(scope) {
  const parts = [];
  if (scope.bar) parts.push(t('write.scopeBar'));
  if (scope.other) parts.push(t('write.scopeOther'));
  if (scope.mobile) parts.push(t('write.scopeMobile'));
  return parts.join(' + ') || t('common.none');
}

function renderReport() {
  const summary = state.summary;
  $('#stTotal').textContent = summary.total.toLocaleString();
  $('#stFolders').textContent = summary.folders.toLocaleString();
  $('#stDupes').textContent = summary.duplicateGroups.toLocaleString();
  $('#stDomains').textContent = summary.domains.toLocaleString();

  $('#dupeText').textContent = summary.duplicateGroups
    ? t(summary.duplicateItems === 1 ? 'report.dupItemsOne' : 'report.dupItems', {
        n: summary.duplicateItems
      })
    : t('report.dedupeNone');
  $('#btnDedupe').disabled = summary.duplicateGroups === 0;

  $('#emptyText').textContent = summary.emptyFolders
    ? t('common.folders', { n: summary.emptyFolders })
    : t('report.noEmpty');
  $('#btnCleanEmpty').disabled = summary.emptyFolders === 0;

  const list = $('#domainList');
  list.innerHTML = '';
  const max = summary.topDomains.length ? summary.topDomains[0].count : 1;
  summary.topDomains.forEach((entry) => {
    const li = document.createElement('li');
    const nameWrap = document.createElement('div');
    nameWrap.className = 'domain-name';
    const name = document.createElement('span');
    name.textContent = entry.domain;
    const bar = document.createElement('div');
    bar.className = 'bar';
    const fill = document.createElement('i');
    fill.style.width = `${Math.max(6, (entry.count / max) * 100)}%`;
    bar.appendChild(fill);
    nameWrap.append(name, bar);

    const count = document.createElement('span');
    count.className = 'domain-count';
    count.textContent = String(entry.count);
    li.append(nameWrap, count);
    li.title = t('report.byDomain');
    li.addEventListener('click', () => startRound(entry.domain));
    list.appendChild(li);
  });

  $('#scopeLabel').textContent = `${t('report.scopeLabel')}: ${scopeText(settings.scope)}`;

  const resumable = canResume();
  $('#btnStart').textContent = resumable ? t('report.resume', { i: state.cursor + 1 }) : t('report.start');
  $('#btnRestart').hidden = !resumable;
}

function dedupeAll() {
  const groups = bm.findDuplicates(state.items, { ignoreWww: settings.dedupe !== 'strict' });
  const drop = new Set();
  for (const group of groups) {
    const keeper = bm.pickKeeper(group, settings.keep);
    for (const item of group.items) {
      if (item.id !== keeper.id) drop.add(item.id);
    }
  }
  state.deduped += drop.size;
  state.items = state.items.filter((item) => !drop.has(item.id));
  if (drop.size) {
    // 队列里可能还挂着刚被去掉的条目，同步剔除，否则继续清理时会翻到已不存在的项
    const alive = new Set(state.items.map((item) => item.id));
    const processed = state.queue.slice(0, state.cursor).filter((item) => alive.has(item.id)).length;
    state.queue = state.queue.filter((item) => alive.has(item.id));
    state.cursor = Math.min(processed, state.queue.length);
    for (const id of [...state.decisions.keys()]) {
      if (!alive.has(id)) state.decisions.delete(id);
    }
    recountDecisions();
    saveProgress();
  }
  state.summary = bm.summarize(state.items, state.folders);
  renderReport();
  toast(t('report.dedupeDone', { n: drop.size }));
}

function cleanEmptyFolders() {
  const empty = bm.emptyFolderPaths(state.folders, state.items);
  const keys = new Set(empty.map((folder) => [...folder.path, folder.title].join('\u0000')));
  state.folders = state.folders.filter(
    (folder) => !keys.has([...folder.path, folder.title].join('\u0000'))
  );
  state.summary = bm.summarize(state.items, state.folders);
  renderReport();
  toast(t('report.cleanDone', { n: empty.length }));
}

/* ---------------- round ---------------- */

function startRound(filterDomain) {
  const queue = bm.buildQueue(state.items, {
    seed: Date.now() & 0xffffffff,
    strategy: 'spread',
    filterDomain
  });
  if (!queue.length) {
    toast(t('err.noBookmarks'));
    return;
  }
  state.queue = queue;
  state.cursor = 0;
  state.decisions = new Map();
  state.undoStack = [];
  state.deleted = 0;
  state.moved = 0;
  state.kept = 0;
  state.dupCounts = bm.duplicateMarks(state.items, { ignoreWww: settings.dedupe !== 'strict' });
  state.domainCounts = new Map();
  for (const item of state.items) {
    const d = domainOf(item.url);
    state.domainCounts.set(d, (state.domainCounts.get(d) || 0) + 1);
  }

  setSession({
    source: state.source,
    items: state.items,
    folders: state.folders,
    queueIds: queue.map((item) => item.id),
    filterDomain: filterDomain || null,
    startedAt: Date.now()
  });
  setProgress({ cursor: 0, decisions: {}, deleted: 0, moved: 0, kept: 0, deduped: state.deduped });

  $('#roundEnd').hidden = true;
  show('swipe');
  renderCard();
}

async function restoreSession(session) {
  const map = new Map(session.items.map((item) => [item.id, item]));
  const queue = (session.queueIds || []).map((id) => map.get(id)).filter(Boolean);
  if (!queue.length) {
    await clearSession();
    return;
  }
  const progress = (await getProgress()) || {};
  state.source = session.source || 'browser';
  state.items = session.items;
  state.folders = session.folders || [];
  state.initialTotal = session.items.length;
  state.queue = queue;
  state.cursor = progress.cursor || 0;
  state.decisions = new Map(Object.entries(progress.decisions || {}));
  state.deleted = progress.deleted || 0;
  state.moved = progress.moved || 0;
  state.kept = progress.kept || 0;
  state.deduped = progress.deduped || 0;
  state.undoStack = [];
  state.summary = bm.summarize(state.items, state.folders);
  state.dupCounts = bm.duplicateMarks(state.items, { ignoreWww: settings.dedupe !== 'strict' });
  state.domainCounts = new Map();
  for (const item of state.items) {
    const d = domainOf(item.url);
    state.domainCounts.set(d, (state.domainCounts.get(d) || 0) + 1);
  }
  show('swipe');
  if (state.cursor >= state.queue.length) endRound();
  else renderCard();
}

function saveProgress() {
  setProgress({
    cursor: state.cursor,
    decisions: Object.fromEntries(state.decisions),
    deleted: state.deleted,
    moved: state.moved,
    kept: state.kept,
    deduped: state.deduped
  });
}

function recountDecisions() {
  state.deleted = 0;
  state.moved = 0;
  state.kept = 0;
  for (const value of state.decisions.values()) {
    if (value === 'delete') state.deleted += 1;
    else if (value === 'keep') state.kept += 1;
    else state.moved += 1;
  }
}

function canResume() {
  return Boolean(state.queue.length) && state.cursor > 0 && state.cursor < state.queue.length;
}

function resumeRound() {
  if (!state.queue.length) {
    startRound(null);
    return;
  }
  if (state.cursor >= state.queue.length) {
    show('swipe');
    endRound();
    return;
  }
  $('#roundEnd').hidden = true;
  show('swipe');
  renderCard();
}

/* 停在当前位置：保留已做的决定，直接进入写回步骤 */
function stopRound() {
  previewToken += 1;
  const frame = $('#frame');
  frame.hidden = true;
  frame.classList.remove('loaded');
  frame.removeAttribute('src');
  $('#roundEnd').hidden = true;
  saveProgress();
  goWrite();
}

function updateCounters() {
  $('#delPill').textContent = state.deleted ? t('swipe.deleted', { n: state.deleted }) : '';
}

function renderCard() {
  const item = state.queue[state.cursor];
  if (!item) {
    endRound();
    return;
  }

  const total = state.queue.length;
  $('#progText').textContent = t('swipe.progress', { i: state.cursor + 1, n: total });
  $('#progFill').style.width = `${(state.cursor / total) * 100}%`;
  updateCounters();

  $('#cardTitle').textContent = item.title || item.url;
  $('#cardDomain').textContent = hostOf(item.url) || '—';
  $('#cardFolder').textContent = item.path.length ? item.path.join(' / ') : t('cat.root');
  $('#cardFav').src = faviconUrl(item.url, 32);
  $('#cardDesc').textContent = '';
  $('#posterLetter').textContent = (hostOf(item.url)[0] || '?').toUpperCase();
  $('#poster').style.background = posterTint(hostOf(item.url) || item.url);

  const chips = $('#cardChips');
  chips.innerHTML = '';
  const dupCount = state.dupCounts.get(item.id);
  if (dupCount > 1) {
    const chip = document.createElement('span');
    chip.className = 'chip warn';
    chip.textContent = `${t('swipe.dup')} · ${t('swipe.dupMore', { n: dupCount })}`;
    chips.appendChild(chip);
  }
  const sameDomain = state.domainCounts.get(domainOf(item.url)) || 0;
  if (sameDomain > 1) {
    const chip = document.createElement('button');
    chip.className = 'chip link';
    chip.textContent = t('swipe.sameDomain', { n: sameDomain - 1 });
    chip.addEventListener('click', () => {
      $('#sheet').hidden = true;
      startRound(domainOf(item.url));
    });
    chips.appendChild(chip);
  }
  const openChip = document.createElement('button');
  openChip.className = 'chip link';
  openChip.textContent = t('swipe.openTab');
  openChip.addEventListener('click', () => {
    chrome.tabs.create({ url: item.url });
  });
  chips.appendChild(openChip);

  loadPreview(item);
}

async function loadPreview(item) {
  const token = (previewToken += 1);
  const img = $('#posterImg');
  const frame = $('#frame');
  const frameState = $('#frameState');

  img.hidden = true;
  img.classList.remove('loaded');
  img.removeAttribute('src');
  frame.hidden = true;
  frame.classList.remove('loaded');
  frame.removeAttribute('src');
  frameState.hidden = true;

  if (!settings.preview) return;

  let meta = null;
  try {
    meta = await probePage(item.url);
  } catch {
    meta = null;
  }
  if (token !== previewToken) return;

  if (meta && meta.image) {
    img.onload = () => {
      if (token === previewToken) img.classList.add('loaded');
    };
    img.onerror = () => {
      img.hidden = true;
    };
    img.src = meta.image;
    img.hidden = false;
  }
  if (meta && meta.description) {
    $('#cardDesc').textContent = meta.description;
  }

  if (settings.preview && settings.autoFrame && meta && !meta.blocked) {
    mountFrame(item, token);
  } else if (meta && meta.blocked) {
    frameState.hidden = false;
    frameState.textContent = t('swipe.previewBlocked');
  }
}

function mountFrame(item, token) {
  const frame = $('#frame');
  const frameState = $('#frameState');
  frame.hidden = false;
  let settled = false;

  const timer = setTimeout(() => {
    if (settled || token !== previewToken) return;
    settled = true;
    frame.hidden = true;
    frameState.hidden = false;
    frameState.textContent = t('swipe.previewBlocked');
  }, 3500);

  frame.onload = () => {
    if (token !== previewToken) return;
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    frame.classList.add('loaded');
  };

  frame.src = item.url;
}

function decide(action, targetPath) {
  if (state.animating) return;
  const item = state.queue[state.cursor];
  if (!item) return;

  state.animating = true;
  const card = $('#card');
  const previous = state.decisions.has(item.id) ? state.decisions.get(item.id) : null;
  state.undoStack.push({ id: item.id, prev: previous });
  if (state.undoStack.length > 30) state.undoStack.shift();

  if (action === 'delete') {
    state.decisions.set(item.id, 'delete');
    state.deleted += 1;
  } else if (action === 'move') {
    state.decisions.set(item.id, { type: 'move', to: targetPath });
    state.moved += 1;
  } else {
    state.decisions.set(item.id, 'keep');
    state.kept += 1;
  }
  updateCounters();

  card.classList.add(action === 'delete' ? 'out-up' : 'out-down');

  setTimeout(() => {
    card.style.transition = 'none';
    card.style.opacity = '0';
    card.classList.remove('out-up', 'out-down');

    state.cursor += 1;
    state.animating = false;
    saveProgress();

    if (state.cursor >= state.queue.length) {
      card.style.transition = '';
      card.style.opacity = '1';
      endRound();
      return;
    }

    renderCard();
    requestAnimationFrame(() => {
      card.style.transition = '';
      card.style.opacity = '1';
      card.classList.add('in');
      setTimeout(() => card.classList.remove('in'), 320);
    });
  }, 230);
}

function undo() {
  if (!state.undoStack.length) return;
  const last = state.undoStack.pop();
  if (last.prev === null) state.decisions.delete(last.id);
  else   state.decisions.set(last.id, last.prev);

  recountDecisions();

  if (state.cursor > 0) state.cursor -= 1;
  $('#roundEnd').hidden = true;
  saveProgress();
  updateCounters();
  renderCard();
}

function endRound() {
  $('#roundEnd').hidden = false;
  const stats = $('#roundStats');
  stats.innerHTML = '';
  const add = (label, value) => {
    const box = document.createElement('div');
    const b = document.createElement('b');
    b.textContent = String(value);
    const span = document.createElement('span');
    span.textContent = label;
    box.append(b, span);
    stats.appendChild(box);
  };
  add(t('done.deleted'), state.deleted);
  add(t('done.moved'), state.moved);
  add(t('done.kept'), state.kept);
  $('#progFill').style.width = '100%';
}

/* ---------------- category sheet ---------------- */

function openSheet() {
  const item = state.queue[state.cursor];
  if (!item) return;
  $('#sheet').hidden = false;
  $('#sheetSearch').value = '';
  $('#newFolderName').value = '';
  renderFolderList('');
  setTimeout(() => $('#sheetSearch').focus(), 30);
}

function closeSheet() {
  $('#sheet').hidden = true;
}

function collectPaths() {
  const map = new Map();
  const add = (arr) => {
    if (!arr.length) return;
    const key = arr.join('\u0000');
    if (!map.has(key)) map.set(key, { arr, count: 0 });
  };
  for (const folder of state.folders) add([...folder.path, folder.title]);
  for (const item of state.items) add(item.path);
  for (const item of state.items) {
    const key = item.path.join('\u0000');
    if (map.has(key)) map.get(key).count += 1;
  }
  return [...map.values()].sort((a, b) => a.arr.join('/').localeCompare(b.arr.join('/')));
}

function renderFolderList(query) {
  const list = $('#folderList');
  list.innerHTML = '';
  const q = query.trim().toLowerCase();

  const rootBtn = document.createElement('button');
  rootBtn.className = 'folder-item root';
  rootBtn.innerHTML = `<span>${t('cat.root')}</span>`;
  rootBtn.addEventListener('click', () => {
    closeSheet();
    decide('move', []);
  });
  list.appendChild(rootBtn);

  for (const entry of collectPaths()) {
    const label = entry.arr.join(' / ');
    if (q && !label.toLowerCase().includes(q)) continue;
    const btn = document.createElement('button');
    btn.className = 'folder-item';
    const span = document.createElement('span');
    span.textContent = label;
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = entry.count ? String(entry.count) : '';
    btn.append(span, count);
    btn.addEventListener('click', () => {
      closeSheet();
      decide('move', entry.arr);
    });
    list.appendChild(btn);
  }
}

function createFolderAndMove() {
  const name = $('#newFolderName').value.trim();
  if (!name) return;
  closeSheet();
  decide('move', [name]);
}

/* ---------------- write ---------------- */

// 进写入页时勾选“数据真正所在的分类”。上一次保存的设置全是空时（很容易在页面上
// 手动取消掉），不要把一个空标准摆给用户——那是“点了覆盖写入却什么都没发生”的根源。
async function pickScope(roots) {
  const saved = settings.scope || {};
  if (saved.bar || saved.other || saved.mobile) return saved;
  const keys = new Set(state.finalItems.map((item) => bm.rootKeyOfItem(item, roots)));
  const fallback = {
    bar: keys.has('bar'),
    other: keys.has('other'),
    mobile: keys.has('mobile') && keys.size === 1
  };
  if (!fallback.bar && !fallback.other && !fallback.mobile) fallback.bar = true;
  return fallback;
}

async function goWrite() {
  state.finalItems = bm.applyDecisions(state.items, state.decisions);
  const folders = new Set();
  for (const item of state.finalItems) {
    for (let i = 1; i <= item.path.length; i += 1) folders.add(item.path.slice(0, i).join('\u0000'));
  }
  const left = Math.max(0, state.queue.length - state.cursor);
  $('#writeNote').hidden = left === 0;
  $('#writeNote').textContent = left === 0
    ? ''
    : t('write.notePartial', { done: state.decisions.size, left });
  $('#btnBackToSwipe').hidden = left === 0;
  $('#writeTitle').textContent = t('write.title', { name: browserLabel() });
  $('#writeSummary').textContent = t('write.summary', {
    n: state.finalItems.length.toLocaleString(),
    f: folders.size.toLocaleString()
  });
  const roots = await bm.resolveRootIds();
  const scope = await pickScope(roots);
  // 本机没有移动端书签这个根时直接不显示——勾了也写不进去
  const mobileRow = $('#scopeMobile').closest('label');
  if (mobileRow) mobileRow.hidden = !roots.mobile;
  $('#scopeBar').checked = scope.bar;
  $('#scopeOther').checked = scope.other;
  $('#scopeMobile').checked = Boolean(scope.mobile && roots.mobile);
  $('#mobileWarn').hidden = !$('#scopeMobile').checked;
  $('#confirmLabel').textContent = t('write.confirmTitle', { word: 'DELETE' });
  $('#confirmInput').value = '';
  $('#btnWrite').disabled = true;
  $('#btnWrite').textContent = t('write.btn');
  $('#writeProgress').hidden = true;
  $('#backupState').textContent = '';
  $('#writeFailHint').hidden = true;
  state.backupDone = false;
  $('#roundEnd').hidden = true;
  show('write');
}

async function doBackup() {
  const { items } = await bm.loadBrowserBookmarks();
  const snapshot = await snapshotCurrentTree();
  const base = `bookmarks-backup-${stamp()}`;
  downloadText(`${base}.html`, exportBookmarkHtml(items));
  setTimeout(() => {
    downloadText(`${base}.json`, JSON.stringify(snapshot, null, 2), 'application/json');
  }, 500);
  state.backupDone = true;
  $('#backupState').textContent = t('write.backupOk');
}

function setWriteBusy(busy) {
  state.writing = busy;
  const controls = [
    '#scopeBar', '#scopeOther', '#scopeMobile',
    '#confirmInput', '#btnBackup', '#btnRestore', '#btnExport', '#btnBackToSwipe'
  ];
  for (const selector of controls) {
    const node = $(selector);
    if (node) node.disabled = busy;
  }
}

async function doWrite() {
  if (state.writing) return;
  // 扩展被更新/重载后，旧标签页里的 chrome.* 会失效：不拦住的话点击只会静默失败
  if (!chrome.runtime || !chrome.runtime.id) {
    toast(t('write.contextLost'));
    return;
  }

  const scope = {
    bar: $('#scopeBar').checked,
    other: $('#scopeOther').checked,
    mobile: $('#scopeMobile').checked
  };
  if (!scope.bar && !scope.other && !scope.mobile) {
    toast(t('write.scopeNeeded'));
    return;
  }
  if (!state.finalItems.length) {
    toast(t('write.nothingToWrite'));
    return;
  }
  if ($('#confirmInput').value.trim().toUpperCase() !== 'DELETE') {
    toast(t('write.confirmFirst', { word: 'DELETE' }));
    return;
  }

  setWriteBusy(true);
  $('#writeFailHint').hidden = true;
  $('#btnWrite').disabled = true;
  $('#writeProgress').hidden = false;
  $('#btnWrite').textContent = t('write.progress', { done: 0, total: state.finalItems.length });

  try {
    // 先落一份快照：写入中途失败时，用户手上永远有一个可以点“从快照还原”的状态
    await snapshotCurrentTree();

    const result = await writeBack(state.finalItems, scope, (done, total) => {
      $('#writeFill').style.width = `${(done / Math.max(total, 1)) * 100}%`;
      $('#writeProgressText').textContent = t('write.progress', { done, total });
    });
    await setSettings({ scope });
    await showDone(result);
  } catch (error) {
    const code = error && error.message;
    if (code === 'write-busy') {
      toast(t('write.busy'));
    } else if (code === 'scope-empty') {
      toast(t('write.scopeNeeded'));
    } else if (code === 'scope-missing') {
      toast(t('write.scopeMissing'));
    } else if (code === 'nothing-to-write') {
      toast(t('write.nothingToWrite'));
    } else if (String(code).includes('context invalidated')) {
      toast(t('write.contextLost'));
    } else {
      toast(t('write.fail', { msg: code || 'error' }));
    }
    // 只有在清空/搬移阶段失败，原始书签才可能被动过
    if (error && error.treeMayBeChanged) {
      $('#writeFailHint').textContent = t('write.mayNeedRestore');
      $('#writeFailHint').hidden = false;
    }
  } finally {
    setWriteBusy(false);
    $('#btnWrite').textContent = t('write.btn');
    $('#btnWrite').disabled = $('#confirmInput').value.trim().toUpperCase() !== 'DELETE';
  }
}

async function showDone(result) {
  const before = state.initialTotal;
  const after = state.finalItems.length;
  $('#doneBefore').textContent = before.toLocaleString();
  $('#doneAfter').textContent = after.toLocaleString();
  $('#doneDeleted').textContent = String(state.deleted);
  $('#doneMoved').textContent = String(state.moved);
  $('#doneDeduped').textContent = String(state.deduped);

  // 写完直接回读浏览器：让“到底写进去没有”有一个可核对的事实，而不是只说一句“已完成”
  const expected = result && typeof result.expected === 'number' ? result.expected : after;
  let live = null;
  try {
    const { items } = await bm.loadBrowserBookmarks();
    live = items.length;
  } catch {
    live = null;
  }
  const liveNode = $('#doneLive');
  if (liveNode) {
    const parts = [];
    if (live !== null) parts.push(t('done.liveCount', { n: live.toLocaleString() }));
    if (result && result.skipped) parts.push(t('done.skipped', { n: String(result.skipped) }));
    liveNode.hidden = parts.length === 0;
    liveNode.textContent = parts.join(' · ');
  }
  const warnNode = $('#doneWarn');
  if (warnNode) {
    const bad = result && typeof result.written === 'number' && result.written !== expected;
    warnNode.hidden = !bad;
    if (bad) warnNode.textContent = t('done.mismatch', { written: String(result.written), expected: String(expected) });
  }

  await clearSession();
  show('done');
}

function exportHtml() {
  const items = state.finalItems.length ? state.finalItems : state.items;
  downloadText(`bookmarks-${stamp()}.html`, exportBookmarkHtml(items));
  toast(t('write.exportOk', { n: items.length }));
}

/* ---------------- banner ---------------- */

async function maybeShowBanner() {
  const journal = await pendingWrite();
  if (!journal) return;
  $('#banner').hidden = false;
  $('#bannerText').textContent = t('write.warnInterrupted');
  $('#bannerRestore').onclick = async () => {
    try {
      await restoreSnapshot();
      toast(t('write.restoreOk'));
      $('#banner').hidden = true;
    } catch (error) {
      toast(String((error && error.message) || error));
    }
  };
}

/* ---------------- bind ---------------- */

function bind() {
  $('#btnLang').addEventListener('click', async () => {
    await toggleLang();
    settings = await getSettings();
    if (state.summary && !$('#screen-report').hidden) renderReport();
    if (state.queue.length && !$('#screen-swipe').hidden) renderCard();
  });

  $('#btnSettings').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  $('#btnScan').addEventListener('click', scanBrowser);
  $('#btnImport').addEventListener('click', () => $('#fileInput').click());
  $('#fileInput').addEventListener('change', async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const { items, folders } = await readBookmarkFile(file);
      if (!items.length) {
        toast(t('err.parse'));
        return;
      }
      enterData(items, folders, 'import');
    } catch (error) {
      toast(t('err.parse'));
    }
    event.target.value = '';
  });

  document.addEventListener('dragover', (event) => {
    if (!$('#screen-welcome').hidden) event.preventDefault();
  });
  document.addEventListener('drop', async (event) => {
    if ($('#screen-welcome').hidden) return;
    event.preventDefault();
    const file = event.dataTransfer && event.dataTransfer.files[0];
    if (!file) return;
    try {
      const { items, folders } = await readBookmarkFile(file);
      if (items.length) enterData(items, folders, 'import');
      else toast(t('err.parse'));
    } catch {
      toast(t('err.parse'));
    }
  });

  $('#btnDedupe').addEventListener('click', dedupeAll);
  $('#btnCleanEmpty').addEventListener('click', cleanEmptyFolders);
  $('#btnStart').addEventListener('click', () => {
    if (canResume()) resumeRound();
    else startRound(null);
  });
  $('#btnRestart').addEventListener('click', () => startRound(null));
  $('#btnStop').addEventListener('click', stopRound);
  $('#btnBackToSwipe').addEventListener('click', () => resumeRound());

  $('#btnKeep').addEventListener('click', () => decide('keep'));
  $('#btnDelete').addEventListener('click', () => decide('delete'));
  $('#btnMove').addEventListener('click', openSheet);
  $('#btnUndo').addEventListener('click', undo);
  $('#btnSwipeBack').addEventListener('click', () => {
    show('report');
    renderReport();
  });

  $('#stage').addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      if (state.animating || Date.now() < wheelLockUntil) return;
      wheelAccum += event.deltaY;
      if (wheelAccum > 55) {
        wheelAccum = 0;
        wheelLockUntil = Date.now() + 380;
        decide('keep');
      } else if (wheelAccum < -55) {
        wheelAccum = 0;
        wheelLockUntil = Date.now() + 380;
        decide('delete');
      }
    },
    { passive: false }
  );

  let touchStartY = 0;
  $('#stage').addEventListener(
    'touchstart',
    (event) => {
      touchStartY = event.touches[0].clientY;
    },
    { passive: true }
  );
  $('#stage').addEventListener(
    'touchend',
    (event) => {
      const delta = touchStartY - event.changedTouches[0].clientY;
      if (Math.abs(delta) < 60 || state.animating) return;
      decide(delta > 0 ? 'keep' : 'delete');
    },
    { passive: true }
  );

  document.addEventListener('keydown', (event) => {
    const tag = (event.target && event.target.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    if (!$('#sheet').hidden && event.key === 'Escape') {
      closeSheet();
      return;
    }
    if ($('#screen-swipe').hidden) return;

    switch (event.key) {
      case 'ArrowDown':
      case ' ':
      case 'PageDown':
        event.preventDefault();
        decide('keep');
        break;
      case 'ArrowUp':
      case 'Delete':
      case 'Backspace':
        event.preventDefault();
        decide('delete');
        break;
      case 'z':
      case 'Z':
        undo();
        break;
      case 'c':
      case 'C':
        openSheet();
        break;
      case 'o':
      case 'O': {
        const item = state.queue[state.cursor];
        if (item) chrome.tabs.create({ url: item.url });
        break;
      }
      case 'Escape':
        show('report');
        renderReport();
        break;
      default:
        break;
    }
  });

  $('#sheetClose').addEventListener('click', closeSheet);
  $('#sheet').addEventListener('click', (event) => {
    if (event.target === $('#sheet')) closeSheet();
  });
  $('#sheetSearch').addEventListener('input', (event) => renderFolderList(event.target.value));
  $('#btnNewFolder').addEventListener('click', createFolderAndMove);
  $('#newFolderName').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') createFolderAndMove();
  });

  $('#btnFinish').addEventListener('click', goWrite);

  $('#scopeMobile').addEventListener('change', (event) => {
    $('#mobileWarn').hidden = !event.target.checked;
  });

  $('#confirmInput').addEventListener('input', (event) => {
    if (state.writing) return;
    const ok = event.target.value.trim().toUpperCase() === 'DELETE';
    $('#btnWrite').disabled = !ok;
    $('#btnWrite').textContent = ok ? t('write.btn') : t('write.btnDisabled');
  });

  $('#confirmInput').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    const button = $('#btnWrite');
    if (state.writing || button.disabled) return;
    event.preventDefault();
    button.click();
  });

  $('#btnBackup').addEventListener('click', doBackup);
  $('#btnWrite').addEventListener('click', doWrite);
  $('#btnExport').addEventListener('click', exportHtml);
  $('#btnRestore').addEventListener('click', async () => {
    try {
      await restoreSnapshot();
      toast(t('write.restoreOk'));
    } catch (error) {
      toast(String((error && error.message) || error));
    }
  });

  $('#btnAgain').addEventListener('click', async () => {
    await clearSession();
    await scanBrowser();
  });
  $('#btnDoneExport').addEventListener('click', exportHtml);

  $('#bannerClose').addEventListener('click', () => {
    $('#banner').hidden = true;
  });

  document.addEventListener('langchange', () => {
    $('#browserDesc').textContent = t('welcome.browser.desc', { name: browserLabel() });
    if (state.summary && !$('#screen-report').hidden) renderReport();
  });
}

async function boot() {
  await initI18n();
  applyI18n(document);
  settings = await getSettings();
  $('#browserDesc').textContent = t('welcome.browser.desc', { name: browserLabel() });

  bind();
  await maybeShowBanner();

  const session = await getSession();
  if (session && session.queueIds && session.queueIds.length) {
    const progress = (await getProgress()) || {};
    const button = $('#btnResume');
    button.hidden = false;
    button.textContent = `${t('popup.resume')} · ${progress.cursor || 0}/${session.queueIds.length}`;
    button.addEventListener('click', () => restoreSession(session));
  }

  show('welcome');
}

boot();
