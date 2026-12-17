import backpackBrawlImg from '../assets/images/screenshot_backpack_brawl_1796720554377.jpg';
import zombieCannonImg from '../assets/images/screenshot_zombie_cannon_1796720555263.jpg';
import grabGooseImg from '../assets/images/screenshot_grab_goose_1796720555302.jpg';
import darkZoneLootImg from '../assets/images/screenshot_dark_zone_loot_1796720556816.jpg';
import wastelandTrainImg from '../assets/images/screenshot_wasteland_train_1796720557347.jpg';
import nightConvenienceImg from '../assets/images/screenshot_night_convenience_1796720561424.jpg';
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
    schematicKind: 'backpack_td',
    accentColor: '#15803D',
    caption: {
      zh: '机制结构图解：4×4 植物背包合成格 × 顶部波次塔防路径',
      en: 'Gameplay schematic: 4×4 plant backpack merge grid driving top-lane wave tower defense.',
      ja: 'ゲーム構造図解：4×4植物バックパック合成グリッド×上部ウェーブ防衛。',
    },
    subcaption: {
      zh: '架构示意 · 植物题材吸量壳 + 背包合成微融合',
      en: 'Architecture Schematic · Plant Theme UA + Backpack Merge Hybrid',
    },
    annotations: [
      {
        id: '01',
        x: 28,
        y: 30,
        label: { zh: '国民级植物攻防认知', en: 'Zero-Friction Plant TD' },
        detail: {
          zh: '借用成熟植物塔防视觉心智，大幅压低买量点击与首日教学成本。',
          en: 'Leverages familiar plant-vs-wave visual language to reduce UA CPA.',
        },
      },
      {
        id: '02',
        x: 55,
        y: 70,
        label: { zh: '背包拼图解锁高阶杂交', en: 'Grid Merge Evolution' },
        detail: {
          zh: '同级植物拖曳合成并叠加邻格阳光增益，串联 6 元杂交礼包。',
          en: 'Drag-to-merge plants with adjacent buffs anchor starter IAP conversion.',
        },
      },
    ],
  },
  {
    key: 'screw_battle',
    gameName: '打螺丝大作战',
    slugs: ['screw-battle-micro-15m'],
    schematicKind: 'screw_puzzle',
    accentColor: '#B45309',
    caption: {
      zh: '机制结构图解：多层亚克力板物理重力坠落 × 顶部颜色收纳盒',
      en: 'Gameplay schematic: Multi-layer acrylic plate gravity drop paired with color-matched screw boxes.',
      ja: 'ゲーム構造図解：多層アクリル板の物理落下×上部カラーボックス収納。',
    },
    subcaption: {
      zh: '架构示意 · 2D 物理拆解消除与卡槽 IAA 变现闭环',
      en: 'Architecture Schematic · 2D Physics Unscrew & Slot IAA Loop',
    },
    annotations: [
      {
        id: '01',
        x: 50,
        y: 52,
        label: { zh: '物理重力坠落解压爽点', en: 'Gravity Drop Payoff' },
        detail: {
          zh: '拧下最后一颗固定螺丝瞬间玻璃板自由坠落，形成强烈解压正反馈。',
          en: 'Removing the final bolt drops the acrylic plate with crisp tactile feedback.',
        },
      },
      {
        id: '02',
        x: 72,
        y: 22,
        label: { zh: '5 孔暂存区激励视频卡点', en: '5-Hole Buffer IAA Gate' },
        detail: {
          zh: '颜色不匹配螺丝被迫占满暂存孔，高频触发「加孔/清空」激励广告。',
          en: 'Mismatched screws fill the buffer holes, triggering high-frequency ad unlocks.',
        },
      },
    ],
  },
  {
    key: 'ghost_td',
    gameName: '幽冥塔防：魂器觉醒',
    slugs: ['ghost-td-soul-awakening-micro-15m'],
    schematicKind: 'coop_td',
    accentColor: '#4338CA',
    caption: {
      zh: '机制结构图解：上下双人联机共享外圈赛道 × 随机魂器合成召唤',
      en: 'Gameplay schematic: Split-screen 2P co-op shared perimeter track with random relic summoning.',
      ja: 'ゲーム構造図解：上下2人協力の共有外周トラック×ランダム召喚合成。',
    },
    subcaption: {
      zh: '架构示意 · 国风暗黑 LDlike 双人协作随机塔防',
      en: 'Architecture Schematic · Co-op LDlike Random Summon TD',
    },
    annotations: [
      {
        id: '01',
        x: 50,
        y: 32,
        label: { zh: '双人同屏协作防爆怪压力', en: 'Shared Monster Cap Tension' },
        detail: {
          zh: '100 只场上怪物上限让队友出红卡时全屏欢呼，强社交情绪拉动次留。',
          en: 'Shared 100-mob cap creates intense co-op excitement when mythics drop.',
        },
      },
      {
        id: '02',
        x: 50,
        y: 78,
        label: { zh: '赌狗祈愿概率博弈按钮', en: 'High-Variance Summon Gamble' },
        detail: {
          zh: '高风险高回报的魂器祈愿替代平稳升级，放大情绪过山车体验。',
          en: 'High-variance epic gambles create emotional peaks and replay loops.',
        },
      },
    ],
  },
  {
    key: 'rhythm_dungeon',
    gameName: '节奏地牢：节拍斩',
    slugs: ['rhythm-dungeon-micro-15m'],
    schematicKind: 'rhythm_rogue',
    accentColor: '#BE123C',
    caption: {
      zh: '机制结构图解：底部双侧节拍判定线 × 同步方格地牢回合斩击',
      en: 'Gameplay schematic: Dual-beat timing bar synced to grid-based dungeon slashes.',
    },
    subcaption: {
      zh: '架构示意 · 单指点按节拍肉鸽 + 低美术像素风',
      en: 'Architecture Schematic · One-Tap Beat Roguelike',
    },
    annotations: [
      {
        id: '01',
        x: 50,
        y: 78,
        label: { zh: '单指宽容判定节拍轨', en: 'Forgiving One-Tap Beat Bar' },
        detail: {
          zh: '放宽 Perfect 窗口并弱化失误惩罚，让非音游玩家也能打出连击爽感。',
          en: 'Generous timing windows let casual players chain satisfying beat combos.',
        },
      },
    ],
  },
  {
    key: 'swordsman_affix',
    gameName: '大侠坛说：词条构筑',
    slugs: ['swordsman-affix-build-micro-15m'],
    schematicKind: 'ink_affix',
    accentColor: '#0F172A',
    caption: {
      zh: '机制结构图解：水墨极简战报流 × 三选一武学词条连锁乘区',
      en: 'Gameplay schematic: Minimal ink combat log paired with 3-choice martial affix synergies.',
    },
    subcaption: {
      zh: '架构示意 · 零重度美术门槛的纯词条构筑黑马',
      en: 'Architecture Schematic · Zero-Art-Barrier Text Roguelike BD',
    },
    annotations: [
      {
        id: '01',
        x: 50,
        y: 55,
        label: { zh: '词条连锁乘法爆发面板', en: 'Multiplicative Affix Chains' },
        detail: {
          zh: '用极简文字高亮与震动反馈替代昂贵 3D 动作特效，研发成本压缩 80%。',
          en: 'Crisp typography & hit-stop replace expensive 3D art, cutting production cost ~80%.',
        },
      },
    ],
  },
  {
    key: 'alloy_breakout',
    gameName: '合金突围：零号撤离',
    slugs: ['alloy-breakout-micro-15m'],
    schematicKind: 'topdown_extract',
    accentColor: '#1D4ED8',
    caption: {
      zh: '机制结构图解：俯视角弹幕走位射击 × 撤离倒计时与保险箱格',
      en: 'Gameplay schematic: Top-down bullet-dodge combat with extraction countdown & safe-box slots.',
    },
    subcaption: {
      zh: '架构示意 · 俯视角弹幕射击融合撤离收益锁定',
      en: 'Architecture Schematic · Top-Down Shooter × Extraction Safe-Box',
    },
    annotations: [
      {
        id: '01',
        x: 48,
        y: 48,
        label: { zh: '局内保险箱格防挫败设计', en: 'Safe-Box Frustration Buffer' },
        detail: {
          zh: '免费 2 格保险箱 + 月卡扩容 4 格，化解休闲用户撤离失败全损的弃坑痛点。',
          en: '2 free safe-box slots + monthly pass expansion soften wipeout churn.',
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
