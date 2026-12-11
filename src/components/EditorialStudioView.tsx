import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileUp,
  Lock,
  PenLine,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  BoardType,
  CrawlRun,
  FeasibilityScores,
  TeardownArticle,
  TeardownSection,
  TeardownTier,
} from '../lib/types';
import { useI18n } from '../context/I18nContext';

interface CandidateItem {
  id: number;
  event_date: string;
  board_type: BoardType;
  game_id: number;
  event_type: 'NEW_ENTRY' | 'SURGE' | 'BOARD_DIVERGENCE';
  current_rank: number;
  rank_jump: number | null;
  divergence_label: string | null;
  is_candidate: boolean;
  canonical_name: string;
  genre: string;
  monetization_type: string;
  existing_teardown_slug: string | null;
}

interface GameOption {
  id: number;
  canonical_name: string;
  genre: string;
  publisher: string;
}

interface EditorialStudioViewProps {
  preselectedGameId?: number | null;
  editingArticle?: TeardownArticle | null;
  onClearPreselect: () => void;
  onOpenTeardown: (slug: string) => void;
  onOpenGame: (gameId: number) => void;
  onLockEditorial?: () => void;
}

const DEFAULT_SECTIONS: TeardownSection[] = [
  {
    key: 'first_15m',
    title: '前 15 分钟心流与卡点时间轴',
    subtitle: '0–1m 钩子 / 1–5m 首次正反馈 / 5–15m 首次商业化卡点',
    md: '### 0–1 分钟\n\n### 1–5 分钟\n\n### 5–15 分钟\n',
  },
  {
    key: 'core_loop',
    title: '核心玩法循环（Core Loop）',
    subtitle: '单局操作、反馈节奏与风险博弈',
    md: '- **局内节奏**：\n- **风险博弈**：',
  },
  {
    key: 'monetization',
    title: '系统架构与商业化闭环',
    subtitle: '局外养成、广告点位与内购结构（观测估算）',
    md: '- **局外养成线**：\n- **广告与内购卡点**：',
  },
  {
    key: 'kill_factors',
    title: '反面批判（Kill Factors）',
    subtitle: '中小团队立项前须警惕的隐性短板',
    md: '1. ',
  },
];

const DEFAULT_SCORES: FeasibilityScores = {
  art: { score: 4, reason: '' },
  mechanic: { score: 4, reason: '' },
  ua: { score: 4, reason: '' },
  depth: { score: 3, reason: '' },
};

const SAMPLE_CSV_GOOD = `rank_num,game_name,publisher,genre,monetization_type,app_id
1,无尽冬日（寒潮赛季）,点点互动,SLG,IAP,wx8c9a1001
2,向僵尸开炮（二周年庆版）,大梦龙途,塔防,HYBRID,wx8c9a1002
3,寻道大千[新春福利版],三七互娱,放置RPG,IAP,wx8c9a1003
4,背包乱斗Mini,折纸工坊,Roguelike,HYBRID,wx8c9a1004
5,机甲拼装突围（先锋测试版）,齿轮独立社,搜打撤,HYBRID,wx8c9a9901`;

const SAMPLE_CSV_PARTIAL = `rank_num,game_name,publisher,genre,monetization_type
1,无尽冬日,点点互动,SLG,IAP
2,向僵尸开炮,大梦龙途,塔防,HYBRID`;

type StudioTab = 'pool' | 'editor' | 'ingestion';

export function EditorialStudioView({
  preselectedGameId,
  editingArticle,
  onClearPreselect,
  onOpenTeardown,
  onOpenGame,
  onLockEditorial,
}: EditorialStudioViewProps) {
  const { locale, t, tGenre, tDivergence } = useI18n();
  const [tab, setTab] = useState<StudioTab>('pool');
  const [games, setGames] = useState<GameOption[]>([]);
  const [teardowns, setTeardowns] = useState<TeardownArticle[]>([]);
  const [candidates, setCandidates] = useState<CandidateItem[]>([]);
  const [runs, setRuns] = useState<CrawlRun[]>([]);
  const [loading, setLoading] = useState(true);

  // Editor form state
  const [editId, setEditId] = useState<number | null>(null);
  const [gameId, setGameId] = useState<number>(0);
  const [tier, setTier] = useState<TeardownTier>('MICRO_15MIN');
  const [title, setTitle] = useState('');
  const [soulHook, setSoulHook] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [scores, setScores] = useState<FeasibilityScores>(DEFAULT_SCORES);
  const [sections, setSections] = useState<TeardownSection[]>(DEFAULT_SECTIONS);
  const [playtestNotes, setPlaytestNotes] = useState('');
  const [aiDrafting, setAiDrafting] = useState(false);
  const [editorMessage, setEditorMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Manual upload state
  const [uploadDate, setUploadDate] = useState('2026-12-08');
  const [uploadBoard, setUploadBoard] = useState<BoardType>('bestseller');
  const [minThreshold, setMinThreshold] = useState(5);
  const [uploadPayload, setUploadPayload] = useState(SAMPLE_CSV_GOOD);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    ok: boolean;
    message: string;
    details?: {
      ingested_count?: number;
      alias_merged?: Array<{ raw: string; canonical: string }>;
      new_games_created?: string[];
      triggered_events?: number;
    };
  } | null>(null);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [gRes, tRes, iRes] = await Promise.all([
        fetch('/api-soulmini/games').then((r) => r.json()),
        fetch('/api-soulmini/teardowns?status=ALL').then((r) => r.json()),
        fetch('/api-soulmini/ingestion/runs').then((r) => r.json()),
      ]);
      const gameList = (gRes.games ?? []) as GameOption[];
      setGames(gameList);
      setTeardowns((tRes.teardowns ?? []) as TeardownArticle[]);
      setRuns((iRes.runs ?? []) as CrawlRun[]);
      setCandidates((iRes.candidates ?? []) as CandidateItem[]);
      setGameId((prev) => (prev > 0 ? prev : gameList[0]?.id ?? 0));
    } catch (err) {
      console.error('Failed to load editorial data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  useEffect(() => {
    if (editingArticle) {
      loadArticleIntoEditor(editingArticle);
      setTab('editor');
      onClearPreselect();
    } else if (preselectedGameId) {
      resetEditor(preselectedGameId);
      setTab('editor');
      onClearPreselect();
    }
  }, [preselectedGameId, editingArticle, onClearPreselect]);

  const resetEditor = (targetGameId?: number) => {
    setEditId(null);
    if (targetGameId) setGameId(targetGameId);
    setTier('MICRO_15MIN');
    setTitle('');
    setSoulHook('');
    setTagsText('');
    setScores({
      art: { score: 4, reason: '' },
      mechanic: { score: 4, reason: '' },
      ua: { score: 4, reason: '' },
      depth: { score: 3, reason: '' },
    });
    setSections(DEFAULT_SECTIONS.map((s) => ({ ...s })));
    setPlaytestNotes('');
    setEditorMessage(null);
  };

  const loadArticleIntoEditor = (art: TeardownArticle) => {
    setEditId(art.id);
    setGameId(art.game_id);
    setTier(art.tier);
    setTitle(art.title);
    setSoulHook(art.soul_hook);
    setTagsText((art.tags ?? []).join('，'));
    setScores({
      art: art.feasibility_scores?.art ?? { score: 3, reason: '' },
      mechanic: art.feasibility_scores?.mechanic ?? { score: 3, reason: '' },
      ua: art.feasibility_scores?.ua ?? { score: 3, reason: '' },
      depth: art.feasibility_scores?.depth ?? { score: 3, reason: '' },
    });
    setSections(
      art.sections_json && art.sections_json.length > 0
        ? art.sections_json.map((s) => ({ ...s }))
        : DEFAULT_SECTIONS.map((s) => ({ ...s }))
    );
    setEditorMessage(null);
  };

  const handleGenerateAiDraft = async () => {
    if (!gameId) {
      setEditorMessage({ type: 'err', text: '请先选择目标游戏。' });
      return;
    }
    if (playtestNotes.trim().length < 10) {
      setEditorMessage({
        type: 'err',
        text: '请先输入至少 10 字以上的真实试玩观察笔记，AI 将据此整理结构化初稿而不凭空编造。',
      });
      return;
    }

    setAiDrafting(true);
    setEditorMessage(null);
    try {
      const res = await fetch('/api-soulmini/ai/teardown-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game_id: gameId,
          tier,
          playtest_notes: playtestNotes.trim(),
          locale,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'AI 生成初稿失败');

      setTitle(json.title || '');
      setSoulHook(json.soul_hook || '');
      if (json.feasibility_scores) setScores(json.feasibility_scores);
      if (Array.isArray(json.sections_json) && json.sections_json.length > 0) {
        setSections(json.sections_json);
      }
      if (Array.isArray(json.tags)) {
        setTagsText(json.tags.join('，'));
      }
      setEditorMessage({
        type: 'ok',
        text: 'AI 已按 v1.1 模板生成结构化初稿，请人工核对数据与观点后再保存或发布。',
      });
    } catch (err) {
      setEditorMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'AI 生成初稿失败',
      });
    } finally {
      setAiDrafting(false);
    }
  };

  const handleSaveTeardown = async (publishStatus: 'DRAFT' | 'PUBLISHED') => {
    setEditorMessage(null);
    if (!gameId) {
      setEditorMessage({ type: 'err', text: '请选择关联的游戏实体。' });
      return;
    }
    if (title.trim().length < 4) {
      setEditorMessage({ type: 'err', text: '请填写完整的拆解标题（不少于 4 个字符）。' });
      return;
    }
    if (soulHook.trim().length < 8) {
      setEditorMessage({ type: 'err', text: '请填写「一句话灵魂诊断」（不少于 8 个字符）。' });
      return;
    }
    const validSections = sections.filter((s) => s.title.trim() && s.md.trim());
    if (validSections.length === 0) {
      setEditorMessage({ type: 'err', text: '至少需要填写一个完整章节的标题与正文。' });
      return;
    }

    setSaving(true);
    try {
      const tags = tagsText
        .split(/[,，、/\s]+/)
        .map((t) => t.trim())
        .filter(Boolean);

      const endpoint = editId ? `/api-soulmini/teardowns/${editId}` : '/api-soulmini/teardowns';
      const method = editId ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game_id: gameId,
          tier,
          title: title.trim(),
          soul_hook: soulHook.trim(),
          feasibility_scores: scores,
          sections_json: validSections,
          tags,
          status: publishStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || '保存失败');

      setEditId(json.id);
      setEditorMessage({
        type: 'ok',
        text:
          publishStatus === 'PUBLISHED'
            ? '已审核发布至机制拆解库！前台页面与全库检索已实时同步。'
            : '已保存至草稿箱，可随时返回继续精修。',
      });
      await fetchAllData();
    } catch (err) {
      setEditorMessage({
        type: 'err',
        text: err instanceof Error ? err.message : '保存失败',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (art: TeardownArticle) => {
    const nextStatus = art.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    const res = await fetch(`/api-soulmini/teardowns/${art.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) await fetchAllData();
  };

  const handleDeleteArticle = async (art: TeardownArticle) => {
    const res = await fetch(`/api-soulmini/teardowns/${art.id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editId === art.id) resetEditor();
      await fetchAllData();
    }
  };

  const handleDismissCandidate = async (eventId: number) => {
    const res = await fetch(`/api-soulmini/ingestion/candidates/${eventId}/dismiss`, { method: 'POST' });
    if (res.ok) {
      setCandidates((prev) => prev.filter((c) => c.id !== eventId));
    }
  };

  const handleManualUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadResult(null);
    if (!uploadPayload.trim()) {
      setUploadResult({ ok: false, message: '请输入 CSV 或 JSON 格式的榜单快照报文。' });
      return;
    }

    setUploading(true);
    try {
      const res = await fetch('/api-soulmini/ingestion/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          snapshot_date: uploadDate,
          board_type: uploadBoard,
          min_threshold: minThreshold,
          payload: uploadPayload,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setUploadResult({
          ok: false,
          message: `${json.status ? `[${json.status}] ` : ''}${json.error || '补录校验未通过'}`,
        });
      } else {
        setUploadResult({
          ok: true,
          message: `校验通过并完成入库：写入 ${json.ingested_count} 条正式榜单记录，触发 ${json.triggered_events} 条异动信号。`,
          details: json,
        });
      }
      await fetchAllData();
    } catch (err) {
      setUploadResult({
        ok: false,
        message: err instanceof Error ? err.message : '网络请求异常',
      });
    } finally {
      setUploading(false);
    }
  };

  const updateScore = (
    key: keyof FeasibilityScores,
    field: 'score' | 'reason',
    value: number | string
  ) => {
    setScores((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value,
      },
    }));
  };

  const updateSection = (idx: number, field: keyof TeardownSection, value: string) => {
    setSections((prev) => prev.map((sec, i) => (i === idx ? { ...sec, [field]: value } : sec)));
  };

  return (
    <div className="space-y-8">
      {/* Studio Masthead & Tab Switcher */}
      <section className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500">
            {t('editorialEyebrow')}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            {t('editorialTitle')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label={t('editorialTitle')}
            className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-lg"
          >
            {[
              { id: 'pool' as StudioTab, label: t('tabPool') },
              { id: 'editor' as StudioTab, label: editId ? t('tabEditing') : t('tabEditor') },
              { id: 'ingestion' as StudioTab, label: t('tabIngestion') },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === item.id
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {onLockEditorial && (
            <button
              type="button"
              onClick={onLockEditorial}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 bg-white text-slate-600 hover:text-[#0F172A] hover:border-slate-300 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              {t('editorialLockBtn')}
            </button>
          )}
        </div>
      </section>

      {/* TAB 1: Dark-Horse Candidate Pool & Drafts Management */}
      {tab === 'pool' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Dark-Horse Candidate Pool */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">{t('candidatePoolTitle')}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('candidatePoolDesc')}
                </p>
              </div>
            </div>

            {loading ? (
              <div className="p-6 h-48 animate-pulse bg-slate-50" />
            ) : candidates.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                {t('candidatePoolEmpty')}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {candidates.map((cand) => (
                  <div key={cand.id} className="p-4 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => onOpenGame(cand.game_id)}
                          className="font-semibold text-sm text-[#0F172A] hover:text-[#1D4ED8] cursor-pointer"
                        >
                          {cand.canonical_name}
                        </button>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600">{tGenre(cand.genre)}</span>
                        <span className="text-slate-400">·</span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          {cand.event_date}{' '}
                          {cand.board_type === 'bestseller'
                            ? t('bestsellerShort')
                            : t('popularShort')}{' '}
                          #{cand.current_rank}
                        </span>
                      </div>
                      <p
                        className={`text-xs font-medium ${
                          cand.event_type === 'NEW_ENTRY'
                            ? 'text-[#1D4ED8]'
                            : cand.event_type === 'SURGE'
                              ? 'text-[#15803D]'
                              : 'text-[#B45309]'
                        }`}
                      >
                        {cand.event_type === 'NEW_ENTRY' && t('ruleNewEntry')}
                        {cand.event_type === 'SURGE' &&
                          t('ruleSurge', { n: cand.rank_jump ?? 0 })}
                        {cand.event_type === 'BOARD_DIVERGENCE' &&
                          t('ruleDivergence', {
                            label: cand.divergence_label
                              ? tDivergence(cand.divergence_label)
                              : '',
                          })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          resetEditor(cand.game_id);
                          setTab('editor');
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium bg-[#0F172A] text-white hover:bg-[#1E293B] rounded-md cursor-pointer whitespace-nowrap"
                      >
                        {t('claimTeardown')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDismissCandidate(cand.id)}
                        aria-label={`${t('ignoreCandidate')}: ${cand.canonical_name}`}
                        className="px-2 py-1.5 text-xs text-slate-500 hover:text-[#BE123C] cursor-pointer whitespace-nowrap"
                      >
                        {t('ignoreCandidate')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Drafts & Published Teardowns List */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  {t('manuscriptListTitle', { n: teardowns.length })}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{t('manuscriptListDesc')}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetEditor();
                  setTab('editor');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#1D4ED8] text-white hover:bg-[#1E40AF] rounded-md cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('newTeardownBtn')}
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {teardowns.map((art) => (
                <div key={art.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`font-semibold ${
                            art.status === 'PUBLISHED' ? 'text-[#15803D]' : 'text-[#B45309]'
                          }`}
                        >
                          {art.status === 'PUBLISHED' ? t('statusPublished') : t('statusDraft')}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600">
                          {art.tier === 'DEEP_DIVE' ? t('tierL3Short') : t('tierL2Short')}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-700 font-medium">{art.game_name}</span>
                      </div>
                      <p className="text-sm font-semibold text-[#0F172A] leading-snug">{art.title}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        loadArticleIntoEditor(art);
                        setTab('editor');
                      }}
                      className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      {t('editBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(art)}
                      className="text-slate-600 hover:text-[#0F172A] hover:underline cursor-pointer"
                    >
                      {art.status === 'PUBLISHED' ? t('unpublishBtn') : t('publishBtn')}
                    </button>
                    {art.status === 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => onOpenTeardown(art.slug)}
                        className="text-slate-600 hover:text-[#0F172A] hover:underline cursor-pointer"
                      >
                        {t('viewLiveBtn')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteArticle(art)}
                      aria-label={`${t('deleteBtn')}: ${art.title}`}
                      className="ml-auto inline-flex items-center gap-1 text-slate-400 hover:text-[#BE123C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {t('deleteBtn')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Structured v1.1 Teardown Editor + AI Draft Helper */}
      {tab === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: AI Playtest-to-Template Panel */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4 lg:sticky lg:top-24">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#0F172A]">{t('aiDraftPanelTitle')}</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                {t('aiDraftPanelDesc')}
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="ai-playtest-notes" className="block text-xs font-medium text-slate-700">
                {t('aiNotesLabel')}
              </label>
              <textarea
                id="ai-playtest-notes"
                rows={8}
                value={playtestNotes}
                onChange={(e) => setPlaytestNotes(e.target.value)}
                placeholder={t('aiNotesPlaceholder')}
                className="w-full p-3 text-xs leading-relaxed border border-slate-200 rounded-md bg-slate-50/70 focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleGenerateAiDraft}
              disabled={aiDrafting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
            >
              {aiDrafting ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {aiDrafting ? t('aiDraftingBtn') : t('aiDraftBtn')}
            </button>

            <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
              <p>{t('aiQualityRule')}</p>
            </div>
          </aside>

          {/* Right: Structured v1.1 Form */}
          <section className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-[#0F172A]">
                {editId ? t('editorEditTitle', { id: editId }) : t('editorNewTitle')}
              </h2>
              {editId && (
                <button
                  type="button"
                  onClick={() => resetEditor()}
                  className="text-xs text-slate-500 hover:text-[#0F172A] hover:underline cursor-pointer"
                >
                  {t('switchNewBlank')}
                </button>
              )}
            </div>

            {editorMessage && (
              <div
                role="status"
                className={`p-3.5 rounded-md border text-xs flex items-center gap-2 ${
                  editorMessage.type === 'ok'
                    ? 'bg-emerald-50/60 border-emerald-200 text-[#15803D]'
                    : 'bg-rose-50/60 border-rose-200 text-[#BE123C]'
                }`}
              >
                {editorMessage.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{editorMessage.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="editor-game" className="block text-xs font-medium text-slate-700">
                  {t('fieldGame')}
                </label>
                <select
                  id="editor-game"
                  value={gameId}
                  onChange={(e) => setGameId(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:border-[#1D4ED8] focus:outline-none"
                >
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.canonical_name} ({tGenre(g.genre)} · {g.publisher})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="editor-tier" className="block text-xs font-medium text-slate-700">
                  {t('fieldTier')}
                </label>
                <select
                  id="editor-tier"
                  value={tier}
                  onChange={(e) => setTier(e.target.value as TeardownTier)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="MICRO_15MIN">{t('tierL2')}</option>
                  <option value="DEEP_DIVE">{t('tierL3')}</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="editor-title" className="block text-xs font-medium text-slate-700">
                {t('fieldTitle')}
              </label>
              <input
                id="editor-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('fieldTitlePlaceholder')}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="editor-soul-hook" className="block text-xs font-medium text-slate-700">
                {t('fieldSoulHook')}
              </label>
              <textarea
                id="editor-soul-hook"
                rows={2}
                value={soulHook}
                onChange={(e) => setSoulHook(e.target.value)}
                placeholder={t('fieldSoulHookPlaceholder')}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="editor-tags" className="block text-xs font-medium text-slate-700">
                {t('fieldTags')}
              </label>
              <input
                id="editor-tags"
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder={t('fieldTagsPlaceholder')}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            {/* 4-Dimension Feasibility Score Editor */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-slate-700">
                {t('fieldFeasibilityTitle')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(
                  [
                    { key: 'art', label: t('dimArt') },
                    { key: 'mechanic', label: t('dimMechanic') },
                    { key: 'ua', label: t('dimUa') },
                    { key: 'depth', label: t('dimDepth') },
                  ] as const
                ).map(({ key, label }) => (
                  <div key={key} className="p-3.5 border border-slate-200 rounded-md space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor={`score-${key}`} className="font-medium text-slate-800">
                        {label}
                      </label>
                      <span className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                        {scores[key].score} / 5
                      </span>
                    </div>
                    <input
                      id={`score-${key}`}
                      type="range"
                      min={1}
                      max={5}
                      value={scores[key].score}
                      onChange={(e) => updateScore(key, 'score', Number(e.target.value))}
                      className="w-full accent-[#1D4ED8]"
                    />
                    <input
                      type="text"
                      aria-label={label}
                      value={scores[key].reason}
                      onChange={(e) => updateScore(key, 'reason', e.target.value)}
                      placeholder={t('fieldReasonPlaceholder', { label })}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Structured Sections Editor (sections_json) */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-700">
                  {t('fieldSectionsTitle')}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setSections((prev) => [
                      ...prev,
                      {
                        key: `section_${Date.now().toString(36)}`,
                        title: t('addSectionBtn'),
                        subtitle: '',
                        md: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('addSectionBtn')}
                </button>
              </div>

              {sections.map((sec, idx) => (
                <div key={sec.key + idx} className="p-4 border border-slate-200 rounded-md space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">0{idx + 1}.</span>
                    <input
                      type="text"
                      aria-label={`${t('sectionTitlePlaceholder')} #${idx + 1}`}
                      value={sec.title}
                      onChange={(e) => updateSection(idx, 'title', e.target.value)}
                      placeholder={t('sectionTitlePlaceholder')}
                      className="flex-1 px-2.5 py-1.5 text-sm font-medium border border-slate-200 rounded focus:border-[#1D4ED8] focus:outline-none"
                    />
                    {sections.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSections((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`${t('deleteBtn')} #${idx + 1}`}
                        className="p-1.5 text-slate-400 hover:text-[#BE123C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    aria-label={`${t('sectionSubtitlePlaceholder')} #${idx + 1}`}
                    value={sec.subtitle || ''}
                    onChange={(e) => updateSection(idx, 'subtitle', e.target.value)}
                    placeholder={t('sectionSubtitlePlaceholder')}
                    className="w-full px-2.5 py-1 text-xs text-slate-600 border border-slate-200 rounded focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <textarea
                    rows={5}
                    aria-label={`${t('sectionMdPlaceholder')} #${idx + 1}`}
                    value={sec.md}
                    onChange={(e) => updateSection(idx, 'md', e.target.value)}
                    placeholder={t('sectionMdPlaceholder')}
                    className="w-full p-2.5 text-xs font-mono leading-relaxed border border-slate-200 rounded focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveTeardown('DRAFT')}
                className="px-4 py-2 text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 rounded-md cursor-pointer disabled:opacity-50"
              >
                {t('saveDraftBtn')}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveTeardown('PUBLISHED')}
                className="px-5 py-2 text-sm font-medium bg-[#0F172A] text-white hover:bg-[#1E293B] rounded-md cursor-pointer disabled:opacity-50"
              >
                {saving ? t('savingBtn') : t('savePublishBtn')}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: Crawl Health & Manual CSV/JSON Upload Recovery */}
      {tab === 'ingestion' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Manual Snapshot Upload & Rule-Engine Re-run */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#0F172A]">{t('uploadTitle')}</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                {t('uploadDesc')}
              </p>
            </div>

            <form onSubmit={handleManualUpload} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="upload-date" className="block text-xs font-medium text-slate-700">
                    {t('uploadDateLabel')}
                  </label>
                  <input
                    id="upload-date"
                    type="date"
                    value={uploadDate}
                    onChange={(e) => setUploadDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 font-mono text-xs border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="upload-board" className="block text-xs font-medium text-slate-700">
                    {t('uploadBoardLabel')}
                  </label>
                  <select
                    id="upload-board"
                    value={uploadBoard}
                    onChange={(e) => setUploadBoard(e.target.value as BoardType)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="bestseller">{t('boardBestseller')} (bestseller)</option>
                    <option value="popular">{t('boardPopular')} (popular)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="upload-threshold" className="block text-xs font-medium text-slate-700">
                    {t('uploadThresholdLabel')}
                  </label>
                  <input
                    id="upload-threshold"
                    type="number"
                    min={1}
                    max={100}
                    value={minThreshold}
                    onChange={(e) => setMinThreshold(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 font-mono text-xs border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="upload-payload" className="text-xs font-medium text-slate-700">
                    {t('uploadPayloadLabel')}
                  </label>
                  <div className="flex items-center gap-3 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setUploadPayload(SAMPLE_CSV_GOOD)}
                      className="text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      {t('loadGoodCsv')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setUploadPayload(SAMPLE_CSV_PARTIAL)}
                      className="text-[#B45309] hover:underline cursor-pointer"
                    >
                      {t('loadPartialCsv')}
                    </button>
                  </div>
                </div>
                <textarea
                  id="upload-payload"
                  rows={9}
                  value={uploadPayload}
                  onChange={(e) => setUploadPayload(e.target.value)}
                  className="w-full p-3 font-mono text-xs leading-relaxed border border-slate-200 rounded-md bg-slate-50/70 focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#0F172A] text-white hover:bg-[#1E293B] disabled:opacity-50 rounded-md cursor-pointer"
              >
                <FileUp className="w-4 h-4" />
                {uploading ? t('submittingUploadBtn') : t('submitUploadBtn')}
              </button>
            </form>

            {uploadResult && (
              <div
                role="status"
                className={`p-4 rounded-md border text-xs space-y-2 ${
                  uploadResult.ok
                    ? 'bg-emerald-50/60 border-emerald-200 text-[#15803D]'
                    : 'bg-rose-50/60 border-rose-200 text-[#BE123C]'
                }`}
              >
                <p className="font-semibold">{uploadResult.message}</p>
                {uploadResult.details?.alias_merged &&
                  uploadResult.details.alias_merged.length > 0 && (
                    <p className="text-slate-700">
                      {t('aliasPrefix')}
                      {uploadResult.details.alias_merged
                        .map((a) => `${a.raw} → ${a.canonical}`)
                        .join('; ')}
                    </p>
                  )}
                {uploadResult.details?.new_games_created &&
                  uploadResult.details.new_games_created.length > 0 && (
                    <p className="text-slate-700">
                      + {uploadResult.details.new_games_created.join(', ')}
                    </p>
                  )}
              </div>
            )}
          </section>

          {/* Crawl Runs Audit Table */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {t('crawlRunsTitle')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('crawlRunsDesc')}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                    <th className="py-2.5 px-3">{t('colDate')}</th>
                    <th className="py-2.5 px-3">{t('colBoard')}</th>
                    <th className="py-2.5 px-3">{t('colSource')}</th>
                    <th className="py-2.5 px-3">{t('colStatus')}</th>
                    <th className="py-2.5 px-3 text-right">{t('colCount')}</th>
                    <th className="py-2.5 px-3">{t('colLog')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {runs.slice(0, 15).map((run) => (
                    <tr key={run.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {run.run_date}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {run.board_type === 'bestseller'
                          ? t('boardBestseller')
                          : t('boardPopular')}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                        {run.source_type === 'MANUAL_UPLOAD'
                          ? t('sourceManual')
                          : t('sourceAuto')}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold whitespace-nowrap">
                        <span
                          className={
                            run.status === 'SUCCESS'
                              ? 'text-[#15803D]'
                              : run.status === 'PARTIAL'
                                ? 'text-[#B45309]'
                                : 'text-[#BE123C]'
                          }
                        >
                          {run.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {run.item_count}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 max-w-[220px] truncate" title={run.error_log || ''}>
                        {run.error_log || t('logPassed')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
