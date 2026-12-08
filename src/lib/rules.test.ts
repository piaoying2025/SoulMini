import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeGameName,
  validateCrawlBatch,
  computeDailyMetricsAndEvents,
  computeBoardDivergenceEvents,
  parseManualSnapshotPayload,
  composeFactualRadarBrief,
} from './rules';

test('normalizeGameName strips event/version suffixes without altering base title', () => {
  assert.equal(normalizeGameName('向僵尸开炮（二周年庆版）'), '向僵尸开炮');
  assert.equal(normalizeGameName('无尽冬日-冰雪节版'), '无尽冬日');
  assert.equal(normalizeGameName('寻道大千[新春福利版]'), '寻道大千');
  assert.equal(normalizeGameName('羊了个羊 极速版'), '羊了个羊');
  assert.equal(normalizeGameName('咸鱼之王'), '咸鱼之王');
});

test('validateCrawlBatch rejects empty, high-null, and below-threshold batches', () => {
  const emptyRes = validateCrawlBatch([], 10);
  assert.equal(emptyRes.status, 'FAILED');

  const partialRes = validateCrawlBatch(
    [
      { rank_num: 1, game_name: '向僵尸开炮' },
      { rank_num: 2, game_name: '无尽冬日' },
    ],
    5
  );
  assert.equal(partialRes.status, 'PARTIAL');
  assert.equal(partialRes.validItems.length, 2);

  const highNullRes = validateCrawlBatch(
    [
      { rank_num: 1, game_name: '有效游戏' },
      { rank_num: 0, game_name: '' },
      { rank_num: -1, game_name: '坏数据' },
    ],
    1
  );
  assert.equal(highNullRes.status, 'FAILED');

  const okRes = validateCrawlBatch(
    [
      { rank_num: 2, game_name: '无尽冬日', monetization_type: 'IAP' },
      { rank_num: 1, game_name: '向僵尸开炮', monetization_type: 'HYBRID' },
    ],
    2
  );
  assert.equal(okRes.status, 'SUCCESS');
  assert.equal(okRes.validItems[0].rank_num, 1);
});

test('computeDailyMetricsAndEvents triggers NEW_ENTRY and single/3-day SURGE accurately', () => {
  const yesterdayMap = new Map([
    [1, { rank_num: 40, streak_days: 5, consecutive_trend: 2 }], // jumps +28 => single-day SURGE
    [2, { rank_num: 35, streak_days: 3, consecutive_trend: 1 }], // jumps +15, but 3-day gain 70->20 = +50 & rank<=50 => 3-day SURGE
    [3, { rank_num: 10, streak_days: 10, consecutive_trend: 0 }], // steady
  ]);
  const rank3DaysAgoMap = new Map([
    [2, 70],
  ]);
  const seenInPast30Days = new Set([1, 2, 3]);

  const { records, events } = computeDailyMetricsAndEvents({
    snapshotDate: '2026-12-07',
    boardType: 'bestseller',
    todayEntries: [
      { game_id: 1, rank_num: 12 },
      { game_id: 2, rank_num: 20 },
      { game_id: 3, rank_num: 10 },
      { game_id: 99, rank_num: 48 }, // never seen in past 30 days => NEW_ENTRY
    ],
    yesterdayMap,
    rank3DaysAgoMap,
    seenInPast30Days,
  });

  const rec1 = records.find((r) => r.game_id === 1)!;
  assert.equal(rec1.rank_delta, 28);
  assert.equal(rec1.streak_days, 6);
  assert.equal(rec1.consecutive_trend, 3);

  const rec99 = records.find((r) => r.game_id === 99)!;
  assert.equal(rec99.is_new_entry, true);
  assert.equal(rec99.streak_days, 1);

  assert.ok(events.some((e) => e.game_id === 99 && e.event_type === 'NEW_ENTRY' && e.is_candidate));
  assert.ok(events.some((e) => e.game_id === 1 && e.event_type === 'SURGE' && e.rank_jump === 28));
  assert.ok(events.some((e) => e.game_id === 2 && e.event_type === 'SURGE' && e.rank_jump === 50));
});

test('computeBoardDivergenceEvents detects both traffic-heavy and high-ARPU divergences', () => {
  const bestseller = [
    { game_id: 10, rank_num: 8 },  // top 30 bestseller, popular unranked => 高 ARPU/核心洗量型
    { game_id: 20, rank_num: 12 }, // top 30 both => normal
  ];
  const popular = [
    { game_id: 20, rank_num: 15 },
    { game_id: 30, rank_num: 9 },  // top 30 popular, bestseller unranked => 高流量/待深挖变现
  ];

  const div = computeBoardDivergenceEvents('2026-12-07', bestseller, popular);
  assert.equal(div.length, 2);
  assert.ok(div.some((e) => e.game_id === 30 && e.divergence_label === '高流量/待深挖变现'));
  assert.ok(div.some((e) => e.game_id === 10 && e.divergence_label === '高 ARPU/核心洗量型'));
});

test('parseManualSnapshotPayload parses both CSV and JSON safely', () => {
  const csv = `rank_num,game_name,publisher,genre,monetization_type
1,测试肉鸽,独立工作室,Roguelike,HYBRID
2,测试消除,微光互动,消除,IAA`;
  const csvRes = parseManualSnapshotPayload(csv);
  assert.equal(csvRes.format, 'CSV');
  assert.equal(csvRes.error, undefined);
  assert.equal(csvRes.items.length, 2);
  assert.equal(csvRes.items[0].game_name, '测试肉鸽');

  const badJson = parseManualSnapshotPayload('{not valid json');
  assert.ok(badJson.error);
});

test('composeFactualRadarBrief composes strictly factual movement summary', () => {
  const brief = composeFactualRadarBrief({
    snapshotDate: '2026-12-07',
    bestsellerTop3: ['无尽冬日', '向僵尸开炮', '寻道大千'],
    popularTop3: ['抓大鹅', '纸嫁衣外传', '打螺丝大作战'],
    newEntries: [{ name: '暗区摸金小队', board: 'bestseller', rank: 34 }],
    surges: [{ name: '背包乱斗Mini', board: 'bestseller', rank: 14, jump: 32 }],
    divergences: [{ name: '抓大鹅', label: '高流量/待深挖变现' }],
  });
  assert.ok(brief.includes('2026-12-07'));
  assert.ok(brief.includes('背包乱斗Mini'));
  assert.ok(brief.includes('暗区摸金小队'));
});
