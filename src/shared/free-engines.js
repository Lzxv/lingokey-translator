/**
 * Free / Zero-cost translation engines:
 * - microsoft-free: Edge/Bing free batch translation endpoint
 * - google-free: Google Translate public gtx endpoint
 * - chrome-builtin: Chrome / Edge On-Device Translator API (runs in page/window context)
 */

const MS_LANG_MAP = {
  auto: '',
  'zh-CN': 'zh-Hans',
  'zh-TW': 'zh-Hant',
  en: 'en',
  ja: 'ja',
  ko: 'ko',
  fr: 'fr',
  de: 'de',
  es: 'es',
  ru: 'ru'
};

const GOOGLE_LANG_MAP = {
  auto: 'auto',
  'zh-CN': 'zh-CN',
  'zh-TW': 'zh-TW',
  en: 'en',
  ja: 'ja',
  ko: 'ko',
  fr: 'fr',
  de: 'de',
  es: 'es',
  ru: 'ru'
};

let cachedMsToken = null;
let cachedMsTokenExp = 0;

export function mapLangCode(engine, code) {
  if (engine === 'microsoft-free') {
    return MS_LANG_MAP[code] ?? code;
  }
  return GOOGLE_LANG_MAP[code] ?? code;
}

async function getMicrosoftEdgeToken(fetchImpl = fetch) {
  const now = Date.now();
  if (cachedMsToken && now < cachedMsTokenExp - 30_000) {
    return cachedMsToken;
  }
  const res = await fetchImpl('https://edge.microsoft.com/translate/auth', { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Microsoft Translate auth failed (${res.status})`);
  }
  const token = (await res.text()).trim();
  if (!token) throw new Error('Microsoft Translate returned empty token');
  cachedMsToken = token;
  // Edge token is typically valid for ~10 minutes; cache for 8 minutes
  cachedMsTokenExp = now + 8 * 60 * 1000;
  return token;
}

export function resetMicrosoftTokenCache() {
  cachedMsToken = null;
  cachedMsTokenExp = 0;
}

export async function translateWithMicrosoftFree(
  texts,
  { sourceLang = 'auto', targetLang = 'zh-CN', fetchImpl = fetch, signal } = {}
) {
  if (!Array.isArray(texts) || texts.length === 0) return [];
  const token = await getMicrosoftEdgeToken(fetchImpl);
  const to = mapLangCode('microsoft-free', targetLang);
  const from = mapLangCode('microsoft-free', sourceLang);
  const params = new URLSearchParams({
    'api-version': '3.0',
    to
  });
  if (from) params.set('from', from);

  const url = `https://api-edge.cognitive.microsofttranslator.com/translate?${params.toString()}`;
  const body = JSON.stringify(texts.map((t) => ({ Text: String(t || '') })));

  const res = await fetchImpl(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body,
    signal
  });

  if (res.status === 401) {
    resetMicrosoftTokenCache();
  }
  if (!res.ok) {
    throw new Error(`Microsoft Free Translate failed (${res.status})`);
  }
  const json = await res.json();
  return texts.map((_, idx) => json?.[idx]?.translations?.[0]?.text || '');
}

export async function translateSingleWithGoogleFree(
  text,
  { sourceLang = 'auto', targetLang = 'zh-CN', fetchImpl = fetch, signal } = {}
) {
  const clean = String(text || '').trim();
  if (!clean) return '';
  const sl = mapLangCode('google-free', sourceLang) || 'auto';
  const tl = mapLangCode('google-free', targetLang) || 'zh-CN';
  const params = new URLSearchParams({
    client: 'gtx',
    sl,
    tl,
    dt: 't',
    q: clean
  });
  const url = `https://translate.googleapis.com/translate_a/single?${params.toString()}`;
  const res = await fetchImpl(url, { method: 'GET', signal });
  if (!res.ok) {
    throw new Error(`Google Free Translate failed (${res.status})`);
  }
  const json = await res.json();
  const segments = Array.isArray(json?.[0]) ? json[0] : [];
  return segments.map((seg) => (Array.isArray(seg) ? seg[0] || '' : '')).join('').trim();
}

export async function translateWithGoogleFree(
  texts,
  { sourceLang = 'auto', targetLang = 'zh-CN', fetchImpl = fetch, signal } = {}
) {
  if (!Array.isArray(texts) || texts.length === 0) return [];
  return Promise.all(
    texts.map((t) => translateSingleWithGoogleFree(t, { sourceLang, targetLang, fetchImpl, signal }))
  );
}

export async function translateWithFreeEngine(engine, texts, options = {}) {
  if (engine === 'google-free') {
    return translateWithGoogleFree(texts, options);
  }
  return translateWithMicrosoftFree(texts, options);
}
