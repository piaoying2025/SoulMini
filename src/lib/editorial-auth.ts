/**
 * Pure editorial gate verification helpers:
 * - Current local YYYYMMDD verification (accepts YYYYMMDD, YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD, YYYY年MM月DD日)
 * - 5-click rapid tap detector for hidden editorial studio entry
 */

export function formatExpectedDateCompact(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function normalizeDateCodeInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Support YYYY-M-D, YYYY/M/D, YYYY.M.D, YYYY年M月D日
  const separated = trimmed.match(/^(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})\s*日?$/);
  if (separated) {
    const [, y, m, d] = separated;
    return `${y}${m.padStart(2, '0')}${d.padStart(2, '0')}`;
  }

  // Exact 8-digit YYYYMMDD
  if (/^\d{8}$/.test(trimmed)) {
    return trimmed;
  }

  return '';
}

export function verifyEditorialDateCode(input: string, now: Date = new Date()): boolean {
  const normalized = normalizeDateCodeInput(input);
  if (!normalized) return false;
  return normalized === formatExpectedDateCompact(now);
}

export function recordBrandTap(
  timestamps: number[],
  nowMs: number,
  requiredCount = 5,
  windowMs = 3500
): { nextTimestamps: number[]; triggered: boolean } {
  const recent = timestamps.filter((t) => nowMs - t <= windowMs);
  recent.push(nowMs);
  if (recent.length >= requiredCount) {
    return { nextTimestamps: [], triggered: true };
  }
  return { nextTimestamps: recent, triggered: false };
}
