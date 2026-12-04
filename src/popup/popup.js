import { LANGUAGES, PAGE_ENGINES, PROVIDER_PRESETS, TRANSLATION_STYLES } from '../shared/constants.js';
import { applyI18n, resolveUiLang, t } from '../shared/i18n.js';
import { getActiveProfile, getSettings, saveSettings } from '../shared/storage.js';

const els = {
  btnOptions: document.getElementById('btn-options'),
  linkOptions: document.getElementById('link-options'),
  btnGotoKey: document.getElementById('btn-goto-key'),
  apiWarning: document.getElementById('api-warning'),
  btnPageTranslate: document.getElementById('btn-page-translate'),
  pageBtnLabel: document.getElementById('page-btn-label'),
  selectPageEngine: document.getElementById('select-page-engine'),
  selectProfile: document.getElementById('select-profile'),
  selectTarget: document.getElementById('select-target'),
  selectStyle: document.getElementById('select-style'),
  inputText: document.getElementById('input-text'),
  btnClear: document.getElementById('btn-clear'),
  btnTranslate: document.getElementById('btn-translate'),
  quickStatus: document.getElementById('quick-status'),
  outputWrap: document.getElementById('output-wrap'),
  outputText: document.getElementById('output-text'),
  outputMeta: document.getElementById('output-meta'),
  btnCopy: document.getElementById('btn-copy'),
  statsText: document.getElementById('stats-text')
};

let settings = null;
let uiLang = 'en';
let streamPort = null;

function openOptions() {
  chrome.runtime.openOptionsPage();
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function updateWarningBanner() {
  const active = getActiveProfile(settings);
  const preset = PROVIDER_PRESETS.find((p) => p.id === active.presetId);
  const requiresKey = preset
    ? preset.requiresKey
    : active.apiType !== 'openai' || !active.baseUrl.includes('localhost');
  const usesLlmForPage = (settings.pageEngine || 'llm') === 'llm';
  els.apiWarning.hidden = !(usesLlmForPage && requiresKey && !active.apiKey?.trim());
}

function renderDropdowns() {
  els.selectPageEngine.innerHTML = PAGE_ENGINES.map(
    (e) => `<option value="${e.id}">${escapeHtml(t(e.labelKey, uiLang))}</option>`
  ).join('');
  els.selectPageEngine.value = PAGE_ENGINES.some((e) => e.id === settings.pageEngine)
    ? settings.pageEngine
    : 'llm';

  els.selectProfile.innerHTML = settings.profiles
    .map((p) => `<option value="${p.id}">${escapeHtml(p.name)} (${escapeHtml(p.model)})</option>`)
    .join('');
  els.selectProfile.value = settings.activeProfileId;

  els.selectTarget.innerHTML = LANGUAGES.filter((l) => l.code !== 'auto')
    .map((l) => `<option value="${l.code}">${l.label}</option>`)
    .join('');
  els.selectTarget.value = settings.targetLang;

  els.selectStyle.innerHTML = TRANSLATION_STYLES.map(
    (s) => `<option value="${s.id}">${t(s.labelKey, uiLang)}</option>`
  ).join('');
  els.selectStyle.value = settings.style;

  updateWarningBanner();
}

function updatePageButtonText(state) {
  if (state === 'translating') {
    els.pageBtnLabel.textContent = t('pausePage', uiLang);
  } else if (state === 'translated') {
    els.pageBtnLabel.textContent = t('hidePage', uiLang);
  } else if (state === 'hidden') {
    els.pageBtnLabel.textContent = t('showPage', uiLang);
  } else {
    els.pageBtnLabel.textContent = t('translatePage', uiLang);
  }
}

async function syncCurrentTabState() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.startsWith('http')) {
    els.btnPageTranslate.disabled = true;
    els.pageBtnLabel.textContent = t('unsupportedPage', uiLang);
    return;
  }
  chrome.tabs.sendMessage(tab.id, { action: 'get_page_state' }, (res) => {
    if (chrome.runtime.lastError || !res?.ok) return;
    updatePageButtonText(res.state);
  });
}

function loadStats() {
  chrome.runtime.sendMessage({ action: 'get_stats' }, (res) => {
    if (chrome.runtime.lastError || !res?.ok) return;
    const { totalTranslations, cacheHits } = res.stats;
    const rate = totalTranslations > 0 ? Math.round((cacheHits / totalTranslations) * 100) : 0;
    els.statsText.textContent = t('statsLine', uiLang, {
      total: totalTranslations,
      rate,
      size: res.cacheSize
    });
  });
}

function runQuickTranslate() {
  const text = els.inputText.value.trim();
  if (!text) return;

  if (streamPort) {
    try { streamPort.disconnect(); } catch {}
  }

  els.outputWrap.hidden = false;
  els.outputText.className = 'output-text';
  els.outputText.textContent = '';
  els.outputMeta.textContent = t('generating', uiLang);
  els.quickStatus.textContent = t('requesting', uiLang);

  const port = chrome.runtime.connect({ name: 'transmint-stream' });
  streamPort = port;

  port.onMessage.addListener((msg) => {
    if (msg.type === 'chunk') {
      els.outputText.textContent += msg.delta;
    } else if (msg.type === 'done') {
      els.outputMeta.textContent = `${msg.model || ''}${msg.cached ? ` · ${t('doneCached', uiLang)}` : ''}`;
      els.quickStatus.textContent = t('done', uiLang);
      loadStats();
    } else if (msg.type === 'error') {
      els.outputText.className = 'output-text error';
      els.outputText.textContent = msg.error;
      els.outputMeta.textContent = t('requestFailed', uiLang);
      els.quickStatus.textContent = t('error', uiLang);
    }
  });

  port.postMessage({
    action: 'translate_stream',
    text,
    targetLang: settings.targetLang,
    style: settings.style,
    profileId: settings.activeProfileId
  });
}

async function init() {
  settings = await getSettings();
  uiLang = resolveUiLang(settings.uiLang);
  document.documentElement.lang = uiLang;
  applyI18n(document, uiLang);

  renderDropdowns();
  syncCurrentTabState();
  loadStats();

  els.btnOptions.addEventListener('click', openOptions);
  els.linkOptions.addEventListener('click', (e) => {
    e.preventDefault();
    openOptions();
  });
  els.btnGotoKey.addEventListener('click', openOptions);

  els.selectPageEngine.addEventListener('change', async () => {
    settings.pageEngine = els.selectPageEngine.value;
    await saveSettings(settings);
    updateWarningBanner();
  });

  els.selectProfile.addEventListener('change', async () => {
    settings.activeProfileId = els.selectProfile.value;
    await saveSettings(settings);
    updateWarningBanner();
  });

  els.selectTarget.addEventListener('change', async () => {
    settings.targetLang = els.selectTarget.value;
    await saveSettings(settings);
  });

  els.selectStyle.addEventListener('change', async () => {
    settings.style = els.selectStyle.value;
    await saveSettings(settings);
  });

  els.btnPageTranslate.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    chrome.tabs.sendMessage(tab.id, { action: 'toggle_page_translate' }, (res) => {
      if (chrome.runtime.lastError) {
        els.pageBtnLabel.textContent = t('refreshPageHint', uiLang);
        return;
      }
      if (res?.state) updatePageButtonText(res.state);
    });
  });

  els.btnTranslate.addEventListener('click', runQuickTranslate);
  els.btnClear.addEventListener('click', () => {
    els.inputText.value = '';
    els.outputWrap.hidden = true;
    els.quickStatus.textContent = t('ctrlEnterHint', uiLang);
  });

  els.inputText.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runQuickTranslate();
    }
  });

  els.btnCopy.addEventListener('click', async () => {
    const text = els.outputText.textContent;
    if (!text) return;
    await navigator.clipboard.writeText(text);
    els.btnCopy.textContent = t('copied', uiLang);
    setTimeout(() => { els.btnCopy.textContent = t('copyResult', uiLang); }, 1200);
  });
}

init();
