import { LRUCache, makeCacheKey } from '../shared/cache.js';
import { PROVIDER_PRESETS } from '../shared/constants.js';
import { translateWithFreeEngine } from '../shared/free-engines.js';
import { resolveUiLang, t } from '../shared/i18n.js';
import {
  completeTranslation,
  fetchAvailableModels,
  streamTranslation,
  testProfileConnection
} from '../shared/llm.js';
import { buildBatchPrompt, buildSinglePrompt, parseBatchResponse } from '../shared/prompts.js';
import {
  clearCacheStorage,
  getActiveProfile,
  getSettings,
  getStats,
  loadCacheEntries,
  recordStats,
  saveCacheEntries
} from '../shared/storage.js';

const cache = new LRUCache(800);
let cacheHydrated = false;
let cacheSaveTimer = null;

const CONTENT_I18N_KEYS = [
  'triggerIcon',
  'triggerTitle',
  'connecting',
  'generating',
  'done',
  'doneCached',
  'requestFailed',
  'retry',
  'copy',
  'copied',
  'close',
  'openSettingsBtn',
  'noBlocksFound',
  'pageTranslating',
  'pagePaused',
  'pageHidden',
  'pageRestored',
  'pageDone',
  'pageDonePartial',
  'hidePage',
  'showPage',
  'refineWithLlm',
  'refiningWithLlm',
  'refinedBadge'
];

function buildContentStrings(uiLang) {
  const lang = resolveUiLang(uiLang);
  const strings = {};
  for (const key of CONTENT_I18N_KEYS) {
    strings[key] = t(key, lang);
  }
  return strings;
}

function profileHasKeyOrLocal(profile) {
  if (!profile) return false;
  if (profile.apiKey?.trim()) return true;
  const preset = PROVIDER_PRESETS.find((p) => p.id === profile.presetId);
  if (preset && !preset.requiresKey) return true;
  return profile.apiType === 'openai' && /localhost|127\.0\.0\.1/.test(profile.baseUrl || '');
}

async function ensureCacheReady() {
  if (cacheHydrated) return;
  const entries = await loadCacheEntries();
  cache.hydrate(entries);
  cacheHydrated = true;
}

function scheduleCachePersist() {
  if (cacheSaveTimer) clearTimeout(cacheSaveTimer);
  cacheSaveTimer = setTimeout(() => {
    saveCacheEntries(cache.serialize()).catch(() => {});
  }, 1500);
}

async function setupContextMenus() {
  const settings = await getSettings();
  const lang = resolveUiLang(settings.uiLang);
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'lingokey-translate-selection',
      title: t('menuTranslateSelection', lang),
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: 'lingokey-toggle-page',
      title: t('menuTogglePage', lang),
      contexts: ['page']
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  setupContextMenus();
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) return;
  if (info.menuItemId === 'lingokey-translate-selection' && info.selectionText) {
    chrome.tabs.sendMessage(tab.id, {
      action: 'trigger_selection_translate',
      text: info.selectionText
    }).catch(() => {});
  } else if (info.menuItemId === 'lingokey-toggle-page') {
    chrome.tabs.sendMessage(tab.id, {
      action: 'toggle_page_translate'
    }).catch(() => {});
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  if (command === 'toggle-page-translate') {
    chrome.tabs.sendMessage(tab.id, { action: 'toggle_page_translate' }).catch(() => {});
  } else if (command === 'translate-selection') {
    chrome.tabs.sendMessage(tab.id, { action: 'trigger_selection_translate' }).catch(() => {});
  }
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'lingokey-stream') return;
  let controller = null;

  port.onDisconnect.addListener(() => {
    if (controller) controller.abort();
  });

  port.onMessage.addListener(async (msg) => {
    if (msg.action !== 'translate_stream') return;
    if (controller) controller.abort();
    controller = new AbortController();

    try {
      await ensureCacheReady();
      const settings = await getSettings();
      const profile = getActiveProfile(settings, msg.profileId);
      const text = (msg.text || '').trim();
      if (!text) {
        port.postMessage({ type: 'error', error: 'Empty text' });
        return;
      }

      const sourceLang = msg.sourceLang || settings.sourceLang;
      const targetLang = msg.targetLang || settings.targetLang;
      const style = msg.style || settings.style;

      // Determine engine: explicit msg.engine > settings.selectionEngine > 'llm'
      let engine = msg.engine || settings.selectionEngine || 'llm';
      let fallbackUsed = false;
      if (engine === 'llm' && !msg.forceLlm && !profileHasKeyOrLocal(profile)) {
        engine = 'microsoft-free';
        fallbackUsed = true;
      }

      const isFree = engine === 'microsoft-free' || engine === 'google-free' || engine === 'chrome-builtin';
      const effectiveEngine = engine === 'chrome-builtin' ? 'microsoft-free' : engine;

      const cacheKey = makeCacheKey({
        text,
        targetLang,
        style: isFree ? 'free' : style,
        model: isFree ? effectiveEngine : profile.model,
        apiType: isFree ? effectiveEngine : profile.apiType
      });

      if (settings.enableCache && !msg.bypassCache) {
        const hit = cache.get(cacheKey);
        if (hit) {
          port.postMessage({ type: 'chunk', delta: hit });
          port.postMessage({
            type: 'done',
            text: hit,
            cached: true,
            model: isFree
              ? `${effectiveEngine === 'google-free' ? 'Google Free' : 'Microsoft Free'}${fallbackUsed ? ' (Auto)' : ''}`
              : profile.model
          });
          recordStats({ chars: text.length, cached: true }).catch(() => {});
          return;
        }
      }

      let full = '';
      if (isFree) {
        const [translated] = await translateWithFreeEngine(effectiveEngine, [text], {
          sourceLang,
          targetLang,
          signal: controller.signal
        });
        full = (translated || '').trim();
        if (full) port.postMessage({ type: 'chunk', delta: full });
      } else {
        const prompt = buildSinglePrompt({
          text,
          sourceLang,
          targetLang,
          style,
          customSystemPrompt: settings.customSystemPrompt
        });
        full = await streamTranslation(
          profile,
          prompt,
          (delta) => {
            try {
              port.postMessage({ type: 'chunk', delta });
            } catch {
              controller.abort();
            }
          },
          { signal: controller.signal }
        );
      }

      if (settings.enableCache && full) {
        cache.set(cacheKey, full);
        scheduleCachePersist();
      }
      recordStats({ chars: text.length, cached: false }).catch(() => {});
      port.postMessage({
        type: 'done',
        text: full,
        cached: false,
        model: isFree
          ? `${effectiveEngine === 'google-free' ? 'Google Free' : 'Microsoft Free'}${fallbackUsed ? ' (Auto)' : ''}`
          : profile.model
      });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      try {
        port.postMessage({ type: 'error', error: err?.message || 'Request failed' });
      } catch {
        // port already closed
      }
    }
  });
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    try {
      if (msg.action === 'translate_batch') {
        await ensureCacheReady();
        const settings = await getSettings();
        const profile = getActiveProfile(settings, msg.profileId);
        const texts = Array.isArray(msg.texts) ? msg.texts : [];
        const sourceLang = msg.sourceLang || settings.sourceLang;
        const targetLang = msg.targetLang || settings.targetLang;
        const style = msg.style || settings.style;

        let engine = msg.engine || settings.pageEngine || 'microsoft-free';
        if (engine === 'chrome-builtin') engine = 'microsoft-free';
        if (engine === 'llm' && !msg.forceLlm && !profileHasKeyOrLocal(profile)) {
          engine = 'microsoft-free';
        }
        const isFree = engine === 'microsoft-free' || engine === 'google-free';

        const results = new Array(texts.length).fill('');
        const uncachedIndices = [];
        const uncachedTexts = [];
        let cacheHitCount = 0;

        texts.forEach((tText, i) => {
          const clean = (tText || '').trim();
          if (!clean) return;
          const key = makeCacheKey({
            text: clean,
            targetLang,
            style: isFree ? 'free' : style,
            model: isFree ? engine : profile.model,
            apiType: isFree ? engine : profile.apiType
          });
          if (settings.enableCache && !msg.bypassCache) {
            const hit = cache.get(key);
            if (hit) {
              results[i] = hit;
              cacheHitCount++;
              return;
            }
          }
          uncachedIndices.push(i);
          uncachedTexts.push(clean);
        });

        if (uncachedTexts.length > 0) {
          let translatedList;
          if (isFree) {
            translatedList = await translateWithFreeEngine(engine, uncachedTexts, {
              sourceLang,
              targetLang
            });
          } else if (uncachedTexts.length === 1) {
            const prompt = buildSinglePrompt({
              text: uncachedTexts[0],
              sourceLang,
              targetLang,
              style,
              customSystemPrompt: settings.customSystemPrompt
            });
            const single = await completeTranslation(profile, prompt);
            translatedList = [single];
          } else {
            const prompt = buildBatchPrompt({
              texts: uncachedTexts,
              sourceLang,
              targetLang,
              style,
              customSystemPrompt: settings.customSystemPrompt
            });
            const raw = await completeTranslation(profile, prompt);
            translatedList = parseBatchResponse(raw, uncachedTexts.length);
          }

          let charSum = 0;
          uncachedIndices.forEach((origIdx, idx) => {
            const tr = translatedList[idx] || '';
            results[origIdx] = tr;
            charSum += uncachedTexts[idx].length;
            if (settings.enableCache && tr) {
              const key = makeCacheKey({
                text: uncachedTexts[idx],
                targetLang,
                style: isFree ? 'free' : style,
                model: isFree ? engine : profile.model,
                apiType: isFree ? engine : profile.apiType
              });
              cache.set(key, tr);
            }
          });
          scheduleCachePersist();
          recordStats({ chars: charSum, cached: false, count: uncachedTexts.length }).catch(() => {});
        }

        if (cacheHitCount > 0) {
          recordStats({ chars: 0, cached: true, count: cacheHitCount }).catch(() => {});
        }

        sendResponse({ ok: true, translations: results, engineUsed: engine });
        return;
      }

      if (msg.action === 'test_connection') {
        const res = await testProfileConnection(msg.profile);
        sendResponse(res);
        return;
      }

      if (msg.action === 'fetch_models') {
        const models = await fetchAvailableModels(msg.profile);
        sendResponse({ ok: true, models });
        return;
      }

      if (msg.action === 'refresh_menus') {
        await setupContextMenus();
        sendResponse({ ok: true });
        return;
      }

      if (msg.action === 'get_settings') {
        const settings = await getSettings();
        sendResponse({
          ok: true,
          settings,
          i18n: buildContentStrings(settings.uiLang)
        });
        return;
      }

      if (msg.action === 'get_stats') {
        await ensureCacheReady();
        const stats = await getStats();
        sendResponse({ ok: true, stats, cacheSize: cache.size });
        return;
      }

      if (msg.action === 'clear_cache') {
        cache.clear();
        await clearCacheStorage();
        sendResponse({ ok: true });
        return;
      }

      if (msg.action === 'open_options') {
        chrome.runtime.openOptionsPage();
        sendResponse({ ok: true });
        return;
      }

      sendResponse({ ok: false, error: 'Unknown action' });
    } catch (err) {
      sendResponse({ ok: false, error: err?.message || 'Operation failed' });
    }
  })();
  return true;
});
