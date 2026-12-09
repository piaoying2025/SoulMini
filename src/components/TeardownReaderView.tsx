import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, LineChart, PenLine } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { getGameVisualBySlugOrName, type GameVisualAsset } from '../lib/game-media';
import type {
  FeasibilityScores,
  TeardownArticle,
  TranslatedTeardownPayload,
  TranslationApiResponse,
} from '../lib/types';
import { GameScreenshotFigure, ScreenshotLightbox } from './GameScreenshotFigure';
import { MarkdownBlock } from './MarkdownBlock';
import { computeAvgFeasibility } from './TeardownLibraryView';
import { TranslationBanner } from './TranslationBanner';

interface TeardownReaderViewProps {
  slug: string;
  onBack: () => void;
  onOpenGame: (gameId: number) => void;
  onEditTeardown: (article: TeardownArticle) => void;
  onSelectTag: (tag: string) => void;
}

export function TeardownReaderView({
  slug,
  onBack,
  onOpenGame,
  onEditTeardown,
  onSelectTag,
}: TeardownReaderViewProps) {
  const { locale, t, tGenre, tMonetization } = useI18n();
  const [article, setArticle] = useState<TeardownArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [collapsedKeys, setCollapsedKeys] = useState<Record<string, boolean>>({});
  const [translation, setTranslation] = useState<TranslatedTeardownPayload | null>(null);
  const [translationCached, setTranslationCached] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [lightboxAsset, setLightboxAsset] = useState<GameVisualAsset | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setCollapsedKeys({});

    fetch(`/api/teardowns/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load teardown');
        setArticle(json as TeardownArticle);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Failed to load teardown');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [slug]);

  useEffect(() => {
    setTranslation(null);
    setTranslationCached(false);
    setShowOriginal(false);
    setTranslateError(null);
    if (locale === 'zh-CN' || !slug) return;

    const controller = new AbortController();
    fetch(`/api/teardowns/${encodeURIComponent(slug)}/translation?locale=${encodeURIComponent(locale)}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: TranslationApiResponse<TranslatedTeardownPayload> | null) => {
        if (json?.translation) {
          setTranslation(json.translation);
          setTranslationCached(Boolean(json.cached));
          setShowOriginal(false);
        }
      })
      .catch(() => {
        // Ignore abort or silent cache miss
      });

    return () => controller.abort();
  }, [slug, locale]);

  const handleTranslate = async () => {
    if (!article || translating || locale === 'zh-CN') return;
    setTranslating(true);
    setTranslateError(null);
    try {
      const res = await fetch(`/api/teardowns/${encodeURIComponent(article.slug)}/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'AI translation failed');
      setTranslation(json.translation as TranslatedTeardownPayload);
      setTranslationCached(Boolean(json.cached));
      setShowOriginal(false);
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : 'AI translation failed');
    } finally {
      setTranslating(false);
    }
  };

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
          {error || 'Not found'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-medium text-white bg-[#0F172A] rounded-md cursor-pointer"
        >
          {t('backToLibrary')}
        </button>
      </div>
    );
  }

  const useTranslated = Boolean(translation && !showOriginal && locale !== 'zh-CN');
  const displayTitle = useTranslated ? translation!.title : article.title;
  const displayHook = useTranslated ? translation!.soul_hook : article.soul_hook;
  const displaySections = useTranslated ? translation!.sections_json : article.sections_json ?? [];
  const displayTags = useTranslated ? translation!.tags : article.tags ?? [];
  const visualAsset = getGameVisualBySlugOrName(article.slug, article.game_name);

  const dimensionMeta: Array<{ key: keyof FeasibilityScores; label: string }> = [
    { key: 'art', label: t('dimArt') },
    { key: 'mechanic', label: t('dimMechanic') },
    { key: 'ua', label: t('dimUa') },
    { key: 'depth', label: t('dimDepth') },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('backToLibrary')}
        </button>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onOpenGame(article.game_id)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
          >
            <LineChart className="w-3.5 h-3.5" />
            {t('viewRankCurve', { name: article.game_name || '' })}
          </button>
          <button
            type="button"
            onClick={() => onEditTeardown(article)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:text-[#0F172A] hover:border-slate-300 rounded-md cursor-pointer whitespace-nowrap"
          >
            <PenLine className="w-3.5 h-3.5" />
            {t('editInStudio')}
          </button>
        </div>
      </div>

      <TranslationBanner
        hasTranslation={Boolean(translation)}
        showOriginal={showOriginal}
        isCached={translationCached}
        translating={translating}
        error={translateError}
        onTranslate={handleTranslate}
        onToggleOriginal={() => setShowOriginal((prev) => !prev)}
      />

      <header className="bg-white border border-slate-200 rounded-lg p-6 sm:p-10 space-y-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold text-[#1D4ED8]">
            {article.tier === 'DEEP_DIVE' ? t('tierL3') : t('tierL2')}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-700 font-medium">{article.game_name}</span>
          <span aria-hidden="true">·</span>
          <span>{article.game_publisher}</span>
          <span aria-hidden="true">·</span>
          <span>{tGenre(article.game_genre || '')}</span>
          <span aria-hidden="true">·</span>
          <span>{tMonetization(article.game_monetization || 'UNKNOWN')}</span>
          {article.published_at && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{article.published_at.slice(0, 10)}</span>
            </>
          )}
        </div>

        <h1 className="text-2xl sm:text-4xl font-bold text-[#0F172A] leading-tight max-w-4xl">
          {displayTitle}
        </h1>

        <div className="py-5 border-y border-slate-200 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">{t('soulHookFullLabel')}</p>
          <p className="text-lg font-editorial text-[#0F172A] leading-relaxed">{displayHook}</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
          <nav aria-label={t('tocTitle')} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <h2 className="text-xs font-semibold text-slate-500">{t('tocTitle')}</h2>
            <ol className="space-y-2 text-sm">
              {displaySections.map((sec, idx) => (
                <li key={sec.key}>
                  <a
                    href={`#section-${sec.key}`}
                    className="flex items-baseline gap-2 text-slate-700 hover:text-[#1D4ED8] transition-colors"
                  >
                    <span className="font-mono text-xs text-slate-400 tabular-nums">0{idx + 1}.</span>
                    <span>{sec.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-baseline justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">{t('feasibilityMatrixTitle')}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{t('feasibilityScaleHint')}</p>
              </div>
              <span className="font-mono text-xl font-bold text-[#1D4ED8] tabular-nums">
                {computeAvgFeasibility(article.feasibility_scores)}
              </span>
            </div>

            <div className="space-y-4">
              {dimensionMeta.map(({ key, label }) => {
                const dim = article.feasibility_scores?.[key];
                const score = dim?.score ?? 0;
                const reason = useTranslated
                  ? translation!.feasibility_reasons?.[key] || dim?.reason
                  : dim?.reason;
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
                    {reason && <p className="text-xs leading-relaxed text-slate-600">{reason}</p>}
                  </div>
                );
              })}
            </div>
          </section>

          {displayTags.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-500">{t('relatedTagsTitle')}</h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                {displayTags.map((tag, idx) => (
                  <button
                    key={`${tag}-${idx}`}
                    type="button"
                    onClick={() => onSelectTag(article.tags?.[idx] ?? tag)}
                    className="text-slate-700 hover:text-[#1D4ED8] underline underline-offset-4 decoration-slate-300 cursor-pointer"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </section>
          )}
        </aside>

        <div className="lg:col-span-8 space-y-6">
          <GameScreenshotFigure
            asset={visualAsset}
            figureIndex={1}
            onZoom={setLightboxAsset}
          />

          {displaySections.map((sec, idx) => {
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
                    {sec.subtitle && <p className="text-xs text-slate-500 mt-1">{sec.subtitle}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.key)}
                    aria-expanded={!isCollapsed}
                    aria-label={sec.title}
                    className="p-2 text-slate-400 hover:text-[#0F172A] hover:bg-slate-50 rounded-md cursor-pointer shrink-0"
                  >
                    {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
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

      <ScreenshotLightbox asset={lightboxAsset} onClose={() => setLightboxAsset(null)} />
    </div>
  );
}
