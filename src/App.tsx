import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DailyRadarView } from './components/DailyRadarView';
import { EditorialAuthModal } from './components/EditorialAuthModal';
import { EditorialStudioView } from './components/EditorialStudioView';
import { GameDetailDrawer } from './components/GameDetailDrawer';
import { GlobalSearchView } from './components/GlobalSearchView';
import { RankingReportsView } from './components/RankingReportsView';
import { TeardownLibraryView } from './components/TeardownLibraryView';
import { TeardownReaderView } from './components/TeardownReaderView';
import { TopNav, type MainRoute } from './components/TopNav';
import { useI18n } from './context/I18nContext';
import type { TeardownArticle } from './lib/types';

interface ParsedLocation {
  route: MainRoute;
  reportCode: string | null;
  teardownSlug: string | null;
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function parsePathname(pathname: string): ParsedLocation {
  const clean = pathname.replace(/\/+$/, '') || '/';

  const reportMatch = clean.match(/^\/reports\/([^/]+)$/);
  if (reportMatch) {
    return { route: 'reports', reportCode: safeDecode(reportMatch[1]), teardownSlug: null };
  }
  if (clean === '/reports') {
    return { route: 'reports', reportCode: null, teardownSlug: null };
  }

  const teardownMatch = clean.match(/^\/teardowns\/([^/]+)$/);
  if (teardownMatch) {
    return { route: 'teardowns', reportCode: null, teardownSlug: safeDecode(teardownMatch[1]) };
  }
  if (clean === '/teardowns') {
    return { route: 'teardowns', reportCode: null, teardownSlug: null };
  }

  if (clean === '/search') {
    return { route: 'search', reportCode: null, teardownSlug: null };
  }
  if (clean === '/editorial') {
    return { route: 'editorial', reportCode: null, teardownSlug: null };
  }

  return { route: 'radar', reportCode: null, teardownSlug: null };
}

function buildPathname(state: ParsedLocation): string {
  if (state.route === 'reports') {
    return state.reportCode ? `/reports/${encodeURIComponent(state.reportCode)}` : '/reports';
  }
  if (state.route === 'teardowns') {
    return state.teardownSlug ? `/teardowns/${encodeURIComponent(state.teardownSlug)}` : '/teardowns';
  }
  if (state.route === 'search') return '/search';
  if (state.route === 'editorial') return '/editorial';
  return '/';
}

export default function App() {
  const { t, locale } = useI18n();
  const initialLoc = useMemo(() => {
    if (typeof window === 'undefined') {
      return { route: 'radar' as MainRoute, reportCode: null, teardownSlug: null };
    }
    return parsePathname(window.location.pathname);
  }, []);

  const [route, setRoute] = useState<MainRoute>(
    initialLoc.route === 'editorial' ? 'radar' : initialLoc.route
  );
  const [activeTeardownSlug, setActiveTeardownSlug] = useState<string | null>(
    initialLoc.teardownSlug
  );
  const [teardownTagFilter, setTeardownTagFilter] = useState<string>('ALL');
  const [activeReportCode, setActiveReportCode] = useState<string | null>(
    initialLoc.reportCode
  );
  const [drawerGameId, setDrawerGameId] = useState<number | null>(null);

  // Dynamic page title state from active detail views
  const [activeReportMeta, setActiveReportMeta] = useState<{ code: string; title: string } | null>(
    null
  );
  const [activeTeardownMeta, setActiveTeardownMeta] = useState<{
    slug: string;
    title: string;
  } | null>(null);

  // Hidden editorial studio auth state
  const [editorialUnlocked, setEditorialUnlocked] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(initialLoc.route === 'editorial');

  // Editorial preselection handoffs
  const [editorialGameId, setEditorialGameId] = useState<number | null>(null);
  const [editorialArticle, setEditorialArticle] = useState<TeardownArticle | null>(null);

  const lastTrackedPathRef = useRef<string | null>(null);
  const isFirstTrackRef = useRef(true);

  const pushPath = useCallback((next: ParsedLocation, replace = false) => {
    if (typeof window === 'undefined') return;
    const targetPath = buildPathname(next);
    if (window.location.pathname === targetPath) return;
    if (replace) {
      window.history.replaceState(null, '', targetPath);
    } else {
      window.history.pushState(null, '', targetPath);
    }
  }, []);

  // Handle browser Back / Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const parsed = parsePathname(window.location.pathname);
      if (parsed.route === 'editorial' && !editorialUnlocked) {
        setAuthModalOpen(true);
        setRoute('radar');
        setActiveTeardownSlug(null);
        setActiveReportCode(null);
        return;
      }
      setRoute(parsed.route);
      setActiveTeardownSlug(parsed.teardownSlug);
      setActiveReportCode(parsed.reportCode);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [editorialUnlocked]);

  // Dynamic document.title for SEO & social sharing
  useEffect(() => {
    const brand = t('brandName');
    if (route === 'teardowns') {
      if (activeTeardownSlug && activeTeardownMeta?.slug === activeTeardownSlug) {
        document.title = `${activeTeardownMeta.title} | ${t('navTeardowns')} | ${brand}`;
      } else {
        document.title = `${t('navTeardowns')} | ${brand}`;
      }
      return;
    }
    if (route === 'reports') {
      if (activeReportCode && activeReportMeta?.code === activeReportCode) {
        document.title = `${activeReportMeta.title} (${activeReportMeta.code}) | ${t('navReports')} | ${brand}`;
      } else if (activeReportCode) {
        document.title = `${activeReportCode} | ${t('navReports')} | ${brand}`;
      } else {
        document.title = `${t('navReports')} | ${brand}`;
      }
      return;
    }
    if (route === 'search') {
      document.title = `${t('navSearch')} | ${brand}`;
      return;
    }
    if (route === 'editorial') {
      document.title = `${t('navEditorial')} | ${brand}`;
      return;
    }
    document.title = t('pageTitle');
  }, [
    route,
    activeTeardownSlug,
    activeTeardownMeta,
    activeReportCode,
    activeReportMeta,
    locale,
    t,
  ]);

  // Lightweight cookieless page-view tracking on route/detail transitions
  const currentCanonicalPath = useMemo(
    () =>
      buildPathname({
        route,
        reportCode: route === 'reports' ? activeReportCode : null,
        teardownSlug: route === 'teardowns' ? activeTeardownSlug : null,
      }),
    [route, activeReportCode, activeTeardownSlug]
  );

  useEffect(() => {
    if (route === 'editorial') return;
    if (lastTrackedPathRef.current === currentCanonicalPath) return;
    lastTrackedPathRef.current = currentCanonicalPath;

    const referrer = isFirstTrackRef.current ? document.referrer || '' : '';
    isFirstTrackRef.current = false;

    const payload = JSON.stringify({ path: currentCanonicalPath, referrer });
    fetch('/api-soulmini/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {
      // Analytics is best-effort and must never affect UX
    });
  }, [currentCanonicalPath, route]);

  const handleNavigate = (nextRoute: MainRoute) => {
    if (nextRoute === 'editorial' && !editorialUnlocked) {
      setAuthModalOpen(true);
      return;
    }
    setRoute(nextRoute);
    setActiveTeardownSlug(null);
    if (nextRoute !== 'reports') {
      setActiveReportCode(null);
    }
    pushPath({
      route: nextRoute,
      reportCode: nextRoute === 'reports' ? activeReportCode : null,
      teardownSlug: null,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTriggerEditorialGate = () => {
    if (editorialUnlocked) {
      handleNavigate('editorial');
    } else {
      setAuthModalOpen(true);
    }
  };

  const handleEditorialVerified = () => {
    setEditorialUnlocked(true);
    setAuthModalOpen(false);
    setRoute('editorial');
    setActiveTeardownSlug(null);
    pushPath({ route: 'editorial', reportCode: null, teardownSlug: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLockEditorial = () => {
    setEditorialUnlocked(false);
    setEditorialGameId(null);
    setEditorialArticle(null);
    setRoute('radar');
    pushPath({ route: 'radar', reportCode: null, teardownSlug: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTeardown = (slug: string) => {
    setRoute('teardowns');
    setActiveTeardownSlug(slug);
    pushPath({ route: 'teardowns', reportCode: null, teardownSlug: slug });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToTeardownLibrary = () => {
    setActiveTeardownSlug(null);
    setActiveTeardownMeta(null);
    pushPath({ route: 'teardowns', reportCode: null, teardownSlug: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenReport = (reportCode: string) => {
    setActiveReportCode(reportCode);
    setRoute('reports');
    pushPath({ route: 'reports', reportCode, teardownSlug: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectReport = useCallback(
    (reportCode: string) => {
      setActiveReportCode(reportCode);
      pushPath({ route: 'reports', reportCode, teardownSlug: null });
    },
    [pushPath]
  );

  const handleClearEditorialPreselect = useCallback(() => {
    setEditorialGameId(null);
    setEditorialArticle(null);
  }, []);

  const handleSelectTagFromReader = (tag: string) => {
    setTeardownTagFilter(tag);
    setActiveTeardownSlug(null);
    setActiveTeardownMeta(null);
    setRoute('teardowns');
    pushPath({ route: 'teardowns', reportCode: null, teardownSlug: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopNav
        activeRoute={route}
        editorialUnlocked={editorialUnlocked}
        onNavigate={handleNavigate}
        onTriggerEditorialGate={handleTriggerEditorialGate}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {route === 'radar' && (
          <DailyRadarView
            onOpenGame={(gid) => setDrawerGameId(gid)}
            onOpenTeardown={handleOpenTeardown}
          />
        )}

        {route === 'teardowns' && !activeTeardownSlug && (
          <TeardownLibraryView
            initialTag={teardownTagFilter}
            onSelectTeardown={handleOpenTeardown}
            onOpenGame={(gid) => setDrawerGameId(gid)}
          />
        )}

        {route === 'teardowns' && activeTeardownSlug && (
          <TeardownReaderView
            slug={activeTeardownSlug}
            onBack={handleBackToTeardownLibrary}
            onOpenGame={(gid) => setDrawerGameId(gid)}
            onSelectTag={handleSelectTagFromReader}
            onArticleChange={setActiveTeardownMeta}
          />
        )}

        {route === 'reports' && (
          <RankingReportsView
            initialReportCode={activeReportCode}
            onSelectReport={handleSelectReport}
            onActiveReportChange={setActiveReportMeta}
            onOpenTeardown={handleOpenTeardown}
            onOpenGame={(gid) => setDrawerGameId(gid)}
          />
        )}

        {route === 'search' && (
          <GlobalSearchView
            onOpenGame={(gid) => setDrawerGameId(gid)}
            onOpenTeardown={handleOpenTeardown}
          />
        )}

        {route === 'editorial' && editorialUnlocked && (
          <EditorialStudioView
            preselectedGameId={editorialGameId}
            editingArticle={editorialArticle}
            onClearPreselect={handleClearEditorialPreselect}
            onOpenTeardown={handleOpenTeardown}
            onOpenGame={(gid) => setDrawerGameId(gid)}
            onLockEditorial={handleLockEditorial}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <p>{t('footerDisclaimer')}</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('radar')}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              {t('navRadar')}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('teardowns')}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              {t('navTeardowns')}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('reports')}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              {t('navReports')}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('search')}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              {t('navSearch')}
            </button>
          </div>
        </div>
        <div className="border-t border-slate-100 py-3 px-4 text-center text-xs text-slate-400">
          <a
            href="https://beian.miit.gov.cn/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-600 transition-colors"
          >
            鄂ICP备2026064089号-3
          </a>
        </div>
      </footer>

      <GameDetailDrawer
        gameId={drawerGameId}
        onClose={() => setDrawerGameId(null)}
        onOpenTeardown={handleOpenTeardown}
        onOpenReport={handleOpenReport}
      />

      <EditorialAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onVerified={handleEditorialVerified}
      />
    </div>
  );
}
