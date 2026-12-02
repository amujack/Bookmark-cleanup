// Site-wide configuration. Fill the store URLs after the listings go live,
// then re-run: node tools/build-site.mjs
// The version is read from the manifest so the site and the zip can never drift apart.
import { readFileSync } from 'node:fs';

const MANIFEST = JSON.parse(readFileSync(new URL('../extension/manifest.json', import.meta.url), 'utf8'));

export const SITE = {
  origin: 'https://bookmark-cleanup.mynav.top',
  name: 'Bookmark Cleanup',
  developer: 'mynav',
  email: 'support@mynav.top',
  version: MANIFEST.version,

  // Leave empty until the listings are approved. Empty = buttons fall back to the zip.
  chromeStore: '',
  edgeStore: '',

  zip: `/download/bookmark-cleanup-${MANIFEST.version}.zip`,
  mynav: 'https://mynav.top/',
  repo: 'https://github.com/amujack/Bookmark-cleanup',
  updated: '2026-12-02'
};

export const ROUTES = {
  home: '',
  guide: 'guide/',
  cleanup: 'guide/how-to-clean-up-chrome-bookmarks/',
  duplicates: 'guide/remove-duplicate-bookmarks/',
  organize: 'guide/bookmark-organization-methods/',
  transfer: 'guide/import-export-bookmarks/',
  terms: 'terms/',
  privacy: 'privacy/'
};
