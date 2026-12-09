import type Database from 'better-sqlite3';
import type { LocaleCode } from '../lib/i18n';
import { DEMO_ARTICLE_TRANSLATIONS } from './seed-translations-articles';

const DEMO_RADAR_BRIEFS_2026_12_07: Partial<Record<LocaleCode, string>> = {
  en: '2026-12-07 Snapshot: Bestseller Top 3 remain Whiteout Survival, BangBang Survivor, and Nobody\'s Adventure Chop-Chop; Popular Top 3 are Grab the Goose, Screw Battle, and Whiteout Survival. New entries: Dark Zone Loot Squad (Bestseller #19) and Night Shift Convenience (Popular #18). Biggest movers: Backpack Brawl Mini (+28 to #8) and Wasteland Train Conductor (+44 over 3d). Dual-board divergence highlights Grab the Goose & Screw Battle (High Traffic / Light Monetization) vs. Nobody\'s Adventure (High ARPU / Core UA).',
  'zh-TW': '2026-12-07 榜單速報：暢銷前三由《無盡冬日》《向殭屍開砲》《尋道大千》穩守；人氣前三為《抓大鵝》《打螺絲大作戰》《無盡冬日》。新遊破冰：《暗區摸金小隊》（暢銷 #19）、《夜班便利店物語》（人氣 #18）。黑馬躍升：《背包亂鬥Mini》單日 +28 衝上 #8，《廢土列車長》3 日累升 +44。雙榜背離聚焦《抓大鵝》《打螺絲大作戰》（高流量/待深挖變現）與《尋道大千》（高ARPU/核心洗量型）。',
  ja: '2026-12-07 速報：売上Top3は『無尽冬日』『ゾンビに砲撃』『尋道大千』、人気Top3は『ガチョウ掴み』『ネジ外し大作戦』『無尽冬日』。新作は『暗区トレジャー小隊』（売上#19）、『夜勤コンビニ物語』（人気#18）がランクイン。急上昇は『バックパック乱闘Mini』（前日比+28位で#8）。二榜乖離では『ガチョウ掴み』が高流入・マネタイズ余地枠として注目。',
  ko: '2026-12-07 속보: 매출 Top3는 무진동일·좀비포격·심도대천, 인기 Top3는 거위잡기·나사풀기 대작전·무진동일입니다. 신규 진입은 암구 루팅 스쿼드(매출 #19)·야간 편의점 이야기(인기 #18), 급상승은 백팩 난투 Mini(하루 +28위로 #8)입니다. 양대 차트 괴리에서는 거위잡기(고트래픽/수익화 여지)와 심도대천(고ARPU/핵심 모객)이 뚜렷합니다.',
  vi: 'Bản tin 2026-12-07: Top 3 Doanh thu là Vô Tận Đông Nhật, Bắn Zombie, Tầm Đạo Đại Thiên; Top 3 Phổ biến là Bắt Ngỗng, Tháo Ốc Vít, Vô Tận Đông Nhật. Tân binh nổi bật: Đội Săn Kho Báu (#19 Doanh thu) và Cửa Hàng Tiện Lợi Ca Đêm (#18 Phổ biến). Ngựa ô: Backpack Brawl Mini tăng +28 bậc lên #8.',
  th: 'สรุปอันดับ 2026-12-07: Top 3 ทำเงินได้แก่ Whiteout Survival, BangBang Survivor, Nobody\'s Adventure; Top 3 ยอดนิยมได้แก่ Grab the Goose, Screw Battle, Whiteout Survival เกมใหม่เข้าแรง: Dark Zone Loot Squad (#19 ทำเงิน) และ Night Shift Convenience (#18 ยอดนิยม) ม้ามืด: Backpack Brawl Mini พุ่ง +28 อันดับขึ้น #8',
  id: 'Ringkasan 2026-12-07: Top 3 Terlaris diisi Whiteout Survival, BangBang Survivor, Nobody\'s Adventure; Top 3 Populer: Grab the Goose, Screw Battle, Whiteout Survival. Pendatang baru: Dark Zone Loot Squad (#19 Terlaris) & Night Shift Convenience (#18 Populer). Kuda hitam: Backpack Brawl Mini melonjak +28 ke #8.',
  es: 'Resumen 2026-12-07: Top 3 Ingresos: Whiteout Survival, BangBang Survivor, Nobody\'s Adventure; Top 3 Popularidad: Grab the Goose, Screw Battle, Whiteout Survival. Nuevos ingresos: Dark Zone Loot Squad (#19) y Night Shift Convenience (#18). Mayor ascenso: Backpack Brawl Mini (+28 hasta #8).',
  'pt-BR': 'Resumo 2026-12-07: Top 3 Receita: Whiteout Survival, BangBang Survivor, Nobody\'s Adventure; Top 3 Populares: Grab the Goose, Screw Battle, Whiteout Survival. Estreias: Dark Zone Loot Squad (#19) e Night Shift Convenience (#18). Destaque em alta: Backpack Brawl Mini (+28 para #8).',
};

export function composeLocalizedFallbackBrief(params: {
  locale: LocaleCode;
  snapshotDate: string;
  eventCount: number;
  bestsellerTop3: string[];
  popularTop3: string[];
}): string {
  const best = params.bestsellerTop3.join(', ') || '-';
  const pop = params.popularTop3.join(', ') || '-';
  switch (params.locale) {
    case 'zh-TW':
      return `${params.snapshotDate} 榜單數據已入庫，暢銷前三：${best}；人氣前三：${pop}。共監測到 ${params.eventCount} 條異動與雙榜背離訊號。`;
    case 'en':
      return `${params.snapshotDate} snapshot ingested. Bestseller Top 3: ${best}; Popular Top 3: ${pop}. ${params.eventCount} movement & dual-board divergence signals detected.`;
    case 'ja':
      return `${params.snapshotDate} のランキングを取込済み。売上Top3：${best}／人気Top3：${pop}。計 ${params.eventCount} 件の急変動・乖離シグナルを検知。`;
    case 'ko':
      return `${params.snapshotDate} 차트 스냅샷 반영 완료. 매출 Top3: ${best} / 인기 Top3: ${pop}. 총 ${params.eventCount}건의 급등·괴리 시그널 감지.`;
    case 'vi':
      return `Dữ liệu ngày ${params.snapshotDate}: Top 3 Doanh thu: ${best}; Top 3 Phổ biến: ${pop}. Ghi nhận ${params.eventCount} tín hiệu biến động & phân kỳ.`;
    case 'th':
      return `ข้อมูลวันที่ ${params.snapshotDate}: Top 3 ทำเงิน: ${best}; Top 3 ยอดนิยม: ${pop} ตรวจพบ ${params.eventCount} สัญญาณความเคลื่อนไหว`;
    case 'id':
      return `Snapshot ${params.snapshotDate}: Top 3 Terlaris: ${best}; Top 3 Populer: ${pop}. Terdeteksi ${params.eventCount} sinyal lonjakan & divergensi.`;
    case 'es':
      return `Corte ${params.snapshotDate}: Top 3 Ingresos: ${best}; Top 3 Popularidad: ${pop}. Se detectaron ${params.eventCount} señales de movimiento y divergencia.`;
    case 'pt-BR':
      return `Snapshot ${params.snapshotDate}: Top 3 Receita: ${best}; Top 3 Populares: ${pop}. ${params.eventCount} sinais de variação e divergência detectados.`;
    default:
      return `${params.snapshotDate} 榜单数据已入库，畅销前三：${best}；人气前三：${pop}。共监测到 ${params.eventCount} 条异动与双榜背离信号。`;
  }
}

export function seedDemoTranslationsIfMissing(db: Database.Database): void {
  const insBrief = db.prepare(
    `INSERT OR IGNORE INTO radar_brief_translations (snapshot_date, locale, content, generated_by)
     VALUES (?, ?, ?, 'RULE_ENGINE')`
  );
  const insContent = db.prepare(
    `INSERT OR IGNORE INTO content_translations (entity_type, entity_key, locale, payload_json, generated_by)
     VALUES (?, ?, ?, ?, 'PRE_SEEDED')`
  );

  db.transaction(() => {
    for (const [locale, content] of Object.entries(DEMO_RADAR_BRIEFS_2026_12_07)) {
      if (content) insBrief.run('2026-12-07', locale, content);
    }
    for (const entry of DEMO_ARTICLE_TRANSLATIONS) {
      insContent.run(entry.entity_type, entry.entity_key, entry.locale, JSON.stringify(entry.payload));
    }
  })();
}
