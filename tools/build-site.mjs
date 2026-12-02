import { en } from './content/en.mjs';
import { zh } from './content/zh.mjs';
import { SITE, ROUTES } from './site.config.mjs';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

const CONTENT = { en, zh };
const OUT = new URL('../site/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

const UI = {
  en: {
    navFeatures: 'Features',
    navHow: 'How it works',
    navGuides: 'Guides',
    navFaq: 'FAQ',
    navInstallShort: 'Install',
    langSwitch: '中文',
    skip: 'Skip to content',
    ctaPrimary: 'Add to Chrome — Free',
    ctaDownload: 'Download for Chrome',
    footerTagline: 'A free browser extension for Chrome and Edge, built by mynav.',
    footerGuides: 'Guides',
    footerTerms: 'Terms',
    footerPrivacy: 'Privacy',
    footerContact: 'Contact',
    rights: '© 2026 mynav. Bookmark Cleanup is released under the MIT Licence.',
    crumbHome: 'Home',
    crumbGuides: 'Guides',
    updated: 'Last updated',
    updatedOn: '2 December 2026',
    related: 'Keep reading',
    langHint: 'A Chinese version of this page is available.',
    langHintCta: '查看中文版',
    installNoteLabel: 'Note',
    readMore: 'Read the guide'
  },
  zh: {
    navFeatures: '功能',
    navHow: '怎么用',
    navGuides: '指南',
    navFaq: '常见问题',
    navInstallShort: '安装',
    langSwitch: 'English',
    skip: '跳到正文',
    ctaPrimary: '安装到 Chrome — 免费',
    ctaDownload: '下载 Chrome 版',
    footerTagline: '一款免费的 Chrome / Edge 浏览器扩展，由 mynav 开发。',
    footerGuides: '指南',
    footerTerms: '用户协议',
    footerPrivacy: '隐私政策',
    footerContact: '联系',
    rights: '© 2026 mynav。书签清理以 MIT 许可发布。',
    crumbHome: '首页',
    crumbGuides: '指南',
    updated: '最后更新',
    updatedOn: '2026 年 12 月 2 日',
    related: '继续阅读',
    langHint: '这个页面有中文版。',
    langHintCta: '查看中文版',
    installNoteLabel: '说明',
    readMore: '阅读指南'
  }
};

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function pagePath(lang, key) {
  const prefix = lang === 'zh' ? '/zh/' : '/';
  return prefix + ROUTES[key];
}

function pageUrl(lang, key) {
  const p = pagePath(lang, key);
  return SITE.origin + p;
}

function otherLang(lang) {
  return lang === 'zh' ? 'en' : 'zh';
}

function primaryCta(lang) {
  const ui = UI[lang];
  if (SITE.chromeStore) return { href: SITE.chromeStore, label: ui.ctaPrimary };
  return { href: SITE.zip, label: ui.ctaDownload };
}

const ICONS = {
  swipe:
    '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/>',
  copy:
    '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  grid:
    '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  folder:
    '<path d="M4 7a2 2 0 0 1 2-2h3l2 2h7a2 2 0 0 1 2 2v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/>',
  shield:
    '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  lock:
    '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V8a4 4 0 0 1 8 0v2"/>'
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
}

function head({ lang, key, title, description, jsonLd, ogType = 'website' }) {
  const canonical = pageUrl(lang, key);
  const other = otherLang(lang);
  const ui = UI[lang];
  const ld = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="${lang === 'zh' ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="en" href="${pageUrl('en', key)}">
<link rel="alternate" hreflang="zh-Hans" href="${pageUrl('zh', key)}">
<link rel="alternate" hreflang="x-default" href="${pageUrl('en', key)}">
<meta name="theme-color" content="#0d1117">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE.origin}/assets/img/og-${lang}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${CONTENT[lang].locale}">
<meta property="og:locale:alternate" content="${CONTENT[other].locale}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE.origin}/assets/img/og-${lang}.png">
<link rel="icon" href="/assets/img/icon-512.png" sizes="512x512">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/css/style.css">
<script type="application/ld+json">${ld}</script>
</head>
<body>
<a class="sr-only" href="#main">${ui.skip}</a>
<div class="lang-hint">
  <div class="wrap">
    <span>${ui.langHint}</span>
    <a href="${pagePath('zh', key)}">${ui.langHintCta}</a>
    <button type="button" aria-label="Close">✕</button>
  </div>
</div>
`;
}

function header(lang, key) {
  const ui = UI[lang];
  const cta = primaryCta(lang);
  const home = pagePath(lang, 'home');
  const guide = pagePath(lang, 'guide');
  return `<header class="site-header">
  <div class="wrap header-inner">
    <a class="logo" href="${home}">
      <img src="/assets/img/icon-512.png" alt="" width="26" height="26">
      <span>${esc(SITE.name)}</span>
    </a>
    <nav class="site-nav" aria-label="Main">
      <a class="nav-hide" href="${home}#features">${ui.navFeatures}</a>
      <a class="nav-hide" href="${home}#how">${ui.navHow}</a>
      <a href="${guide}">${ui.navGuides}</a>
      <a class="nav-hide" href="${home}#faq">${ui.navFaq}</a>
      <a class="nav-cta" href="${cta.href}"${cta.href.startsWith('http') ? ' rel="noopener"' : ''}>${ui.navInstallShort || cta.label}</a>
      <a class="lang" href="${pagePath(otherLang(lang), key)}" hreflang="${otherLang(lang) === 'zh' ? 'zh-Hans' : 'en'}">${ui.langSwitch}</a>
    </nav>
  </div>
</header>`;
}

function footer(lang) {
  const ui = UI[lang];
  const home = pagePath(lang, 'home');
  return `<footer class="site-footer">
  <div class="wrap">
    <div class="footer-top">
      <div class="footer-brand">
        <img src="/assets/img/icon-512.png" alt="" width="24" height="24">
        <span>${esc(SITE.name)}</span>
      </div>
      <nav class="footer-links" aria-label="Footer">
        <a href="${pagePath(lang, 'guide')}">${ui.footerGuides}</a>
        <a href="${pagePath(lang, 'terms')}">${ui.footerTerms}</a>
        <a href="${pagePath(lang, 'privacy')}">${ui.footerPrivacy}</a>
        <a href="${SITE.mynav}" rel="noopener">mynav.top</a>
        <a href="${SITE.repo}" rel="noopener">GitHub</a>
        <a href="mailto:${SITE.email}">${SITE.email}</a>
      </nav>
    </div>
    <p class="footer-note">${ui.footerTagline} ${ui.rights}</p>
  </div>
</footer>`;
}

function closeDoc(lang, key) {
  return `${footer(lang)}
<script src="/assets/js/app.js" defer></script>
</body>
</html>
`;
}

function homePage(lang) {
  const c = CONTENT[lang].home;
  const ui = UI[lang];
  const cta = primaryCta(lang);
  const key = 'home';

  const features = c.features.items
    .map(
      (f) => `<article class="feature">
      <div class="ico">${icon(f.icon)}</div>
      <h3>${esc(f.h3)}</h3>
      <p>${esc(f.p)}</p>
    </article>`
    )
    .join('\n    ');

  const steps = c.how.steps
    .map(
      (s, i) => `<div class="step">
      <div class="num">${String(i + 1).padStart(2, '0')}</div>
      <h3>${esc(s.h3)}</h3>
      <p>${esc(s.p)}</p>
    </div>`
    )
    .join('\n    ');

  const rows = c.compare.rows
    .map(
      ([a, b, d]) => `<tr><td>${esc(a)}</td><td class="no">${esc(b)}</td><td class="yes">${esc(d)}</td></tr>`
    )
    .join('\n      ');

  const faq = c.faq.items
    .map(
      (item) => `<details><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`
    )
    .join('\n    ');

  const installCards = c.install.cards
    .map((card, i) => {
      const href = i === 0 ? primaryCta(lang).href : i === 1 ? SITE.edgeStore || SITE.zip : SITE.zip;
      const disabled = i === 1 && !SITE.edgeStore;
      const label =
        i === 0 && !SITE.chromeStore
          ? UI[lang].ctaDownload
          : i === 1 && !SITE.edgeStore
            ? lang === 'zh'
              ? '下载 Edge 版'
              : 'Download for Edge'
            : card.cta;
      return `<div class="install">
      <h3>${esc(card.h3)}</h3>
      <p>${esc(card.p)}</p>
      <a class="btn${i === 0 ? ' btn-primary' : disabled ? ' btn-ghost' : ''}" href="${href}"${href.startsWith('http') ? ' rel="noopener"' : ''}>${esc(label)}</a>
      <span class="meta">v${SITE.version} · Manifest V3</span>
    </div>`;
    })
    .join('\n    ');

  const quotes = c.problem.quotes
    .map((q) => `<div class="quote"><b>${esc(q.b)}</b><p>${esc(q.p)}</p></div>`)
    .join('\n    ');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE.origin}/#website`,
        url: pageUrl(lang, 'home'),
        name: SITE.name,
        inLanguage: lang === 'zh' ? 'zh-CN' : 'en',
        publisher: { '@type': 'Organization', name: SITE.developer, url: SITE.mynav }
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE.origin}/#app`,
        name: SITE.name,
        applicationCategory: 'BrowserApplication',
        operatingSystem: 'Chrome 116+, Microsoft Edge 116+',
        url: pageUrl(lang, 'home'),
        downloadUrl: SITE.chromeStore || SITE.zip,
        softwareVersion: SITE.version,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        featureList: c.features.items.map((f) => f.h3),
        publisher: { '@type': 'Organization', name: SITE.developer, url: SITE.mynav }
      },
      {
        '@type': 'FAQPage',
        mainEntity: c.faq.items.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a }
        }))
      }
    ]
  };

  return (
    head({ lang, key, title: c.title, description: c.description, jsonLd }) +
    header(lang, key) +
    `<main id="main">
  <div class="wrap">
    <section class="hero">
      <div>
        <span class="eyebrow">${esc(c.eyebrow)}</span>
        <h1>${esc(c.h1).replace(/\n/g, '<br>')}</h1>
        <p class="lede">${esc(c.lede)}</p>
        <div class="cta-row">
          <a class="btn btn-primary" href="${cta.href}"${cta.href.startsWith('http') ? ' rel="noopener"' : ''}>${esc(cta.label)}</a>
          <a class="btn btn-ghost" href="#how">${esc(c.secondaryCta)}</a>
        </div>
        <p class="trust">${c.trust.map((t) => `<span><i class="dot"></i>${esc(t)}</span>`).join('')}</p>
      </div>
      <div class="mock" aria-hidden="true">
        <div class="mock-bar">
          <div class="track"><i></i></div>
          <span class="cnt">${esc(c.mock.count)}</span>
        </div>
        <div class="mock-card">
          <div class="mock-shot">
            <div class="mock-chrome"><i></i><i></i><i></i></div>
            <span class="sk h w70"></span>
            <span class="sk h w45"></span>
            <span class="sk img"></span>
            <span class="sk s"></span>
            <span class="sk s" style="width:82%"></span>
          </div>
          <div class="mock-meta">
            <p class="t">${esc(c.mock.title)}</p>
            <span class="d">${esc(c.mock.url)}</span>
            <div class="mock-actions">
              <div class="del">${esc(c.mock.actions[0])}</div>
              <div>${esc(c.mock.actions[1])}</div>
              <div class="keep">${esc(c.mock.actions[2])}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>

  <div class="wrap">
    <section id="problem">
      <div class="section-head">
        <h2>${esc(c.problem.h2)}</h2>
        <p>${esc(c.problem.p)}</p>
      </div>
      <div class="quotes">
    ${quotes}
      </div>
    </section>
  </div>

  <div class="alt">
    <div class="wrap">
      <section id="features">
        <div class="section-head">
          <h2>${esc(c.features.h2)}</h2>
          <p>${esc(c.features.p)}</p>
        </div>
        <div class="features">
    ${features}
        </div>
      </section>
    </div>
  </div>

  <div class="wrap">
    <section id="how">
      <div class="section-head">
        <h2>${esc(c.how.h2)}</h2>
        <p>${esc(c.how.p)}</p>
      </div>
      <div class="steps">
    ${steps}
      </div>
    </section>

    <section id="compare">
      <div class="section-head">
        <h2>${esc(c.compare.h2)}</h2>
        <p>${esc(c.compare.p)}</p>
      </div>
      <div class="table-scroll">
        <table>
          <thead><tr>${c.compare.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
          <tbody>
      ${rows}
          </tbody>
        </table>
      </div>
    </section>

    <section id="install">
      <div class="section-head">
        <h2>${esc(c.install.h2)}</h2>
        <p>${esc(c.install.p)}</p>
      </div>
      <div class="install-grid">
    ${installCards}
      </div>
      <p class="trust"><span><i class="dot"></i>${esc(c.install.note)}</span></p>
    </section>

    <section id="faq">
      <div class="section-head">
        <h2>${esc(c.faq.h2)}</h2>
      </div>
      <div class="faq">
    ${faq}
      </div>
    </section>

    <section id="companion">
      <div class="companion">
        <div>
          <h2>${esc(c.companion.h2)}</h2>
          <p>${esc(c.companion.p)}</p>
        </div>
        <a class="btn btn-dark" href="${SITE.mynav}" rel="noopener">${esc(c.companion.cta)}</a>
      </div>
    </section>
  </div>
</main>
` +
    closeDoc(lang, key)
  );
}

function articlePage(lang, key) {
  const c = CONTENT[lang][key];
  const ui = UI[lang];
  const cta = primaryCta(lang);

  const faq = (c.faq || [])
    .map((item) => `<details><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`)
    .join('\n    ');

  const related = (c.related || [])
    .map((k) => {
      const item = CONTENT[lang][k];
      return `<li><a href="${pagePath(lang, k)}"><b>${esc(item.h1)}</b><span>${esc(item.description)}</span></a></li>`;
    })
    .join('\n      ');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: c.h1,
        description: c.description,
        inLanguage: lang === 'zh' ? 'zh-CN' : 'en',
        mainEntityOfPage: pageUrl(lang, key),
        author: { '@type': 'Organization', name: SITE.developer, url: SITE.mynav },
        publisher: { '@type': 'Organization', name: SITE.developer, url: SITE.mynav },
        dateModified: SITE.updated,
        datePublished: SITE.updated,
        image: `${SITE.origin}/assets/img/og-${lang}.png`
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: ui.crumbHome, item: pageUrl(lang, 'home') },
          { '@type': 'ListItem', position: 2, name: ui.crumbGuides, item: pageUrl(lang, 'guide') },
          { '@type': 'ListItem', position: 3, name: c.h1, item: pageUrl(lang, key) }
        ]
      },
      ...(c.faq && c.faq.length
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: c.faq.map((item) => ({
                '@type': 'Question',
                name: item.q,
                acceptedAnswer: { '@type': 'Answer', text: item.a }
              }))
            }
          ]
        : [])
    ]
  };

  return (
    head({ lang, key, title: c.title, description: c.description, jsonLd, ogType: 'article' }) +
    header(lang, key) +
    `<main id="main">
  <div class="wrap">
    <article class="article">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="${pagePath(lang, 'home')}">${ui.crumbHome}</a><span>/</span><a href="${pagePath(lang, 'guide')}">${ui.crumbGuides}</a><span>/</span>${esc(c.h1)}
      </nav>
      <h1>${esc(c.h1).replace(/\n/g, '<br>')}</h1>
      <div class="meta"><span>${esc(SITE.developer)}</span><span>${esc(ui.updated)}: ${esc(ui.updatedOn)}</span></div>
      <p class="summary">${esc(c.summary)}</p>
      <div class="prose">
${c.body}
      </div>

      <div class="faq">
    ${faq}
      </div>

      <div class="cta-box">
        <h2>${esc(c.cta.h2)}</h2>
        <p>${esc(c.cta.p)}</p>
        <a class="btn btn-primary" href="${cta.href}"${cta.href.startsWith('http') ? ' rel="noopener"' : ''}>${esc(cta.label)}</a>
      </div>

      <div class="related">
        <h2>${ui.related}</h2>
        <ul>
      ${related}
        </ul>
      </div>
    </article>
  </div>
</main>
` +
    closeDoc(lang, key)
  );
}

function guideIndexPage(lang) {
  const c = CONTENT[lang].guideIndex;
  const ui = UI[lang];

  const items = c.items
    .map(
      (item) => `<article class="guide-card">
      <span class="tag">${esc(item.tag)}</span>
      <h3><a href="${pagePath(lang, item.key)}">${esc(item.title)}</a></h3>
      <p>${esc(item.desc)}</p>
    </article>`
    )
    .join('\n    ');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: c.h1,
        description: c.description,
        inLanguage: lang === 'zh' ? 'zh-CN' : 'en',
        url: pageUrl(lang, 'guide')
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: ui.crumbHome, item: pageUrl(lang, 'home') },
          { '@type': 'ListItem', position: 2, name: ui.crumbGuides, item: pageUrl(lang, 'guide') }
        ]
      },
      {
        '@type': 'ItemList',
        itemListElement: c.items.map((item, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: pageUrl(lang, item.key),
          name: item.title
        }))
      }
    ]
  };

  return (
    head({ lang, key: 'guide', title: c.title, description: c.description, jsonLd }) +
    header(lang, 'guide') +
    `<main id="main">
  <div class="wrap">
    <article class="article">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="${pagePath(lang, 'home')}">${ui.crumbHome}</a><span>/</span>${esc(c.h1)}
      </nav>
      <h1>${esc(c.h1).replace(/\n/g, '<br>')}</h1>
      <p class="summary">${esc(c.lede)}</p>
      <div class="guide-grid">
    ${items}
      </div>
    </article>
  </div>
</main>
` +
    closeDoc(lang, 'guide')
  );
}

function legalPage(lang, key) {
  const c = CONTENT[lang][key];
  const ui = UI[lang];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: c.h1,
    description: c.description,
    url: pageUrl(lang, key),
    inLanguage: lang === 'zh' ? 'zh-CN' : 'en',
    isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.origin + '/' },
    dateModified: SITE.updated
  };

  return (
    head({ lang, key, title: c.title, description: c.description, jsonLd }) +
    header(lang, key) +
    `<main id="main">
  <div class="wrap">
    <article class="article legal">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="${pagePath(lang, 'home')}">${ui.crumbHome}</a><span>/</span>${esc(c.h1)}
      </nav>
      <h1>${esc(c.h1).replace(/\n/g, '<br>')}</h1>
      <p class="updated">${esc(c.updated)}</p>
      ${c.body}
    </article>
  </div>
</main>
` +
    closeDoc(lang, key)
  );
}

function notFoundPage() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found — Bookmark Cleanup</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/assets/img/icon-512.png" sizes="512x512">
<link rel="stylesheet" href="/assets/css/style.css">
</head>
<body>
<main id="main">
  <div class="wrap">
    <article class="article" style="text-align:center;padding-top:80px">
      <h1>404</h1>
      <p class="summary" style="border-left:0;padding-left:0">This page does not exist. 这个页面不存在。</p>
      <p><a class="btn btn-primary" href="/">Back to home</a>
      <a class="btn" href="/zh/" style="margin-left:8px">中文首页</a></p>
    </article>
  </div>
</main>
</body>
</html>
`;
}

/* ---------- write ---------- */

function write(rel, content) {
  const full = join(OUT, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
}

function routeFile(lang, key) {
  const p = pagePath(lang, key).replace(/^\//, '');
  return p === '' ? 'index.html' : join(p, 'index.html');
}

const PAGES = {
  home: homePage,
  guide: guideIndexPage,
  cleanup: articlePage,
  duplicates: articlePage,
  organize: articlePage,
  transfer: articlePage,
  terms: legalPage,
  privacy: legalPage
};

for (const lang of ['en', 'zh']) {
  for (const key of Object.keys(PAGES)) {
    write(routeFile(lang, key), PAGES[key](lang, key));
  }
}

write('404.html', notFoundPage());

const urls = [];
for (const lang of ['en', 'zh']) {
  for (const key of Object.keys(PAGES)) {
    urls.push(pageUrl(lang, key));
  }
}

write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${SITE.updated}</lastmod></url>`).join('\n')}
</urlset>
`
);

write(
  'robots.txt',
  `User-agent: *
Allow: /

Sitemap: ${SITE.origin}/sitemap.xml
`
);

write(
  'llms.txt',
  `# Bookmark Cleanup

> Bookmark Cleanup is a free browser extension for Chrome and Edge that lets people review and clean saved bookmarks one at a time, in a swipeable, short-video-style feed. It flags duplicate links automatically and rebuilds the browser's bookmark tree only after an explicit confirmation, with an automatic backup.

## Facts

- Developer: ${SITE.developer}
- Website: ${SITE.origin}/
- Repository: ${SITE.repo}
- Version: ${SITE.version} (Manifest V3)
- Platforms: Chrome 116+, Microsoft Edge 116+
- Price: free, no account required
- Licence: MIT
- Contact: ${SITE.email}
- Data handling: bookmarks are processed and stored locally in the browser; nothing is uploaded to a server.

## How it works

1. Read bookmarks from the current browser, or import a Netscape Bookmark HTML export from any browser.
2. Show a checkup: total bookmarks, folder count, duplicate groups, top domains, empty folders.
3. Review cards one at a time in random order; delete, keep, or move each bookmark.
4. Write back to the browser (bookmarks bar, other bookmarks, optional mobile bookmarks) after a backup and a typed confirmation, or export an HTML file instead.

## Pages

- Home (English): ${pageUrl('en', 'home')}
- Home (Chinese): ${pageUrl('zh', 'home')}
- Guides: ${pageUrl('en', 'guide')}
- How to clean up Chrome bookmarks: ${pageUrl('en', 'cleanup')}
- Removing duplicate bookmarks: ${pageUrl('en', 'duplicates')}
- Bookmark organization methods: ${pageUrl('en', 'organize')}
- Import and export bookmarks: ${pageUrl('en', 'transfer')}
- Terms: ${pageUrl('en', 'terms')}
- Privacy: ${pageUrl('en', 'privacy')}

## Related

mynav.top (${SITE.mynav}) is a customizable start page and search hub by the same developer, intended to be used after cleaning up bookmarks.
`
);

write(
  '_headers',
  `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(), microphone=(), camera=()

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/download/*
  Cache-Control: public, max-age=3600

/*.html
  Cache-Control: public, max-age=0, must-revalidate
`
);

write(
  '_redirects',
  `/index.html            /                 301
/zh/index.html         /zh/              301
/guide/index.html      /guide/           301
/zh/guide/index.html   /zh/guide/        301
/terms.html            /terms/           301
/privacy.html          /privacy/         301
/zh/terms.html         /zh/terms/        301
/zh/privacy.html       /zh/privacy/      301
/zh                    /zh/              301
`
);

console.log(`built ${urls.length} pages + 404, sitemap, robots, llms.txt`);
if (!SITE.chromeStore) console.log('note: chromeStore is empty — install buttons point to the zip');
