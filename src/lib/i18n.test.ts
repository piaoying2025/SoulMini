import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_DICTIONARIES,
  SUPPORTED_LOCALES,
  resolveLocale,
  translate,
  translateGenre,
  translateMonetization,
  translateDivergence,
} from './i18n';

test('all 10 Tier 1 and Tier 2 locales are registered', () => {
  assert.equal(SUPPORTED_LOCALES.length, 10);
  const codes = SUPPORTED_LOCALES.map((l) => l.code);
  assert.deepEqual(codes, ['zh-CN', 'en', 'zh-TW', 'ja', 'ko', 'vi', 'th', 'id', 'es', 'pt-BR']);
});

test('every locale dictionary has 100% key parity with zh-CN and non-empty strings', () => {
  const base = ALL_DICTIONARIES['zh-CN'];
  const baseKeys = Object.keys(base) as Array<keyof typeof base>;

  for (const meta of SUPPORTED_LOCALES) {
    const dict = ALL_DICTIONARIES[meta.code];
    assert.ok(dict, `Missing dictionary for ${meta.code}`);

    for (const key of baseKeys) {
      const val = dict[key];
      assert.ok(val !== undefined, `Missing key "${String(key)}" in locale ${meta.code}`);
      if (typeof val === 'string') {
        assert.ok(val.trim().length > 0, `Empty string for "${String(key)}" in locale ${meta.code}`);
      } else if (typeof val === 'object' && val !== null) {
        const baseSubKeys = Object.keys(base[key] as Record<string, string>);
        for (const subKey of baseSubKeys) {
          assert.ok(
            Boolean((val as Record<string, string>)[subKey]),
            `Missing nested enum "${String(key)}.${subKey}" in locale ${meta.code}`
          );
        }
      }
    }
  }
});

test('resolveLocale resolves regional BCP-47 tags and falls back safely', () => {
  assert.equal(resolveLocale('zh-HK'), 'zh-TW');
  assert.equal(resolveLocale('zh-Hant-TW'), 'zh-TW');
  assert.equal(resolveLocale('en-GB'), 'en');
  assert.equal(resolveLocale('ja-JP'), 'ja');
  assert.equal(resolveLocale('ko-KR'), 'ko');
  assert.equal(resolveLocale('pt-PT'), 'pt-BR');
  assert.equal(resolveLocale('es-MX'), 'es');
  assert.equal(resolveLocale('vi-VN'), 'vi');
  assert.equal(resolveLocale('th-TH'), 'th');
  assert.equal(resolveLocale('id-ID'), 'id');
  assert.equal(resolveLocale('fr-FR'), 'zh-CN');
  assert.equal(resolveLocale(null), 'zh-CN');
});

test('translate interpolates placeholders and translates domain enums across locales', () => {
  assert.equal(translate('en', 'signalSurge', { n: 28 }), '↑ Dark-Horse Surge (+28)');
  assert.equal(translate('ja', 'streakDaysUnit', { n: 14 }), '14日');
  assert.equal(translateGenre('en', '搜打撤'), 'Extraction');
  assert.equal(translateGenre('ko', '塔防'), '타워 디펜스');
  assert.equal(translateMonetization('th', 'HYBRID'), 'ไฮบริด');
  assert.equal(translateDivergence('es', '高流量/待深挖变现'), 'Alto Tráfico / Potencial IAP');
});
