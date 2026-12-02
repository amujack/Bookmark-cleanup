import { setSettings, getSettings } from '../shared/store.js';

chrome.runtime.onInstalled.addListener(async (details) => {
  const stored = await chrome.storage.local.get('settings');
  if (!stored.settings) {
    await setSettings({});
  } else {
    await getSettings();
  }

  if (details.reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/app/index.html') });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === 'open-app') {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/app/index.html') });
    sendResponse({ ok: true });
  }
  return false;
});
