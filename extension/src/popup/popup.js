import { initI18n, applyI18n, toggleLang } from '../shared/i18n.js';
import * as bm from '../shared/bookmarks.js';

async function paint() {
  await initI18n();
  applyI18n(document);

  let stats = null;
  try {
    const { items, folders } = await bm.loadBrowserBookmarks();
    const summary = bm.summarize(items, folders);
    stats = {
      total: summary.total,
      folders: summary.folders,
      dupes: summary.duplicateItems,
      domains: summary.domains
    };
  } catch {
    stats = null;
  }

  if (stats) {
    document.querySelector('#pTotal').textContent = stats.total.toLocaleString();
    document.querySelector('#pFolders').textContent = stats.folders.toLocaleString();
    document.querySelector('#pDupes').textContent = stats.dupes.toLocaleString();
    document.querySelector('#pDomains').textContent = stats.domains.toLocaleString();
  }
}

function openApp() {
  chrome.tabs.create({ url: chrome.runtime.getURL('src/app/index.html') });
  window.close();
}

document.querySelector('#btnStart').addEventListener('click', openApp);
document.querySelector('#btnOptions').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
  window.close();
});
document.querySelector('#btnLang').addEventListener('click', async () => {
  await toggleLang();
  window.location.reload();
});

paint();
