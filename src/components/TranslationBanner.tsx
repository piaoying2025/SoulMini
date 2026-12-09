import { Languages, Loader2, Sparkles } from 'lucide-react';
import { useI18n } from '../context/I18nContext';

interface TranslationBannerProps {
  hasTranslation: boolean;
  showOriginal: boolean;
  isCached: boolean;
  translating: boolean;
  error: string | null;
  onTranslate: () => void;
  onToggleOriginal: () => void;
}

export function TranslationBanner({
  hasTranslation,
  showOriginal,
  isCached,
  translating,
  error,
  onTranslate,
  onToggleOriginal,
}: TranslationBannerProps) {
  const { locale, localeMeta, t } = useI18n();
  if (locale === 'zh-CN') return null;

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-start sm:items-center gap-2.5 text-xs text-slate-600">
        <Languages className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
        <div className="space-y-0.5">
          <p className="text-slate-700 font-medium">
            {hasTranslation && !showOriginal
              ? `${t('translateBarTranslated')} (${localeMeta.nativeName})`
              : t('translateBarOriginal')}
          </p>
          {hasTranslation && !showOriginal && isCached && (
            <p className="text-[11px] text-slate-500">{t('translationCachedNote')}</p>
          )}
          {error && (
            <p role="alert" className="text-[11px] text-[#BE123C]">
              {error}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {hasTranslation ? (
          <button
            type="button"
            onClick={onToggleOriginal}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:text-[#0F172A] hover:border-slate-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            {showOriginal ? t('showTranslated') : t('showOriginal')}
          </button>
        ) : (
          <button
            type="button"
            onClick={onTranslate}
            disabled={translating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            {translating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {translating ? t('translatingAction') : t('translateAction')}
          </button>
        )}
      </div>
    </div>
  );
}
