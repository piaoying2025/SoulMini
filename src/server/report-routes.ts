import type Database from 'better-sqlite3';
import type { Express } from 'express';
import type {
  PublishStatus,
  ReportMetrics,
  ReportPeriodType,
  TeardownTier,
} from '../lib/types';

export const VALID_REPORT_PERIODS = ['WEEKLY', 'MONTHLY', 'QUARTERLY', 'HALF_YEAR'] as const;

const REPORT_CODE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{1,63}$/;

interface RelatedTeardownSummary {
  id: number;
  slug: string;
  title: string;
  tier: TeardownTier;
  soul_hook: string;
  game_name: string;
  game_genre: string;
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function isValidPeriodType(value: unknown): value is ReportPeriodType {
  return typeof value === 'string' && (VALID_REPORT_PERIODS as readonly string[]).includes(value);
}

function nowUtcTimestamp(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function normalizeTeardownIds(input: unknown): number[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<number>();
  const ids: number[] = [];
  for (const item of input) {
    const n = Number(item);
    if (Number.isInteger(n) && n > 0 && !seen.has(n)) {
      seen.add(n);
      ids.push(n);
    }
  }
  return ids;
}

/**
 * Normalizes partial or untrusted metrics_json payloads so frontend charts and cards
 * always receive required numeric and array fields without losing extra metadata.
 */
export function normalizeReportMetrics(input: unknown): ReportMetrics {
  const obj =
    input && typeof input === 'object' && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};

  const numOrZero = (val: unknown): number =>
    typeof val === 'number' && Number.isFinite(val) ? val : 0;

  return {
    ...obj,
    new_entry_ratio: numOrZero(obj.new_entry_ratio),
    top10_concentration: numOrZero(obj.top10_concentration),
    dual_board_overlap_pct: numOrZero(obj.dual_board_overlap_pct),
    dark_horse_count: numOrZero(obj.dark_horse_count),
    genre_shares: Array.isArray(obj.genre_shares) ? obj.genre_shares : [],
    divergence_points: Array.isArray(obj.divergence_points) ? obj.divergence_points : [],
    dark_horses: Array.isArray(obj.dark_horses) ? obj.dark_horses : [],
  };
}

/**
 * Registers GET/POST/PUT/DELETE endpoints for periodic ranking reports.
 */
export function registerReportRoutes(app: Express, db: Database.Database): void {
  const getTeardownMap = (): Map<number, RelatedTeardownSummary> => {
    const allTeardowns = db
      .prepare(
        `SELECT ta.id, ta.slug, ta.title, ta.tier, ta.soul_hook, g.canonical_name as game_name, g.genre as game_genre
         FROM teardown_articles ta JOIN games g ON g.id = ta.game_id`
      )
      .all() as RelatedTeardownSummary[];
    return new Map(allTeardowns.map((item) => [item.id, item]));
  };

  const hydrateReport = (
    row: Record<string, unknown>,
    tdMap: Map<number, RelatedTeardownSummary>
  ) => {
    const relatedIds = normalizeTeardownIds(
      safeJsonParse<unknown>(String(row.related_teardown_ids ?? '[]'), [])
    );
    const rawMetrics = safeJsonParse<unknown>(String(row.metrics_json ?? '{}'), {});

    return {
      id: Number(row.id),
      report_code: String(row.report_code),
      period_type: String(row.period_type) as ReportPeriodType,
      title: String(row.title),
      summary: String(row.summary ?? ''),
      metrics_json: normalizeReportMetrics(rawMetrics),
      related_teardown_ids: relatedIds,
      related_teardowns: relatedIds
        .map((id) => tdMap.get(id))
        .filter((item): item is RelatedTeardownSummary => Boolean(item)),
      body_md: String(row.body_md),
      status: String(row.status) as PublishStatus,
      published_at: row.published_at ? String(row.published_at) : null,
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    };
  };

  const findReportByCodeOrId = (codeOrId: string): Record<string, unknown> | undefined => {
    const byCode = db
      .prepare('SELECT * FROM ranking_reports WHERE report_code = ?')
      .get(codeOrId) as Record<string, unknown> | undefined;
    if (byCode) return byCode;

    if (/^\d+$/.test(codeOrId)) {
      return db
        .prepare('SELECT * FROM ranking_reports WHERE id = ?')
        .get(Number(codeOrId)) as Record<string, unknown> | undefined;
    }
    return undefined;
  };

  app.get('/api-soulmini/reports', (req, res) => {
    try {
      const periodType = typeof req.query.period_type === 'string' ? req.query.period_type.trim() : '';
      const rawStatus = typeof req.query.status === 'string' ? req.query.status.trim() : 'PUBLISHED';
      const statusFilter =
        rawStatus === 'ALL' || rawStatus === 'DRAFT' || rawStatus === 'PUBLISHED'
          ? rawStatus
          : 'PUBLISHED';

      const rows = db
        .prepare(
          `SELECT * FROM ranking_reports
           ORDER BY COALESCE(published_at, updated_at) DESC, id DESC`
        )
        .all() as Array<Record<string, unknown>>;

      const tdMap = getTeardownMap();
      let reports = rows.map((row) => hydrateReport(row, tdMap));

      if (statusFilter !== 'ALL') {
        reports = reports.filter((r) => r.status === statusFilter);
      }
      if (periodType && periodType !== 'ALL') {
        reports = reports.filter((r) => r.period_type === periodType);
      }

      res.json({ reports });
    } catch (error) {
      console.error('GET /api-soulmini/reports failed:', error);
      res.status(500).json({ error: '读取周期分析报告失败。' });
    }
  });

  app.get('/api-soulmini/reports/:codeOrId', (req, res) => {
    try {
      const row = findReportByCodeOrId(req.params.codeOrId);
      if (!row) {
        return res.status(404).json({ error: '周期分析报告不存在。' });
      }
      const tdMap = getTeardownMap();
      res.json(hydrateReport(row, tdMap));
    } catch (error) {
      console.error('GET /api-soulmini/reports/:codeOrId failed:', error);
      res.status(500).json({ error: '读取周期分析报告详情失败。' });
    }
  });

  app.post('/api-soulmini/reports', (req, res) => {
    try {
      const {
        report_code,
        period_type,
        title,
        summary,
        metrics_json,
        related_teardown_ids,
        body_md,
        status,
        published_at,
      } = req.body ?? {};

      const code = typeof report_code === 'string' ? report_code.trim() : '';
      if (!REPORT_CODE_RE.test(code)) {
        return res.status(400).json({
          error: 'report_code 必填，仅支持 2-64 位字母、数字、点、下划线或连字符（如 2026-W50）。',
        });
      }
      if (!isValidPeriodType(period_type)) {
        return res.status(400).json({
          error: 'period_type 必须为 WEEKLY、MONTHLY、QUARTERLY 或 HALF_YEAR。',
        });
      }
      if (typeof title !== 'string' || title.trim().length < 4) {
        return res.status(400).json({ error: '报告标题不少于 4 个字符。' });
      }
      if (typeof body_md !== 'string' || body_md.trim().length < 10) {
        return res.status(400).json({ error: '报告正文 body_md 不少于 10 个字符。' });
      }

      const duplicate = db
        .prepare('SELECT id FROM ranking_reports WHERE report_code = ?')
        .get(code) as { id: number } | undefined;
      if (duplicate) {
        return res.status(409).json({
          error: '该 report_code 已存在，请使用 PUT /api-soulmini/reports/:code 更新。',
        });
      }

      const publishStatus: PublishStatus = status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
      const customPublishedAt =
        typeof published_at === 'string' && published_at.trim() ? published_at.trim() : '';
      const nextPublishedAt =
        publishStatus === 'PUBLISHED' ? customPublishedAt || nowUtcTimestamp() : null;

      const normalizedMetrics = normalizeReportMetrics(metrics_json);
      const relatedIds = normalizeTeardownIds(related_teardown_ids);
      const cleanSummary = typeof summary === 'string' ? summary.trim() : '';

      const result = db
        .prepare(
          `INSERT INTO ranking_reports (
            report_code, period_type, title, summary, metrics_json,
            related_teardown_ids, body_md, status, published_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          code,
          period_type,
          title.trim(),
          cleanSummary,
          JSON.stringify(normalizedMetrics),
          JSON.stringify(relatedIds),
          body_md.trim(),
          publishStatus,
          nextPublishedAt
        );

      const created = db
        .prepare('SELECT * FROM ranking_reports WHERE id = ?')
        .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
      const tdMap = getTeardownMap();
      res.status(201).json(hydrateReport(created, tdMap));
    } catch (error) {
      console.error('POST /api-soulmini/reports failed:', error);
      res.status(500).json({ error: '创建周期分析报告失败。' });
    }
  });

  app.put('/api-soulmini/reports/:codeOrId', (req, res) => {
    try {
      const existing = findReportByCodeOrId(req.params.codeOrId);
      if (!existing) {
        return res.status(404).json({ error: '周期分析报告不存在。' });
      }

      const {
        period_type,
        title,
        summary,
        metrics_json,
        related_teardown_ids,
        body_md,
        status,
        published_at,
      } = req.body ?? {};

      if (period_type !== undefined && !isValidPeriodType(period_type)) {
        return res.status(400).json({
          error: 'period_type 必须为 WEEKLY、MONTHLY、QUARTERLY 或 HALF_YEAR。',
        });
      }
      if (title !== undefined && (typeof title !== 'string' || title.trim().length < 4)) {
        return res.status(400).json({ error: '报告标题不少于 4 个字符。' });
      }
      if (body_md !== undefined && (typeof body_md !== 'string' || body_md.trim().length < 10)) {
        return res.status(400).json({ error: '报告正文 body_md 不少于 10 个字符。' });
      }

      const nextPeriodType = period_type !== undefined ? period_type : String(existing.period_type);
      const nextTitle = title !== undefined ? title.trim() : String(existing.title);
      const nextSummary =
        summary !== undefined
          ? typeof summary === 'string'
            ? summary.trim()
            : ''
          : String(existing.summary ?? '');
      const nextMetricsJson =
        metrics_json !== undefined
          ? JSON.stringify(normalizeReportMetrics(metrics_json))
          : String(existing.metrics_json);
      const nextRelatedIdsJson =
        related_teardown_ids !== undefined
          ? JSON.stringify(normalizeTeardownIds(related_teardown_ids))
          : String(existing.related_teardown_ids);
      const nextBodyMd = body_md !== undefined ? body_md.trim() : String(existing.body_md);

      const nextStatus: PublishStatus =
        status === 'PUBLISHED' || status === 'DRAFT'
          ? status
          : (String(existing.status) as PublishStatus);

      const explicitPublishedAt =
        typeof published_at === 'string' && published_at.trim() ? published_at.trim() : '';
      const nextPublishedAt =
        nextStatus === 'PUBLISHED'
          ? explicitPublishedAt ||
            (existing.published_at ? String(existing.published_at) : nowUtcTimestamp())
          : null;

      db.prepare(
        `UPDATE ranking_reports
         SET period_type = ?, title = ?, summary = ?, metrics_json = ?,
             related_teardown_ids = ?, body_md = ?, status = ?, published_at = ?,
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        nextPeriodType,
        nextTitle,
        nextSummary,
        nextMetricsJson,
        nextRelatedIdsJson,
        nextBodyMd,
        nextStatus,
        nextPublishedAt,
        Number(existing.id)
      );

      const textChanged =
        nextTitle !== String(existing.title) ||
        nextSummary !== String(existing.summary ?? '') ||
        nextBodyMd !== String(existing.body_md);
      if (textChanged) {
        db.prepare(
          `DELETE FROM content_translations WHERE entity_type = 'REPORT' AND entity_key = ?`
        ).run(String(existing.report_code));
      }

      const updated = db
        .prepare('SELECT * FROM ranking_reports WHERE id = ?')
        .get(Number(existing.id)) as Record<string, unknown>;
      const tdMap = getTeardownMap();
      res.json(hydrateReport(updated, tdMap));
    } catch (error) {
      console.error('PUT /api-soulmini/reports/:codeOrId failed:', error);
      res.status(500).json({ error: '更新周期分析报告失败。' });
    }
  });

  app.delete('/api-soulmini/reports/:codeOrId', (req, res) => {
    try {
      const existing = findReportByCodeOrId(req.params.codeOrId);
      if (!existing) {
        return res.status(404).json({ error: '周期分析报告不存在。' });
      }
      const id = Number(existing.id);
      const reportCode = String(existing.report_code);

      db.transaction(() => {
        db.prepare('DELETE FROM ranking_reports WHERE id = ?').run(id);
        db.prepare(
          `DELETE FROM content_translations WHERE entity_type = 'REPORT' AND entity_key = ?`
        ).run(reportCode);
      })();

      res.json({ deleted: true, id, report_code: reportCode });
    } catch (error) {
      console.error('DELETE /api-soulmini/reports/:codeOrId failed:', error);
      res.status(500).json({ error: '删除周期分析报告失败。' });
    }
  });
}
