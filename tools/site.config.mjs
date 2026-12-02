// Site-wide configuration. Fill the store URLs after the listings go live,
// then re-run: node tools/build-site.mjs

export const SITE = {
  origin: 'https://bookmark-cleanup.mynav.top',
  name: 'Bookmark Cleanup',
  developer: 'mynav',
  email: 'support@mynav.top',
  version: '1.1.1',

  // Leave empty until the listings are approved. Empty = buttons fall back to the zip.
  chromeStore: '',
  edgeStore: '',

  zip: '/download/bookmark-cleanup-1.1.1.zip',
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
