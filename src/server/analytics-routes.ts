import crypto from 'crypto';
import type Database from 'better-sqlite3';
import type { Express, Request } from 'express';

const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;
const STATIC_ASSET_RE = /\.(?:js|mjs|cjs|css|map|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|eot|json|xml|txt)$/i;
const OWN_HOSTS = new Set(['neosoul.me', 'www.neosoul.me', 'localhost', '127.0.0.1']);

export function getShanghaiDate(now: Date = new Date()): string {
  return new Date(now.getTime() + SHANGHAI_OFFSET_MS).toISOString().slice(0, 10);
}

function getShanghaiDateDaysAgo(daysAgo: number, now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + SHANGHAI_OFFSET_MS - daysAgo * 86_400_000);
  return shifted.toISOString().slice(0, 10);
}

export function normalizePagePath(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let cleaned = raw.trim();
  if (!cleaned) return null;

  // Strip protocol + host if a full URL was accidentally passed
  if (/^https?:\/\//i.test(cleaned)) {
    try {
      cleaned = new URL(cleaned).pathname;
    } catch {
      return null;
    }
  }

  // Strip query string and hash
  cleaned = cleaned.split('#')[0].split('?')[0].trim();
  if (!cleaned.startsWith('/')) cleaned = `/${cleaned}`;
  cleaned = cleaned.replace(/\/{2,}/g, '/');
  if (cleaned.length > 1 && cleaned.endsWith('/')) {
    cleaned = cleaned.slice(0, -1);
  }

  if (cleaned.startsWith('/api-soulmini')) return null;
  if (STATIC_ASSET_RE.test(cleaned)) return null;
  if (cleaned.length > 200) cleaned = cleaned.slice(0, 200);

  return cleaned;
}

export function extractReferrerHost(rawReferrer: unknown, requestHost?: string): string {
  if (typeof rawReferrer !== 'string' || !rawReferrer.trim()) return '(direct)';
  try {
    const parsed = new URL(rawReferrer.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '(direct)';
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const normalizedReqHost = (requestHost || '').split(':')[0].toLowerCase().replace(/^www\./, '');
    if (!host || OWN_HOSTS.has(host) || (normalizedReqHost && host === normalizedReqHost)) {
      return '(direct)';
    }
    return host.slice(0, 120);
  } catch {
    return '(direct)';
  }
}

export function classifyUserAgent(ua: string): 'bot' | 'mobile' | 'tablet' | 'desktop' | 'other' {
  const lower = (ua || '').toLowerCase();
  if (!lower) return 'other';
  if (/(bot|crawler|spider|slurp|bingpreview|facebookexternalhit|twitterbot|whatsapp|telegrambot|headlesschrome|lighthouse|curl|wget|python-requests|go-http-client)/i.test(lower)) {
    return 'bot';
  }
  if (/(ipad|tablet|playbook|silk|kindle)/i.test(lower) || (/android/i.test(lower) && !/mobile/i.test(lower))) {
    return 'tablet';
  }
  if (/(iphone|ipod|android.*mobile|windows phone|blackberry|micromessenger|mobile)/i.test(lower)) {
    return 'mobile';
  }
  if (/(mozilla|chrome|safari|firefox|edg|opera|macintosh|windows nt|linux x86_64)/i.test(lower)) {
    return 'desktop';
  }
  return 'other';
}

function getClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  if (Array.isArray(xff) && xff.length > 0) {
    return xff[0].split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function computeVisitorHash(viewDate: string, clientIp: string, userAgent: string): string {
  const salt = process.env.ANALYTICS_SALT || 'soulmini-cookieless-analytics-v1';
  return crypto
    .createHash('sha256')
    .update(`${salt}|${viewDate}|${clientIp}|${userAgent}`)
    .digest('hex')
    .slice(0, 16);
}

/**
 * Registers cookieless lightweight page-view tracking and read-only summary endpoints.
 */
export function registerAnalyticsRoutes(app: Express, db: Database.Database): void {
  const insertViewStmt = db.prepare(`
    INSERT INTO page_views (view_date, path, referrer_host, ua_type, visitor_hash)
    VALUES (?, ?, ?, ?, ?)
  `);

  app.post('/api-soulmini/analytics/track', (req, res) => {
    try {
      const normalizedPath = normalizePagePath(req.body?.path);
      if (!normalizedPath) {
        return res.status(400).json({ error: 'Invalid page path.' });
      }

      const viewDate = getShanghaiDate();
      const rawReferrer =
        typeof req.body?.referrer === 'string' ? req.body.referrer : req.get('referer') || '';
      const referrerHost = extractReferrerHost(rawReferrer, req.get('host'));
      const userAgent = (req.get('user-agent') || '').slice(0, 512);
      const uaType = classifyUserAgent(userAgent);
      const clientIp = getClientIp(req);
      const visitorHash = computeVisitorHash(viewDate, clientIp, userAgent);

      insertViewStmt.run(viewDate, normalizedPath, referrerHost, uaType, visitorHash);

      res.status(201).json({
        ok: true,
        view_date: viewDate,
        path: normalizedPath,
        referrer_host: referrerHost,
        ua_type: uaType,
      });
    } catch (error) {
      console.error('POST /api-soulmini/analytics/track failed:', error);
      res.status(500).json({ error: '记录访问统计失败。' });
    }
  });

  app.get('/api-soulmini/analytics/summary', (req, res) => {
    try {
      const parsedDays = Number(req.query.days);
      const days = Number.isFinite(parsedDays)
        ? Math.max(1, Math.min(365, Math.floor(parsedDays)))
        : 30;

      const endDate = getShanghaiDate();
      const startDate = getShanghaiDateDaysAgo(days - 1);

      const totals = db
        .prepare(
          `SELECT COUNT(*) as total_pv, COUNT(DISTINCT visitor_hash) as total_uv
           FROM page_views
           WHERE view_date >= ? AND view_date <= ?`
        )
        .get(startDate, endDate) as { total_pv: number; total_uv: number };

      const todayStats = db
        .prepare(
          `SELECT COUNT(*) as pv, COUNT(DISTINCT visitor_hash) as uv
           FROM page_views
           WHERE view_date = ?`
        )
        .get(endDate) as { pv: number; uv: number };

      const dailyTrend = db
        .prepare(
          `SELECT view_date as date, COUNT(*) as pv, COUNT(DISTINCT visitor_hash) as uv
           FROM page_views
           WHERE view_date >= ? AND view_date <= ?
           GROUP BY view_date
           ORDER BY view_date ASC`
        )
        .all(startDate, endDate) as Array<{ date: string; pv: number; uv: number }>;

      const topReferrers = db
        .prepare(
          `SELECT referrer_host, COUNT(*) as pv, COUNT(DISTINCT visitor_hash) as uv
           FROM page_views
           WHERE view_date >= ? AND view_date <= ?
           GROUP BY referrer_host
           ORDER BY pv DESC, uv DESC
           LIMIT 20`
        )
        .all(startDate, endDate) as Array<{ referrer_host: string; pv: number; uv: number }>;

      const topPaths = db
        .prepare(
          `SELECT path, COUNT(*) as pv, COUNT(DISTINCT visitor_hash) as uv
           FROM page_views
           WHERE view_date >= ? AND view_date <= ?
           GROUP BY path
           ORDER BY pv DESC, uv DESC
           LIMIT 30`
        )
        .all(startDate, endDate) as Array<{ path: string; pv: number; uv: number }>;

      const uaBreakdown = db
        .prepare(
          `SELECT ua_type, COUNT(*) as pv, COUNT(DISTINCT visitor_hash) as uv
           FROM page_views
           WHERE view_date >= ? AND view_date <= ?
           GROUP BY ua_type
           ORDER BY pv DESC`
        )
        .all(startDate, endDate) as Array<{ ua_type: string; pv: number; uv: number }>;

      res.json({
        days,
        start_date: startDate,
        end_date: endDate,
        total_pv: Number(totals?.total_pv ?? 0),
        total_uv: Number(totals?.total_uv ?? 0),
        today: {
          date: endDate,
          pv: Number(todayStats?.pv ?? 0),
          uv: Number(todayStats?.uv ?? 0),
        },
        daily_trend: dailyTrend,
        top_referrers: topReferrers,
        top_paths: topPaths,
        ua_breakdown: uaBreakdown,
      });
    } catch (error) {
      console.error('GET /api-soulmini/analytics/summary failed:', error);
      res.status(500).json({ error: '读取访问统计汇总失败。' });
    }
  });
}
