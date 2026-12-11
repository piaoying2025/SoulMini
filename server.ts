import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { getDb } from './src/db/database';
import { seedDatabaseIfEmpty } from './src/db/seed';
import { seedRemainingTeardownsIfMissing } from './src/db/seed-teardowns-extra';
import { composeLocalizedFallbackBrief, seedDemoTranslationsIfMissing } from './src/db/seed-translations';
import { resolveLocale } from './src/lib/i18n';
import {
  computeBoardDivergenceEvents,
  computeDailyMetricsAndEvents,
  composeFactualRadarBrief,
  normalizeGameName,
  normalizeMonetization,
  parseManualSnapshotPayload,
  validateCrawlBatch,
  type PreviousSnapshotInfo,
} from './src/lib/rules';
import type { BoardType, ReportPeriodType, TeardownTier } from './src/lib/types';
import { generateRadarBriefWithAI, generateTeardownDraftWithAI } from './src/server/ai';
import { registerTranslationRoutes } from './src/server/translation-routes';

const PORT = Number(process.env.PORT) || 3000;

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function slugifyTitle(input: string): string {
  const ascii = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = Math.random().toString(36).slice(2, 7);
  return ascii ? `${ascii}-${suffix}` : `teardown-${Date.now().toString(36)}-${suffix}`;
}

async function startServer() {
  const db = getDb();
  seedDatabaseIfEmpty(db);
  seedRemainingTeardownsIfMissing(db);
  seedDemoTranslationsIfMissing(db);

  const app = express();
  app.use(express.json({ limit: '2mb' }));
  registerTranslationRoutes(app, db);

  // =========================================================================
  // 1. DAILY RADAR API
  // =========================================================================
  app.get('/api-soulmini/radar', (req, res) => {
    try {
      const boardType: BoardType = req.query.board_type === 'popular' ? 'popular' : 'bestseller';
      const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : '';
      const monetization =
        typeof req.query.monetization === 'string' ? req.query.monetization.trim().toUpperCase() : '';
      const signal = typeof req.query.signal === 'string' ? req.query.signal.trim().toUpperCase() : '';
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

      const availableDates = (
        db
          .prepare('SELECT DISTINCT snapshot_date FROM daily_rankings ORDER BY snapshot_date DESC')
          .all() as Array<{ snapshot_date: string }>
      ).map((r) => r.snapshot_date);

      const requestedDate =
        typeof req.query.date === 'string' && availableDates.includes(req.query.date)
          ? req.query.date
          : availableDates[0] || new Date().toISOString().slice(0, 10);

      const rawRows = db
        .prepare(
          `SELECT
            dr.id, dr.snapshot_date, dr.board_type, dr.game_id, dr.rank_num,
            dr.prev_rank_num, dr.rank_delta, dr.streak_days, dr.is_new_entry, dr.raw_extra,
            g.canonical_name, g.publisher, g.genre, g.monetization_type,
            (
              SELECT ta.slug FROM teardown_articles ta
              WHERE ta.game_id = g.id AND ta.status = 'PUBLISHED'
              ORDER BY ta.published_at DESC LIMIT 1
            ) as teardown_slug,
            (
              SELECT ta.tier FROM teardown_articles ta
              WHERE ta.game_id = g.id AND ta.status = 'PUBLISHED'
              ORDER BY ta.published_at DESC LIMIT 1
            ) as teardown_tier
          FROM daily_rankings dr
          JOIN games g ON g.id = dr.game_id
          WHERE dr.snapshot_date = ? AND dr.board_type = ?
          ORDER BY dr.rank_num ASC`
        )
        .all(requestedDate, boardType) as Array<Record<string, unknown>>;

      const dayEvents = db
        .prepare(
          `SELECT
            e.id, e.event_date, e.board_type, e.game_id, e.event_type,
            e.current_rank, e.rank_jump, e.divergence_label, e.is_candidate,
            g.canonical_name, g.genre, g.monetization_type
          FROM new_game_events e
          JOIN games g ON g.id = e.game_id
          WHERE e.event_date = ?
          ORDER BY e.id ASC`
        )
        .all(requestedDate) as Array<{
        id: number;
        event_date: string;
        board_type: BoardType;
        game_id: number;
        event_type: string;
        current_rank: number;
        rank_jump: number | null;
        divergence_label: string | null;
        is_candidate: number;
        canonical_name: string;
        genre: string;
        monetization_type: string;
      }>;

      const eventsByGameId = new Map<number, typeof dayEvents>();
      for (const ev of dayEvents) {
        if (!eventsByGameId.has(ev.game_id)) eventsByGameId.set(ev.game_id, []);
        eventsByGameId.get(ev.game_id)!.push(ev);
      }

      let rankings = rawRows.map((row) => {
        const gameSignals = (eventsByGameId.get(Number(row.game_id)) ?? []).map((ev) => ({
          ...ev,
          is_candidate: Boolean(ev.is_candidate),
        }));
        return {
          id: Number(row.id),
          snapshot_date: String(row.snapshot_date),
          board_type: row.board_type as BoardType,
          game_id: Number(row.game_id),
          rank_num: Number(row.rank_num),
          prev_rank_num: row.prev_rank_num !== null ? Number(row.prev_rank_num) : null,
          rank_delta: row.rank_delta !== null ? Number(row.rank_delta) : null,
          streak_days: Number(row.streak_days),
          is_new_entry: Boolean(row.is_new_entry),
          raw_extra: safeJsonParse(row.raw_extra as string | null, null),
          canonical_name: String(row.canonical_name),
          publisher: String(row.publisher),
          genre: String(row.genre),
          monetization_type: String(row.monetization_type),
          signals: gameSignals,
          teardown_slug: row.teardown_slug ? String(row.teardown_slug) : null,
          teardown_tier: row.teardown_tier ? (String(row.teardown_tier) as TeardownTier) : null,
        };
      });

      if (genre && genre !== 'ALL') {
        rankings = rankings.filter((r) => r.genre === genre);
      }
      if (monetization && monetization !== 'ALL') {
        rankings = rankings.filter((r) => r.monetization_type === monetization);
      }
      if (signal && signal !== 'ALL') {
        rankings = rankings.filter((r) => r.signals.some((s) => s.event_type === signal));
      }
      if (q) {
        const lower = q.toLowerCase();
        rankings = rankings.filter(
          (r) =>
            r.canonical_name.toLowerCase().includes(lower) ||
            r.publisher.toLowerCase().includes(lower) ||
            r.genre.toLowerCase().includes(lower)
        );
      }

      const locale = resolveLocale(typeof req.query.locale === 'string' ? req.query.locale : 'zh-CN');
      const normalizedEvents = dayEvents.map((ev) => ({
        ...ev,
        is_candidate: Boolean(ev.is_candidate),
      }));

      let briefRow:
        | { snapshot_date: string; locale?: string; content: string; generated_by: string; updated_at: string }
        | undefined;

      if (locale === 'zh-CN') {
        briefRow = db
          .prepare('SELECT snapshot_date, content, generated_by, updated_at FROM radar_briefs WHERE snapshot_date = ?')
          .get(requestedDate) as typeof briefRow;
      } else {
        briefRow = db
          .prepare(
            'SELECT snapshot_date, locale, content, generated_by, updated_at FROM radar_brief_translations WHERE snapshot_date = ? AND locale = ?'
          )
          .get(requestedDate, locale) as typeof briefRow;
      }

      let fallbackBriefContent = `${requestedDate} 榜单数据已入库，共监测到 ${normalizedEvents.length} 条异动与双榜背离信号。`;
      if (!briefRow && locale !== 'zh-CN') {
        const bestTop3 = (
          db
            .prepare(
              `SELECT g.canonical_name FROM daily_rankings dr JOIN games g ON g.id = dr.game_id
               WHERE dr.snapshot_date = ? AND dr.board_type = 'bestseller' ORDER BY dr.rank_num ASC LIMIT 3`
            )
            .all(requestedDate) as Array<{ canonical_name: string }>
        ).map((r) => r.canonical_name);
        const popTop3 = (
          db
            .prepare(
              `SELECT g.canonical_name FROM daily_rankings dr JOIN games g ON g.id = dr.game_id
               WHERE dr.snapshot_date = ? AND dr.board_type = 'popular' ORDER BY dr.rank_num ASC LIMIT 3`
            )
            .all(requestedDate) as Array<{ canonical_name: string }>
        ).map((r) => r.canonical_name);
        fallbackBriefContent = composeLocalizedFallbackBrief({
          locale,
          snapshotDate: requestedDate,
          eventCount: normalizedEvents.length,
          bestsellerTop3: bestTop3,
          popularTop3: popTop3,
        });
      }

      res.json({
        snapshot_date: requestedDate,
        available_dates: availableDates,
        board_type: boardType,
        rankings,
        events: normalizedEvents,
        brief: briefRow ?? {
          snapshot_date: requestedDate,
          locale,
          content: fallbackBriefContent,
          generated_by: 'RULE_ENGINE',
          updated_at: new Date().toISOString(),
        },
        kpis: {
          total_tracked: rawRows.length,
          new_entry_count: normalizedEvents.filter((e) => e.event_type === 'NEW_ENTRY').length,
          surge_count: normalizedEvents.filter((e) => e.event_type === 'SURGE').length,
          divergence_count: normalizedEvents.filter((e) => e.event_type === 'BOARD_DIVERGENCE').length,
          candidate_pool_count: normalizedEvents.filter((e) => e.is_candidate).length,
        },
      });
    } catch (error) {
      console.error('GET /api-soulmini/radar failed:', error);
      res.status(500).json({ error: '读取每日榜单数据失败，请稍后重试。' });
    }
  });

  app.post('/api-soulmini/radar/brief', async (req, res) => {
    try {
      const snapshotDate =
        typeof req.body?.snapshot_date === 'string' && req.body.snapshot_date.trim()
          ? req.body.snapshot_date.trim()
          : '';
      if (!snapshotDate) {
        return res.status(400).json({ error: '请提供有效的 snapshot_date 参数。' });
      }

      const bestTop5 = db
        .prepare(
          `SELECT dr.rank_num as rank, g.canonical_name as name, dr.rank_delta as delta, g.genre
           FROM daily_rankings dr JOIN games g ON g.id = dr.game_id
           WHERE dr.snapshot_date = ? AND dr.board_type = 'bestseller'
           ORDER BY dr.rank_num ASC LIMIT 5`
        )
        .all(snapshotDate) as Array<{ rank: number; name: string; delta: number | null; genre: string }>;

      const popTop5 = db
        .prepare(
          `SELECT dr.rank_num as rank, g.canonical_name as name, dr.rank_delta as delta, g.genre
           FROM daily_rankings dr JOIN games g ON g.id = dr.game_id
           WHERE dr.snapshot_date = ? AND dr.board_type = 'popular'
           ORDER BY dr.rank_num ASC LIMIT 5`
        )
        .all(snapshotDate) as Array<{ rank: number; name: string; delta: number | null; genre: string }>;

      const events = db
        .prepare(
          `SELECT e.event_type, e.board_type, g.canonical_name as name, e.current_rank, e.rank_jump, e.divergence_label
           FROM new_game_events e JOIN games g ON g.id = e.game_id
           WHERE e.event_date = ? LIMIT 12`
        )
        .all(snapshotDate) as Array<{
        event_type: string;
        board_type: BoardType;
        name: string;
        current_rank: number;
        rank_jump: number | null;
        divergence_label: string | null;
      }>;

      const locale = resolveLocale(typeof req.body?.locale === 'string' ? req.body.locale : 'zh-CN');
      const aiContent = await generateRadarBriefWithAI({
        snapshotDate,
        locale,
        bestsellerTop5: bestTop5,
        popularTop5: popTop5,
        events,
      });

      const now = new Date().toISOString();
      if (locale === 'zh-CN') {
        db.prepare(
          `INSERT OR REPLACE INTO radar_briefs (snapshot_date, content, generated_by, updated_at)
           VALUES (?, ?, 'GEMINI_AI', ?)`
        ).run(snapshotDate, aiContent, now);
      } else {
        db.prepare(
          `INSERT OR REPLACE INTO radar_brief_translations (snapshot_date, locale, content, generated_by, updated_at)
           VALUES (?, ?, ?, 'GEMINI_AI', ?)`
        ).run(snapshotDate, locale, aiContent, now);
      }

      res.json({
        snapshot_date: snapshotDate,
        locale,
        content: aiContent,
        generated_by: 'GEMINI_AI',
        updated_at: now,
      });
    } catch (error) {
      console.error('POST /api-soulmini/radar/brief failed:', error);
      const message = error instanceof Error ? error.message : 'AI 快评生成失败。';
      res.status(502).json({ error: message });
    }
  });

  // =========================================================================
  // 2. GAME ENTITY & GLOBAL SEARCH API
  // =========================================================================
  app.get('/api-soulmini/games', (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : '';
      const monetization =
        typeof req.query.monetization === 'string' ? req.query.monetization.trim().toUpperCase() : '';

      const latestDateRow = db
        .prepare('SELECT MAX(snapshot_date) as d FROM daily_rankings')
        .get() as { d: string | null };
      const latestDate = latestDateRow?.d || '';

      const games = db
        .prepare(
          `SELECT
            g.*,
            (SELECT rank_num FROM daily_rankings WHERE game_id = g.id AND board_type = 'bestseller' AND snapshot_date = ? LIMIT 1) as latest_bestseller_rank,
            (SELECT rank_num FROM daily_rankings WHERE game_id = g.id AND board_type = 'popular' AND snapshot_date = ? LIMIT 1) as latest_popular_rank,
            (SELECT COUNT(*) FROM teardown_articles WHERE game_id = g.id AND status = 'PUBLISHED') as teardown_count
          FROM games g
          ORDER BY COALESCE(latest_bestseller_rank, 999) ASC, COALESCE(latest_popular_rank, 999) ASC`
        )
        .all(latestDate, latestDate) as Array<{
        id: number;
        canonical_name: string;
        publisher: string;
        genre: string;
        monetization_type: string;
        first_seen_date: string;
        latest_bestseller_rank: number | null;
        latest_popular_rank: number | null;
        teardown_count: number;
      }>;

      const aliasRows = db
        .prepare('SELECT game_id, alias_name FROM game_aliases')
        .all() as Array<{ game_id: number; alias_name: string }>;
      const aliasesMap = new Map<number, string[]>();
      for (const a of aliasRows) {
        if (!aliasesMap.has(a.game_id)) aliasesMap.set(a.game_id, []);
        aliasesMap.get(a.game_id)!.push(a.alias_name);
      }

      let enriched = games.map((g) => ({
        ...g,
        aliases: aliasesMap.get(Number(g.id)) ?? [],
      }));

      if (genre && genre !== 'ALL') {
        enriched = enriched.filter((g) => g.genre === genre);
      }
      if (monetization && monetization !== 'ALL') {
        enriched = enriched.filter((g) => g.monetization_type === monetization);
      }
      if (q) {
        const lower = q.toLowerCase();
        enriched = enriched.filter(
          (g) =>
            g.canonical_name.toLowerCase().includes(lower) ||
            g.publisher.toLowerCase().includes(lower) ||
            g.genre.toLowerCase().includes(lower) ||
            g.aliases.some((al) => al.toLowerCase().includes(lower))
        );
      }

      res.json({ latest_date: latestDate, games: enriched });
    } catch (error) {
      console.error('GET /api-soulmini/games failed:', error);
      res.status(500).json({ error: '检索游戏档案失败。' });
    }
  });

  app.get('/api-soulmini/games/:id', (req, res) => {
    try {
      const gameId = Number(req.params.id);
      if (!Number.isInteger(gameId) || gameId <= 0) {
        return res.status(400).json({ error: '无效的游戏 ID。' });
      }

      const game = db.prepare('SELECT * FROM games WHERE id = ?').get(gameId);
      if (!game) {
        return res.status(404).json({ error: '未找到对应游戏实体。' });
      }

      const aliases = db
        .prepare('SELECT * FROM game_aliases WHERE game_id = ? ORDER BY id ASC')
        .all(gameId);

      const rankRows = db
        .prepare(
          `SELECT snapshot_date, board_type, rank_num, rank_delta
           FROM daily_rankings
           WHERE game_id = ?
           ORDER BY snapshot_date ASC`
        )
        .all(gameId) as Array<{
        snapshot_date: string;
        board_type: BoardType;
        rank_num: number;
        rank_delta: number | null;
      }>;

      const byDate = new Map<
        string,
        {
          snapshot_date: string;
          bestseller_rank: number | null;
          popular_rank: number | null;
          bestseller_delta: number | null;
          popular_delta: number | null;
        }
      >();

      for (const r of rankRows) {
        if (!byDate.has(r.snapshot_date)) {
          byDate.set(r.snapshot_date, {
            snapshot_date: r.snapshot_date,
            bestseller_rank: null,
            popular_rank: null,
            bestseller_delta: null,
            popular_delta: null,
          });
        }
        const entry = byDate.get(r.snapshot_date)!;
        if (r.board_type === 'bestseller') {
          entry.bestseller_rank = r.rank_num;
          entry.bestseller_delta = r.rank_delta;
        } else {
          entry.popular_rank = r.rank_num;
          entry.popular_delta = r.rank_delta;
        }
      }

      const events = (
        db
          .prepare(
            `SELECT * FROM new_game_events WHERE game_id = ? ORDER BY event_date DESC, id DESC LIMIT 20`
          )
          .all(gameId) as Array<Record<string, unknown>>
      ).map((e) => ({
        ...e,
        is_candidate: Boolean(e.is_candidate),
      }));

      const teardowns = db
        .prepare(
          `SELECT id, slug, tier, title, soul_hook, published_at
           FROM teardown_articles
           WHERE game_id = ? AND status = 'PUBLISHED'
           ORDER BY published_at DESC`
        )
        .all(gameId) as Array<{ id: number }>;

      const tdIds = new Set(teardowns.map((t) => t.id));
      const allReports = db
        .prepare(
          `SELECT id, report_code, period_type, title, related_teardown_ids, published_at
           FROM ranking_reports WHERE status = 'PUBLISHED' ORDER BY published_at DESC`
        )
        .all() as Array<{
        id: number;
        report_code: string;
        period_type: ReportPeriodType;
        title: string;
        related_teardown_ids: string;
        published_at: string | null;
      }>;

      const reports = allReports
        .filter((rep) => {
          const ids = safeJsonParse<number[]>(rep.related_teardown_ids, []);
          return ids.some((id) => tdIds.has(id));
        })
        .map(({ id, report_code, period_type, title, published_at }) => ({
          id,
          report_code,
          period_type,
          title,
          published_at,
        }));

      res.json({
        game,
        aliases,
        history: Array.from(byDate.values()),
        events,
        teardowns,
        reports,
      });
    } catch (error) {
      console.error('GET /api-soulmini/games/:id failed:', error);
      res.status(500).json({ error: '读取游戏详情失败。' });
    }
  });

  app.post('/api-soulmini/games/:id/aliases', (req, res) => {
    try {
      const gameId = Number(req.params.id);
      const aliasName = typeof req.body?.alias_name === 'string' ? req.body.alias_name.trim() : '';
      const sourceAppId =
        typeof req.body?.source_app_id === 'string' && req.body.source_app_id.trim()
          ? req.body.source_app_id.trim()
          : null;

      if (!Number.isInteger(gameId) || gameId <= 0 || !aliasName) {
        return res.status(400).json({ error: '请填写有效的别名名称。' });
      }
      if (aliasName.length > 120) {
        return res.status(400).json({ error: '别名长度不能超过 120 字符。' });
      }

      const game = db.prepare('SELECT id FROM games WHERE id = ?').get(gameId);
      if (!game) return res.status(404).json({ error: '游戏不存在。' });

      const result = db
        .prepare('INSERT INTO game_aliases (game_id, alias_name, source_app_id) VALUES (?, ?, ?)')
        .run(gameId, aliasName, sourceAppId);
      const created = db
        .prepare('SELECT * FROM game_aliases WHERE id = ?')
        .get(Number(result.lastInsertRowid));
      res.status(201).json(created);
    } catch (error) {
      const msg = error instanceof Error && error.message.includes('UNIQUE')
        ? '该别名已存在于别名映射表中。'
        : '新增别名失败。';
      res.status(400).json({ error: msg });
    }
  });

  // =========================================================================
  // 3. DEVELOPER TEARDOWN LIBRARY & EDITORIAL CRUD API
  // =========================================================================
  app.get('/api-soulmini/teardowns', (req, res) => {
    try {
      const tier = typeof req.query.tier === 'string' ? req.query.tier.trim() : '';
      const status = typeof req.query.status === 'string' ? req.query.status.trim() : 'PUBLISHED';
      const tag = typeof req.query.tag === 'string' ? req.query.tag.trim() : '';
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

      const rows = db
        .prepare(
          `SELECT
            ta.*,
            g.canonical_name as game_name,
            g.genre as game_genre,
            g.publisher as game_publisher,
            g.monetization_type as game_monetization
          FROM teardown_articles ta
          JOIN games g ON g.id = ta.game_id
          ORDER BY COALESCE(ta.published_at, ta.updated_at) DESC`
        )
        .all() as Array<Record<string, unknown>>;

      let articles = rows.map((row) => ({
        id: Number(row.id),
        slug: String(row.slug),
        tier: String(row.tier) as TeardownTier,
        game_id: Number(row.game_id),
        game_name: String(row.game_name),
        game_genre: String(row.game_genre),
        game_publisher: String(row.game_publisher),
        game_monetization: String(row.game_monetization),
        title: String(row.title),
        soul_hook: String(row.soul_hook),
        feasibility_scores: safeJsonParse(String(row.feasibility_scores), {}),
        sections_json: safeJsonParse(String(row.sections_json), []),
        tags: safeJsonParse<string[]>(String(row.tags), []),
        status: String(row.status),
        published_at: row.published_at ? String(row.published_at) : null,
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
      }));

      if (status && status !== 'ALL') {
        articles = articles.filter((a) => a.status === status);
      }
      if (tier && tier !== 'ALL') {
        articles = articles.filter((a) => a.tier === tier);
      }
      if (tag && tag !== 'ALL') {
        articles = articles.filter((a) => a.tags.includes(tag));
      }
      if (q) {
        const lower = q.toLowerCase();
        articles = articles.filter(
          (a) =>
            a.title.toLowerCase().includes(lower) ||
            a.soul_hook.toLowerCase().includes(lower) ||
            a.game_name.toLowerCase().includes(lower) ||
            a.tags.some((t) => t.toLowerCase().includes(lower))
        );
      }

      res.json({ teardowns: articles });
    } catch (error) {
      console.error('GET /api-soulmini/teardowns failed:', error);
      res.status(500).json({ error: '读取机制拆解列表失败。' });
    }
  });

  app.get('/api-soulmini/teardowns/:slug', (req, res) => {
    try {
      const slug = req.params.slug;
      const row = db
        .prepare(
          `SELECT
            ta.*,
            g.canonical_name as game_name,
            g.genre as game_genre,
            g.publisher as game_publisher,
            g.monetization_type as game_monetization
          FROM teardown_articles ta
          JOIN games g ON g.id = ta.game_id
          WHERE ta.slug = ?`
        )
        .get(slug) as Record<string, unknown> | undefined;

      if (!row) {
        return res.status(404).json({ error: '未找到该篇机制拆解文章。' });
      }

      res.json({
        id: Number(row.id),
        slug: String(row.slug),
        tier: String(row.tier),
        game_id: Number(row.game_id),
        game_name: String(row.game_name),
        game_genre: String(row.game_genre),
        game_publisher: String(row.game_publisher),
        game_monetization: String(row.game_monetization),
        title: String(row.title),
        soul_hook: String(row.soul_hook),
        feasibility_scores: safeJsonParse(String(row.feasibility_scores), {}),
        sections_json: safeJsonParse(String(row.sections_json), []),
        tags: safeJsonParse<string[]>(String(row.tags), []),
        status: String(row.status),
        published_at: row.published_at ? String(row.published_at) : null,
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
      });
    } catch (error) {
      console.error('GET /api-soulmini/teardowns/:slug failed:', error);
      res.status(500).json({ error: '读取拆解详情失败。' });
    }
  });

  app.post('/api-soulmini/teardowns', (req, res) => {
    try {
      const { game_id, tier, title, soul_hook, feasibility_scores, sections_json, tags, status } =
        req.body ?? {};

      const gameIdNum = Number(game_id);
      if (!Number.isInteger(gameIdNum) || gameIdNum <= 0) {
        return res.status(400).json({ error: '请选择关联的目标游戏。' });
      }
      if (tier !== 'MICRO_15MIN' && tier !== 'DEEP_DIVE') {
        return res.status(400).json({ error: '内容分层必须为 MICRO_15MIN 或 DEEP_DIVE。' });
      }
      if (typeof title !== 'string' || title.trim().length < 4) {
        return res.status(400).json({ error: '文章标题不少于 4 个字符。' });
      }
      if (typeof soul_hook !== 'string' || soul_hook.trim().length < 8) {
        return res.status(400).json({ error: '请填写「一句话灵魂诊断」（不少于 8 个字符）。' });
      }
      if (!Array.isArray(sections_json) || sections_json.length === 0) {
        return res.status(400).json({ error: '至少需要包含一个拆解正文章节。' });
      }

      const publishStatus = status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
      const publishedAt = publishStatus === 'PUBLISHED' ? new Date().toISOString().replace('T', ' ').slice(0, 19) : null;
      const slug = slugifyTitle(title.trim());

      const result = db
        .prepare(
          `INSERT INTO teardown_articles (
            slug, tier, game_id, title, soul_hook, feasibility_scores,
            sections_json, tags, status, published_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          slug,
          tier,
          gameIdNum,
          title.trim(),
          soul_hook.trim(),
          JSON.stringify(feasibility_scores ?? {}),
          JSON.stringify(sections_json),
          JSON.stringify(Array.isArray(tags) ? tags : []),
          publishStatus,
          publishedAt
        );

      const created = db
        .prepare('SELECT * FROM teardown_articles WHERE id = ?')
        .get(Number(result.lastInsertRowid)) as Record<string, unknown>;

      res.status(201).json({
        ...created,
        feasibility_scores: safeJsonParse(String(created.feasibility_scores), {}),
        sections_json: safeJsonParse(String(created.sections_json), []),
        tags: safeJsonParse<string[]>(String(created.tags), []),
      });
    } catch (error) {
      console.error('POST /api-soulmini/teardowns failed:', error);
      res.status(500).json({ error: '保存拆解文章失败。' });
    }
  });

  app.put('/api-soulmini/teardowns/:id', (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: '无效的文章 ID。' });
      }
      const existing = db.prepare('SELECT * FROM teardown_articles WHERE id = ?').get(id) as
        | Record<string, unknown>
        | undefined;
      if (!existing) return res.status(404).json({ error: '文章不存在。' });

      const { game_id, tier, title, soul_hook, feasibility_scores, sections_json, tags, status } =
        req.body ?? {};

      const nextTitle = typeof title === 'string' && title.trim() ? title.trim() : String(existing.title);
      const nextHook =
        typeof soul_hook === 'string' && soul_hook.trim() ? soul_hook.trim() : String(existing.soul_hook);
      const nextTier = tier === 'MICRO_15MIN' || tier === 'DEEP_DIVE' ? tier : String(existing.tier);
      const nextGameId = Number.isInteger(Number(game_id)) && Number(game_id) > 0 ? Number(game_id) : Number(existing.game_id);
      const nextStatus = status === 'PUBLISHED' || status === 'DRAFT' ? status : String(existing.status);
      const nextPublishedAt =
        nextStatus === 'PUBLISHED'
          ? (existing.published_at ? String(existing.published_at) : new Date().toISOString().replace('T', ' ').slice(0, 19))
          : null;

      db.prepare(
        `UPDATE teardown_articles
         SET game_id = ?, tier = ?, title = ?, soul_hook = ?, feasibility_scores = ?,
             sections_json = ?, tags = ?, status = ?, published_at = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        nextGameId,
        nextTier,
        nextTitle,
        nextHook,
        feasibility_scores ? JSON.stringify(feasibility_scores) : String(existing.feasibility_scores),
        sections_json ? JSON.stringify(sections_json) : String(existing.sections_json),
        tags ? JSON.stringify(tags) : String(existing.tags),
        nextStatus,
        nextPublishedAt,
        id
      );

      const updated = db.prepare('SELECT * FROM teardown_articles WHERE id = ?').get(id) as Record<
        string,
        unknown
      >;
      res.json({
        ...updated,
        feasibility_scores: safeJsonParse(String(updated.feasibility_scores), {}),
        sections_json: safeJsonParse(String(updated.sections_json), []),
        tags: safeJsonParse<string[]>(String(updated.tags), []),
      });
    } catch (error) {
      console.error('PUT /api-soulmini/teardowns/:id failed:', error);
      res.status(500).json({ error: '更新文章失败。' });
    }
  });

  app.delete('/api-soulmini/teardowns/:id', (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: '无效的文章 ID。' });
      }
      const info = db.prepare('DELETE FROM teardown_articles WHERE id = ?').run(id);
      if (info.changes === 0) return res.status(404).json({ error: '文章不存在。' });
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('DELETE /api-soulmini/teardowns/:id failed:', error);
      res.status(500).json({ error: '删除文章失败。' });
    }
  });

  // =========================================================================
  // 4. AI EDITORIAL DRAFT ASSISTANT API
  // =========================================================================
  app.post('/api-soulmini/ai/teardown-draft', async (req, res) => {
    try {
      const gameId = Number(req.body?.game_id);
      const tier: TeardownTier = req.body?.tier === 'DEEP_DIVE' ? 'DEEP_DIVE' : 'MICRO_15MIN';
      const playtestNotes =
        typeof req.body?.playtest_notes === 'string' ? req.body.playtest_notes.trim() : '';

      if (!Number.isInteger(gameId) || gameId <= 0) {
        return res.status(400).json({ error: '请先选择目标游戏。' });
      }
      if (playtestNotes.length < 10) {
        return res.status(400).json({ error: '请至少输入 10 字以上的试玩观察笔记，避免 AI 凭空捏造。' });
      }

      const game = db.prepare('SELECT * FROM games WHERE id = ?').get(gameId) as
        | { canonical_name: string; publisher: string; genre: string; monetization_type: string }
        | undefined;
      if (!game) return res.status(404).json({ error: '未找到所选游戏。' });

      const recentRanks = db
        .prepare(
          `SELECT snapshot_date, board_type, rank_num, rank_delta, streak_days
           FROM daily_rankings WHERE game_id = ?
           ORDER BY snapshot_date DESC LIMIT 10`
        )
        .all(gameId) as Array<{
        snapshot_date: string;
        board_type: string;
        rank_num: number;
        rank_delta: number | null;
        streak_days: number;
      }>;

      const rankingSummary =
        recentRanks.length > 0
          ? recentRanks
              .map(
                (r) =>
                  `${r.snapshot_date} ${r.board_type === 'bestseller' ? '畅销榜' : '人气榜'} 第${r.rank_num}名 (变化:${r.rank_delta ?? '新晋'}, 连榜${r.streak_days}天)`
              )
              .join('；')
          : '近期暂无榜单历史记录';

      const locale = resolveLocale(typeof req.body?.locale === 'string' ? req.body.locale : 'zh-CN');
      const draft = await generateTeardownDraftWithAI({
        gameName: game.canonical_name,
        publisher: game.publisher,
        genre: game.genre,
        monetizationType: game.monetization_type,
        tier,
        rankingSummary,
        playtestNotes,
        locale,
      });

      res.json(draft);
    } catch (error) {
      console.error('POST /api-soulmini/ai/teardown-draft failed:', error);
      const message = error instanceof Error ? error.message : 'AI 初稿生成失败。';
      res.status(502).json({ error: message });
    }
  });

  // =========================================================================
  // 5. PERIODIC RANKING REPORTS API
  // =========================================================================
  app.get('/api-soulmini/reports', (req, res) => {
    try {
      const periodType = typeof req.query.period_type === 'string' ? req.query.period_type.trim() : '';
      const rows = db
        .prepare(
          `SELECT * FROM ranking_reports WHERE status = 'PUBLISHED' ORDER BY published_at DESC`
        )
        .all() as Array<Record<string, unknown>>;

      const allTeardowns = db
        .prepare(
          `SELECT ta.id, ta.slug, ta.title, ta.tier, ta.soul_hook, g.canonical_name as game_name, g.genre as game_genre
           FROM teardown_articles ta JOIN games g ON g.id = ta.game_id`
        )
        .all() as Array<{
        id: number;
        slug: string;
        title: string;
        tier: TeardownTier;
        soul_hook: string;
        game_name: string;
        game_genre: string;
      }>;
      const tdMap = new Map(allTeardowns.map((t) => [t.id, t]));

      let reports = rows.map((row) => {
        const relatedIds = safeJsonParse<number[]>(String(row.related_teardown_ids), []);
        return {
          id: Number(row.id),
          report_code: String(row.report_code),
          period_type: String(row.period_type) as ReportPeriodType,
          title: String(row.title),
          summary: String(row.summary ?? ''),
          metrics_json: safeJsonParse(String(row.metrics_json), {}),
          related_teardown_ids: relatedIds,
          related_teardowns: relatedIds
            .map((id) => tdMap.get(id))
            .filter((x): x is NonNullable<typeof x> => Boolean(x)),
          body_md: String(row.body_md),
          status: String(row.status),
          published_at: row.published_at ? String(row.published_at) : null,
          created_at: String(row.created_at),
          updated_at: String(row.updated_at),
        };
      });

      if (periodType && periodType !== 'ALL') {
        reports = reports.filter((r) => r.period_type === periodType);
      }

      res.json({ reports });
    } catch (error) {
      console.error('GET /api-soulmini/reports failed:', error);
      res.status(500).json({ error: '读取周期分析报告失败。' });
    }
  });

  // =========================================================================
  // 6. INGESTION HEALTH, CANDIDATE POOL & MANUAL CSV/JSON UPLOAD API
  // =========================================================================
  app.get('/api-soulmini/ingestion/runs', (_req, res) => {
    try {
      const runs = db
        .prepare(
          `SELECT id, run_date, board_type, source_type, status, item_count, error_log, created_at
           FROM crawl_runs ORDER BY run_date DESC, id DESC LIMIT 30`
        )
        .all();

      const candidates = (
        db
          .prepare(
            `SELECT
              e.id, e.event_date, e.board_type, e.game_id, e.event_type,
              e.current_rank, e.rank_jump, e.divergence_label, e.is_candidate,
              g.canonical_name, g.genre, g.monetization_type,
              (SELECT slug FROM teardown_articles WHERE game_id = g.id ORDER BY updated_at DESC LIMIT 1) as existing_teardown_slug
            FROM new_game_events e
            JOIN games g ON g.id = e.game_id
            WHERE e.is_candidate = 1
            ORDER BY e.event_date DESC, e.id DESC LIMIT 30`
          )
          .all() as Array<Record<string, unknown>>
      ).map((c) => ({
        ...c,
        is_candidate: Boolean(c.is_candidate),
      }));

      res.json({ runs, candidates });
    } catch (error) {
      console.error('GET /api-soulmini/ingestion/runs failed:', error);
      res.status(500).json({ error: '读取采集监控与黑马选题池失败。' });
    }
  });

  app.post('/api-soulmini/ingestion/candidates/:eventId/dismiss', (req, res) => {
    try {
      const eventId = Number(req.params.eventId);
      if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({ error: '无效的事件 ID。' });
      }
      db.prepare('UPDATE new_game_events SET is_candidate = 0 WHERE id = ?').run(eventId);
      res.json({ dismissed: true, eventId });
    } catch (error) {
      console.error('Dismiss candidate failed:', error);
      res.status(500).json({ error: '更新选题池状态失败。' });
    }
  });

  app.post('/api-soulmini/ingestion/upload', (req, res) => {
    try {
      const snapshotDate =
        typeof req.body?.snapshot_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.snapshot_date)
          ? req.body.snapshot_date
          : '';
      const boardType: BoardType = req.body?.board_type === 'popular' ? 'popular' : 'bestseller';
      const rawPayloadText =
        typeof req.body?.payload === 'string' ? req.body.payload : '';
      const minThreshold = Math.max(1, Math.min(100, Number(req.body?.min_threshold) || 3));

      if (!snapshotDate) {
        return res.status(400).json({ error: '请填写 YYYY-MM-DD 格式的快照日期。' });
      }

      const parsed = parseManualSnapshotPayload(rawPayloadText);
      if (parsed.error) {
        // Record failed staging run for auditability
        db.prepare(
          `INSERT INTO crawl_runs (run_date, board_type, source_type, status, item_count, error_log, raw_payload)
           VALUES (?, ?, 'MANUAL_UPLOAD', 'FAILED', 0, ?, ?)`
        ).run(snapshotDate, boardType, parsed.error, rawPayloadText.slice(0, 8000));
        return res.status(400).json({ error: parsed.error, status: 'FAILED' });
      }

      const validation = validateCrawlBatch(parsed.items, minThreshold);
      if (validation.status !== 'SUCCESS') {
        db.prepare(
          `INSERT INTO crawl_runs (run_date, board_type, source_type, status, item_count, error_log, raw_payload)
           VALUES (?, ?, 'MANUAL_UPLOAD', ?, ?, ?, ?)`
        ).run(
          snapshotDate,
          boardType,
          validation.status,
          validation.validItems.length,
          validation.errorLog,
          JSON.stringify(parsed.items)
        );
        return res.status(422).json({
          status: validation.status,
          item_count: validation.validItems.length,
          error: validation.errorLog,
        });
      }

      // Run transactional alias normalization + rule engine recalculation
      const txResult = db.transaction(() => {
        const aliasMerged: Array<{ raw: string; canonical: string }> = [];
        const newGamesCreated: string[] = [];

        const resolvedEntries: Array<{ game_id: number; rank_num: number; official_tag?: string; heat_index?: number }> = [];

        for (const item of validation.validItems) {
          let gameId: number | null = null;
          let canonicalName = item.game_name;

          // 1. Match by source_app_id first (PRD §2.2.2)
          if (item.app_id) {
            const byApp = db
              .prepare(
                `SELECT ga.game_id, g.canonical_name FROM game_aliases ga
                 JOIN games g ON g.id = ga.game_id WHERE ga.source_app_id = ? LIMIT 1`
              )
              .get(item.app_id) as { game_id: number; canonical_name: string } | undefined;
            if (byApp) {
              gameId = byApp.game_id;
              canonicalName = byApp.canonical_name;
            }
          }

          // 2. Match exact alias name
          if (!gameId) {
            const byAlias = db
              .prepare(
                `SELECT ga.game_id, g.canonical_name FROM game_aliases ga
                 JOIN games g ON g.id = ga.game_id WHERE ga.alias_name = ? LIMIT 1`
              )
              .get(item.game_name) as { game_id: number; canonical_name: string } | undefined;
            if (byAlias) {
              gameId = byAlias.game_id;
              canonicalName = byAlias.canonical_name;
            }
          }

          // 3. Normalize event/version suffixes & match canonical game
          const normalized = normalizeGameName(item.game_name);
          if (!gameId) {
            const byCanon = db
              .prepare('SELECT id, canonical_name FROM games WHERE canonical_name = ? LIMIT 1')
              .get(normalized) as { id: number; canonical_name: string } | undefined;
            if (byCanon) {
              gameId = byCanon.id;
              canonicalName = byCanon.canonical_name;
              db.prepare(
                'INSERT OR IGNORE INTO game_aliases (game_id, alias_name, source_app_id) VALUES (?, ?, ?)'
              ).run(gameId, item.game_name, item.app_id ?? null);
              if (item.game_name !== canonicalName) {
                aliasMerged.push({ raw: item.game_name, canonical: canonicalName });
              }
            }
          }

          // 4. Create new canonical game if genuinely unseen
          if (!gameId) {
            const info = db
              .prepare(
                `INSERT INTO games (canonical_name, publisher, genre, monetization_type, first_seen_date)
                 VALUES (?, ?, ?, ?, ?)`
              )
              .run(
                normalized,
                item.publisher || '未知厂商',
                item.genre || '未分类',
                normalizeMonetization(item.monetization_type),
                snapshotDate
              );
            gameId = Number(info.lastInsertRowid);
            canonicalName = normalized;
            db.prepare(
              'INSERT OR IGNORE INTO game_aliases (game_id, alias_name, source_app_id) VALUES (?, ?, ?)'
            ).run(gameId, item.game_name, item.app_id ?? null);
            if (item.game_name !== normalized) {
              db.prepare(
                'INSERT OR IGNORE INTO game_aliases (game_id, alias_name, source_app_id) VALUES (?, ?, ?)'
              ).run(gameId, normalized, item.app_id ?? null);
            }
            newGamesCreated.push(canonicalName);
          }

          resolvedEntries.push({
            game_id: gameId,
            rank_num: item.rank_num,
            official_tag: item.official_tag,
            heat_index: item.heat_index,
          });
        }

        // Gather previous snapshot & past 30 days history
        const prevDateRow = db
          .prepare(
            `SELECT MAX(snapshot_date) as d FROM daily_rankings
             WHERE board_type = ? AND snapshot_date < ?`
          )
          .get(boardType, snapshotDate) as { d: string | null };

        const yesterdayMap = new Map<number, PreviousSnapshotInfo>();
        if (prevDateRow?.d) {
          const prevRows = db
            .prepare(
              `SELECT game_id, rank_num, streak_days, raw_extra
               FROM daily_rankings WHERE board_type = ? AND snapshot_date = ?`
            )
            .all(boardType, prevDateRow.d) as Array<{
            game_id: number;
            rank_num: number;
            streak_days: number;
            raw_extra: string | null;
          }>;
          for (const pr of prevRows) {
            const extra = safeJsonParse<{ consecutive_trend?: number }>(pr.raw_extra, {});
            yesterdayMap.set(pr.game_id, {
              rank_num: pr.rank_num,
              streak_days: pr.streak_days,
              consecutive_trend: extra.consecutive_trend ?? 0,
            });
          }
        }

        const date3Row = db
          .prepare(
            `SELECT snapshot_date FROM daily_rankings
             WHERE board_type = ? AND snapshot_date < ?
             GROUP BY snapshot_date ORDER BY snapshot_date DESC LIMIT 1 OFFSET 2`
          )
          .get(boardType, snapshotDate) as { snapshot_date: string } | undefined;

        const rank3DaysAgoMap = new Map<number, number>();
        if (date3Row?.snapshot_date) {
          const rows3 = db
            .prepare(
              `SELECT game_id, rank_num FROM daily_rankings WHERE board_type = ? AND snapshot_date = ?`
            )
            .all(boardType, date3Row.snapshot_date) as Array<{ game_id: number; rank_num: number }>;
          for (const r3 of rows3) rank3DaysAgoMap.set(r3.game_id, r3.rank_num);
        }

        const seenRows = db
          .prepare(
            `SELECT DISTINCT game_id FROM daily_rankings
             WHERE board_type = ? AND snapshot_date < ?
             AND snapshot_date >= date(?, '-30 days')`
          )
          .all(boardType, snapshotDate, snapshotDate) as Array<{ game_id: number }>;
        const seenInPast30Days = new Set(seenRows.map((s) => s.game_id));

        const { records, events } = computeDailyMetricsAndEvents({
          snapshotDate,
          boardType,
          todayEntries: resolvedEntries,
          yesterdayMap,
          rank3DaysAgoMap,
          seenInPast30Days,
        });

        // Upsert official daily_rankings for this date+board
        db.prepare('DELETE FROM daily_rankings WHERE snapshot_date = ? AND board_type = ?').run(
          snapshotDate,
          boardType
        );
        db.prepare(
          `DELETE FROM new_game_events
           WHERE event_date = ? AND (board_type = ? OR event_type = 'BOARD_DIVERGENCE')`
        ).run(snapshotDate, boardType);

        const insRank = db.prepare(`
          INSERT INTO daily_rankings (
            snapshot_date, board_type, game_id, rank_num, prev_rank_num,
            rank_delta, streak_days, is_new_entry, raw_extra
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        const extraMap = new Map(resolvedEntries.map((e) => [e.game_id, e]));
        for (const rec of records) {
          const src = extraMap.get(rec.game_id);
          insRank.run(
            snapshotDate,
            boardType,
            rec.game_id,
            rec.rank_num,
            rec.prev_rank_num,
            rec.rank_delta,
            rec.streak_days,
            rec.is_new_entry ? 1 : 0,
            JSON.stringify({
              heat_index: src?.heat_index ?? Math.max(1200, 9950 - rec.rank_num * 58),
              official_tag: src?.official_tag,
              consecutive_trend: rec.consecutive_trend,
            })
          );
        }

        const insEvent = db.prepare(`
          INSERT INTO new_game_events (
            event_date, board_type, game_id, event_type, current_rank,
            rank_jump, divergence_label, is_candidate
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const ev of events) {
          insEvent.run(
            ev.event_date,
            ev.board_type,
            ev.game_id,
            ev.event_type,
            ev.current_rank,
            ev.rank_jump,
            ev.divergence_label,
            ev.is_candidate ? 1 : 0
          );
        }

        // Recompute dual-board divergence across both boards for snapshotDate
        const bestRows = db
          .prepare(
            `SELECT game_id, rank_num FROM daily_rankings WHERE snapshot_date = ? AND board_type = 'bestseller'`
          )
          .all(snapshotDate) as Array<{ game_id: number; rank_num: number }>;
        const popRows = db
          .prepare(
            `SELECT game_id, rank_num FROM daily_rankings WHERE snapshot_date = ? AND board_type = 'popular'`
          )
          .all(snapshotDate) as Array<{ game_id: number; rank_num: number }>;
        const divEvents = computeBoardDivergenceEvents(snapshotDate, bestRows, popRows);
        for (const dev of divEvents) {
          insEvent.run(
            dev.event_date,
            dev.board_type,
            dev.game_id,
            dev.event_type,
            dev.current_rank,
            dev.rank_jump,
            dev.divergence_label,
            dev.is_candidate ? 1 : 0
          );
        }

        // Record successful crawl_run
        db.prepare(
          `INSERT INTO crawl_runs (run_date, board_type, source_type, status, item_count, error_log, raw_payload)
           VALUES (?, ?, 'MANUAL_UPLOAD', 'SUCCESS', ?, ?, ?)`
        ).run(
          snapshotDate,
          boardType,
          records.length,
          validation.errorLog,
          JSON.stringify(validation.validItems)
        );

        // Refresh factual L1 radar brief for snapshotDate
        const bestTop3 = (
          db
            .prepare(
              `SELECT g.canonical_name FROM daily_rankings dr JOIN games g ON g.id = dr.game_id
               WHERE dr.snapshot_date = ? AND dr.board_type = 'bestseller' ORDER BY dr.rank_num ASC LIMIT 3`
            )
            .all(snapshotDate) as Array<{ canonical_name: string }>
        ).map((r) => r.canonical_name);
        const popTop3 = (
          db
            .prepare(
              `SELECT g.canonical_name FROM daily_rankings dr JOIN games g ON g.id = dr.game_id
               WHERE dr.snapshot_date = ? AND dr.board_type = 'popular' ORDER BY dr.rank_num ASC LIMIT 3`
            )
            .all(snapshotDate) as Array<{ canonical_name: string }>
        ).map((r) => r.canonical_name);
        const allDayEvents = db
          .prepare(
            `SELECT e.event_type, e.board_type, e.current_rank, e.rank_jump, e.divergence_label, g.canonical_name
             FROM new_game_events e JOIN games g ON g.id = e.game_id WHERE e.event_date = ?`
          )
          .all(snapshotDate) as Array<{
          event_type: string;
          board_type: BoardType;
          current_rank: number;
          rank_jump: number | null;
          divergence_label: string | null;
          canonical_name: string;
        }>;
        const factualBrief = composeFactualRadarBrief({
          snapshotDate,
          bestsellerTop3: bestTop3,
          popularTop3: popTop3,
          newEntries: allDayEvents
            .filter((e) => e.event_type === 'NEW_ENTRY')
            .map((e) => ({ name: e.canonical_name, board: e.board_type, rank: e.current_rank })),
          surges: allDayEvents
            .filter((e) => e.event_type === 'SURGE')
            .map((e) => ({
              name: e.canonical_name,
              board: e.board_type,
              rank: e.current_rank,
              jump: e.rank_jump ?? 0,
            })),
          divergences: allDayEvents
            .filter((e) => e.event_type === 'BOARD_DIVERGENCE')
            .map((e) => ({ name: e.canonical_name, label: e.divergence_label || '' })),
        });
        db.prepare(
          `INSERT OR REPLACE INTO radar_briefs (snapshot_date, content, generated_by, updated_at)
           VALUES (?, ?, 'RULE_ENGINE', datetime('now'))`
        ).run(snapshotDate, factualBrief);

        return {
          status: 'SUCCESS' as const,
          snapshot_date: snapshotDate,
          board_type: boardType,
          ingested_count: records.length,
          alias_merged: aliasMerged,
          new_games_created: newGamesCreated,
          triggered_events: events.length + divEvents.length,
        };
      })();

      res.status(201).json(txResult);
    } catch (error) {
      console.error('POST /api-soulmini/ingestion/upload failed:', error);
      res.status(500).json({ error: '手动补录解析与入库失败。' });
    }
  });

  // =========================================================================
  // VITE DEV MIDDLEWARE / PRODUCTION STATIC
  // =========================================================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SoulMini Intelligence server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
