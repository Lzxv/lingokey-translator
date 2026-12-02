/**
 * Unified LLM API adapter supporting:
 * - openai (OpenAI, DeepSeek, OpenRouter, SiliconFlow, Ollama, Groq, custom OpenAI-compatible)
 * - anthropic (Claude Messages API)
 * - gemini (Google Gemini generateContent / streamGenerateContent API)
 */

export function normalizeBaseUrl(url) {
  return (url || '').trim().replace(/\/+$/, '');
}

export function parseCustomHeaders(raw) {
  const headers = {};
  if (!raw || typeof raw !== 'string') return headers;
  const trimmed = raw.trim();
  if (!trimmed) return headers;

  // Support JSON format or Key: Value lines
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      for (const [k, v] of Object.entries(parsed)) {
        if (k && v !== undefined && v !== null) headers[String(k)] = String(v);
      }
      return headers;
    } catch {
      // fall through to line parser
    }
  }

  for (const line of trimmed.split('\n')) {
    const idx = line.indexOf(':');
    if (idx > 0) {
      const key = line.slice(0, idx).trim();
      const val = line.slice(idx + 1).trim();
      if (key && val) headers[key] = val;
    }
  }
  return headers;
}

export function buildProviderRequest(profile, { system, user, stream = false }) {
  const apiType = profile.apiType || 'openai';
  const baseUrl = normalizeBaseUrl(profile.baseUrl);
  const model = (profile.model || '').trim();
  const apiKey = (profile.apiKey || '').trim();
  const temperature = typeof profile.temperature === 'number' ? profile.temperature : 0.2;
  const extraHeaders = parseCustomHeaders(profile.customHeaders);

  if (!baseUrl) throw new Error('请先在设置中填写 API Base URL');
  if (!model) throw new Error('请先在设置中填写模型名称 (Model)');

  if (apiType === 'anthropic') {
    if (!apiKey) throw new Error('Anthropic API 需要填写 API Key');
    const endpoint = baseUrl.endsWith('/messages') ? baseUrl : `${baseUrl}/messages`;
    return {
      url: endpoint,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
          ...extraHeaders
        },
        body: JSON.stringify({
          model,
          max_tokens: 4096,
          temperature,
          system,
          stream,
          messages: [{ role: 'user', content: user }]
        })
      }
    };
  }

  if (apiType === 'gemini') {
    if (!apiKey) throw new Error('Google Gemini API 需要填写 API Key');
    const action = stream ? 'streamGenerateContent?alt=sse' : 'generateContent';
    const endpoint = `${baseUrl}/models/${encodeURIComponent(model)}:${action}`;
    return {
      url: endpoint,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
          ...extraHeaders
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: system }]
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: user }]
            }
          ],
          generationConfig: {
            temperature
          }
        })
      }
    };
  }

  // Default: OpenAI-compatible
  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl}/chat/completions`;
  const headers = {
    'Content-Type': 'application/json',
    ...extraHeaders
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  return {
    url: endpoint,
    init: {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        temperature,
        stream,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user }
        ]
      })
    }
  };
}

export function extractNonStreamText(apiType, json) {
  if (!json) return '';
  if (apiType === 'anthropic') {
    const blocks = Array.isArray(json.content) ? json.content : [];
    return blocks
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('');
  }
  if (apiType === 'gemini') {
    const parts = json.candidates?.[0]?.content?.parts || [];
    return parts.map((p) => p.text || '').join('');
  }
  return json.choices?.[0]?.message?.content || '';
}

export function extractStreamDelta(apiType, payloadStr) {
  if (!payloadStr || payloadStr === '[DONE]') return null;
  let data;
  try {
    data = JSON.parse(payloadStr);
  } catch {
    return null;
  }

  if (apiType === 'anthropic') {
    if (data.type === 'content_block_delta' && data.delta?.type === 'text_delta') {
      return data.delta.text || '';
    }
    return '';
  }

  if (apiType === 'gemini') {
    const parts = data.candidates?.[0]?.content?.parts || [];
    return parts.map((p) => p.text || '').join('');
  }

  // OpenAI-compatible
  return data.choices?.[0]?.delta?.content || '';
}

async function formatHttpError(response) {
  let detail = '';
  try {
    const text = await response.text();
    try {
      const json = JSON.parse(text);
      detail = json.error?.message || json.message || text;
    } catch {
      detail = text;
    }
  } catch {
    detail = response.statusText;
  }
  const snippet = String(detail || '').slice(0, 260);
  return new Error(`API 请求失败 (${response.status}): ${snippet}`);
}

export async function completeTranslation(profile, prompt, { signal, fetchImpl = fetch } = {}) {
  const { url, init } = buildProviderRequest(profile, { ...prompt, stream: false });
  const response = await fetchImpl(url, { ...init, signal });
  if (!response.ok) {
    throw await formatHttpError(response);
  }
  const json = await response.json();
  return extractNonStreamText(profile.apiType || 'openai', json).trim();
}

export async function streamTranslation(profile, prompt, onDelta, { signal, fetchImpl = fetch } = {}) {
  const apiType = profile.apiType || 'openai';
  const { url, init } = buildProviderRequest(profile, { ...prompt, stream: true });
  const response = await fetchImpl(url, { ...init, signal });
  if (!response.ok) {
    throw await formatHttpError(response);
  }

  if (!response.body) {
    const json = await response.json();
    const full = extractNonStreamText(apiType, json).trim();
    if (full) onDelta(full);
    return full;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      const delta = extractStreamDelta(apiType, payload);
      if (delta) {
        fullText += delta;
        onDelta(delta);
      }
    }
  }

  if (buffer.trim().startsWith('data:')) {
    const payload = buffer.trim().slice(5).trim();
    const delta = extractStreamDelta(apiType, payload);
    if (delta) {
      fullText += delta;
      onDelta(delta);
    }
  }

  return fullText.trim();
}

export async function testProfileConnection(profile, { fetchImpl = fetch } = {}) {
  const start = Date.now();
  const text = await completeTranslation(
    profile,
    {
      system: 'You are a helpful assistant. Reply with only the word OK.',
      user: 'Ping'
    },
    { fetchImpl }
  );
  return {
    ok: true,
    latencyMs: Date.now() - start,
    reply: text.slice(0, 60)
  };
}

export async function fetchAvailableModels(profile, { fetchImpl = fetch } = {}) {
  const apiType = profile.apiType || 'openai';
  const baseUrl = normalizeBaseUrl(profile.baseUrl);
  const apiKey = (profile.apiKey || '').trim();
  const extraHeaders = parseCustomHeaders(profile.customHeaders);

  if (!baseUrl) throw new Error('API Base URL is required');

  let url;
  const headers = { ...extraHeaders };

  if (apiType === 'anthropic') {
    if (!apiKey) throw new Error('API Key is required for Anthropic');
    url = `${baseUrl.replace(/\/messages$/, '')}/models`;
    headers['x-api-key'] = apiKey;
    headers['anthropic-version'] = '2023-06-01';
    headers['anthropic-dangerous-direct-browser-access'] = 'true';
  } else if (apiType === 'gemini') {
    if (!apiKey) throw new Error('API Key is required for Gemini');
    url = `${baseUrl}/models?pageSize=100`;
    headers['x-goog-api-key'] = apiKey;
  } else {
    url = `${baseUrl.replace(/\/chat\/completions$/, '')}/models`;
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  }

  const response = await fetchImpl(url, { method: 'GET', headers });
  if (!response.ok) {
    throw await formatHttpError(response);
  }
  const json = await response.json();

  let ids = [];
  if (apiType === 'gemini') {
    ids = (json.models || [])
      .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter(Boolean);
  } else {
    ids = (json.data || []).map((m) => String(m.id || '')).filter(Boolean);
  }

  return Array.from(new Set(ids)).sort();
}
