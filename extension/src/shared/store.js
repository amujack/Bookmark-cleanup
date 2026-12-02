export const DEFAULT_SETTINGS = {
  locale: 'en',
  dedupe: 'smart',
  keep: 'oldest',
  preview: true,
  autoFrame: true,
  scope: { bar: true, other: true, mobile: false }
};

export async function getSettings() {
  const { settings } = await chrome.storage.local.get('settings');
  const raw = settings || {};
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    scope: { ...DEFAULT_SETTINGS.scope, ...(raw.scope || {}) }
  };
}

export async function setSettings(patch = {}) {
  const current = await getSettings();
  const next = {
    ...current,
    ...patch,
    scope: { ...current.scope, ...(patch.scope || {}) }
  };
  await chrome.storage.local.set({ settings: next });
  return next;
}

export async function getSession() {
  const { session } = await chrome.storage.local.get('session');
  return session || null;
}

export async function setSession(session) {
  await chrome.storage.local.set({ session: { ...session, savedAt: Date.now() } });
}

export async function clearSession() {
  await chrome.storage.local.remove(['session', 'progress']);
}

export async function getProgress() {
  const { progress } = await chrome.storage.local.get('progress');
  return progress || null;
}

export async function setProgress(progress) {
  await chrome.storage.local.set({ progress });
}

export async function getInsights() {
  const { insights } = await chrome.storage.local.get('insights');
  return insights || null;
}

export async function setInsights(insights) {
  await chrome.storage.local.set({ insights });
}

export async function getJournal() {
  const { journal } = await chrome.storage.local.get('journal');
  return journal || null;
}

export async function setJournal(journal) {
  if (!journal) {
    await chrome.storage.local.remove('journal');
    return;
  }
  await chrome.storage.local.set({ journal });
}

export async function getSnapshot() {
  const { snapshot } = await chrome.storage.local.get('snapshot');
  return snapshot || null;
}

export async function setSnapshot(snapshot) {
  await chrome.storage.local.set({ snapshot });
}

const PREVIEW_LIMIT = 500;

export async function getPreviewCache() {
  const { previews } = await chrome.storage.local.get('previews');
  return previews || {};
}

export async function putPreview(key, value) {
  const all = await getPreviewCache();
  all[key] = value;
  const keys = Object.keys(all);
  if (keys.length > PREVIEW_LIMIT) {
    keys
      .sort((a, b) => (all[a].ts || 0) - (all[b].ts || 0))
      .slice(0, keys.length - PREVIEW_LIMIT)
      .forEach((k) => delete all[k]);
  }
  await chrome.storage.local.set({ previews: all });
}

export function browserLabel() {
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return 'Microsoft Edge';
  if (/OPR\//.test(ua)) return 'Opera';
  if (/Brave/.test(ua)) return 'Brave';
  if (/Chrome\//.test(ua)) return 'Chrome';
  return 'Chrome / Edge';
}
