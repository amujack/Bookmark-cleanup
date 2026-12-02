# Bookmark Cleanup

> Clean up your browser bookmarks like scrolling short videos.
> 像刷短视频一样，清理你的浏览器书签。

A Manifest V3 extension for **Chrome and Edge**. One bookmark per card, swipe down to keep, swipe up to delete, duplicate links flagged automatically, and a reversible write-back to the browser.

A static marketing site lives in `site/` and deploys to Cloudflare Pages at **bookmark-cleanup.mynav.top**.

---

## What it does

| | |
|---|---|
| **Read** | Current browser bookmarks, or an `.html` export from any browser (Netscape Bookmark format) |
| **Checkup** | Total bookmarks, folder count, duplicate groups, top domains, empty folders |
| **Review** | One card at a time in random order, with a live page preview. Delete / keep / move, 30-step undo |
| **Write** | Overwrite the bookmarks bar + other bookmarks (mobile bookmarks optional), after an automatic backup and a typed `DELETE` confirmation |
| **Export** | Standards-compliant `.html` importable by Chrome, Edge, Firefox and Safari |

Everything runs locally. No account, no server, no analytics.

---

## Install (development)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode**.
3. **Load unpacked** → select the `extension/` folder.
4. Click the toolbar icon → **Start cleaning**.

There is no build step for the extension: it is plain ES modules and CSS. Edit a file, hit reload on the extensions page.

## Install (end user)

- Chrome Web Store — _listing pending_
- Microsoft Edge Add-ons — _listing pending_
- `site/download/bookmark-cleanup-1.0.0.zip` → unzip → Load unpacked

---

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
site/                 Built static site (Cloudflare Pages root)
tools/                Build and test scripts, content sources
PLAN.md               Product and technical plan (Chinese)
```

## Commands

```bash
npm test        # core logic assertions (URL normalisation, duplicates, queue, decisions)
npm run build   # render site/ from tools/content/*.mjs
npm run check   # crawl the built site: links, canonical, hreflang, JSON-LD, title/description width
npm run zip     # rebuild site/download/bookmark-cleanup-1.0.0.zip
npm run assets  # regenerate icons and OG images (needs Python + Pillow)
```

Browser tests (open via any static server, e.g. `python -m http.server 8766 --directory extension`):

- `/tests/index.html` — HTML import/export round-trip
- `/tests/writer.html` — write-back against a stubbed `chrome.bookmarks`, including rollback on failure
- `/tests/preview.html?screen=report|swipe|write` — the real UI rendered with a stubbed bookmark tree (regenerate with `npm run preview`)

## Deploying the site

The site is plain HTML/CSS/JS. No framework, no bundler.

```bash
npm run build
npx wrangler pages deploy site --project-name=bookmark-cleanup
```

Then add the custom domain `bookmark-cleanup.mynav.top` in the Pages project and point a CNAME at `<project>.pages.dev`.

**Trailing slashes:** Cloudflare Pages serves directory routes with a trailing slash (`/terms` → 308 → `/terms/`). Every canonical, hreflang, sitemap entry and internal link already ends with `/`. If you add a page, keep that rule — see `tools/site.config.mjs` and `tools/build-site.mjs`.

## Store links

`tools/site.config.mjs` holds `chromeStore` and `edgeStore`. While both are empty, every install button falls back to the zip download and the site says so. Fill in the real URLs after approval, run `npm run build`, and the buttons switch automatically.

## Permissions

| Permission | Why |
|---|---|
| `bookmarks` | Read the tree; write it back only on explicit confirmation |
| `storage`, `unlimitedStorage` | Settings, review session, snapshot, capped preview cache |
| `favicon` | Site icons per bookmark, resolved locally |
| `http://*/*`, `https://*/*` (optional) | Requested only for live previews — reads title, description and cover image so the card is not blank. Never granted by default. |

## Privacy

Bookmarks are processed and stored inside the browser profile. There is no server. Uninstalling the extension removes its data. Full text: `/privacy/`.

## Licence

MIT © 2026 mynav · support@mynav.top
