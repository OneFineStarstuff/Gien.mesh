import { createSeededRng } from './prng.ts';

export type RiskHistorySourceTag = 'SIMULATED_BASELINE' | 'TELEMETRY_SYNC';

export interface SystemicRiskHistoryRecord {
  id: string;
  ownerUid: string;
  dateLabel: string;
  dayIndex: number;
  gSri: number;
  pDoom: number;
  sSys: number;
  sourceTag: RiskHistorySourceTag;
  createdAt?: unknown;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function addDaysIso(baseIsoDate: string, deltaDays: number): string {
  const parsed = Date.parse(`${baseIsoDate}T00:00:00Z`);
  const baseMs = Number.isNaN(parsed) ? Date.UTC(2026, 10, 25) : parsed;
  const d = new Date(baseMs + deltaDays * 86400000);
  return d.toISOString().slice(0, 10);
}

/**
 * Generates deterministic 30-day synthetic G-SRI and p(doom) trend points (zero Math.random).
 */
export function generateDeterministicRiskHistory(
  days = 30,
  endDateIso = '2026-11-25',
  seedLabel = 'GIEN-30D-RISK-HISTORY',
  ownerUid = 'synthetic-local'
): SystemicRiskHistoryRecord[] {
  const safeDays = Math.min(365, Math.max(1, Math.round(days)));
  const rng = createSeededRng(
    seedLabel.split('').reduce((acc, ch) => ((acc * 31) ^ ch.charCodeAt(0)) >>> 0, 0x20261125)
  );

  const records: SystemicRiskHistoryRecord[] = [];
  for (let i = 0; i < safeDays; i++) {
    const dateLabel = addDaysIso(endDateIso, i - (safeDays - 1));
    const wave = Math.sin((i / safeDays) * Math.PI * 2.2) * 0.022;
    const jitterA = (rng() - 0.5) * 0.018;
    const jitterB = (rng() - 0.5) * 0.00012;

    const gSri = Number(clampUnit(0.308 + wave + jitterA).toFixed(4));
    const pDoom = Number(clampUnit(0.00072 + wave * 0.0021 + jitterB).toFixed(6));
    const sSys = Number(clampUnit(0.242 + wave * 0.72 + jitterA * 0.6).toFixed(4));

    records.push({
      id: `SRH-${dateLabel}-${String(i).padStart(2, '0')}`,
      ownerUid,
      dateLabel,
      dayIndex: i,
      gSri,
      pDoom,
      sSys,
      sourceTag: 'SIMULATED_BASELINE',
    });
  }

  return records;
}

/**
 * Normalizes and validates outgoing Firestore telemetry points against firebase-blueprint.json bounds.
 */
export function sanitizeRiskHistoryPoint(
  input: Omit<SystemicRiskHistoryRecord, 'createdAt'>
): Omit<SystemicRiskHistoryRecord, 'createdAt'> {
  const cleanId = input.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  const safeId = VALID_ID_REGEX.test(cleanId) && cleanId.length > 0 ? cleanId : `SRH-${input.dayIndex}`;
  const safeOwnerUid = (input.ownerUid || '').trim().slice(0, 128);
  const safeDateLabel = DATE_REGEX.test(input.dateLabel) ? input.dateLabel.slice(0, 32) : '2026-11-25';
  const safeDayIndex = Math.min(365, Math.max(0, Math.round(input.dayIndex)));
  const safeGSri = Number(clampUnit(input.gSri).toFixed(4));
  const safePDoom = Number(clampUnit(input.pDoom).toFixed(6));
  const safeSSys = Number(clampUnit(input.sSys).toFixed(4));
  const safeSourceTag: RiskHistorySourceTag =
    input.sourceTag === 'TELEMETRY_SYNC' ? 'TELEMETRY_SYNC' : 'SIMULATED_BASELINE';

  return {
    id: safeId,
    ownerUid: safeOwnerUid,
    dateLabel: safeDateLabel,
    dayIndex: safeDayIndex,
    gSri: safeGSri,
    pDoom: safePDoom,
    sSys: safeSSys,
    sourceTag: safeSourceTag,
  };
}
