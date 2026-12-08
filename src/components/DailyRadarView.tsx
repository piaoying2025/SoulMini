import { useEffect, useState } from 'react';
import { ArrowUpRight, RefreshCw, Search, Sparkles } from 'lucide-react';
import type { BoardType, DailyRankingRow, RadarResponse } from '../lib/types';

interface DailyRadarViewProps {
  onOpenGame: (gameId: number) => void;
  onOpenTeardown: (slug: string) => void;
  onOpenEditorialForGame: (gameId: number) => void;
}

const GENRES = ['ALL', '塔防', 'Roguelike', '搜打撤', '模拟经营', '消除', 'SLG', '放置RPG', '益智解谜'];
const MONETIZATIONS = [
  { id: 'ALL', label: '全部变现' },
  { id: 'HYBRID', label: '混合变现' },
  { id: 'IAP', label: 'IAP 内购' },
  { id: 'IAA', label: 'IAA 广告' },
];
const SIGNALS = [
  { id: 'ALL', label: '全部信号' },
  { id: 'NEW_ENTRY', label: '新游破冰' },
  { id: 'SURGE', label: '异动黑马' },
  { id: 'BOARD_DIVERGENCE', label: '双榜背离' },
];

export function formatMonetizationLabel(type: string): string {
  if (type === 'HYBRID') return '混合变现';
  if (type === 'IAA') return 'IAA 广告';
  if (type === 'IAP') return 'IAP 内购';
  return '待观测';
}

export function DailyRadarView({
  onOpenGame,
  onOpenTeardown,
  onOpenEditorialForGame,
}: DailyRadarViewProps) {
  const [boardType, setBoardType] = useState<BoardType>('bestseller');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [genre, setGenre] = useState<string>('ALL');
  const [monetization, setMonetization] = useState<string>('ALL');
  const [signal, setSignal] = useState<string>('ALL');
  const [query, setQuery] = useState<string>('');
  const [data, setData] = useState<RadarResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [aiRefreshing, setAiRefreshing] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      board_type: boardType,
      genre,
      monetization,
      signal,
    });
    if (selectedDate) params.set('date', selectedDate);
    if (query.trim()) params.set('q', query.trim());

    fetch(`/api/radar?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || '加载日榜雷达失败');
        setData(json as RadarResponse);
        if (!selectedDate && json.snapshot_date) {
          setSelectedDate(json.snapshot_date);
        }
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : '加载日榜雷达失败');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [boardType, selectedDate, genre, monetization, signal, query]);

  const handleRefreshAiBrief = async () => {
    if (!data?.snapshot_date || aiRefreshing) return;
    setAiRefreshing(true);
    setAiError(null);
    try {
      const res = await fetch('/api/radar/brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshot_date: data.snapshot_date }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'AI 快评生成失败');
      }
      setData((prev) => (prev ? { ...prev, brief: json } : prev));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI 快评生成失败');
    } finally {
      setAiRefreshing(false);
    }
  };

  const resetFilters = () => {
    setGenre('ALL');
    setMonetization('ALL');
    setSignal('ALL');
    setQuery('');
  };

  const renderRankDelta = (row: DailyRankingRow) => {
    if (row.is_new_entry) {
      return <span className="font-mono text-xs font-semibold text-[#1D4ED8]">新晋破冰</span>;
    }
    if (row.rank_delta === null || row.rank_delta === 0) {
      return <span className="font-mono text-xs text-slate-400">持平</span>;
    }
    if (row.rank_delta > 0) {
      return (
        <span className="font-mono text-xs font-semibold text-[#15803D] tabular-nums">
          ↑ +{row.rank_delta}
        </span>
      );
    }
    return (
      <span className="font-mono text-xs font-medium text-[#BE123C] tabular-nums">
        ↓ {row.rank_delta}
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Masthead & L1 Automated Daily Briefing */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-slate-500">
                每日日榜异动雷达 · 畅销与人气双榜交叉 · 严格基于事实快照
              </p>
              <button
                type="button"
                onClick={handleRefreshAiBrief}
                disabled={aiRefreshing || !data}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {aiRefreshing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {aiRefreshing ? '生成事实快评中...' : 'AI 生成 100 字事实快评'}
              </button>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              今日微信小游戏榜单异动与黑马雷达
            </h1>
            <p className="text-[15px] leading-relaxed text-slate-700">
              {data?.brief?.content || '正在加载当日双榜事实快评...'}
            </p>
            {aiError && (
              <p role="alert" className="text-xs text-[#BE123C] pt-1">
                {aiError}
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono tabular-nums text-slate-700 font-medium">
                快照日期：{data?.snapshot_date || '--'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                摘要来源：{data?.brief?.generated_by === 'GEMINI_AI' ? 'AI 事实提炼' : '规则引擎自动汇总'}
              </span>
              <span aria-hidden="true">·</span>
              <span>变现模式标注均为行业观测估算</span>
            </div>
          </div>
        </div>

        {/* Quantitative Signal Summary Strip (4 interactive quick-filter buttons) */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-2 gap-3 content-between">
          <button
            type="button"
            onClick={() => setSignal((prev) => (prev === 'NEW_ENTRY' ? 'ALL' : 'NEW_ENTRY'))}
            aria-pressed={signal === 'NEW_ENTRY'}
            className={`text-left p-2.5 rounded-md transition-colors cursor-pointer ${
              signal === 'NEW_ENTRY' ? 'bg-blue-50/80 ring-1 ring-[#1D4ED8]/40' : 'hover:bg-slate-50'
            }`}
          >
            <p className="text-xs text-slate-500">新游破冰</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#1D4ED8] tabular-nums">
              {data?.kpis.new_entry_count ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">点击直达新晋榜单</p>
          </button>
          <button
            type="button"
            onClick={() => setSignal((prev) => (prev === 'SURGE' ? 'ALL' : 'SURGE'))}
            aria-pressed={signal === 'SURGE'}
            className={`text-left p-2.5 rounded-md transition-colors cursor-pointer ${
              signal === 'SURGE' ? 'bg-emerald-50/80 ring-1 ring-[#15803D]/40' : 'hover:bg-slate-50'
            }`}
          >
            <p className="text-xs text-slate-500">异动黑马</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#15803D] tabular-nums">
              {data?.kpis.surge_count ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">单日≥25 或 3日≥40</p>
          </button>
          <button
            type="button"
            onClick={() =>
              setSignal((prev) => (prev === 'BOARD_DIVERGENCE' ? 'ALL' : 'BOARD_DIVERGENCE'))
            }
            aria-pressed={signal === 'BOARD_DIVERGENCE'}
            className={`text-left p-2.5 rounded-md transition-colors cursor-pointer border-t border-slate-100 ${
              signal === 'BOARD_DIVERGENCE'
                ? 'bg-amber-50/80 ring-1 ring-[#B45309]/40'
                : 'hover:bg-slate-50'
            }`}
          >
            <p className="text-xs text-slate-500">双榜背离信号</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#B45309] tabular-nums">
              {data?.kpis.divergence_count ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">高流量 vs 高ARPU</p>
          </button>
          <button
            type="button"
            onClick={resetFilters}
            className="text-left p-2.5 rounded-md transition-colors cursor-pointer border-t border-slate-100 hover:bg-slate-50"
          >
            <p className="text-xs text-slate-500">选题池待拆解</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
              {data?.kpis.candidate_pool_count ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">规则引擎自动入池</p>
          </button>
        </div>
      </section>

      {/* Filter & Board Toolbar */}
      <section aria-label="榜单筛选栏" className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Dual-Board Segmented Control */}
          <div
            role="tablist"
            aria-label="榜单类型切换"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={boardType === 'bestseller'}
              onClick={() => setBoardType('bestseller')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                boardType === 'bestseller'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              微信畅销榜
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={boardType === 'popular'}
              onClick={() => setBoardType('popular')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                boardType === 'popular'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              微信人气榜
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
            {/* Search Input */}
            <div className="relative w-full sm:w-60">
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <label htmlFor="radar-search" className="sr-only">
                搜索游戏名或厂商
              </label>
              <input
                id="radar-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="筛选游戏名 / 厂商..."
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:border-[#1D4ED8] focus:outline-none transition-colors"
              />
            </div>

            {/* Date Picker */}
            <div className="flex items-center gap-2">
              <label htmlFor="radar-date" className="text-xs text-slate-500 whitespace-nowrap">
                日期
              </label>
              <select
                id="radar-date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="font-mono text-xs bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-700 focus:border-[#1D4ED8] focus:outline-none cursor-pointer"
              >
                {(data?.available_dates ?? []).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Monetization Filter */}
            <div className="flex items-center gap-2">
              <label htmlFor="radar-monetization" className="sr-only">
                变现模式筛选
              </label>
              <select
                id="radar-monetization"
                value={monetization}
                onChange={(e) => setMonetization(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-700 focus:border-[#1D4ED8] focus:outline-none cursor-pointer"
              >
                {MONETIZATIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Signal Filter */}
            <div className="flex items-center gap-2">
              <label htmlFor="radar-signal" className="sr-only">
                异动信号筛选
              </label>
              <select
                id="radar-signal"
                value={signal}
                onChange={(e) => setSignal(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-700 focus:border-[#1D4ED8] focus:outline-none cursor-pointer"
              >
                {SIGNALS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Genre Horizontal Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-100">
          <span className="text-xs text-slate-500 mr-2">品类：</span>
          {GENRES.map((g) => {
            const active = genre === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGenre(g)}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0F172A] text-white font-medium'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
                }`}
              >
                {g === 'ALL' ? '全部品类' : g}
              </button>
            );
          })}
          {(genre !== 'ALL' || monetization !== 'ALL' || signal !== 'ALL' || query) && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto text-xs text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
            >
              重置筛选
            </button>
          )}
        </div>
      </section>

      {/* High-Density Ranking Table */}
      <section aria-label="每日榜单数据表" className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {error ? (
          <div role="alert" className="p-8 text-center space-y-2">
            <p className="text-sm font-medium text-[#BE123C]">{error}</p>
            <button
              type="button"
              onClick={() => setBoardType((prev) => prev)}
              className="text-xs text-[#1D4ED8] hover:underline cursor-pointer"
            >
              重试加载
            </button>
          </div>
        ) : loading && !data ? (
          <div className="p-6 space-y-3" aria-busy="true">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="h-11 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : data && data.rankings.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">当前筛选条件下暂无匹配的游戏记录</p>
            <p className="text-xs text-slate-500">可尝试切换畅销/人气榜、放宽品类或异动信号筛选。</p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-medium text-white bg-[#0F172A] rounded-md hover:bg-[#1E293B] cursor-pointer"
            >
              清除全部筛选条件
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 w-20">排名</th>
                  <th className="py-3 px-4 w-24">较昨日</th>
                  <th className="py-3 px-4">游戏实体与观测属性</th>
                  <th className="py-3 px-4 w-28 text-right">连续在榜</th>
                  <th className="py-3 px-4">黑马与双榜背离监测</th>
                  <th className="py-3 px-4 w-40 text-right">开发者拆解</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {(data?.rankings ?? []).map((row) => {
                  const trend = row.raw_extra?.consecutive_trend ?? 0;
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/90 transition-colors group"
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#0F172A] tabular-nums">
                        #{String(row.rank_num).padStart(2, '0')}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-0.5">
                          {renderRankDelta(row)}
                          {trend >= 3 && (
                            <span className="text-[11px] text-[#15803D] font-mono">
                              连涨 {trend} 日
                            </span>
                          )}
                          {trend <= -3 && (
                            <span className="text-[11px] text-[#BE123C] font-mono">
                              连跌 {Math.abs(trend)} 日
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <button
                            type="button"
                            onClick={() => onOpenGame(row.game_id)}
                            className="font-semibold text-[#0F172A] group-hover:text-[#1D4ED8] text-left transition-colors cursor-pointer"
                          >
                            {row.canonical_name}
                          </button>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                            <span>{row.publisher}</span>
                            <span aria-hidden="true">·</span>
                            <span>{row.genre}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatMonetizationLabel(row.monetization_type)}</span>
                            {row.raw_extra?.official_tag && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-600">{row.raw_extra.official_tag}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {row.streak_days} 天
                      </td>
                      <td className="py-3.5 px-4">
                        {row.signals.length === 0 ? (
                          <span className="text-xs text-slate-400">—</span>
                        ) : (
                          <div className="flex flex-col gap-1">
                            {row.signals.map((sig) => (
                              <span
                                key={sig.id}
                                className={`text-xs font-medium ${
                                  sig.event_type === 'NEW_ENTRY'
                                    ? 'text-[#1D4ED8]'
                                    : sig.event_type === 'SURGE'
                                      ? 'text-[#15803D]'
                                      : 'text-[#B45309]'
                                }`}
                              >
                                {sig.event_type === 'NEW_ENTRY' && '★ 新游破冰入榜'}
                                {sig.event_type === 'SURGE' &&
                                  `↑ 异动黑马（跃升 +${sig.rank_jump ?? 0} 位）`}
                                {sig.event_type === 'BOARD_DIVERGENCE' &&
                                  `⇄ 双榜背离：${sig.divergence_label}`}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {row.teardown_slug ? (
                          <button
                            type="button"
                            onClick={() => onOpenTeardown(row.teardown_slug!)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                          >
                            {row.teardown_tier === 'DEEP_DIVE' ? '阅读 L3 深度拆解' : '阅读 L2 15分实录'}
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenEditorialForGame(row.game_id)}
                            className="text-xs text-slate-500 hover:text-[#0F172A] hover:underline cursor-pointer"
                          >
                            发起拆解草稿
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
