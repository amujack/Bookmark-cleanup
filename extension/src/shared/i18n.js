import { getSettings, setSettings } from './store.js';

const cache = new Map();
let current = 'en';
let dict = {};
let fallback = {};

async function loadDict(lang) {
  if (cache.has(lang)) return cache.get(lang);
  const res = await fetch(chrome.runtime.getURL(`src/i18n/${lang}.json`));
  const json = await res.json();
  cache.set(lang, json);
  return json;
}

export async function initI18n() {
  const settings = await getSettings();
  current = settings.locale === 'zh' ? 'zh' : 'en';
  fallback = await loadDict('en');
  dict = current === 'en' ? fallback : await loadDict('zh');
  document.documentElement.lang = current === 'zh' ? 'zh-CN' : 'en';
  return current;
}

export function getLang() {
  return current;
}

export function t(key, vars) {
  let str = dict[key] ?? fallback[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.split(`{${k}}`).join(String(v));
    }
  }
  return str;
}

export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(',').forEach((pair) => {
      const [attr, key] = pair.split(':');
      if (attr && key) el.setAttribute(attr.trim(), t(key.trim()));
    });
  });
}

export async function setLang(lang) {
  current = lang === 'zh' ? 'zh' : 'en';
  await setSettings({ locale: current });
  dict = current === 'en' ? fallback : await loadDict('zh');
  document.documentElement.lang = current === 'zh' ? 'zh-CN' : 'en';
  applyI18n(document);
  document.dispatchEvent(new CustomEvent('langchange'));
  return current;
}

export function toggleLang() {
  return setLang(current === 'en' ? 'zh' : 'en');
}
