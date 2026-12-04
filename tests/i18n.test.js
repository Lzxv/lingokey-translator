import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getSupportedUiLangs, t } from '../src/shared/i18n.js';

test('i18n resolves variables and supports all 8 UI languages', () => {
  const langs = getSupportedUiLangs();
  assert.deepEqual(langs.sort(), ['de', 'en', 'es', 'fr', 'ja', 'ru', 'zh-CN', 'zh-TW']);
  assert.equal(t('testOk', 'en', { ms: 120 }), 'Connected · 120ms');
  assert.equal(t('testOk', 'zh-CN', { ms: 120 }), '连接成功 · 延迟 120ms');
  assert.equal(t('testOk', 'de', { ms: 120 }), 'Verbunden · 120ms');
  assert.equal(t('testOk', 'es', { ms: 120 }), 'Conectado · 120ms');
  assert.equal(t('testOk', 'fr', { ms: 120 }), 'Connecté · 120ms');
  assert.equal(t('testOk', 'ru', { ms: 120 }), 'Успешно · 120мс');
});

test('Chrome _locales messages.json files are valid and have required keys for all 8 locales', () => {
  const locales = ['en', 'zh_CN', 'zh_TW', 'ja', 'de', 'es', 'fr', 'ru'];
  const required = ['extName', 'extShortName', 'extDescription', 'cmdTogglePage', 'cmdTranslateSelection'];
  for (const loc of locales) {
    const file = path.resolve(process.cwd(), 'src/_locales', loc, 'messages.json');
    const json = JSON.parse(fs.readFileSync(file, 'utf-8'));
    for (const key of required) {
      assert.ok(json[key]?.message, `Missing ${key} in _locales/${loc}/messages.json`);
    }
  }
});
