import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { RankingReport, ReportPeriodType } from '../lib/types';
import { MarkdownBlock } from './MarkdownBlock';

interface RankingReportsViewProps {
  initialReportCode?: string | null;
  onOpenTeardown: (slug: string) => void;
  onOpenGame: (gameId: number) => void;
}

const PERIOD_TABS: Array<{ id: ReportPeriodType | 'ALL'; label: string }> = [
  { id: 'ALL', label: '全部周期' },
  { id: 'WEEKLY', label: '周报' },
  { id: 'MONTHLY', label: '月报' },
  { id: 'QUARTERLY', label: '季报（Q1–Q4）' },
  { id: 'HALF_YEAR', label: '半年报（H1–H2）' },
];

function periodLabel(type: ReportPeriodType): string {
  switch (type) {
    case 'WEEKLY':
      return '周度复盘';
    case 'MONTHLY':
      return '月度观察';
    case 'QUARTERLY':
      return '季度变迁';
    case 'HALF_YEAR':
      return '半年度总评';
  }
}

export function RankingReportsView({
  initialReportCode,
  onOpenTeardown,
  onOpenGame,
}: RankingReportsViewProps) {
  const [reports, setReports] = useState<RankingReport[]>([]);
  const [periodFilter, setPeriodFilter] = useState<ReportPeriodType | 'ALL'>('ALL');
  const [activeCode, setActiveCode] = useState<string>(initialReportCode || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (periodFilter !== 'ALL') params.set('period_type', periodFilter);

    fetch(`/api/reports?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || '加载周期分析报告失败');
        const list = json.reports as RankingReport[];
        setReports(list);
        setActiveCode((prev) => {
          if (initialReportCode && list.some((r) => r.report_code === initialReportCode)) {
            return initialReportCode;
          }
          if (prev && list.some((r) => r.report_code === prev)) return prev;
          return list[0]?.report_code || '';
        });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : '加载周期分析报告失败');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [periodFilter, initialReportCode]);

  const activeReport = reports.find((r) => r.report_code === activeCode) ?? reports[0] ?? null;

  const renderDivergencePlot = (report: RankingReport) => {
    const points = report.metrics_json?.divergence_points ?? [];
    if (points.length === 0) return null;

    const width = 480;
    const height = 290;
    const padL = 48;
    const padR = 24;
    const padT = 32;
    const padB = 40;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    // Sqrt scaling expands Top 1-30 so head-of-board games have generous spacing
    const scaleRank = (rank: number) => Math.sqrt(Math.max(1, Math.min(130, rank))) / Math.sqrt(130);
    const xForPop = (popRank: number) => padL + scaleRank(popRank) * plotW;
    const yForBest = (bestRank: number) => padT + scaleRank(bestRank) * plotH;

    const splitX = xForPop(35);
    const splitY = yForBest(35);

    // Deterministic label placement with vertical collision avoidance
    const placed = points
      .map((pt) => {
        const cx = xForPop(pt.popular_rank);
        const cy = yForBest(pt.bestseller_rank);
        const alignEnd = cx > padL + plotW * 0.62;
        return { pt, cx, cy, lx: alignEnd ? cx - 9 : cx + 9, ly: cy + 3.5, alignEnd };
      })
      .sort((a, b) => a.ly - b.ly);

    for (let i = 1; i < placed.length; i += 1) {
      for (let j = 0; j < i; j += 1) {
        const sameSide = placed[i].alignEnd === placed[j].alignEnd;
        const closeX = Math.abs(placed[i].cx - placed[j].cx) < 110;
        if (sameSide && closeX && Math.abs(placed[i].ly - placed[j].ly) < 15) {
          placed[i].ly = placed[j].ly + 15;
        }
      }
    }

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>非线性缩放坐标（放大 Top 30 区间，点击节点查看档案）</span>
        </div>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-72 bg-slate-50/60 border border-slate-200 rounded-md"
          role="img"
          aria-label="畅销榜与人气榜双榜背离象限散点图"
        >
          {/* Dedicated top & bottom quadrant annotations outside data cluster zones */}
          <text x={padL + 4} y={18} className="fill-[#1D4ED8] text-[10px] font-semibold">
            ↖ 双榜双强头部
          </text>
          <text x={width - padR} y={18} textAnchor="end" className="fill-[#B45309] text-[10px] font-semibold">
            高ARPU / 核心洗量型 ↗
          </text>
          <text x={padL + 4} y={height - padB - 6} className="fill-[#15803D] text-[10px] font-semibold">
            ↙ 高流量 / 待深挖变现
          </text>

          {/* Quadrant divider lines (Rank 35) */}
          <line
            x1={splitX}
            x2={splitX}
            y1={padT}
            y2={height - padB}
            stroke="#CBD5E1"
            strokeDasharray="4 4"
          />
          <line
            x1={padL}
            x2={width - padR}
            y1={splitY}
            y2={splitY}
            stroke="#CBD5E1"
            strokeDasharray="4 4"
          />

          {/* Subtle rank guide ticks */}
          <text x={padL - 8} y={yForBest(1) + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
            #1
          </text>
          <text x={padL - 8} y={splitY + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
            #35
          </text>
          <text x={padL - 8} y={yForBest(120) + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
            #120
          </text>

          {/* Axis labels */}
          <text
            x={padL + plotW / 2}
            y={height - 10}
            textAnchor="middle"
            className="fill-slate-500 text-[10px]"
          >
            人气榜排名（左高 #1 → 右低 #120）
          </text>
          <text
            x={14}
            y={padT + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${padT + plotH / 2})`}
            className="fill-slate-500 text-[10px]"
          >
            畅销榜排名（上高 → 下低）
          </text>

          {placed.map(({ pt, cx, cy, lx, ly, alignEnd }) => {
            const fill =
              pt.quadrant === '双榜头部'
                ? '#1D4ED8'
                : pt.quadrant === '高流量/待深挖变现'
                  ? '#15803D'
                  : '#B45309';
            const leaderNeeded = Math.abs(ly - (cy + 3.5)) > 4;
            return (
              <g
                key={pt.game_id}
                className="cursor-pointer"
                onClick={() => onOpenGame(pt.game_id)}
              >
                {leaderNeeded && (
                  <line
                    x1={cx}
                    y1={cy}
                    x2={alignEnd ? lx + 2 : lx - 2}
                    y2={ly - 3}
                    stroke="#94A3B8"
                    strokeWidth="0.75"
                  />
                )}
                <circle cx={cx} cy={cy} r="5" fill={fill} opacity="0.92">
                  <title>{`${pt.name}｜畅销 #${pt.bestseller_rank} / 人气 #${pt.popular_rank}（${pt.quadrant}）`}</title>
                </circle>
                <text
                  x={lx}
                  y={ly}
                  textAnchor={alignEnd ? 'end' : 'start'}
                  className="fill-slate-800 text-[10px] font-medium"
                >
                  {pt.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header & Period Switcher */}
      <section className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500">
            畅销榜 / 人气榜双榜交叉分析与周期变迁复盘
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            从周度异动到半年格局：周期榜单变迁报告
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            每份周期报告强制关联该周期内沉淀的单品机制拆解文章，打通「宏观品类迁移 → 单品机制实证」的完整研究闭环。
          </p>
        </div>

        <div
          role="tablist"
          aria-label="报告周期筛选"
          className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-lg"
        >
          {PERIOD_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={periodFilter === tab.id}
              onClick={() => setPeriodFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                periodFilter === tab.id
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {error ? (
        <div role="alert" className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <p className="text-sm text-[#BE123C]">{error}</p>
        </div>
      ) : loading ? (
        <div className="h-96 bg-white border border-slate-200 rounded-lg animate-pulse" aria-busy="true" />
      ) : !activeReport ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center text-sm text-slate-500">
          该周期分类下暂无已发布报告。
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Report Selector Rail */}
          <aside className="lg:col-span-3 space-y-3">
            <h2 className="text-xs font-semibold text-slate-500">已发布周期报告目录</h2>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white overflow-hidden">
              {reports.map((rep) => {
                const isSelected = rep.report_code === activeReport.report_code;
                return (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => setActiveCode(rep.report_code)}
                    className={`w-full text-left p-4 space-y-1 transition-colors cursor-pointer ${
                      isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-mono font-semibold ${
                          isSelected ? 'text-[#1D4ED8]' : 'text-slate-600'
                        }`}
                      >
                        {rep.report_code}
                      </span>
                      <span className="text-slate-400">{periodLabel(rep.period_type)}</span>
                    </div>
                    <p
                      className={`text-sm font-medium leading-snug line-clamp-2 ${
                        isSelected ? 'text-[#0F172A]' : 'text-slate-700'
                      }`}
                    >
                      {rep.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Main Analytical Report Canvas */}
          <article className="lg:col-span-9 space-y-8">
            {/* Report Header + 4 Macro KPIs */}
            <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-[#1D4ED8]">
                    {activeReport.report_code}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{periodLabel(activeReport.period_type)}</span>
                  {activeReport.published_at && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        发布于 {activeReport.published_at.slice(0, 10)}
                      </span>
                    </>
                  )}
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] leading-tight">
                  {activeReport.title}
                </h2>
                <p className="text-[15px] leading-relaxed text-slate-700">{activeReport.summary}</p>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-6 border-t border-slate-200">
                <div>
                  <dt className="text-xs text-slate-500">周期新游占比</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                    {activeReport.metrics_json.new_entry_ratio}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Top 10 头部固化率</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                    {activeReport.metrics_json.top10_concentration}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">双榜重合度</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold text-[#1D4ED8] tabular-nums">
                    {activeReport.metrics_json.dual_board_overlap_pct}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">活跃黑马数</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold text-[#15803D] tabular-nums">
                    {activeReport.metrics_json.dark_horse_count}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Dual-Board Visual Analytics Row */}
            <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Genre Share Comparison */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    品类份额分布（畅销榜 vs 人气榜）
                  </h3>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2 bg-[#1D4ED8] inline-block" /> 畅销%
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2 bg-slate-400 inline-block" /> 人气%
                    </span>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {(activeReport.metrics_json.genre_shares ?? []).map((gs) => (
                    <div key={gs.genre} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">{gs.genre}</span>
                        <span className="font-mono tabular-nums text-slate-600">
                          畅销 {gs.bestseller_pct}% / 人气 {gs.popular_pct}%{' '}
                          <span
                            className={
                              gs.change_pct >= 0 ? 'text-[#15803D] font-medium' : 'text-[#BE123C]'
                            }
                          >
                            ({gs.change_pct >= 0 ? `+${gs.change_pct}%` : `${gs.change_pct}%`})
                          </span>
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#1D4ED8] rounded-full"
                            style={{ width: `${Math.min(100, gs.bestseller_pct * 2.4)}%` }}
                          />
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-slate-400 rounded-full"
                            style={{ width: `${Math.min(100, gs.popular_pct * 2.4)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dual-Board Quadrant */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <h3 className="text-sm font-semibold text-[#0F172A] mb-3">
                  双榜背离与重合分布坐标
                </h3>
                {renderDivergencePlot(activeReport)}
              </div>
            </section>

            {/* Dark-Horse Shortlist Table */}
            {(activeReport.metrics_json.dark_horses ?? []).length > 0 && (
              <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h3 className="text-sm font-semibold text-[#0F172A]">本周期核心黑马盘点</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                        <th className="py-2.5 px-4">游戏</th>
                        <th className="py-2.5 px-4">品类</th>
                        <th className="py-2.5 px-4">峰值排名</th>
                        <th className="py-2.5 px-4">异动亮点</th>
                        <th className="py-2.5 px-4 text-right">深度拆解</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeReport.metrics_json.dark_horses.map((dh) => (
                        <tr key={dh.game_id} className="hover:bg-slate-50/60">
                          <td className="py-3 px-4 font-semibold text-[#0F172A]">
                            <button
                              type="button"
                              onClick={() => onOpenGame(dh.game_id)}
                              className="hover:text-[#1D4ED8] hover:underline cursor-pointer text-left"
                            >
                              {dh.name}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">{dh.genre}</td>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                            {dh.board_type === 'bestseller' ? '畅销' : '人气'} #{dh.peak_rank}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">{dh.highlight}</td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {dh.teardown_slug ? (
                              <button
                                type="button"
                                onClick={() => onOpenTeardown(dh.teardown_slug!)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                              >
                                查看拆解
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400">待撰写</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Analytical Body */}
            <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
              <MarkdownBlock content={activeReport.body_md} />
            </section>

            {/* Mandatory Closed-Loop Related Teardowns (PRD §1.4 Module 3) */}
            {(activeReport.related_teardowns ?? []).length > 0 && (
              <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">
                    本周期关联单品机制拆解（宏观趋势 → 单品实证）
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    点击任一关联案例，直接深入查阅其前 15 分钟卡点、核心循环与可复用度打分。
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeReport.related_teardowns!.map((td) => (
                    <div
                      key={td.id}
                      className="p-4 border border-slate-200 rounded-md flex flex-col justify-between gap-3 hover:border-slate-300 transition-colors"
                    >
                      <div className="space-y-1">
                        <p className="text-xs text-slate-500">
                          <span className="font-medium text-[#1D4ED8]">
                            {td.tier === 'DEEP_DIVE' ? 'L3 深度拆解' : 'L2 15分钟微拆解'}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{td.game_name}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{td.game_genre}</span>
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenTeardown(td.slug)}
                          className="text-sm font-semibold text-[#0F172A] hover:text-[#1D4ED8] text-left cursor-pointer leading-snug"
                        >
                          {td.title}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenTeardown(td.slug)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline self-start cursor-pointer"
                      >
                        跳转单品拆解
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
