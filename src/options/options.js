import { LANGUAGES, PAGE_ENGINES, PROVIDER_PRESETS, TRANSLATION_STYLES, UI_LANGUAGES } from '../shared/constants.js';
import { applyI18n, resolveUiLang, t } from '../shared/i18n.js';
import { getSettings, saveSettings } from '../shared/storage.js';

let settings = null;
let uiLang = 'en';
let selectedProfileId = null;

const els = {
  profileList: document.getElementById('profile-list'),
  presetChips: document.getElementById('preset-chips'),
  pName: document.getElementById('p-name'),
  pApiType: document.getElementById('p-api-type'),
  pBaseUrl: document.getElementById('p-base-url'),
  pApiKey: document.getElementById('p-api-key'),
  keyHint: document.getElementById('key-hint'),
  pModel: document.getElementById('p-model'),
  pModelPicker: document.getElementById('p-model-picker'),
  modelSuggestions: document.getElementById('model-suggestions'),
  btnFetchModels: document.getElementById('btn-fetch-models'),
  fetchModelsStatus: document.getElementById('fetch-models-status'),
  pTemperature: document.getElementById('p-temperature'),
  pTempVal: document.getElementById('p-temp-val'),
  pHeaders: document.getElementById('p-headers'),
  btnToggleKey: document.getElementById('btn-toggle-key'),
  btnAddProfile: document.getElementById('btn-add-profile'),
  btnSaveProfile: document.getElementById('btn-save-profile'),
  btnDeleteProfile: document.getElementById('btn-delete-profile'),
  btnTest: document.getElementById('btn-test'),
  testResult: document.getElementById('test-result'),

  prefPageEngine: document.getElementById('pref-page-engine'),
  prefSelectionEngine: document.getElementById('pref-selection-engine'),
  prefUiLang: document.getElementById('pref-ui-lang'),
  prefSource: document.getElementById('pref-source'),
  prefTarget: document.getElementById('pref-target'),
  prefStyle: document.getElementById('pref-style'),
  prefBilingualStyle: document.getElementById('pref-bilingual-style'),
  prefConcurrency: document.getElementById('pref-concurrency'),
  prefSelectionBtn: document.getElementById('pref-selection-btn'),
  prefCache: document.getElementById('pref-cache'),
  prefSystemPrompt: document.getElementById('pref-system-prompt'),
  prefExcluded: document.getElementById('pref-excluded'),
  btnSavePrefs: document.getElementById('btn-save-prefs'),
  cacheInfo: document.getElementById('cache-info'),
  btnClearCache: document.getElementById('btn-clear-cache'),

  btnExport: document.getElementById('btn-export'),
  btnImport: document.getElementById('btn-import'),
  fileImport: document.getElementById('file-import'),
  toast: document.getElementById('toast')
};

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2600);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getSelectedProfile() {
  return settings.profiles.find((p) => p.id === selectedProfileId) || settings.profiles[0];
}

function renderProfileList() {
  els.profileList.innerHTML = settings.profiles
    .map((p) => {
      const isSelected = p.id === selectedProfileId;
      const isActive = p.id === settings.activeProfileId;
      return `
        <button class="profile-item ${isSelected ? 'selected' : ''}" data-id="${p.id}">
          <div class="profile-item-title">
            <span>${escapeHtml(p.name)}</span>
            ${isActive ? `<span class="badge">${escapeHtml(t('activeBadge', uiLang))}</span>` : ''}
          </div>
          <div class="profile-item-sub">${escapeHtml(p.model)} · ${escapeHtml(p.apiType)}</div>
        </button>
      `;
    })
    .join('');

  els.profileList.querySelectorAll('.profile-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedProfileId = btn.dataset.id;
      renderProfileList();
      loadProfileIntoEditor(getSelectedProfile());
    });
  });
}

function renderPresets() {
  els.presetChips.innerHTML = PROVIDER_PRESETS.map(
    (p) => `<button class="chip" type="button" data-preset="${p.id}">${escapeHtml(p.name)}</button>`
  ).join('');

  els.presetChips.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const preset = PROVIDER_PRESETS.find((p) => p.id === chip.dataset.preset);
      if (!preset) return;
      els.pName.value = preset.name;
      els.pApiType.value = preset.apiType;
      els.pBaseUrl.value = preset.baseUrl;
      els.pModel.value = preset.defaultModel;
      updateModelSuggestions(preset.models);
      els.keyHint.textContent = preset.requiresKey
        ? t('keyRequired', uiLang)
        : t('keyOptionalLocal', uiLang);
      els.testResult.textContent = '';
      els.fetchModelsStatus.textContent = '';
    });
  });
}

function updateModelSuggestions(models = []) {
  els.modelSuggestions.innerHTML = models
    .map((m) => `<option value="${escapeHtml(m)}"></option>`)
    .join('');

  if (!models || models.length === 0) {
    els.pModelPicker.hidden = true;
    els.pModelPicker.innerHTML = '';
    return;
  }

  const current = els.pModel.value.trim();
  const placeholder =
    uiLang === 'zh-CN'
      ? `-- 从列表选择模型（共 ${models.length} 个）--`
      : uiLang === 'zh-TW'
      ? `-- 從列表選擇模型（共 ${models.length} 個）--`
      : uiLang === 'ja'
      ? `-- モデルを選択（全 ${models.length} 件）--`
      : `-- Pick a model (${models.length} available) --`;

  els.pModelPicker.innerHTML =
    `<option value="">${escapeHtml(placeholder)}</option>` +
    models
      .map(
        (m) =>
          `<option value="${escapeHtml(m)}"${m === current ? ' selected' : ''}>${escapeHtml(m)}</option>`
      )
      .join('');
  els.pModelPicker.hidden = false;
}

function loadProfileIntoEditor(profile) {
  if (!profile) return;
  els.pName.value = profile.name || '';
  els.pApiType.value = profile.apiType || 'openai';
  els.pBaseUrl.value = profile.baseUrl || '';
  els.pApiKey.value = profile.apiKey || '';
  els.pModel.value = profile.model || '';
  const temp = typeof profile.temperature === 'number' ? profile.temperature : 0.2;
  els.pTemperature.value = String(temp);
  els.pTempVal.textContent = String(temp);
  els.pHeaders.value = profile.customHeaders || '';
  els.testResult.textContent = '';
  els.testResult.className = 'test-result';
  els.fetchModelsStatus.textContent = '';

  const preset = PROVIDER_PRESETS.find((p) => p.id === profile.presetId);
  updateModelSuggestions(preset?.models || []);
  els.keyHint.textContent = preset && !preset.requiresKey ? t('keyOptionalLocal', uiLang) : '';
  els.btnDeleteProfile.disabled = settings.profiles.length <= 1;
}

function readProfileFromEditor() {
  const existing = getSelectedProfile();
  return {
    ...existing,
    name: els.pName.value.trim() || 'Untitled',
    apiType: els.pApiType.value,
    baseUrl: els.pBaseUrl.value.trim(),
    apiKey: els.pApiKey.value.trim(),
    model: els.pModel.value.trim(),
    temperature: Number(els.pTemperature.value),
    customHeaders: els.pHeaders.value
  };
}

function renderPrefs() {
  const engineOpts = PAGE_ENGINES.map(
    (e) => `<option value="${e.id}">${escapeHtml(t(e.labelKey, uiLang))}</option>`
  ).join('');
  els.prefPageEngine.innerHTML = engineOpts;
  els.prefPageEngine.value = PAGE_ENGINES.some((e) => e.id === settings.pageEngine)
    ? settings.pageEngine
    : 'llm';
  els.prefSelectionEngine.innerHTML = engineOpts;
  els.prefSelectionEngine.value = PAGE_ENGINES.some((e) => e.id === settings.selectionEngine)
    ? settings.selectionEngine
    : 'llm';

  els.prefUiLang.innerHTML = UI_LANGUAGES.map(
    (l) => `<option value="${l.code}">${l.label}</option>`
  ).join('');
  els.prefUiLang.value = settings.uiLang || 'auto';

  els.prefSource.innerHTML = LANGUAGES.map(
    (l) => `<option value="${l.code}">${l.i18nKey ? t(l.i18nKey, uiLang) : l.label}</option>`
  ).join('');
  els.prefTarget.innerHTML = LANGUAGES.filter((l) => l.code !== 'auto')
    .map((l) => `<option value="${l.code}">${l.label}</option>`)
    .join('');
  els.prefStyle.innerHTML = TRANSLATION_STYLES.map(
    (s) => `<option value="${s.id}">${t(s.labelKey, uiLang)} — ${t(s.descKey, uiLang)}</option>`
  ).join('');

  els.prefSource.value = settings.sourceLang;
  els.prefTarget.value = settings.targetLang;
  els.prefStyle.value = settings.style;
  els.prefBilingualStyle.value = settings.bilingualStyle || 'subtle';
  els.prefConcurrency.value = String(settings.concurrency || 3);
  els.prefSelectionBtn.checked = Boolean(settings.enableSelectionButton);
  els.prefCache.checked = Boolean(settings.enableCache);
  els.prefSystemPrompt.value = settings.customSystemPrompt || '';
  els.prefExcluded.value = (settings.excludedDomains || []).join('\n');
}

function loadCacheStats() {
  chrome.runtime.sendMessage({ action: 'get_stats' }, (res) => {
    if (chrome.runtime.lastError || !res?.ok) return;
    const { totalTranslations, cacheHits, totalChars } = res.stats;
    els.cacheInfo.textContent = t('cacheStats', uiLang, {
      size: res.cacheSize,
      total: totalTranslations,
      hits: cacheHits,
      chars: totalChars.toLocaleString()
    });
  });
}

function applyLanguageUI() {
  uiLang = resolveUiLang(settings.uiLang);
  document.documentElement.lang = uiLang;
  document.title = t('optionsTitle', uiLang);
  applyI18n(document, uiLang);
  els.btnToggleKey.textContent =
    els.pApiKey.type === 'password' ? t('show', uiLang) : t('hide', uiLang);
  renderProfileList();
  renderPrefs();
  loadCacheStats();
}

async function init() {
  settings = await getSettings();
  selectedProfileId = settings.activeProfileId;

  renderPresets();
  applyLanguageUI();
  loadProfileIntoEditor(getSelectedProfile());

  els.pTemperature.addEventListener('input', () => {
    els.pTempVal.textContent = els.pTemperature.value;
  });

  els.btnToggleKey.addEventListener('click', () => {
    const hidden = els.pApiKey.type === 'password';
    els.pApiKey.type = hidden ? 'text' : 'password';
    els.btnToggleKey.textContent = hidden ? t('hide', uiLang) : t('show', uiLang);
  });

  els.pModelPicker.addEventListener('change', () => {
    if (els.pModelPicker.value) {
      els.pModel.value = els.pModelPicker.value;
    }
  });

  els.btnFetchModels.addEventListener('click', () => {
    const draft = readProfileFromEditor();
    els.btnFetchModels.disabled = true;
    els.btnFetchModels.textContent = t('fetchingModels', uiLang);
    els.fetchModelsStatus.textContent = '';

    chrome.runtime.sendMessage({ action: 'fetch_models', profile: draft }, (res) => {
      els.btnFetchModels.disabled = false;
      els.btnFetchModels.textContent = t('fetchModels', uiLang);
      if (chrome.runtime.lastError || !res?.ok) {
        els.fetchModelsStatus.textContent = t('fetchedModelsErr', uiLang, {
          error: res?.error || chrome.runtime.lastError?.message || 'Error'
        });
        return;
      }
      updateModelSuggestions(res.models || []);
      els.fetchModelsStatus.textContent = t('fetchedModelsOk', uiLang, {
        count: (res.models || []).length
      });
      if ((res.models || []).length > 0) {
        els.pModelPicker.focus();
      }
    });
  });

  els.btnAddProfile.addEventListener('click', async () => {
    const newId = `profile-${Date.now()}`;
    const newProfile = {
      id: newId,
      name: `Profile ${settings.profiles.length + 1}`,
      presetId: 'openai',
      apiType: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: '',
      model: 'gpt-5-mini',
      temperature: 0.2,
      customHeaders: ''
    };
    settings.profiles.push(newProfile);
    selectedProfileId = newId;
    await saveSettings(settings);
    renderProfileList();
    loadProfileIntoEditor(newProfile);
    showToast(t('toastCreated', uiLang));
  });

  els.btnSaveProfile.addEventListener('click', async () => {
    const updated = readProfileFromEditor();
    const idx = settings.profiles.findIndex((p) => p.id === updated.id);
    if (idx >= 0) {
      settings.profiles[idx] = updated;
    }
    settings.activeProfileId = updated.id;
    await saveSettings(settings);
    renderProfileList();
    showToast(t('toastSavedProfile', uiLang));
  });

  els.btnDeleteProfile.addEventListener('click', async () => {
    if (settings.profiles.length <= 1) return;
    settings.profiles = settings.profiles.filter((p) => p.id !== selectedProfileId);
    selectedProfileId = settings.profiles[0].id;
    if (!settings.profiles.some((p) => p.id === settings.activeProfileId)) {
      settings.activeProfileId = settings.profiles[0].id;
    }
    await saveSettings(settings);
    renderProfileList();
    loadProfileIntoEditor(getSelectedProfile());
    showToast(t('toastDeletedProfile', uiLang));
  });

  els.btnTest.addEventListener('click', () => {
    const draft = readProfileFromEditor();
    els.testResult.className = 'test-result';
    els.testResult.textContent = t('testing', uiLang);
    els.btnTest.disabled = true;

    chrome.runtime.sendMessage({ action: 'test_connection', profile: draft }, (res) => {
      els.btnTest.disabled = false;
      if (chrome.runtime.lastError || !res?.ok) {
        els.testResult.className = 'test-result err';
        els.testResult.textContent = t('testFail', uiLang, {
          error: res?.error || chrome.runtime.lastError?.message || 'Error'
        });
        return;
      }
      els.testResult.className = 'test-result ok';
      els.testResult.textContent = t('testOk', uiLang, { ms: res.latencyMs });
    });
  });

  els.btnSavePrefs.addEventListener('click', async () => {
    settings.pageEngine = els.prefPageEngine.value;
    settings.selectionEngine = els.prefSelectionEngine.value;
    settings.uiLang = els.prefUiLang.value;
    settings.sourceLang = els.prefSource.value;
    settings.targetLang = els.prefTarget.value;
    settings.style = els.prefStyle.value;
    settings.bilingualStyle = els.prefBilingualStyle.value;
    settings.concurrency = Math.max(1, Math.min(6, Number(els.prefConcurrency.value) || 3));
    settings.enableSelectionButton = els.prefSelectionBtn.checked;
    settings.enableCache = els.prefCache.checked;
    settings.customSystemPrompt = els.prefSystemPrompt.value.trim();
    settings.excludedDomains = els.prefExcluded.value
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    await saveSettings(settings);
    applyLanguageUI();
    chrome.runtime.sendMessage({ action: 'refresh_menus' });
    showToast(t('toastSavedPrefs', uiLang));
  });

  els.btnClearCache.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'clear_cache' }, () => {
      loadCacheStats();
      showToast(t('toastClearedCache', uiLang));
    });
  });

  els.btnExport.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transmint-settings.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast(t('toastExported', uiLang));
  });

  els.btnImport.addEventListener('click', () => els.fileImport.click());
  els.fileImport.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
        throw new Error('Invalid JSON format');
      }
      settings = { ...settings, ...parsed };
      selectedProfileId = settings.activeProfileId || settings.profiles[0].id;
      await saveSettings(settings);
      applyLanguageUI();
      loadProfileIntoEditor(getSelectedProfile());
      showToast(t('toastImported', uiLang));
    } catch (err) {
      showToast(t('toastImportFail', uiLang, { error: err.message }));
    } finally {
      els.fileImport.value = '';
    }
  });
}

init();
