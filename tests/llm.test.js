import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildProviderRequest,
  completeTranslation,
  extractNonStreamText,
  extractStreamDelta,
  fetchAvailableModels,
  parseCustomHeaders,
  streamTranslation,
  translateWithDeepL
} from '../src/shared/llm.js';

test('parseCustomHeaders supports JSON and key-value lines', () => {
  assert.deepEqual(parseCustomHeaders('{"X-Test": "123"}'), { 'X-Test': '123' });
  assert.deepEqual(parseCustomHeaders('HTTP-Referer: https://example.com\nX-Title: LingoKey'), {
    'HTTP-Referer': 'https://example.com',
    'X-Title': 'LingoKey'
  });
});

test('buildProviderRequest builds OpenAI, Anthropic, and Gemini requests', () => {
  const openaiReq = buildProviderRequest(
    {
      apiType: 'openai',
      baseUrl: 'https://api.deepseek.com/v1/',
      apiKey: 'sk-test',
      model: 'deepseek-chat',
      temperature: 0.1
    },
    { system: 'sys', user: 'hello', stream: true }
  );
  assert.equal(openaiReq.url, 'https://api.deepseek.com/v1/chat/completions');
  assert.equal(openaiReq.init.headers.Authorization, 'Bearer sk-test');
  assert.equal(JSON.parse(openaiReq.init.body).stream, true);

  const claudeReq = buildProviderRequest(
    {
      apiType: 'anthropic',
      baseUrl: 'https://api.anthropic.com/v1',
      apiKey: 'sk-ant',
      model: 'claude-3-5-haiku-latest'
    },
    { system: 'sys', user: 'hello', stream: false }
  );
  assert.equal(claudeReq.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(claudeReq.init.headers['x-api-key'], 'sk-ant');

  const geminiReq = buildProviderRequest(
    {
      apiType: 'gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiKey: 'gem-key',
      model: 'gemini-2.5-flash'
    },
    { system: 'sys', user: 'hello', stream: true }
  );
  assert.equal(
    geminiReq.url,
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse'
  );
  assert.equal(geminiReq.init.headers['x-goog-api-key'], 'gem-key');
});

test('extractNonStreamText and extractStreamDelta work across providers', () => {
  assert.equal(
    extractNonStreamText('openai', { choices: [{ message: { content: '你好' } }] }),
    '你好'
  );
  assert.equal(
    extractNonStreamText('anthropic', { content: [{ type: 'text', text: '世界' }] }),
    '世界'
  );
  assert.equal(
    extractNonStreamText('gemini', { candidates: [{ content: { parts: [{ text: '嗨' }] } }] }),
    '嗨'
  );

  assert.equal(
    extractStreamDelta('openai', JSON.stringify({ choices: [{ delta: { content: 'A' } }] })),
    'A'
  );
  assert.equal(
    extractStreamDelta(
      'anthropic',
      JSON.stringify({ type: 'content_block_delta', delta: { type: 'text_delta', text: 'B' } })
    ),
    'B'
  );
  assert.equal(
    extractStreamDelta(
      'gemini',
      JSON.stringify({ candidates: [{ content: { parts: [{ text: 'C' }] } }] })
    ),
    'C'
  );
});

test('streamTranslation parses SSE chunks end-to-end', async () => {
  const sseChunks = [
    'data: {"choices":[{"delta":{"content":"你"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":"好"}}]}\n\n',
    'data: [DONE]\n\n'
  ];
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const c of sseChunks) controller.enqueue(encoder.encode(c));
      controller.close();
    }
  });

  const fakeFetch = async () => new Response(stream, { status: 200 });
  const received = [];
  const full = await streamTranslation(
    { apiType: 'openai', baseUrl: 'https://api.openai.com/v1', apiKey: 'sk-1', model: 'gpt-4o-mini' },
    { system: 'sys', user: 'hi' },
    (delta) => received.push(delta),
    { fetchImpl: fakeFetch }
  );

  assert.deepEqual(received, ['你', '好']);
  assert.equal(full, '你好');
});

test('completeTranslation surfaces HTTP error details', async () => {
  const fakeFetch = async () =>
    new Response(JSON.stringify({ error: { message: 'Invalid API key' } }), { status: 401 });

  await assert.rejects(
    () =>
      completeTranslation(
        { apiType: 'openai', baseUrl: 'https://api.openai.com/v1', apiKey: 'bad', model: 'gpt-5-mini' },
        { system: 'sys', user: 'hi' },
        { fetchImpl: fakeFetch }
      ),
    /401.*Invalid API key/
  );
});

test('fetchAvailableModels parses OpenAI and Gemini responses', async () => {
  const openaiModels = await fetchAvailableModels(
    { apiType: 'openai', baseUrl: 'https://api.openai.com/v1', apiKey: 'sk-1' },
    {
      fetchImpl: async () =>
        new Response(JSON.stringify({ data: [{ id: 'gpt-5' }, { id: 'gpt-5-mini' }] }), { status: 200 })
    }
  );
  assert.deepEqual(openaiModels, ['gpt-5', 'gpt-5-mini']);

  const geminiModels = await fetchAvailableModels(
    { apiType: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', apiKey: 'gk' },
    {
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            models: [
              { name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['generateContent'] },
              { name: 'models/embedding-001', supportedGenerationMethods: ['embedContent'] }
            ]
          }),
          { status: 200 }
        )
    }
  );
  assert.deepEqual(geminiModels, ['gemini-3.8-flash']);
});

test('translateWithDeepL sends official DeepL-Auth-Key batch request', async () => {
  const out = await translateWithDeepL(
    { apiType: 'deepl', baseUrl: 'https://api-free.deepl.com/v2', apiKey: 'dp-free-key' },
    ['Hello', 'World'],
    {
      targetLang: 'zh-CN',
      fetchImpl: async (url, init) => {
        assert.equal(url, 'https://api-free.deepl.com/v2/translate');
        assert.equal(init.headers.Authorization, 'DeepL-Auth-Key dp-free-key');
        const body = JSON.parse(init.body);
        assert.deepEqual(body.text, ['Hello', 'World']);
        assert.equal(body.target_lang, 'ZH-HANS');
        return new Response(
          JSON.stringify({ translations: [{ text: '你好' }, { text: '世界' }] }),
          { status: 200 }
        );
      }
    }
  );
  assert.deepEqual(out, ['你好', '世界']);
});
