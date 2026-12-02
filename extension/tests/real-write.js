// 在真实 chrome.bookmarks 上复现写入失败。只能从扩展页打开（file:// 没有 API）。
const out = document.getElementById('out');
const log = [];
const say = (line) => {
  log.push(line);
  out.textContent = log.join('\n');
};

async function clearRoot(id) {
  let kids = [];
  try {
    kids = await chrome.bookmarks.getChildren(id);
  } catch {
    return 0;
  }
  for (const kid of kids) {
    try {
      await chrome.bookmarks.removeTree(kid.id);
    } catch { /* already gone */ }
  }
  return kids.length;
}

async function seed() {
  for (const id of ['1', '2', '3']) await clearRoot(id);

  for (let f = 0; f < 22; f += 1) {
    const parent = await chrome.bookmarks.create({ parentId: '1', title: `分类 ${f + 1}` });
    const nested = f % 5 === 0;
    let sub = null;
    if (nested) sub = await chrome.bookmarks.create({ parentId: parent.id, title: `子分类 ${f + 1}` });
    for (let i = 0; i < 50; i += 1) {
      await chrome.bookmarks.create({
        parentId: sub && i % 3 === 0 ? sub.id : parent.id,
        title: `第 ${f + 1} 组 · 第 ${i + 1} 条`,
        url: `https://site${(f * 50 + i) % 137}.example.com/p/${f}-${i}`
      });
    }
  }
  for (let i = 0; i < 30; i += 1) {
    await chrome.bookmarks.create({
      parentId: '1',
      title: `根下 ${i + 1}`,
      url: `https://root.example.com/${i}`
    });
  }
  for (let i = 0; i < 20; i += 1) {
    await chrome.bookmarks.create({
      parentId: '2',
      title: `其他书签 ${i + 1}`,
      url: `https://other.example.com/${i}`
    });
  }
}

async function describeRoots() {
  const parts = [];
  for (const id of ['1', '2', '3']) {
    try {
      const kids = await chrome.bookmarks.getChildren(id);
      const staging = kids.filter((k) => k.title === '__bookmark_cleanup_staging__').length;
      parts.push(`root ${id}: ${kids.length} children, staging=${staging}`);
    } catch (error) {
      parts.push(`root ${id}: ${error.message}`);
    }
  }
  return parts.join(' | ');
}

window.__run = async () => {
  log.length = 0;
  try {
    say('seeding…');
    await seed();
    say('seeded · ' + (await describeRoots()));

    const bm = await import('../src/shared/bookmarks.js');
    const wr = await import('../src/shared/writer.js');
    const { items } = await bm.loadBrowserBookmarks();
    say(`loaded ${items.length} items`);
    const byRoot = {};
    for (const item of items) byRoot[item.rootId] = (byRoot[item.rootId] || 0) + 1;
    say('by root: ' + JSON.stringify(byRoot));

    let last = 0;
    try {
      await wr.writeBack(items, { bar: true, other: true, mobile: false }, (done, total) => {
        if (done - last >= 100) {
          last = done;
          say(`progress ${done}/${total}`);
        }
      });
      say('WRITE OK');
    } catch (error) {
      say('WRITE FAIL: ' + ((error && error.message) || error));
    }

    say('after · ' + (await describeRoots()));
  } catch (error) {
    say('SEED FAIL: ' + ((error && error.message) || error));
  }
  return log.join('\n');
};

out.textContent = 'ready';

// 探测 chrome.bookmarks.create 对各种可疑 URL 的真实报错，用来定位线上那条
// "Can't find parent bookmark for id." 到底由什么输入触发。
window.__probe = async () => {
  const lines = [];
  const parent = await chrome.bookmarks.create({ parentId: '2', title: 'probe' });
  const longUrl = 'https://example.com/' + 'a'.repeat(8000);
  const cases = [
    ['javascript:', { title: 'js', url: 'javascript:alert(1)' }],
    ['chrome://', { title: 'chrome', url: 'chrome://settings' }],
    ['edge://', { title: 'edge', url: 'edge://settings' }],
    ['empty url', { title: 'empty', url: '' }],
    ['no scheme', { title: 'noscheme', url: 'example.com/x' }],
    ['file://', { title: 'file', url: 'file:///C:/x.txt' }],
    ['data:', { title: 'data', url: 'data:text/html,hi' }],
    ['http:// bare', { title: 'bare', url: 'http://' }],
    ['very long', { title: 'long', url: longUrl }],
    ['empty title', { title: '', url: 'https://example.com/t' }],
    ['newline title', { title: 'a\nb', url: 'https://example.com/n' }],
    ['emoji title', { title: '🎉 标题', url: 'https://example.com/e' }],
    ['idn domain', { title: 'idn', url: 'https://例子.测试/路径' }],
    ['localhost port', { title: 'local', url: 'http://127.0.0.1:8080/a' }]
  ];
  for (const [label, data] of cases) {
    try {
      await chrome.bookmarks.create({ parentId: parent.id, ...data });
      lines.push(`${label}: OK`);
    } catch (error) {
      lines.push(`${label}: ${error.message}`);
    }
  }
  try { await chrome.bookmarks.removeTree(parent.id); } catch { /* ignore */ }
  return lines.join('\n');
};

// 用"脏数据"直接喂 writeBack：重名分类、空分类名、连续重名、超深目录、
// 空标题、重复 URL、同域大量条目 —— 找哪种结构会触发 parent 类错误。
window.__stress = async () => {
  const lines = [];
  for (const id of ['1', '2']) await clearRoot(id);

  const items = [];
  let n = 0;
  const push = (path, extra = {}) => {
    n += 1;
    items.push({
      id: `s${n}`,
      title: extra.title ?? `条目 ${n}`,
      url: extra.url ?? `https://site${n % 200}.example.com/p/${n}`,
      path,
      rootId: extra.rootId || '1',
      dateAdded: n
    });
  };

  // 22 个分类，其中同名不同层、连续重名、空名
  for (let f = 0; f < 22; f += 1) {
    const name = `分类 ${f + 1}`;
    for (let i = 0; i < 40; i += 1) push([name]);
    for (let i = 0; i < 8; i += 1) push([name, name]);          // 连续重名
    for (let i = 0; i < 4; i += 1) push([name, '']);            // 空目录名
    for (let i = 0; i < 4; i += 1) push([name, 'A', 'A', 'B']); // 深层 + 重复
    push([], { title: '' });                                    // 根下空标题
    push([name, '工具'], { title: '同名书签', url: 'https://dup.example.com/x' });
  }
  // 超深路径
  push(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8']);
  // 另一个根
  for (let i = 0; i < 40; i += 1) push(['其他'], { rootId: '2' });

  lines.push(`items=${items.length}`);

  let done = 0;
  try {
    await wrWrite(items, (d, t) => { done = d; if (d % 200 === 0) lines.push(`progress ${d}/${t}`); });
    lines.push('STRESS OK');
  } catch (error) {
    lines.push(`STRESS FAIL after ${done}: ${error.message}`);
    const around = items.slice(Math.max(0, done - 1), done + 2);
    lines.push('next items: ' + JSON.stringify(around.map((i) => ({ path: i.path, title: i.title }))));
  }
  lines.push('after · ' + (await describeRoots()));
  return lines.join('\n');
};

async function wrWrite(items, onProgress) {
  const wr = await import('../src/shared/writer.js');
  return wr.writeBack(items, { bar: true, other: true, mobile: false }, onProgress);
}

// 两个 writeBack 并发（模拟写入途中按钮被 input 事件重新启用、用户又点了一次）
window.__race = async () => {
  const lines = [];
  for (const id of ['1', '2']) await clearRoot(id);
  for (let f = 0; f < 22; f += 1) {
    const parent = await chrome.bookmarks.create({ parentId: '1', title: `分类 ${f + 1}` });
    for (let i = 0; i < 50; i += 1) {
      await chrome.bookmarks.create({
        parentId: parent.id,
        title: `条目 ${f}-${i}`,
        url: `https://r${f}.example.com/${i}`
      });
    }
  }
  lines.push('seeded · ' + (await describeRoots()));

  const bm = await import('../src/shared/bookmarks.js');
  const wr = await import('../src/shared/writer.js');
  const { items } = await bm.loadBrowserBookmarks();
  lines.push(`items ${items.length}`);

  const run = async (label, delay) => {
    await new Promise((r) => setTimeout(r, delay));
    try {
      await wr.writeBack(items, { bar: true, other: true, mobile: false });
      return `${label}: OK`;
    } catch (error) {
      return `${label}: FAIL ${error.message}`;
    }
  };
  const results = await Promise.all([run('write#1', 0), run('write#2', 40)]);
  lines.push(...results);
  lines.push('after · ' + (await describeRoots()));
  return lines.join('\n');
};

// 非对称并发：大写入进行中，另一个只有几条的写入先完成，清空了根节点
window.__race2 = async () => {
  const lines = [];
  for (const id of ['1', '2']) await clearRoot(id);
  for (let f = 0; f < 22; f += 1) {
    const parent = await chrome.bookmarks.create({ parentId: '1', title: `分类 ${f + 1}` });
    for (let i = 0; i < 50; i += 1) {
      await chrome.bookmarks.create({
        parentId: parent.id,
        title: `条目 ${f}-${i}`,
        url: `https://r${f}.example.com/${i}`
      });
    }
  }
  const bm = await import('../src/shared/bookmarks.js');
  const wr = await import('../src/shared/writer.js');
  const { items } = await bm.loadBrowserBookmarks();
  const few = items.slice(0, 5);

  const big = (async () => {
    try { await wr.writeBack(items, { bar: true, other: true, mobile: false }); return 'big: OK'; }
    catch (e) { return 'big: FAIL ' + e.message; }
  })();
  const small = (async () => {
    await new Promise((r) => setTimeout(r, 50));
    try { await wr.writeBack(few, { bar: true, other: true, mobile: false }); return 'small: OK'; }
    catch (e) { return 'small: FAIL ' + e.message; }
  })();
  lines.push(...(await Promise.all([big, small])));
  lines.push('after · ' + (await describeRoots()));
  return lines.join('\n');
};

// 确认：写入过程中父节点被外部删除时，报错是否就是用户看到的那条
window.__killParent = async () => {
  const lines = [];
  for (const id of ['1', '2']) await clearRoot(id);
  for (let f = 0; f < 22; f += 1) {
    const parent = await chrome.bookmarks.create({ parentId: '1', title: `分类 ${f + 1}` });
    for (let i = 0; i < 50; i += 1) {
      await chrome.bookmarks.create({
        parentId: parent.id,
        title: `条目 ${f}-${i}`,
        url: `https://k${f}.example.com/${i}`
      });
    }
  }
  const bm = await import('../src/shared/bookmarks.js');
  const wr = await import('../src/shared/writer.js');
  const { items } = await bm.loadBrowserBookmarks();

  let killed = false;
  try {
    await wr.writeBack(items, { bar: true, other: true, mobile: false }, async (done) => {
      if (done === 200 && !killed) {
        killed = true;
        const kids = await chrome.bookmarks.getChildren('1');
        const staging = kids.find((k) => k.title === '__bookmark_cleanup_staging__');
        if (staging) await chrome.bookmarks.removeTree(staging.id);
        lines.push('killed staging at 200');
      }
    });
    lines.push('KILL TEST: OK (unexpected)');
  } catch (error) {
    lines.push('KILL TEST: ' + error.message);
  }
  lines.push('after · ' + (await describeRoots()));
  return lines.join('\n');
};

// 确定性并发：4000 条的写入跑到一半时，另一个 5 条的写入先清空根节点
window.__race3 = async () => {
  const lines = [];
  for (const id of ['1', '2']) await clearRoot(id);
  const items = [];
  for (let i = 0; i < 4000; i += 1) {
    items.push({
      id: `r${i}`,
      title: `条目 ${i}`,
      url: `https://race.example.com/${i}`,
      path: [`分类 ${i % 20}`],
      rootId: '1',
      dateAdded: i
    });
  }
  const wr = await import('../src/shared/writer.js');
  let bigDone = 0;
  const big = (async () => {
    try {
      await wr.writeBack(items, { bar: true, other: true, mobile: false }, (d) => { bigDone = d; });
      return 'big: OK';
    } catch (e) { return `big: FAIL ${e.message} (after ${bigDone})`; }
  })();
  const small = (async () => {
    await new Promise((r) => setTimeout(r, 120));
    try { await wr.writeBack(items.slice(0, 5), { bar: true, other: true, mobile: false }); return 'small: OK'; }
    catch (e) { return 'small: FAIL ' + e.message; }
  })();
  lines.push(...(await Promise.all([big, small])));
  lines.push('after · ' + (await describeRoots()));
  return lines.join('\n');
};
