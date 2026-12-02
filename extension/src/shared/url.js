const TRACKING = /^(utm_|fbclid$|gclid$|msclkid$|spm$|scm$|ref$|ref_|ref_src$|share_source$|from$|source$|_hsenc$|_hsmi$|vero_id$|mc_cid$|mc_eid$|igshid$|si$|feature$|yclid$|srsltid$)/i;

const MULTI_SUFFIX = new Set([
  'com.cn', 'net.cn', 'org.cn', 'gov.cn', 'edu.cn', 'ac.cn',
  'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'me.uk',
  'co.jp', 'ne.jp', 'or.jp', 'ac.jp',
  'com.au', 'net.au', 'org.au', 'edu.au',
  'co.nz', 'com.br', 'com.mx', 'co.kr', 'or.kr', 'com.tw', 'com.hk',
  'co.in', 'net.in', 'com.sg', 'com.tr', 'co.za', 'com.ua', 'com.pl',
  'com.es', 'co.il', 'com.ar', 'com.sa', 'com.my', 'co.id', 'co.th'
]);

export function safeUrl(raw) {
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

export function hostOf(raw) {
  const u = safeUrl(raw);
  return u ? u.hostname.replace(/^www\./, '') : '';
}

export function domainOf(raw) {
  const host = hostOf(raw);
  if (!host) return '';
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return host;
  const parts = host.split('.');
  if (parts.length <= 2) return host;
  const lastTwo = parts.slice(-2).join('.');
  if (MULTI_SUFFIX.has(lastTwo)) return parts.slice(-3).join('.');
  return lastTwo;
}

export function normalizeUrl(raw, opts = {}) {
  const u = safeUrl(raw);
  if (!u) return String(raw || '').trim().toLowerCase();
  if (!/^https?:$/.test(u.protocol)) return u.href;

  let host = u.hostname.toLowerCase();
  if (opts.ignoreWww !== false) host = host.replace(/^www\./, '');
  const protocol = opts.httpEqualsHttps === false ? u.protocol : 'https:';
  const port = u.port && u.port !== '80' && u.port !== '443' ? `:${u.port}` : '';

  const params = [...u.searchParams].filter(([k]) => !TRACKING.test(k));
  params.sort((a, b) => (a[0] === b[0] ? 0 : a[0] < b[0] ? -1 : 1));
  const query = params.length ? `?${new URLSearchParams(params).toString()}` : '';

  let path = u.pathname.replace(/\/+$/, '');
  if (!path) path = '/';
  try {
    path = decodeURI(path);
  } catch {
    /* keep encoded form */
  }
  return `${protocol}//${host}${port}${path}${query}`;
}

export function isSameLink(a, b, opts) {
  return normalizeUrl(a, opts) === normalizeUrl(b, opts);
}

export function prettyUrl(raw, max = 48) {
  const u = safeUrl(raw);
  if (!u) return raw;
  let out = u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/$/, '');
  if (u.search) out += u.search;
  if (out.length > max) out = out.slice(0, max - 1) + '…';
  return out;
}
