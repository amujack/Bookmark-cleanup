# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.3] — 2026-12-02

### Fixed

- **Bookmark roots are not always ids `1` / `2` / `3`.** Writing back looked the roots up by those hardcoded ids, so on a profile whose tree came from sync or an import — the reported one had bookmarks bar = `1203`, other bookmarks = `1204` — no root matched, the write was refused, and nothing changed. Roots are now resolved from the actual tree (Chrome guarantees the order bar → other → mobile; the canonical ids are only a hint), including "restore from snapshot" and the default scope on the write screen.
- The write screen hides "mobile bookmarks" when the browser has no such root, instead of offering an option that can never be written.
- A refused write now distinguishes "nothing is checked" from "the checked area does not exist here".

### Added

- The swipe screen lists the keys it actually supports: `Space`/`↓` keep, `↑`/`Del`/`Backspace` delete, `C` categorize, `O` open, `Z` undo, `Esc` back. Enter in the DELETE field writes without reaching for the mouse.
- `writeBack` records a `blocked` journal entry (wanted roots vs. found roots) when it refuses, so a future refusal can be diagnosed from storage instead of guessed at.

## [1.1.2] — 2026-12-02

### Fixed

- **A write could be refused with a meaningless message and nothing told you why.** With all three areas unchecked, the write button replied with the panel heading itself ("要覆盖的分类" / "Areas to overwrite") and returned without touching anything — which reads like a confirmation, not a rejection. It now says which areas to pick, and the write screen pre-checks the areas your bookmarks actually live in, so an empty scope cannot happen by accident.
- **A write could report success while creating nothing.** The staging folder was only checked for the right number of buckets, never for the right number of bookmarks, so a run that emitted zero items cleared the roots and still showed "done". Before anything is cleared, the staging tree is now counted and must match the target exactly; otherwise the run aborts with the original tree untouched.
- Writes with nothing to write (empty list, or every item outside the selected scope) are refused instead of clearing the roots.
- If the page was opened before the extension was updated, its `chrome.*` calls are dead. That case now says the page is stale and asks you to reopen it, instead of failing silently.
- The done screen now reads the browser back and shows how many bookmarks are actually there, plus how many were outside the write-back scope and left alone.

### Added

- `tools/run-ext-test.mjs` runs the in-extension test pages in a real Chrome; `tools/probe-ui-write.mjs` drives the whole UI flow (import → swipe → write) end to end and prints the resulting bookmark tree.

## [1.1.1] — 2026-12-02

### Fixed

- **Two writes could destroy bookmarks.** If a second write started while the first was still building its staging tree (a second tab, or the confirm field re-enabling the button mid-write), the second cleared the root folders — including the first run's staging folder. The first run then died with `Can't find parent bookmark for id.` **after** the original bookmarks were already gone. Reproduced in a real browser: 4,000 bookmarks in, 5 bookmarks out. Writes now take a lock (`writeLock`, 2-minute TTL, released in `finally`), the confirm input can no longer re-enable the button while writing, and a staging folder left behind by an interrupted run is swept before starting.

### Added

- Every write now stores a snapshot **before** it touches anything, so “Restore from snapshot” is always available even if the backup button was never pressed.
- Failures carry the phase they died in (`emit`, `clear`, `move`…). The write screen now tells you whether the bookmark tree may have been partly changed, instead of always claiming it was untouched.

## [1.1.0] — 2026-12-02

### Added

- **Partial review** — stop at any card and keep the decisions made so far. Undecided bookmarks are left untouched, the write-back screen states how many were handled, and going back into the round resumes where you stopped instead of restarting.
- **Resume from the checkup screen** — with progress in hand the primary button reads "Resume · bookmark N", with "Start over" beside it. Previously, going back and pressing start reset the round silently.

### Fixed

- Merging duplicates now removes the merged entries from the active round as well. Resuming afterwards could otherwise land on bookmarks that no longer existed.

## [1.0.0] — 2026-12-02

First public release.

### Added

- **Reading bookmarks** — imports the live browser tree, or a Netscape-format `.html` export from any browser. UTF-8 first, automatic GBK fallback for exports produced by Chinese-locale browsers.
- **Checkup screen** — total bookmarks, folder count, duplicate groups, top domains with share bars, and empty folders with a one-click cleanup.
- **Card-by-card review** — random order, one bookmark per card, with a live page preview. Delete, move, or skip; 30-step undo; wheel, keyboard (`↑`/`↓`/`Del`) and touch gestures.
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

[1.1.1]: https://github.com/amujack/Bookmark-cleanup/releases/tag/v1.1.1
[1.1.0]: https://github.com/amujack/Bookmark-cleanup/releases/tag/v1.1.0
[1.0.0]: https://github.com/amujack/Bookmark-cleanup/releases/tag/v1.0.0
