import { useEffect, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import type { TeardownArticle } from '../lib/types';
import { formatMonetizationLabel } from './DailyRadarView';

interface SearchGameRow {
  id: number;
  canonical_name: string;
  publisher: string;
  genre: string;
  monetization_type: string;
  first_seen_date: string;
  latest_bestseller_rank: number | null;
  latest_popular_rank: number | null;
  teardown_count: number;
  aliases: string[];
}

interface GlobalSearchViewProps {
  onOpenGame: (gameId: number) => void;
  onOpenTeardown: (slug: string) => void;
}

const GENRES = ['ALL', '塔防', 'Roguelike', '搜打撤', '模拟经营', '消除', 'SLG', '放置RPG', '益智解谜'];

export function GlobalSearchView({ onOpenGame, onOpenTeardown }: GlobalSearchViewProps) {
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('ALL');
  const [monetization, setMonetization] = useState('ALL');
  const [games, setGames] = useState<SearchGameRow[]>([]);
  const [teardowns, setTeardowns] = useState<TeardownArticle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    const gParams = new URLSearchParams({ genre, monetization });
    if (query.trim()) gParams.set('q', query.trim());

    const tParams = new URLSearchParams({ status: 'PUBLISHED' });
    if (query.trim()) tParams.set('q', query.trim());

    Promise.all([
      fetch(`/api/games?${gParams.toString()}`, { signal: controller.signal }).then((r) => r.json()),
      fetch(`/api/teardowns?${tParams.toString()}`, { signal: controller.signal }).then((r) => r.json()),
    ])
      .then(([gJson, tJson]) => {
        setGames((gJson.games ?? []) as SearchGameRow[]);
        setTeardowns((tJson.teardowns ?? []) as TeardownArticle[]);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') console.error(err);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [query, genre, monetization]);

  return (
    <div className="space-y-8">
      <section className="space-y-4 pb-6 border-b border-slate-200">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500">
            聚合实体检索 · 支持按标准游戏名、马甲包/活动别名、品类与变现模式联动查询
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            全库实体与玩法机制检索
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[260px]">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <label htmlFor="global-search-input" className="sr-only">
              搜索游戏名、马甲别名、厂商或玩法词条
            </label>
            <input
              id="global-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="输入游戏名、马甲/周年庆别名（如「周年庆版」「极速版」）、厂商或玩法词条..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <label htmlFor="search-genre" className="sr-only">
            品类筛选
          </label>
          <select
            id="search-genre"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="text-sm bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-slate-700 focus:border-[#1D4ED8] focus:outline-none cursor-pointer"
          >
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g === 'ALL' ? '全部品类' : g}
              </option>
            ))}
          </select>

          <label htmlFor="search-monetization" className="sr-only">
            变现模式筛选
          </label>
          <select
            id="search-monetization"
            value={monetization}
            onChange={(e) => setMonetization(e.target.value)}
            className="text-sm bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-slate-700 focus:border-[#1D4ED8] focus:outline-none cursor-pointer"
          >
            <option value="ALL">全部变现模式</option>
            <option value="HYBRID">混合变现</option>
            <option value="IAP">IAP 内购</option>
            <option value="IAA">IAA 广告</option>
          </select>
        </div>
      </section>

      {loading ? (
        <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" aria-busy="true" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Games Entity Table */}
          <section className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                匹配的游戏主档实体（<span className="font-mono tabular-nums">{games.length}</span>）
              </h2>
              <span className="text-xs text-slate-500">点击游戏名查看 14 日双榜曲线与别名归并</span>
            </div>

            {games.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                未检索到匹配的游戏实体。
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                      <th className="py-2.5 px-4">标准游戏名 / 归并别名</th>
                      <th className="py-2.5 px-4">品类 · 变现</th>
                      <th className="py-2.5 px-4 text-right">畅销榜</th>
                      <th className="py-2.5 px-4 text-right">人气榜</th>
                      <th className="py-2.5 px-4 text-right">拆解</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {games.map((g) => (
                      <tr key={g.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => onOpenGame(g.id)}
                            className="font-semibold text-[#0F172A] hover:text-[#1D4ED8] text-left cursor-pointer"
                          >
                            {g.canonical_name}
                          </button>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {g.publisher}
                            {g.aliases.filter((a) => a !== g.canonical_name).length > 0 && (
                              <>
                                {' · 别名：'}
                                {g.aliases.filter((a) => a !== g.canonical_name).join(' / ')}
                              </>
                            )}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {g.genre} · {formatMonetizationLabel(g.monetization_type)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                          {g.latest_bestseller_rank ? `#${g.latest_bestseller_rank}` : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                          {g.latest_popular_rank ? `#${g.latest_popular_rank}` : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                          {g.teardown_count > 0 ? `${g.teardown_count} 篇` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Matching Teardowns Sidebar */}
          <section className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                匹配的机制拆解（<span className="font-mono tabular-nums">{teardowns.length}</span>）
              </h2>
            </div>

            {teardowns.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">暂无匹配拆解文章。</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {teardowns.slice(0, 8).map((td) => (
                  <div key={td.id} className="p-4 space-y-1.5">
                    <p className="text-xs text-slate-500">
                      <span className="text-[#1D4ED8] font-medium">
                        {td.tier === 'DEEP_DIVE' ? 'L3 深度' : 'L2 15分实录'}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{td.game_name}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenTeardown(td.slug)}
                      className="text-sm font-semibold text-[#0F172A] hover:text-[#1D4ED8] text-left cursor-pointer leading-snug"
                    >
                      {td.title}
                    </button>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs text-slate-500 truncate max-w-[200px]">
                        {(td.tags ?? []).slice(0, 3).join(' / ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenTeardown(td.slug)}
                        aria-label={`阅读：${td.title}`}
                        className="text-xs text-[#1D4ED8] hover:underline inline-flex items-center gap-0.5 cursor-pointer shrink-0"
                      >
                        阅读 <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
