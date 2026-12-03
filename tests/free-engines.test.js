import assert from 'node:assert/strict';
import test from 'node:test';
import {
  mapLangCode,
  resetMicrosoftTokenCache,
  translateWithGoogleFree,
  translateWithMicrosoftFree
} from '../src/shared/free-engines.js';

test('mapLangCode maps Chinese variants for Microsoft and Google', () => {
  assert.equal(mapLangCode('microsoft-free', 'zh-CN'), 'zh-Hans');
  assert.equal(mapLangCode('microsoft-free', 'zh-TW'), 'zh-Hant');
  assert.equal(mapLangCode('microsoft-free', 'auto'), '');
  assert.equal(mapLangCode('google-free', 'zh-CN'), 'zh-CN');
  assert.equal(mapLangCode('google-free', 'auto'), 'auto');
});

test('translateWithMicrosoftFree fetches token and translates batch', async () => {
  resetMicrosoftTokenCache();
  let callCount = 0;
  const fakeFetch = async (url, init) => {
    callCount++;
    if (url.includes('/translate/auth')) {
      return new Response('mock-jwt-token', { status: 200 });
    }
    assert.equal(init.headers.Authorization, 'Bearer mock-jwt-token');
    return new Response(
      JSON.stringify([
        { translations: [{ text: '你好' }] },
        { translations: [{ text: '世界' }] }
      ]),
      { status: 200 }
    );
  };

  const out = await translateWithMicrosoftFree(['Hello', 'World'], {
    targetLang: 'zh-CN',
    fetchImpl: fakeFetch
  });
  assert.deepEqual(out, ['你好', '世界']);
  assert.equal(callCount, 2);
});

test('translateWithGoogleFree parses gtx array response', async () => {
  const fakeFetch = async () =>
    new Response(
      JSON.stringify([
        [
          ['你好，', 'Hello, '],
          ['世界！', 'World!']
        ]
      ]),
      { status: 200 }
    );

  const out = await translateWithGoogleFree(['Hello, World!'], {
    targetLang: 'zh-CN',
    fetchImpl: fakeFetch
  });
  assert.deepEqual(out, ['你好，世界！']);
});
