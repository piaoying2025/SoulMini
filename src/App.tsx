import { useCallback, useState } from 'react';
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

export default function App() {
  const { t } = useI18n();
  const [route, setRoute] = useState<MainRoute>('radar');
  const [activeTeardownSlug, setActiveTeardownSlug] = useState<string | null>(null);
  const [teardownTagFilter, setTeardownTagFilter] = useState<string>('ALL');
  const [activeReportCode, setActiveReportCode] = useState<string | null>(null);
  const [drawerGameId, setDrawerGameId] = useState<number | null>(null);

  // Hidden editorial studio auth state
  const [editorialUnlocked, setEditorialUnlocked] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Editorial preselection handoffs
  const [editorialGameId, setEditorialGameId] = useState<number | null>(null);
  const [editorialArticle, setEditorialArticle] = useState<TeardownArticle | null>(null);

  const handleNavigate = (nextRoute: MainRoute) => {
    if (nextRoute === 'editorial' && !editorialUnlocked) {
      setAuthModalOpen(true);
      return;
    }
    setRoute(nextRoute);
    setActiveTeardownSlug(null);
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLockEditorial = () => {
    setEditorialUnlocked(false);
    setEditorialGameId(null);
    setEditorialArticle(null);
    setRoute('radar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTeardown = (slug: string) => {
    setRoute('teardowns');
    setActiveTeardownSlug(slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenReport = (reportCode: string) => {
    setActiveReportCode(reportCode);
    setRoute('reports');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearEditorialPreselect = useCallback(() => {
    setEditorialGameId(null);
    setEditorialArticle(null);
  }, []);

  const handleSelectTagFromReader = (tag: string) => {
    setTeardownTagFilter(tag);
    setActiveTeardownSlug(null);
    setRoute('teardowns');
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
            onBack={() => setActiveTeardownSlug(null)}
            onOpenGame={(gid) => setDrawerGameId(gid)}
            onSelectTag={handleSelectTagFromReader}
          />
        )}

        {route === 'reports' && (
          <RankingReportsView
            initialReportCode={activeReportCode}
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
