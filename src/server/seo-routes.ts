import type Database from 'better-sqlite3';
import type { Express } from 'express';

const DEFAULT_BASE_URL = 'https://neosoul.me';
const SITE_NAME = '魂游小游戏情报局';
const SITEMAP_XMLNS = ['http:', '', 'www.sitemaps.org', 'schemas', 'sitemap', '0.9'].join('/');

function getBaseUrl(): string {
  const raw = (process.env.APP_URL || DEFAULT_BASE_URL).trim();
  return raw.replace(/\/+$/, '');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toIsoDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const match = raw.match(/^\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : null;
}

export interface SpaPageMeta {
  title: string;
  description: string;
}

/**
 * Resolves dynamic <title> and OG/meta description for direct URL visits so
 * search engines and link-preview bots see accurate metadata without JS execution.
 */
export function resolveSpaPageMeta(db: Database.Database, pathname: string): SpaPageMeta | null {
  const cleanPath = pathname.split('?')[0].replace(/\/+$/, '') || '/';

  const reportMatch = cleanPath.match(/^\/reports\/([^/]+)$/);
  if (reportMatch) {
    const code = decodeURIComponent(reportMatch[1]);
    const row = db
      .prepare('SELECT report_code, title, summary FROM ranking_reports WHERE report_code = ? AND status = ?')
      .get(code, 'PUBLISHED') as { report_code: string; title: string; summary: string | null } | undefined;
    if (row) {
      return {
        title: `${row.title} (${row.report_code}) | 双榜报告 | ${SITE_NAME}`,
        description: (row.summary || row.title).slice(0, 180),
      };
    }
    return {
      title: `双榜报告 (${code}) | ${SITE_NAME}`,
      description: '微信小游戏畅销榜与人气榜周期变迁复盘与品类格局分析。',
    };
  }

  const teardownMatch = cleanPath.match(/^\/teardowns\/([^/]+)$/);
  if (teardownMatch) {
    const slug = decodeURIComponent(teardownMatch[1]);
    const row = db
      .prepare('SELECT title, soul_hook FROM teardown_articles WHERE slug = ? AND status = ?')
      .get(slug, 'PUBLISHED') as { title: string; soul_hook: string } | undefined;
    if (row) {
      return {
        title: `${row.title} | 机制拆解 | ${SITE_NAME}`,
        description: (row.soul_hook || row.title).slice(0, 180),
      };
    }
    return {
      title: `机制拆解 | ${SITE_NAME}`,
      description: '面向微信小游戏开发者的前 15 分钟体验实录与核心循环深度机制拆解。',
    };
  }

  if (cleanPath === '/reports') {
    return {
      title: `双榜报告 | ${SITE_NAME}`,
      description: '从周度异动到半年格局：微信小游戏畅销榜与人气榜周期变迁报告。',
    };
  }
  if (cleanPath === '/teardowns') {
    return {
      title: `机制拆解库 | ${SITE_NAME}`,
      description: '拆穿爆款表象，看清核心循环、商业化闭环与中小团队可复用度。',
    };
  }
  if (cleanPath === '/search') {
    return {
      title: `全库检索 | ${SITE_NAME}`,
      description: '按标准游戏名、马甲别名、品类与变现模式检索微信小游戏档案与机制拆解。',
    };
  }

  return null;
}

export function injectHtmlMeta(html: string, meta: SpaPageMeta): string {
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);

  let result = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  result = result.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  result = result.replace(
    /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  result = result.replace(
    /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  return result;
}

/**
 * Registers /robots.txt and dynamic /sitemap.xml endpoints.
 */
export function registerSeoRoutes(app: Express, db: Database.Database): void {
  app.get('/robots.txt', (_req, res) => {
    const baseUrl = getBaseUrl();
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api-soulmini/',
      'Disallow: /editorial',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ];
    res.type('text/plain; charset=utf-8').send(lines.join('\n'));
  });

  app.get('/sitemap.xml', (_req, res) => {
    try {
      const baseUrl = getBaseUrl();
      const latestRadar = db
        .prepare('SELECT MAX(snapshot_date) as d FROM daily_rankings')
        .get() as { d: string | null } | undefined;
      const latestDate = toIsoDate(latestRadar?.d) || new Date().toISOString().slice(0, 10);

      const reports = db
        .prepare(
          `SELECT report_code, COALESCE(updated_at, published_at) as lastmod
           FROM ranking_reports
           WHERE status = 'PUBLISHED'
           ORDER BY COALESCE(published_at, updated_at) DESC`
        )
        .all() as Array<{ report_code: string; lastmod: string | null }>;

      const teardowns = db
        .prepare(
          `SELECT slug, COALESCE(updated_at, published_at) as lastmod
           FROM teardown_articles
           WHERE status = 'PUBLISHED'
           ORDER BY COALESCE(published_at, updated_at) DESC`
        )
        .all() as Array<{ slug: string; lastmod: string | null }>;

      const urls: Array<{ loc: string; lastmod?: string | null; changefreq: string; priority: string }> = [
        { loc: `${baseUrl}/`, lastmod: latestDate, changefreq: 'daily', priority: '1.0' },
        { loc: `${baseUrl}/reports`, lastmod: latestDate, changefreq: 'weekly', priority: '0.9' },
        { loc: `${baseUrl}/teardowns`, lastmod: latestDate, changefreq: 'weekly', priority: '0.9' },
        { loc: `${baseUrl}/search`, lastmod: latestDate, changefreq: 'weekly', priority: '0.7' },
      ];

      for (const rep of reports) {
        urls.push({
          loc: `${baseUrl}/reports/${encodeURIComponent(rep.report_code)}`,
          lastmod: toIsoDate(rep.lastmod),
          changefreq: 'monthly',
          priority: '0.85',
        });
      }

      for (const td of teardowns) {
        urls.push({
          loc: `${baseUrl}/teardowns/${encodeURIComponent(td.slug)}`,
          lastmod: toIsoDate(td.lastmod),
          changefreq: 'monthly',
          priority: '0.85',
        });
      }

      const xmlEntries = urls
        .map((u) => {
          const lastmodTag = u.lastmod ? `<lastmod>${escapeXml(u.lastmod)}</lastmod>` : '';
          return `  <url><loc>${escapeXml(u.loc)}</loc>${lastmodTag}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`;
        })
        .join('\n');

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="${SITEMAP_XMLNS}">\n${xmlEntries}\n</urlset>\n`;
      res.type('application/xml; charset=utf-8').send(xml);
    } catch (error) {
      console.error('GET /sitemap.xml failed:', error);
      res.status(500).type('text/plain').send('Failed to generate sitemap.');
    }
  });
}
