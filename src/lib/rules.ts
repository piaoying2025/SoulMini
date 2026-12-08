import type {
  BoardType,
  CrawlStatus,
  GameEventType,
  MonetizationType,
  RawRankItem,
} from './types';

/**
 * Normalizes WeChat Mini-Game names by stripping seasonal/event suffixes,
 * parenthetical marketing tags, and stray punctuation so renamed apps do not
 * falsely trigger NEW_ENTRY dark-horse alerts.
 */
const SUFFIX_PATTERNS: RegExp[] = [
  /[（(【\[][^）)】\]]*(?:周年|新春|春节|夏日|暑期|冬日|冰雪|国庆|中秋|万圣|圣诞|赛季|联动|福利|官方|正版|测试|先锋|特供|狂欢|盛典|怀旧|经典|重制|全新|版本|版|服)[^）)】\]]*[）)】\]]/g,
  /[-—·:：\s]+(?:(?:第?[一二三四五六七八九十0-9]+)?(?:周年庆?版?|新春版?|春节版?|冰雪节版?|夏日版?|赛季版?|联动版?|福利版?|官方正版|正版|畅玩版?|极速版?|怀旧版?|公测版?))$/g,
  /(?:周年庆版|周年版|新春版|春节版|福利版|官方正版|赛季版|联动版|极速版)$/g,
];

export function normalizeGameName(rawName: string): string {
  let cleaned = (rawName ?? '').trim();
  if (!cleaned) return '';

  for (const pattern of SUFFIX_PATTERNS) {
    cleaned = cleaned.replace(pattern, '');
  }

  cleaned = cleaned
    .replace(/\s+/g, ' ')
    .replace(/[-—·:：\s]+$/g, '')
    .trim();

  return cleaned || rawName.trim();
}

export interface BatchValidationResult {
  status: CrawlStatus;
  validItems: RawRankItem[];
  errorLog: string | null;
}

/**
 * Staging integrity guard (PRD §2.2.1):
 * Blocks publishing to daily_rankings when captured rows fall below threshold
 * or when required fields (rank_num, game_name) have excessive null/invalid rates.
 */
export function validateCrawlBatch(
  items: RawRankItem[],
  expectedMinCount = 10
): BatchValidationResult {
  if (!Array.isArray(items) || items.length === 0) {
    return {
      status: 'FAILED',
      validItems: [],
      errorLog: '原始报文为空，未解析到任何有效榜单条目。',
    };
  }

  const validItems: RawRankItem[] = [];
  const seenRanks = new Set<number>();
  let invalidCount = 0;

  for (const item of items) {
    const rankNum = Number(item?.rank_num);
    const name = typeof item?.game_name === 'string' ? item.game_name.trim() : '';
    if (!Number.isInteger(rankNum) || rankNum <= 0 || !name) {
      invalidCount += 1;
      continue;
    }
    if (seenRanks.has(rankNum)) {
      invalidCount += 1;
      continue;
    }
    seenRanks.add(rankNum);
    validItems.push({
      rank_num: rankNum,
      game_name: name,
      publisher: item.publisher?.trim() || '未知厂商',
      genre: item.genre?.trim() || '未分类',
      monetization_type: normalizeMonetization(item.monetization_type),
      app_id: item.app_id?.trim() || null,
      heat_index: typeof item.heat_index === 'number' ? item.heat_index : undefined,
      official_tag: item.official_tag?.trim() || undefined,
    });
  }

  validItems.sort((a, b) => a.rank_num - b.rank_num);

  const nullRatio = invalidCount / items.length;
  if (validItems.length === 0 || nullRatio > 0.35) {
    return {
      status: 'FAILED',
      validItems,
      errorLog: `核心字段异常率过高（无效 ${invalidCount}/${items.length} 条），已拦截正式表写入。`,
    };
  }

  if (validItems.length < expectedMinCount) {
    return {
      status: 'PARTIAL',
      validItems,
      errorLog: `有效抓取条数（${validItems.length}）低于完整性阈值（${expectedMinCount}），已标记为 PARTIAL 并阻断正式表覆盖。`,
    };
  }

  return {
    status: 'SUCCESS',
    validItems,
    errorLog: invalidCount > 0 ? `已自动过滤 ${invalidCount} 条重复或空值记录。` : null,
  };
}

export function normalizeMonetization(value?: string): MonetizationType {
  const upper = (value ?? '').trim().toUpperCase();
  if (upper === 'IAA' || upper === 'IAP' || upper === 'HYBRID') {
    return upper;
  }
  if (upper.includes('混合')) return 'HYBRID';
  if (upper.includes('广告')) return 'IAA';
  if (upper.includes('内购')) return 'IAP';
  return 'UNKNOWN';
}

export interface ComputedRankRecord {
  game_id: number;
  rank_num: number;
  prev_rank_num: number | null;
  rank_delta: number | null;
  streak_days: number;
  is_new_entry: boolean;
  consecutive_trend: number;
}

export interface ComputedEventRecord {
  event_date: string;
  board_type: BoardType;
  game_id: number;
  event_type: GameEventType;
  current_rank: number;
  rank_jump: number | null;
  divergence_label: string | null;
  is_candidate: boolean;
}

export interface PreviousSnapshotInfo {
  rank_num: number;
  streak_days: number;
  consecutive_trend: number;
}

/**
 * PRD §1.4 Module 1 quantitative dark-horse & new entry detection engine:
 * - NEW_ENTRY: not ranked in past 30 days AND enters bestseller Top 100 or popular Top 50.
 * - SURGE: single-day jump >= 25 OR 3-day cumulative rise >= 40 AND current rank <= 50.
 */
export function computeDailyMetricsAndEvents(params: {
  snapshotDate: string;
  boardType: BoardType;
  todayEntries: Array<{ game_id: number; rank_num: number }>;
  yesterdayMap: Map<number, PreviousSnapshotInfo>;
  rank3DaysAgoMap: Map<number, number>;
  seenInPast30Days: Set<number>;
}): {
  records: ComputedRankRecord[];
  events: ComputedEventRecord[];
} {
  const {
    snapshotDate,
    boardType,
    todayEntries,
    yesterdayMap,
    rank3DaysAgoMap,
    seenInPast30Days,
  } = params;

  const records: ComputedRankRecord[] = [];
  const events: ComputedEventRecord[] = [];

  for (const entry of todayEntries) {
    const prev = yesterdayMap.get(entry.game_id) ?? null;
    const prevRank = prev ? prev.rank_num : null;
    const rankDelta = prevRank !== null ? prevRank - entry.rank_num : null;
    const streakDays = prev ? prev.streak_days + 1 : 1;

    let consecutiveTrend = 0;
    if (rankDelta !== null && rankDelta > 0) {
      consecutiveTrend = prev && prev.consecutive_trend > 0 ? prev.consecutive_trend + 1 : 1;
    } else if (rankDelta !== null && rankDelta < 0) {
      consecutiveTrend = prev && prev.consecutive_trend < 0 ? prev.consecutive_trend - 1 : -1;
    }

    const wasSeenRecently = seenInPast30Days.has(entry.game_id);
    const meetsNewThreshold =
      boardType === 'bestseller' ? entry.rank_num <= 100 : entry.rank_num <= 50;
    const isNewEntry = !wasSeenRecently && meetsNewThreshold;

    records.push({
      game_id: entry.game_id,
      rank_num: entry.rank_num,
      prev_rank_num: prevRank,
      rank_delta: rankDelta,
      streak_days: streakDays,
      is_new_entry: isNewEntry,
      consecutive_trend: consecutiveTrend,
    });

    if (isNewEntry) {
      events.push({
        event_date: snapshotDate,
        board_type: boardType,
        game_id: entry.game_id,
        event_type: 'NEW_ENTRY',
        current_rank: entry.rank_num,
        rank_jump: null,
        divergence_label: null,
        is_candidate: true,
      });
    }

    const rank3DaysAgo = rank3DaysAgoMap.get(entry.game_id) ?? null;
    const threeDayGain =
      rank3DaysAgo !== null ? rank3DaysAgo - entry.rank_num : null;

    const isSingleDaySurge = rankDelta !== null && rankDelta >= 25;
    const isThreeDaySurge =
      threeDayGain !== null && threeDayGain >= 40 && entry.rank_num <= 50;

    if (isSingleDaySurge || isThreeDaySurge) {
      events.push({
        event_date: snapshotDate,
        board_type: boardType,
        game_id: entry.game_id,
        event_type: 'SURGE',
        current_rank: entry.rank_num,
        rank_jump: isSingleDaySurge ? rankDelta : threeDayGain,
        divergence_label: null,
        is_candidate: true,
      });
    }
  }

  return { records, events };
}

/**
 * PRD §1.4 Module 1 Dual-Board Divergence signal:
 * - Popular <= 30 AND (Bestseller > 100 or unranked) => "高流量/待深挖变现"
 * - Bestseller <= 30 AND (Popular > 80 or unranked) => "高 ARPU/核心洗量型"
 */
export function computeBoardDivergenceEvents(
  snapshotDate: string,
  bestsellerRows: Array<{ game_id: number; rank_num: number }>,
  popularRows: Array<{ game_id: number; rank_num: number }>
): ComputedEventRecord[] {
  const bestMap = new Map<number, number>();
  for (const r of bestsellerRows) bestMap.set(r.game_id, r.rank_num);

  const popMap = new Map<number, number>();
  for (const r of popularRows) popMap.set(r.game_id, r.rank_num);

  const events: ComputedEventRecord[] = [];

  for (const r of popularRows) {
    if (r.rank_num <= 30) {
      const bestRank = bestMap.get(r.game_id);
      if (bestRank === undefined || bestRank > 100) {
        events.push({
          event_date: snapshotDate,
          board_type: 'popular',
          game_id: r.game_id,
          event_type: 'BOARD_DIVERGENCE',
          current_rank: r.rank_num,
          rank_jump: null,
          divergence_label: '高流量/待深挖变现',
          is_candidate: true,
        });
      }
    }
  }

  for (const r of bestsellerRows) {
    if (r.rank_num <= 30) {
      const popRank = popMap.get(r.game_id);
      if (popRank === undefined || popRank > 80) {
        events.push({
          event_date: snapshotDate,
          board_type: 'bestseller',
          game_id: r.game_id,
          event_type: 'BOARD_DIVERGENCE',
          current_rank: r.rank_num,
          rank_jump: null,
          divergence_label: '高 ARPU/核心洗量型',
          is_candidate: true,
        });
      }
    }
  }

  return events;
}

/**
 * Parses manual upload CSV or JSON payload into RawRankItem[].
 * Supports CSV header: rank_num,game_name,publisher,genre,monetization_type,app_id
 */
export function parseManualSnapshotPayload(rawText: string): {
  items: RawRankItem[];
  format: 'JSON' | 'CSV';
  error?: string;
} {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed) {
    return { items: [], format: 'JSON', error: '上传内容不能为空。' };
  }

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : parsed?.items;
      if (!Array.isArray(arr)) {
        return {
          items: [],
          format: 'JSON',
          error: 'JSON 须为榜单对象数组或包含 items 数组的对象。',
        };
      }
      return { items: arr as RawRankItem[], format: 'JSON' };
    } catch {
      return { items: [], format: 'JSON', error: 'JSON 语法格式错误，请检查括号与引号。' };
    }
  }

  // Parse CSV
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return {
      items: [],
      format: 'CSV',
      error: 'CSV 至少需包含表头行与一条数据行。',
    };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const rankIdx = headers.findIndex((h) => h === 'rank_num' || h === 'rank' || h === '排名');
  const nameIdx = headers.findIndex((h) => h === 'game_name' || h === 'name' || h === '游戏名');
  if (rankIdx === -1 || nameIdx === -1) {
    return {
      items: [],
      format: 'CSV',
      error: 'CSV 表头必须包含 rank_num（排名）与 game_name（游戏名）列。',
    };
  }

  const pubIdx = headers.findIndex((h) => h === 'publisher' || h === '厂商');
  const genreIdx = headers.findIndex((h) => h === 'genre' || h === '品类');
  const monIdx = headers.findIndex((h) => h === 'monetization_type' || h === '变现');
  const appIdx = headers.findIndex((h) => h === 'app_id' || h === 'appid');

  const items: RawRankItem[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(',').map((c) => c.trim());
    items.push({
      rank_num: Number(cols[rankIdx]),
      game_name: cols[nameIdx] ?? '',
      publisher: pubIdx >= 0 ? cols[pubIdx] : undefined,
      genre: genreIdx >= 0 ? cols[genreIdx] : undefined,
      monetization_type: monIdx >= 0 ? normalizeMonetization(cols[monIdx]) : undefined,
      app_id: appIdx >= 0 ? cols[appIdx] : undefined,
    });
  }

  return { items, format: 'CSV' };
}

/**
 * Strictly factual L1 daily radar brief generator (zero fabricated gameplay claims).
 */
export function composeFactualRadarBrief(params: {
  snapshotDate: string;
  bestsellerTop3: string[];
  popularTop3: string[];
  newEntries: Array<{ name: string; board: BoardType; rank: number }>;
  surges: Array<{ name: string; board: BoardType; rank: number; jump: number }>;
  divergences: Array<{ name: string; label: string }>;
}): string {
  const { snapshotDate, bestsellerTop3, popularTop3, newEntries, surges, divergences } = params;
  const parts: string[] = [];

  if (bestsellerTop3.length > 0) {
    parts.push(`${snapshotDate} 畅销榜前三为${bestsellerTop3.join('、')}`);
  }
  if (popularTop3.length > 0) {
    parts.push(`人气榜前三为${popularTop3.join('、')}`);
  }
  if (surges.length > 0) {
    const topSurge = surges[0];
    const boardLabel = topSurge.board === 'bestseller' ? '畅销榜' : '人气榜';
    parts.push(
      `异动黑马《${topSurge.name}》在${boardLabel}飙升 ${topSurge.jump} 位至第 ${topSurge.rank} 名`
    );
  }
  if (newEntries.length > 0) {
    const firstNew = newEntries[0];
    const boardLabel = firstNew.board === 'bestseller' ? '畅销榜' : '人气榜';
    parts.push(
      `新游《${firstNew.name}》破冰进入${boardLabel}第 ${firstNew.rank} 名（当日共 ${newEntries.length} 款新晋）`
    );
  }
  if (divergences.length > 0) {
    parts.push(
      `双榜背离监测到 ${divergences.length} 款异构产品（含《${divergences[0].name}》属${divergences[0].label}）`
    );
  }

  return `${parts.join('；')}。`;
}
