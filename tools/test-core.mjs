import assert from 'node:assert/strict';
import { normalizeUrl, domainOf, hostOf } from '../extension/src/shared/url.js';
import {
  findDuplicates,
  pickKeeper,
  domainStats,
  emptyFolderPaths,
  buildQueue,
  applyDecisions,
  summarize
} from '../extension/src/shared/bookmarks.js';

let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log('  ok  ' + name);
};

console.log('normalizeUrl');

check('strips tracking parameters and sorts the rest', () => {
  assert.equal(
    normalizeUrl('https://example.com/post?utm_source=x&b=2&a=1'),
    'https://example.com/post?a=1&b=2'
  );
});

check('drops www, anchors and the trailing slash', () => {
  assert.equal(
    normalizeUrl('http://www.Example.com/post/#comments'),
    'https://example.com/post'
  );
});

check('keeps meaningful query parameters', () => {
  assert.equal(normalizeUrl('https://youtube.com/watch?v=abc'), 'https://youtube.com/watch?v=abc');
});

check('keeps a non-default port', () => {
  assert.equal(normalizeUrl('https://example.com:8443/x'), 'https://example.com:8443/x');
});

check('root path stays /', () => {
  assert.equal(normalizeUrl('https://example.com/'), 'https://example.com/');
});

check('decodes percent-encoded paths', () => {
  assert.equal(normalizeUrl('https://example.com/%E4%B8%AD%E6%96%87'), 'https://example.com/中文');
});

console.log('domainOf');

check('strips www', () => assert.equal(domainOf('https://www.example.com/a'), 'example.com'));
check('keeps the registrable domain', () => assert.equal(domainOf('https://a.b.example.com/'), 'example.com'));
check('handles multi-part suffixes', () => assert.equal(domainOf('https://shop.example.co.uk/'), 'example.co.uk'));
check('handles .com.cn', () => assert.equal(domainOf('https://www.example.com.cn/'), 'example.com.cn'));
check('hostOf strips www', () => assert.equal(hostOf('https://www.example.com/a'), 'example.com'));

console.log('duplicates');

const items = [
  { id: '1', title: 'A', url: 'https://example.com/post', path: [], rootId: '1', dateAdded: 300 },
  { id: '2', title: 'B', url: 'https://www.example.com/post/', path: ['Work'], rootId: '1', dateAdded: 100 },
  { id: '3', title: 'C', url: 'https://example.com/post?utm_source=x', path: ['A', 'B'], rootId: '1', dateAdded: 200 },
  { id: '4', title: 'D', url: 'https://example.com/post#c', path: [], rootId: '1', dateAdded: 400 },
  { id: '5', title: 'E', url: 'https://other.com/', path: [], rootId: '1', dateAdded: 500 }
];

check('groups five variants of one page into a single group', () => {
  const groups = findDuplicates(items);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].items.length, 4);
});

check('picks the oldest copy by default', () => {
  const group = findDuplicates(items)[0];
  assert.equal(pickKeeper(group, 'oldest').id, '2');
});

check('picks the deepest copy when asked', () => {
  const group = findDuplicates(items)[0];
  assert.equal(pickKeeper(group, 'deepest').id, '3');
});

check('counts domains', () => {
  const stats = domainStats(items);
  assert.equal(stats[0].domain, 'example.com');
  assert.equal(stats[0].count, 4);
});

console.log('folders');

const folders = [
  { id: 'f1', title: 'Work', path: [], rootId: '1' },
  { id: 'f2', title: 'Empty', path: [], rootId: '1' },
  { id: 'f3', title: 'Deep', path: ['Work'], rootId: '1' }
];

check('finds folders with no descendants', () => {
  const empty = emptyFolderPaths(folders, items);
  const names = empty.map((f) => f.title).sort();
  assert.deepEqual(names, ['Deep', 'Empty']);
});

console.log('queue');

check('queue keeps only bookmarks of the requested domain', () => {
  const queue = buildQueue(items, { seed: 42, filterDomain: 'other.com' });
  assert.equal(queue.length, 1);
  assert.equal(queue[0].id, '5');
});

check('seeded shuffle is reproducible', () => {
  const a = buildQueue(items, { seed: 7 }).map((i) => i.id);
  const b = buildQueue(items, { seed: 7 }).map((i) => i.id);
  assert.deepEqual(a, b);
});

console.log('decisions');

check('applies delete and move, keeps undecided items', () => {
  const decisions = new Map([
    ['1', 'delete'],
    ['2', { type: 'move', to: ['Archive'] }],
    ['3', 'keep']
  ]);
  const out = applyDecisions(items, decisions);
  assert.equal(out.length, 4);
  assert.ok(!out.some((i) => i.id === '1'));
  assert.deepEqual(out.find((i) => i.id === '2').path, ['Archive']);
});

check('summarize reports totals and duplicates', () => {
  const summary = summarize(items, folders);
  assert.equal(summary.total, 5);
  assert.equal(summary.duplicateGroups, 1);
  assert.equal(summary.duplicateItems, 3);
  assert.equal(summary.emptyFolders, 2);
});

console.log(`\n${passed} assertions passed`);
