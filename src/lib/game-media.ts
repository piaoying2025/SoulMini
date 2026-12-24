import backpackBrawlImg from '../assets/images/screenshot_backpack_brawl_1796720554377.jpg';
import zombieCannonImg from '../assets/images/screenshot_zombie_cannon_1796720555263.jpg';
import grabGooseImg from '../assets/images/screenshot_grab_goose_1796720555302.jpg';
import darkZoneLootImg from '../assets/images/screenshot_dark_zone_loot_1796720556816.jpg';
import wastelandTrainImg from '../assets/images/screenshot_wasteland_train_1796720557347.jpg';
import nightConvenienceImg from '../assets/images/screenshot_night_convenience_1796720561424.jpg';
import hotpotOfficialImg from '../assets/images/screenshot_hotpot_official.jpg';
import sheepOfficialImg from '../assets/images/screenshot_sheep_official.jpg';
import xundaoOfficialImg from '../assets/images/screenshot_xundao_official.jpg';
import protectSunflowerOfficialImg from '../assets/images/screenshot_protect_sunflower_official.jpg';
import minionBrawlOfficialImg from '../assets/images/screenshot_minion_brawl_official.jpg';
import slackingCultivatorOfficialImg from '../assets/images/screenshot_slacking_cultivator_official.jpg';
import swordsmanRefImg from '../assets/images/screenshot_swordsman_ref.jpg';
import screwBattleRefImg from '../assets/images/screenshot_screw_battle_ref.jpg';
import rhythmDungeonRefImg from '../assets/images/screenshot_rhythm_dungeon_ref.jpg';
import paperBrideRefImg from '../assets/images/screenshot_paper_bride_ref.jpg';
import alloyBreakoutRefImg from '../assets/images/screenshot_alloy_breakout_ref.jpg';
import ghostTdRefImg from '../assets/images/screenshot_ghost_td_ref.jpg';
import starfleetMatchRefImg from '../assets/images/screenshot_starfleet_match_ref.jpg';
import blockMergeLordRefImg from '../assets/images/screenshot_block_merge_lord_ref.jpg';
import deepSeaSalvageRefImg from '../assets/images/screenshot_deep_sea_salvage_ref.jpg';
import fingertipBallsRefImg from '../assets/images/screenshot_fingertip_balls_ref.jpg';
import wildMinerRefImg from '../assets/images/screenshot_wild_miner_ref.jpg';
import type { LocaleCode } from './i18n-types';
import type { RankingReport } from './types';

export interface BilingualText {
  zh: string;
  en: string;
  ja?: string;
}

export interface ScreenshotAnnotation {
  id: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  label: BilingualText;
  detail: BilingualText;
}

export type SchematicKind =
  | 'backpack_td'
  | 'screw_puzzle'
  | 'coop_td'
  | 'rhythm_rogue'
  | 'ink_affix'
  | 'topdown_extract'
  | 'generic_loop';

export interface GameVisualAsset {
  key: string;
  gameName: string;
  slugs: string[];
  imageUrl?: string;
  schematicKind?: SchematicKind;
  accentColor: string;
  caption: BilingualText;
  subcaption: BilingualText;
  annotations: ScreenshotAnnotation[];
}

export function resolveVisualText(locale: LocaleCode, text: BilingualText): string {
  if (locale === 'zh-CN' || locale === 'zh-TW') return text.zh;
  if (locale === 'ja' && text.ja) return text.ja;
  return text.en;
}

export const GAME_VISUAL_ASSETS: GameVisualAsset[] = [
  {
    key: 'backpack_brawl',
    gameName: '背包乱斗Mini',
    slugs: ['backpack-brawl-mini-deep-dive'],
    imageUrl: backpackBrawlImg,
    accentColor: '#15803D',
    caption: {
      zh: '核心局内实机：上屏异步自动战 + 下屏 5×4 空间拼图与绿光羁绊连线',
      en: 'In-game capture: Top async auto-battle arena paired with a 5×4 spatial grid and emerald synergy links.',
      ja: '実機画面：上部オートバトルと下部5×4バックパック配置・緑色シナジーリンクの二段構成。',
    },
    subcaption: {
      zh: '实机机制观测 · 空间合成与单手竖屏整备热区',
      en: 'Observed Gameplay Capture · Spatial Merge & One-Handed Prep Zone',
      ja: '実機メカニズム観測 · 空間合成と片手編成UI',
    },
    annotations: [
      {
        id: '01',
        x: 34,
        y: 23,
        label: { zh: '18 秒异步自动战区', en: '18s Async Auto-Battle', ja: '18秒非同期オート戦' },
        detail: {
          zh: '战斗全自动结算并支持加速，把玩家注意力完全留给下方的格子排布决策。',
          en: 'Fully automated combat frees player attention for grid optimization below.',
          ja: '戦闘は完全自動処理され、プレイヤーの思考を下部の配置戦略に集中させる。',
        },
      },
      {
        id: '02',
        x: 49,
        y: 65,
        label: { zh: '邻接羁绊视觉化连线', en: 'Adjacency Synergy Beams', ja: '隣接シナジーの可視化' },
        detail: {
          zh: '短剑与磨刀石相邻即亮起高对比绿光连线，将隐性数值乘区转化为直觉反馈。',
          en: 'Bright emerald link beams turn hidden stat multipliers into instant spatial feedback.',
          ja: '隣接配置で緑色の光線が発生し、隠れた乗算バフを直感的な快感に変換する。',
        },
      },
      {
        id: '03',
        x: 18,
        y: 92,
        label: { zh: '拇指热区商店与刷新卡点', en: 'Thumb-Zone Shop & Reroll Gate', ja: '親指ゾーンのショップと広告導線' },
        detail: {
          zh: '商店/背包/开战按钮固定底栏，第 6 回合差金币时顺势弹出激励视频锁定道具。',
          en: 'Bottom bar anchors one-handed play and hosts the first rewarded-ad lock offer.',
          ja: '下部バーに操作を集約し、コイン不足時のリワード広告ロック導線へ自然に接続。',
        },
      },
    ],
  },
  {
    key: 'zombie_cannon',
    gameName: '向僵尸开炮',
    slugs: ['zombie-cannon-deep-dive'],
    imageUrl: zombieCannonImg,
    accentColor: '#1D4ED8',
    caption: {
      zh: '核心局内实机：防线火力倾泻、冰火双系清屏特效与底栏肉鸽三选一构筑',
      en: 'In-game capture: Fortified outpost defense with frost/flame beams sweeping hordes and 3-choice skill cards.',
      ja: '実機画面：防衛壁からの氷炎ビーム掃討と下部のローグライク3択スキル強化カード。',
    },
    subcaption: {
      zh: '实机机制观测 · 肉鸽割草视觉爽感与长线技能树卡点',
      en: 'Observed Gameplay Capture · Horde Clearing & Skill Card Loop',
      ja: '実機メカニズム観測 · 爽快無双とスキルビルド導線',
    },
    annotations: [
      {
        id: '01',
        x: 24,
        y: 35,
        label: { zh: '固定防线零走位负担', en: 'Fixed Wall Zero-Kiting', ja: '固定防壁で移動操作不要' },
        detail: {
          zh: '省去摇杆走位学习成本，单局聚焦防线血量与火力覆盖，极度适配碎片化通勤场景。',
          en: 'Eliminates virtual joystick friction so players focus purely on build synergy.',
          ja: '仮想スティック操作を廃し、スキル選択と火力強化のみに集中できる設計。',
        },
      },
      {
        id: '02',
        x: 68,
        y: 52,
        label: { zh: '冰火元素联动满屏清怪', en: 'Elemental Beam Synergy', ja: '氷・炎ビームの広範囲殲滅' },
        detail: {
          zh: '高对比蓝冰减速与赤红激光暴击叠加，天然构成高点击率（CTR）的买量解压素材画面。',
          en: 'High-contrast frost slow + crimson crit beams double as high-CTR UA ad hooks.',
          ja: '高コントラストな氷結と赤レーザーの同時殲滅がそのまま高CTRの広告素材になる。',
        },
      },
      {
        id: '03',
        x: 50,
        y: 86,
        label: { zh: '三选一技能卡与广告全收点位', en: '3-Choice Cards & Ad-All Gate', ja: '3択スキルカードと広告全獲得' },
        detail: {
          zh: '紫色核心词条出现时触发「看广告全部领取」高转化 IAA 点位，并衔接局外宝石养成。',
          en: 'Epic upgrade drops trigger high-conversion "Watch Ad to Claim All" monetization.',
          ja: 'エピック級スキル出現時に「広告視聴で全獲得」の高転換IAA導線を発火させる。',
        },
      },
    ],
  },
  {
    key: 'grab_goose',
    gameName: '抓大鹅',
    slugs: ['grab-the-goose-deep-dive'],
    imageUrl: grabGooseImg,
    accentColor: '#B45309',
    caption: {
      zh: '核心局内实机：3D 物理堆叠杂物碗、魔性大鹅 IP 反馈与 7 格消除槽',
      en: 'In-game capture: 3D physics object pile inside a bowl, cheeky goose mascot, and 7-slot matching tray.',
      ja: '実機画面：3D物理で山積みになった雑貨ボウル、象徴的なガチョウと下部7スロットトレイ。',
    },
    subcaption: {
      zh: '实机机制观测 · 社交裂变 IP 辨识度与 7 格高压 IAA 复活设计',
      en: 'Observed Gameplay Capture · Viral Mascot & 7-Slot IAA Pressure',
      ja: '実機メカニズム観測 · バイラルIPと7枠プレッシャー設計',
    },
    annotations: [
      {
        id: '01',
        x: 29,
        y: 24,
        label: { zh: '高记忆点魔性大鹅吉祥物', en: 'Iconic Mascot Hook', ja: '記憶に残るガチョウIP' },
        detail: {
          zh: '强反差搞笑形象叠加「地域抓鹅榜」，在微信好友群内形成极低成本自然分享裂变。',
          en: 'Quirky goose reactions + regional leaderboards drive low-CPA WeChat social sharing.',
          ja: 'コミカルな演出と地域ランキングがWeChat内の低コスト自然拡散を生む。',
        },
      },
      {
        id: '02',
        x: 52,
        y: 44,
        label: { zh: '物理抖动与遮挡层级焦虑', en: '3D Pile Physics & Occlusion', ja: '3D物理の山積み遮蔽ストレス' },
        detail: {
          zh: '日常物件（小黄鸭/白菜/闹钟）零认知门槛，底层遮挡迫使玩家高频使用「颠勺摇晃」。',
          en: 'Everyday 3D objects require zero tutorial while occlusion drives shake-bowl tool usage.',
          ja: '身近な3D小物で説明不要、下層の隠れが「ボウルを振る」アイテム利用を促す。',
        },
      },
      {
        id: '03',
        x: 50,
        y: 86,
        label: { zh: '7 格满槽高压激励视频卡点', en: '7-Slot Overflow IAA Gate', ja: '7スロット満杯の広告復活導線' },
        detail: {
          zh: '槽位占满 6/7 时的临门一脚心理张力，支撑起纯 IAA 产品日均 8–10 次激励视频观看。',
          en: '6/7 tray tension drives 8–10 rewarded ad views/DAU for undo, magnet, and revive.',
          ja: '残り1枠の緊迫感がやり直し・マグネット・復活リワード広告の高視聴回数を支える。',
        },
      },
    ],
  },
  {
    key: 'dark_zone_loot',
    gameName: '暗区摸金小队',
    slugs: ['dark-zone-loot-squad-micro-15m'],
    imageUrl: darkZoneLootImg,
    accentColor: '#15803D',
    caption: {
      zh: '核心局内实机：2.5D 俯视角极速摸金开箱、高对比绿色撤离圈与右下雷达',
      en: 'In-game capture: 2.5D top-down golden crate looting, high-visibility extraction beacon, and radar HUD.',
      ja: '実機画面：見下ろし2.5Dの金箱ルート、緑色脱出ビーコンと右下ミニマップHUD。',
    },
    subcaption: {
      zh: '实机机制观测 · 3 分钟压缩版「搜打撤」风险博弈画面',
      en: 'Observed Gameplay Capture · Compressed 3-Min Extraction Loop',
      ja: '実機メカニズム観測 · 3分完結型「脱出ルート」リスク設計',
    },
    annotations: [
      {
        id: '01',
        x: 58,
        y: 48,
        label: { zh: '金色高价值物资箱多巴胺锚点', en: 'Golden Loot Dopamine Anchor', ja: '金色クレートの報酬フック' },
        detail: {
          zh: '开箱瞬间强发光特效配合背包格数提示，前 60 秒即让玩家体验「出大金」爽点。',
          en: 'Bright golden crate reveal delivers a "jackpot loot" spike inside the first 60 seconds.',
          ja: '最初の60秒以内に「大当たりルート」の快感を視覚化する黄金クレート演出。',
        },
      },
      {
        id: '02',
        x: 24,
        y: 62,
        label: { zh: '25m 极速撤离点视觉牵引', en: '25m Extraction Zone Beacon', ja: '25m脱出ゾーンの視覚誘導' },
        detail: {
          zh: '将端游 30 分钟撤离压缩至 3 分钟内，始终在视野内给出撤离方向与贪心/撤退博弈。',
          en: 'Compresses 30-min PC extraction into 3 minutes with clear greedy-vs-safe tension.',
          ja: '30分のPC脱出戦を3分に圧縮し、欲張るか撤退するかの判断を画面内で完結。',
        },
      },
      {
        id: '03',
        x: 87,
        y: 84,
        label: { zh: '高可读性小地图红点预警', en: 'Readable Minimap Threat Radar', ja: '視認性の高い敵探知レーダー' },
        detail: {
          zh: '小地图直显敌人红点与绿色撤离口，显著降低休闲玩家在战术射击中的迷路挫败感。',
          en: 'Clear red enemy pips and green exit marker lower navigation friction for casual players.',
          ja: '敵の赤点と脱出地点を明示し、ライト層が迷うストレスを大幅に軽減。',
        },
      },
    ],
  },
  {
    key: 'wasteland_train',
    gameName: '废土列车长',
    slugs: ['wasteland-train-conductor-micro-15m'],
    imageUrl: wastelandTrainImg,
    accentColor: '#0369A1',
    caption: {
      zh: '核心局内实机：雪原移动列车火炉车厢、动态运煤小人与车顶冰火防御炮台',
      en: 'In-game capture: Moving snowfield survival train with central furnace, worker haulers, and dual turrets.',
      ja: '実機画面：雪原を走る装甲列車、中央の暖房炉車両・労働者と屋根上タレット防衛。',
    },
    subcaption: {
      zh: '实机机制观测 · 「无尽冬日」火炉经营装上移动列车的微创新形态',
      en: 'Observed Gameplay Capture · Mobile Furnace Base + Turret Defense',
      ja: '実機メカニズム観測 · 移動基地経営×タレット防衛の融合',
    },
    annotations: [
      {
        id: '01',
        x: 49,
        y: 52,
        label: { zh: '暖色火炉核心 vs 冰蓝雪原对比', en: 'Warm Furnace vs. Icy Tundra', ja: '暖色炉心と氷原の強い対比' },
        detail: {
          zh: '沿用已验证的冰雪求生暖冷强反差配色，将静态营地火炉重构为线性扩张的列车车厢。',
          en: 'Adapts proven warm-vs-cold survival visual contrast into linear modular train cars.',
          ja: '実績ある寒冷サバイバル配色を、横展開しやすい列車車両レイアウトへ再構築。',
        },
      },
      {
        id: '02',
        x: 71,
        y: 35,
        label: { zh: '冰/火双炮台行进间塔防', en: 'On-Rails Frost & Flame Turrets', ja: '走行中の氷・炎タレット防衛' },
        detail: {
          zh: '经营车厢同时叠加即时塔防波次，让前期 15 分钟节奏比纯 SLG 更有操作参与感。',
          en: 'Active turret defense overlays base management to boost first-15-minute engagement.',
          ja: '経営にリアルタイム防衛波を重ねることで、序盤15分の手触りを強化。',
        },
      },
      {
        id: '03',
        x: 84,
        y: 92,
        label: { zh: '车体修复与技能短循环按钮', en: 'Repair & Overdrive Action Bar', ja: '修理・火力ブーストの即時操作' },
        detail: {
          zh: '波次高压期触发车体修复与弹药补给需求，自然衔接 6 元车厢解锁与广告加速卡点。',
          en: 'Wave spikes drive repair/ammo urgency, feeding starter car packs and ad boosts.',
          ja: 'ウェーブ圧力が修理・補給ニーズを生み、初期課金車両や広告ブーストへ接続。',
        },
      },
    ],
  },
  {
    key: 'night_convenience',
    gameName: '夜班便利店物语',
    slugs: ['night-shift-convenience-micro-15m'],
    imageUrl: nightConvenienceImg,
    accentColor: '#4338CA',
    caption: {
      zh: '核心局内实机：凌晨 01:30 便利店温暖货架、窗外雨夜黑影访客与墙面规则便签',
      en: 'In-game capture: 01:30 AM lit convenience store shelves, silhouetted rainy-night visitor, and wall rules sheet.',
      ja: '実機画面：深夜01:30の温かい店内棚、雨の外に佇む影の来訪者と壁面のルール表。',
    },
    subcaption: {
      zh: '实机机制观测 · 治愈经营外壳叠加「规则怪谈」反差感',
      en: 'Observed Gameplay Capture · Cozy Sim Shell + Urban Legend Rules',
      ja: '実機メカニズム観測 · 癒やし経営×都市伝説ルールのギャップ',
    },
    annotations: [
      {
        id: '01',
        x: 11,
        y: 48,
        label: { zh: '门外雨夜黑影制造悬念钩子', en: 'Rainy Silhouette Tension Hook', ja: '雨夜の影によるサスペンス演出' },
        detail: {
          zh: '室内温暖荧光与门外阴郁雨夜形成强烈情绪反差，单张截图即具备极强短视频剧情讨论度。',
          en: 'Warm interior vs. eerie rain silhouette creates instant short-video storytelling hooks.',
          ja: '明るい店内と外の不気味な影の対比が、ショート動画で話題化しやすい絵作りになる。',
        },
      },
      {
        id: '02',
        x: 89,
        y: 38,
        label: { zh: '墙面「值班规则表」核心判定机制', en: 'Wall Rules Sheet Core Mechanic', ja: '壁の「夜勤ルール表」判定ギミック' },
        detail: {
          zh: '将普通收银模拟升级为「对照规则辨别异常顾客」的微推理选择，显著拉高次日留存。',
          en: 'Upgrades standard shop sim into rule-checking anomaly detection, lifting D1 retention.',
          ja: '通常のレジ経営を「ルール照合による異常客判定」へ昇華し、翌日継続率を押し上げる。',
        },
      },
      {
        id: '03',
        x: 50,
        y: 60,
        label: { zh: '低成本 2D 等距货架复用架构', en: 'Lean 2D Isometric Shelf Grid', ja: '低コストな2Dアイソメトリック構造' },
        detail: {
          zh: '单场景固定视角搭配轻量化货架贴图替换，2–3 人独立团队 6 周内即可跑通 MVP。',
          en: 'Single fixed isometric room with swappable shelf sprites allows a 2–3 person MVP in 6 weeks.',
          ja: '固定1画面＋棚アセット差し替え構成により、2〜3名チームでも6週間でMVP構築可能。',
        },
      },
    ],
  },
  // Secondary teardowns: domain-crafted editorial gameplay schematics (zero broken images / zero placeholders)
  {
    key: 'protect_sunflower',
    gameName: '保卫向日葵',
    slugs: ['protect-sunflower-micro-15m'],
    imageUrl: protectSunflowerOfficialImg,
    schematicKind: 'backpack_td',
    accentColor: '#15803D',
    caption: {
      zh: '竖版塔防实机这一帧：左上角显示 150/500、11/11、0/2 三行计数，中央防线出现 4/4 目标与绿色范围光效，底部为发射位。下方背包合成格与“密语加身 曜光启程”宣传语已在 4:3 裁切外。',
      en: 'This vertical tower-defense frame shows 150/500, 11/11, and 0/2 counters at top left, a 4/4 target with green range aura along the lane, and the bottom shooter. The lower backpack merge grid and promo slogan sit outside the 4:3 crop.',
      ja: 'この縦画面タワーディフェンスのフレームでは、左上に150/500・11/11・0/2の数値、中央レーンに4/4目標と緑色の範囲光、下部に発射台が見える。下段のバックパック合成枠と宣伝コピーは4:3トリミングの外。',
    },
    subcaption: {
      zh: '图源：Apple App Store《保卫向日葵》商品截图“密语加身 曜光启程”（开发者：Hainan Youye Technology Co., Ltd，版本更新 2026-12-10），按 4:3 裁切保留竖版塔防 HUD。iOS，非前 15 分钟实录。',
      en: 'Source: Apple App Store screenshot “密语加身 曜光启程” for 保卫向日葵 (developer: Hainan Youye Technology Co., Ltd, updated 2026-12-10), 4:3-cropped to the vertical TD HUD. iOS; not first-15-minute footage.',
      ja: '出典：App Store『保卫向日葵』ストア画像「密语加身 曜光启程」（開発：Hainan Youye Technology Co., Ltd、更新 2026-12-10）を縦型TD HUDに4:3トリミング。iOS。冒頭15分の実録ではない。',
    },
    annotations: [
      {
        id: '01',
        x: 16,
        y: 16,
        label: { zh: '左上三行竖版 HUD', en: 'Top-left 3-row HUD', ja: '左上3段HUD' },
        detail: {
          zh: '依次标出 150/500、11/11 与 0/2 计数；单帧截图不能说明各项数值的消耗与恢复规则。',
          en: 'Displays 150/500, 11/11, and 0/2 counters; a single frame does not explain how each resource replenishes.',
          ja: '150/500・11/11・0/2を表示。静止画1枚では各リソースの消費・回復規則までは分からない。',
        },
      },
      {
        id: '02',
        x: 50,
        y: 44,
        label: { zh: '竖版防线攻防区', en: 'Vertical lane combat zone', ja: '縦レーン攻防エリア' },
        detail: {
          zh: '通道中央出现 4/4 标记目标与绿色范围光效，单帧看不到波次前后推进变化。',
          en: 'A 4/4 marked target and green range aura appear mid-lane; wave progression before and after is not shown.',
          ja: 'レーン中央に4/4表示の目標と緑色の範囲効果が出ている。ウェーブ前後の推移は写っていない。',
        },
      },
      {
        id: '03',
        x: 50,
        y: 91,
        label: { zh: '底部防线发射位', en: 'Bottom lane defender', ja: '下部発射ポジション' },
        detail: {
          zh: '防线最下方为朝上攻击的发射位；拆解提及的下方植物背包格位于本次 4:3 裁切之外。',
          en: 'The bottom defender fires upward along the lane; the lower plant backpack grid lies outside this 4:3 crop.',
          ja: '最下部から上向きに攻撃する配置。下方の植物バックパック枠はこの4:3トリミング外。',
        },
      },
    ],
  },
  {
    key: 'screw_battle',
    gameName: '打螺丝大作战',
    slugs: ['screw-battle-micro-15m'],
    imageUrl: screwBattleRefImg,
    schematicKind: 'screw_puzzle',
    accentColor: '#B45309',
    caption: {
      zh: '同类拧螺丝小游戏实机参考（原作/同类玩法参考）：多孔木板表面通过十字金属螺丝固定多层彩色交叉板条，需按压叠顺序依次拧下螺丝使板条脱落。',
      en: 'Similar unscrew puzzle gameplay reference: Phillips-head screws pin multi-layer colored wooden bars onto a perforated board; removing screws in overlap order drops the bars.',
      ja: '同類ネジ外しミニゲーム実機参考（原作/同類システム参考）：穴あき木板に十字ネジで多層のカラー板が固定され、重なり順に外して落下させる。',
    },
    subcaption: {
      zh: '同类拧螺丝小游戏实机参考（原作/同类玩法参考）· 图源：TapTap《打螺丝模拟器》（https://www.taptap.cn/app/754853），按 4:3 裁切核心拆板盘面；非《打螺丝大作战》官方实机，非前 15 分钟实录。',
      en: 'Similar unscrew puzzle reference (source: TapTap 打螺丝模拟器, https://www.taptap.cn/app/754853), 4:3-cropped to the board. Not official footage of 打螺丝大作战; not first-15-minute footage.',
      ja: '同類ネジ外し実機参考（原作/同類システム参考）· 出典：TapTap『打螺丝模拟器』（https://www.taptap.cn/app/754853）盤面4:3トリミング。『打螺丝大作战』公式実機ではなく、冒頭15分の実録でもない。',
    },
    annotations: [
      {
        id: '01',
        x: 50,
        y: 34,
        label: { zh: '顶部圆盘枢纽螺丝', en: 'Center-hub anchor screw', ja: '中央円盤の要ネジ' },
        detail: {
          zh: '固定多根斜向交叉木条的中心螺丝，拆解顺序受周边板条压叠制约。',
          en: 'Pins multiple diagonal bars together; removal sequence depends on overlapping layers.',
          ja: '複数の斜め木板を留める中心ネジで、周囲の重なり順により外せる順番が決まる。',
        },
      },
      {
        id: '02',
        x: 72,
        y: 42,
        label: { zh: '多层彩色交叉板条', en: 'Layered colored wooden bars', ja: '多層のカラー交差板' },
        detail: {
          zh: '黄、橙、绿、蓝、紫板条在木板下层互相压叠；孔位颜色收纳盒位于顶部裁切之外。',
          en: 'Yellow, orange, green, blue, and purple bars overlap underneath; top color boxes sit outside this crop.',
          ja: '黄・橙・緑・青・紫の板が重なり合う。上部のカラー収納ボックスはこのトリミング外。',
        },
      },
      {
        id: '03',
        x: 50,
        y: 65,
        label: { zh: '下方双颗垂直螺丝', en: 'Lower vertical screw pair', ja: '下部縦並びのペアネジ' },
        detail: {
          zh: '上下成对锁住底部多条交叉彩板，底部道具栏位于本次 4:3 裁切之外。',
          en: 'Vertical pair securing lower bars; bottom power-up dock lies outside this 4:3 crop.',
          ja: '下側の複数板を上下で固定するネジ。下部のアイテム欄は4:3トリミング外。',
        },
      },
    ],
  },
  {
    key: 'ghost_td',
    gameName: '幽冥塔防：魂器觉醒',
    slugs: ['ghost-td-soul-awakening-micro-15m'],
    imageUrl: ghostTdRefImg,
    schematicKind: 'coop_td',
    accentColor: '#4338CA',
    caption: {
      zh: '原作《Lucky Defense!》双人合作 LDlike 实机参考（原作/同类玩法参考）：上下分屏共享外圈绿色怪物赛道，左侧推进怪潮弹出 1095.6K 伤害数字，下屏单位向赛道发射光束，右上角为 Hunt 入口。',
      en: 'Original Lucky Defense! 2P co-op LDlike reference: split-screen boards share a perimeter track with green mobs streaming down the left lane (1095.6K damage popups), lower hero firing a beam, and Hunt icon at top right.',
      ja: '原作『Lucky Defense!』2人協力LDlike実機参考（原作/同類システム参考）：上下2人の陣地が外周レーンを共有し、左道を進む敵に1095.6Kダメージ表示、下陣地からの光線攻撃と右上のHunt入口が見える。',
    },
    subcaption: {
      zh: '原作《Lucky Defense!》实机参考（原作/同类玩法参考）· 图源：Apple App Store《Lucky Defense!》（Crater Co., Ltd.，id6482291732，更新 2026-12-19），按 4:3 裁切去除底部宣传标语；非《幽冥塔防：魂器觉醒》官方实机，非前 15 分钟实录。',
      en: 'Original Lucky Defense! reference (source: Apple App Store, Crater Co., Ltd., id6482291732, updated 2026-12-19), 4:3-cropped to remove the bottom slogan. Not official footage of 幽冥塔防：魂器觉醒; not first-15-minute footage.',
      ja: '原作『Lucky Defense!』実機参考（原作/同類システム参考）· 出典：App Store（Crater Co., Ltd.、id6482291732、更新 2026-12-19）下部コピー除外で4:3トリミング。『幽冥塔防：魂器觉醒』公式実機ではなく、冒頭15分の実録でもない。',
    },
    annotations: [
      {
        id: '01',
        x: 6,
        y: 40,
        label: { zh: '左侧共享外圈怪物赛道', en: 'Shared left perimeter lane', ja: '左側の共有外周レーン' },
        detail: {
          zh: '绿色敌群沿外周左道推进，上下两名玩家共同承担清怪压力与怪物上限。',
          en: 'Green mobs travel the shared outer lane while both players contribute firepower.',
          ja: '緑色の敵が共有の外周レーンを進み、上下2人のプレイヤーが共同で迎え撃つ。',
        },
      },
      {
        id: '02',
        x: 59,
        y: 76,
        label: { zh: '下屏核心单位与光束攻击', en: 'Lower board hero beam', ja: '下陣地の主力ユニットと光線' },
        detail: {
          zh: '下方阵地单位朝左侧怪潮发射直线激光；上方玩家阵地同步输出并显示 1095.6K 伤害数字。',
          en: 'A unit on the lower board beams the left wave while the upper board fires in tandem.',
          ja: '下陣地のユニットが左側の敵群へ直線光線を放ち、上陣地と同時に火力を集中する。',
        },
      },
      {
        id: '03',
        x: 88,
        y: 13,
        label: { zh: '右上角 Hunt 入口', en: 'Top-right Hunt trigger', ja: '右上のHuntボタン' },
        detail: {
          zh: '右上角标有 Hunt 图标入口；具体精英悬赏消耗与奖励规则不在本单帧画面内。',
          en: 'Hunt button sits in the upper-right corner; reward/cost rules are not shown in this single frame.',
          ja: '右上にHuntアイコンがある。消費条件や報酬の詳細は静止画1枚では分からない。',
        },
      },
    ],
  },
  {
    key: 'rhythm_dungeon',
    gameName: '节奏地牢：节拍斩',
    slugs: ['rhythm-dungeon-micro-15m'],
    imageUrl: rhythmDungeonRefImg,
    schematicKind: 'rhythm_rogue',
    accentColor: '#BE123C',
    caption: {
      zh: '原作《节奏地牢 / Crypt of the NecroDancer》实机参考（原作/同类玩法参考）：棋盘格地牢内角色与红龙等怪物同屏对峙，底部双侧青绿色节拍条向中央跳动红心汇聚。',
      en: 'Original Crypt of the NecroDancer gameplay reference: grid-based dungeon room with red dragon and enemies while dual teal beat bars converge on the center heart.',
      ja: '原作『Crypt of the NecroDancer』実機参考（原作/同類システム参考）：マス目状ダンジョンでレッドドラゴン等と対峙し、下部両側の拍子バーが中央の心臓へ集まる。',
    },
    subcaption: {
      zh: '原作《节奏地牢 / Crypt of the NecroDancer》实机参考（原作/同类玩法参考）· 图源：Steam 商店页（Brace Yourself Games，https://steamcommunity.com/app/247080），按 4:3 居中裁切；非《节奏地牢：节拍斩》官方实机，非前 15 分钟实录。',
      en: 'Original Crypt of the NecroDancer reference (source: Steam Store, Brace Yourself Games, https://steamcommunity.com/app/247080), center 4:3 crop. Not official footage of 节奏地牢：节拍斩; not first-15-minute footage.',
      ja: '原作『Crypt of the NecroDancer』実機参考（原作/同類システム参考）· 出典：Steamストア（Brace Yourself Games、https://steamcommunity.com/app/247080）中央4:3トリミング。『节奏地牢：节拍斩』公式実機ではなく、冒頭15分の実録でもない。',
    },
    annotations: [
      {
        id: '01',
        x: 36,
        y: 30,
        label: { zh: '棋盘格地牢战斗区', en: 'Grid dungeon combat room', ja: 'マス目ダンジョン戦闘エリア' },
        detail: {
          zh: '红龙与主角处于明暗相间的方格地牢内，每次移动与挥砍均需对齐节拍回合。',
          en: 'Red dragon and hero stand on checkerboard tiles where movement and attacks lock to the beat.',
          ja: '明暗のマス目上でレッドドラゴンと主人公が対峙し、全行動がビートに同期する。',
        },
      },
      {
        id: '02',
        x: 50,
        y: 88,
        label: { zh: '底部双侧节拍轨与红心', en: 'Dual beat bars & heart', ja: '下部拍子バーと中央ハート' },
        detail: {
          zh: '左右青绿色节拍条向中央跳动红心汇聚，作为玩家踩点操作的视觉节拍器。',
          en: 'Left and right teal markers converge onto the central pulsing heart as the timing cue.',
          ja: '左右から中央の脈打つハートへ向かうマーカーが入力タイミングを示す。',
        },
      },
      {
        id: '03',
        x: 84,
        y: 6,
        label: { zh: '右上角生命红心栏', en: 'Top-right HP hearts', ja: '右上のHPハート欄' },
        detail: {
          zh: '右上角显示红心血量，与左上角 BODY/HEAD/FEET/TORCH 装备槽分列顶部。',
          en: 'Displays remaining HP hearts opposite the BODY/HEAD/FEET/TORCH gear slots at top left.',
          ja: '右上のハート体力と左上のBODY/HEAD/FEET/TORCH装備枠が上端に並ぶ。',
        },
      },
    ],
  },
  {
    key: 'swordsman_affix',
    gameName: '大侠坛说：词条构筑',
    slugs: ['swordsman-affix-build-micro-15m'],
    imageUrl: swordsmanRefImg,
    schematicKind: 'ink_affix',
    accentColor: '#0F172A',
    caption: {
      zh: '《大侠坛说》同名武侠 MMO 画面参考（原作/同类玩法参考）：2.5D 俯视角多人武侠混战，画面可见“无名步法”光环、右上“长城以南”小地图与右下弧形技能轮盘。',
      en: 'Namesake martial arts MMO reference (大侠坛说): 2.5D top-down multiplayer melee showing “无名步法” aura, top-right “长城以南” minimap, and bottom-right skill wheel.',
      ja: '同名武侠MMO『大侠坛说』画面参考（原作/同類システム参考）：2.5D見下ろし型の乱戦画面に「无名步法」オーラ、右上の「长城以南」ミニマップと扇形スキル輪盤が映る。',
    },
    subcaption: {
      zh: '《大侠坛说》同名武侠 MMO 画面参考（原作/同类玩法参考）· 图源：TapTap《大侠坛说》（https://www.taptap.cn/app/770126），按 4:3 裁切；非《大侠坛说：词条构筑》官方实机，非前 15 分钟实录。',
      en: 'Namesake martial MMO reference (source: TapTap 大侠坛说, https://www.taptap.cn/app/770126), 4:3-cropped. Not official footage of 大侠坛说：词条构筑; not first-15-minute footage.',
      ja: '『大侠坛说』同名武侠MMO画面参考（原作/同類システム参考）· 出典：TapTap『大侠坛说』（https://www.taptap.cn/app/770126）4:3トリミング。『大侠坛说：词条构筑』公式実機ではなく、冒頭15分の実録でもない。',
    },
    annotations: [
      {
        id: '01',
        x: 18,
        y: 56,
        label: { zh: '俯视角多人混战与招式光环', en: 'Top-down melee & skill auras', ja: '見下ろし乱戦と技オーラ' },
        detail: {
          zh: '可见角色“无名步法”及黄/青色技能范围圈；水墨文字词条三选一面板不在本参考图中。',
          en: 'Shows “无名步法” and yellow/cyan combat auras; the 3-choice text affix panel is not in this reference frame.',
          ja: '「无名步法」や黄・青の範囲オーラが見える。テキスト3択の詞条画面はこの参考図にはない。',
        },
      },
      {
        id: '02',
        x: 76,
        y: 16,
        label: { zh: '顶部系统菜单与小地图', en: 'Top menu & minimap', ja: '上部メニューとミニマップ' },
        detail: {
          zh: '右上排布武馆、排行榜、挂机、武学、门派图标，并标出“长城以南”与战力 525,566。',
          en: 'Upper-right bar hosts guild, rank, idle, martial arts, and sect tabs beside the “长城以南” minimap.',
          ja: '右上に武館・ランキング・放置・武学・門派のアイコンと「长城以南」ミニマップが並ぶ。',
        },
      },
      {
        id: '03',
        x: 84,
        y: 82,
        label: { zh: '右下角技能与打坐轮盘', en: 'Bottom-right skill wheel', ja: '右下スキル輪盤' },
        detail: {
          zh: '右下为扇形排布的技能按键与普攻操作区。',
          en: 'Arc of martial skill buttons surrounding the primary attack trigger.',
          ja: '通常攻撃キーを囲むように扇形の武学スキルボタンが配置されている。',
        },
      },
    ],
  },
  {
    key: 'alloy_breakout',
    gameName: '合金突围：零号撤离',
    slugs: ['alloy-breakout-micro-15m'],
    imageUrl: alloyBreakoutRefImg,
    schematicKind: 'topdown_extract',
    accentColor: '#1D4ED8',
    caption: {
      zh: '《零号撤离》2.5D 搜打撤实机参考（原作/同类玩法参考）：中央为“南门军方前沿防线·停机坪”与 10 秒带货撤离提示，底部列出 Vector 13/∞ 与“零损耗隔离区”，右侧排布战术与开火键。',
      en: '2.5D extraction reference (零号撤离): center helipad extraction zone with 10s exfil prompt, bottom Vector 13/∞ and zero-loss zone bar, and right tactical buttons.',
      ja: '『零号撤离』2.5D脱出シューター実機参考（原作/同類システム参考）：中央に「南门军方前沿防线·停机坪」と10秒脱出案内、下部にVector 13/∞と無損失隔離区、右に戦術キーが並ぶ。',
    },
    subcaption: {
      zh: '《零号撤离》2.5D 搜打撤实机参考（原作/同类玩法参考）· 图源：TapTap《零号撤离》（https://www.taptap.cn/app/1131901），按 4:3 裁切；非《合金突围：零号撤离》官方实机，非前 15 分钟实录。',
      en: '2.5D extraction shooter reference (source: TapTap 零号撤离, https://www.taptap.cn/app/1131901), 4:3-cropped. Not official footage of 合金突围：零号撤离; not first-15-minute footage.',
      ja: '『零号撤离』2.5D脱出実機参考（原作/同類システム参考）· 出典：TapTap『零号撤离』（https://www.taptap.cn/app/1131901）4:3トリミング。『合金突围：零号撤离』公式実機ではなく、冒頭15分の実録でもない。',
    },
    annotations: [
      {
        id: '01',
        x: 34,
        y: 52,
        label: { zh: '停机坪撤离点与 2.5D 角色', en: 'Helipad exfil & 2.5D unit', ja: 'ヘリポート脱出地点' },
        detail: {
          zh: '标注“南门军方前沿防线·停机坪”及“点击触发 10s 随时带货撤离”，突出搜打撤核心决策点。',
          en: 'Marks “南门军方前沿防线·停机坪” and “点击触发 10s 随时带货撤离” extraction trigger.',
          ja: '「南门军方前沿防线·停机坪」と10秒脱出トリガーが中央の判断軸になっている。',
        },
      },
      {
        id: '02',
        x: 38,
        y: 86,
        label: { zh: '底部枪械与零损耗提示栏', en: 'Weapon & zero-loss dock', ja: '下部武器・無損失バー' },
        detail: {
          zh: '显示 Vector 13/∞、T3 标记、“零损耗隔离区”及 4 格武器切换按钮。',
          en: 'Shows Vector 13/∞, T3 tag, “零损耗隔离区”, and 4 weapon quick-switch tabs.',
          ja: 'Vector 13/∞・T3表示・「零损耗隔离区」と4枠の武器切替タブを配置。',
        },
      },
      {
        id: '03',
        x: 74,
        y: 62,
        label: { zh: '右侧战术操作与波次 HUD', en: 'Right tactical keys & wave HUD', ja: '右側の戦術キーとウェーブHUD' },
        detail: {
          zh: '右侧集中挥刀/换弹/医疗/打针/手雷按键，顶部显示“第1波·剩余丧尸4·击杀4·炮塔1/2”。',
          en: 'Right cluster holds melee, reload, med, stim, and grenade keys under the wave counter.',
          ja: '右側に近接・リロード・回復・注射・手榴弾ボタン、上部に第1波の残敵・タレット数が出る。',
        },
      },
    ],
  },
  {
    key: 'whiteout_survival',
    gameName: '无尽冬日',
    slugs: ['whiteout-survival-micro-15m'],
    imageUrl: 'https://wjdrgl-static.centurygames.cn/wp-content/uploads/2024/08/%E5%A4%A7%E7%86%94%E7%82%89-1.png',
    accentColor: '#0369A1',
    caption: {
      zh: '22 级大熔炉界面：在同一面板读取能量状态与耗煤，选择是否开启最大功率。',
      en: 'Level 22 furnace: Read the energy status and coal use in the same panel before switching on maximum power.',
      ja: 'レベル22の大溶鉱炉：エネルギーと石炭消費を同じ画面で見比べ、最大出力のオン・オフを判断する。',
    },
    subcaption: {
      zh: '图源：《无尽冬日》官方 Wiki 玩家攻略，供稿：说不要没说停（2024-08-21）；平台未标注，非前 15 分钟实录。',
      en: 'Source: Official Century Games Wiki player guide, contributed by 说不要没说停 (2024-08-21). Platform unspecified; not first-15-minute footage.',
      ja: '出典：Century Games公式Wikiのプレイヤーガイド、投稿者：说不要没说停（2024-08-21）。機種不明、冒頭15分の実録ではない。',
    },
    annotations: [
      {
        id: '01',
        x: 28,
        y: 71,
        label: { zh: '能量指针', en: 'Energy gauge', ja: 'エネルギーメーター' },
        detail: {
          zh: '用指针读能量状态，再与右侧的每分钟耗煤对照。单张图不能说明指针随时间如何变化。',
          en: 'Read the energy gauge alongside the coal cost per minute. A single frame does not show how the needle moves over time.',
          ja: 'メーターを右側の毎分消費量と見比べる。静止画だけでは針の時間変化は分からない。',
        },
      },
      {
        id: '02',
        x: 75,
        y: 48,
        label: { zh: '此画面耗煤 −38／分钟', en: 'Coal: −38/min in this frame', ja: 'この画面の石炭消費：毎分−38' },
        detail: {
          zh: '负数表示当前煤炭消耗，不是所有熔炉等级或功率的固定费率。',
          en: 'The negative number shows coal use for the pictured state, not a fixed rate for every level or setting.',
          ja: '負の数は撮影時の石炭消費であり、すべてのレベルや出力に共通する値ではない。',
        },
      },
      {
        id: '03',
        x: 78,
        y: 93,
        label: { zh: '最大功率开关', en: 'Maximum power toggle', ja: '最大出力スイッチ' },
        detail: {
          zh: '直接切换运行模式。操作前可先看耗煤，切换后的实际耗煤和升温需实机确认。',
          en: 'This control switches operating mode. Check coal use before toggling; the actual change in coal and heat needs gameplay verification.',
          ja: '運転モードを切り替える。操作前に石炭消費を確認し、切り替え後の消費や温度の変化は実機で検証する。',
        },
      },
    ],
  },
  {
    key: 'sheep_planet',
    gameName: '羊了个羊：星球',
    slugs: ['teardown-mxr727it-sm5eu'],
    imageUrl:
      'https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/ce/ac/9b/ceac9bf8-82a1-69dd-1f21-70df62c2e380/dcae26cb-2e1d-48a1-bc45-3266dbb1e894_5.5_U82f1_U5bf8_U663e_U793a_U5c4f03.jpg/900x1600bb.jpg',
    accentColor: '#B45309',
    caption: {
      zh: '主页这一帧：顶部是今日挑战计数，中央卡片写着广东第 1 名，左侧有「俺de小星球」。',
      en: 'This home frame shows the daily-challenge line, a Guangdong rank-1 card, and the “俺de小星球” entry.',
      ja: 'このホーム画面には、今日の挑戦、広東1位のカード、左側の「俺de小星球」入口が見える。',
    },
    subcaption: {
      zh: '图源：Apple App Store《羊了个羊：星球》商品截图（开发者：北京简游科技 Beijing Jianyou Technology Co., Ltd.，版本更新 2026-02-10）。iOS，非前 15 分钟实录。',
      en: 'Source: Apple App Store screenshot for 羊了个羊：星球 (developer: Beijing Jianyou Technology Co., Ltd., version updated 2026-02-10). iOS; not first-15-minute footage.',
      ja: '出典：App Store『羊了个羊：星球』のストア画像（開発：北京简游科技 Beijing Jianyou Technology Co., Ltd.、バージョン更新 2026-02-10）。iOS。冒頭15分の実録ではない。',
    },
    annotations: [
      {
        id: '01',
        x: 50,
        y: 8,
        label: { zh: '今日挑战计数', en: 'Daily challenge line', ja: '今日の挑戦' },
        detail: {
          zh: '顶部写着今日挑战和通关。单张图不能说明每日是否重置，也看不到牌局本身。',
          en: 'The top line is the daily challenge and clears. One frame does not show a midnight reset or the tile board.',
          ja: '上部は今日の挑戦とクリア数。この1枚では、毎日リセットするかも牌面そのものも分からない。',
        },
      },
      {
        id: '02',
        x: 50,
        y: 74,
        label: { zh: '广东第 1 名', en: 'Guangdong, rank 1', ja: '広東1位' },
        detail: {
          zh: '卡片写着第 1 名和广东。这是该画面的排名展示，不是省队规则说明。',
          en: 'The card shows rank 1 and Guangdong. It is the ranking on this screen, not a rules explanation.',
          ja: 'カードには1位と広東とある。この画面の順位表示であり、省チームの規則説明ではない。',
        },
      },
      {
        id: '03',
        x: 14,
        y: 55,
        label: { zh: '俺de小星球', en: '俺de小星球 entry', ja: '「俺de小星球」入口' },
        detail: {
          zh: '左侧入口写着「俺de小星球」。点进去之后的关卡不在这一帧里。',
          en: 'The left entry is labeled 俺de小星球. The stage behind that button is not in this frame.',
          ja: '左側の入口に「俺de小星球」とある。入ったあとの面はこの画面にはない。',
        },
      },
    ],
  },
  {
    key: 'salted_fish_king',
    gameName: '咸鱼之王',
    slugs: ['salted-fish-king-micro-15m'],
    imageUrl:
      'https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/30/ca/b7/30cab7a1-c73c-da76-6d9f-02e48d94fc17/543a9c4f-5776-4e77-ae8b-519ee75c9794__U54b8_U9c7c_U4e4b_U738b-app_U5ba3_U4f20_U56fe2.png/900x1600bb.png',
    accentColor: '#B45309',
    caption: {
      zh: '战斗这一帧：左侧是上阵咸将，右侧是戴王冠的咸鱼，右上角有「首次充值」。',
      en: 'This battle frame shows heroes on the left, a crowned fish on the right, and a “首次充值” button at the upper right.',
      ja: 'この戦闘画面では、左に出陣中の咸将、右に王冠の咸魚、右上に「首次充值」がある。',
    },
    subcaption: {
      zh: '图源：Apple App Store《咸鱼之王》商品截图（开发者：北京豪腾创想科技有限公司，版本更新 2026-10-12）。iOS，非前 15 分钟实录。',
      en: 'Source: Apple App Store screenshot for 咸鱼之王 (developer: Beijing Haotengchuangxiang Technology Co., Ltd., version updated 2026-10-12). iOS; not first-15-minute footage.',
      ja: '出典：App Store『咸鱼之王』のストア画像（開発：北京豪腾创想科技有限公司、バージョン更新 2026-10-12）。iOS。冒頭15分の実録ではない。',
    },
    annotations: [
      {
        id: '01',
        x: 70,
        y: 42,
        label: { zh: '戴王冠的咸鱼', en: 'Crowned fish', ja: '王冠の咸魚' },
        detail: {
          zh: '右侧大鱼头顶有伤害数字。这一帧不能说明该数字是第几关或哪一套阵容打出的。',
          en: 'A damage figure sits above the large fish. This frame does not say which stage or lineup produced it.',
          ja: '大きな魚の上にダメージ数字がある。どの関門・どの編成の結果かは、この1枚では分からない。',
        },
      },
      {
        id: '02',
        x: 34,
        y: 36,
        label: { zh: '上阵咸将', en: 'Heroes in the fight', ja: '出陣中の咸将' },
        detail: {
          zh: '左侧站着多名带血条的角色。画面上认不出拆解里点名的吕布。',
          en: 'Several characters with health bars stand on the left. Lü Bu, named in the teardown, is not identifiable here.',
          ja: '左側に体力バー付きのキャラがいる。解説で名指しされた呂布とは、この画面では同定できない。',
        },
      },
      {
        id: '03',
        x: 76,
        y: 20,
        label: { zh: '首次充值', en: 'First-purchase button', ja: '初回チャージ' },
        detail: {
          zh: '右上角按钮写着「首次充值」。点开后的礼包内容不在这一帧里。',
          en: 'The upper-right button reads 首次充值. The pack behind it is not shown.',
          ja: '右上のボタンに「首次充值」とある。中身のパックはこの画面にはない。',
        },
      },
    ],
  },
  {
    key: 'top_war',
    gameName: '口袋奇兵',
    slugs: ['top-war-mini-micro-15m'],
    imageUrl:
      'https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/ea/5e/a2/ea5ea203-904a-5713-1a62-705ced9b4b27/1242x2208-7-_U4e2d.jpg/900x1600bb.jpg',
    accentColor: '#1D4ED8',
    caption: {
      zh: '海岛基地这一帧同时摆着陆军载具、岸上建筑和海面舰船。看不到拖拽二合一的手势。',
      en: 'This island-base frame shows army vehicles, shore buildings, and ships together. The drag-to-merge gesture is not in view.',
      ja: 'この島基地の画面には陸軍車両、岸の建物、海の艦船が同時に見える。ドラッグ合成の操作は写っていない。',
    },
    subcaption: {
      zh: '图源：Apple App Store《口袋奇兵》商品截图（开发者：北京江娱互动科技有限公司，版本更新 2026-12-10）。iOS，非前 15 分钟实录。',
      en: 'Source: Apple App Store screenshot for 口袋奇兵 (developer: Beijing Rivergame Technology Co., Ltd., version updated 2026-12-10). iOS; not first-15-minute footage.',
      ja: '出典：App Store『ポケット奇兵』のストア画像（開発：北京江娱互动科技有限公司、バージョン更新 2026-12-10）。iOS。冒頭15分の実録ではない。',
    },
    annotations: [
      {
        id: '01',
        x: 28,
        y: 48,
        label: { zh: '沙滩上的陆军载具', en: 'Army vehicles on the sand', ja: '砂浜の陸軍車両' },
        detail: {
          zh: '同色载具成组停在沙滩上。这一帧没有显示把两个单位拖到一起合成。',
          en: 'Matching vehicles sit in groups on the sand. This frame does not show two units being dragged together.',
          ja: '同系の車両が砂浜にまとまっている。2体をドラッグして合成する動作はこの画面にない。',
        },
      },
      {
        id: '02',
        x: 62,
        y: 28,
        label: { zh: '岸上建筑', en: 'Shore buildings', ja: '岸の建物' },
        detail: {
          zh: '沙滩上方是一排基地建筑。建筑等级和合成规则不在画面文字里。',
          en: 'A row of base buildings sits above the beach. Levels and merge rules are not written on screen.',
          ja: '砂浜の上に基地の建物が並ぶ。レベルや合成ルールは画面の文字にはない。',
        },
      },
      {
        id: '03',
        x: 42,
        y: 90,
        label: { zh: '海面舰船', en: 'Ships offshore', ja: '沖の艦船' },
        detail: {
          zh: '近岸水面停着一排舰船，和陆上载具分开。这一帧看不到海战。',
          en: 'A line of ships sits in the water, apart from the land vehicles. No naval battle is shown.',
          ja: '岸近くに艦船が並び、陸上車両とは分かれている。海戦そのものは写っていない。',
        },
      },
    ],
  },
  {
    key: 'sanguo_ice_age',
    gameName: '三国：冰河时代',
    slugs: ['sanguo-ice-age-micro-15m'],
    imageUrl:
      'https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/53/e3/47/53e3473b-0ac9-1375-55e3-c40bafd290cb/_U5546_U5e97_U56fe3-_U7b80.jpg/900x1600bb.jpg',
    accentColor: '#0369A1',
    caption: {
      zh: '雪地木屋这一帧：居民在锯木，木材以绿色 +23、+10 飘字入账。火炉面板不在画面里。',
      en: 'In this snowbound workshop frame, residents saw wood while green +23 and +10 labels mark timber gained. The furnace panel is not in view.',
      ja: 'この雪中の木工作業場では、住民が木材を切り、緑の+23と+10が増加を示す。炉のパネルは写っていない。',
    },
    subcaption: {
      zh: '图源：Apple App Store《三国：冰河时代》商品截图（上架方：EVISTA PTE. LTD.，版本更新 2026-12-15）。iOS，非前 15 分钟实录。',
      en: 'Source: Apple App Store screenshot for 三国：冰河时代 (seller: EVISTA PTE. LTD., version updated 2026-12-15). iOS; not first-15-minute footage.',
      ja: '出典：App Store『三国：冰河时代』のストア画像（販売：EVISTA PTE. LTD.、バージョン更新 2026-12-15）。iOS。冒頭15分の実録ではない。',
    },
    annotations: [
      {
        id: '01',
        x: 58,
        y: 8,
        label: { zh: '木材 +23 飘字', en: 'Timber +23 labels', ja: '木材 +23 の表示' },
        detail: {
          zh: '多名居民头顶重复出现 +23。这是这一帧的飘字，不是各等级伐木场的固定产量。',
          en: 'Several residents show +23 above them. That is this frame’s floater, not a fixed yield for every lumberyard level.',
          ja: '複数の住民の上に+23が出ている。この画面の表示であり、伐採所の全レベルに共通する産出量ではない。',
        },
      },
      {
        id: '02',
        x: 18,
        y: 24,
        label: { zh: '木材气泡', en: 'Timber bubble', ja: '木材の吹き出し' },
        detail: {
          zh: '左侧气泡里是一摞木材图标。看不到库存总数或升级条件。',
          en: 'The left bubble holds a wood icon. Stock totals and upgrade costs are not shown.',
          ja: '左の吹き出しは木材アイコン。在庫総量や強化条件は写っていない。',
        },
      },
      {
        id: '03',
        x: 52,
        y: 68,
        label: { zh: '锯木台上的居民', en: 'Residents at the saw benches', ja: '鋸台の住民' },
        detail: {
          zh: '居民站在锯木台前作业。这一帧没有火炉、武将或建造队列。',
          en: 'Residents work the saw benches. The furnace, heroes, and build queue are not in this frame.',
          ja: '住民が鋸台で作業している。炉、武将、建築キューはこの画面にない。',
        },
      },
    ],
  },
  {
    key: 'zhecheng_farmland',
    gameName: '这城有良田',
    slugs: ['zhecheng-farmland-micro-15m'],
    imageUrl:
      'https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/26/e5/fa/26e5fa6a-7c87-d7d3-ec98-016c5946c001/2.jpg/900x1600bb.jpg',
    accentColor: '#15803D',
    caption: {
      zh: '田地这一帧：镰刀扫过作物，弹出 +99，周围是麦田、玉米和菜地。',
      en: 'In this field frame a sickle passes over the crops, a +99 pops up, and wheat, corn, and vegetable plots surround it.',
      ja: 'この畑の画面では、鎌が作物を横切り、+99がポップし、周囲に麦・トウモロコシ・野菜畑がある。',
    },
    subcaption: {
      zh: '图源：Apple App Store《这城有良田》商品截图（开发者：益世界网络科技（上海）有限公司，版本更新 2026-09-24）。画面上方另有「开荒种田」标题，不在这张 4:3 裁切内。iOS，非前 15 分钟实录。',
      en: 'Source: Apple App Store screenshot for 这城有良田 (developer: Eworld Network Technology Shanghai Co., Ltd., version updated 2026-09-24). A “开荒种田” headline sits above this 4:3 crop. iOS; not first-15-minute footage.',
      ja: '出典：App Store『这城有良田』のストア画像（開発：益世界网络科技（上海）有限公司、バージョン更新 2026-09-24）。「开荒种田」の見出しは、この4:3トリミングの上側にある。iOS。冒頭15分の実録ではない。',
    },
    annotations: [
      {
        id: '01',
        x: 48,
        y: 38,
        label: { zh: '收获 +99', en: 'Harvest +99', ja: '収穫 +99' },
        detail: {
          zh: '玉米图标旁弹出 +99。这是这一帧的收获数字，不是全作物的固定产量。',
          en: 'A +99 pops beside the corn icon. That is this frame’s harvest number, not a fixed yield for every crop.',
          ja: 'トウモロコシの横に+99が出る。この画面の収穫数であり、全作物に共通する固定産出ではない。',
        },
      },
      {
        id: '02',
        x: 38,
        y: 76,
        label: { zh: '镰刀与手指', en: 'Sickle and hand', ja: '鎌と指' },
        detail: {
          zh: '一只手拿着镰刀扫过田地。升堂、僚属和招募不在这一帧里。',
          en: 'A hand swings a sickle across the field. The court, staff, and recruitment screens are not in this frame.',
          ja: '手が鎌で畑を払っている。昇堂、部下の招募はこの画面にない。',
        },
      },
      {
        id: '03',
        x: 72,
        y: 48,
        label: { zh: '并列的作物田', en: 'Side-by-side crop plots', ja: '並んだ作物畑' },
        detail: {
          zh: '同一画面里能看到麦田、玉米和菜地。看不到县衙或人口数字。',
          en: 'Wheat, corn, and vegetable plots are visible together. The county office and population figures are not.',
          ja: '同じ画面に麦、トウモロコシ、野菜畑が見える。県衙や人口の数字はない。',
        },
      },
    ],
  },
  {
    key: 'haunted_dorm',
    gameName: '猛鬼宿舍·终极防线',
    slugs: ['haunted-dorm-defense-micro-15m'],
    imageUrl:
      'https://is1-ssl.mzstatic.com/image/thumb/PurpleSource112/v4/b8/b6/92/b8b6928b-38fe-5b51-757e-4d50aaffc8f0/e8878066-29ed-401d-8d53-da9249e52028_Screen_Shot_2022-04-14_at_17.06.11.png/900x1600bb.png',
    accentColor: '#4338CA',
    caption: {
      zh: '宿舍走廊这一帧：床上角色弹出金币 +32，走廊装置带升级箭头，地面有地刺。猛鬼和门不在这张裁切里。',
      en: 'In this dorm-corridor frame a character in bed pops +32 coins, corridor devices show upgrade arrows, and floor spikes are visible. The ghost and the door are outside this crop.',
      ja: 'この寮の廊下では、ベッドのキャラにコイン+32、廊下の装置に強化矢印、床に棘が見える。猛鬼と扉はこのトリミングの外。',
    },
    subcaption: {
      zh: '图源：Apple App Store《猛鬼宿舍》商品截图（开发者：Beijing Mihuan Games Technology Co., Ltd.／北京蜜獾，文件名日期 2022-04-14；应用版本更新 2026-12-08）。商店标题是《猛鬼宿舍》，拆解标题另加了「终极防线」。iOS，非前 15 分钟实录。',
      en: 'Source: Apple App Store screenshot for 猛鬼宿舍 (developer: Beijing Mihuan Games Technology Co., Ltd., filename date 2022-04-14; app version updated 2026-12-08). The store title is 猛鬼宿舍; the teardown title adds 终极防线. iOS; not first-15-minute footage.',
      ja: '出典：App Store『猛鬼宿舍』のストア画像（開発：Beijing Mihuan Games Technology Co., Ltd.／北京蜜獾、ファイル名の日付 2022-04-14、アプリ更新 2026-12-08）。ストア名は『猛鬼宿舍』で、拆解タイトルは「终极防线」を足している。iOS。冒頭15分の実録ではない。',
    },
    annotations: [
      {
        id: '01',
        x: 52,
        y: 14,
        label: { zh: '床位金币 +32', en: 'Bed income +32', ja: 'ベッドのコイン +32' },
        detail: {
          zh: '床上角色旁边弹出 +32。这是这一帧的产金数字，看不到每秒速率或床的等级。',
          en: 'A +32 pops beside the character in bed. That is this frame’s coin pop, not a visible per-second rate or bed level.',
          ja: 'ベッドのキャラの横に+32が出る。この画面の獲得数であり、毎秒レートやベッドのレベルは見えない。',
        },
      },
      {
        id: '02',
        x: 52,
        y: 42,
        label: { zh: '走廊装置的升级箭头', en: 'Upgrade arrows on corridor devices', ja: '廊下の装置の強化矢印' },
        detail: {
          zh: '床下方的装置上有向上箭头。箭头指向升级，点下去会变成什么不在这一帧里。',
          en: 'Devices below the bed carry up-arrows. The arrows mark an upgrade; the result of tapping them is not shown.',
          ja: 'ベッド下の装置に上向き矢印がある。強化を示しているが、押したあとの結果はこの画面にない。',
        },
      },
      {
        id: '03',
        x: 34,
        y: 86,
        label: { zh: '地面地刺', en: 'Floor spikes', ja: '床の棘' },
        detail: {
          zh: '走廊地砖上放着一圈地刺。猛鬼挠门的画面不在这张裁切里。',
          en: 'A ring of spikes sits on the corridor tiles. The ghost scratching at the door is outside this crop.',
          ja: '廊下の床に棘の輪がある。猛鬼が扉を引っかく場面は、このトリミングの外。',
        },
      },
    ],
  },
  {
    key: 'hotpot_scoop',
    gameName: '捞火锅啊',
    slugs: ['teardown-mxr72dgb-tyaxd'],
    imageUrl: hotpotOfficialImg,
    accentColor: '#B45309',
    caption: {
      zh: '第 6 关（7%）实机 HUD：鸳鸯锅左右列出 4 组 ×3 菜品订单，中间是 7 格圆盘暂存位（左 2 格已占），底部露出待捞食材盘。',
      en: 'Stage 6 (7%) gameplay HUD: four ×3 dish orders flank the split hotpot above a 7-slot plate tray (2 left slots filled) and lower ingredient dishes.',
      ja: '第6ステージ（7%）実機HUD：二色鍋の左右に4組の×3注文が並び、中央に7枠の皿トレイ（左2枠使用中）、下部に食材皿が見える。',
    },
    subcaption: {
      zh: '图源：TapTap《捞火锅啊》iOS 商品页无边框 9:16 实机截图（开发者：AkerSun，app/1147892?os=ios），按 4:3 裁切上部订单与盘位区。iOS，非前 15 分钟实录。',
      en: 'Source: TapTap 捞火锅啊 iOS frameless 9:16 gameplay screenshot (developer: AkerSun, app/1147892?os=ios), 4:3-cropped to the upper order and tray zone. iOS; not first-15-minute footage.',
      ja: '出典：TapTap『捞火锅啊』iOSページ枠なし9:16実機画像（開発：AkerSun、app/1147892?os=ios）の上部注文・トレイ領域を4:3トリミング。iOS。冒頭15分の実録ではない。',
    },
    annotations: [
      {
        id: '01',
        x: 20,
        y: 26,
        label: { zh: '四组 ×3 菜品订单', en: 'Four ×3 dish orders', ja: '4組の ×3 注文' },
        detail: {
          zh: '鸳鸯锅两侧标出当前需要的四类食材与 ×3 数量，单帧不说明后续波次刷新规则。',
          en: 'Both sides of the pot display four requested ingredients at ×3; one frame does not show later order refills.',
          ja: '鍋の両側に4種類の必要食材と×3数が表示される。後続注文の補充規則はこの1枚では分からない。',
        },
      },
      {
        id: '02',
        x: 50,
        y: 71,
        label: { zh: '7 格圆盘暂存位', en: '7-slot plate tray', ja: '7枠の皿トレイ' },
        detail: {
          zh: '中间横排共 7 个圆盘槽位，左侧 2 格已放入食材，右侧 5 格为空槽。',
          en: 'Seven circular buffer slots span the middle row, with two filled on the left and five empty on the right.',
          ja: '中央に7つの皿スロットがあり、左2枠に食材が入り右5枠が空いている。',
        },
      },
      {
        id: '03',
        x: 38,
        y: 94,
        label: { zh: '待捞食材盘区', en: 'Lower ingredient plates', ja: '下部の食材皿エリア' },
        detail: {
          zh: '底部露出三文鱼、豆芽、腐竹等单盘；更下方的叠层盘堆与道具栏位于本次 4:3 裁切外。',
          en: 'Top rows of salmon, sprouts, and tofu skin appear at bottom; deeper stacked plates and power-ups lie outside this 4:3 crop.',
          ja: '下端にサーモンやもやし等の皿が見える。下層の山積みやアイテム欄は4:3トリミング外。',
        },
      },
    ],
  },
  {
    key: 'sheep_a_sheep',
    gameName: '羊了个羊',
    slugs: ['sheep-a-sheep-micro-15m'],
    imageUrl: sheepOfficialImg,
    accentColor: '#15803D',
    caption: {
      zh: '原版局内牌面与底栏：上方为明暗区分层级的多层叠压牌堆，下方 7 格木质底栏已占 6 格、仅余最右 1 格空位。',
      en: 'Original board & tray: lit-vs-dimmed multi-layer stacked tiles above a 7-slot wooden dock with 6 slots filled and only the rightmost slot open.',
      ja: 'オリジナル版の盤面とトレイ：明暗で重なりを示す多層牌の山の下に、7枠の木製トレイ（6枠埋まり・右端1枠のみ空き）が並ぶ。',
    },
    subcaption: {
      zh: '图源：TapTap《羊了个羊》Android 商品页竖版实机截图（开发者：北京简游科技，app/238441?os=android），按 4:3 裁切保留叠层牌堆与 7 格底栏并去除底部宣传条。Android，非前 15 分钟实录。',
      en: 'Source: TapTap 羊了个羊 Android portrait gameplay screenshot (developer: 北京简游科技, app/238441?os=android), 4:3-cropped to the stacked board and 7-slot dock without the bottom promo banner. Android; not first-15-minute footage.',
      ja: '出典：TapTap『羊了个羊』Androidストア縦画面画像（開発：北京简游科技、app/238441?os=android）を下部バナー除外で4:3トリミング。Android。冒頭15分の実録ではない。',
    },
    annotations: [
      {
        id: '01',
        x: 44,
        y: 16,
        label: { zh: '顶层亮色可点牌', en: 'Lit top-layer tiles', ja: '上層の明るい選択可能牌' },
        detail: {
          zh: '手套、剪刀、麦捆、玉米等牌面处于最上层呈亮色；单帧看不出本局剩余总层数。',
          en: 'Gloves, shears, wheat, and corn sit uncovered in bright color; remaining deck depth is not visible in one frame.',
          ja: '手袋やハサミ等の最上層牌が明るく表示されている。残りの総段数は静止画からは読めない。',
        },
      },
      {
        id: '02',
        x: 18,
        y: 44,
        label: { zh: '底层暗灰被压牌', en: 'Dimmed occluded tiles', ja: '下層の暗い遮蔽牌' },
        detail: {
          zh: '被上层遮挡的牌呈暗灰色提示不可点击，但下层完整牌序不在这张图里。',
          en: 'Occluded tiles render dimmed to signal lock state, though the full underlying order is hidden.',
          ja: '上に牌が重なる下層は暗色で選択不可を示すが、下の全配列はこの画面では分からない。',
        },
      },
      {
        id: '03',
        x: 88,
        y: 82,
        label: { zh: '7 格底栏最后空位', en: 'Last open slot in 7-slot dock', ja: '7枠トレイの最後の空き' },
        detail: {
          zh: '木质槽位前 6 格已占满水桶、玉米、剪刀等不同图案，仅余最右第 7 格。',
          en: 'Six distinct tiles fill slots 1–6 of the wooden dock, leaving only the 7th slot open.',
          ja: '木製トレイの左6枠が別絵柄で埋まり、右端の7枠目だけが残っている。',
        },
      },
    ],
  },
  {
    key: 'xundao_daqian',
    gameName: '寻道大千',
    slugs: ['xundao-daqian-micro-15m'],
    imageUrl: xundaoOfficialImg,
    accentColor: '#0369A1',
    caption: {
      zh: '双图 4:3 拼合实机：左侧为仙树与“今日次数：1/5 / 摇一摇，可锤炼掉落装备”，右侧补入“第 5 回合”灵兽回合制战斗与暴击 −1000 飘字。',
      en: 'Composite 4:3 gameplay frame: left shows the spirit tree and “今日次数：1/5 / shake to temper gear”; right adds “Round 5” turn-based spirit-beast combat with crit −1000.',
      ja: '2画面合成4:3実機図：左は仙樹と「今日次数：1/5／振って装備ドロップ」、右は「第5回合」霊獣ターン制戦闘と会心−1000表示。',
    },
    subcaption: {
      zh: '图源：左图取自 Apple App Store《寻道大千》（Anhui Yingqu Network Technology Co., Ltd.，id6450645450，更新 2026-12-17），右图取自 TapTap《寻道大千》（app/577786?os=android），按 4:3 裁切拼合去除宣传边框。iOS／Android，非前 15 分钟实录。',
      en: 'Source: Left from Apple App Store 寻道大千 (Anhui Yingqu Network Technology Co., Ltd., id6450645450, updated 2026-12-17); right from TapTap 寻道大千 (app/577786?os=android), 4:3-cropped diptych without promo borders. iOS/Android; not first-15-minute footage.',
      ja: '出典：左はApp Store『寻道大千』（Anhui Yingqu Network Technology Co., Ltd.、id6450645450、更新 2026-12-17）、右はTapTap『寻道大千』（app/577786?os=android）を枠除外で4:3合成。iOS／Android。冒頭15分の実録ではない。',
    },
    annotations: [
      {
        id: '01',
        x: 34,
        y: 42,
        label: { zh: '仙树与小妖砍树场景', en: 'Spirit tree & chopping scene', ja: '仙樹と伐採キャラ' },
        detail: {
          zh: '左半画面展示仙树与持械小妖；砍树后的装备属性对比弹窗不在这张拼图内。',
          en: 'Left panel shows the spirit tree and weapon-bearing character; the gear comparison popup is not in this frame.',
          ja: '左側に仙樹と武器を持つ小妖が写る。装備の性能比較ポップアップはこの画像にはない。',
        },
      },
      {
        id: '02',
        x: 25,
        y: 78,
        label: { zh: '摇一摇与今日次数条', en: 'Shake prompt & 1/5 counter', ja: 'シェイク案内と本日回数 1/5' },
        detail: {
          zh: '进度条上方标出“今日次数：1/5”，下方手势图标写着“摇一摇，可锤炼掉落装备”。',
          en: 'The bar reads “今日次数：1/5” above a shake icon labeled “摇一摇，可锤炼掉落装备”.',
          ja: 'ゲージ上に「今日次数：1/5」、下に「摇一摇，可锤炼掉落装备」のガイドが表示されている。',
        },
      },
      {
        id: '03',
        x: 78,
        y: 38,
        label: { zh: '第 5 回合灵兽战斗', en: 'Round 5 spirit-beast battle', ja: '第5回合の霊獣バトル' },
        detail: {
          zh: '右半画面顶部为“第5回合”，双方灵兽头像下方出现“暴击-1000”与“击晕”状态字。',
          en: 'Right panel headers “第5回合” above turn-order portraits, displaying “暴击-1000” and “击晕” combat floaters.',
          ja: '右側は上部に「第5回合」、霊獣アイコンの下に「暴击-1000」「击晕」の戦闘表示が出ている。',
        },
      },
    ],
  },
  {
    key: 'minion_brawl',
    gameName: '小兵大作战',
    slugs: ['minion-brawl-micro-15m'],
    imageUrl: minionBrawlOfficialImg,
    accentColor: '#1D4ED8',
    caption: {
      zh: '俯视角多人竞技战斗这一帧：多名带名牌与战力条的玩家小队在草地混战，战场弹出 EXP +6743 与 +5646 经验飘字。',
      en: 'Top-down arena battle frame: named player squads with power bars clash on grass while EXP +6743 and +5646 popups appear.',
      ja: '見下ろし対戦のフレーム：プレイヤー名と戦力バー付きの小隊が草原で乱戦し、EXP +6743 や +5646 が表示される。',
    },
    subcaption: {
      zh: '图源：Apple App Store《小兵大作战》俯视角竞技战斗商品截图（开发者：Poyang County Weiru Information Technology Co., Ltd.，id6504609334，更新 2026-06-24），按 4:3 裁切保留局内对战区。iOS，非前 15 分钟实录。',
      en: 'Source: Apple App Store top-down arena screenshot for 小兵大作战 (developer: Poyang County Weiru Information Technology Co., Ltd., id6504609334, updated 2026-06-24), 4:3-cropped to the battle arena. iOS; not first-15-minute footage.',
      ja: '出典：App Store『小兵大作战』見下ろし対戦ストア画像（開発：Poyang County Weiru Information Technology Co., Ltd.、id6504609334、更新 2026-06-24）の対戦領域を4:3トリミング。iOS。冒頭15分の実録ではない。',
    },
    annotations: [
      {
        id: '01',
        x: 25,
        y: 26,
        label: { zh: '红方阵营名牌与战力', en: 'Red squad nameplate & power', ja: '赤チーム名札と戦力値' },
        detail: {
          zh: '左上名牌写着“无敌多么寂寞 65.8K”，周围聚集多名随行小兵。',
          en: 'Upper-left banner reads “无敌多么寂寞 65.8K” surrounded by following soldiers.',
          ja: '左上の名札に「无敌多么寂寞 65.8K」と表示され、周囲に追従兵士が集まっている。',
        },
      },
      {
        id: '02',
        x: 68,
        y: 46,
        label: { zh: '紫方兵团范围圈', en: 'Purple squad aura ring', ja: '紫チームの陣形リング' },
        detail: {
          zh: '“南风知我意 100K”周身标出半透明圆形范围圈；具体技能与武将星级不在此帧内。',
          en: '“南风知我意 100K” displays a translucent circular ring; skill cards and hero tiers are not shown here.',
          ja: '「南风知我意 100K」の周囲に半透明の円形リングが見える。スキル選択画面は写っていない。',
        },
      },
      {
        id: '03',
        x: 78,
        y: 22,
        label: { zh: '战场经验飘字', en: 'Battlefield EXP popups', ja: '戦場の経験値表示' },
        detail: {
          zh: '混战区域弹出“EXP +6743”绿字；单帧不能说明单局时长倒计时或结算名次。',
          en: 'Green “EXP +6743” floaters pop mid-clash; a single frame does not show match timer or final ranking.',
          ja: '乱戦中に緑字の「EXP +6743」が出現。試合タイマーや最終順位はこの1枚では分からない。',
        },
      },
    ],
  },
  {
    key: 'slacking_cultivator',
    gameName: '摸鱼修仙传',
    slugs: ['slacking-cultivator-micro-15m'],
    imageUrl: slackingCultivatorOfficialImg,
    accentColor: '#4338CA',
    caption: {
      zh: '换装/背包面板这一帧：顶部显示角色 Lcc 与「元婴期 初期」，下方横排 11 个部位页签与当前选中的装备格。',
      en: 'Outfit & inventory panel frame: shows character Lcc at “元婴期 初期” above an 11-slot gear category row and highlighted selection.',
      ja: '着替え・バッグ画面：上部にキャラ名「Lcc」と「元婴期 初期」、下部に11種の部位タブと選択中スロットが表示されている。',
    },
    subcaption: {
      zh: '图源：Steam《摸鱼修仙传》商店轮播第 3 位截图（开发者：Lcc，app/4122490，2026-03-22 发行），按 4:3 裁切去掉左侧壁纸留白。PC／Steam 版，非微信小游戏实录，非前 15 分钟实录。',
      en: 'Source: Steam 摸鱼修仙传 store carousel #3 (developer: Lcc, app/4122490, released 2026-03-22), 4:3-cropped to remove left wallpaper padding. PC/Steam edition; not WeChat Mini-Game footage and not first-15-minute footage.',
      ja: '出典：Steam『摸鱼修仙传』ストア画像3枚目（開発：Lcc、app/4122490、2026-03-22発売）から左余白を除き4:3トリミング。PC／Steam版でありWeChatミニゲーム実録ではなく、冒頭15分の実録でもない。',
    },
    annotations: [
      {
        id: '01',
        x: 46,
        y: 26,
        label: { zh: '角色形象与境界', en: 'Avatar & cultivation realm', ja: 'キャラ表示と境界ランク' },
        detail: {
          zh: '面板上方显示角色“Lcc”与“元婴期 初期”；修为涨速与老板键快捷键不在本画面中。',
          en: 'Displays character “Lcc” and realm “元婴期 初期”; idle exp rate and boss-key shortcuts are not visible here.',
          ja: '「Lcc」と「元婴期 初期」を表示。修為増加速度やボスキー設定はこの画面には写っていない。',
        },
      },
      {
        id: '02',
        x: 50,
        y: 56,
        label: { zh: '背包与外观部位页签', en: '11-tab gear & outfit bar', ja: '11種類の部位タブ' },
        detail: {
          zh: '横排列出背包、胡子、鞋子、裤子、眉毛、眼睛、手套、头发、帽子、嘴、眼镜 11 项分类。',
          en: 'Lists 11 category tabs from bag, beard, and shoes through glasses.',
          ja: 'バッグ・ヒゲ・靴・ズボン・眉・目・手袋・髪・帽子・口・眼鏡の11タブが並ぶ。',
        },
      },
      {
        id: '03',
        x: 36,
        y: 70,
        label: { zh: '高亮选中外观槽', en: 'Highlighted slot item', ja: '選択中の装飾スロット' },
        detail: {
          zh: '底部格位以黄框标出当前选中的外观项，具体战力或属性加成数值未在图中列出。',
          en: 'A gold border highlights the selected slot item; exact stat bonuses are not shown on screen.',
          ja: '黄枠で選択中の項目を示している。具体的な能力値ボーナスはこの画面には記載されていない。',
        },
      },
    ],
  },
  {
    key: 'paper_bride_village',
    gameName: '纸嫁衣·荒村旧梦',
    slugs: ['paper-bride-village-micro-15m'],
    imageUrl: paperBrideRefImg,
    accentColor: '#991B1B',
    caption: {
      zh: '《纸嫁衣》系列原作实机参考（原作/同类玩法参考）：暗调中式旧屋解谜场景，红布八仙桌陈列供品与摊开的册页，背景供柜、青花瓷瓶与桌角火盆构成民俗交互线索。',
      en: 'Paper Bride series original reference: dim Chinese folk-horror puzzle room with red-draped altar table, ritual offerings, open book, cabinet, porcelain vase, and floor brazier.',
      ja: '『紙嫁衣』シリーズ原作実機参考（原作/同類システム参考）：薄暗い旧家の謎解き部屋に赤い八仙卓・供物・開いた書物・青花磁器・火鉢が配置された民俗ホラー探索場面。',
    },
    subcaption: {
      zh: '《纸嫁衣》系列原作实机参考（原作/同类玩法参考）· 图源：Steam《纸嫁衣》（HeartBeat Plus，https://store.steampowered.com/app/1735950），按 4:3 居中裁切；非《纸嫁衣·荒村旧梦》官方实机，非前 15 分钟实录。',
      en: 'Paper Bride series reference (source: Steam 纸嫁衣, HeartBeat Plus, https://store.steampowered.com/app/1735950), center 4:3 crop. Not official footage of 纸嫁衣·荒村旧梦; not first-15-minute footage.',
      ja: '『紙嫁衣』シリーズ原作実機参考（原作/同類システム参考）· 出典：Steam『紙嫁衣』（HeartBeat Plus、https://store.steampowered.com/app/1735950）中央4:3トリミング。『纸嫁衣·荒村旧梦』公式実機ではなく、冒頭15分の実録でもない。',
    },
    annotations: [
      {
        id: '01',
        x: 56,
        y: 44,
        label: { zh: '红布八仙桌与供品线索', en: 'Red altar table & offerings', ja: '赤い卓と供物の手がかり' },
        detail: {
          zh: '桌面摆着多盘供品与摊开的册页；具体道具栏与机关解法需局内交互触发。',
          en: 'Holds ritual dishes and an open booklet; inventory bar and puzzle triggers appear during play.',
          ja: '複数の供物皿と開かれた冊子が置かれている。道具欄や仕掛けの解法は探索で判明する。',
        },
      },
      {
        id: '02',
        x: 36,
        y: 20,
        label: { zh: '背景木质供柜与青花瓷瓶', en: 'Wooden cabinet & porcelain vase', ja: '背景の木製棚と青花壺' },
        detail: {
          zh: '旧屋陈设与左侧虚掩木门构成民俗解谜空间内的可点击热区。',
          en: 'Old room furnishings and the ajar wooden door form clickable investigation hotspots.',
          ja: '奥の棚や青花壺、左側の木戸がポイント＆クリック探索のホットスポットになる。',
        },
      },
      {
        id: '03',
        x: 78,
        y: 92,
        label: { zh: '桌角地面火盆', en: 'Floor brazier glow', ja: '卓下の床火鉢' },
        detail: {
          zh: '暗调室内唯一暖光焦点，强化中式民俗微恐叙事氛围与视觉层次。',
          en: 'Single warm light source anchoring the dim folk-horror mood and depth.',
          ja: '暗い室内の唯一の暖色光源として民俗ホラーの雰囲気と奥行きを際立たせる。',
        },
      },
    ],
  },
  {
    key: 'starfleet_match',
    gameName: '消除星际舰队',
    slugs: ['starfleet-match-micro-15m'],
    imageUrl: starfleetMatchRefImg,
    accentColor: '#1D4ED8',
    caption: {
      zh: '《Puzzle Quest: Galactrix》科幻三消战舰实机参考（原作/同类玩法参考）：中央六边形能量晶体消除盘匹配红宝石后，多道金色激光同步轰向右上方 Pirate Warship 敌舰。',
      en: 'Sci-fi match-3 reference (Puzzle Quest: Galactrix): matching red gems on the central hex board fires multiple energy beams straight into the Pirate Warship at top right.',
      ja: '『Puzzle Quest: Galactrix』SFマッチ3実機参考（原作/同類システム参考）：中央の六角盤面で赤ジェムを揃えると、右上の敵艦へ複数のエネルギー光線が飛ぶ。',
    },
    subcaption: {
      zh: '科幻三消战舰实机参考（原作/同类玩法参考）· 图源：Steam《Puzzle Quest: Galactrix》（Infinite Interactive，https://store.steampowered.com/app/23500），居中 4:3 裁切；非《消除星际舰队》官方实机，非前 15 分钟实录。',
      en: 'Sci-fi match-3 reference (source: Steam Puzzle Quest: Galactrix, Infinite Interactive, https://store.steampowered.com/app/23500), center 4:3 crop. Not official footage of 消除星际舰队; not first-15-minute footage.',
      ja: 'SFマッチ3実機参考（原作/同類システム参考）· 出典：Steam『Puzzle Quest: Galactrix』（Infinite Interactive、https://store.steampowered.com/app/23500）中央4:3トリミング。『消除星际舰队』公式実機ではなく、冒頭15分の実録でもない。',
    },
    annotations: [
      {
        id: '01',
        x: 50,
        y: 48,
        label: { zh: '六边形能量晶体消除盘', en: 'Hexagonal gem board', ja: '六角形エナジー結晶盤面' },
        detail: {
          zh: '红、黄、蓝、绿、紫多色晶体紧密排布，形成清晰的因果消除反馈区域。',
          en: 'Multi-color hex gems anchor the tactical board driving weapons and energy bars.',
          ja: '多色の六角結晶が並び、連鎖消しがそのまま武装発射へ直結する。',
        },
      },
      {
        id: '02',
        x: 84,
        y: 24,
        label: { zh: '敌舰受击与多束激光齐射', en: 'Enemy warship beam volley', ja: '敵艦への複数光線斉射' },
        detail: {
          zh: '消除红色晶体直接触发多束激光命中 Pirate Warship；具体伤害数值不在单帧说明。',
          en: 'Matched red gems discharge converging beams onto the Pirate Warship.',
          ja: '赤結晶の消去から敵艦へ複数の光線が収束する視覚フィードバック。',
        },
      },
      {
        id: '03',
        x: 16,
        y: 24,
        label: { zh: '己方舰船头像与状态条', en: 'Player ship status HUD', ja: '自艦ステータスHUD' },
        detail: {
          zh: '左上角并列己方舰长与护盾/血量条，与右侧敌舰形成对称对轰 HUD。',
          en: 'Top-left captain portrait and bars mirror the enemy ship across the board.',
          ja: '左上の自艦ゲージが右上の敵艦と対になり、戦況を直感把握できる。',
        },
      },
    ],
  },
  {
    key: 'block_merge_lord',
    gameName: '方块合成大领主',
    slugs: ['block-merge-lord-micro-15m'],
    imageUrl: blockMergeLordRefImg,
    accentColor: '#4338CA',
    caption: {
      zh: '《Coop TD: Together》双人合作随机合成塔防实机参考（原作/同类玩法参考）：网格阵地内按格部署单位，右侧传送门处出现倒计时 5 与 322/430 伤害数字，底部列阵单位同步输出。',
      en: 'Co-op random-merge TD reference (Coop TD: Together): gridded player boards hold units around the shared lane, with portal countdown 5 and 322/430 hits on the right and a dense lower unit row.',
      ja: '『Coop TD: Together』2人協力ランダム合成TD実機参考（原作/同類システム参考）：グリッド陣地にユニットを配置し、右端ポータルで5秒カウントと322/430表示、下段に密集編成が並ぶ。',
    },
    subcaption: {
      zh: '双人随机合成塔防实机参考（原作/同类玩法参考）· 图源：Apple App Store《Coop TD: Together》（Supermagic Inc.，id6503702666，更新 2026-12-22），按 4:3 裁切去除底部标语；非《方块合成大领主》官方实机，非前 15 分钟实录。',
      en: 'Co-op merge TD reference (source: Apple App Store Coop TD: Together, Supermagic Inc., id6503702666, updated 2026-12-22), 4:3-cropped without bottom banner. Not official footage of 方块合成大领主; not first-15-minute footage.',
      ja: '協力合成TD実機参考（原作/同類システム参考）· 出典：App Store『Coop TD: Together』（Supermagic Inc.、id6503702666、更新 2026-12-22）下部コピー除外で4:3トリミング。『方块合成大领主』公式実機ではなく、冒頭15分の実録でもない。',
    },
    annotations: [
      {
        id: '01',
        x: 48,
        y: 38,
        label: { zh: '分格阵地与中央出怪通道', en: 'Grid slots & shared lane', ja: 'マス目陣地と共有通路' },
        detail: {
          zh: '上方与中央格位承接随机召唤与站位布局；俄块拼合光环机制不在本参考帧内。',
          en: 'Square grid hosts unit deployment around the winding lane; tetromino aura mechanics are not in this reference.',
          ja: '方眼グリッドでユニット配置を管理。テトリス型光環システムは本参考図には含まれない。',
        },
      },
      {
        id: '02',
        x: 84,
        y: 43,
        label: { zh: '右侧传送门倒计时与伤害', en: 'Portal timer 5 & hit pops', ja: '右端ポータルとダメージ表示' },
        detail: {
          zh: '右侧传送门显示倒计时 5，通道内可见 430 与 322 连续受击数字。',
          en: 'Portal marker shows 5 with clustered 430 and 322 damage pops along the path.',
          ja: '右端ポータルにカウント5、通路上に430・322のダメージ数値が連続表示される。',
        },
      },
      {
        id: '03',
        x: 35,
        y: 80,
        label: { zh: '下方密集单位与血条列阵', en: 'Dense lower unit formation', ja: '下部の密集ユニット隊列' },
        detail: {
          zh: '底部横排大量同系单位并带绿色血条，体现中后期弹幕清线压力。',
          en: 'Row of allied units with HP bars reflects mid-wave density along the lower track.',
          ja: '緑色の体力バー付きユニットが横一列に展開し、中盤の密度感を示す。',
        },
      },
    ],
  },
  {
    key: 'deep_sea_salvage',
    gameName: '海底捞宝模拟器',
    slugs: ['deep-sea-salvage-micro-15m'],
    imageUrl: deepSeaSalvageRefImg,
    accentColor: '#0369A1',
    caption: {
      zh: '《潜水员戴夫 / DAVE THE DIVER》深海探索实机参考（原作/同类玩法参考）：潜水员下潜至蓝洞中层，左侧是多层珊瑚岩架，右侧为沉船遗迹结构与深邃海谷边界。',
      en: 'Deep-sea diving reference (DAVE THE DIVER): diver descends into the Blue Hole between layered coral ledges on the left and sunken ruin structures on the right.',
      ja: '『デイヴ・ザ・ダイバー』深海探索実機参考（原作/同類システム参考）：ブルーホール中層を潜水し、左に多層のサンゴ岩棚、右に沈没遺跡の構造が広がる。',
    },
    subcaption: {
      zh: '深海探索实机参考（原作/同类玩法参考）· 图源：Steam《潜水员戴夫 DAVE THE DIVER》（MINTROCKET，https://store.steampowered.com/app/1868140），居中 4:3 裁切；非《海底捞宝模拟器》官方实机，非前 15 分钟实录。',
      en: 'Deep-sea diving reference (source: Steam DAVE THE DIVER, MINTROCKET, https://store.steampowered.com/app/1868140), center 4:3 crop. Not official footage of 海底捞宝模拟器; not first-15-minute footage.',
      ja: '深海探索実機参考（原作/同類システム参考）· 出典：Steam『DAVE THE DIVER』（MINTROCKET、https://store.steampowered.com/app/1868140）中央4:3トリミング。『海底捞宝模拟器』公式実機ではなく、冒頭15分の実録でもない。',
    },
    annotations: [
      {
        id: '01',
        x: 56,
        y: 56,
        label: { zh: '潜水员纵向深潜视野', en: 'Diver descent sightline', ja: '潜水員の縦探索視界' },
        detail: {
          zh: '人物居于明暗过渡带，向下延伸的海水深度自然引导「继续下潜还是返航」。',
          en: 'Central diver placement emphasizes vertical depth for risk-vs-return exploration.',
          ja: '中央配置と水深グラデーションが「潜り続けるか戻るか」の判断を促す。',
        },
      },
      {
        id: '02',
        x: 22,
        y: 62,
        label: { zh: '左侧多层珊瑚岩架地形', en: 'Left coral shelf terrain', ja: '左側の多層サンゴ岩棚' },
        detail: {
          zh: '分层岩台提供可读的潜行路径与局部盲区；鉴宝拍卖厅界面不在本帧内。',
          en: 'Layered shelves shape diving routes; auction-house screens are not in this frame.',
          ja: '階層状の岩棚が経路視認性を高める。オークション画面はこの参考図外。',
        },
      },
      {
        id: '03',
        x: 84,
        y: 34,
        label: { zh: '右侧遗迹边界结构', en: 'Right sunken ruin boundary', ja: '右側の沈没遺跡構造' },
        detail: {
          zh: '冷暖明暗对比强化深海遗迹的神秘期待感与探索目标锚点。',
          en: 'High-contrast vertical structure anchors curiosity and deep-sea treasure cues.',
          ja: '明暗対比のある遺跡構造が未知の探索目標としての期待感を演出する。',
        },
      },
    ],
  },
  {
    key: 'fingertip_balls',
    gameName: '指尖球球大乱斗',
    slugs: ['fingertip-balls-micro-15m'],
    imageUrl: fingertipBallsRefImg,
    accentColor: '#B45309',
    caption: {
      zh: '《Bubble Buster 2048》物理弹球数字合成实机参考（原作/同类玩法参考）：竖版容器内 2/4/8/16 彩球与木桶障碍混合堆积，上方悬停待落 2 号球，碰撞可融合升阶并震碎木桶。',
      en: 'Physics ball-merge reference (Bubble Buster 2048): numbered 2/4/8/16 balls mix with breakable barrels in a vertical bin while a preview 2 ball hovers above for the next drop.',
      ja: '『Bubble Buster 2048』物理ボール合成実機参考（原作/同類システム参考）：縦容器内で2/4/8/16球と木樽障害物が混在し、上部に次の2番ボールが待機している。',
    },
    subcaption: {
      zh: '物理弹球数字合成实机参考（原作/同类玩法参考）· 图源：Apple App Store《Bubble Buster 2048》（Voodoo，id1517377916，更新 2026-12-23），按 4:3 裁切保留主容器区；非《指尖球球大乱斗》官方实机，非前 15 分钟实录。',
      en: 'Physics ball-merge reference (source: Apple App Store Bubble Buster 2048, Voodoo, id1517377916, updated 2026-12-23), 4:3-cropped to the bin area. Not official footage of 指尖球球大乱斗; not first-15-minute footage.',
      ja: '物理ボール合成実機参考（原作/同類システム参考）· 出典：App Store『Bubble Buster 2048』（Voodoo、id1517377916、更新 2026-12-23）容器領域4:3トリミング。『指尖球球大乱斗』公式実機ではなく、冒頭15分の実録でもない。',
    },
    annotations: [
      {
        id: '01',
        x: 50,
        y: 34,
        label: { zh: '顶部待落 2 号预览球', en: 'Next-drop 2 ball preview', ja: '上部の待機2番ボール' },
        detail: {
          zh: '容器上方标出即将下落的 2 号球与中线参考，直观降低瞄准门槛。',
          en: 'A faint 2 ball marks the drop point, giving instant zero-tutorial readability.',
          ja: '次に落とす2番ボールの位置を示し、説明なしで狙いを付けられる。',
        },
      },
      {
        id: '02',
        x: 45,
        y: 52,
        label: { zh: '数字球与木桶混合碰撞区', en: 'Ball-and-barrel physics stack', ja: '数字球と木樽の物理衝突域' },
        detail: {
          zh: '16 号蓝球与木桶障碍紧密咬合；底部发射栏与顶部关卡计数位于本次 4:3 裁切外。',
          en: 'Numbered balls wedge against breakable barrels; bottom launcher and top counter sit outside this 4:3 crop.',
          ja: '16番球と木樽が密接して重なる。下部ランチャーや上部回数表示は4:3トリミング外。',
        },
      },
      {
        id: '03',
        x: 65,
        y: 68,
        label: { zh: '高密度堆积与合成反馈', en: 'High-density merge zone', ja: '高密度の合成ゾーン' },
        detail: {
          zh: '相同数字相撞融合腾出空间，逼近容器上限时自然放大解压与重开张力。',
          en: 'Matching merges free space inside the tight lower pile and sustain chain-reaction tension.',
          ja: '同数合成で隙間を生む連鎖と容器上限への緊張感が継続動機を作る。',
        },
      },
    ],
  },
  {
    key: 'wild_miner_core_extract',
    gameName: '荒野矿工：地心掘金',
    slugs: ['wild-miner-core-extract-micro-15m'],
    imageUrl: wildMinerRefImg,
    accentColor: '#15803D',
    caption: {
      zh: '《Dome Keeper / 穹顶守护者》地下挖矿与搜打撤实机参考（原作/同类玩法参考）：矿工深入暗色分层岩层，以光束开采绿色矿脉，左侧可见埋藏遗物格点，底部散落更密集矿石簇。',
      en: 'Mining-and-return reference (Dome Keeper): miner tunnels through dark rock strata firing a beam at green ore clusters, with a buried relic pod on the left and richer veins below.',
      ja: '『Dome Keeper』採掘＆帰還ループ実機参考（原作/同類システム参考）：暗色の地層で光線採掘を行い、左側に埋蔵遺物、下層により高密度な鉱石群が見える。',
    },
    subcaption: {
      zh: '地底挖矿搜打撤实机参考（原作/同类玩法参考）· 图源：Steam《Dome Keeper 穹顶守护者》（Bippinbits，https://store.steampowered.com/app/1637320），居中 4:3 裁切；非《荒野矿工：地心掘金》官方实机，非前 15 分钟实录。',
      en: 'Mining extraction reference (source: Steam Dome Keeper, Bippinbits, https://store.steampowered.com/app/1637320), center 4:3 crop. Not official footage of 荒野矿工：地心掘金; not first-15-minute footage.',
      ja: '採掘＆帰還実機参考（原作/同類システム参考）· 出典：Steam『Dome Keeper』（Bippinbits、https://store.steampowered.com/app/1637320）中央4:3トリミング。『荒野矿工：地心掘金』公式実機ではなく、冒頭15分の実録でもない。',
    },
    annotations: [
      {
        id: '01',
        x: 57,
        y: 46,
        label: { zh: '矿工激光束与拖带矿石', en: 'Miner beam & towed ore', ja: '採掘光線と運搬鉱石' },
        detail: {
          zh: '矿工以牵引光束拖回绿色矿石；地表穹顶防御波次与撤离倒计时不在本帧内。',
          en: 'Miner tractor-beams green ores through dug tunnels; surface defense waves sit above this crop.',
          ja: '光線で緑鉱石を牽引する。地上の防衛ウェーブ画面はこのトリミング外。',
        },
      },
      {
        id: '02',
        x: 23,
        y: 44,
        label: { zh: '左侧埋藏遗物/装置格点', en: 'Buried relic chamber', ja: '左側の埋蔵遺物ポイント' },
        detail: {
          zh: '分层岩块中嵌入发光方形遗物点，激励玩家冒险横向与纵向扩挖。',
          en: 'Glowing buried chamber rewards deeper exploration away from the central shaft.',
          ja: '地層内の発光ポイントが、より深い探索とリスク判断を促す。',
        },
      },
      {
        id: '03',
        x: 68,
        y: 82,
        label: { zh: '深层高密度矿石簇', en: 'Deep high-density ore vein', ja: '下層の高密度鉱石群' },
        detail: {
          zh: '越往深处矿石簇越明显，构成「继续贪矿还是及时升井」的核心搜打撤博弈。',
          en: 'Richer clusters lower down visually communicate the greedy-vs-safe return loop.',
          ja: '下層ほど鉱石が密集し、「欲張って掘るか早めに帰るか」の駆け引きを視覚化。',
        },
      },
    ],
  },
];

export function getGameVisualBySlugOrName(
  slug?: string | null,
  gameName?: string | null
): GameVisualAsset {
  if (slug) {
    const bySlug = GAME_VISUAL_ASSETS.find((v) => v.slugs.includes(slug));
    if (bySlug) return bySlug;
  }
  if (gameName) {
    const byName = GAME_VISUAL_ASSETS.find((v) => v.gameName === gameName);
    if (byName) return byName;
  }
  return {
    key: 'generic',
    gameName: gameName || 'Mini-Game',
    slugs: [],
    schematicKind: 'generic_loop',
    accentColor: '#1D4ED8',
    caption: {
      zh: `核心循环结构图解：${gameName || '小游戏'} 前 15 分钟体验与商业化节点`,
      en: `Core loop schematic: First-15-minute flow and monetization hooks for ${gameName || 'Mini-Game'}.`,
    },
    subcaption: {
      zh: '机制结构示意 · 采编可复用图谱',
      en: 'Mechanic Blueprint · Editorial Visual Reference',
    },
    annotations: [],
  };
}

export interface ReportVisualCard {
  gameName: string;
  gameId?: number;
  genre?: string;
  peakLabel?: string;
  highlight?: string;
  teardownSlug?: string | null;
  asset: GameVisualAsset;
}

/**
 * Selects up to 4 real gameplay screenshots relevant to a periodic report
 * (prioritizing the report's dark horses and related teardowns that have captured screenshots).
 */
export function getReportVisualShowcase(report: RankingReport): ReportVisualCard[] {
  const seen = new Set<string>();
  const cards: ReportVisualCard[] = [];

  for (const dh of report.metrics_json.dark_horses ?? []) {
    const asset = getGameVisualBySlugOrName(dh.teardown_slug, dh.name);
    if (asset.imageUrl && !seen.has(asset.key)) {
      seen.add(asset.key);
      cards.push({
        gameName: dh.name,
        gameId: dh.game_id,
        genre: dh.genre,
        peakLabel: `#${dh.peak_rank}`,
        highlight: dh.highlight,
        teardownSlug: dh.teardown_slug,
        asset,
      });
    }
  }

  for (const rel of report.related_teardowns ?? []) {
    const asset = getGameVisualBySlugOrName(rel.slug, rel.game_name);
    if (asset.imageUrl && !seen.has(asset.key)) {
      seen.add(asset.key);
      cards.push({
        gameName: rel.game_name,
        genre: rel.game_genre,
        highlight: rel.soul_hook,
        teardownSlug: rel.slug,
        asset,
      });
    }
  }

  // Fallback to top benchmark captures if a macro report references games without direct screenshots
  if (cards.length < 3) {
    for (const asset of GAME_VISUAL_ASSETS) {
      if (cards.length >= 3) break;
      if (asset.imageUrl && !seen.has(asset.key)) {
        seen.add(asset.key);
        cards.push({
          gameName: asset.gameName,
          teardownSlug: asset.slugs[0] ?? null,
          asset,
        });
      }
    }
  }

  return cards.slice(0, 4);
}
