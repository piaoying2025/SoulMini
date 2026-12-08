import { useCallback, useState } from 'react';
import { DailyRadarView } from './components/DailyRadarView';
import { EditorialStudioView } from './components/EditorialStudioView';
import { GameDetailDrawer } from './components/GameDetailDrawer';
import { GlobalSearchView } from './components/GlobalSearchView';
import { RankingReportsView } from './components/RankingReportsView';
import { TeardownLibraryView } from './components/TeardownLibraryView';
import { TeardownReaderView } from './components/TeardownReaderView';
import { TopNav, type MainRoute } from './components/TopNav';
import type { TeardownArticle } from './lib/types';

export default function App() {
  const [route, setRoute] = useState<MainRoute>('radar');
  const [activeTeardownSlug, setActiveTeardownSlug] = useState<string | null>(null);
  const [teardownTagFilter, setTeardownTagFilter] = useState<string>('ALL');
  const [activeReportCode, setActiveReportCode] = useState<string | null>(null);
  const [drawerGameId, setDrawerGameId] = useState<number | null>(null);

  // Editorial preselection handoffs
  const [editorialGameId, setEditorialGameId] = useState<number | null>(null);
  const [editorialArticle, setEditorialArticle] = useState<TeardownArticle | null>(null);

  const handleNavigate = (nextRoute: MainRoute) => {
    setRoute(nextRoute);
    if (nextRoute !== 'teardowns') {
      setActiveTeardownSlug(null);
    } else {
      setActiveTeardownSlug(null);
    }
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

  const handleOpenEditorialForGame = (gameId: number) => {
    setEditorialArticle(null);
    setEditorialGameId(gameId);
    setRoute('editorial');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditTeardown = (article: TeardownArticle) => {
    setEditorialGameId(null);
    setEditorialArticle(article);
    setRoute('editorial');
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
      <TopNav activeRoute={route} onNavigate={handleNavigate} />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {route === 'radar' && (
          <DailyRadarView
            onOpenGame={(gid) => setDrawerGameId(gid)}
            onOpenTeardown={handleOpenTeardown}
            onOpenEditorialForGame={handleOpenEditorialForGame}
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
            onEditTeardown={handleEditTeardown}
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

        {route === 'editorial' && (
          <EditorialStudioView
            preselectedGameId={editorialGameId}
            editingArticle={editorialArticle}
            onClearPreselect={handleClearEditorialPreselect}
            onOpenTeardown={handleOpenTeardown}
            onOpenGame={(gid) => setDrawerGameId(gid)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            直击灵魂的小游戏 · 面向微信小游戏开发者的情报站与机制拆解库 · 非官方公开之变现推断均标注为「观测估算」
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('radar')}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              今日雷达
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('teardowns')}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              机制拆解
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('reports')}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              双榜报告
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('editorial')}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              采编后台
            </button>
          </div>
        </div>
      </footer>

      <GameDetailDrawer
        gameId={drawerGameId}
        onClose={() => setDrawerGameId(null)}
        onOpenTeardown={handleOpenTeardown}
        onOpenReport={handleOpenReport}
        onStartTeardown={handleOpenEditorialForGame}
      />
    </div>
  );
}
