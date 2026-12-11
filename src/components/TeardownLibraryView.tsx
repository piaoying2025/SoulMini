import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { getGameVisualBySlugOrName, resolveVisualText } from '../lib/game-media';
import type { FeasibilityScores, TeardownArticle } from '../lib/types';
import { GameScreenshotThumbnail } from './GameScreenshotFigure';

interface TeardownLibraryViewProps {
  initialTag?: string;
  onSelectTeardown: (slug: string) => void;
  onOpenGame: (gameId: number) => void;
}

export function computeAvgFeasibility(scores?: FeasibilityScores): string {
  if (!scores || !scores.art) return '--';
  const avg =
    (Number(scores.art.score) +
      Number(scores.mechanic.score) +
      Number(scores.ua.score) +
      Number(scores.depth.score)) /
    4;
  return Number.isFinite(avg) ? avg.toFixed(1) : '--';
}

export function TeardownLibraryView({
  initialTag = 'ALL',
  onSelectTeardown,
  onOpenGame,
}: TeardownLibraryViewProps) {
  const { locale, t, tGenre, tMonetization } = useI18n();
  const [articles, setArticles] = useState<TeardownArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tier, setTier] = useState<string>('ALL');
  const [selectedTag, setSelectedTag] = useState<string>(initialTag);
  const [query, setQuery] = useState<string>('');

  useEffect(() => {
    setSelectedTag(initialTag);
  }, [initialTag]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ status: 'PUBLISHED' });
    if (tier !== 'ALL') params.set('tier', tier);
    if (selectedTag !== 'ALL') params.set('tag', selectedTag);
    if (query.trim()) params.set('q', query.trim());

    fetch(`/api-soulmini/teardowns?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || '加载拆解库失败');
        setArticles(json.teardowns as TeardownArticle[]);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : '加载拆解库失败');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [tier, selectedTag, query]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    articles.forEach((a) => {
      (a.tags ?? []).forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1));
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag]) => tag);
  }, [articles]);

  const leadArticle = useMemo(() => {
    if (tier === 'MICRO_15MIN' || selectedTag !== 'ALL' || query.trim()) return null;
    return articles.find((a) => a.tier === 'DEEP_DIVE') ?? articles[0] ?? null;
  }, [articles, tier, selectedTag, query]);

  const restArticles = useMemo(() => {
    if (!leadArticle) return articles;
    return articles.filter((a) => a.id !== leadArticle.id);
  }, [articles, leadArticle]);

  return (
    <div className="space-y-8">
      {/* Masthead */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-slate-500">{t('teardownEyebrow')}</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              {t('teardownTitle')}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">{t('teardownSubtitle')}</p>
          </div>
          <div className="flex items-center gap-6 text-right">
            <div>
              <p className="text-xs text-slate-500">{t('teardownCountLabel')}</p>
              <p className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                {articles.length}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Tier Filter"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
          >
            {[
              { id: 'ALL', label: t('tierAll') },
              { id: 'DEEP_DIVE', label: t('tierL3') },
              { id: 'MICRO_15MIN', label: t('tierL2') },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={tier === tab.id}
                onClick={() => setTier(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tier === tab.id
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <label htmlFor="teardown-search" className="sr-only">
              {t('searchPlaceholderTeardown')}
            </label>
            <input
              id="teardown-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchPlaceholderTeardown')}
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        </div>

        {(allTags.length > 0 || selectedTag !== 'ALL') && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
            <span>{t('tagsLabel')}</span>
            <button
              type="button"
              onClick={() => setSelectedTag('ALL')}
              className={`transition-colors cursor-pointer whitespace-nowrap ${
                selectedTag === 'ALL'
                  ? 'text-[#1D4ED8] font-semibold underline underline-offset-4'
                  : 'hover:text-[#0F172A]'
              }`}
            >
              {t('allLabel')}
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`transition-colors cursor-pointer whitespace-nowrap ${
                  selectedTag === tag
                    ? 'text-[#1D4ED8] font-semibold underline underline-offset-4'
                    : 'hover:text-[#0F172A]'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </section>

      {error ? (
        <div role="alert" className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <p className="text-sm text-[#BE123C]">{error}</p>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-52 bg-white border border-slate-200 rounded-lg p-6 animate-pulse" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800">{t('emptyTeardown')}</p>
          <button
            type="button"
            onClick={() => {
              setTier('ALL');
              setSelectedTag('ALL');
              setQuery('');
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-[#0F172A] rounded-md cursor-pointer"
          >
            {t('viewAllTeardowns')}
          </button>
        </div>
      ) : (
        <>
          {/* Tier 1 Salience: Lead L3 Deep-Dive Story with Gameplay Visual */}
          {leadArticle && (() => {
            const leadVisual = getGameVisualBySlugOrName(leadArticle.slug, leadArticle.game_name);
            return (
              <article className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectTeardown(leadArticle.slug)}
                    aria-label={leadArticle.title}
                    className="group block w-full text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-md"
                  >
                    <GameScreenshotThumbnail
                      asset={leadVisual}
                      aspectClass="aspect-[4/3]"
                      className="rounded-md"
                    />
                  </button>
                  <p className="text-xs font-editorial text-slate-500 leading-relaxed">
                    <span className="font-mono font-semibold text-[#0F172A] mr-1.5">
                      {t('figLabel', { n: '01' })}
                    </span>
                    {resolveVisualText(locale, leadVisual.caption)}
                  </p>
                </div>

                <div className="lg:col-span-7 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#1D4ED8]">
                        {leadArticle.tier === 'DEEP_DIVE' ? t('tierL3Featured') : t('tierL2Featured')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => onOpenGame(leadArticle.game_id)}
                        className="text-slate-700 hover:text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        {leadArticle.game_name}
                      </button>
                      <span aria-hidden="true">·</span>
                      <span>{tGenre(leadArticle.game_genre || '')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tMonetization(leadArticle.game_monetization || 'UNKNOWN')}</span>
                      {leadArticle.published_at && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{leadArticle.published_at.slice(0, 10)}</span>
                        </>
                      )}
                    </div>

                    <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] leading-snug">
                      <button
                        type="button"
                        onClick={() => onSelectTeardown(leadArticle.slug)}
                        className="text-left hover:text-[#1D4ED8] transition-colors cursor-pointer"
                      >
                        {leadArticle.title}
                      </button>
                    </h2>

                    <p className="text-[15px] leading-relaxed text-slate-700">
                      <span className="font-semibold text-[#0F172A]">{t('soulHookLabel')}</span>
                      {leadArticle.soul_hook}
                    </p>
                  </div>

                  {/* Compact 4-dimension Feasibility Matrix */}
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-medium text-slate-500">{t('feasibilityMatrixTitle')}</span>
                      <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                        {computeAvgFeasibility(leadArticle.feasibility_scores)} / 5.0
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { key: 'art', label: t('dimArt') },
                        { key: 'mechanic', label: t('dimMechanic') },
                        { key: 'ua', label: t('dimUa') },
                        { key: 'depth', label: t('dimDepth') },
                      ].map(({ key, label }) => {
                        const dim = leadArticle.feasibility_scores?.[key as keyof FeasibilityScores];
                        const score = dim?.score ?? 0;
                        return (
                          <div key={key} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-slate-600 truncate pr-1">{label}</span>
                              <span className="font-mono font-medium text-[#0F172A] tabular-nums shrink-0">
                                {score}/5
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#0F172A] rounded-full"
                                style={{ width: `${(score / 5) * 100}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      {(leadArticle.tags ?? []).map((tag, idx) => (
                        <span key={tag}>
                          {idx > 0 && <span className="mr-2" aria-hidden="true">/</span>}
                          {tag}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectTeardown(leadArticle.slug)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {t('readFullTeardown')}
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })()}

          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {restArticles.map((article) => {
              const visual = getGameVisualBySlugOrName(article.slug, article.game_name);
              return (
                <article
                  key={article.id}
                  className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectTeardown(article.slug)}
                    aria-label={article.title}
                    className="group block w-full text-left cursor-pointer border-b border-slate-100"
                  >
                    <GameScreenshotThumbnail
                      asset={visual}
                      aspectClass="aspect-[16/10]"
                      className="border-0 rounded-none"
                    />
                  </button>

                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span
                          className={
                            article.tier === 'DEEP_DIVE'
                              ? 'font-semibold text-[#1D4ED8]'
                              : 'font-medium text-slate-700'
                          }
                        >
                          {article.tier === 'DEEP_DIVE' ? t('tierL3Short') : t('tierL2Short')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => onOpenGame(article.game_id)}
                          className="hover:text-[#1D4ED8] hover:underline cursor-pointer"
                        >
                          {article.game_name}
                        </button>
                        <span aria-hidden="true">·</span>
                        <span>{tGenre(article.game_genre || '')}</span>
                        {article.published_at && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{article.published_at.slice(0, 10)}</span>
                          </>
                        )}
                      </div>

                      <h3 className="text-lg font-editorial font-bold text-[#0F172A] leading-snug">
                        <button
                          type="button"
                          onClick={() => onSelectTeardown(article.slug)}
                          className="text-left hover:text-[#1D4ED8] transition-colors cursor-pointer"
                        >
                          {article.title}
                        </button>
                      </h3>

                      <p className="text-sm leading-relaxed text-slate-600 line-clamp-3">
                        {article.soul_hook}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                      <span className="text-slate-500 font-mono tabular-nums">
                        {t('feasibilityAvgLabel')}{' '}
                        <strong className="text-[#0F172A]">{computeAvgFeasibility(article.feasibility_scores)}</strong> / 5.0
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectTeardown(article.slug)}
                        className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {t('expandFullText')}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
