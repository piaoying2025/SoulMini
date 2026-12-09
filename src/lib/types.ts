export type BoardType = 'bestseller' | 'popular';
export type MonetizationType = 'IAA' | 'IAP' | 'HYBRID' | 'UNKNOWN';
export type CrawlSourceType = 'AUTO_SCRAPER' | 'MANUAL_UPLOAD';
export type CrawlStatus = 'SUCCESS' | 'PARTIAL' | 'FAILED';
export type GameEventType = 'NEW_ENTRY' | 'SURGE' | 'BOARD_DIVERGENCE';
export type TeardownTier = 'MICRO_15MIN' | 'DEEP_DIVE';
export type PublishStatus = 'DRAFT' | 'PUBLISHED';
export type ReportPeriodType = 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'HALF_YEAR';

export interface Game {
  id: number;
  canonical_name: string;
  publisher: string;
  genre: string;
  monetization_type: MonetizationType;
  first_seen_date: string;
  created_at: string;
  updated_at: string;
}

export interface GameAlias {
  id: number;
  game_id: number;
  alias_name: string;
  source_app_id: string | null;
  created_at: string;
}

export interface CrawlRun {
  id: number;
  run_date: string;
  board_type: BoardType;
  source_type: CrawlSourceType;
  status: CrawlStatus;
  item_count: number;
  error_log: string | null;
  raw_payload: unknown;
  created_at: string;
}

export interface DailyRankingRow {
  id: number;
  snapshot_date: string;
  board_type: BoardType;
  game_id: number;
  rank_num: number;
  prev_rank_num: number | null;
  rank_delta: number | null;
  streak_days: number;
  is_new_entry: boolean;
  raw_extra: {
    heat_index?: number;
    official_tag?: string;
    consecutive_trend?: number; // positive = consecutive rise days, negative = consecutive drop days
  } | null;
  // Joined fields
  canonical_name: string;
  publisher: string;
  genre: string;
  monetization_type: MonetizationType;
  signals: GameEventSummary[];
  teardown_slug: string | null;
  teardown_tier: TeardownTier | null;
}

export interface GameEventSummary {
  id: number;
  event_date: string;
  board_type: BoardType;
  game_id: number;
  canonical_name?: string;
  genre?: string;
  monetization_type?: MonetizationType;
  event_type: GameEventType;
  current_rank: number;
  rank_jump: number | null;
  divergence_label?: string | null;
  is_candidate: boolean;
}

export interface FeasibilityDimension {
  score: number; // 1-5
  reason: string;
}

export interface FeasibilityScores {
  art: FeasibilityDimension;
  mechanic: FeasibilityDimension;
  ua: FeasibilityDimension;
  depth: FeasibilityDimension;
}

export interface TeardownSection {
  key: string;
  title: string;
  subtitle?: string;
  md: string;
}

export interface TeardownArticle {
  id: number;
  slug: string;
  tier: TeardownTier;
  game_id: number;
  game_name?: string;
  game_genre?: string;
  game_publisher?: string;
  game_monetization?: MonetizationType;
  title: string;
  soul_hook: string;
  feasibility_scores: FeasibilityScores;
  sections_json: TeardownSection[];
  tags: string[];
  status: PublishStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReportGenreShare {
  genre: string;
  bestseller_pct: number;
  popular_pct: number;
  change_pct: number;
}

export interface ReportDivergencePoint {
  game_id: number;
  name: string;
  genre: string;
  bestseller_rank: number;
  popular_rank: number;
  quadrant: '双榜头部' | '高流量/待深挖变现' | '高ARPU/核心洗量型' | '腰部稳态';
}

export interface ReportDarkHorse {
  game_id: number;
  name: string;
  genre: string;
  peak_rank: number;
  board_type: BoardType;
  highlight: string;
  teardown_slug?: string | null;
}

export interface ReportMetrics {
  new_entry_ratio: number;
  top10_concentration: number;
  dual_board_overlap_pct: number;
  dark_horse_count: number;
  genre_shares: ReportGenreShare[];
  divergence_points: ReportDivergencePoint[];
  dark_horses: ReportDarkHorse[];
}

export interface RankingReport {
  id: number;
  report_code: string;
  period_type: ReportPeriodType;
  title: string;
  summary: string;
  metrics_json: ReportMetrics;
  related_teardown_ids: number[];
  related_teardowns?: Array<{
    id: number;
    slug: string;
    title: string;
    tier: TeardownTier;
    soul_hook: string;
    game_name: string;
    game_genre: string;
  }>;
  body_md: string;
  status: PublishStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RadarBrief {
  snapshot_date: string;
  locale?: string;
  content: string;
  generated_by: 'RULE_ENGINE' | 'GEMINI_AI' | 'PRE_SEEDED';
  updated_at: string;
}

export interface TranslatedTeardownPayload {
  title: string;
  soul_hook: string;
  feasibility_reasons: {
    art: string;
    mechanic: string;
    ua: string;
    depth: string;
  };
  sections_json: TeardownSection[];
  tags: string[];
}

export interface TranslatedReportPayload {
  title: string;
  summary: string;
  body_md: string;
  dark_horse_highlights?: Record<string, string>;
}

export interface TranslationApiResponse<T> {
  cached: boolean;
  locale: string;
  translation: T | null;
  generated_by?: string;
  updated_at?: string;
}

export interface RadarResponse {
  snapshot_date: string;
  available_dates: string[];
  board_type: BoardType;
  rankings: DailyRankingRow[];
  events: GameEventSummary[];
  brief: RadarBrief;
  kpis: {
    total_tracked: number;
    new_entry_count: number;
    surge_count: number;
    divergence_count: number;
    candidate_pool_count: number;
  };
}

export interface GameDetailResponse {
  game: Game;
  aliases: GameAlias[];
  history: Array<{
    snapshot_date: string;
    bestseller_rank: number | null;
    popular_rank: number | null;
    bestseller_delta: number | null;
    popular_delta: number | null;
  }>;
  events: GameEventSummary[];
  teardowns: Array<{
    id: number;
    slug: string;
    tier: TeardownTier;
    title: string;
    soul_hook: string;
    published_at: string | null;
  }>;
  reports: Array<{
    id: number;
    report_code: string;
    period_type: ReportPeriodType;
    title: string;
    published_at: string | null;
  }>;
}

export interface RawRankItem {
  rank_num: number;
  game_name: string;
  publisher?: string;
  genre?: string;
  monetization_type?: MonetizationType;
  app_id?: string | null;
  heat_index?: number;
  official_tag?: string;
}
