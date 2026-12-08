import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileUp,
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
}: EditorialStudioViewProps) {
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
        fetch('/api/games').then((r) => r.json()),
        fetch('/api/teardowns?status=ALL').then((r) => r.json()),
        fetch('/api/ingestion/runs').then((r) => r.json()),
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
      const res = await fetch('/api/ai/teardown-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game_id: gameId,
          tier,
          playtest_notes: playtestNotes.trim(),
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

      const endpoint = editId ? `/api/teardowns/${editId}` : '/api/teardowns';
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
    const res = await fetch(`/api/teardowns/${art.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) await fetchAllData();
  };

  const handleDeleteArticle = async (art: TeardownArticle) => {
    const res = await fetch(`/api/teardowns/${art.id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editId === art.id) resetEditor();
      await fetchAllData();
    }
  };

  const handleDismissCandidate = async (eventId: number) => {
    const res = await fetch(`/api/ingestion/candidates/${eventId}/dismiss`, { method: 'POST' });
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
      const res = await fetch('/api/ingestion/upload', {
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
            Human-in-the-Loop 采编工作流与采集容错控制台
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            采编与数据入库工作台
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="采编后台功能分区"
          className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-lg"
        >
          {[
            { id: 'pool' as StudioTab, label: '选题池与稿件' },
            { id: 'editor' as StudioTab, label: editId ? '正在精修稿件' : 'v1.1 拆解编辑器' },
            { id: 'ingestion' as StudioTab, label: '采集健康与手动补录' },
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
      </section>

      {/* TAB 1: Dark-Horse Candidate Pool & Drafts Management */}
      {tab === 'pool' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Dark-Horse Candidate Pool */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">黑马拆解选题池（规则引擎自动触发）</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  命中新游破冰、单日/3日跃升或双榜背离的游戏自动进入此队列。
                </p>
              </div>
            </div>

            {loading ? (
              <div className="p-6 h-48 animate-pulse bg-slate-50" />
            ) : candidates.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                当前选题池已全部处理完毕。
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
                        <span className="text-slate-600">{cand.genre}</span>
                        <span className="text-slate-400">·</span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          {cand.event_date} {cand.board_type === 'bestseller' ? '畅销' : '人气'} #{cand.current_rank}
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
                        {cand.event_type === 'NEW_ENTRY' && '触发规则：30日未在榜新游破冰'}
                        {cand.event_type === 'SURGE' && `触发规则：黑马跃升 +${cand.rank_jump ?? 0} 位`}
                        {cand.event_type === 'BOARD_DIVERGENCE' && `触发规则：双榜背离（${cand.divergence_label}）`}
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
                        接单拆解
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDismissCandidate(cand.id)}
                        aria-label={`移出选题池：${cand.canonical_name}`}
                        className="px-2 py-1.5 text-xs text-slate-500 hover:text-[#BE123C] cursor-pointer whitespace-nowrap"
                      >
                        忽略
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
                  拆解稿件库（草稿与已发布 · {teardowns.length} 篇）
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">支持随时编辑、发布上下线与结构化精修。</p>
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
                新建拆解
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
                          {art.status === 'PUBLISHED' ? '已发布' : '草稿箱'}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600">
                          {art.tier === 'DEEP_DIVE' ? 'L3 深度' : 'L2 15分微拆解'}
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
                      编辑精修
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(art)}
                      className="text-slate-600 hover:text-[#0F172A] hover:underline cursor-pointer"
                    >
                      {art.status === 'PUBLISHED' ? '撤回草稿' : '审核发布'}
                    </button>
                    {art.status === 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => onOpenTeardown(art.slug)}
                        className="text-slate-600 hover:text-[#0F172A] hover:underline cursor-pointer"
                      >
                        查看前台成文
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteArticle(art)}
                      aria-label={`删除文章：${art.title}`}
                      className="ml-auto inline-flex items-center gap-1 text-slate-400 hover:text-[#BE123C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      删除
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
              <h2 className="text-sm font-semibold text-[#0F172A]">AI 辅助采编管线（试玩笔记 → v1.1 初稿）</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                粘贴你的前 15 分钟真实试玩零散笔记，系统会自动拉取该游戏的近期双榜历史数据，并按 v1.1 模板结构化生成初稿供人工精修。
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="ai-playtest-notes" className="block text-xs font-medium text-slate-700">
                原始试玩观察笔记
              </label>
              <textarea
                id="ai-playtest-notes"
                rows={8}
                value={playtestNotes}
                onChange={(e) => setPlaytestNotes(e.target.value)}
                placeholder="例如：0-1分钟开局直接单手操作合成炮台，第3分钟解锁冰火联动满屏清怪；第8分钟第5关Boss卡血量，弹出看广告免费刷新技能与6元首充礼包；美术2D卡通门槛不高，但后期数值膨胀较快..."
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
              {aiDrafting ? '正在整理结构化初稿...' : 'AI 生成 v1.1 模板初稿'}
            </button>

            <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
              <p>质量红线：AI 仅整理你输入的试玩事实与库内榜单快照，未提及的数值卡点将标注「待实测补充」。</p>
            </div>
          </aside>

          {/* Right: Structured v1.1 Form */}
          <section className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-[#0F172A]">
                {editId ? `精修拆解文章 #${editId}` : '新建开发者视角机制拆解'}
              </h2>
              {editId && (
                <button
                  type="button"
                  onClick={() => resetEditor()}
                  className="text-xs text-slate-500 hover:text-[#0F172A] hover:underline cursor-pointer"
                >
                  切换为新建空白稿件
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
                  关联游戏实体
                </label>
                <select
                  id="editor-game"
                  value={gameId}
                  onChange={(e) => setGameId(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:border-[#1D4ED8] focus:outline-none"
                >
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.canonical_name}（{g.genre} · {g.publisher}）
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="editor-tier" className="block text-xs font-medium text-slate-700">
                  内容分层
                </label>
                <select
                  id="editor-tier"
                  value={tier}
                  onChange={(e) => setTier(e.target.value as TeardownTier)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="MICRO_15MIN">L2 前 15 分钟轻量化微拆解</option>
                  <option value="DEEP_DIVE">L3 深度机制拆解</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="editor-title" className="block text-xs font-medium text-slate-700">
                文章标题
              </label>
              <input
                id="editor-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="如：《XX》前 15 分钟体验实录：把 XXX 机制做成单手局的微创新"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="editor-soul-hook" className="block text-xs font-medium text-slate-700">
                一句话灵魂诊断（Soul Hook）
              </label>
              <textarea
                id="editor-soul-hook"
                rows={2}
                value={soulHook}
                onChange={(e) => setSoulHook(e.target.value)}
                placeholder="提炼该游戏最核心的差异化抓手或反套路设计..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="editor-tags" className="block text-xs font-medium text-slate-700">
                玩法机制标签（用逗号或空格分隔）
              </label>
              <input
                id="editor-tags"
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="如：搜打撤，混合变现，单手竖屏，低美术门槛"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            {/* 4-Dimension Feasibility Score Editor */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-slate-700">
                中小团队可复用度评估矩阵（1–5 分制 + 一句话理由）
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(
                  [
                    { key: 'art', label: '美术资产门槛' },
                    { key: 'mechanic', label: '玩法原型复杂度' },
                    { key: 'ua', label: '买量素材吸量度' },
                    { key: 'depth', label: '长线数值深度' },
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
                      aria-label={`${label}评估理由`}
                      value={scores[key].reason}
                      onChange={(e) => updateScore(key, 'reason', e.target.value)}
                      placeholder={`一句话说明${label}...`}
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
                  结构化拆解章节（存储为 sections_json，自动生成前台目录锚点）
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setSections((prev) => [
                      ...prev,
                      {
                        key: `section_${Date.now().toString(36)}`,
                        title: '补充分析模块',
                        subtitle: '',
                        md: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  新增章节
                </button>
              </div>

              {sections.map((sec, idx) => (
                <div key={sec.key + idx} className="p-4 border border-slate-200 rounded-md space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">0{idx + 1}.</span>
                    <input
                      type="text"
                      aria-label={`第 ${idx + 1} 节标题`}
                      value={sec.title}
                      onChange={(e) => updateSection(idx, 'title', e.target.value)}
                      placeholder="章节标题"
                      className="flex-1 px-2.5 py-1.5 text-sm font-medium border border-slate-200 rounded focus:border-[#1D4ED8] focus:outline-none"
                    />
                    {sections.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSections((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`删除第 ${idx + 1} 节`}
                        className="p-1.5 text-slate-400 hover:text-[#BE123C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    aria-label={`第 ${idx + 1} 节副标题`}
                    value={sec.subtitle || ''}
                    onChange={(e) => updateSection(idx, 'subtitle', e.target.value)}
                    placeholder="可选章节要点副标题"
                    className="w-full px-2.5 py-1 text-xs text-slate-600 border border-slate-200 rounded focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <textarea
                    rows={5}
                    aria-label={`第 ${idx + 1} 节 Markdown 正文`}
                    value={sec.md}
                    onChange={(e) => updateSection(idx, 'md', e.target.value)}
                    placeholder="支持 ### 子标题、- 要点列表与 **重点加粗**..."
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
                保存为草稿
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveTeardown('PUBLISHED')}
                className="px-5 py-2 text-sm font-medium bg-[#0F172A] text-white hover:bg-[#1E293B] rounded-md cursor-pointer disabled:opacity-50"
              >
                {saving ? '保存中...' : '审核并发布至前台'}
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
              <h2 className="text-base font-bold text-[#0F172A]">手动 CSV / JSON 榜单补录与重算通道</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                当定时采集发生异常（PARTIAL / FAILED）时，可在此上传原始快照。系统将先经过完整性校验（低于阈值自动拦截），通过后自动执行别名/后缀归并、日榜差量与黑马规则重算。
              </p>
            </div>

            <form onSubmit={handleManualUpload} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="upload-date" className="block text-xs font-medium text-slate-700">
                    快照日期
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
                    目标榜单
                  </label>
                  <select
                    id="upload-board"
                    value={uploadBoard}
                    onChange={(e) => setUploadBoard(e.target.value as BoardType)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="bestseller">畅销榜 (bestseller)</option>
                    <option value="popular">人气榜 (popular)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="upload-threshold" className="block text-xs font-medium text-slate-700">
                    最小完整性阈值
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
                    快照报文（支持 CSV 或 JSON 数组）
                  </label>
                  <div className="flex items-center gap-3 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setUploadPayload(SAMPLE_CSV_GOOD)}
                      className="text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      载入合规示例 CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => setUploadPayload(SAMPLE_CSV_PARTIAL)}
                      className="text-[#B45309] hover:underline cursor-pointer"
                    >
                      载入残缺批次（测试拦截）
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
                {uploading ? '正在校验并重算规则引擎...' : '校验并提交补录快照'}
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
                      自动归一化别名：
                      {uploadResult.details.alias_merged
                        .map((a) => `${a.raw} → ${a.canonical}`)
                        .join('；')}
                    </p>
                  )}
                {uploadResult.details?.new_games_created &&
                  uploadResult.details.new_games_created.length > 0 && (
                    <p className="text-slate-700">
                      识别新游实体并建档：{uploadResult.details.new_games_created.join('、')}
                    </p>
                  )}
              </div>
            )}
          </section>

          {/* Crawl Runs Audit Table */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                采集批次与健康度日志（crawl_runs Staging 审计）
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                原始报文先落盘校验再写入正式表，保障线上日榜不断档、不脏写。
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                    <th className="py-2.5 px-3">日期</th>
                    <th className="py-2.5 px-3">榜单</th>
                    <th className="py-2.5 px-3">来源</th>
                    <th className="py-2.5 px-3">状态</th>
                    <th className="py-2.5 px-3 text-right">条数</th>
                    <th className="py-2.5 px-3">校验说明</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {runs.slice(0, 15).map((run) => (
                    <tr key={run.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {run.run_date}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {run.board_type === 'bestseller' ? '畅销榜' : '人气榜'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                        {run.source_type === 'MANUAL_UPLOAD' ? '人工补录' : '自动采集'}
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
                        {run.error_log || '校验通过'}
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
