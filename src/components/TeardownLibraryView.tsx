import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import type { FeasibilityScores, TeardownArticle } from '../lib/types';
import { formatMonetizationLabel } from './DailyRadarView';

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

    fetch(`/api/teardowns?${params.toString()}`, { signal: controller.signal })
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
            <p className="text-xs font-medium text-slate-500">
              开发者视角机制拆解库 · L2 前 15 分钟体验实录与 L3 深度机制拆解
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              拆穿爆款表象，看清核心循环与可复用度
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              每篇拆解严格按 v1.1 开发者模板编写：一句话灵魂诊断、0–15 分钟心流卡点、核心循环、商业化闭环、中小团队四维可复用打分与反面批判。
            </p>
          </div>
          <div className="flex items-center gap-6 text-right">
            <div>
              <p className="text-xs text-slate-500">当前收录拆解</p>
              <p className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                {articles.length}
              </p>
            </div>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="内容分层筛选"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
          >
            {[
              { id: 'ALL', label: '全部拆解' },
              { id: 'DEEP_DIVE', label: 'L3 深度机制拆解' },
              { id: 'MICRO_15MIN', label: 'L2 前15分钟微拆解' },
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
              检索拆解文章
            </label>
            <input
              id="teardown-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="检索标题、游戏名、玩法词条..."
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        </div>

        {/* Clickable Mechanism Tag Strip */}
        {(allTags.length > 0 || selectedTag !== 'ALL') && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
            <span>玩法机制标签：</span>
            <button
              type="button"
              onClick={() => setSelectedTag('ALL')}
              className={`transition-colors cursor-pointer whitespace-nowrap ${
                selectedTag === 'ALL'
                  ? 'text-[#1D4ED8] font-semibold underline underline-offset-4'
                  : 'hover:text-[#0F172A]'
              }`}
            >
              全部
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
          <p className="text-sm font-medium text-slate-800">没有符合筛选条件的机制拆解</p>
          <button
            type="button"
            onClick={() => {
              setTier('ALL');
              setSelectedTag('ALL');
              setQuery('');
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-[#0F172A] rounded-md cursor-pointer"
          >
            查看全部拆解
          </button>
        </div>
      ) : (
        <>
          {/* Tier 1 Salience: Lead L3 Deep-Dive Story */}
          {leadArticle && (
            <article className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-8 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#1D4ED8]">
                      {leadArticle.tier === 'DEEP_DIVE' ? '精选 L3 深度机制拆解' : '精选 L2 15分钟实录'}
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
                    <span>{leadArticle.game_genre}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatMonetizationLabel(leadArticle.game_monetization || 'UNKNOWN')}</span>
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
                    <span className="font-semibold text-[#0F172A]">灵魂诊断：</span>
                    {leadArticle.soul_hook}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {(leadArticle.tags ?? []).map((t, idx) => (
                      <span key={t}>
                        {idx > 0 && <span className="mr-2" aria-hidden="true">/</span>}
                        {t}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTeardown(leadArticle.slug)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    阅读完整拆解
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Right Feasibility Matrix Preview */}
              <div className="lg:col-span-4 lg:border-l lg:border-slate-100 lg:pl-8 flex flex-col justify-between gap-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-slate-500">中小团队可复用度矩阵</span>
                  <span className="font-mono text-lg font-semibold text-[#0F172A] tabular-nums">
                    {computeAvgFeasibility(leadArticle.feasibility_scores)} / 5.0
                  </span>
                </div>
                <div className="space-y-3">
                  {[
                    { key: 'art', label: '美术资产门槛' },
                    { key: 'mechanic', label: '玩法原型复杂度' },
                    { key: 'ua', label: '买量素材吸量度' },
                    { key: 'depth', label: '长线数值深度' },
                  ].map(({ key, label }) => {
                    const dim = leadArticle.feasibility_scores?.[key as keyof FeasibilityScores];
                    const score = dim?.score ?? 0;
                    return (
                      <div key={key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600">{label}</span>
                          <span className="font-mono font-medium text-[#0F172A] tabular-nums">
                            {score} / 5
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
            </article>
          )}

          {/* Tier 2 Salience: Structured 2-Column Archive Grid */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {restArticles.map((article) => (
              <article
                key={article.id}
                className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-5 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span
                      className={
                        article.tier === 'DEEP_DIVE'
                          ? 'font-semibold text-[#1D4ED8]'
                          : 'font-medium text-slate-700'
                      }
                    >
                      {article.tier === 'DEEP_DIVE' ? 'L3 深度拆解' : 'L2 15分钟微拆解'}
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
                    <span>{article.game_genre}</span>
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
                    可复用均分 <strong className="text-[#0F172A]">{computeAvgFeasibility(article.feasibility_scores)}</strong> / 5.0
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectTeardown(article.slug)}
                    className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    展开全文
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
