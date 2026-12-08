import type Database from 'better-sqlite3';
import {
  computeBoardDivergenceEvents,
  computeDailyMetricsAndEvents,
  composeFactualRadarBrief,
  type PreviousSnapshotInfo,
} from '../lib/rules';
import type {
  BoardType,
  FeasibilityScores,
  MonetizationType,
  ReportMetrics,
  TeardownSection,
  TeardownTier,
} from '../lib/types';

interface SeedGame {
  canonical_name: string;
  publisher: string;
  genre: string;
  monetization_type: MonetizationType;
  first_seen_date: string;
  aliases: Array<{ alias_name: string; source_app_id: string }>;
  /** 14-day trajectories from 2026-11-24 (idx 0) to 2026-12-07 (idx 13); null = unranked */
  bestseller: Array<number | null>;
  popular: Array<number | null>;
  official_tag?: string;
}

const DATES_14: string[] = [
  '2026-11-24',
  '2026-11-25',
  '2026-11-26',
  '2026-11-27',
  '2026-11-28',
  '2026-11-29',
  '2026-11-30',
  '2026-12-01',
  '2026-12-02',
  '2026-12-03',
  '2026-12-04',
  '2026-12-05',
  '2026-12-06',
  '2026-12-07',
];

const SEED_GAMES: SeedGame[] = [
  {
    canonical_name: '无尽冬日',
    publisher: '点点互动',
    genre: 'SLG',
    monetization_type: 'IAP',
    first_seen_date: '2024-04-02',
    aliases: [
      { alias_name: '无尽冬日-冰雪节版', source_app_id: 'wx8c9a1001' },
      { alias_name: '无尽冬日（寒潮赛季）', source_app_id: 'wx8c9a1001' },
    ],
    bestseller: [1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    popular: [18, 17, 19, 16, 15, 16, 17, 15, 14, 15, 16, 14, 15, 14],
    official_tag: '冰雪生存SLG',
  },
  {
    canonical_name: '向僵尸开炮',
    publisher: '大梦龙途',
    genre: '塔防',
    monetization_type: 'HYBRID',
    first_seen_date: '2024-01-18',
    aliases: [
      { alias_name: '向僵尸开炮（二周年庆版）', source_app_id: 'wx8c9a1002' },
      { alias_name: '向僵尸开炮-深渊赛季', source_app_id: 'wx8c9a1002' },
    ],
    bestseller: [2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    popular: [9, 8, 10, 9, 7, 8, 9, 8, 7, 8, 9, 8, 7, 6],
    official_tag: '肉鸽割草塔防',
  },
  {
    canonical_name: '寻道大千',
    publisher: '三七互娱',
    genre: '放置RPG',
    monetization_type: 'IAP',
    first_seen_date: '2023-06-15',
    aliases: [{ alias_name: '寻道大千[新春福利版]', source_app_id: 'wx8c9a1003' }],
    bestseller: [3, 3, 3, 4, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3],
    popular: [88, 91, 86, 89, 92, 90, 94, 91, 88, 93, 95, 92, 91, 93],
    official_tag: '开箱修仙',
  },
  {
    canonical_name: '背包乱斗Mini',
    publisher: '折纸工坊',
    genre: 'Roguelike',
    monetization_type: 'HYBRID',
    first_seen_date: '2026-10-12',
    aliases: [{ alias_name: '背包乱斗Mini-合成赛季', source_app_id: 'wx8c9a1004' }],
    bestseller: [54, 51, 49, 46, 44, 42, 41, 40, 39, 38, 37, 36, 36, 8],
    popular: [32, 30, 29, 27, 25, 24, 22, 20, 19, 17, 16, 14, 11, 4],
    official_tag: '背包合成自走棋',
  },
  {
    canonical_name: '暗区摸金小队',
    publisher: '黑铁独立社',
    genre: '搜打撤',
    monetization_type: 'HYBRID',
    first_seen_date: '2026-12-07',
    aliases: [{ alias_name: '暗区摸金小队（先锋服）', source_app_id: 'wx8c9a1005' }],
    bestseller: [null, null, null, null, null, null, null, null, null, null, null, null, null, 19],
    popular: [null, null, null, null, null, null, null, null, null, null, null, null, null, 11],
    official_tag: '竖屏极速撤离',
  },
  {
    canonical_name: '抓大鹅',
    publisher: '蓝飞互娱',
    genre: '消除',
    monetization_type: 'IAA',
    first_seen_date: '2024-02-05',
    aliases: [{ alias_name: '抓大鹅-魔性版', source_app_id: 'wx8c9a1006' }],
    bestseller: [112, 118, 115, 119, 114, 111, 116, 120, 118, 115, 117, 114, 116, 115],
    popular: [2, 2, 1, 2, 2, 1, 2, 1, 2, 1, 1, 2, 1, 1],
    official_tag: '3D堆叠消除',
  },
  {
    canonical_name: '打螺丝大作战',
    publisher: '微光互动',
    genre: '益智解谜',
    monetization_type: 'IAA',
    first_seen_date: '2025-07-19',
    aliases: [{ alias_name: '拧螺丝大师（福利版）', source_app_id: 'wx8c9a1007' }],
    bestseller: [128, 125, 129, 130, 124, 122, 126, 121, 119, 122, 120, 118, 119, 121],
    popular: [4, 3, 4, 3, 3, 3, 4, 3, 3, 2, 3, 3, 2, 2],
    official_tag: '物理拆解消除',
  },
  {
    canonical_name: '三国：冰河时代',
    publisher: '途游游戏',
    genre: 'SLG',
    monetization_type: 'IAP',
    first_seen_date: '2025-05-08',
    aliases: [{ alias_name: '三国冰河时代-官渡赛季', source_app_id: 'wx8c9a1008' }],
    bestseller: [5, 5, 4, 5, 4, 4, 4, 4, 4, 4, 3, 4, 4, 4],
    popular: [85, 86, 84, 88, 82, 83, 86, 84, 87, 85, 84, 86, 85, 88],
    official_tag: '寒潮题材COK',
  },
  {
    canonical_name: '保卫向日葵',
    publisher: '波克城市',
    genre: '塔防',
    monetization_type: 'HYBRID',
    first_seen_date: '2025-08-22',
    aliases: [{ alias_name: '保卫向日葵（冬季联动版）', source_app_id: 'wx8c9a1009' }],
    bestseller: [7, 6, 7, 6, 6, 6, 5, 6, 5, 5, 5, 5, 5, 5],
    popular: [15, 14, 16, 14, 13, 14, 12, 13, 12, 11, 12, 10, 12, 10],
    official_tag: '背包植物合成塔防',
  },
  {
    canonical_name: '小兵大作战',
    publisher: '冰川网络',
    genre: 'Roguelike',
    monetization_type: 'HYBRID',
    first_seen_date: '2025-09-14',
    aliases: [],
    bestseller: [11, 10, 12, 11, 10, 9, 10, 9, 9, 8, 8, 7, 7, 6],
    popular: [21, 19, 20, 18, 17, 18, 16, 17, 16, 15, 14, 15, 14, 13],
    official_tag: '3分钟轻竞技割草',
  },
  {
    canonical_name: '纸嫁衣·荒村旧梦',
    publisher: '心动联合社',
    genre: '益智解谜',
    monetization_type: 'IAA',
    first_seen_date: '2026-11-12',
    aliases: [{ alias_name: '荒村旧梦（中式微恐）', source_app_id: 'wx8c9a1011' }],
    bestseller: [108, 106, 109, 104, 105, 103, 102, 104, 105, 106, 103, 104, 102, 104],
    popular: [11, 10, 9, 8, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3],
    official_tag: '中式民俗解谜',
  },
  {
    canonical_name: '这城有良田',
    publisher: '益世界',
    genre: '模拟经营',
    monetization_type: 'IAP',
    first_seen_date: '2023-09-21',
    aliases: [],
    bestseller: [6, 7, 6, 7, 7, 7, 7, 7, 6, 7, 6, 6, 6, 7],
    popular: [79, 82, 81, 84, 83, 85, 81, 82, 83, 81, 84, 83, 82, 84],
    official_tag: '古风城建模拟',
  },
  {
    canonical_name: '废土列车长',
    publisher: '铁轨实验室',
    genre: '模拟经营',
    monetization_type: 'HYBRID',
    first_seen_date: '2026-11-18',
    aliases: [{ alias_name: '废土列车长-极寒版', source_app_id: 'wx8c9a1013' }],
    bestseller: [74, 71, 69, 68, 67, 66, 64, 63, 62, 61, 60, 45, 31, 16],
    popular: [48, 45, 44, 42, 41, 39, 38, 36, 35, 32, 29, 22, 16, 9],
    official_tag: '移动基地经营+塔防',
  },
  {
    canonical_name: '咸鱼之王',
    publisher: '豪腾嘉科',
    genre: '放置RPG',
    monetization_type: 'IAP',
    first_seen_date: '2022-03-10',
    aliases: [],
    bestseller: [8, 8, 8, 8, 8, 8, 8, 8, 8, 9, 9, 8, 8, 9],
    popular: [39, 41, 40, 42, 43, 41, 44, 43, 42, 44, 45, 43, 42, 44],
    official_tag: '魔性放置卡牌',
  },
  {
    canonical_name: '幽冥塔防：魂器觉醒',
    publisher: '霜羽游戏',
    genre: '塔防',
    monetization_type: 'HYBRID',
    first_seen_date: '2026-12-06',
    aliases: [],
    bestseller: [null, null, null, null, null, null, null, null, null, null, null, null, 68, 29],
    popular: [null, null, null, null, null, null, null, null, null, null, null, null, 34, 17],
    official_tag: '双人联机随机塔防',
  },
  {
    canonical_name: '夜班便利店物语',
    publisher: '慢热独立社',
    genre: '模拟经营',
    monetization_type: 'IAA',
    first_seen_date: '2026-12-07',
    aliases: [],
    bestseller: [null, null, null, null, null, null, null, null, null, null, null, null, null, 118],
    popular: [null, null, null, null, null, null, null, null, null, null, null, null, null, 18],
    official_tag: '怪谈模拟经营',
  },
  {
    canonical_name: '合金突围：零号撤离',
    publisher: '赤隼工作室',
    genre: '搜打撤',
    monetization_type: 'HYBRID',
    first_seen_date: '2026-11-05',
    aliases: [],
    bestseller: [33, 31, 29, 28, 26, 25, 24, 23, 22, 21, 20, 18, 16, 13],
    popular: [29, 28, 26, 25, 24, 23, 21, 22, 20, 19, 18, 16, 15, 12],
    official_tag: '俯视角搜打撤',
  },
  {
    canonical_name: '羊了个羊',
    publisher: '简游科技',
    genre: '消除',
    monetization_type: 'IAA',
    first_seen_date: '2022-09-01',
    aliases: [{ alias_name: '羊了个羊 极速版', source_app_id: 'wx8c9a1018' }],
    bestseller: [135, 134, 136, 132, 131, 133, 135, 134, 132, 130, 133, 131, 134, 132],
    popular: [7, 7, 8, 7, 6, 7, 8, 7, 8, 7, 7, 7, 8, 7],
    official_tag: '话题级硬核消除',
  },
  {
    canonical_name: '大侠坛说：词条构筑',
    publisher: '墨竹游研',
    genre: 'Roguelike',
    monetization_type: 'HYBRID',
    first_seen_date: '2026-11-28',
    aliases: [],
    bestseller: [null, null, null, null, 82, 74, 65, 59, 52, 48, 43, 39, 34, 24],
    popular: [null, null, null, null, 46, 41, 37, 33, 30, 27, 24, 21, 19, 15],
    official_tag: '水墨文字肉鸽BD',
  },
  {
    canonical_name: '口袋奇兵',
    publisher: '江娱互动',
    genre: 'SLG',
    monetization_type: 'IAP',
    first_seen_date: '2021-08-01',
    aliases: [],
    bestseller: [10, 11, 10, 10, 11, 11, 11, 10, 11, 10, 10, 11, 10, 11],
    popular: [92, 94, 91, 93, 95, 92, 94, 93, 91, 92, 94, 93, 95, 96],
    official_tag: '合成升级SLG',
  },
  {
    canonical_name: '消除星际舰队',
    publisher: '星尘互动',
    genre: '消除',
    monetization_type: 'HYBRID',
    first_seen_date: '2026-11-20',
    aliases: [],
    bestseller: [44, 42, 40, 39, 37, 35, 34, 32, 31, 30, 28, 27, 25, 22],
    popular: [36, 35, 34, 33, 31, 30, 29, 28, 27, 26, 25, 24, 23, 20],
    official_tag: '三消+RPG战舰养成',
  },
  {
    canonical_name: '方块合成大领主',
    publisher: '轻舟游戏',
    genre: '塔防',
    monetization_type: 'HYBRID',
    first_seen_date: '2026-11-10',
    aliases: [],
    bestseller: [17, 16, 18, 17, 15, 16, 15, 14, 15, 14, 13, 14, 13, 12],
    popular: [24, 25, 23, 24, 22, 23, 21, 21, 22, 20, 21, 19, 20, 19],
    official_tag: 'LDlike合成塔防',
  },
  {
    canonical_name: '摸鱼修仙传',
    publisher: '青云小作坊',
    genre: '放置RPG',
    monetization_type: 'HYBRID',
    first_seen_date: '2026-11-15',
    aliases: [],
    bestseller: [24, 23, 25, 24, 22, 21, 22, 20, 21, 19, 19, 18, 18, 17],
    popular: [34, 33, 35, 32, 31, 33, 32, 30, 31, 29, 28, 27, 26, 25],
    official_tag: '极简数值挂机',
  },
  {
    canonical_name: '节奏地牢：节拍斩',
    publisher: '像素回声',
    genre: 'Roguelike',
    monetization_type: 'IAA',
    first_seen_date: '2026-12-01',
    aliases: [],
    bestseller: [null, null, null, null, null, null, null, 98, 94, 89, 85, 81, 78, 72],
    popular: [null, null, null, null, null, null, null, 31, 26, 22, 18, 13, 10, 8],
    official_tag: '单指音游肉鸽',
  },
  {
    canonical_name: '海底捞宝模拟器',
    publisher: '海盐互娱',
    genre: '模拟经营',
    monetization_type: 'IAA',
    first_seen_date: '2026-11-02',
    aliases: [],
    bestseller: [119, 121, 117, 116, 118, 114, 113, 115, 112, 111, 114, 112, 110, 109],
    popular: [14, 13, 12, 13, 12, 11, 11, 10, 11, 10, 9, 9, 6, 5],
    official_tag: '深海打捞+拍卖',
  },
  {
    canonical_name: '指尖球球大乱斗',
    publisher: '星火休闲',
    genre: '消除',
    monetization_type: 'IAA',
    first_seen_date: '2026-10-25',
    aliases: [],
    bestseller: [92, 95, 93, 96, 94, 97, 96, 94, 95, 93, 92, 94, 91, 90],
    popular: [19, 20, 18, 19, 20, 19, 20, 19, 18, 19, 20, 18, 19, 21],
    official_tag: '物理弹球合成',
  },
  {
    canonical_name: '荒野矿工：地心掘金',
    publisher: '岩层互动',
    genre: '搜打撤',
    monetization_type: 'HYBRID',
    first_seen_date: '2026-11-22',
    aliases: [],
    bestseller: [51, 49, 47, 45, 43, 41, 40, 38, 36, 35, 33, 30, 28, 25],
    popular: [41, 40, 39, 37, 36, 34, 33, 31, 30, 29, 27, 25, 24, 22],
    official_tag: '挖矿风险博弈撤离',
  },
  {
    canonical_name: '猛鬼宿舍·终极防线',
    publisher: '蜜獾工坊',
    genre: '塔防',
    monetization_type: 'IAA',
    first_seen_date: '2022-01-20',
    aliases: [{ alias_name: '躺平发育（经典版）', source_app_id: 'wx8c9a1028' }],
    bestseller: [122, 124, 120, 123, 121, 125, 124, 122, 123, 121, 120, 122, 121, 123],
    popular: [16, 16, 15, 17, 16, 15, 15, 16, 17, 16, 15, 16, 17, 16],
    official_tag: '非对称微恐塔防',
  },
];

interface SeedTeardown {
  slug: string;
  tier: TeardownTier;
  game_name: string;
  title: string;
  soul_hook: string;
  feasibility_scores: FeasibilityScores;
  sections_json: TeardownSection[];
  tags: string[];
  published_at: string;
}

const SEED_TEARDOWNS: SeedTeardown[] = [
  {
    slug: 'backpack-brawl-mini-deep-dive',
    tier: 'DEEP_DIVE',
    game_name: '背包乱斗Mini',
    title: '《背包乱斗Mini》深度拆解：把背包空间管理压缩进 180 秒单手局的混合变现范本',
    soul_hook: '用「格子空间拼图 + 自动异步结算」取代复杂数值面板，让玩家在前 90 秒内就完成从整理强迫症到数值爆发的爽感闭环。',
    feasibility_scores: {
      art: { score: 4, reason: '扁平 2D 道具图标 + 清晰格子边框，1 名资深 UI/原画 3 周可完成 MVP 美术包。' },
      mechanic: { score: 4, reason: '核心为网格占用判定与相邻词条触发器，无复杂物理引擎依赖，逻辑极其清晰。' },
      ua: { score: 5, reason: '「把传奇武器塞进最后两格」天然具备极强买量焦虑感与解压爽点，CTR 表现突出。' },
      depth: { score: 3, reason: '中后期依赖装备合成树与赛季词条轮换，数值平衡需持续迭代以防单一流派通杀。' },
    },
    sections_json: [
      {
        key: 'first_15m',
        title: '前 15 分钟心流与卡点时间轴',
        subtitle: '0–1m 钩子 / 1–5m 首次正反馈 / 5–15m 首次变现卡点',
        md: `### 0–1 分钟：零文字直入拼图核心\n打开小游戏无剧情过场，首屏直接给出 4×3 基础背包与 3 件发光武器。玩家只需将「短剑」拖入相邻的「磨刀石」星标格，立即弹出绿色 +120% 攻速连线动画，30 秒内打完首场 10 秒快节奏自动战斗。\n\n### 1–5 分钟：合成进化与空间焦虑\n第 2 回合强制掉落占 4 格的紫色巨斧，但现有空位呈 L 形无法放下。系统顺势引导「拖拽扩展格子」与「双同级武器合成升星」，第 4 分钟触发首次满屏暴击清场，完成第一次强烈正反馈。\n\n### 5–15 分钟：第 1 个激励视频与首充卡点\n第 6 回合商店刷新出刚好能凑成「吸血毒刃」羁绊的稀有配件，但金币差 2 枚；页面立即在刷新按钮旁出现**「看 15 秒广告锁定并白嫖本件」**（第 1 个 IAA 卡点）。第 12 分钟首局通关或惜败于第 8 轮 Boss 后，弹出 6 元「永久免广扩展 2 格 + 传说起始蓝图」首充弹窗（第 1 个 IAP 卡点）。`,
      },
      {
        key: 'core_loop',
        title: '核心玩法循环（Core Loop）',
        subtitle: '整备博弈 → 异步自动战斗 → 空间扩张与合成构筑',
        md: `- **局内操作节奏**：完全单手拖拽操作，整备阶段无倒计时压力，允许随时暂停与反复试错摆位；战斗阶段全自动结算并支持 2× / 3× 加速，单回合耗时控制在 12–18 秒。\n- **核心风险博弈**：每一轮必须在「买格子扩容」与「刷新商店赌高星合成」之间分配有限金币，空间稀缺性天然制造了高频小决策。\n- **局内成长反馈**：每次合成不仅提升基础伤害，还会在背包格之间点亮动态流光连线，将隐性的数学乘区外化为直观的视觉爽感。`,
      },
      {
        key: 'monetization',
        title: '系统架构与商业化闭环',
        subtitle: '混合变现（IAA 约 42% / IAP 约 58%，观测估算）',
        md: `- **局外养成线**：采用极简三轨结构——「基础背包皮肤（解锁不同初始格型）」、「蓝图图鉴升级（永久攻击/血量百分比）」与「赛季圣物词条」。\n- **广告点位设计**：局内「免费刷新 3 次」、「战斗失败复活并赠送 2 格」、「结算双倍蓝图碎片」；单日人均有效激励视频观赏次数观测估算在 5–7 次。\n- **内购体系**：6 元首充破冰 -> 30 元月卡（每日免广券 + 2× 永久加速） -> 68 元赛季战令 -> 抽卡蓝图礼包。数值卡点设计在主线第 12 关与第 20 关，前 3 天平滑度极高，第 7 天后通过异步天梯排行榜拉动中大 R 付费。`,
      },
      {
        key: 'kill_factors',
        title: '反面批判（Kill Factors）',
        subtitle: '中小团队立项前必须警惕的 3 个隐性坑点',
        md: `1. **流派收敛过快**：当玩家跑通「冰霜反甲」或「极速叠毒」两套版本答案后，第 14 天起局内探索欲明显下滑，若缺乏双周频率的词条池更新，长留会快速掉坡。\n2. **买量素材高度内卷**：背包拼图类素材已成为 2026 下半年微信小游戏买量最拥挤的赛道之一，单纯复刻原型极易面临 CPA 倒挂，必须叠加差异化题材（如中式法宝、机甲电路板、魔药炼金）。\n3. **后期数值膨胀破坏策略感**：当局外蓝图养成占比超过 55% 时，局内精妙摆位的收益被绝对战力碾压，核心硬核玩家会在第 3 周产生明显抵触。`,
      },
    ],
    tags: ['背包like', '混合变现', '单手竖屏', '空间管理', '异步PVP'],
    published_at: '2026-12-06 10:30:00',
  },
  {
    slug: 'dark-zone-loot-squad-micro-15m',
    tier: 'MICRO_15MIN',
    game_name: '暗区摸金小队',
    title: '《暗区摸金小队》前 15 分钟体验实录：竖屏 3 分钟一局的「搜打撤」为何空降畅销 Top 20？',
    soul_hook: '砍掉传统搜打撤繁琐的 FPS 瞄准与 30 分钟跑图，保留「开箱出大金 + 限时撤离心跳」的纯多巴胺切片。',
    feasibility_scores: {
      art: { score: 3, reason: '俯视角 2.5D 军事剪影 + 发光战利品图标，中小团队可用成熟 Low-Poly 资源微调落地。' },
      mechanic: { score: 4, reason: '单摇杆移动 + 自动索敌射击，核心技术难点在于物资价值梯度与撤离点动态缩圈。' },
      ua: { score: 5, reason: '「开出百万金砖倒计时 5 秒撤离被伏击」的短视频买量完播率极高。' },
      depth: { score: 3, reason: '局外藏身处升级与保险箱扩容构建了稳定的资源回收黑洞。' },
    },
    sections_json: [
      {
        key: 'first_15m',
        title: '前 15 分钟心流与卡点时间轴',
        subtitle: '3 分钟验证「开金-撤离-暴富」极速成瘾模型',
        md: `### 0–1 分钟：强制出红金的必胜局\n进入游戏无需选区，单指摇杆控制 3 人战术小队推开废墟铁门，角色自动开火清怪。第 45 秒打开首只红色保险柜，伴随强烈震动与金色光柱掉落「翡翠金杯（估值 120 万）」，瞬间建立撤离目标感。\n\n### 1–5 分钟：撤离倒计时的心跳博弈\n系统在地图边缘拉响 30 秒撤离直升机警报，玩家必须穿过两波精英怪。成功登机后弹出**「本局净赚 +186 万」**资产飙升结算动画，随即解锁黑市售卖与护甲升级。\n\n### 5–15 分钟：第 1 个保险箱与免损卡点\n第 3 局难度陡增，玩家携带紫色显卡却在撤离点倒下。系统瞬间弹出**「看广告启用安全箱，保住最高价值 1 件战利品」**（首次 IAA 转化率极高），紧接着推出 12 元「永久 2×2 钛金安全箱」首充，精准切中损失厌恶心理。`,
      },
      {
        key: 'core_loop',
        title: '核心玩法循环（Core Loop）',
        subtitle: '配装入场 → 搜刮估价 → 贪婪博弈 → 撤离变现',
        md: `- **极速切片**：单局严格限制在 180 秒，彻底适配微信碎片场景；地图内每个物资箱都标注实时估值数字，不断刺激「再开最后一个箱子就走」的赌徒心理。\n- **AI 拟真对手**：早期对局中遇到的「敌方小队」均为带随机撤离路线的智能 Bot，既营造掠夺他人的紧张感，又确保新手前 5 局有可控的胜率曲线。`,
      },
      {
        key: 'monetization',
        title: '商业化卡点与可复用观察',
        subtitle: '以「损失厌恶」驱动的高效混合变现',
        md: `- 保险箱格子扩张（6 元 / 12 元 / 30 元月卡）是核心 IAP 引擎，不直接卖数值碾压，而是卖「带出大金的安全感」。\n- 激励视频集中在「撤离失败保底 1 件」「刷新黑市高价收购商」「免费领取入场三级甲」。`,
      },
      {
        key: 'kill_factors',
        title: '反面批判（Kill Factors）',
        subtitle: '早期爆量背后的留存隐患',
        md: `1. **地图复用疲劳**：目前仅开放 3 张小型地图，第 2 天玩家背板高价值刷新点后，探索惊喜感会迅速衰减。\n2. **经济通胀风险**：若缺少高阶藏身处消耗或赛季清档机制，第 10 天后玩家仓库爆满，撤离紧张感将荡然无存。`,
      },
    ],
    tags: ['搜打撤', '损失厌恶', '单指操作', '混合变现', '新品黑马'],
    published_at: '2026-12-07 08:20:00',
  },
  {
    slug: 'zombie-cannon-deep-dive',
    tier: 'DEEP_DIVE',
    game_name: '向僵尸开炮',
    title: '《向僵尸开炮》长青机制拆解：为何在霸榜两年后仍稳居畅销榜前二？',
    soul_hook: '以「单局 5 分钟技能词条构筑」降低买量获客成本，再用「宝石随机词条 + 赛季元素抗性」撑起堪比传统 MMO 的超长付费纵深。',
    feasibility_scores: {
      art: { score: 3, reason: '废土 Q 版漫画风辨识度高，但海量技能特效与怪物变体需要稳定的中后期美术产能。' },
      mechanic: { score: 4, reason: '固定防线塔防 + 肉鸽三选一原型非常成熟，中小团队 1 个月可搭出可玩 Demo。' },
      ua: { score: 4, reason: '高密度技能弹幕（温压弹+燃油弹+干冰弹）割草解压感天然吸量，但素材已高度成熟。' },
      depth: { score: 5, reason: '宝石洗炼、佣兵联动与元素克制构筑了微信生态最深的长线数值壁垒之一。' },
    },
    sections_json: [
      {
        key: 'first_15m',
        title: '前 15 分钟心流与卡点时间轴',
        subtitle: '从「无双割草」到「首关防线告急」的精准节奏控制',
        md: `### 0–1 分钟：高密度弹幕开局\n无需任何教程文字，进入第 1 关即触发高频子弹倾泻，15 秒内升级弹出首次肉鸽三选一（温压弹 / 干冰弹 / 电磁穿刺），选完立刻产生满屏爆炸反馈。\n\n### 1–5 分钟：流派联动初体验\n第 3 分钟解锁「温压弹分裂 + 点燃」前置联动，直观展示词条叠加的质变效果，轻松通关第 1–2 关。\n\n### 5–15 分钟：第 5 关首次精准卡关\n第 5 关出现高血量精英僵尸，防线血量跌破 30% 时触发首次「看广告免费刷新全部技能」与「战败后一键强化枪械/镶嵌首颗紫色宝石」引导，同时开启 6 元首充送核心技能前置宝石。`,
      },
      {
        key: 'core_loop',
        title: '核心玩法循环（Core Loop）',
        subtitle: '单局词条构筑 × 局外宝石洗炼 × 双人联机社交',
        md: `- **局内随机性控制**：通过「前置技能池权重」保证玩家在局内前 4 级大概率摸到自己局外主养的核心流派，避免纯随机带来的挫败感。\n- **双人联机（环球救援）**：极其关键的留存放大器——允许大佬带萌新通关高难本，既给付费玩家提供了极强的炫耀出口，又让零氪玩家产生了清晰的长线追赶目标。`,
      },
      {
        key: 'monetization',
        title: '系统架构与商业化闭环',
        subtitle: '「宝石词条」替代传统装备强化，拉长 180 天付费生命周期',
        md: `- **核心付费坑位**：不是无脑堆攻击力，而是「百分比秒杀」「防线免疫前 5 次伤害」「初始自带核心技能」等**机制型稀有宝石词条**。这类词条具备不可替代性，极大提升了中大 R 的洗炼付费意愿。\n- **赛季元素轮换**：每隔 45 天通过新关卡怪物免疫属性（如免疫冰系/火系），温和引导老玩家养成第二、第三套元素流派，维持老区流水稳定。`,
      },
      {
        key: 'kill_factors',
        title: '反面批判（Kill Factors）',
        subtitle: '中小团队盲目抄袭的致命陷阱',
        md: `1. **数值验证周期极长**：该作的成功高度依赖长达 24 个月的线上数据调优与赛季活动排期，中小团队照搬前期壳子却没有后 60 关的数值纵深，往往在第 7 天 LTV 崩盘。\n2. **买量 ROI 门槛高企**：头部厂商已在同题材铺满全量素材与达人直播，新进团队若无新核心机制融合（如《保卫向日葵》引入背包合成），很难跑正首日回收。`,
      },
    ],
    tags: ['塔防', '肉鸽割草', '长青标杆', '宝石词条', '双人联机'],
    published_at: '2026-12-03 14:00:00',
  },
  {
    slug: 'wasteland-train-conductor-micro-15m',
    tier: 'MICRO_15MIN',
    game_name: '废土列车长',
    title: '《废土列车长》前 15 分钟体验实录：把「无尽冬日」装上移动火车的黑马微创新',
    soul_hook: '将静态城建改为「横向滚动的末日列车车厢」，每一节新车厢解锁既是空间视觉扩张，又是移动塔防炮台位。',
    feasibility_scores: {
      art: { score: 3, reason: '横版切面车厢结构复用度高，背景视差滚动即可营造强烈的行进沉浸感。' },
      mechanic: { score: 4, reason: '模拟经营数值管线 + 轻度自动塔防，系统模块清晰，非常适合 6–10 人小团队。' },
      ua: { score: 5, reason: '「暴风雪中给锅炉加煤、救下车外冻僵幸存者」具备极强情绪叙事与天然吸量力。' },
      depth: { score: 4, reason: '车厢编组羁绊 + 站点探索事件让中期内容消耗比传统模拟经营慢 40%。' },
    },
    sections_json: [
      {
        key: 'first_15m',
        title: '前 15 分钟心流与卡点时间轴',
        subtitle: '情绪叙事开局 + 节节拼接的爽感爬坡',
        md: `### 0–1 分钟：极寒求生情绪钩子\n风雪交加的铁轨上，蒸汽列车动力告急。点击「铲煤入炉」温度从 -40℃ 飙升至 22℃，车厢灯光亮起，30 秒内建立强烈的掌控感与庇护所归属感。\n\n### 1–5 分钟：挂载第 2 节机枪车厢\n列车驶入废墟站台遭遇雪地丧尸追击，系统引导花费刚产出的铁矿挂载第 2 节「自动机枪车厢」，一边行进一边清怪并沿途吸取资源，经营与战斗无缝交织。\n\n### 5–15 分钟：第 1 个效率卡点与广告转化\n到达「旧工业枢纽」时锅炉过载需等待 4 分钟冷却，同时出现「看广告立即双倍加速并招募紫色工程师」按钮；第 13 分钟解锁第 4 节车厢位时弹出 6 元「永恒暖炉核心 + 自动采集小助手」。`,
      },
      {
        key: 'core_loop',
        title: '核心玩法循环（Core Loop）',
        subtitle: '行进遇敌 → 车厢生产 → 站台补给 → 编组升级',
        md: `- **视觉即进度**：相比传统 SLG 缩在屏幕角落的建筑升级，火车不断拉长的车厢长度让玩家在每一次滑动屏幕时都能直观感受到成长成就感。\n- **双线节奏**：平稳路段专注车厢内幸存者调度与温度管理，遭遇战路段自动切换车顶炮台防御，有效打破纯放置经营的单调感。`,
      },
      {
        key: 'monetization',
        title: '商业化闭环评估',
        subtitle: '前期 IAA 承接大盘，中期平滑切入 IAP 养成',
        md: `- 前 3 天通过「加速冷却」「站台盲盒」「离线收益翻倍」实现高 IAA 覆盖，降低买量测试风险。\n- 第 4 天后开放「车长英雄抽卡」与「跨服轨道竞速榜」，成功把畅销榜排名从第 60 名拉升至第 16 名（3 日跃升 44 位）。`,
      },
      {
        key: 'kill_factors',
        title: '反面批判（Kill Factors）',
        subtitle: '潜在体验断点',
        md: `1. **车厢过长导致操作繁琐**：挂载超过 10 节车厢后，左右滑动巡检各车厢状态的操作成本明显上升，亟需一键总控面板。\n2. **战斗深度偏浅**：后期炮台防御逐渐沦为纯数值检测，缺乏站位策略变化。`,
      },
    ],
    tags: ['模拟经营', '列车题材', '微创新', '混合变现', '3日暴涨'],
    published_at: '2026-12-06 16:40:00',
  },
  {
    slug: 'grab-the-goose-deep-dive',
    tier: 'DEEP_DIVE',
    game_name: '抓大鹅',
    title: '《抓大鹅》IAA 流量密码复盘：为何长居人气榜第一却几乎不进畅销榜 Top 100？',
    soul_hook: '用「3D 物理堆叠 + 陀螺仪摇晃」重构三消手感，借地域省份排行榜制造极致胜负欲，把纯广告变现做到单日百万级 DAU。',
    feasibility_scores: {
      art: { score: 5, reason: '通用 3D 低模日常物品资产（蔬菜、日用品、麻将），采购成本极低，极易快速换皮迭代。' },
      mechanic: { score: 5, reason: '基于轻量 3D 物理碰撞与 7 格槽位三消，2 名程序员 2 周即可复现核心体验。' },
      ua: { score: 4, reason: '极高自然裂变与社交分享占比，但单用户 eCPM 天花板明显受限于微信 IAA 大盘。' },
      depth: { score: 2, reason: '刻意弱化局外养成，依靠每日换题与地域榜单维持高频回访，不具备重度 IAP 纵深。' },
    },
    sections_json: [
      {
        key: 'first_15m',
        title: '前 15 分钟心流与卡点时间轴',
        subtitle: '经典「第 1 关白给，第 2 关地狱级断崖」漏斗',
        md: `### 0–1 分钟：极简解压上手\n第 1 关仅有 18 个超大号 3D 物件（大蒜、辣椒、茄子），点击三消伴随清脆弹性音效，25 秒内轻松通关，给玩家「这游戏我闭眼都能过」的错觉。\n\n### 1–5 分钟：第 2 关难度断崖与物理晃动\n进入第 2 关物件数量陡增至 180+ 层层堆叠，且底层被严密遮挡。前 60% 消除极其流畅，直到第 4 分钟卡槽只剩最后 1 格且找不到第三件同类物品，挫败感与不服气瞬间拉满。\n\n### 5–15 分钟：高频激励视频爆发期\n槽位满格瞬间触发「移出 3 个物件 / 凑齐一组 / 打乱重排 / 复活」四大刚需广告位。由于第 2 关耗时已投入 4 分钟沉没成本，玩家极难放弃，前 15 分钟人均触发 3–4 次完整激励视频观看。`,
      },
      {
        key: 'core_loop',
        title: '核心玩法循环（Core Loop）',
        subtitle: '极速挫败 → 道具广告续命 → 抓鹅收藏与省份荣誉榜',
        md: `- **物理摇晃机制**：允许晃动手机打散 3D 堆叠物件，把手机硬件交互变成了极佳的直播/短视频传播梗。\n- **地域归属感**：每通关一次为所属省份「抓到一只大鹅」，把单机消除转化成低成本的群体荣誉竞争，自然分享率远高于普通休闲游戏。`,
      },
      {
        key: 'monetization',
        title: '双榜背离解析（人气 #1 vs 畅销 #115）',
        subtitle: '典型的「高流量 / 纯 IAA」商业模型样本',
        md: `- 在我们的双榜背离监测中，《抓大鹅》连续 14 天稳居人气榜 Top 2，但畅销榜长期在 110 名以外——原因并非商业化失败，而是微信畅销榜只统计内购（IAP）流水，不计入激励视频广告收入（IAA）。\n- **开发者启示**：对于无重度数值策划的中小团队，与其硬卷内购畅销榜，不如盯紧人气榜 Top 30 的高流量背离产品，研究其低买量成本 + 高广告完播率的结构。`,
      },
      {
        key: 'kill_factors',
        title: '反面批判（Kill Factors）',
        subtitle: '纯 IAA 爆款的生命周期天花板',
        md: `1. **缺少中长线留存锚点**：一旦新鲜感退潮或地域榜热搜过去，30 日留存显著低于混合变现产品。\n2. **防破解与防跳广成本**：纯 IAA 道具逻辑高度依赖客户端校验，小团队需防范外挂刷榜破坏榜单生态。`,
      },
    ],
    tags: ['IAA标杆', '双榜背离', '3D消除', '高自然量', '中小团队友好'],
    published_at: '2026-12-01 11:15:00',
  },
  {
    slug: 'night-shift-convenience-micro-15m',
    tier: 'MICRO_15MIN',
    game_name: '夜班便利店物语',
    title: '《夜班便利店物语》前 15 分钟体验实录：当「规则怪谈」撞上深夜模拟经营',
    soul_hook: '把枯燥的补货收银变成「核对顾客异常特征的规则怪谈推理」，零买量仅靠小红书与微信群自然裂变冲入人气榜第 18 名。',
    feasibility_scores: {
      art: { score: 5, reason: '复古像素/手绘平涂 2D 场景，单人独立开发者亦可驾驭的极低美术门槛。' },
      mechanic: { score: 5, reason: '状态机对话 + 简单货架点击交互，核心壁垒全在剧本规则设计与氛围音效。' },
      ua: { score: 4, reason: '强剧情悬念与规则清单天然适合短视频切片与攻略讨论，自然扩散极强。' },
      depth: { score: 2, reason: '一次性剧情消耗较快，当前版本缺乏无尽夜班模式与长线变现抓手。' },
    },
    sections_json: [
      {
        key: 'first_15m',
        title: '前 15 分钟心流与卡点时间轴',
        subtitle: '0–1m 贴墙规则单 / 1–5m 首次真假顾客辨别 / 5–15m 线索提示广告位',
        md: `### 0–1 分钟：一纸《夜班员工守则》定调\n打开即进入凌晨 00:00 的便利店柜台，墙上贴着 4 条泛黄规则（如「不要向穿红雨衣的顾客出售牛奶」「若冷藏柜灯光闪烁，请立即关灯 5 秒」），瞬间抓牢好奇心。\n\n### 1–5 分钟：日常经营与异常辨别交替\n前 3 位正常顾客扫码结账建立基础操作手感；第 4 位顾客结账时倒影没有眨眼，玩家果断点击「拒绝交易并拉下卷帘门」，成功避开跳杀并收获「理智值 +20」与线索碎片。\n\n### 5–15 分钟：第 1 个提示与存档广告点\n凌晨 02:30 出现复合规则冲突，失误后触发「看广告回溯至本小时起点」与「解锁店长隐藏日记提示」。整体广告克制，玩家接受度极高。`,
      },
      {
        key: 'core_loop',
        title: '核心玩法循环（Core Loop）',
        subtitle: '阅读当日新规则 → 补货收银 → 识别伪人异常 → 解锁幕后真相',
        md: `- **信息差恐惧**：不靠廉价贴脸恐怖，而是通过细节错位（商品价格异常、对话时间矛盾、监控画面与柜台不一致）制造高智商参与感。\n- **社交讨论基因**：多结局与隐藏规则促使玩家在微信群自发晒结局截图、互换攻略。`,
      },
      {
        key: 'monetization',
        title: '变现潜力诊断（双榜背离预警）',
        subtitle: '人气 #18 / 畅销 #118 —— 典型的「高流量/待深挖变现」样本',
        md: `- 当前仅接入激励视频复活与线索提示，ARPU 偏低。若在 Phase 2 引入「无尽夜班爬塔 + 道具护身符养成 + 章节买断/去广告特权」，有望在不破坏口碑的前提下将单用户价值提升 2.5 倍。`,
      },
      {
        key: 'kill_factors',
        title: '反面批判（Kill Factors）',
        subtitle: '独立团队最容易踩的内容产能陷阱',
        md: `1. **消耗速度远超制作速度**：7 天主线剧情约 2 小时通关，通关后几乎零回流。\n2. **审核合规边界**：微恐元素需严格把控画面尺度，避免血腥惊悚导致平台下架风险。`,
      },
    ],
    tags: ['规则怪谈', '独立黑马', '双榜背离', '高自然量', '低美术门槛'],
    published_at: '2026-12-07 07:45:00',
  },
  {
    slug: 'ghost-td-soul-awakening-micro-15m',
    tier: 'MICRO_15MIN',
    game_name: '幽冥塔防：魂器觉醒',
    title: '《幽冥塔防：魂器觉醒》前 15 分钟体验实录：把「双人合作 LDlike」做成国风暗黑版',
    soul_hook: '直接复用《Lucky Defense》双人共守地图 + 赌狗召唤概率原型，叠加中式魂器合成羁绊，上线 48 小时连升 39 位冲进畅销 Top 30。',
    feasibility_scores: {
      art: { score: 3, reason: 'Q 版暗黑国风辨识度高，棋盘格与特效层级规范，8 人团队 2 个月可出首版。' },
      mechanic: { score: 4, reason: '双人同步帧或弱联网校验略增服务端门槛，但核心合成与祈福概率逻辑非常成熟。' },
      ua: { score: 4, reason: '「1% 概率召唤神话魂器翻盘」的赌狗爽感极易出爆款买量素材。' },
      depth: { score: 4, reason: '神话单位解锁等级与合作高难波次提供了非常稳定的中后期内购目标。' },
    },
    sections_json: [
      {
        key: 'first_15m',
        title: '前 15 分钟心流与卡点时间轴',
        subtitle: '用「10 秒匹配队友 + 首次神话合成」迅速点燃情绪',
        md: `### 0–1 分钟：零门槛秒排双人局\n开局 3 秒自动匹配一名 AI 模拟队友，上下分屏共守同一条环绕怪物赛道。每击杀一只幽魂获得灵石，点击底部唯一按钮「召唤魂器」即可在 6×3 网格随机出兵。\n\n### 1–5 分钟：三合一升阶与首次神话召唤\n三个白色小鬼合成蓝色判官，集齐特定三枚蓝色单位后屏幕中央亮起金色「神话觉醒」按钮，召唤出全屏雷击的「钟馗魂器」，瞬间帮队友清掉即将溢出的怪潮，正反馈极强。\n\n### 5–15 分钟：第 40 波卡点与神兽通行证\n第 1 局往往止步于第 40 波 Boss，结算页清晰对比双方输出占比并提示「解锁 6 级神话魂器可开启觉醒技能」，顺势弹出 18 元「首日神话自选包」与广告双倍体力钥匙。`,
      },
      {
        key: 'core_loop',
        title: '核心玩法循环（Core Loop）',
        subtitle: '灵石召唤 → 幸运赌博祈福 → 棋盘换位合成 → 双人协同抗波',
        md: `- **轻社交情感杠杆**：地图中央交汇处允许双方技能共同覆盖，队友发出一句快捷表情「大佬求带」或「漂亮」，比纯单机塔防留存高出 15% 以上。\n- **风险/收益双路径**：稳健派选择低成本升级召唤概率，赌狗派选择 20% 概率直接抽史诗，不同性格玩家都能找到爽点。`,
      },
      {
        key: 'monetization',
        title: '商业化闭环与复用建议',
        subtitle: '围绕「神话解锁 + 体力加速」的成熟混合结构',
        md: `- 神话单位图鉴碎片 + 68 元战令贡献超 65% 的 IAP 流水。\n- 建议中小团队若跟进 LDlike，务必优化弱网断线重连与前期 AI 队友的配合脚本，避免新玩家因匹配不到真人而流失。`,
      },
      {
        key: 'kill_factors',
        title: '反面批判（Kill Factors）',
        subtitle: '同质化赛道的竞争压力',
        md: `1. **LDlike 竞品扎堆**：2026 年下半年同类合成塔防已有超过 15 款进入榜单，纯靠国风换皮的红利窗口正在迅速收窄。\n2. **前期局内节奏偏慢**：完整打通 80 波需 14 分钟，部分轻度用户会在中途因微信切出导致掉线弃局。`,
      },
    ],
    tags: ['LDlike', '双人合作', '概率合成', '国风塔防', '单日飙升'],
    published_at: '2026-12-07 06:10:00',
  },
  {
    slug: 'rhythm-dungeon-micro-15m',
    tier: 'MICRO_15MIN',
    game_name: '节奏地牢：节拍斩',
    title: '《节奏地牢：节拍斩》前 15 分钟体验实录：单指点按把音游变成轻度肉鸽黑马',
    soul_hook: '去掉音游复杂的 4 键下落谱面，只留「踩点单指斩击 + 失误降速容错」，连续 6 天爬升冲进人气榜 Top 8。',
    feasibility_scores: {
      art: { score: 4, reason: '高对比像素地牢 + 节拍光环动效，美术体量小但打击感反馈极其出彩。' },
      mechanic: { score: 4, reason: '核心为音频时间轴判定 + 简易格子移动，需做好微信小游戏音频延迟校准。' },
      ua: { score: 5, reason: '卡点斩杀 Boss 的魔性 BGM 切片在短视频平台极具传播势能。' },
      depth: { score: 3, reason: '通过武器节拍倍率与遗物构筑拓展深度，但变现转化仍偏轻量。' },
    },
    sections_json: [
      {
        key: 'first_15m',
        title: '前 15 分钟心流与卡点时间轴',
        subtitle: '音频卡点爽感与「零手残惩罚」的巧妙妥协',
        md: `### 0–1 分钟：3 秒进入律动状态\n首屏直接以 110 BPM 鼓点启动，屏幕中央出现明显收缩节拍圈，单指任意位置轻点即可自动向前位移并挥砍，哪怕偏差 120ms 仍判定为 Good 并保留连击。\n\n### 1–5 分钟：连击倍增与肉鸽三选一\n达成 20 连击触发「Fever 狂热段」，BGM 切入高潮副歌同时伤害翻倍，3 分钟击杀首层 Boss 后三选一获得「双倍节拍闪电链」，爽感成倍放大。\n\n### 5–15 分钟：第 1 个复活与曲包解锁卡点\n第 2 层出现「休止符盾怪（必须停手一拍）」，玩家极易惯性失误暴毙，顺势触发看广告满血复活并保持连击倍率。`,
      },
      {
        key: 'core_loop',
        title: '核心玩法循环（Core Loop）',
        subtitle: '踩拍斩击 → 连击叠伤 → 遗物构筑 → 解锁高 BPM 曲目地牢',
        md: `- **极低操作门槛**：将传统 PC 端《节奏地牢》的四方向键简化为纯单指点击，成功适配地铁单手通勤场景。\n- **延迟补偿机制**：首次进入提供 3 秒敲击校准，解决了安卓机蓝牙耳机延迟痛点。`,
      },
      {
        key: 'monetization',
        title: '变现观察与优化空间',
        subtitle: 'IAA 为主（人气 #8 / 畅销 #72），具备曲包与角色内购空间',
        md: `- 目前收入以广告复活、解锁限定曲目试玩和双倍金币为主。\n- 商业化较克制，若后续结合热梗 BGM 版权联动与限定像素皮肤战令，畅销榜仍有 30 位以上上升空间。`,
      },
      {
        key: 'kill_factors',
        title: '反面批判（Kill Factors）',
        subtitle: '静音场景的天然短板',
        md: `1. **微信小游戏大量用户处于静音环境**：虽然做了视觉节拍缩圈补偿，但关闭声音后核心多巴胺损失超过 50%，这是音游品类在微信生态难以破圈进入畅销 Top 20 的根本掣肘。`,
      },
    ],
    tags: ['音游肉鸽', '单指操作', '人气黑马', '手感调校'],
    published_at: '2026-12-05 18:00:00',
  },
  {
    slug: 'swordsman-affix-build-micro-15m',
    tier: 'MICRO_15MIN',
    game_name: '大侠坛说：词条构筑',
    title: '《大侠坛说：词条构筑》前 15 分钟体验实录：极简水墨文字 UI 如何跑出高留存肉鸽？',
    soul_hook: '几乎零角色动画，把全部研发精力投入「武学词条乘法联动」，用 100 KB 级轻量包体跑进双榜 Top 25。',
    feasibility_scores: {
      art: { score: 5, reason: '纯水墨卡片排版 + 篆刻印章图标，美术成本不到传统卡牌游戏的 15%。' },
      mechanic: { score: 4, reason: '状态机词条结算引擎，开发核心在于构建防死循环且直观可见的伤害公式面板。' },
      ua: { score: 3, reason: '文字界面买量起量较慢，主要靠精准泛武侠/肉鸽垂类标签与口碑复购。' },
      depth: { score: 5, reason: '超过 140 种可嵌套武学词条，硬核策略玩家日均在线时长超 55 分钟。' },
    },
    sections_json: [
      {
        key: 'first_15m',
        title: '前 15 分钟心流与卡点时间轴',
        subtitle: '数值乘法爆炸取代华丽特效的另类爽感',
        md: `### 0–1 分钟：三秒拜师选流派\n无冗余剧情，直接从「叠毒唐门」「连击剑宗」「反伤金钟」三枚水墨印章中择一开局，进入自动回合制对招。\n\n### 1–5 分钟：首次词条联动质变\n第 3 战选到「每次闪避触发 2 层剑意 + 剑意达到 10 层引爆真实伤害」，战斗日志里数字瞬间从 120 跳至 4,800，搭配清脆木鱼与破风音效，文字战报居然打出了极强打击感。\n\n### 5–15 分钟：第 1 次心法刷新广告与免广月卡\n第 10 关前夕卡在核心橙色心法缺失，右侧弹出「看广告重随全部 3 个心法槽」；首局结束后开放 18 元「永久免广刷词条月卡」，核心硬核玩家付费率极高。`,
      },
      {
        key: 'core_loop',
        title: '核心玩法循环（Core Loop）',
        subtitle: '奇遇选词条 → 自动招式结算 → 词条合成升阶 → 华山异步论剑',
        md: `- **把数学透明化**：每次出招旁实时浮动「基础 100 × 剑意 3.2 × 暴击 2.0 = 640」简明算式，极大满足数值策略玩家的成就感。\n- **极速加载**：首包体量不足 4MB，点击即玩，几乎零加载流失。`,
      },
      {
        key: 'monetization',
        title: '独立小团队商业化参考',
        subtitle: '高利润率的「小而美」混合变现典范',
        md: `- 由于研发与美术投入极低、买量精准控成本，即便月流水在千万级腰部区间，团队净利率也远高于重度买量换皮 SLG。`,
      },
      {
        key: 'kill_factors',
        title: '反面批判（Kill Factors）',
        subtitle: '破圈上限明显',
        md: `1. **阅读理解门槛**：对泛娱乐休闲用户不够友好，前 3 分钟一旦连续出现 3 个复杂专有名词即触发流失。\n2. **买量扩量难**：文字类素材很难在泛人群流量池跑出低价曝光。`,
      },
    ],
    tags: ['文字肉鸽', '极低美术门槛', '词条构筑', '小团队范本'],
    published_at: '2026-12-04 15:20:00',
  },
  {
    slug: 'alloy-breakout-micro-15m',
    tier: 'MICRO_15MIN',
    game_name: '合金突围：零号撤离',
    title: '《合金突围：零号撤离》前 15 分钟体验实录：俯视角弹幕射击与搜打撤的稳健融合',
    soul_hook: '比《暗区摸金小队》更偏重动作走位与枪械改装深度，连续 14 天稳步从畅销第 33 名攀升至第 13 名。',
    feasibility_scores: {
      art: { score: 3, reason: '硬核像素/写实俯视角军事风格，枪械图标与配件模块需较高精细度。' },
      mechanic: { score: 3, reason: '双摇杆或自动锁敌切换 + 视野战争迷雾系统，开发周期约 3–4 个月。' },
      ua: { score: 4, reason: '枪械改装演示 + 极限反杀撤离在男性玩家群体转化极稳。' },
      depth: { score: 4, reason: '子弹穿甲等级、护甲耐久与黑市拍卖构成扎实的中长期消耗循环。' },
    },
    sections_json: [
      {
        key: 'first_15m',
        title: '前 15 分钟心流与卡点时间轴',
        subtitle: '视野迷雾制造紧张感，枪械改装锚定养成欲',
        md: `### 0–1 分钟：战争迷雾与脚步声雷达\n进入废旧工厂，屏幕仅照亮角色朝向 120° 扇形视野，周围通过红色声纹波纹提示敌人动向，30 秒内营造出极佳的战术潜行氛围。\n\n### 1–5 分钟：击败精英夺取四级改枪\n击杀巡逻队长扒下带红点瞄准镜的改装步枪，立即替换手感飙升，顺利携物资从地下井撤离。\n\n### 5–15 分钟：第 1 个枪械改装与扩容卡点\n回到基地改装台，解锁消音器与扩容弹匣需要特定零件；第 12 分钟开放 30 元「战术补给通行证」与看广告免费维修满耐久护甲。`,
      },
      {
        key: 'core_loop',
        title: '核心玩法循环（Core Loop）',
        subtitle: '战备配装 → 迷雾索敌摸金 → 负重撤离 → 改枪与藏身处升级',
        md: `- **稳步爬坡曲线**：相比纯爽感快餐撤离，该作通过子弹等级克制与轻度操作上限留住了大批核心男性动作玩家，14 天排名曲线几乎无大幅回撤。`,
      },
      {
        key: 'monetization',
        title: '商业化闭环',
        subtitle: '高留存支撑下的稳定 IAP 爬坡',
        md: `- 付费结构集中在「安全箱特权」「限定武器蓝图」「赛季通行证」，付费转化温和但复购率高。`,
      },
      {
        key: 'kill_factors',
        title: '反面批判（Kill Factors）',
        subtitle: '操作与节奏折中带来的两难',
        md: `1. **手机端瞄准疲劳**：部分狭窄房间遭遇战自动锁敌容易切错目标，需进一步优化优先级算法。\n2. **新手学习曲线偏陡**：子弹穿甲数值解释略复杂，次日新手转化略低于极简竞品。`,
      },
    ],
    tags: ['搜打撤', '战争迷雾', '枪械改装', '稳步爬坡'],
    published_at: '2026-12-02 19:00:00',
  },
  {
    slug: 'protect-sunflower-micro-15m',
    tier: 'MICRO_15MIN',
    game_name: '保卫向日葵',
    title: '《保卫向日葵》前 15 分钟体验实录：「植物塔防 + 背包合成」为何成为 2026 最稳融合公式？',
    soul_hook: '用国民级植物打怪认知降低 40% 买量理解成本，底层却完全嫁接了「背包格子合成 + 局内肉鸽词条」高留存骨架。',
    feasibility_scores: {
      art: { score: 4, reason: '明亮卡通植物形象接受度极广，男女老少通吃，素材过审与吸量兼得。' },
      mechanic: { score: 4, reason: '背包拼图 + 固定波次塔防，逻辑解耦清晰，迭代新植物成本低。' },
      ua: { score: 5, reason: '兼具「熟悉题材」与「背包强迫症整理」双倍吸量杠杆。' },
      depth: { score: 4, reason: '杂交植物进化树 + 植物星级养成撑起了畅销榜 Top 5 的长线流水。' },
    },
    sections_json: [
      {
        key: 'first_15m',
        title: '前 15 分钟心流与卡点时间轴',
        subtitle: '国民题材零学习成本 + 杂交合成的惊喜峰值',
        md: `### 0–1 分钟：零思考拖拽种植\n开局仅需把两颗 1 级豌豆拖到一起合成 2 级双发豌豆，立刻清掉首波呆萌怪物，连 50 岁泛用户也能 10 秒看懂。\n\n### 1–5 分钟：首次杂交植物进化\n当背包里同时拥有满级辣椒与满级向日葵时，触发炫酷「火焰太阳花」杂交合体，兼顾产阳光与全屏火球，成为前 5 分钟最大记忆点。\n\n### 5–15 分钟：第 4 关杂交图鉴卡点\n解锁强力杂交形态需先拥有局外对应植物碎片，第 10 分钟适时推出 6 元「首充即送冰霜射手 + 杂交加速券」，转化流畅自然。`,
      },
      {
        key: 'core_loop',
        title: '核心玩法循环（Core Loop）',
        subtitle: '阳光扩张格子 → 同级合成 → 跨系杂交进化 → 局外图鉴升星',
        md: `- **融合教科书**：它验证了 2026 年微信小游戏最有效的方法论——**老题材皮（降低 CPI） × 新机制骨（拉高 D7/LTV）**。`,
      },
      {
        key: 'monetization',
        title: '商业化闭环',
        subtitle: '双榜 Top 10 常客的全人群混合变现',
        md: `- 畅销榜稳定 #5、人气榜稳定 #10，双榜高度重合，说明同时跑通了大盘买量与中后期深度付费。`,
      },
      {
        key: 'kill_factors',
        title: '反面批判（Kill Factors）',
        subtitle: '后发者难以正面抗衡',
        md: `1. **题材护城河已被占满**：植物+背包组合已被头部厂商以极高买量预算牢牢卡死，中小团队应借鉴其「双机制融合思路」，而不是再做一个植物换皮。`,
      },
    ],
    tags: ['塔防', '背包合成', '老题材新机制', '双榜头部'],
    published_at: '2026-11-29 11:30:00',
  },
  {
    slug: 'screw-battle-micro-15m',
    tier: 'MICRO_15MIN',
    game_name: '打螺丝大作战',
    title: '《打螺丝大作战》前 15 分钟体验实录：物理拆解如何把三消做成「解压强迫症收割机」？',
    soul_hook: '用「拧下彩色螺丝→透明亚克力板重力坠落」的物理反馈替代平面图标消除，让人气榜 Top 2 的广告完播率突破行业均值。',
    feasibility_scores: {
      art: { score: 5, reason: '纯色几何板材与螺丝模型，极简扁平 2D/伪 3D，开发美术预算极低。' },
      mechanic: { score: 5, reason: 'Box2D 刚体重力掉落 + 颜色三消配对，中小团队 10 天即可做出高质感原型。' },
      ua: { score: 5, reason: '「最后一块板子哐当掉落」极具 ASMR 解压快感，买量素材常青不衰。' },
      depth: { score: 2, reason: '纯关卡消耗型 IAA 架构，依赖海量程序化关卡生成器维持供给。' },
    },
    sections_json: [
      {
        key: 'first_15m',
        title: '前 15 分钟心流与卡点时间轴',
        subtitle: 'ASMR 物理清脆感 → 孔位阻塞卡点',
        md: `### 0–1 分钟：物理坠落的解压初体验\n第 1 关仅 3 块彩色亚克力板，点击螺丝按颜色飞入顶部收纳盒，板材瞬间受重力旋转掉落出画面，声画同步极其治愈。\n\n### 1–5 分钟：第 2 关多层遮挡与 5 个暂存孔博弈\n当顶部目标盒颜色与当前露出的螺丝不匹配时，螺丝被迫先放入仅有的 5 个暂存孔，视觉压迫感逐步递增。\n\n### 5–15 分钟：第 1 个「多开 1 个孔位」激励视频\n第 3 关剩余最后 2 块板时暂存孔被填满 4/5，玩家几乎必然点击「看广告临时加开第 6 个孔位」或「清空暂存孔」，单关广告人均触发 2.4 次。`,
      },
      {
        key: 'core_loop',
        title: '核心玩法循环（Core Loop）',
        subtitle: '观察遮挡关系 → 按序拧螺 → 物理拆板 → 道具破局',
        md: `- **与《抓大鹅》同源异形**：二者本质都是「有限缓存槽 + 遮挡信息释放」，但打螺丝加入了刚体坠落的物理爽感，延长了单局注意力停留。`,
      },
      {
        key: 'monetization',
        title: '商业化闭环',
        subtitle: '极致纯净的 IAA 流量变现模型',
        md: `- 畅销榜排 121 名，人气榜稳居第 2 名；通过关卡道具广告 + 每日挑战赛插屏，依靠极低研发成本实现极高人效比。`,
      },
      {
        key: 'kill_factors',
        title: '反面批判（Kill Factors）',
        subtitle: '关卡死局判定与同质化',
        md: `1. **程序化关卡易出现无解死局**：若未做好逆向可解性校验，玩家在看广告后依然无解会直接卸载。\n2. **产品护城河极薄**：微信生态同类拧螺丝小游戏已超百款，必须持续叠加「装扮/收纳主题」做差异化留存。`,
      },
    ],
    tags: ['IAA标杆', '物理拆解', '双榜背离', 'ASMR解压', '快速立项'],
    published_at: '2026-11-27 09:40:00',
  },
];

export function seedDatabaseIfEmpty(db: Database.Database): void {
  const existingCount = (db.prepare('SELECT COUNT(*) as c FROM games').get() as { c: number }).c;
  if (existingCount > 0) return;

  const insertGame = db.prepare(`
    INSERT INTO games (canonical_name, publisher, genre, monetization_type, first_seen_date)
    VALUES (?, ?, ?, ?, ?)
  `);
  const insertAlias = db.prepare(`
    INSERT OR IGNORE INTO game_aliases (game_id, alias_name, source_app_id)
    VALUES (?, ?, ?)
  `);
  const insertCrawlRun = db.prepare(`
    INSERT INTO crawl_runs (run_date, board_type, source_type, status, item_count, error_log, raw_payload)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertRanking = db.prepare(`
    INSERT INTO daily_rankings (
      snapshot_date, board_type, game_id, rank_num, prev_rank_num,
      rank_delta, streak_days, is_new_entry, raw_extra
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertEvent = db.prepare(`
    INSERT INTO new_game_events (
      event_date, board_type, game_id, event_type, current_rank,
      rank_jump, divergence_label, is_candidate
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertTeardown = db.prepare(`
    INSERT INTO teardown_articles (
      slug, tier, game_id, title, soul_hook, feasibility_scores,
      sections_json, tags, status, published_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertReport = db.prepare(`
    INSERT INTO ranking_reports (
      report_code, period_type, title, summary, metrics_json,
      related_teardown_ids, body_md, status, published_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertBrief = db.prepare(`
    INSERT OR REPLACE INTO radar_briefs (snapshot_date, content, generated_by)
    VALUES (?, ?, 'RULE_ENGINE')
  `);

  const runSeed = db.transaction(() => {
    const gameIdByName = new Map<string, number>();

    for (const g of SEED_GAMES) {
      const info = insertGame.run(
        g.canonical_name,
        g.publisher,
        g.genre,
        g.monetization_type,
        g.first_seen_date
      );
      const gid = Number(info.lastInsertRowid);
      gameIdByName.set(g.canonical_name, gid);

      // Register canonical name + aliases
      insertAlias.run(gid, g.canonical_name, g.aliases[0]?.source_app_id ?? null);
      for (const alias of g.aliases) {
        insertAlias.run(gid, alias.alias_name, alias.source_app_id);
      }
    }

    // Track rolling history per board for accurate rule-engine calculation across 14 days
    const historyByBoard: Record<BoardType, Map<string, Map<number, PreviousSnapshotInfo>>> = {
      bestseller: new Map(),
      popular: new Map(),
    };

    for (let dayIdx = 0; dayIdx < DATES_14.length; dayIdx += 1) {
      const date = DATES_14[dayIdx];
      const prevDate = dayIdx > 0 ? DATES_14[dayIdx - 1] : null;
      const date3Ago = dayIdx >= 3 ? DATES_14[dayIdx - 3] : null;

      // Simulate one realistic PARTIAL warning on 2026-12-05 before manual recovery so ingestion audit shows real resilience
      if (date === '2026-12-05') {
        insertCrawlRun.run(
          date,
          'bestseller',
          'AUTO_SCRAPER',
          'PARTIAL',
          12,
          '有效抓取条数（12）低于完整性阈值（20），已阻断正式表覆盖并触发人工补录告警。',
          JSON.stringify({ note: 'partial auto scrape intercepted' })
        );
      }

      const dayRowsForBoard: Record<BoardType, Array<{ game_id: number; rank_num: number }>> = {
        bestseller: [],
        popular: [],
      };

      for (const boardType of ['bestseller', 'popular'] as BoardType[]) {
        const todayEntries: Array<{ game_id: number; rank_num: number; official_tag?: string }> = [];
        for (const g of SEED_GAMES) {
          const rankVal = boardType === 'bestseller' ? g.bestseller[dayIdx] : g.popular[dayIdx];
          if (rankVal !== null) {
            todayEntries.push({
              game_id: gameIdByName.get(g.canonical_name)!,
              rank_num: rankVal,
              official_tag: g.official_tag,
            });
          }
        }
        todayEntries.sort((a, b) => a.rank_num - b.rank_num);

        // Build yesterdayMap, rank3DaysAgoMap, and seenInPast30Days
        const yesterdayMap =
          prevDate && historyByBoard[boardType].get(prevDate)
            ? historyByBoard[boardType].get(prevDate)!
            : new Map<number, PreviousSnapshotInfo>();

        const rank3DaysAgoMap = new Map<number, number>();
        if (date3Ago && historyByBoard[boardType].get(date3Ago)) {
          for (const [gid, info] of historyByBoard[boardType].get(date3Ago)!.entries()) {
            rank3DaysAgoMap.set(gid, info.rank_num);
          }
        }

        const seenInPast30Days = new Set<number>();
        // On day 0, treat any game whose first_seen_date is before 2026-11-24 as already seen
        for (const g of SEED_GAMES) {
          if (g.first_seen_date < date) {
            seenInPast30Days.add(gameIdByName.get(g.canonical_name)!);
          }
        }
        for (let back = 0; back < dayIdx; back += 1) {
          const prevMap = historyByBoard[boardType].get(DATES_14[back]);
          if (prevMap) {
            for (const gid of prevMap.keys()) seenInPast30Days.add(gid);
          }
        }

        const { records, events } = computeDailyMetricsAndEvents({
          snapshotDate: date,
          boardType,
          todayEntries,
          yesterdayMap,
          rank3DaysAgoMap,
          seenInPast30Days,
        });

        const todayMap = new Map<number, PreviousSnapshotInfo>();
        const tagByGameId = new Map(todayEntries.map((e) => [e.game_id, e.official_tag]));

        for (const rec of records) {
          // Give established evergreen games realistic baseline streak days on day 0
          const gameObj = SEED_GAMES.find((x) => gameIdByName.get(x.canonical_name) === rec.game_id);
          let adjustedStreak = rec.streak_days;
          if (dayIdx === 0 && gameObj && gameObj.first_seen_date < '2026-11-01') {
            adjustedStreak = Math.min(365, Math.max(18, Math.floor((140 - rec.rank_num) * 1.4)));
          } else if (dayIdx > 0 && yesterdayMap.has(rec.game_id)) {
            adjustedStreak = yesterdayMap.get(rec.game_id)!.streak_days + 1;
          }

          todayMap.set(rec.game_id, {
            rank_num: rec.rank_num,
            streak_days: adjustedStreak,
            consecutive_trend: rec.consecutive_trend,
          });

          insertRanking.run(
            date,
            boardType,
            rec.game_id,
            rec.rank_num,
            rec.prev_rank_num,
            rec.rank_delta,
            adjustedStreak,
            rec.is_new_entry ? 1 : 0,
            JSON.stringify({
              heat_index: Math.max(1200, 9950 - rec.rank_num * 58),
              official_tag: tagByGameId.get(rec.game_id) ?? undefined,
              consecutive_trend: rec.consecutive_trend,
            })
          );

          dayRowsForBoard[boardType].push({ game_id: rec.game_id, rank_num: rec.rank_num });
        }

        historyByBoard[boardType].set(date, todayMap);

        for (const ev of events) {
          insertEvent.run(
            ev.event_date,
            ev.board_type,
            ev.game_id,
            ev.event_type,
            ev.current_rank,
            ev.rank_jump,
            ev.divergence_label,
            ev.is_candidate ? 1 : 0
          );
        }

        insertCrawlRun.run(
          date,
          boardType,
          date === '2026-12-05' && boardType === 'bestseller' ? 'MANUAL_UPLOAD' : 'AUTO_SCRAPER',
          'SUCCESS',
          records.length,
          date === '2026-12-05' && boardType === 'bestseller'
            ? '人工上传 CSV 补录校验通过并重跑异动引擎。'
            : null,
          JSON.stringify({ snapshot_date: date, board_type: boardType, count: records.length })
        );
      }

      // Compute dual-board divergence for this day
      const divergenceEvents = computeBoardDivergenceEvents(
        date,
        dayRowsForBoard.bestseller,
        dayRowsForBoard.popular
      );
      for (const dev of divergenceEvents) {
        insertEvent.run(
          dev.event_date,
          dev.board_type,
          dev.game_id,
          dev.event_type,
          dev.current_rank,
          dev.rank_jump,
          dev.divergence_label,
          dev.is_candidate ? 1 : 0
        );
      }

      // Compose strictly factual L1 brief for this day
      const nameById = new Map<number, string>();
      for (const [n, id] of gameIdByName.entries()) nameById.set(id, n);

      const bestTop3 = dayRowsForBoard.bestseller
        .slice(0, 3)
        .map((r) => nameById.get(r.game_id) || '');
      const popTop3 = dayRowsForBoard.popular
        .slice(0, 3)
        .map((r) => nameById.get(r.game_id) || '');

      const dayEvents = db
        .prepare(
          `SELECT event_type, board_type, game_id, current_rank, rank_jump, divergence_label
           FROM new_game_events WHERE event_date = ?`
        )
        .all(date) as Array<{
        event_type: string;
        board_type: BoardType;
        game_id: number;
        current_rank: number;
        rank_jump: number | null;
        divergence_label: string | null;
      }>;

      const briefText = composeFactualRadarBrief({
        snapshotDate: date,
        bestsellerTop3: bestTop3,
        popularTop3: popTop3,
        newEntries: dayEvents
          .filter((e) => e.event_type === 'NEW_ENTRY')
          .map((e) => ({
            name: nameById.get(e.game_id) || '',
            board: e.board_type,
            rank: e.current_rank,
          })),
        surges: dayEvents
          .filter((e) => e.event_type === 'SURGE')
          .sort((a, b) => (b.rank_jump ?? 0) - (a.rank_jump ?? 0))
          .map((e) => ({
            name: nameById.get(e.game_id) || '',
            board: e.board_type,
            rank: e.current_rank,
            jump: e.rank_jump ?? 0,
          })),
        divergences: dayEvents
          .filter((e) => e.event_type === 'BOARD_DIVERGENCE')
          .map((e) => ({
            name: nameById.get(e.game_id) || '',
            label: e.divergence_label || '',
          })),
      });
      insertBrief.run(date, briefText);
    }

    // Seed 10 Developer Teardowns (7 L2 MICRO_15MIN + 3 L3 DEEP_DIVE)
    const teardownIdBySlug = new Map<string, number>();
    for (const td of SEED_TEARDOWNS) {
      const gid = gameIdByName.get(td.game_name)!;
      const res = insertTeardown.run(
        td.slug,
        td.tier,
        gid,
        td.title,
        td.soul_hook,
        JSON.stringify(td.feasibility_scores),
        JSON.stringify(td.sections_json),
        JSON.stringify(td.tags),
        'PUBLISHED',
        td.published_at
      );
      teardownIdBySlug.set(td.slug, Number(res.lastInsertRowid));
    }

    // Add 1 realistic DRAFT teardown so Editorial Studio shows active workflow out of the box
    insertTeardown.run(
      'mineral-extraction-draft',
      'MICRO_15MIN',
      gameIdByName.get('荒野矿工：地心掘金')!,
      '《荒野矿工：地心掘金》前 15 分钟体验草稿：挖矿题材如何嫁接搜打撤氧气博弈？',
      '把「深挖越深矿石越贵但氧气瓶只够回程」变成单局止盈止损博弈，比枪战搜打撤更适合泛休闲用户。',
      JSON.stringify({
        art: { score: 4, reason: '2D 地层剖面 + 像素矿石光效，成本极可控。' },
        mechanic: { score: 4, reason: '网格挖掘 + 氧气回程倒计时，原型清晰。' },
        ua: { score: 4, reason: '「挖到钻石氧气只剩 5 秒」具备强视觉悬念。' },
        depth: { score: 3, reason: '钻头升级线尚显线性，待补强局外词条。' },
      }),
      JSON.stringify([
        {
          key: 'first_15m',
          title: '前 15 分钟心流与卡点时间轴',
          md: '待补充：第 3 次下潜氧气耗尽时的激励视频触发点与钻头过热卡点实录。',
        },
        {
          key: 'core_loop',
          title: '核心玩法循环（Core Loop）',
          md: '下潜挖掘 → 背包负重与氧气双约束 → 返回地表变现升级钻头。',
        },
      ]),
      JSON.stringify(['搜打撤', '挖矿', '草稿待精修']),
      'DRAFT',
      null
    );

    // Seed 4 Periodic Ranking Reports (WEEKLY / MONTHLY / QUARTERLY / HALF_YEAR)
    const weeklyMetrics: ReportMetrics = {
      new_entry_ratio: 14.3,
      top10_concentration: 72.5,
      dual_board_overlap_pct: 36.0,
      dark_horse_count: 6,
      genre_shares: [
        { genre: '塔防', bestseller_pct: 26, popular_pct: 19, change_pct: 3.4 },
        { genre: 'Roguelike', bestseller_pct: 21, popular_pct: 18, change_pct: 4.8 },
        { genre: 'SLG', bestseller_pct: 19, popular_pct: 6, change_pct: -1.2 },
        { genre: '模拟经营', bestseller_pct: 13, popular_pct: 17, change_pct: 2.1 },
        { genre: '搜打撤', bestseller_pct: 11, popular_pct: 9, change_pct: 5.6 },
        { genre: '消除/解谜', bestseller_pct: 10, popular_pct: 31, change_pct: -0.9 },
      ],
      divergence_points: [
        { game_id: gameIdByName.get('向僵尸开炮')!, name: '向僵尸开炮', genre: '塔防', bestseller_rank: 2, popular_rank: 6, quadrant: '双榜头部' },
        { game_id: gameIdByName.get('背包乱斗Mini')!, name: '背包乱斗Mini', genre: 'Roguelike', bestseller_rank: 8, popular_rank: 4, quadrant: '双榜头部' },
        { game_id: gameIdByName.get('保卫向日葵')!, name: '保卫向日葵', genre: '塔防', bestseller_rank: 5, popular_rank: 10, quadrant: '双榜头部' },
        { game_id: gameIdByName.get('抓大鹅')!, name: '抓大鹅', genre: '消除', bestseller_rank: 115, popular_rank: 1, quadrant: '高流量/待深挖变现' },
        { game_id: gameIdByName.get('打螺丝大作战')!, name: '打螺丝大作战', genre: '益智解谜', bestseller_rank: 121, popular_rank: 2, quadrant: '高流量/待深挖变现' },
        { game_id: gameIdByName.get('夜班便利店物语')!, name: '夜班便利店物语', genre: '模拟经营', bestseller_rank: 118, popular_rank: 18, quadrant: '高流量/待深挖变现' },
        { game_id: gameIdByName.get('寻道大千')!, name: '寻道大千', genre: '放置RPG', bestseller_rank: 3, popular_rank: 93, quadrant: '高ARPU/核心洗量型' },
        { game_id: gameIdByName.get('三国：冰河时代')!, name: '三国：冰河时代', genre: 'SLG', bestseller_rank: 4, popular_rank: 88, quadrant: '高ARPU/核心洗量型' },
        { game_id: gameIdByName.get('口袋奇兵')!, name: '口袋奇兵', genre: 'SLG', bestseller_rank: 11, popular_rank: 96, quadrant: '高ARPU/核心洗量型' },
      ],
      dark_horses: [
        { game_id: gameIdByName.get('背包乱斗Mini')!, name: '背包乱斗Mini', genre: 'Roguelike', peak_rank: 8, board_type: 'bestseller', highlight: '单日跃升 +28 位，空间管理+混合变现跑通双榜前十', teardown_slug: 'backpack-brawl-mini-deep-dive' },
        { game_id: gameIdByName.get('暗区摸金小队')!, name: '暗区摸金小队', genre: '搜打撤', peak_rank: 19, board_type: 'bestseller', highlight: '30 日内首次入榜直冲畅销 #19，3 分钟极速撤离模型起量迅猛', teardown_slug: 'dark-zone-loot-squad-micro-15m' },
        { game_id: gameIdByName.get('废土列车长')!, name: '废土列车长', genre: '模拟经营', peak_rank: 16, board_type: 'bestseller', highlight: '3 日累计上升 +44 位，移动车厢经营+塔防微创新见效', teardown_slug: 'wasteland-train-conductor-micro-15m' },
        { game_id: gameIdByName.get('夜班便利店物语')!, name: '夜班便利店物语', genre: '模拟经营', peak_rank: 18, board_type: 'popular', highlight: '规则怪谈题材自然裂变，人气榜新晋第 18 名', teardown_slug: 'night-shift-convenience-micro-15m' },
      ],
    };

    const monthlyMetrics: ReportMetrics = {
      ...weeklyMetrics,
      new_entry_ratio: 19.5,
      top10_concentration: 74.0,
      dual_board_overlap_pct: 33.5,
      dark_horse_count: 14,
      genre_shares: [
        { genre: '塔防', bestseller_pct: 25, popular_pct: 18, change_pct: 2.6 },
        { genre: 'SLG', bestseller_pct: 22, popular_pct: 7, change_pct: -0.5 },
        { genre: 'Roguelike', bestseller_pct: 18, popular_pct: 16, change_pct: 3.9 },
        { genre: '放置RPG', bestseller_pct: 15, popular_pct: 9, change_pct: -2.4 },
        { genre: '模拟经营', bestseller_pct: 11, popular_pct: 18, change_pct: 1.5 },
        { genre: '搜打撤', bestseller_pct: 9, popular_pct: 8, change_pct: 4.2 },
      ],
    };

    const quarterlyMetrics: ReportMetrics = {
      ...weeklyMetrics,
      new_entry_ratio: 24.8,
      top10_concentration: 68.4,
      dual_board_overlap_pct: 38.2,
      dark_horse_count: 27,
      genre_shares: [
        { genre: '塔防', bestseller_pct: 27, popular_pct: 20, change_pct: 5.1 },
        { genre: 'Roguelike', bestseller_pct: 20, popular_pct: 17, change_pct: 6.4 },
        { genre: 'SLG', bestseller_pct: 20, popular_pct: 6, change_pct: -1.8 },
        { genre: '放置RPG', bestseller_pct: 13, popular_pct: 8, change_pct: -4.9 },
        { genre: '搜打撤', bestseller_pct: 11, popular_pct: 10, change_pct: 7.3 },
        { genre: '消除/解谜', bestseller_pct: 9, popular_pct: 39, change_pct: -1.1 },
      ],
    };

    const halfYearMetrics: ReportMetrics = {
      ...quarterlyMetrics,
      new_entry_ratio: 31.2,
      top10_concentration: 64.0,
      dual_board_overlap_pct: 41.0,
      dark_horse_count: 46,
    };

    insertReport.run(
      '2026-W49',
      'WEEKLY',
      '2026 第 49 周双榜交叉观察：「极速搜打撤」与「背包空间管理」双线破冰',
      '本周畅销榜与人气榜重合度升至 36.0%。混合变现新品在畅销 Top 30 中新增 4 个席位，纯开箱放置品类份额继续向「轻操作策略 + 空间/撤离博弈」迁移。',
      JSON.stringify(weeklyMetrics),
      JSON.stringify([
        teardownIdBySlug.get('backpack-brawl-mini-deep-dive'),
        teardownIdBySlug.get('dark-zone-loot-squad-micro-15m'),
        teardownIdBySlug.get('wasteland-train-conductor-micro-15m'),
        teardownIdBySlug.get('night-shift-convenience-micro-15m'),
      ]),
      `### 一、本周双榜核心异动结论\n本周微信小游戏市场呈现清晰的**「高互动微创新反攻纯数值挂机」**特征。畅销榜 Top 20 中，除《无尽冬日》《向僵尸开炮》《寻道大千》三座大山纹丝不动外，腰部排名出现剧烈换血：《背包乱斗Mini》借助新合成赛季单日飙升 28 位跃居第 8 名；竖屏极速搜打撤新游《暗区摸金小队》上线即破冰空降第 19 名。\n\n### 二、双榜背离信号拆解\n1. **高流量/待深挖变现阵营**：《抓大鹅》《打螺丝大作战》继续垄断人气榜前二，独立黑马《夜班便利店物语》凭借规则怪谈自然传播空降人气第 18 名，但三者畅销榜均在百名开外。这证明**「低买量强社交话题」在微信生态依然存在极高流量红利**，尤其适合 2–5 人微型独立团队切入。\n2. **高 ARPU/核心洗量型阵营**：《寻道大千》《三国：冰河时代》《口袋奇兵》畅销榜稳居前 11，但人气榜全部跌出前 80。其本质是依靠存量滚服大 R 与精准定向买量维持流水，新团队已完全不具备正面复刻的 ROI 窗口。\n\n### 三、给中小开发者的立项动作建议\n- **优先验证「单局 3 分钟高风险撤离」原型**：避开重度写实枪战，尝试将「摸金撤离」嫁接到挖矿、潜海、古墓或魔药采集等轻题材中。\n- **谨慎评估纯换皮背包塔防**：该细分买量 CPA 本周环比再涨 14%，若没有类似《废土列车长》那样一眼可见的题材与视角微创新，切勿盲目立项。`,
      'PUBLISHED',
      '2026-12-07 09:00:00'
    );

    insertReport.run(
      '2026-11',
      'MONTHLY',
      '2026 年 11 月微信小游戏双榜月报：混合变现全面接管中腰部，开箱数值疲劳显现',
      '11 月畅销榜 Top 100 中混合变现占比首次突破 48%，纯放置开箱品类环比收缩 2.4 个百分点；双人联机 LDlike 与移动基地模拟经营成为月度最稳增量引擎。',
      JSON.stringify(monthlyMetrics),
      JSON.stringify([
        teardownIdBySlug.get('protect-sunflower-micro-15m'),
        teardownIdBySlug.get('alloy-breakout-micro-15m'),
        teardownIdBySlug.get('swordsman-affix-build-micro-15m'),
      ]),
      `### 一、月度品类格局变迁\n回顾整个 11 月，榜单最显著的结构性变化是**「纯开箱挂机买量回收周期拉长」**。过去依靠 7 天回本的开箱修仙产品，在素材同质化后首日 ROI 普遍下滑 18%–25%；反观拥有局内策略决策的混合变现产品（如《保卫向日葵》《合金突围：零号撤离》），凭借更低的 CPI 与更高的 14 日留存稳定占据畅销中腰部。\n\n### 二、独立向轻包体产品的逆袭样本\n《大侠坛说：词条构筑》以不足 4MB 的极简水墨文字界面跑出畅销第 24 名，给中小团队提供了重要启示：在重美术 SLG 与 3D 买量内卷之外，**用高密度数值构筑服务精准垂类硬核玩家**，同样能构建出高利润率的稳态现金流模型。`,
      'PUBLISHED',
      '2026-12-01 10:00:00'
    );

    insertReport.run(
      '2026-Q4',
      'QUARTERLY',
      '2026 Q4 季度榜单变迁深度复盘：从「副玩法买量」迈向「真玩法微融合」',
      '2026 第四季度，传统「挂羊头卖狗肉」式副玩法买量因次留断崖被平台算法持续降权，以「背包+塔防」「搜打撤+单指」「怪谈+模拟经营」为代表的真玩法融合成为绝对主线。',
      JSON.stringify(quarterlyMetrics),
      JSON.stringify([
        teardownIdBySlug.get('zombie-cannon-deep-dive'),
        teardownIdBySlug.get('backpack-brawl-mini-deep-dive'),
        teardownIdBySlug.get('grab-the-goose-deep-dive'),
      ]),
      `### 一、季度宏观迁移：买量算法倒逼玩法回归\n2026 Q4 微信小游戏广告生态最大的变量在于流量分发更加看重**首日在线时长与 3 日留存信号**。单纯靠夸张副玩法把人骗进传统 SLG 的打法，次留普遍跌破 18%，导致系统起量困难；而《向僵尸开炮》《保卫向日葵》《背包乱斗Mini》这类「广告展示即核心玩法」的真融合产品，双榜重合度环比提升了 4.7 个百分点。\n\n### 二、四大高潜力原型生命周期评估\n1. **极速搜打撤（成长期早期）**：本季度畅销占比暴增 +7.3%，正处于「大厂尚未完全铺满、原型验证刚刚跑通」的黄金立项窗口。\n2. **空间背包合成（成熟期分化）**：纯原型红利见顶，必须叠加题材创新或双人异步社交。\n3. **物理拆解/3D 堆叠消除（稳态红海）**：极度依赖自然量与话题运营，适合轻量团队做快周转 IAA。\n4. **冰雪生存/古风城建 SLG（巨头寡头期）**：头部集中度超 80%，非百人团队与亿元买量预算不建议碰触。`,
      'PUBLISHED',
      '2026-12-05 12:00:00'
    );

    insertReport.run(
      '2026-H2',
      'HALF_YEAR',
      '2026 下半年（H2）微信小游戏结构性变迁半年报：混合变现与中小团队突围地图',
      '过去 6 个月，共有 46 款黑马产品完成跨梯队跃迁。半年报完整追踪了长青产品留存曲线、新原型淘汰率与中小团队最具胜率的 3 条突围路径。',
      JSON.stringify(halfYearMetrics),
      JSON.stringify([
        teardownIdBySlug.get('zombie-cannon-deep-dive'),
        teardownIdBySlug.get('backpack-brawl-mini-deep-dive'),
        teardownIdBySlug.get('grab-the-goose-deep-dive'),
        teardownIdBySlug.get('ghost-td-soul-awakening-micro-15m'),
      ]),
      `### 一、2026 H2 行业分水岭：从流量套利转向机制复利\n纵观 2026 年下半年微信小游戏双榜全量快照，Top 10 头部固化率虽然高达 64%，但第 11–50 名腰部区间在半年内完成了超过 31.2% 的新老更替。淘汰名单中 70% 为缺乏局内策略变化的纯数值换皮卡牌，而成功留存并跃迁的新面孔几乎全部具备以下两个特征之一：\n- **前 3 分钟极强直觉正反馈 + 中后期机制型词条深度**（代表：《背包乱斗Mini》《幽冥塔防》）。\n- **极致低美术成本 + 强社交讨论/情绪钩子**（代表：《夜班便利店物语》《大侠坛说》）。\n\n### 二、2027 H1 前瞻与止损红线\n建议中小研发团队在立项立项评审时强制过一遍「可复用度四维检核表」：若美术门槛低于 3 分且买量吸量度低于 4 分，除非团队已有成熟私域社群，否则果断止损切换原型。`,
      'PUBLISHED',
      '2026-12-06 20:00:00'
    );
  });

  runSeed();
}
