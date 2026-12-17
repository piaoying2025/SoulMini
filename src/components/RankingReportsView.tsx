import { useEffect, useState } from 'react';
import { ArrowUpRight, Maximize2 } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import {
  getGameVisualBySlugOrName,
  getReportVisualShowcase,
  resolveVisualText,
  type GameVisualAsset,
} from '../lib/game-media';
import type {
  RankingReport,
  ReportPeriodType,
  TranslatedReportPayload,
  TranslationApiResponse,
} from '../lib/types';
import { GameScreenshotThumbnail, ScreenshotLightbox } from './GameScreenshotFigure';
import { MarkdownBlock } from './MarkdownBlock';
import { TranslationBanner } from './TranslationBanner';

interface RankingReportsViewProps {
  initialReportCode?: string | null;
  onSelectReport?: (reportCode: string) => void;
  onActiveReportChange?: (info: { code: string; title: string } | null) => void;
  onOpenTeardown: (slug: string) => void;
  onOpenGame: (gameId: number) => void;
}

export function RankingReportsView({
  initialReportCode,
  onSelectReport,
  onActiveReportChange,
  onOpenTeardown,
  onOpenGame,
}: RankingReportsViewProps) {
  const { locale, t, tGenre, tQuadrant } = useI18n();
  const [reports, setReports] = useState<RankingReport[]>([]);
  const [periodFilter, setPeriodFilter] = useState<ReportPeriodType | 'ALL'>('ALL');
  const [activeCode, setActiveCode] = useState<string>(initialReportCode || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [translation, setTranslation] = useState<TranslatedReportPayload | null>(null);
  const [translationCached, setTranslationCached] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [lightboxAsset, setLightboxAsset] = useState<GameVisualAsset | null>(null);

  const periodTabs: Array<{ id: ReportPeriodType | 'ALL'; label: string }> = [
    { id: 'ALL', label: t('periodAll') },
    { id: 'WEEKLY', label: t('periodWeekly') },
    { id: 'MONTHLY', label: t('periodMonthly') },
    { id: 'QUARTERLY', label: t('periodQuarterly') },
    { id: 'HALF_YEAR', label: t('periodHalfYear') },
  ];

  const periodLabel = (type: ReportPeriodType): string => {
    if (type === 'WEEKLY') return t('periodWeekly');
    if (type === 'MONTHLY') return t('periodMonthly');
    if (type === 'QUARTERLY') return t('periodQuarterly');
    return t('periodHalfYear');
  };

  useEffect(() => {
    if (initialReportCode) {
      setActiveCode(initialReportCode);
      setPeriodFilter('ALL');
    }
  }, [initialReportCode]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (periodFilter !== 'ALL') params.set('period_type', periodFilter);

    fetch(`/api-soulmini/reports?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load reports');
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
        setError(err instanceof Error ? err.message : 'Failed to load reports');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [periodFilter, initialReportCode]);

  const activeReport = reports.find((r) => r.report_code === activeCode) ?? reports[0] ?? null;
  const useTranslated = Boolean(translation && !showOriginal && locale !== 'zh-CN');

  useEffect(() => {
    if (!activeReport) {
      onActiveReportChange?.(null);
      return;
    }
    onActiveReportChange?.({
      code: activeReport.report_code,
      title: useTranslated && translation ? translation.title : activeReport.title,
    });
  }, [activeReport, useTranslated, translation, onActiveReportChange]);

  useEffect(() => {
    setTranslation(null);
    setTranslationCached(false);
    setShowOriginal(false);
    setTranslateError(null);
    if (locale === 'zh-CN' || !activeReport?.report_code) return;

    const controller = new AbortController();
    fetch(
      `/api-soulmini/reports/${encodeURIComponent(activeReport.report_code)}/translation?locale=${encodeURIComponent(locale)}`,
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json: TranslationApiResponse<TranslatedReportPayload> | null) => {
        if (json?.translation) {
          setTranslation(json.translation);
          setTranslationCached(Boolean(json.cached));
          setShowOriginal(false);
        }
      })
      .catch(() => {
        // Silent cache miss
      });

    return () => controller.abort();
  }, [activeReport?.report_code, locale]);

  const handleTranslateReport = async () => {
    if (!activeReport || translating || locale === 'zh-CN') return;
    setTranslating(true);
    setTranslateError(null);
    try {
      const res = await fetch(`/api-soulmini/reports/${encodeURIComponent(activeReport.report_code)}/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'AI translation failed');
      setTranslation(json.translation as TranslatedReportPayload);
      setTranslationCached(Boolean(json.cached));
      setShowOriginal(false);
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : 'AI translation failed');
    } finally {
      setTranslating(false);
    }
  };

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
          <span>{t('quadrantSubtitle')}</span>
        </div>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-72 bg-slate-50/60 border border-slate-200 rounded-md"
          role="img"
          aria-label={t('quadrantTitle')}
        >
          <text x={padL + 4} y={18} className="fill-[#1D4ED8] text-[10px] font-semibold">
            {tQuadrant('双榜头部')}
          </text>
          <text x={width - padR} y={18} textAnchor="end" className="fill-[#B45309] text-[10px] font-semibold">
            {tQuadrant('高ARPU/核心洗量型')}
          </text>
          <text x={padL + 4} y={height - padB - 6} className="fill-[#15803D] text-[10px] font-semibold">
            {tQuadrant('高流量/待深挖变现')}
          </text>

          <line x1={splitX} x2={splitX} y1={padT} y2={height - padB} stroke="#CBD5E1" strokeDasharray="4 4" />
          <line x1={padL} x2={width - padR} y1={splitY} y2={splitY} stroke="#CBD5E1" strokeDasharray="4 4" />

          <text x={padL - 8} y={yForBest(1) + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
            #1
          </text>
          <text x={padL - 8} y={splitY + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
            #35
          </text>
          <text x={padL - 8} y={yForBest(120) + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
            #120
          </text>

          <text x={padL + plotW / 2} y={height - 10} textAnchor="middle" className="fill-slate-500 text-[10px]">
            {t('quadrantXAxis')}
          </text>
          <text
            x={14}
            y={padT + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${padT + plotH / 2})`}
            className="fill-slate-500 text-[10px]"
          >
            {t('quadrantYAxis')}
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
              <g key={pt.game_id} className="cursor-pointer" onClick={() => onOpenGame(pt.game_id)}>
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
                  <title>{`${pt.name} | ${t('bestsellerShort')} #${pt.bestseller_rank} / ${t('popularShort')} #${pt.popular_rank} (${tQuadrant(pt.quadrant)})`}</title>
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

  const reportVisuals = activeReport ? getReportVisualShowcase(activeReport) : [];

  return (
    <div className="space-y-8">
      {/* Header & Period Switcher */}
      <section className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500">{t('reportsEyebrow')}</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            {t('reportsTitle')}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{t('reportsSubtitle')}</p>
        </div>

        <div
          role="tablist"
          aria-label="Period Filter"
          className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-lg"
        >
          {periodTabs.map((tab) => (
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
          {t('emptyReports')}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-3 space-y-3">
            <h2 className="text-xs font-semibold text-slate-500">{t('reportsDirectory')}</h2>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white overflow-hidden">
              {reports.map((rep) => {
                const isSelected = rep.report_code === activeReport.report_code;
                return (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => {
                      setActiveCode(rep.report_code);
                      onSelectReport?.(rep.report_code);
                    }}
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

          <article className="lg:col-span-9 space-y-8">
            <TranslationBanner
              hasTranslation={Boolean(translation)}
              showOriginal={showOriginal}
              isCached={translationCached}
              translating={translating}
              error={translateError}
              onTranslate={handleTranslateReport}
              onToggleOriginal={() => setShowOriginal((prev) => !prev)}
            />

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
                        {t('publishedAtPrefix')} {activeReport.published_at.slice(0, 10)}
                      </span>
                    </>
                  )}
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] leading-tight">
                  {useTranslated ? translation!.title : activeReport.title}
                </h2>
                <p className="text-[15px] leading-relaxed text-slate-700">
                  {useTranslated ? translation!.summary : activeReport.summary}
                </p>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-6 border-t border-slate-200">
                <div>
                  <dt className="text-xs text-slate-500">{t('metricNewEntryRatio')}</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                    {activeReport.metrics_json.new_entry_ratio}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{t('metricTop10Conc')}</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                    {activeReport.metrics_json.top10_concentration}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{t('metricOverlap')}</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold text-[#1D4ED8] tabular-nums">
                    {activeReport.metrics_json.dual_board_overlap_pct}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{t('metricDarkHorses')}</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold text-[#15803D] tabular-nums">
                    {activeReport.metrics_json.dark_horse_count}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#0F172A]">{t('genreShareTitle')}</h3>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2 bg-[#1D4ED8] inline-block" /> {t('bestsellerShort')}%
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2 bg-slate-400 inline-block" /> {t('popularShort')}%
                    </span>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {(activeReport.metrics_json.genre_shares ?? []).map((gs) => (
                    <div key={gs.genre} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">{tGenre(gs.genre)}</span>
                        <span className="font-mono tabular-nums text-slate-600">
                          {t('bestsellerShort')} {gs.bestseller_pct}% / {t('popularShort')} {gs.popular_pct}%{' '}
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

              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <h3 className="text-sm font-semibold text-[#0F172A] mb-3">{t('quadrantTitle')}</h3>
                {renderDivergencePlot(activeReport)}
              </div>
            </section>

            {reportVisuals.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">{t('reportVisualsTitle')}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{t('reportVisualsDesc')}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {reportVisuals.map((item, idx) => {
                    const displayHighlight =
                      useTranslated && translation?.dark_horse_highlights?.[item.gameName]
                        ? translation.dark_horse_highlights[item.gameName]
                        : item.highlight || resolveVisualText(locale, item.asset.caption);
                    return (
                      <figure
                        key={item.asset.key}
                        className="border border-slate-200/90 rounded-lg overflow-hidden bg-slate-50/30 flex flex-col justify-between"
                      >
                        <button
                          type="button"
                          onClick={() => setLightboxAsset(item.asset)}
                          aria-label={`${t('zoomImage')}: ${item.gameName}`}
                          className="group block w-full text-left cursor-zoom-in border-b border-slate-100"
                        >
                          <GameScreenshotThumbnail
                            asset={item.asset}
                            aspectClass="aspect-[4/3]"
                            className="border-0 rounded-none"
                          />
                        </button>

                        <figcaption className="p-4 flex-1 flex flex-col justify-between gap-3 bg-white">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                              <span className="font-mono font-semibold text-[#0F172A]">
                                {t('figLabel', { n: `0${idx + 1}` })}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#0F172A]">{item.gameName}</span>
                              {item.peakLabel && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono text-[#1D4ED8] font-medium">
                                    {item.peakLabel}
                                  </span>
                                </>
                              )}
                              {item.genre && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{tGenre(item.genre)}</span>
                                </>
                              )}
                            </div>
                            <p className="text-xs font-editorial text-slate-600 leading-relaxed line-clamp-2">
                              {displayHighlight}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                            <button
                              type="button"
                              onClick={() => setLightboxAsset(item.asset)}
                              className="inline-flex items-center gap-1 text-slate-600 hover:text-[#0F172A] cursor-pointer whitespace-nowrap"
                            >
                              <Maximize2 className="w-3.5 h-3.5" />
                              {t('zoomImage')}
                            </button>
                            {item.teardownSlug && (
                              <button
                                type="button"
                                onClick={() => onOpenTeardown(item.teardownSlug!)}
                                className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                              >
                                {t('viewTeardown')}
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              </section>
            )}

            {(activeReport.metrics_json.dark_horses ?? []).length > 0 && (
              <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h3 className="text-sm font-semibold text-[#0F172A]">{t('darkHorseTableTitle')}</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                        <th className="py-2.5 px-4">{t('colGame')}</th>
                        <th className="py-2.5 px-4">{t('colGenre')}</th>
                        <th className="py-2.5 px-4">{t('colPeakRank')}</th>
                        <th className="py-2.5 px-4">{t('colHighlight')}</th>
                        <th className="py-2.5 px-4 text-right">{t('colDeepDive')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeReport.metrics_json.dark_horses.map((dh) => {
                        const dhVisual = getGameVisualBySlugOrName(dh.teardown_slug, dh.name);
                        return (
                          <tr key={dh.game_id} className="hover:bg-slate-50/60">
                            <td className="py-3 px-4 font-semibold text-[#0F172A]">
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => setLightboxAsset(dhVisual)}
                                  aria-label={`${t('zoomImage')}: ${dh.name}`}
                                  className="group w-14 shrink-0 rounded overflow-hidden cursor-zoom-in"
                                >
                                  <GameScreenshotThumbnail
                                    asset={dhVisual}
                                    aspectClass="aspect-[4/3]"
                                    className="rounded"
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenGame(dh.game_id)}
                                  className="hover:text-[#1D4ED8] hover:underline cursor-pointer text-left"
                                >
                                  {dh.name}
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">{tGenre(dh.genre)}</td>
                            <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                              {dh.board_type === 'bestseller' ? t('bestsellerShort') : t('popularShort')} #{dh.peak_rank}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-700">
                              {useTranslated && translation?.dark_horse_highlights?.[dh.name]
                                ? translation.dark_horse_highlights[dh.name]
                                : dh.highlight}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {dh.teardown_slug ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenTeardown(dh.teardown_slug!)}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                                >
                                  {t('viewTeardown')}
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400">{t('pendingWrite')}</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
              <MarkdownBlock content={useTranslated ? translation!.body_md : activeReport.body_md} />
            </section>

            {(activeReport.related_teardowns ?? []).length > 0 && (
              <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">{t('relatedTeardownsTitle')}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{t('relatedTeardownsDesc')}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeReport.related_teardowns!.map((td) => {
                    const tdVisual = getGameVisualBySlugOrName(td.slug, td.game_name);
                    return (
                      <div
                        key={td.id}
                        className="p-4 border border-slate-200 rounded-md flex items-start gap-4 hover:border-slate-300 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenTeardown(td.slug)}
                          aria-label={td.title}
                          className="group w-24 shrink-0 rounded overflow-hidden cursor-pointer"
                        >
                          <GameScreenshotThumbnail
                            asset={tdVisual}
                            aspectClass="aspect-[4/3]"
                            className="rounded"
                          />
                        </button>
                        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2.5">
                          <div className="space-y-1">
                            <p className="text-xs text-slate-500">
                              <span className="font-medium text-[#1D4ED8]">
                                {td.tier === 'DEEP_DIVE' ? t('tierL3Short') : t('tierL2Short')}
                              </span>
                              <span aria-hidden="true"> · </span>
                              <span>{td.game_name}</span>
                              <span aria-hidden="true"> · </span>
                              <span>{tGenre(td.game_genre)}</span>
                            </p>
                            <button
                              type="button"
                              onClick={() => onOpenTeardown(td.slug)}
                              className="text-sm font-semibold text-[#0F172A] hover:text-[#1D4ED8] text-left cursor-pointer leading-snug line-clamp-2"
                            >
                              {td.title}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenTeardown(td.slug)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline self-start cursor-pointer"
                          >
                            {t('jumpToTeardown')}
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </article>
        </div>
      )}

      <ScreenshotLightbox asset={lightboxAsset} onClose={() => setLightboxAsset(null)} />
    </div>
  );
}
