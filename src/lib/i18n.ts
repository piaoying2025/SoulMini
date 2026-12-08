import { TIER1_DICTIONARIES } from './i18n-dict-core';
import { TIER2_DICTIONARIES } from './i18n-dict-sea-latam';
import { SUPPORTED_LOCALES, type LocaleCode, type LocaleDictionary, type LocaleMeta } from './i18n-types';

export { SUPPORTED_LOCALES, type LocaleCode, type LocaleDictionary, type LocaleMeta };

export const ALL_DICTIONARIES: Record<LocaleCode, LocaleDictionary> = {
  ...TIER1_DICTIONARIES,
  ...TIER2_DICTIONARIES,
};

export const VALID_LOCALE_SET = new Set<LocaleCode>(SUPPORTED_LOCALES.map((l) => l.code));

/**
 * Resolves any BCP-47 browser tag or stored preference to one of our 10 supported locales.
 */
export function resolveLocale(raw?: string | null): LocaleCode {
  if (!raw) return 'zh-CN';
  const cleaned = raw.trim();
  if (VALID_LOCALE_SET.has(cleaned as LocaleCode)) {
    return cleaned as LocaleCode;
  }

  const lower = cleaned.toLowerCase();
  if (lower.startsWith('zh-tw') || lower.startsWith('zh-hk') || lower.startsWith('zh-mo') || lower.includes('hant')) {
    return 'zh-TW';
  }
  if (lower.startsWith('zh')) return 'zh-CN';
  if (lower.startsWith('en')) return 'en';
  if (lower.startsWith('ja')) return 'ja';
  if (lower.startsWith('ko')) return 'ko';
  if (lower.startsWith('vi')) return 'vi';
  if (lower.startsWith('th')) return 'th';
  if (lower.startsWith('id') || lower.startsWith('in')) return 'id';
  if (lower.startsWith('es')) return 'es';
  if (lower.startsWith('pt')) return 'pt-BR';

  return 'zh-CN';
}

export function getLocaleMeta(locale: LocaleCode): LocaleMeta {
  return SUPPORTED_LOCALES.find((l) => l.code === locale) ?? SUPPORTED_LOCALES[0];
}

export type StringTranslationKey = {
  [K in keyof LocaleDictionary]: LocaleDictionary[K] extends string ? K : never;
}[keyof LocaleDictionary];

export function translate(
  locale: LocaleCode,
  key: StringTranslationKey,
  params?: Record<string, string | number>
): string {
  const dict = ALL_DICTIONARIES[locale] ?? ALL_DICTIONARIES['zh-CN'];
  let text = dict[key] ?? ALL_DICTIONARIES['zh-CN'][key] ?? String(key);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}

export function translateGenre(locale: LocaleCode, genre: string): string {
  const dict = ALL_DICTIONARIES[locale] ?? ALL_DICTIONARIES['zh-CN'];
  return dict.genres[genre] ?? genre;
}

export function translateMonetization(locale: LocaleCode, type: string): string {
  const dict = ALL_DICTIONARIES[locale] ?? ALL_DICTIONARIES['zh-CN'];
  return dict.monetizations[type] ?? dict.monetizations.UNKNOWN;
}

export function translateQuadrant(locale: LocaleCode, quadrant: string): string {
  const dict = ALL_DICTIONARIES[locale] ?? ALL_DICTIONARIES['zh-CN'];
  return dict.quadrants[quadrant] ?? quadrant;
}

export function translateDivergence(locale: LocaleCode, label?: string | null): string {
  if (!label) return '';
  const dict = ALL_DICTIONARIES[locale] ?? ALL_DICTIONARIES['zh-CN'];
  return dict.divergences[label] ?? label;
}
