const BAR_ROOT = /^(bookmarks\s*(bar|toolbar)|favorites\s*bar|书签栏|书签工具栏)$/i;
const OTHER_ROOT = /^(other\s*bookmarks|other\s*favorites|其他书签|其他收藏)$/i;

export function parseBookmarkHtml(text) {
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const items = [];
  const folders = [];
  let seq = 0;
  const first = doc.querySelector('dl');
  if (!first) return { items, folders };

  const walk = (dl, path, rootId) => {
    for (const node of [...dl.children]) {
      if (node.tagName !== 'DT') continue;
      const heading = node.querySelector(':scope > h3');
      const anchor = node.querySelector(':scope > a');

      if (heading) {
        const name = (heading.textContent || '').trim();
        let sub = node.querySelector(':scope > dl');
        if (!sub) {
          const sibling = node.nextElementSibling;
          if (sibling && sibling.tagName === 'DL') sub = sibling;
        }
        if (path.length === 0 && rootId === '1' && OTHER_ROOT.test(name)) {
          if (sub) walk(sub, [], '2');
          continue;
        }
        if (path.length === 0 && BAR_ROOT.test(name)) {
          if (sub) walk(sub, [], '1');
          continue;
        }
        if (name) folders.push({ id: `imp_f_${seq}`, title: name, path: [...path], rootId });
        seq += 1;
        if (sub) walk(sub, [...path, name], rootId);
        continue;
      }

      if (anchor) {
        const url = (anchor.getAttribute('href') || '').trim();
        if (!url || /^(javascript:|place:|data:)/i.test(url)) continue;
        const rawDate = anchor.getAttribute('add_date') || anchor.getAttribute('ADD_DATE') || '0';
        const seconds = Number(rawDate) || 0;
        items.push({
          id: `imp_${seq}`,
          title: (anchor.textContent || '').trim() || url,
          url,
          path: [...path],
          rootId,
          dateAdded: seconds > 0 ? seconds * 1000 : 0
        });
        seq += 1;
      }
    }
  };

  walk(first, [], '1');
  return { items, folders };
}

export async function readBookmarkFile(file) {
  const buffer = await file.arrayBuffer();
  let text = new TextDecoder('utf-8').decode(buffer);
  if (text.includes('\uFFFD')) {
    try {
      const alt = new TextDecoder('gbk').decode(buffer);
      if (!alt.includes('\uFFFD')) text = alt;
    } catch {
      /* keep utf-8 */
    }
  }
  return parseBookmarkHtml(text);
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildTree(items) {
  const root = { folders: new Map(), items: [] };
  for (const item of items) {
    let node = root;
    for (const part of item.path) {
      if (!node.folders.has(part)) node.folders.set(part, { folders: new Map(), items: [] });
      node = node.folders.get(part);
    }
    node.items.push(item);
  }
  return root;
}

function emit(node, depth) {
  const pad = '    '.repeat(depth);
  let out = '';
  for (const item of node.items) {
    const stamp = Math.floor((item.dateAdded || Date.now()) / 1000);
    out += `${pad}<DT><A HREF="${escapeHtml(item.url)}" ADD_DATE="${stamp}">${escapeHtml(item.title)}</A>\n`;
  }
  for (const [name, sub] of node.folders) {
    out += `${pad}<DT><H3>${escapeHtml(name)}</H3>\n`;
    out += `${pad}<DL><p>\n${emit(sub, depth + 1)}${pad}</DL><p>\n`;
  }
  return out;
}

export function exportBookmarkHtml(items) {
  const tree = buildTree(items);
  return `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<!-- This is an automatically generated file. -->
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
${emit(tree, 1)}</DL><p>
`;
}

export function stamp(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}`;
}

export function downloadText(filename, text, mime = 'text/html;charset=utf-8') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
