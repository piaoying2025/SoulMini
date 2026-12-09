import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { SUPPORTED_LOCALES, type LocaleCode } from '../lib/i18n';

export function LanguageSwitcher() {
  const { locale, localeMeta, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const tier1 = SUPPORTED_LOCALES.filter((l) => l.tier === 1);
  const tier2 = SUPPORTED_LOCALES.filter((l) => l.tier === 2);

  const handleChoose = (code: LocaleCode) => {
    setLocale(code);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('langLabel')}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
      >
        <Globe className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
        <span>{localeMeta.shortLabel}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('langLabel')}
          className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-lg shadow-lg py-2 z-50"
        >
          <div className="px-3 py-1 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            {t('langTier1')}
          </div>
          {tier1.map((item) => {
            const active = item.code === locale;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => handleChoose(item.code)}
                className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active ? 'bg-blue-50/70 text-[#1D4ED8] font-medium' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{item.nativeName}</span>
                <span className="inline-flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[10px] text-slate-400">{item.code}</span>
                  {active && <Check className="w-3.5 h-3.5 text-[#1D4ED8]" />}
                </span>
              </button>
            );
          })}

          <div className="my-1.5 border-t border-slate-100" />
          <div className="px-3 py-1 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            {t('langTier2')}
          </div>
          {tier2.map((item) => {
            const active = item.code === locale;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => handleChoose(item.code)}
                className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active ? 'bg-blue-50/70 text-[#1D4ED8] font-medium' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{item.nativeName}</span>
                <span className="inline-flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[10px] text-slate-400">{item.code}</span>
                  {active && <Check className="w-3.5 h-3.5 text-[#1D4ED8]" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
