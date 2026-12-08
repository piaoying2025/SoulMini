import { useEffect, useState } from 'react';
import { ArrowUpRight, PenLine, Plus, X } from 'lucide-react';
import type { GameDetailResponse } from '../lib/types';
import { formatMonetizationLabel } from './DailyRadarView';

interface GameDetailDrawerProps {
  gameId: number | null;
  onClose: () => void;
  onOpenTeardown: (slug: string) => void;
  onOpenReport: (reportCode: string) => void;
  onStartTeardown: (gameId: number) => void;
}

export function GameDetailDrawer({
  gameId,
  onClose,
  onOpenTeardown,
  onOpenReport,
  onStartTeardown,
}: GameDetailDrawerProps) {
  const [detail, setDetail] = useState<GameDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aliasInput, setAliasInput] = useState('');
  const [aliasAppId, setAliasAppId] = useState('');
  const [aliasStatus, setAliasStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!gameId) {
      setDetail(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setAliasStatus(null);

    fetch(`/api/games/${gameId}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || '加载游戏档案失败');
        setDetail(json as GameDetailResponse);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : '加载游戏档案失败');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [gameId]);

  useEffect(() => {
    if (!gameId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [gameId, onClose]);

  if (!gameId) return null;

  const handleAddAlias = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aliasInput.trim()) {
      setAliasStatus('请输入需要绑定的马甲包或活动后缀名称。');
      return;
    }
    setAliasStatus(null);
    try {
      const res = await fetch(`/api/games/${gameId}/aliases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alias_name: aliasInput.trim(),
          source_app_id: aliasAppId.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || '新增别名失败');
      setDetail((prev) =>
        prev ? { ...prev, aliases: [...prev.aliases, json] } : prev
      );
      setAliasInput('');
      setAliasAppId('');
      setAliasStatus('已成功写入实体别名映射表。');
    } catch (err) {
      setAliasStatus(err instanceof Error ? err.message : '新增别名失败');
    }
  };

  // Build Dual-Board SVG Rank Chart (inverted Y axis: #1 at top, #140 at bottom)
  const renderRankChart = () => {
    if (!detail || detail.history.length === 0) {
      return <p className="text-xs text-slate-500">暂无连续历史排名记录。</p>;
    }
    const width = 560;
    const height = 200;
    const padL = 38;
    const padR = 16;
    const padT = 18;
    const padB = 28;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const allRanks = detail.history.flatMap((h) => [
      ...(h.bestseller_rank !== null ? [h.bestseller_rank] : []),
      ...(h.popular_rank !== null ? [h.popular_rank] : []),
    ]);
    const maxRank = Math.max(40, ...allRanks, 100);

    const xFor = (idx: number) =>
      detail.history.length === 1
        ? padL + plotW / 2
        : padL + (idx / (detail.history.length - 1)) * plotW;
    const yFor = (rank: number) => padT + ((rank - 1) / Math.max(1, maxRank - 1)) * plotH;

    const buildPath = (key: 'bestseller_rank' | 'popular_rank') => {
      const segments: string[] = [];
      let started = false;
      detail.history.forEach((h, i) => {
        const val = h[key];
        if (val === null) {
          started = false;
          return;
        }
        segments.push(`${started ? 'L' : 'M'} ${xFor(i).toFixed(1)} ${yFor(val).toFixed(1)}`);
        started = true;
      });
      return segments.join(' ');
    };

    const yTicks = [1, Math.round(maxRank * 0.35), Math.round(maxRank * 0.7), maxRank];

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>近 14 日双榜排名曲线（越靠上排名越高）</span>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-[#1D4ED8] font-medium">
              <span className="w-3 h-0.5 bg-[#1D4ED8] inline-block" /> 畅销榜
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#0F172A] font-medium">
              <span className="w-3 h-0.5 bg-[#0F172A] border-b border-dashed inline-block" /> 人气榜
            </span>
          </div>
        </div>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-48 bg-slate-50/60 border border-slate-200 rounded-md"
          role="img"
          aria-label={`${detail.game.canonical_name} 14日双榜排名曲线`}
        >
          {yTicks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line x1={padL} x2={width - padR} y1={y} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-mono">
                  #{tick}
                </text>
              </g>
            );
          })}

          <path
            d={buildPath('bestseller_rank')}
            fill="none"
            stroke="#1D4ED8"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d={buildPath('popular_rank')}
            fill="none"
            stroke="#0F172A"
            strokeWidth="2"
            strokeDasharray="5 3"
            strokeLinejoin="round"
          />

          {detail.history.map((h, i) => (
            <g key={h.snapshot_date}>
              {h.bestseller_rank !== null && (
                <circle
                  cx={xFor(i)}
                  cy={yFor(h.bestseller_rank)}
                  r="3"
                  fill="#1D4ED8"
                >
                  <title>{`${h.snapshot_date} 畅销榜 #${h.bestseller_rank}`}</title>
                </circle>
              )}
              {h.popular_rank !== null && (
                <circle
                  cx={xFor(i)}
                  cy={yFor(h.popular_rank)}
                  r="3"
                  fill="#0F172A"
                >
                  <title>{`${h.snapshot_date} 人气榜 #${h.popular_rank}`}</title>
                </circle>
              )}
              {(i === 0 || i === detail.history.length - 1 || i === Math.floor(detail.history.length / 2)) && (
                <text
                  x={xFor(i)}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {h.snapshot_date.slice(5)}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={detail ? `${detail.game.canonical_name} 实体情报档案` : '游戏实体档案'}
        className="w-full max-w-2xl bg-white h-full overflow-y-auto border-l border-slate-200 flex flex-col"
      >
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">游戏实体主档与历史曲线</p>
            <h2 className="text-xl font-bold text-[#0F172A]">
              {detail?.game.canonical_name || '加载中...'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {detail && (
              <button
                type="button"
                onClick={() => {
                  const id = detail.game.id;
                  onClose();
                  onStartTeardown(id);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0F172A] text-white rounded-md hover:bg-[#1E293B] cursor-pointer whitespace-nowrap"
              >
                <PenLine className="w-3.5 h-3.5" />
                撰写拆解
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭游戏档案抽屉"
              className="p-2 rounded-md text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-8 flex-1">
          {loading ? (
            <div className="space-y-4">
              <div className="h-16 bg-slate-100 rounded animate-pulse" />
              <div className="h-48 bg-slate-100 rounded animate-pulse" />
            </div>
          ) : error ? (
            <p role="alert" className="text-sm text-[#BE123C]">
              {error}
            </p>
          ) : detail ? (
            <>
              {/* Entity Core Metadata */}
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-slate-200 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">发行主体</dt>
                  <dd className="mt-1 font-medium text-[#0F172A]">{detail.game.publisher}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">品类归属</dt>
                  <dd className="mt-1 font-medium text-[#0F172A]">{detail.game.genre}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">变现模式（观测估算）</dt>
                  <dd className="mt-1 font-medium text-[#0F172A]">
                    {formatMonetizationLabel(detail.game.monetization_type)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">首次观测日期</dt>
                  <dd className="mt-1 font-mono text-xs text-slate-700 tabular-nums">
                    {detail.game.first_seen_date}
                  </dd>
                </div>
              </dl>

              {/* 14-day Dual-Board Trajectory */}
              <section>{renderRankChart()}</section>

              {/* Linked Teardowns & Reports */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">关联机制拆解与周期报告</h3>
                {detail.teardowns.length === 0 && detail.reports.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    尚未沉淀单品机制拆解。点击右上角「撰写拆解」可基于其榜单历史一键生成 v1.1 初稿。
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                    {detail.teardowns.map((td) => (
                      <div key={td.id} className="p-4 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-xs text-[#1D4ED8] font-medium">
                            {td.tier === 'DEEP_DIVE' ? 'L3 深度机制拆解' : 'L2 前15分钟微拆解'}
                            {td.published_at ? ` · ${td.published_at.slice(0, 10)}` : ''}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenTeardown(td.slug);
                            }}
                            className="text-sm font-semibold text-[#0F172A] hover:text-[#1D4ED8] text-left cursor-pointer"
                          >
                            {td.title}
                          </button>
                          <p className="text-xs text-slate-600 line-clamp-2">{td.soul_hook}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenTeardown(td.slug);
                          }}
                          aria-label={`阅读拆解：${td.title}`}
                          className="shrink-0 p-1.5 text-slate-400 hover:text-[#1D4ED8] cursor-pointer"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {detail.reports.map((rep) => (
                      <div key={rep.id} className="p-4 flex items-center justify-between gap-4 bg-slate-50/50">
                        <div>
                          <p className="text-xs text-slate-500 font-mono">{rep.report_code} · 关联周期报告</p>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenReport(rep.report_code);
                            }}
                            className="text-sm font-medium text-[#0F172A] hover:text-[#1D4ED8] text-left cursor-pointer"
                          >
                            {rep.title}
                          </button>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Anomaly Event Timeline */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">异动与黑马规则触发记录</h3>
                {detail.events.length === 0 ? (
                  <p className="text-xs text-slate-500">近 14 日内走势平稳，未触发破冰/跃升/背离信号。</p>
                ) : (
                  <ul className="divide-y divide-slate-100 border border-slate-200 rounded-md text-xs">
                    {detail.events.slice(0, 8).map((ev) => (
                      <li key={ev.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-500 tabular-nums">{ev.event_date}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-700">
                            {ev.board_type === 'bestseller' ? '畅销榜' : '人气榜'} #{ev.current_rank}
                          </span>
                        </div>
                        <span
                          className={`font-medium ${
                            ev.event_type === 'NEW_ENTRY'
                              ? 'text-[#1D4ED8]'
                              : ev.event_type === 'SURGE'
                                ? 'text-[#15803D]'
                                : 'text-[#B45309]'
                          }`}
                        >
                          {ev.event_type === 'NEW_ENTRY' && '新游破冰'}
                          {ev.event_type === 'SURGE' && `黑马跃升 +${ev.rank_jump ?? 0}`}
                          {ev.event_type === 'BOARD_DIVERGENCE' && ev.divergence_label}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Entity Alias Alignment (PRD §2.2.2) */}
              <section className="space-y-3 pt-4 border-t border-slate-200">
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">实体别名与马甲包对齐表</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    用于归并活动后缀（如周年庆版、赛季版）与关联 AppID，防止老游戏改名误判为新游。
                  </p>
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-md text-xs">
                  {detail.aliases.map((al) => (
                    <div key={al.id} className="px-3.5 py-2 flex items-center justify-between gap-2">
                      <span className="text-slate-800 font-medium">{al.alias_name}</span>
                      <span className="font-mono text-slate-400">{al.source_app_id || '无 AppID'}</span>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddAlias} className="flex flex-wrap items-center gap-2 pt-1">
                  <label htmlFor="alias-name-input" className="sr-only">
                    新增别名
                  </label>
                  <input
                    id="alias-name-input"
                    type="text"
                    value={aliasInput}
                    onChange={(e) => setAliasInput(e.target.value)}
                    placeholder="添加马甲名或活动后缀名..."
                    className="flex-1 min-w-[180px] px-3 py-1.5 text-xs border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <label htmlFor="alias-appid-input" className="sr-only">
                    可选微信 AppID
                  </label>
                  <input
                    id="alias-appid-input"
                    type="text"
                    value={aliasAppId}
                    onChange={(e) => setAliasAppId(e.target.value)}
                    placeholder="可选 AppID"
                    className="w-32 px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-100 text-[#0F172A] hover:bg-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    归并别名
                  </button>
                </form>
                {aliasStatus && <p className="text-xs text-slate-600">{aliasStatus}</p>}
              </section>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
