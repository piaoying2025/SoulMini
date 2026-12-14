import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import Database from 'better-sqlite3';
import express from 'express';
import { normalizeReportMetrics, registerReportRoutes } from './report-routes';

function createTestDb(): Database.Database {
  const db = new Database(':memory:');
  db.exec(`
    CREATE TABLE games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      canonical_name TEXT NOT NULL UNIQUE,
      genre TEXT DEFAULT '未分类'
    );
    CREATE TABLE teardown_articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      tier TEXT NOT NULL,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      soul_hook TEXT NOT NULL
    );
    CREATE TABLE ranking_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_code TEXT UNIQUE NOT NULL,
      period_type TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT,
      metrics_json TEXT NOT NULL,
      related_teardown_ids TEXT DEFAULT '[]',
      body_md TEXT NOT NULL,
      status TEXT DEFAULT 'DRAFT',
      published_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE content_translations (
      entity_type TEXT NOT NULL,
      entity_key TEXT NOT NULL,
      locale TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      generated_by TEXT DEFAULT 'GEMINI_AI',
      updated_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (entity_type, entity_key, locale)
    );
  `);

  db.prepare(`INSERT INTO games (canonical_name, genre) VALUES (?, ?)`).run('无尽冬日', 'SLG');
  db.prepare(
    `INSERT INTO teardown_articles (slug, tier, game_id, title, soul_hook) VALUES (?, ?, ?, ?, ?)`
  ).run('winter-out-15m', 'MICRO_15MIN', 1, '无尽冬日 15 分钟体验实录', '冰雪生存外壳与 SLG 集结咬合');

  return db;
}

async function withServer(
  fn: (ctx: { baseUrl: string; db: Database.Database }) => Promise<void>
): Promise<void> {
  const db = createTestDb();
  const app = express();
  app.use(express.json());
  registerReportRoutes(app, db);

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const addr = server.address() as AddressInfo;
    await fn({ baseUrl: `http://127.0.0.1:${addr.port}`, db });
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    db.close();
  }
}

test('normalizeReportMetrics fills defaults for missing or invalid fields', () => {
  const empty = normalizeReportMetrics(null);
  assert.equal(empty.new_entry_ratio, 0);
  assert.equal(empty.top10_concentration, 0);
  assert.equal(empty.dual_board_overlap_pct, 0);
  assert.equal(empty.dark_horse_count, 0);
  assert.deepEqual(empty.genre_shares, []);
  assert.deepEqual(empty.divergence_points, []);
  assert.deepEqual(empty.dark_horses, []);

  const partial = normalizeReportMetrics({ new_entry_ratio: 18.5, dark_horse_count: 'bad' });
  assert.equal(partial.new_entry_ratio, 18.5);
  assert.equal(partial.dark_horse_count, 0);
});

test('POST /api-soulmini/reports validates fields, creates DRAFT, and rejects duplicates', async () => {
  await withServer(async ({ baseUrl }) => {
    const badCode = await fetch(`${baseUrl}/api-soulmini/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        report_code: 'invalid code!',
        period_type: 'WEEKLY',
        title: '第50周双榜周报',
        body_md: '正文内容超过十个字符。',
      }),
    });
    assert.equal(badCode.status, 400);

    const badPeriod = await fetch(`${baseUrl}/api-soulmini/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        report_code: '2026-W50',
        period_type: 'DAILY',
        title: '第50周双榜周报',
        body_md: '正文内容超过十个字符。',
      }),
    });
    assert.equal(badPeriod.status, 400);

    const created = await fetch(`${baseUrl}/api-soulmini/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        report_code: '2026-W50',
        period_type: 'WEEKLY',
        title: '2026 第50周双榜周报',
        summary: '本周观察总结',
        metrics_json: { new_entry_ratio: 12.5, dark_horse_count: 3 },
        related_teardown_ids: [1, 1],
        body_md: '## 本周观察\n双榜异动与新品破冰分析正文。',
      }),
    });
    assert.equal(created.status, 201);
    const createdJson = (await created.json()) as Record<string, unknown>;
    assert.equal(createdJson.report_code, '2026-W50');
    assert.equal(createdJson.status, 'DRAFT');
    assert.equal(createdJson.published_at, null);
    assert.deepEqual(createdJson.related_teardown_ids, [1]);
    assert.equal((createdJson.related_teardowns as Array<unknown>).length, 1);

    const dup = await fetch(`${baseUrl}/api-soulmini/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        report_code: '2026-W50',
        period_type: 'WEEKLY',
        title: '2026 第50周双榜周报',
        body_md: '正文内容超过十个字符。',
      }),
    });
    assert.equal(dup.status, 409);
  });
});

test('GET /api-soulmini/reports filters by status and period_type, and :codeOrId fetches by code or id', async () => {
  await withServer(async ({ baseUrl }) => {
    await fetch(`${baseUrl}/api-soulmini/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        report_code: '2026-W50',
        period_type: 'WEEKLY',
        title: '第50周草稿周报',
        body_md: '这是草稿周报的正文内容。',
        status: 'DRAFT',
      }),
    });
    await fetch(`${baseUrl}/api-soulmini/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        report_code: '2026-12',
        period_type: 'MONTHLY',
        title: '2026年12月双榜月报',
        body_md: '这是已发布月报的正文内容。',
        status: 'PUBLISHED',
      }),
    });

    const pubList = (await (await fetch(`${baseUrl}/api-soulmini/reports`)).json()) as {
      reports: Array<{ report_code: string }>;
    };
    assert.deepEqual(
      pubList.reports.map((r) => r.report_code),
      ['2026-12']
    );

    const allList = (await (await fetch(`${baseUrl}/api-soulmini/reports?status=ALL`)).json()) as {
      reports: Array<{ report_code: string }>;
    };
    assert.equal(allList.reports.length, 2);

    const weeklyAll = (await (
      await fetch(`${baseUrl}/api-soulmini/reports?status=ALL&period_type=WEEKLY`)
    ).json()) as { reports: Array<{ report_code: string }> };
    assert.deepEqual(
      weeklyAll.reports.map((r) => r.report_code),
      ['2026-W50']
    );

    const byCode = await fetch(`${baseUrl}/api-soulmini/reports/2026-W50`);
    assert.equal(byCode.status, 200);
    const byCodeJson = (await byCode.json()) as { id: number; report_code: string };
    assert.equal(byCodeJson.report_code, '2026-W50');

    const byId = await fetch(`${baseUrl}/api-soulmini/reports/${byCodeJson.id}`);
    assert.equal(byId.status, 200);

    const missing = await fetch(`${baseUrl}/api-soulmini/reports/NOT-FOUND`);
    assert.equal(missing.status, 404);
  });
});

test('PUT and DELETE /api-soulmini/reports/:codeOrId publish, invalidate translation cache, and remove rows', async () => {
  await withServer(async ({ baseUrl, db }) => {
    await fetch(`${baseUrl}/api-soulmini/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        report_code: '2026-W51',
        period_type: 'WEEKLY',
        title: '第51周原始标题',
        summary: '原始摘要',
        body_md: '原始正文内容至少十个字符。',
        status: 'DRAFT',
      }),
    });

    db.prepare(
      `INSERT INTO content_translations (entity_type, entity_key, locale, payload_json)
       VALUES ('REPORT', '2026-W51', 'en', '{"title":"Cached"}')`
    ).run();

    const updated = await fetch(`${baseUrl}/api-soulmini/reports/2026-W51`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: '第51周已修订标题',
        status: 'PUBLISHED',
      }),
    });
    assert.equal(updated.status, 200);
    const updatedJson = (await updated.json()) as {
      status: string;
      published_at: string | null;
      title: string;
    };
    assert.equal(updatedJson.status, 'PUBLISHED');
    assert.equal(updatedJson.title, '第51周已修订标题');
    assert.ok(updatedJson.published_at);

    const cachedAfterPut = db
      .prepare(
        `SELECT * FROM content_translations WHERE entity_type = 'REPORT' AND entity_key = '2026-W51'`
      )
      .all();
    assert.equal(cachedAfterPut.length, 0);

    db.prepare(
      `INSERT INTO content_translations (entity_type, entity_key, locale, payload_json)
       VALUES ('REPORT', '2026-W51', 'en', '{"title":"Cached Again"}')`
    ).run();

    const del = await fetch(`${baseUrl}/api-soulmini/reports/2026-W51`, { method: 'DELETE' });
    assert.equal(del.status, 200);
    const delJson = (await del.json()) as { deleted: boolean; report_code: string };
    assert.equal(delJson.deleted, true);
    assert.equal(delJson.report_code, '2026-W51');

    const cachedAfterDel = db
      .prepare(
        `SELECT * FROM content_translations WHERE entity_type = 'REPORT' AND entity_key = '2026-W51'`
      )
      .all();
    assert.equal(cachedAfterDel.length, 0);

    const afterDelGet = await fetch(`${baseUrl}/api-soulmini/reports/2026-W51`);
    assert.equal(afterDelGet.status, 404);
  });
});
