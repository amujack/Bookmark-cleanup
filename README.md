# Bookmark Cleanup

**English** · [简体中文](README.zh-CN.md)

> Clean up your browser bookmarks like scrolling short videos.

**v1.1.0** · Manifest V3 · Chrome 116+ / Edge 116+ · MIT · [Website](https://bookmark-cleanup.mynav.top/) · [Releases](https://github.com/amujack/Bookmark-cleanup/releases)

---

## Download

| | |
|---|---|
| **Direct download** | [bookmark-cleanup-1.1.0.zip](https://bookmark-cleanup.mynav.top/download/bookmark-cleanup-1.1.0.zip) — unzip, then *Load unpacked* |
| **Chrome Web Store** | _in review_ |
| **Microsoft Edge Add-ons** | _in review_ |
| **All versions** | [Releases](https://github.com/amujack/Bookmark-cleanup/releases) |
| **Website** | [bookmark-cleanup.mynav.top](https://bookmark-cleanup.mynav.top/) |

Install from the zip: open `chrome://extensions` (or `edge://extensions`) → turn on **Developer mode** → **Load unpacked** → select the unzipped folder. The folder you pick must be the one containing `manifest.json`.

The direct download is served from Cloudflare, which is usually faster than GitHub in mainland China. Both files are the same build.

---

## What it does

| | |
|---|---|
| **Read** | Current browser bookmarks, or an `.html` export from any browser (Netscape Bookmark format, UTF-8 or GBK) |
| **Checkup** | Total bookmarks, folder count, duplicate groups, top domains with share bars, empty folders |
| **Review** | One card at a time in random order, with a live page preview. Delete / keep / move, 30-step undo, wheel + keyboard + touch. Stop at any card with **Keep progress and continue** — the rest are left exactly as they are |
| **Write** | Overwrite the bookmarks bar + other bookmarks (mobile bookmarks optional and off by default), after an automatic backup and a typed `DELETE` confirmation |
| **Export** | Standards-compliant `.html` importable by Chrome, Edge, Firefox and Safari |

Everything runs locally. No account, no server, no analytics.

---

## How it works

Three decisions shape the code, and they are the parts worth reading.

**Preview is a poster first, iframe second.** Cross-origin `X-Frame-Options` makes most big sites refuse to be framed, and there is no reliable way to detect the refusal from the parent page — the `load` event fires for error pages too. So the card shows a fetched cover image and only mounts an iframe once the response headers prove framing is allowed:

```js
const csp = headers.get('content-security-policy') || '';
const blocked =
  /deny|sameorigin/i.test(headers.get('x-frame-options') || '') ||
  /frame-ancestors\s+(?:'none'|'self')/i.test(csp);
```

No headers available (no host permission granted) falls back to a built-in list of known frame-busting domains plus a timeout. The card never sits on a blank white rectangle.

**Write-back is atomic.** The new tree is built inside a temporary folder, node counts are verified, and only then is the original replaced. Any failure deletes the staging folder and leaves the real bookmarks untouched. `extension/tests/writer.html` asserts exactly that, including a simulated failure on the fourth insert.

**Language is not `chrome.i18n`.** `chrome.i18n` follows the browser UI language and needs a restart to change — which is not "the user can switch". UI copy lives in `extension/src/i18n/{en,zh}.json` with the choice stored in `chrome.storage`. `chrome.i18n` is kept only for the store-facing name and description.

---

## Privacy

Bookmarks are processed and stored inside the browser profile. There is no server, no network call at install time, and no analytics. Uninstalling the extension removes its data.

Full text: [Privacy policy](https://bookmark-cleanup.mynav.top/privacy/)

## Permissions

| Permission | Why |
|---|---|
| `bookmarks` | Read the tree; write it back only on explicit confirmation |
| `storage`, `unlimitedStorage` | Settings, review session, snapshot, capped preview cache |
| `favicon` | Site icons per bookmark, resolved locally by the browser |
| `http://*/*`, `https://*/*` (optional) | Requested only for live previews — reads title, description and cover image so the card is not blank. Never granted by default. |

The extension requests no host permission at install time. The optional one is asked for at the moment you enable previews, and the extension works with it denied.

---

## Development

```bash
npm test        # core logic assertions (URL normalisation, duplicates, queue, decisions)
npm run build   # render site/ from tools/content/*.mjs
npm run check   # crawl the built site: links, canonical, hreflang, JSON-LD, title/description width
npm run zip     # rebuild site/download/bookmark-cleanup-1.1.0.zip
npm run assets  # regenerate icons and OG images (needs Python + Pillow)
npm run preview # regenerate extension/tests/preview.html fixtures
```

There is no build step for the extension: plain ES modules and CSS. Edit a file, hit reload on the extensions page.

Browser tests (serve with `python -m http.server 8766 --directory extension`):

- `/tests/index.html` — HTML import/export round-trip
- `/tests/writer.html` — write-back against a stubbed `chrome.bookmarks`, including rollback on failure
- `/tests/preview.html?screen=report|swipe|write` — the real UI rendered with a stubbed bookmark tree

## Repository layout

```
extension/            Loadable extension, no build step
  manifest.json
  _locales/           Store-facing name and description (chrome.i18n)
  src/
    i18n/             en.json, zh.json — the single source of UI copy
    shared/           url, bookmarks, html-io, writer, store, preview, i18n
    background/       service worker (first-run defaults)
    popup/            toolbar popup
    app/              full-screen review UI
    options/          settings
  tests/              browser-run test pages
site/                 Built static site (Cloudflare Pages root, deployed as-is)
tools/                Build and test scripts, content sources
PLAN.md               Product and technical plan (Chinese)
DEPLOY.md             Deployment and release runbook (Chinese)
CHANGELOG.md          Version history
```

## Deploying the site

The site is plain HTML/CSS/JS — no framework, no bundler. The built output is committed, so Cloudflare Pages serves `site/` without running a build.

Cloudflare Pages → *Connect to Git* → this repository, with:

| Setting | Value |
|---|---|
| Framework preset | None |
| Build command | *(empty)* |
| Build output directory | `site` |

Every push to `main` redeploys. `DEPLOY.md` covers the full sequence: custom domain, TLS, trailing-slash behaviour, search-console submission and store review.

**Trailing slashes:** Cloudflare Pages serves directory routes with a trailing slash (`/terms` → 301 → `/terms/`). Every canonical, hreflang, sitemap entry and internal link already ends with `/`. If you add a page, keep that rule — see `tools/site.config.mjs` and `tools/build-site.mjs`.

## Store links

`tools/site.config.mjs` holds `chromeStore` and `edgeStore`. While both are empty, every install button falls back to the zip download and the site says so. Fill in the real URLs after approval, run `npm run build`, and the buttons switch automatically.

## Contributing

Issues and pull requests are welcome. For anything touching `extension/src/shared/writer.js`, please include a test that proves the failure path still leaves the original bookmark tree intact.

**Do not commit real bookmark exports.** A test `.html` or `.json` backup contains your entire browsing history. `.gitignore` catches the usual names (`bookmarks-*.html`, `*-backup-*.json`) but not every rename — check `git status` before you commit.

For security issues, see [SECURITY.md](SECURITY.md) — please do not open a public issue.

## Licence

MIT © 2026 mynav · support@mynav.top
