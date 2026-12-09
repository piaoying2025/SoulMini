import { useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { recordBrandTap } from '../lib/editorial-auth';
import type { StringTranslationKey } from '../lib/i18n';
import { LanguageSwitcher } from './LanguageSwitcher';

export type MainRoute = 'radar' | 'teardowns' | 'reports' | 'search' | 'editorial';

interface TopNavProps {
  activeRoute: MainRoute;
  editorialUnlocked: boolean;
  onNavigate: (route: MainRoute) => void;
  onTriggerEditorialGate: () => void;
}

const NAV_ITEMS: Array<{ id: Exclude<MainRoute, 'editorial'>; labelKey: StringTranslationKey }> = [
  { id: 'radar', labelKey: 'navRadar' },
  { id: 'teardowns', labelKey: 'navTeardowns' },
  { id: 'reports', labelKey: 'navReports' },
  { id: 'search', labelKey: 'navSearch' },
];

export function TopNav({
  activeRoute,
  editorialUnlocked,
  onNavigate,
  onTriggerEditorialGate,
}: TopNavProps) {
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const brandTapTimesRef = useRef<number[]>([]);

  const handleSelect = (route: MainRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  const handleBrandClick = () => {
    const { nextTimestamps, triggered } = recordBrandTap(brandTapTimesRef.current, Date.now());
    brandTapTimesRef.current = nextTimestamps;
    if (triggered) {
      setMobileOpen(false);
      onTriggerEditorialGate();
      return;
    }
    if (activeRoute !== 'radar') {
      handleSelect('radar');
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Single-line Brand Wordmark (5 rapid clicks unlocks editorial verification) */}
        <button
          type="button"
          onClick={handleBrandClick}
          className="font-editorial text-base sm:text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 hover:text-[#1D4ED8] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] cursor-pointer truncate max-w-[170px] sm:max-w-none select-none"
        >
          {t('brandName')}
        </button>

        {/* Zone 2: 4 Clean Single-Line Text Navigation Links */}
        <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] ${
                  isActive ? 'text-[#1D4ED8]' : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {t(item.labelKey)}
                {isActive && (
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-[#1D4ED8]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Switcher (+ Editorial Studio entry only after verified unlock) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <LanguageSwitcher />
          {editorialUnlocked && (
            <button
              type="button"
              onClick={() => handleSelect('editorial')}
              className={`hidden sm:inline-flex px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                activeRoute === 'editorial'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
              }`}
            >
              {t('navEditorial')}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t('closeMenu') : t('openMenu')}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  isActive ? 'bg-slate-100 text-[#1D4ED8]' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {t(item.labelKey)}
              </button>
            );
          })}
          {editorialUnlocked && (
            <button
              type="button"
              onClick={() => handleSelect('editorial')}
              className={`sm:hidden w-full text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                activeRoute === 'editorial' ? 'bg-blue-50 text-[#1D4ED8]' : 'text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              {t('navEditorial')}
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
