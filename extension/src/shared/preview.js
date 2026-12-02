import { normalizeUrl } from './url.js';
import { getPreviewCache, putPreview } from './store.js';

const BLOCKED_PATTERNS = [
  /(^|\.)google\./,
  /(^|\.)youtube\./,
  /(^|\.)youtu\.be$/,
  /(^|\.)x\.com$/,
  /(^|\.)twitter\.com$/,
  /(^|\.)facebook\./,
  /(^|\.)instagram\./,
  /(^|\.)linkedin\./,
  /(^|\.)reddit\./,
  /(^|\.)amazon\./,
  /(^|\.)taobao\./,
  /(^|\.)tmall\./,
  /(^|\.)jd\.com$/,
  /(^|\.)zhihu\./,
  /(^|\.)weibo\./,
  /(^|\.)bilibili\./,
  /(^|\.)douban\./,
  /(^|\.)baidu\./,
  /(^|\.)qq\.com$/,
  /(^|\.)notion\.so$/,
  /(^|\.)figma\.com$/,
  /(^|\.)medium\.com$/,
  /(^|\.)github\.com$/,
  /(^|\.)mail\./,
  /(^|\.)docs\.google\.com$/
];

export function knownBlocked(url) {
  try {
    const host = new URL(url).hostname;
    return BLOCKED_PATTERNS.some((re) => re.test(host));
  } catch {
    return true;
  }
}

export function faviconUrl(url, size = 64) {
  return chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(url)}&size=${size}`);
}

export async function hasHostPermission(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return false;
    return await chrome.permissions.contains({ origins: [`${u.protocol}//${u.host}/*`] });
  } catch {
    return false;
  }
}

export async function requestHostPermissions() {
  return chrome.permissions.request({ origins: ['http://*/*', 'https://*/*'] });
}

function metaOf(doc, selector) {
  const el = doc.querySelector(selector);
  return el ? (el.getAttribute('content') || '').trim() : '';
}

function parseHead(html, baseUrl) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  let image =
    metaOf(doc, 'meta[property="og:image"]') ||
    metaOf(doc, 'meta[property="og:image:url"]') ||
    metaOf(doc, 'meta[name="twitter:image"]') ||
    doc.querySelector('link[rel="image_src"]')?.getAttribute('href') ||
    '';

  if (image) {
    try {
      image = new URL(image, baseUrl).href;
    } catch {
      image = '';
    }
    if (!/^https?:/i.test(image)) image = '';
  }

  return {
    title: metaOf(doc, 'meta[property="og:title"]') || (doc.title || '').trim(),
    description:
      metaOf(doc, 'meta[property="og:description"]') || metaOf(doc, 'meta[name="description"]'),
    image
  };
}

export async function probePage(url, { timeout = 7000 } = {}) {
  const key = normalizeUrl(url);
  const cache = await getPreviewCache();
  const cached = cache[key];
  if (cached && Date.now() - (cached.ts || 0) < 7 * 24 * 3600 * 1000) return cached;

  if (knownBlocked(url)) {
    const result = { blocked: true, image: '', description: '', ts: Date.now(), source: 'list' };
    await putPreview(key, result);
    return result;
  }

  if (!(await hasHostPermission(url))) {
    return { blocked: false, image: '', description: '', ts: Date.now(), source: 'no-permission' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      credentials: 'omit',
      redirect: 'follow',
      referrerPolicy: 'no-referrer'
    });
    const headers = response.headers;
    const csp = headers.get('content-security-policy') || '';
    const xfo = headers.get('x-frame-options') || '';
    const blocked =
      /deny|sameorigin/i.test(xfo) || /frame-ancestors\s+('none'|'self')/i.test(csp);

    let image = '';
    let description = '';
    let title = '';
    if (/text\/html/i.test(headers.get('content-type') || '')) {
      const html = (await response.text()).slice(0, 500000);
      const parsed = parseHead(html, url);
      image = parsed.image;
      description = parsed.description;
      title = parsed.title;
    }

    const result = { blocked, image, description, title, ts: Date.now(), source: 'headers' };
    await putPreview(key, result);
    return result;
  } catch (error) {
    return { blocked: false, image: '', description: '', ts: Date.now(), source: 'error', error: String(error) };
  } finally {
    clearTimeout(timer);
  }
}

export function posterTint(seedText) {
  let hash = 0;
  for (let i = 0; i < seedText.length; i += 1) hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  const hue = hash % 360;
  return `hsl(${hue} 28% 16%)`;
}
