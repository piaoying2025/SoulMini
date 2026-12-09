import { useEffect, useState } from 'react';
import { ArrowUpRight, PenLine, Plus, X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import type { GameDetailResponse } from '../lib/types';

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
  const { t, tGenre, tMonetization, tDivergence } = useI18n();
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
      setAliasStatus(t('drawerAliasRequired'));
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
      if (!res.ok) throw new Error(json.error || 'Failed to add alias');
      setDetail((prev) => (prev ? { ...prev, aliases: [...prev.aliases, json] } : prev));
      setAliasInput('');
      setAliasAppId('');
      setAliasStatus(t('drawerAliasSuccess'));
    } catch (err) {
      setAliasStatus(err instanceof Error ? err.message : 'Failed to add alias');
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
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>{t('chart14dTitle')}</span>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-[#1D4ED8] font-medium">
              <span className="w-3 h-0.5 bg-[#1D4ED8] inline-block" /> {t('chartBestseller')}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#0F172A] font-medium">
              <span className="w-3 h-0.5 bg-[#0F172A] border-b border-dashed inline-block" /> {t('chartPopular')}
            </span>
          </div>
        </div>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-48 bg-slate-50/60 border border-slate-200 rounded-md"
          role="img"
          aria-label={`${detail.game.canonical_name} ${t('chart14dTitle')}`}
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

          <path d={buildPath('bestseller_rank')} fill="none" stroke="#1D4ED8" strokeWidth="2" strokeLinejoin="round" />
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
                <circle cx={xFor(i)} cy={yFor(h.bestseller_rank)} r="3" fill="#1D4ED8">
                  <title>{`${h.snapshot_date} ${t('chartBestseller')} #${h.bestseller_rank}`}</title>
                </circle>
              )}
              {h.popular_rank !== null && (
                <circle cx={xFor(i)} cy={yFor(h.popular_rank)} r="3" fill="#0F172A">
                  <title>{`${h.snapshot_date} ${t('chartPopular')} #${h.popular_rank}`}</title>
                </circle>
              )}
              {(i === 0 || i === detail.history.length - 1 || i === Math.floor(detail.history.length / 2)) && (
                <text x={xFor(i)} y={height - 8} textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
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
        aria-label={detail ? `${detail.game.canonical_name} — ${t('drawerSubtitle')}` : t('drawerSubtitle')}
        className="w-full max-w-2xl bg-white h-full overflow-y-auto border-l border-slate-200 flex flex-col"
      >
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">{t('drawerSubtitle')}</p>
            <h2 className="text-xl font-bold text-[#0F172A]">
              {detail?.game.canonical_name || '...'}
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
                {t('drawerWriteTeardown')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('drawerClose')}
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
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-slate-200 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">{t('metaPublisher')}</dt>
                  <dd className="mt-1 font-medium text-[#0F172A]">{detail.game.publisher}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{t('metaGenre')}</dt>
                  <dd className="mt-1 font-medium text-[#0F172A]">{tGenre(detail.game.genre)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{t('metaMonetization')}</dt>
                  <dd className="mt-1 font-medium text-[#0F172A]">
                    {tMonetization(detail.game.monetization_type)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{t('metaFirstSeen')}</dt>
                  <dd className="mt-1 font-mono text-xs text-slate-700 tabular-nums">
                    {detail.game.first_seen_date}
                  </dd>
                </div>
              </dl>

              <section>{renderRankChart()}</section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">{t('drawerLinkedTitle')}</h3>
                {detail.teardowns.length === 0 && detail.reports.length === 0 ? (
                  <p className="text-xs text-slate-500">{t('drawerNoLinked')}</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                    {detail.teardowns.map((td) => (
                      <div key={td.id} className="p-4 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-xs text-[#1D4ED8] font-medium">
                            {td.tier === 'DEEP_DIVE' ? t('tierL3') : t('tierL2')}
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
                          aria-label={td.title}
                          className="shrink-0 p-1.5 text-slate-400 hover:text-[#1D4ED8] cursor-pointer"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {detail.reports.map((rep) => (
                      <div key={rep.id} className="p-4 flex items-center justify-between gap-4 bg-slate-50/50">
                        <div>
                          <p className="text-xs text-slate-500 font-mono">{rep.report_code} · {t('navReports')}</p>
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

              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">{t('drawerEventsTitle')}</h3>
                {detail.events.length === 0 ? (
                  <p className="text-xs text-slate-500">{t('drawerNoEvents')}</p>
                ) : (
                  <ul className="divide-y divide-slate-100 border border-slate-200 rounded-md text-xs">
                    {detail.events.slice(0, 8).map((ev) => (
                      <li key={ev.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-500 tabular-nums">{ev.event_date}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-700">
                            {ev.board_type === 'bestseller' ? t('chartBestseller') : t('chartPopular')} #{ev.current_rank}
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
                          {ev.event_type === 'NEW_ENTRY' && t('kpiNewEntry')}
                          {ev.event_type === 'SURGE' && `${t('kpiSurge')} +${ev.rank_jump ?? 0}`}
                          {ev.event_type === 'BOARD_DIVERGENCE' && tDivergence(ev.divergence_label)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="space-y-3 pt-4 border-t border-slate-200">
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">{t('drawerAliasTitle')}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{t('drawerAliasDesc')}</p>
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-md text-xs">
                  {detail.aliases.map((al) => (
                    <div key={al.id} className="px-3.5 py-2 flex items-center justify-between gap-2">
                      <span className="text-slate-800 font-medium">{al.alias_name}</span>
                      <span className="font-mono text-slate-400">{al.source_app_id || t('drawerNoAppId')}</span>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddAlias} className="flex flex-wrap items-center gap-2 pt-1">
                  <label htmlFor="alias-name-input" className="sr-only">
                    {t('drawerAliasPlaceholder')}
                  </label>
                  <input
                    id="alias-name-input"
                    type="text"
                    value={aliasInput}
                    onChange={(e) => setAliasInput(e.target.value)}
                    placeholder={t('drawerAliasPlaceholder')}
                    className="flex-1 min-w-[180px] px-3 py-1.5 text-xs border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <label htmlFor="alias-appid-input" className="sr-only">
                    {t('drawerAppIdPlaceholder')}
                  </label>
                  <input
                    id="alias-appid-input"
                    type="text"
                    value={aliasAppId}
                    onChange={(e) => setAliasAppId(e.target.value)}
                    placeholder={t('drawerAppIdPlaceholder')}
                    className="w-32 px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-100 text-[#0F172A] hover:bg-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('drawerAliasSubmit')}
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
