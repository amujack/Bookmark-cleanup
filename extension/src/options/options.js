import { initI18n, applyI18n, t, getLang, setLang } from '../shared/i18n.js';
import { getSettings, setSettings } from '../shared/store.js';
import { requestHostPermissions, hasHostPermission } from '../shared/preview.js';

const $ = (sel) => document.querySelector(sel);

let settings = null;

async function paint() {
  settings = await getSettings();

  document.querySelectorAll('#langSeg button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === getLang());
  });
  document.querySelectorAll('input[name="dedupe"]').forEach((input) => {
    input.checked = input.value === settings.dedupe;
  });
  $('#keepSelect').value = settings.keep;
  $('#previewToggle').checked = !!settings.preview;
  $('#scopeBar').checked = settings.scope.bar;
  $('#scopeOther').checked = settings.scope.other;
  $('#scopeMobile').checked = settings.scope.mobile;
  $('#mobileWarn').hidden = !settings.scope.mobile;

  const granted = await hasHostPermission('https://example.com/');
  $('#permState').textContent = granted ? t('opt.previewGranted') : t('opt.previewDenied');
  $('#permState').classList.toggle('ok', granted);
}

async function bind() {
  document.querySelectorAll('#langSeg button').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await setLang(btn.dataset.lang);
      applyI18n(document);
      document.title = `${t('app.name')} — ${t('opt.title')}`;
      await paint();
    });
  });

  document.querySelectorAll('input[name="dedupe"]').forEach((input) => {
    input.addEventListener('change', async () => {
      await setSettings({ dedupe: input.value });
      settings = await getSettings();
    });
  });

  $('#keepSelect').addEventListener('change', async (event) => {
    await setSettings({ keep: event.target.value });
    settings = await getSettings();
  });

  $('#previewToggle').addEventListener('change', async (event) => {
    await setSettings({ preview: event.target.checked, autoFrame: event.target.checked });
    settings = await getSettings();
  });

  $('#btnPermission').addEventListener('click', async () => {
    const granted = await requestHostPermissions();
    await setSettings({ preview: granted, autoFrame: granted });
    await paint();
  });

  ['scopeBar', 'scopeOther', 'scopeMobile'].forEach((id) => {
    $(`#${id}`).addEventListener('change', async () => {
      await setSettings({
        scope: {
          bar: $('#scopeBar').checked,
          other: $('#scopeOther').checked,
          mobile: $('#scopeMobile').checked
        }
      });
      settings = await getSettings();
      $('#mobileWarn').hidden = !settings.scope.mobile;
    });
  });

  $('#btnReset').addEventListener('click', async () => {
    if (!window.confirm(t('opt.resetConfirm'))) return;
    await chrome.storage.local.clear();
    await paint();
    alert(t('opt.resetDone'));
  });
}

async function boot() {
  await initI18n();
  applyI18n(document);
  document.title = `${t('app.name')} — ${t('opt.title')}`;
  $('#version').textContent = chrome.runtime.getManifest().version;
  await paint();
  await bind();
}

boot();
