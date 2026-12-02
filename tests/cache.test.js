import assert from 'node:assert/strict';
import test from 'node:test';
import { LRUCache, makeCacheKey } from '../src/shared/cache.js';

test('LRUCache evicts oldest entries and refreshes accessed items', () => {
  const cache = new LRUCache(2, 60_000);
  cache.set('a', '1');
  cache.set('b', '2');
  assert.equal(cache.get('a'), '1'); // 'a' becomes most recently used
  cache.set('c', '3'); // should evict 'b'

  assert.equal(cache.get('b'), null);
  assert.equal(cache.get('a'), '1');
  assert.equal(cache.get('c'), '3');
});

test('LRUCache serialize & hydrate roundtrip', () => {
  const cache = new LRUCache(10, 60_000);
  const key = makeCacheKey({
    text: 'Hello world',
    targetLang: 'zh-CN',
    style: 'natural',
    model: 'deepseek-chat',
    apiType: 'openai'
  });
  cache.set(key, '你好，世界');

  const restored = new LRUCache(10, 60_000);
  restored.hydrate(cache.serialize());
  assert.equal(restored.get(key), '你好，世界');
});
