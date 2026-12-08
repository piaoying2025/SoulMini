import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  getLocaleMeta,
  resolveLocale,
  translate,
  translateDivergence,
  translateGenre,
  translateMonetization,
  translateQuadrant,
  type LocaleCode,
  type LocaleMeta,
  type StringTranslationKey,
} from '../lib/i18n';

const STORAGE_KEY = 'soulmini_locale';

interface I18nContextValue {
  locale: LocaleCode;
  localeMeta: LocaleMeta;
  setLocale: (next: LocaleCode) => void;
  t: (key: StringTranslationKey, params?: Record<string, string | number>) => string;
  tGenre: (genre: string) => string;
  tMonetization: (type: string) => string;
  tQuadrant: (quadrant: string) => string;
  tDivergence: (label?: string | null) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function detectInitialLocale(): LocaleCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) return resolveLocale(saved);
  } catch {
    // Ignore storage restriction in sandboxed iframes
  }
  return 'zh-CN';
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(detectInitialLocale);

  const setLocale = (next: LocaleCode) => {
    const resolved = resolveLocale(next);
    setLocaleState(resolved);
    try {
      window.localStorage.setItem(STORAGE_KEY, resolved);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    const meta = getLocaleMeta(locale);
    document.documentElement.lang = meta.htmlLang;
    document.title = translate(locale, 'pageTitle');
  }, [locale]);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      localeMeta: getLocaleMeta(locale),
      setLocale,
      t: (key, params) => translate(locale, key, params),
      tGenre: (genre) => translateGenre(locale, genre),
      tMonetization: (type) => translateMonetization(locale, type),
      tQuadrant: (quadrant) => translateQuadrant(locale, quadrant),
      tDivergence: (label) => translateDivergence(locale, label),
    }),
    [locale]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
