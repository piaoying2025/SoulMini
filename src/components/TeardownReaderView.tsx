import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, LineChart, PenLine } from 'lucide-react';
import type { FeasibilityScores, TeardownArticle } from '../lib/types';
import { formatMonetizationLabel } from './DailyRadarView';
import { MarkdownBlock } from './MarkdownBlock';
import { computeAvgFeasibility } from './TeardownLibraryView';

interface TeardownReaderViewProps {
  slug: string;
  onBack: () => void;
  onOpenGame: (gameId: number) => void;
  onEditTeardown: (article: TeardownArticle) => void;
  onSelectTag: (tag: string) => void;
}

const DIMENSION_META: Array<{ key: keyof FeasibilityScores; label: string }> = [
  { key: 'art', label: '美术资产门槛' },
  { key: 'mechanic', label: '玩法原型复杂度' },
  { key: 'ua', label: '买量素材吸量度' },
  { key: 'depth', label: '长线数值深度' },
];

export function TeardownReaderView({
  slug,
  onBack,
  onOpenGame,
  onEditTeardown,
  onSelectTag,
}: TeardownReaderViewProps) {
  const [article, setArticle] = useState<TeardownArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [collapsedKeys, setCollapsedKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setCollapsedKeys({});

    fetch(`/api/teardowns/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || '加载拆解文章失败');
        setArticle(json as TeardownArticle);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : '加载拆解文章失败');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [slug]);

  const toggleSection = (key: string) => {
    setCollapsedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="h-8 w-40 bg-slate-200 rounded animate-pulse" />
        <div className="h-44 bg-white border border-slate-200 rounded-lg animate-pulse" />
        <div className="h-96 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-4">
        <p role="alert" className="text-sm text-[#BE123C]">
          {error || '文章不存在'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-medium text-white bg-[#0F172A] rounded-md cursor-pointer"
        >
          返回机制拆解库
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top Contextual Utility Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          返回机制拆解库
        </button>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onOpenGame(article.game_id)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
          >
            <LineChart className="w-3.5 h-3.5" />
            查看《{article.game_name}》双榜历史曲线
          </button>
          <button
            type="button"
            onClick={() => onEditTeardown(article)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:text-[#0F172A] hover:border-slate-300 rounded-md cursor-pointer whitespace-nowrap"
          >
            <PenLine className="w-3.5 h-3.5" />
            在采编后台精修
          </button>
        </div>
      </div>

      {/* Monograph Title Header + Soul Hook */}
      <header className="bg-white border border-slate-200 rounded-lg p-6 sm:p-10 space-y-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold text-[#1D4ED8]">
            {article.tier === 'DEEP_DIVE' ? 'L3 深度机制拆解' : 'L2 前15分钟轻量化微拆解'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-700 font-medium">{article.game_name}</span>
          <span aria-hidden="true">·</span>
          <span>{article.game_publisher}</span>
          <span aria-hidden="true">·</span>
          <span>{article.game_genre}</span>
          <span aria-hidden="true">·</span>
          <span>{formatMonetizationLabel(article.game_monetization || 'UNKNOWN')}（观测估算）</span>
          {article.published_at && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{article.published_at.slice(0, 10)}</span>
            </>
          )}
        </div>

        <h1 className="text-2xl sm:text-4xl font-bold text-[#0F172A] leading-tight max-w-4xl">
          {article.title}
        </h1>

        {/* One-Line Soul Hook Pull-Quote (Top/Bottom hairline dividers — zero thick left accent bar) */}
        <div className="py-5 border-y border-slate-200 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">一句话灵魂诊断（Soul Hook）</p>
          <p className="text-lg font-editorial text-[#0F172A] leading-relaxed">
            {article.soul_hook}
          </p>
        </div>
      </header>

      {/* Asymmetric Two-Column Reading Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sticky Rail: TOC + 4-Dimension Feasibility Matrix */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
          {/* Auto-generated TOC Anchors from sections_json */}
          <nav
            aria-label="拆解目录"
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
          >
            <h2 className="text-xs font-semibold text-slate-500">结构化目录锚点</h2>
            <ol className="space-y-2 text-sm">
              {(article.sections_json ?? []).map((sec, idx) => (
                <li key={sec.key}>
                  <a
                    href={`#section-${sec.key}`}
                    className="flex items-baseline gap-2 text-slate-700 hover:text-[#1D4ED8] transition-colors"
                  >
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span>{sec.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {/* 4-Dimension Indie Feasibility Matrix */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-baseline justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">中小团队可复用度评估</h2>
                <p className="text-xs text-slate-500 mt-0.5">1–5 分制（分数越高代表借鉴胜率越高）</p>
              </div>
              <span className="font-mono text-xl font-bold text-[#1D4ED8] tabular-nums">
                {computeAvgFeasibility(article.feasibility_scores)}
              </span>
            </div>

            <div className="space-y-4">
              {DIMENSION_META.map(({ key, label }) => {
                const dim = article.feasibility_scores?.[key];
                const score = dim?.score ?? 0;
                return (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#0F172A]">{label}</span>
                      <span className="font-mono font-semibold text-slate-700 tabular-nums">
                        {score} / 5
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] rounded-full"
                        style={{ width: `${(score / 5) * 100}%` }}
                      />
                    </div>
                    {dim?.reason && (
                      <p className="text-xs leading-relaxed text-slate-600">{dim.reason}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Tag Links */}
          {article.tags && article.tags.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-500">关联机制标签</h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                {article.tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onSelectTag(tag)}
                    className="text-slate-700 hover:text-[#1D4ED8] underline underline-offset-4 decoration-slate-300 cursor-pointer"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </section>
          )}
        </aside>

        {/* Right Main Reading Column: Collapsible Structured Sections */}
        <div className="lg:col-span-8 space-y-6">
          {(article.sections_json ?? []).map((sec, idx) => {
            const isCollapsed = Boolean(collapsedKeys[sec.key]);
            return (
              <section
                key={sec.key}
                id={`section-${sec.key}`}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-24"
              >
                <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                      0{idx + 1}. {sec.title}
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs text-slate-500 mt-1">{sec.subtitle}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.key)}
                    aria-expanded={!isCollapsed}
                    aria-label={`${isCollapsed ? '展开' : '折叠'}章节：${sec.title}`}
                    className="p-2 text-slate-400 hover:text-[#0F172A] hover:bg-slate-50 rounded-md cursor-pointer shrink-0"
                  >
                    {isCollapsed ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronUp className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {!isCollapsed && (
                  <div className="px-6 py-6">
                    <MarkdownBlock content={sec.md} />
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
