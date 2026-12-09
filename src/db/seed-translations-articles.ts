import type { LocaleCode } from '../lib/i18n';
import type { TranslatedReportPayload, TranslatedTeardownPayload } from '../lib/types';

export interface DemoContentTranslation {
  entity_type: 'TEARDOWN' | 'REPORT';
  entity_key: string;
  locale: LocaleCode;
  payload: TranslatedTeardownPayload | TranslatedReportPayload;
}

export const DEMO_ARTICLE_TRANSLATIONS: DemoContentTranslation[] = [
  {
    entity_type: 'TEARDOWN',
    entity_key: 'backpack-brawl-mini-deep-dive',
    locale: 'en',
    payload: {
      title: 'Backpack Brawl Mini Deep Dive: Compressing Grid Inventory Strategy into 180s One-Handed Hybrid Sessions',
      soul_hook:
        'Replaces dense stat sheets with spatial grid puzzles + async auto-battle, delivering a tidy-up-to-power-spike loop within the first 90 seconds.',
      feasibility_reasons: {
        art: 'Flat 2D item icons and clean grid borders; 1 senior UI/2D artist can finish an MVP asset pack in ~3 weeks.',
        mechanic: 'Grid occupancy checks and adjacency synergy triggers with zero physics overhead—very clean engineering scope.',
        ua: '"Fitting a legendary axe into the last 2 slots" creates instant visual tension and strong UA CTR.',
        depth: 'Mid/late-game relies on merge trees and seasonal affix rotations; ongoing balancing is needed to avoid one-meta dominance.',
      },
      sections_json: [
        {
          key: 'first_15m',
          title: 'First 15 Minutes Flow & Friction Timeline',
          subtitle: '0–1m Hook / 1–5m First Payoff / 5–15m First Monetization Gate',
          md: `### 0–1m: Zero-Text Grid Onboarding\nNo story cutscene—the opening screen drops players into a 4×3 starter bag with 3 glowing weapons. Dragging the Short Sword next to the Whetstone triggers a +120% attack speed link animation and finishes a 10-second auto-battle within 30 seconds.\n\n### 1–5m: Merge Evolution & Spatial Tension\nRound 2 drops a 4-slot purple greataxe that cannot fit the L-shaped gap. The tutorial introduces grid expansion and 2-of-a-kind weapon merges, triggering the first full-screen crit wipe by minute 4.\n\n### 5–15m: First IAA & IAP Gates\nRound 6 rolls a key synergy relic while the player is 2 gold short, surfacing a **"Watch 15s ad to lock & claim"** offer (1st IAA gate). After clearing or narrowly losing Round 8 around minute 12, a ¥6 starter bundle offers +2 permanent slots and a legendary blueprint (1st IAP gate).`,
        },
        {
          key: 'core_loop',
          title: 'Core Gameplay Loop',
          subtitle: 'Prep Trade-offs → Async Auto-Battle → Grid Expansion & Merge Build',
          md: `- **One-Handed Pacing**: Zero countdown pressure during prep; full auto-battle with 2×/3× speed keeping each round to 12–18 seconds.\n- **Risk-Reward Tension**: Limited gold forces constant trade-offs between buying extra grid slots versus rerolling for high-tier merges.\n- **Visible Power Feedback**: Adjacency synergies light up animated link beams across tiles, turning hidden math multipliers into tactile visual payoff.`,
        },
        {
          key: 'monetization',
          title: 'System Architecture & Monetization Loop',
          subtitle: 'Hybrid Monetization (est. ~42% IAA / ~58% IAP, observed)',
          md: `- **Meta Progression**: Three lean tracks—starter bag skins (unique grid layouts), blueprint upgrades (permanent ATK/HP%), and seasonal relics.\n- **Ad Placements**: 3 free shop rerolls, battle revive +2 free slots, and 2× blueprint shards on run end (observed ~5–7 rewarded views/DAU).\n- **IAP Ladder**: ¥6 starter pack → ¥30 monthly pass (ad-skip tickets + 2× speed) → ¥68 battle pass → blueprint gacha packs, anchored by async ladder competition from Day 7.`,
        },
        {
          key: 'kill_factors',
          title: 'Kill Factors & Risks for Small Teams',
          subtitle: '3 hidden pitfalls before greenlighting a clone',
          md: `1. **Fast Meta Convergence**: Once players solve Frost-Thorns or Speed-Poison, build curiosity drops by Day 14 without bi-weekly affix updates.\n2. **Crowded UA Creative Space**: Backpack puzzle ads are heavily saturated in H2 2026; clones without a distinct theme hook (e.g., mecha circuits or alchemy) face inverted CPA.\n3. **Late-Game Stat Bloat**: When meta blueprints exceed 55% of total power, clever grid placement loses impact and core players churn in Week 3.`,
        },
      ],
      tags: ['Backpack-like', 'Hybrid', 'One-Handed', 'Spatial Grid', 'Async PvP'],
    },
  },
  {
    entity_type: 'TEARDOWN',
    entity_key: 'backpack-brawl-mini-deep-dive',
    locale: 'ja',
    payload: {
      title: '『バックパック乱闘Mini』徹底拆解：180秒片手セッションに圧縮した空間管理×ハイブリッド収益モデル',
      soul_hook: '複雑な数値画面を「マス目パズル＋非同期オートバトル」に置換し、開始90秒で整理の快感から火力爆発まで完結させる設計。',
      feasibility_reasons: {
        art: 'フラットな2Dアイコンと明確なマス枠で、UI/2Dデザイナー1名×3週間でMVP制作が可能。',
        mechanic: 'グリッド占有判定と隣接シナジー発火が中核で、物理演算不要のため実装負荷が低い。',
        ua: '「残り2マスに伝説武器をねじ込む」構図が広告CTRと直結する強い訴求力を持つ。',
        depth: '中長期は合成ツリーとシーズン特性の更新に依存し、一強環境を防ぐ継続調整が必須。',
      },
      sections_json: [
        {
          key: 'first_15m',
          title: '開始15分の心流と課金・広告フック',
          subtitle: '0–1分フック / 1–5分初回快感 / 5–15分初回マネタイズ接点',
          md: `### 0–1分：テキスト説明ゼロの即プレイ導入\n起動直後に4×3バッグと発光武器3種を提示。短剣を砥石の星マスに隣接させると+120%攻撃速度リンクが発火し、30秒以内に初戦オートバトルを完走。\n\n### 1–5分：合成進化と空間ジレンマ\n第2ラウンドでL字空きに収まらない4マス斧がドロップし、拡張マス配置と同種合成を自然に学習。\n\n### 5–15分：初回リワード動画と初回課金\n第6ラウンドで金貨2枚不足時に「15秒広告でロック＆獲得」、12分時点で初回課金パック（永久+2マス＋伝説設計図）を提示。`,
        },
        {
          key: 'core_loop',
          title: 'コアループ（Core Loop）',
          subtitle: '配置戦略 → 非同期オート戦闘 → マス拡張＆合成構築',
          md: `- **片手操作テンポ**：準備フェーズは時間制限なしで試行錯誤可能、戦闘は2倍・3倍速で12–18秒決着。\n- **限られた金貨の配分**：マス拡張とショップ更新の二択が毎ターン密度の高い意思決定を生む。`,
        },
        {
          key: 'monetization',
          title: 'システム構成とマネタイズ循環',
          subtitle: 'ハイブリッド収益（観測推定：IAA約42% / IAP約58%）',
          md: `- **アウトゲーム成長**：バッグスキン、設計図強化、シーズン遺物の3本柱。\n- **広告＆課金導線**：無料更新・復活+2マス・報酬2倍に加え、6元初回パック→月パス→シーズンパスで中長期ARPUを牽引。`,
        },
        {
          key: 'kill_factors',
          title: '反面教師・開発リスク（Kill Factors）',
          subtitle: '中小チームが立項前に警戒すべき3点',
          md: `1. **ビルド環境の早期固定化**：隔週ペースの特性ローテがないと14日目以降に離脱が加速。\n2. **広告クリエイティブ過密**：差別化テーマ（機甲回路や錬金術など）なしの単純模倣はCPAが悪化しやすい。\n3. **アウトゲーム数値膨張**：育成比率が55%を超えると配置戦略の面白さが希薄化する。`,
        },
      ],
      tags: ['バックパック系', 'ハイブリッド', '片手縦画面', '空間管理', '非同期PvP'],
    },
  },
  {
    entity_type: 'REPORT',
    entity_key: '2026-W49',
    locale: 'en',
    payload: {
      title: '2026 W49 Dual-Board Intelligence: Fast Extraction & Backpack Grid Strategy Break Through',
      summary:
        'Bestseller–Popular overlap rose to 36.0% this week. Hybrid-monetized newcomers claimed 4 fresh seats inside Bestseller Top 30 as pure loot-box idlers yield share to light-tactical spatial & extraction loops.',
      body_md: `### 1. Core Dual-Board Takeaways\nWeChat Mini Games showed a clear shift toward **"high-interaction micro-innovation challenging pure stat idlers."** Beneath the immovable Top 3 (Whiteout Survival, BangBang Survivor, Nobody's Adventure), mid-tier rankings reshuffled sharply: *Backpack Brawl Mini* surged +28 spots to #8 on a new merge season, while portrait 3-minute extraction newcomer *Dark Zone Loot Squad* debuted straight at #19.\n\n### 2. Dual-Board Divergence Breakdown\n1. **High Traffic / Light Monetization**: *Grab the Goose* and *Screw Battle* held Popular #1–#2 while *Night Shift Convenience* rode creepypasta organic sharing to Popular #18—proving low-UA social topics remain fertile ground for 2–5 person indie teams.\n2. **High ARPU / Core UA**: *Nobody's Adventure*, *Three Kingdoms: Ice Age*, and *Top War* sit comfortably in Bestseller Top 11 yet outside Popular Top 80, driven by legacy whale retention and targeted UA where small teams lack ROI headroom.\n\n### 3. Actionable Recommendations for Small Teams\n- **Prototype a 3-Minute High-Risk Extraction Loop**: Pair fast loot-and-extract tension with lighter themes (mining, diving, alchemy) instead of realistic military shooters.\n- **Avoid Pure Reskin Backpack TD**: CPA in vanilla backpack-TD rose +14% WoW; only greenlight with an immediate theme/camera hook like *Wasteland Train Conductor*.`,
      dark_horse_highlights: {
        'Backpack Brawl Mini': 'Surged +28 in one day; spatial grid + hybrid monetization broke into Top 10 on both charts.',
        'Dark Zone Loot Squad': 'First entry in 30d straight to Bestseller #19; 3-minute fast extraction scales rapidly.',
        'Wasteland Train Conductor': 'Climbed +44 over 3 days; mobile train-car sim + TD micro-innovation pays off.',
        'Night Shift Convenience': 'Organic creepypasta virality pushed this indie sim straight to Popular #18.',
      },
    },
  },
  {
    entity_type: 'REPORT',
    entity_key: '2026-W49',
    locale: 'ja',
    payload: {
      title: '2026年第49週 二榜クロス分析：「高速脱出シューター」と「空間バックパック」が二軸突破',
      summary:
        '今週の売上・人気両榜の重複率は36.0%へ上昇。ハイブリッド収益の新作4本が売上Top30に入り、純放置ガチャから軽操作戦略への移行が加速しています。',
      body_md: `### 1. 今週の主要トレンド\n今週は**「高インタラクション微革新が純数値放置を押し返す」**構図が鮮明でした。『バックパック乱闘Mini』が新シーズン効果で単日+28位の#8へ急浮上し、3分縦画面脱出ゲームの『暗区トレジャー小隊』が初登場で売上#19に入りました。\n\n### 2. 二榜乖離の読み解き\n- **高流入・マネタイズ余地層**：『ガチョウ掴み』『ネジ外し大作戦』が人気Top2を維持し、『夜勤コンビニ物語』が怪談テーマの自然拡散で人気#18へ。\n- **高ARPU・コア集客層**：『尋道大千』『三国：氷河時代』は売上Top11常連ながら人気80位圏外で、既存大口課金と精密UA依存が顕著です。\n\n### 3. 中小開発チームへの立項提言\n- **3分完結の高リスク脱出プロトタイプを優先検証**：採掘や潜水、魔薬採取など軽テーマとの掛け合わせが有効。\n- **単純リスキンのバックパックTDは慎重判断**：当該領域のCPAは前週比+14%上昇しており、明確な差別化フックが必須です。`,
    },
  },
];
