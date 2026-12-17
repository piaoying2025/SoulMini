import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'soulmini.db');

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  initSchema(db);
  dbInstance = db;
  return db;
}

function initSchema(db: Database.Database): void {
  db.exec(`
    -- 1. 游戏主档表 (games)
    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      canonical_name TEXT NOT NULL UNIQUE,
      publisher TEXT DEFAULT '未知厂商',
      genre TEXT DEFAULT '未分类',
      monetization_type TEXT DEFAULT 'UNKNOWN',
      first_seen_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- 2. 游戏别名与实体对齐表 (game_aliases)
    CREATE TABLE IF NOT EXISTS game_aliases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      alias_name TEXT NOT NULL UNIQUE,
      source_app_id TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- 3. 采集批次与健康度监控表 (crawl_runs)
    CREATE TABLE IF NOT EXISTS crawl_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_date TEXT NOT NULL,
      board_type TEXT NOT NULL,
      source_type TEXT NOT NULL,
      status TEXT NOT NULL,
      item_count INTEGER DEFAULT 0,
      error_log TEXT,
      raw_payload TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- 4. 每日榜单快照表 (daily_rankings)
    CREATE TABLE IF NOT EXISTS daily_rankings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      snapshot_date TEXT NOT NULL,
      board_type TEXT NOT NULL,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      rank_num INTEGER NOT NULL,
      prev_rank_num INTEGER,
      rank_delta INTEGER,
      streak_days INTEGER DEFAULT 1,
      is_new_entry INTEGER DEFAULT 0,
      raw_extra TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE (snapshot_date, board_type, game_id)
    );

    -- 5. 新品上榜与黑马异动事件表 (new_game_events)
    CREATE TABLE IF NOT EXISTS new_game_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_date TEXT NOT NULL,
      board_type TEXT NOT NULL,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      current_rank INTEGER NOT NULL,
      rank_jump INTEGER,
      divergence_label TEXT,
      is_candidate INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- 6. 开发者机制拆解表 (teardown_articles)
    CREATE TABLE IF NOT EXISTS teardown_articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      tier TEXT NOT NULL,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      soul_hook TEXT NOT NULL,
      feasibility_scores TEXT NOT NULL,
      sections_json TEXT NOT NULL,
      tags TEXT DEFAULT '[]',
      status TEXT DEFAULT 'DRAFT',
      published_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- 7. 周期榜单分析与变迁报告表 (ranking_reports)
    CREATE TABLE IF NOT EXISTS ranking_reports (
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

    -- L1 每日自动化异动快评缓存表
    CREATE TABLE IF NOT EXISTS radar_briefs (
      snapshot_date TEXT PRIMARY KEY,
      content TEXT NOT NULL,
      generated_by TEXT DEFAULT 'RULE_ENGINE',
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- 按语种缓存的每日异动快评表
    CREATE TABLE IF NOT EXISTS radar_brief_translations (
      snapshot_date TEXT NOT NULL,
      locale TEXT NOT NULL,
      content TEXT NOT NULL,
      generated_by TEXT DEFAULT 'RULE_ENGINE',
      updated_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (snapshot_date, locale)
    );

    -- 拆解正文与周期报告多语种译文缓存表
    CREATE TABLE IF NOT EXISTS content_translations (
      entity_type TEXT NOT NULL,
      entity_key TEXT NOT NULL,
      locale TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      generated_by TEXT DEFAULT 'GEMINI_AI',
      updated_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (entity_type, entity_key, locale)
    );

    -- 轻量匿名访问统计表（无 Cookie、不存真实 IP 原文）
    CREATE TABLE IF NOT EXISTS page_views (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      view_date TEXT NOT NULL,
      path TEXT NOT NULL,
      referrer_host TEXT DEFAULT '(direct)',
      ua_type TEXT DEFAULT 'desktop',
      visitor_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- 核心查询索引
    CREATE INDEX IF NOT EXISTS idx_rankings_date_board
      ON daily_rankings(snapshot_date DESC, board_type, rank_num);
    CREATE INDEX IF NOT EXISTS idx_rankings_game_history
      ON daily_rankings(game_id, board_type, snapshot_date DESC);
    CREATE INDEX IF NOT EXISTS idx_events_date_type
      ON new_game_events(event_date DESC, event_type);
    CREATE INDEX IF NOT EXISTS idx_teardowns_tier_status
      ON teardown_articles(tier, status, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_reports_period_status
      ON ranking_reports(period_type, status, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_translations_lookup
      ON content_translations(entity_type, entity_key, locale);
    CREATE INDEX IF NOT EXISTS idx_page_views_date
      ON page_views(view_date DESC);
    CREATE INDEX IF NOT EXISTS idx_page_views_path
      ON page_views(view_date DESC, path);
    CREATE INDEX IF NOT EXISTS idx_page_views_visitor
      ON page_views(view_date, visitor_hash);
  `);
}
