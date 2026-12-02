import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getSupportedUiLangs, t } from '../src/shared/i18n.js';

test('i18n resolves variables and supports en, zh-CN, zh-TW, ja', () => {
  const langs = getSupportedUiLangs();
  assert.deepEqual(langs.sort(), ['en', 'ja', 'zh-CN', 'zh-TW']);
  assert.equal(t('testOk', 'en', { ms: 120 }), 'Connected · 120ms');
  assert.equal(t('testOk', 'zh-CN', { ms: 120 }), '连接成功 · 延迟 120ms');
  assert.equal(t('testOk', 'ja', { ms: 120 }), '接続成功 · 120ms');
});

test('Chrome _locales messages.json files are valid and have required keys', () => {
  const locales = ['en', 'zh_CN', 'zh_TW', 'ja'];
  const required = ['extName', 'extShortName', 'extDescription', 'cmdTogglePage', 'cmdTranslateSelection'];
  for (const loc of locales) {
    const file = path.resolve(process.cwd(), 'src/_locales', loc, 'messages.json');
    const json = JSON.parse(fs.readFileSync(file, 'utf-8'));
    for (const key of required) {
      assert.ok(json[key]?.message, `Missing ${key} in _locales/${loc}/messages.json`);
    }
  }
});
