import type Database from 'better-sqlite3';
import type { Express } from 'express';
import { resolveLocale } from '../lib/i18n';
import type {
  FeasibilityScores,
  TeardownSection,
  TranslatedReportPayload,
  TranslatedTeardownPayload,
} from '../lib/types';
import { translateReportWithAI, translateTeardownWithAI } from './ai';

function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function registerTranslationRoutes(app: Express, db: Database.Database): void {
  app.get('/api-soulmini/teardowns/:slug/translation', (req, res) => {
    try {
      const slug = req.params.slug;
      const locale = resolveLocale(typeof req.query.locale === 'string' ? req.query.locale : 'zh-CN');
      if (locale === 'zh-CN') {
        return res.json({ cached: false, locale, translation: null });
      }
      const row = db
        .prepare(
          `SELECT payload_json, generated_by, updated_at
           FROM content_translations
           WHERE entity_type = 'TEARDOWN' AND entity_key = ? AND locale = ?`
        )
        .get(slug, locale) as { payload_json: string; generated_by: string; updated_at: string } | undefined;

      if (!row) return res.json({ cached: false, locale, translation: null });

      return res.json({
        cached: true,
        locale,
        translation: safeJson<TranslatedTeardownPayload | null>(row.payload_json, null),
        generated_by: row.generated_by,
        updated_at: row.updated_at,
      });
    } catch (error) {
      console.error('GET /api-soulmini/teardowns/:slug/translation failed:', error);
      res.status(500).json({ error: 'Failed to read cached translation.' });
    }
  });

  app.post('/api-soulmini/teardowns/:slug/translate', async (req, res) => {
    try {
      const slug = req.params.slug;
      const locale = resolveLocale(typeof req.body?.locale === 'string' ? req.body.locale : 'en');
      const force = Boolean(req.body?.force);

      if (locale === 'zh-CN') {
        return res.status(400).json({ error: 'Source article is already in zh-CN.' });
      }

      if (!force) {
        const cached = db
          .prepare(
            `SELECT payload_json, generated_by, updated_at
             FROM content_translations
             WHERE entity_type = 'TEARDOWN' AND entity_key = ? AND locale = ?`
          )
          .get(slug, locale) as { payload_json: string; generated_by: string; updated_at: string } | undefined;
        if (cached) {
          return res.json({
            cached: true,
            locale,
            translation: safeJson<TranslatedTeardownPayload | null>(cached.payload_json, null),
            generated_by: cached.generated_by,
            updated_at: cached.updated_at,
          });
        }
      }

      const article = db
        .prepare('SELECT title, soul_hook, feasibility_scores, sections_json, tags FROM teardown_articles WHERE slug = ?')
        .get(slug) as
        | { title: string; soul_hook: string; feasibility_scores: string; sections_json: string; tags: string }
        | undefined;
      if (!article) return res.status(404).json({ error: 'Teardown article not found.' });

      const translation = await translateTeardownWithAI({
        locale,
        title: article.title,
        soul_hook: article.soul_hook,
        feasibility_scores: safeJson<FeasibilityScores>(article.feasibility_scores, {
          art: { score: 3, reason: '' },
          mechanic: { score: 3, reason: '' },
          ua: { score: 3, reason: '' },
          depth: { score: 3, reason: '' },
        }),
        sections_json: safeJson<TeardownSection[]>(article.sections_json, []),
        tags: safeJson<string[]>(article.tags, []),
      });

      const now = new Date().toISOString();
      db.prepare(
        `INSERT OR REPLACE INTO content_translations (entity_type, entity_key, locale, payload_json, generated_by, updated_at)
         VALUES ('TEARDOWN', ?, ?, ?, 'GEMINI_AI', ?)`
      ).run(slug, locale, JSON.stringify(translation), now);

      res.json({ cached: false, locale, translation, generated_by: 'GEMINI_AI', updated_at: now });
    } catch (error) {
      console.error('POST /api-soulmini/teardowns/:slug/translate failed:', error);
      res.status(502).json({ error: error instanceof Error ? error.message : 'AI translation failed.' });
    }
  });

  app.get('/api-soulmini/reports/:code/translation', (req, res) => {
    try {
      const code = req.params.code;
      const locale = resolveLocale(typeof req.query.locale === 'string' ? req.query.locale : 'zh-CN');
      if (locale === 'zh-CN') return res.json({ cached: false, locale, translation: null });

      const row = db
        .prepare(
          `SELECT payload_json, generated_by, updated_at
           FROM content_translations
           WHERE entity_type = 'REPORT' AND entity_key = ? AND locale = ?`
        )
        .get(code, locale) as { payload_json: string; generated_by: string; updated_at: string } | undefined;

      if (!row) return res.json({ cached: false, locale, translation: null });

      return res.json({
        cached: true,
        locale,
        translation: safeJson<TranslatedReportPayload | null>(row.payload_json, null),
        generated_by: row.generated_by,
        updated_at: row.updated_at,
      });
    } catch (error) {
      console.error('GET /api-soulmini/reports/:code/translation failed:', error);
      res.status(500).json({ error: 'Failed to read cached report translation.' });
    }
  });

  app.post('/api-soulmini/reports/:code/translate', async (req, res) => {
    try {
      const code = req.params.code;
      const locale = resolveLocale(typeof req.body?.locale === 'string' ? req.body.locale : 'en');
      const force = Boolean(req.body?.force);

      if (locale === 'zh-CN') {
        return res.status(400).json({ error: 'Source report is already in zh-CN.' });
      }

      if (!force) {
        const cached = db
          .prepare(
            `SELECT payload_json, generated_by, updated_at
             FROM content_translations
             WHERE entity_type = 'REPORT' AND entity_key = ? AND locale = ?`
          )
          .get(code, locale) as { payload_json: string; generated_by: string; updated_at: string } | undefined;
        if (cached) {
          return res.json({
            cached: true,
            locale,
            translation: safeJson<TranslatedReportPayload | null>(cached.payload_json, null),
            generated_by: cached.generated_by,
            updated_at: cached.updated_at,
          });
        }
      }

      const report = db
        .prepare('SELECT title, summary, body_md FROM ranking_reports WHERE report_code = ?')
        .get(code) as { title: string; summary: string; body_md: string } | undefined;
      if (!report) return res.status(404).json({ error: 'Report not found.' });

      const translation = await translateReportWithAI({
        locale,
        title: report.title,
        summary: report.summary ?? '',
        body_md: report.body_md,
      });

      const now = new Date().toISOString();
      db.prepare(
        `INSERT OR REPLACE INTO content_translations (entity_type, entity_key, locale, payload_json, generated_by, updated_at)
         VALUES ('REPORT', ?, ?, ?, 'GEMINI_AI', ?)`
      ).run(code, locale, JSON.stringify(translation), now);

      res.json({ cached: false, locale, translation, generated_by: 'GEMINI_AI', updated_at: now });
    } catch (error) {
      console.error('POST /api-soulmini/reports/:code/translate failed:', error);
      res.status(502).json({ error: error instanceof Error ? error.message : 'AI report translation failed.' });
    }
  });
}
