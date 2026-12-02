import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBatchPrompt, buildSinglePrompt, parseBatchResponse } from '../src/shared/prompts.js';

test('buildSinglePrompt respects customSystemPrompt and target language', () => {
  const p1 = buildSinglePrompt({ text: 'Hello', targetLang: 'zh-CN', style: 'technical' });
  assert.match(p1.system, /Simplified Chinese/);
  assert.equal(p1.user, 'Hello');

  const p2 = buildSinglePrompt({ text: 'Hello', customSystemPrompt: 'My custom prompt' });
  assert.equal(p2.system, 'My custom prompt');
});

test('buildBatchPrompt and parseBatchResponse roundtrip', () => {
  const texts = ['First paragraph.', 'Second paragraph.', 'Third paragraph.'];
  const prompt = buildBatchPrompt({ texts, targetLang: 'zh-CN' });
  assert.match(prompt.user, /<<<LK_SEG_0>>>/);
  assert.match(prompt.user, /<<<LK_SEG_2>>>/);

  const mockOutput = [
    '<<<LK_SEG_0>>>',
    '第一段。',
    '<<<LK_SEG_1>>>',
    '第二段。',
    '<<<LK_SEG_2>>>',
    '第三段。'
  ].join('\n');

  assert.deepEqual(parseBatchResponse(mockOutput, 3), ['第一段。', '第二段。', '第三段。']);
});
