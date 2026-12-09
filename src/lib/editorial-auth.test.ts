import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatExpectedDateCompact,
  normalizeDateCodeInput,
  recordBrandTap,
  verifyEditorialDateCode,
} from './editorial-auth';

test('formatExpectedDateCompact returns zero-padded YYYYMMDD for local date', () => {
  const sample = new Date(2026, 11, 9, 14, 30, 0); // 2026-12-09
  assert.equal(formatExpectedDateCompact(sample), '20261209');

  const early = new Date(2026, 0, 5, 8, 0, 0); // 2026-01-05
  assert.equal(formatExpectedDateCompact(early), '20260105');
});

test('verifyEditorialDateCode accepts YYYYMMDD and standard date separators matching today', () => {
  const today = new Date(2026, 11, 9, 10, 0, 0);
  assert.equal(verifyEditorialDateCode('20261209', today), true);
  assert.equal(verifyEditorialDateCode('2026-12-09', today), true);
  assert.equal(verifyEditorialDateCode('2026/12/9', today), true);
  assert.equal(verifyEditorialDateCode('2026.12.09', today), true);
  assert.equal(verifyEditorialDateCode('2026年12月9日', today), true);
});

test('verifyEditorialDateCode rejects wrong dates and malformed strings', () => {
  const today = new Date(2026, 11, 9, 10, 0, 0);
  assert.equal(verifyEditorialDateCode('20261208', today), false);
  assert.equal(verifyEditorialDateCode('2026-12-10', today), false);
  assert.equal(verifyEditorialDateCode('1209', today), false);
  assert.equal(verifyEditorialDateCode('202612090', today), false);
  assert.equal(verifyEditorialDateCode('', today), false);
  assert.equal(normalizeDateCodeInput('abc20261209'), '');
});

test('recordBrandTap triggers on 5 consecutive taps inside window and ignores stale taps', () => {
  let taps: number[] = [];
  for (let i = 0; i < 4; i += 1) {
    const res = recordBrandTap(taps, 1000 + i * 300);
    assert.equal(res.triggered, false);
    taps = res.nextTimestamps;
  }
  const fifth = recordBrandTap(taps, 2200);
  assert.equal(fifth.triggered, true);
  assert.deepEqual(fifth.nextTimestamps, []);

  // Stale taps older than windowMs should expire
  let slowTaps: number[] = [1000, 1200, 1400, 1600];
  const late = recordBrandTap(slowTaps, 6000, 5, 3500);
  assert.equal(late.triggered, false);
  assert.deepEqual(late.nextTimestamps, [6000]);
});
