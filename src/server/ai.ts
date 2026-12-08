import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { BoardType, FeasibilityScores, TeardownSection, TeardownTier } from '../lib/types';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('服务端未配置有效的 GEMINI_API_KEY，请在 Settings > Secrets 中配置后再使用 AI 生成功能。');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function generateRadarBriefWithAI(params: {
  snapshotDate: string;
  bestsellerTop5: Array<{ rank: number; name: string; delta: number | null; genre: string }>;
  popularTop5: Array<{ rank: number; name: string; delta: number | null; genre: string }>;
  events: Array<{
    event_type: string;
    board_type: BoardType;
    name: string;
    current_rank: number;
    rank_jump: number | null;
    divergence_label: string | null;
  }>;
}): Promise<string> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: JSON.stringify(params),
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        '你是《直击灵魂的小游戏》的 L1 自动化日榜雷达播报员。请严格根据提供的 JSON 榜单事实数据，用中文输出一段 90–120 字的高信息密度异动快评。严格禁止虚构未提供的玩法细节、流水金额或开发商背景；只描述排名变化、新游破冰、黑马跃升与双榜背离事实，直接输出正文，不要标题和项目符号。',
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('AI 未返回有效快评文本，请稍后重试。');
  }
  return text;
}

export interface GeneratedTeardownDraft {
  title: string;
  soul_hook: string;
  feasibility_scores: FeasibilityScores;
  sections_json: TeardownSection[];
  tags: string[];
}

export async function generateTeardownDraftWithAI(params: {
  gameName: string;
  publisher: string;
  genre: string;
  monetizationType: string;
  tier: TeardownTier;
  rankingSummary: string;
  playtestNotes: string;
}): Promise<GeneratedTeardownDraft> {
  const ai = getAiClient();
  const tierLabel = params.tier === 'DEEP_DIVE' ? 'L3 深度机制拆解' : 'L2 前15分钟轻量化微拆解';

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `游戏名：${params.gameName}\n发行商：${params.publisher}\n品类：${params.genre}\n变现模式（观测估算）：${params.monetizationType}\n目标分层：${tierLabel}\n近期双榜表现事实：${params.rankingSummary}\n\n开发者原始试玩笔记：\n${params.playtestNotes}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      systemInstruction:
        '你是资深微信小游戏制作人兼《直击灵魂的小游戏》主编。请将开发者提供的原始试玩笔记与榜单事实，整理为严格符合 v1.1 模板的开发者视角机制拆解初稿。不要编造试玩笔记中完全矛盾的设定；如果某方面笔记信息较少，请以「待实测补充：...」形式标出以便人工精修。必须输出符合 schema 的 JSON。',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: '高信息密度开发者向文章标题' },
          soul_hook: { type: Type.STRING, description: '一句话灵魂诊断（提炼最核心差异化抓手或反套路设计）' },
          feasibility_scores: {
            type: Type.OBJECT,
            properties: {
              art: {
                type: Type.OBJECT,
                properties: {
                  score: { type: Type.INTEGER, description: '1-5分，分数越高代表中小团队越容易复用' },
                  reason: { type: Type.STRING, description: '一句话评估理由' },
                },
                required: ['score', 'reason'],
              },
              mechanic: {
                type: Type.OBJECT,
                properties: {
                  score: { type: Type.INTEGER },
                  reason: { type: Type.STRING },
                },
                required: ['score', 'reason'],
              },
              ua: {
                type: Type.OBJECT,
                properties: {
                  score: { type: Type.INTEGER },
                  reason: { type: Type.STRING },
                },
                required: ['score', 'reason'],
              },
              depth: {
                type: Type.OBJECT,
                properties: {
                  score: { type: Type.INTEGER },
                  reason: { type: Type.STRING },
                },
                required: ['score', 'reason'],
              },
            },
            required: ['art', 'mechanic', 'ua', 'depth'],
          },
          sections_json: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                key: { type: Type.STRING, description: '如 first_15m, core_loop, monetization, kill_factors' },
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                md: { type: Type.STRING, description: '结构化 Markdown 内容' },
              },
              required: ['key', 'title', 'md'],
            },
          },
          tags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['title', 'soul_hook', 'feasibility_scores', 'sections_json', 'tags'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('AI 未返回有效拆解初稿，请稍后重试。');
  }
  const parsed = JSON.parse(rawText) as GeneratedTeardownDraft;
  return parsed;
}
