import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { getLocaleMeta, resolveLocale, type LocaleCode } from '../lib/i18n';
import type {
  BoardType,
  FeasibilityScores,
  TeardownSection,
  TeardownTier,
  TranslatedReportPayload,
  TranslatedTeardownPayload,
} from '../lib/types';

function getGeminiModel(): string {
  const model = (process.env.GEMINI_MODEL || 'gemini-flash-lite-latest').trim();
  return model || 'gemini-flash-lite-latest';
}

async function generateContentText(params: {
  systemInstruction: string;
  contents: string;
}): Promise<string> {
  const relayBase = (process.env.RELAY_BASE_URL || '').trim().replace(/\/$/, '');
  const relayKey = (process.env.RELAY_API_KEY || '').trim();

  if (relayBase && relayKey) {
    const configured = (process.env.RELAY_MODEL || process.env.GEMINI_MODEL || 'gemini-flash-lite-latest').trim();
    const model = configured.includes('/')
      ? configured
      : ('google/' + (configured || 'gemini-flash-lite-latest'));
    const response = await fetch(relayBase + '/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + relayKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: params.systemInstruction },
          { role: 'user', content: params.contents },
        ],
        temperature: 0.2,
      }),
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error('Relay AI 调用失败 (' + response.status + '): ' + errText.slice(0, 300));
    }
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = (data.choices?.[0]?.message?.content ?? '').trim();
    if (!text) {
      throw new Error('AI 未返回有效文本，请稍后重试。');
    }
    return text;
  }

  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: getGeminiModel(),
    contents: params.contents,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction: params.systemInstruction,
    },
  });
  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('AI 未返回有效文本，请稍后重试。');
  }
  return text;
}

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
  locale?: LocaleCode;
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
  const locale = resolveLocale(params.locale);
  const meta = getLocaleMeta(locale);

  return generateContentText({
    contents: JSON.stringify(params),
    systemInstruction:
      'You are the L1 automated daily radar briefer for SoulMini Intelligence. Write ONE concise, high-density factual movement brief (about 90-140 words/characters) strictly in ' + meta.englishName + ' (' + meta.nativeName + ') based ONLY on the provided JSON ranking facts. Never invent gameplay details, revenue numbers, or studio claims. Output plain prose with no heading or bullet points.',
  });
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
  locale?: LocaleCode;
}): Promise<GeneratedTeardownDraft> {
  const ai = getAiClient();
  const locale = resolveLocale(params.locale);
  const meta = getLocaleMeta(locale);
  const tierLabel = params.tier === 'DEEP_DIVE' ? 'L3 Deep-Dive Teardown' : 'L2 First-15m Micro Teardown';

  const response = await ai.models.generateContent({
    model: getGeminiModel(),
    contents: `Game: ${params.gameName}\nPublisher: ${params.publisher}\nGenre: ${params.genre}\nMonetization (observed): ${params.monetizationType}\nTarget Tier: ${tierLabel}\nRecent Dual-Board Facts: ${params.rankingSummary}\n\nDeveloper Raw Playtest Notes:\n${params.playtestNotes}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      systemInstruction:
        `You are a senior WeChat Mini Game producer and chief editor. Transform the developer's raw playtest notes and ranking facts into a structured developer teardown draft written entirely in ${meta.englishName} (${meta.nativeName}). Do not fabricate facts contradicting the notes; mark missing details as TODO placeholders in ${meta.englishName}. Return valid JSON matching the schema.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          soul_hook: { type: Type.STRING },
          feasibility_scores: {
            type: Type.OBJECT,
            properties: {
              art: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, reason: { type: Type.STRING } }, required: ['score', 'reason'] },
              mechanic: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, reason: { type: Type.STRING } }, required: ['score', 'reason'] },
              ua: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, reason: { type: Type.STRING } }, required: ['score', 'reason'] },
              depth: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, reason: { type: Type.STRING } }, required: ['score', 'reason'] },
            },
            required: ['art', 'mechanic', 'ua', 'depth'],
          },
          sections_json: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                key: { type: Type.STRING },
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                md: { type: Type.STRING },
              },
              required: ['key', 'title', 'md'],
            },
          },
          tags: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['title', 'soul_hook', 'feasibility_scores', 'sections_json', 'tags'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) throw new Error('AI 未返回有效拆解初稿，请稍后重试。');
  return JSON.parse(rawText) as GeneratedTeardownDraft;
}

export async function translateTeardownWithAI(params: {
  locale: LocaleCode;
  title: string;
  soul_hook: string;
  feasibility_scores: FeasibilityScores;
  sections_json: TeardownSection[];
  tags: string[];
}): Promise<TranslatedTeardownPayload> {
  const ai = getAiClient();
  const meta = getLocaleMeta(params.locale);

  const response = await ai.models.generateContent({
    model: getGeminiModel(),
    contents: JSON.stringify({
      title: params.title,
      soul_hook: params.soul_hook,
      feasibility_reasons: {
        art: params.feasibility_scores.art?.reason ?? '',
        mechanic: params.feasibility_scores.mechanic?.reason ?? '',
        ua: params.feasibility_scores.ua?.reason ?? '',
        depth: params.feasibility_scores.depth?.reason ?? '',
      },
      sections_json: params.sections_json,
      tags: params.tags,
    }),
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        `Translate this WeChat Mini Game developer teardown JSON accurately into natural, industry-idiomatic ${meta.englishName} (${meta.nativeName}) for mobile game developers. Preserve every section key, Markdown formatting (headings, bold, bullets), and exact numbers. Keep game titles clear. Output strict JSON matching the schema.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          soul_hook: { type: Type.STRING },
          feasibility_reasons: {
            type: Type.OBJECT,
            properties: {
              art: { type: Type.STRING },
              mechanic: { type: Type.STRING },
              ua: { type: Type.STRING },
              depth: { type: Type.STRING },
            },
            required: ['art', 'mechanic', 'ua', 'depth'],
          },
          sections_json: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                key: { type: Type.STRING },
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                md: { type: Type.STRING },
              },
              required: ['key', 'title', 'md'],
            },
          },
          tags: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['title', 'soul_hook', 'feasibility_reasons', 'sections_json', 'tags'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) throw new Error('AI translation returned empty content.');
  return JSON.parse(rawText) as TranslatedTeardownPayload;
}

export async function translateReportWithAI(params: {
  locale: LocaleCode;
  title: string;
  summary: string;
  body_md: string;
}): Promise<TranslatedReportPayload> {
  const ai = getAiClient();
  const meta = getLocaleMeta(params.locale);

  const response = await ai.models.generateContent({
    model: getGeminiModel(),
    contents: JSON.stringify({
      title: params.title,
      summary: params.summary,
      body_md: params.body_md,
    }),
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        `Translate this periodic WeChat Mini Game market report JSON into natural, professional ${meta.englishName} (${meta.nativeName}) for game producers and analysts. Preserve Markdown formatting, percentages, and ranking numbers accurately. Return strict JSON.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          body_md: { type: Type.STRING },
        },
        required: ['title', 'summary', 'body_md'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) throw new Error('AI translation returned empty content.');
  return JSON.parse(rawText) as TranslatedReportPayload;
}
