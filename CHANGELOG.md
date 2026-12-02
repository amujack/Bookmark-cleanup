# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] — 2026-12-02

First public release.

### Added

- **Reading bookmarks** — imports the live browser tree, or a Netscape-format `.html` export from any browser. UTF-8 first, automatic GBK fallback for exports produced by Chinese-locale browsers.
- **Checkup screen** — total bookmarks, folder count, duplicate groups, top domains with share bars, and empty folders with a one-click cleanup.
- **Card-by-card review** — random order, one bookmark per card, with a live page preview. Delete, move, or skip; 30-step undo; wheel, keyboard (`↑`/`↓`/`Del`) and touch gestures.
- **Partial review** — stop at any card and keep what you have decided so far. Undecided bookmarks are left untouched, the write-back screen shows how many were handled, and you can jump back in where you left off instead of restarting the round.
- **Automatic page preview** — fetches cover image, title and description on demand. Mounts an iframe only when the response headers allow framing (`X-Frame-Options` / CSP `frame-ancestors`), so cards never wait on a blank frame.
- **Atomic write-back** — the new tree is built in a staging folder, verified, then swapped in. Any failure rolls back and leaves the original bookmarks untouched. Optional mobile-bookmarks scope, off by default.
- **Double backup** — automatic `.html` and JSON snapshots before every write, downloadable from the write-back screen.
- **HTML export** — standards-compliant output, importable by Chrome, Edge, Firefox and Safari.
- **Bilingual UI** — English and Simplified Chinese, switchable at runtime without restarting the browser. English is the default.
- **Bilingual website** — landing page, terms, privacy policy, and four long-form guides in both languages at `bookmark-cleanup.mynav.top`.

### Security

- No host permission is requested at install time. `http://*/*` and `https://*/*` are declared as `optional_host_permissions` and asked for only when live previews are enabled.
- No network access, no account, no analytics. Bookmarks are processed entirely inside the browser profile.

### Notes

- Chrome 116+ and Edge 116+ (Manifest V3).
- Tested with up to 5,000 bookmarks. Write-back is a serial API loop, so time grows linearly beyond that.

[1.0.0]: https://github.com/amujack/Bookmark-cleanup/releases/tag/v1.0.0
