(() => {
  if (window.__lingokeyInjected) return;
  window.__lingokeyInjected = true;

  const SHADOW_HOST_ID = 'lingokey-shadow-host';
  const BLOCK_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, blockquote, figcaption, td, th, dt, dd';
  const SKIP_ANCESTOR_SELECTOR = 'script, style, noscript, code, pre, kbd, samp, svg, canvas, math, nav, footer, button, input, textarea, select, [contenteditable="true"], .lingokey-bilingual-block';

  let shadowRoot = null;
  let triggerBtn = null;
  let cardEl = null;
  let toastEl = null;
  let currentPort = null;
  let currentSelectionText = '';
  let lastSelectionRect = null;
  let cachedSettings = null;
  let ui = {
    triggerIcon: 'T',
    triggerTitle: 'Translate with LingoKey',
    connecting: 'Connecting...',
    generating: 'Generating...',
    done: 'Done',
    doneCached: 'Done (cached)',
    requestFailed: 'Failed',
    retry: 'Retry',
    copy: 'Copy',
    copied: 'Copied',
    close: 'Close',
    openSettingsBtn: 'Configure LLM API',
    noBlocksFound: 'No translatable text blocks found on this page',
    pageTranslating: 'Translating ({done}/{total})...',
    pagePaused: 'Page translation paused',
    pageHidden: 'Bilingual translations hidden',
    pageRestored: 'Bilingual translations restored',
    pageDone: 'Translated {total} blocks',
    pageDonePartial: 'Done (some errors: {error})',
    hidePage: 'Hide Translations',
    showPage: 'Show Translations',
    refineWithLlm: 'Refine with LLM',
    refiningWithLlm: 'Refining with AI...',
    refinedBadge: 'AI'
  };
  let pageState = 'idle';
  let pageAbortToken = 0;

  function fmt(template, vars = {}) {
    let s = template || '';
    for (const [k, v] of Object.entries(vars)) {
      s = s.replaceAll(`{${k}}`, String(v));
    }
    return s;
  }

  async function fetchSettings() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'get_settings' }, (res) => {
        if (chrome.runtime.lastError || !res?.ok) {
          resolve(null);
          return;
        }
        cachedSettings = res.settings;
        if (res.i18n) {
          ui = { ...ui, ...res.i18n };
          syncShadowLabels();
        }
        resolve(res.settings);
      });
    });
  }

  function syncShadowLabels() {
    if (!shadowRoot) return;
    if (triggerBtn) {
      triggerBtn.textContent = ui.triggerIcon;
      triggerBtn.title = ui.triggerTitle;
    }
    if (cardEl) {
      cardEl.querySelector('#lk-close').title = ui.close;
      cardEl.querySelector('#lk-retry').textContent = ui.retry;
      cardEl.querySelector('#lk-copy').textContent = ui.copy;
    }
  }

  function isExcludedDomain(settings) {
    if (!settings?.excludedDomains?.length) return false;
    const host = window.location.hostname;
    return settings.excludedDomains.some((d) => {
      const clean = String(d || '').trim().toLowerCase();
      return clean && (host === clean || host.endsWith(`.${clean}`));
    });
  }

  function ensureShadowUI() {
    if (shadowRoot) return shadowRoot;
    const host = document.createElement('div');
    host.id = SHADOW_HOST_ID;
    host.style.cssText = 'position:fixed;top:0;left:0;z-index:2147483647;pointer-events:none;';
    document.documentElement.appendChild(host);
    shadowRoot = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif; }
      .lk-trigger {
        position: fixed;
        pointer-events: auto;
        width: 30px;
        height: 30px;
        border-radius: 9px;
        border: 1px solid rgba(79, 70, 229, 0.25);
        background: #ffffff;
        color: #4f46e5;
        box-shadow: 0 6px 18px rgba(15, 23, 42, 0.16);
        cursor: pointer;
        display: none;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        font-weight: 700;
        transition: transform 0.12s ease, background 0.12s ease;
      }
      .lk-trigger:hover { transform: scale(1.08); background: #4f46e5; color: #ffffff; }
      .lk-card {
        position: fixed;
        pointer-events: auto;
        width: 380px;
        max-width: calc(100vw - 24px);
        max-height: 440px;
        background: #ffffff;
        color: #0f172a;
        border: 1px solid rgba(15, 23, 42, 0.12);
        border-radius: 14px;
        box-shadow: 0 18px 42px rgba(15, 23, 42, 0.22);
        display: none;
        flex-direction: column;
        overflow: hidden;
      }
      @media (prefers-color-scheme: dark) {
        .lk-trigger { background: #1e293b; color: #818cf8; border-color: rgba(129, 140, 248, 0.35); }
        .lk-card { background: #0f172a; color: #f1f5f9; border-color: rgba(148, 163, 184, 0.22); }
        .lk-header { border-bottom-color: rgba(148, 163, 184, 0.18) !important; background: #1e293b !important; }
        .lk-source { background: #1e293b !important; color: #94a3b8 !important; }
        .lk-footer { border-top-color: rgba(148, 163, 184, 0.18) !important; }
        .lk-btn { background: #1e293b !important; color: #e2e8f0 !important; border-color: rgba(148, 163, 184, 0.25) !important; }
        .lk-btn:hover { background: #334155 !important; }
      }
      .lk-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 14px;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
        font-size: 13px;
        font-weight: 600;
      }
      .lk-brand { display: flex; align-items: center; gap: 6px; color: #4f46e5; }
      .lk-meta { font-size: 11px; font-weight: 500; color: #64748b; }
      .lk-close {
        border: none;
        background: transparent;
        color: #64748b;
        cursor: pointer;
        font-size: 18px;
        line-height: 1;
        padding: 2px 6px;
        border-radius: 6px;
      }
      .lk-close:hover { background: rgba(100, 116, 139, 0.15); color: #0f172a; }
      .lk-body {
        padding: 12px 14px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .lk-source {
        font-size: 12px;
        color: #475569;
        background: #f1f5f9;
        padding: 8px 10px;
        border-radius: 8px;
        max-height: 76px;
        overflow-y: auto;
        line-height: 1.5;
        white-space: pre-wrap;
      }
      .lk-result {
        font-size: 14px;
        line-height: 1.65;
        white-space: pre-wrap;
        word-break: break-word;
        min-height: 36px;
      }
      .lk-error {
        color: #dc2626;
        font-size: 13px;
        line-height: 1.5;
      }
      .lk-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 14px;
        border-top: 1px solid #e2e8f0;
        gap: 8px;
      }
      .lk-actions { display: flex; gap: 6px; }
      .lk-btn {
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #334155;
        border-radius: 7px;
        padding: 4px 10px;
        font-size: 12px;
        cursor: pointer;
        transition: background 0.12s ease;
      }
      .lk-btn:hover { background: #f1f5f9; }
      .lk-btn-primary {
        background: #4f46e5 !important;
        color: #ffffff !important;
        border-color: #4f46e5 !important;
      }
      .lk-toast {
        position: fixed;
        right: 18px;
        bottom: 18px;
        pointer-events: auto;
        background: #0f172a;
        color: #f8fafc;
        padding: 10px 14px;
        border-radius: 10px;
        font-size: 13px;
        box-shadow: 0 10px 26px rgba(15, 23, 42, 0.26);
        display: none;
        align-items: center;
        gap: 10px;
      }
      .lk-toast-btn {
        border: none;
        background: rgba(255, 255, 255, 0.16);
        color: #ffffff;
        padding: 3px 8px;
        border-radius: 6px;
        font-size: 12px;
        cursor: pointer;
      }
    `;
    shadowRoot.appendChild(style);

    triggerBtn = document.createElement('button');
    triggerBtn.className = 'lk-trigger';
    triggerBtn.title = ui.triggerTitle;
    triggerBtn.textContent = ui.triggerIcon;
    triggerBtn.addEventListener('mousedown', (e) => e.preventDefault());
    triggerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      hideTrigger();
      openTranslationCard(currentSelectionText, lastSelectionRect);
    });
    shadowRoot.appendChild(triggerBtn);

    cardEl = document.createElement('div');
    cardEl.className = 'lk-card';
    cardEl.innerHTML = `
      <div class="lk-header">
        <div class="lk-brand">
          <span>LingoKey</span>
          <span class="lk-meta" id="lk-meta"></span>
        </div>
        <button class="lk-close" id="lk-close" title="${ui.close}">×</button>
      </div>
      <div class="lk-body">
        <div class="lk-source" id="lk-source"></div>
        <div class="lk-result" id="lk-result"></div>
      </div>
      <div class="lk-footer">
        <span class="lk-meta" id="lk-status">${ui.connecting}</span>
        <div class="lk-actions">
          <button class="lk-btn" id="lk-retry">${ui.retry}</button>
          <button class="lk-btn lk-btn-primary" id="lk-copy">${ui.copy}</button>
        </div>
      </div>
    `;
    cardEl.addEventListener('mousedown', (e) => e.stopPropagation());
    shadowRoot.appendChild(cardEl);

    cardEl.querySelector('#lk-close').addEventListener('click', closeCard);
    cardEl.querySelector('#lk-copy').addEventListener('click', async () => {
      const text = cardEl.querySelector('#lk-result').textContent || '';
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        const btn = cardEl.querySelector('#lk-copy');
        btn.textContent = ui.copied;
        setTimeout(() => { btn.textContent = ui.copy; }, 1200);
      } catch {
        // ignore
      }
    });
    cardEl.querySelector('#lk-retry').addEventListener('click', () => {
      if (currentSelectionText) {
        startStreamIntoCard(currentSelectionText, { bypassCache: true });
      }
    });

    toastEl = document.createElement('div');
    toastEl.className = 'lk-toast';
    toastEl.innerHTML = `<span id="lk-toast-msg"></span><button class="lk-toast-btn" id="lk-toast-toggle"></button>`;
    toastEl.querySelector('#lk-toast-toggle').addEventListener('click', () => {
      togglePageTranslation();
    });
    shadowRoot.appendChild(toastEl);

    return shadowRoot;
  }

  let toastTimer = null;
  function showToast(message, { showToggle = false, duration = 3000 } = {}) {
    ensureShadowUI();
    toastEl.querySelector('#lk-toast-msg').textContent = message;
    const toggleBtn = toastEl.querySelector('#lk-toast-toggle');
    toggleBtn.style.display = showToggle ? 'inline-block' : 'none';
    toggleBtn.textContent = pageState === 'hidden' ? ui.showPage : ui.hidePage;
    toastEl.style.display = 'flex';
    if (toastTimer) clearTimeout(toastTimer);
    if (duration > 0) {
      toastTimer = setTimeout(() => {
        toastEl.style.display = 'none';
      }, duration);
    }
  }

  function hideTrigger() {
    if (triggerBtn) triggerBtn.style.display = 'none';
  }

  function closeCard() {
    if (currentPort) {
      try { currentPort.disconnect(); } catch {}
      currentPort = null;
    }
    if (cardEl) cardEl.style.display = 'none';
  }

  function positionElementNearRect(el, rect, width, height) {
    const pad = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = rect ? rect.left : vw / 2 - width / 2;
    let top = rect ? rect.bottom + 10 : 80;

    if (left + width > vw - pad) left = Math.max(pad, vw - width - pad);
    if (left < pad) left = pad;
    if (top + height > vh - pad) {
      top = rect ? Math.max(pad, rect.top - height - 10) : pad;
    }
    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
  }

  async function openTranslationCard(text, rect) {
    await fetchSettings();
    ensureShadowUI();
    syncShadowLabels();
    currentSelectionText = text;
    cardEl.querySelector('#lk-source').textContent = text;
    cardEl.querySelector('#lk-result').textContent = '';
    cardEl.querySelector('#lk-result').className = 'lk-result';
    cardEl.querySelector('#lk-status').textContent = ui.connecting;
    cardEl.querySelector('#lk-meta').textContent = '';
    cardEl.style.display = 'flex';
    positionElementNearRect(cardEl, rect, 380, 260);
    startStreamIntoCard(text, { bypassCache: false });
  }

  function startStreamIntoCard(text, { bypassCache = false } = {}) {
    if (currentPort) {
      try { currentPort.disconnect(); } catch {}
    }
    const resultEl = cardEl.querySelector('#lk-result');
    const statusEl = cardEl.querySelector('#lk-status');
    const metaEl = cardEl.querySelector('#lk-meta');
    resultEl.className = 'lk-result';
    resultEl.textContent = '';
    statusEl.textContent = ui.generating;

    const port = chrome.runtime.connect({ name: 'lingokey-stream' });
    currentPort = port;

    port.onMessage.addListener((msg) => {
      if (msg.type === 'chunk') {
        resultEl.textContent += msg.delta;
      } else if (msg.type === 'done') {
        metaEl.textContent = msg.model || '';
        statusEl.textContent = msg.cached ? ui.doneCached : ui.done;
      } else if (msg.type === 'error') {
        resultEl.className = 'lk-error';
        resultEl.innerHTML = '';
        const errSpan = document.createElement('div');
        errSpan.textContent = msg.error;
        resultEl.appendChild(errSpan);
        if (/API Key|Base URL|401|403/i.test(msg.error)) {
          const linkBtn = document.createElement('button');
          linkBtn.className = 'lk-btn lk-btn-primary';
          linkBtn.style.marginTop = '8px';
          linkBtn.textContent = ui.openSettingsBtn;
          linkBtn.addEventListener('click', () => {
            chrome.runtime.sendMessage({ action: 'open_options' });
          });
          resultEl.appendChild(linkBtn);
        }
        statusEl.textContent = ui.requestFailed;
      }
    });

    port.postMessage({
      action: 'translate_stream',
      text,
      bypassCache
    });
  }

  document.addEventListener('mouseup', (e) => {
    if (e.target?.id === SHADOW_HOST_ID) return;
    setTimeout(async () => {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : '';
      if (!text || text.length < 2 || text.length > 5000) {
        hideTrigger();
        return;
      }
      const settings = cachedSettings || (await fetchSettings());
      if (!settings?.enableSelectionButton || isExcludedDomain(settings)) {
        hideTrigger();
        return;
      }
      if (sel.rangeCount === 0) return;
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) return;

      currentSelectionText = text;
      lastSelectionRect = rect;
      ensureShadowUI();
      syncShadowLabels();
      triggerBtn.style.display = 'flex';
      positionElementNearRect(triggerBtn, rect, 34, 34);
    }, 10);
  });

  document.addEventListener('mousedown', (e) => {
    if (e.target?.id === SHADOW_HOST_ID) return;
    hideTrigger();
    closeCard();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      hideTrigger();
      closeCard();
    }
  });

  function isElementVisible(el) {
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function extractTranslatableBlocks() {
    const candidates = Array.from(document.querySelectorAll(BLOCK_SELECTOR));
    const blocks = [];

    for (const el of candidates) {
      if (el.dataset.lingokeyDone === '1') continue;
      if (el.closest(SKIP_ANCESTOR_SELECTOR)) continue;
      if (el.querySelector('p, h1, h2, h3, h4, h5, h6, blockquote, li')) continue;
      if (!isElementVisible(el)) continue;

      const text = (el.innerText || '').replace(/\s+/g, ' ').trim();
      if (text.length < 6) continue;
      if (/^[\d\s.,:%$€¥£+\-*/=<>()[\]{}!?@#&_|\\/~`^'"]+$/.test(text)) continue;
      if (/^https?:\/\/\S+$/i.test(text)) continue;

      blocks.push({ el, text });
    }
    return blocks;
  }

  function createBatches(blocks, maxChars = 1100, maxItems = 6) {
    const batches = [];
    let current = [];
    let charCount = 0;

    for (const item of blocks) {
      if (
        current.length > 0 &&
        (current.length >= maxItems || charCount + item.text.length > maxChars)
      ) {
        batches.push(current);
        current = [];
        charCount = 0;
      }
      current.push(item);
      charCount += item.text.length;
    }
    if (current.length > 0) batches.push(current);
    return batches;
  }

  function setExistingBilingualVisible(visible) {
    document.querySelectorAll('.lingokey-bilingual-block').forEach((node) => {
      node.style.display = visible ? 'block' : 'none';
    });
  }

  function attachRefineButton(holder, sourceText) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lingokey-refine-btn';
    btn.title = ui.refineWithLlm;
    btn.textContent = '✨';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      btn.disabled = true;
      btn.textContent = '...';
      const textNode = holder.querySelector('.lingokey-tr-text');
      const prevText = textNode ? textNode.textContent : holder.textContent;
      if (textNode) textNode.textContent = ui.refiningWithLlm;

      const port = chrome.runtime.connect({ name: 'lingokey-stream' });
      let acc = '';
      port.onMessage.addListener((msg) => {
        if (msg.type === 'chunk') {
          acc += msg.delta;
          if (textNode) textNode.textContent = acc;
        } else if (msg.type === 'done') {
          if (textNode) textNode.textContent = msg.text || acc;
          btn.remove();
          const badge = document.createElement('span');
          badge.className = 'lingokey-ai-badge';
          badge.textContent = `✨ ${ui.refinedBadge}`;
          holder.appendChild(badge);
          try { port.disconnect(); } catch {}
        } else if (msg.type === 'error') {
          if (textNode) textNode.textContent = prevText;
          btn.disabled = false;
          btn.textContent = '✨';
          showToast(msg.error, { duration: 3500 });
          try { port.disconnect(); } catch {}
        }
      });
      port.postMessage({
        action: 'translate_stream',
        text: sourceText,
        engine: 'llm',
        forceLlm: true,
        bypassCache: true
      });
    });
    holder.appendChild(btn);
  }

  async function tryChromeBuiltinTranslator(targetLang) {
    try {
      const api = globalThis.Translator || window.Translator;
      if (!api || typeof api.create !== 'function') return null;
      const srcLang = (document.documentElement.lang || 'en').split('-')[0] || 'en';
      const tgt = targetLang || 'zh-CN';
      if (srcLang.toLowerCase() === tgt.split('-')[0].toLowerCase()) return null;
      if (typeof api.availability === 'function') {
        const status = await api.availability({ sourceLanguage: srcLang, targetLanguage: tgt });
        if (status === 'unavailable') return null;
      }
      return await api.create({ sourceLanguage: srcLang, targetLanguage: tgt });
    } catch {
      return null;
    }
  }

  function renderTranslatedHolder(holder, sourceText, translatedText, usedFreeEngine) {
    holder.innerHTML = '';
    const span = document.createElement('span');
    span.className = 'lingokey-tr-text';
    span.textContent = translatedText;
    holder.appendChild(span);
    if (usedFreeEngine) {
      attachRefineButton(holder, sourceText);
    }
  }

  async function togglePageTranslation() {
    const settings = await fetchSettings();

    if (pageState === 'translating') {
      pageAbortToken++;
      pageState = 'translated';
      showToast(ui.pagePaused, { showToggle: true, duration: 2500 });
      return { state: pageState };
    }

    if (pageState === 'translated') {
      setExistingBilingualVisible(false);
      pageState = 'hidden';
      showToast(ui.pageHidden, { showToggle: true, duration: 2200 });
      return { state: pageState };
    }

    if (pageState === 'hidden') {
      setExistingBilingualVisible(true);
      pageState = 'translated';
      showToast(ui.pageRestored, { showToggle: true, duration: 2200 });
      return { state: pageState };
    }

    const blocks = extractTranslatableBlocks();
    if (blocks.length === 0) {
      showToast(ui.noBlocksFound, { duration: 2500 });
      return { state: 'idle' };
    }

    const styleClass = `lingokey-style-${settings?.bilingualStyle || 'subtle'}`;
    const concurrency = Math.max(1, Math.min(6, Number(settings?.concurrency) || 3));
    const pageEngine = settings?.pageEngine || 'microsoft-free';
    const token = ++pageAbortToken;
    pageState = 'translating';

    const placeholders = blocks.map(({ el }) => {
      el.dataset.lingokeyDone = '1';
      const holder = document.createElement('span');
      holder.className = `lingokey-bilingual-block ${styleClass}`;
      holder.innerHTML = '<span class="lingokey-bilingual-loading"></span>';
      el.appendChild(holder);
      return holder;
    });

    // Try Chrome built-in on-device Translator API if selected
    let builtinTranslator = null;
    if (pageEngine === 'chrome-builtin') {
      builtinTranslator = await tryChromeBuiltinTranslator(settings?.targetLang || 'zh-CN');
    }

    const batches = createBatches(blocks);
    let completedBlocks = 0;
    let cursor = 0;
    let firstError = null;

    showToast(fmt(ui.pageTranslating, { done: 0, total: blocks.length }), { duration: 0 });

    async function worker() {
      while (cursor < batches.length) {
        if (token !== pageAbortToken) return;
        const batchIdx = cursor++;
        const batch = batches[batchIdx];
        const startOffset = batches
          .slice(0, batchIdx)
          .reduce((acc, b) => acc + b.length, 0);

        let res;
        if (builtinTranslator) {
          try {
            const translations = [];
            for (const b of batch) {
              translations.push(await builtinTranslator.translate(b.text));
            }
            res = { ok: true, translations, engineUsed: 'chrome-builtin' };
          } catch {
            // Fall back to background worker (microsoft-free)
            res = await new Promise((resolve) => {
              chrome.runtime.sendMessage(
                { action: 'translate_batch', texts: batch.map((b) => b.text), engine: 'microsoft-free' },
                (response) => resolve(response || { ok: false, error: 'No response' })
              );
            });
          }
        } else {
          res = await new Promise((resolve) => {
            chrome.runtime.sendMessage(
              { action: 'translate_batch', texts: batch.map((b) => b.text), engine: pageEngine },
              (response) => {
                if (chrome.runtime.lastError) {
                  resolve({ ok: false, error: chrome.runtime.lastError.message });
                } else {
                  resolve(response || { ok: false, error: 'No response' });
                }
              }
            );
          });
        }

        if (token !== pageAbortToken) return;

        const usedFree = res.engineUsed !== 'llm';
        if (res.ok && Array.isArray(res.translations)) {
          batch.forEach((b, i) => {
            const holder = placeholders[startOffset + i];
            const translated = res.translations[i];
            if (translated) {
              renderTranslatedHolder(holder, b.text, translated, usedFree);
            } else {
              holder.remove();
            }
          });
        } else {
          if (!firstError) firstError = res.error || ui.requestFailed;
          batch.forEach((_, i) => {
            const holder = placeholders[startOffset + i];
            holder.className = 'lingokey-bilingual-block lingokey-bilingual-error';
            holder.textContent = `[${ui.requestFailed}: ${res.error || 'Error'}]`;
          });
        }

        completedBlocks += batch.length;
        showToast(fmt(ui.pageTranslating, { done: completedBlocks, total: blocks.length }), { duration: 0 });
      }
    }

    await Promise.all(Array.from({ length: Math.min(concurrency, batches.length) }, () => worker()));

    if (token === pageAbortToken) {
      pageState = 'translated';
      if (firstError) {
        showToast(fmt(ui.pageDonePartial, { error: firstError.slice(0, 40) }), { showToggle: true, duration: 4000 });
      } else {
        showToast(fmt(ui.pageDone, { total: blocks.length }), { showToggle: true, duration: 3000 });
      }
    }
    return { state: pageState };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === 'toggle_page_translate') {
      togglePageTranslation().then((res) => sendResponse({ ok: true, ...res }));
      return true;
    }
    if (msg.action === 'get_page_state') {
      sendResponse({ ok: true, state: pageState });
      return false;
    }
    if (msg.action === 'trigger_selection_translate') {
      const sel = window.getSelection();
      const text = (msg.text || (sel ? sel.toString() : '')).trim();
      if (text) {
        const rect = sel && sel.rangeCount > 0 ? sel.getRangeAt(0).getBoundingClientRect() : null;
        openTranslationCard(text, rect);
      }
      sendResponse({ ok: true });
      return false;
    }
  });
})();
