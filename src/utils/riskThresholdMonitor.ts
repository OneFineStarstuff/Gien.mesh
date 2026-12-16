import { RiskIndexItem } from '../types/index.ts';

export type ThresholdBreachSeverity = 'CRITICAL' | 'WARNING';

export interface RiskThresholdBreach {
  indexId: string;
  riskId: string;
  name: string;
  value: number;
  threshold: number;
  exceedanceRatio: number;
  severity: ThresholdBreachSeverity;
  decimals: number;
  citation: string;
  mitigationAction: string;
}

/**
 * Canonical statutory thresholds across all 12 GIEN systemic risk indices.
 * Explicit thresholds include p(doom) > 0.001 and S_sys > 0.35.
 */
export const PREDEFINED_INDEX_THRESHOLDS: Record<string, number> = {
  s_sys: 0.35,
  g_sri: 0.40,
  c_sri: 0.30,
  cgr_i: 0.25,
  ccr_i: 0.20,
  g_sri_vii: 0.50,
  a_sri: 0.45,
  p_sri: 0.15,
  p_doom: 0.001,
  p_doom_kernel: 0.0001,
  delta_drift: 0.05,
  delta_oscal: 0.02,
};

const CRITICAL_PRIORITY_IDS = new Set([
  's_sys',
  'p_doom',
  'p_doom_kernel',
  'cgr_i',
]);

export function resolveThresholdCeiling(item: RiskIndexItem): number {
  const normalizedId = item.id.toLowerCase();
  return PREDEFINED_INDEX_THRESHOLDS[normalizedId] ?? item.threshold;
}

export function formatRiskMetricValue(value: number, decimals: number): string {
  return Number.isFinite(value) ? value.toFixed(decimals) : '0.000';
}

/**
 * Evaluates all live systemic risk indices against their predefined statutory thresholds.
 * Returns active breaches ordered by severity (CRITICAL first) and exceedance ratio descending.
 */
export function evaluateRiskThresholdBreaches(
  indices: RiskIndexItem[]
): RiskThresholdBreach[] {
  const breaches: RiskThresholdBreach[] = [];

  for (const item of indices) {
    const normalizedId = item.id.toLowerCase();
    const threshold = resolveThresholdCeiling(item);
    if (!Number.isFinite(item.value) || !Number.isFinite(threshold) || threshold <= 0) {
      continue;
    }

    if (item.value > threshold) {
      const exceedanceRatio = item.value / threshold;
      const isCritical =
        CRITICAL_PRIORITY_IDS.has(normalizedId) ||
        exceedanceRatio >= 1.15 ||
        item.status === 'CRITICAL';
      const decimals = normalizedId.includes('doom') ? 6 : 3;

      breaches.push({
        indexId: item.id,
        riskId: item.symbol || item.id,
        name: item.name,
        value: item.value,
        threshold,
        exceedanceRatio,
        severity: isCritical ? 'CRITICAL' : 'WARNING',
        decimals,
        citation: item.regulatoryMappings[0] || 'Protocol SGR-028 §3.1',
        mitigationAction:
          item.remediationTriggers ||
          'Automated supervisory containment protocols armed.',
      });
    }
  }

  return breaches.sort((a, b) => {
    if (a.severity !== b.severity) {
      return a.severity === 'CRITICAL' ? -1 : 1;
    }
    return b.exceedanceRatio - a.exceedanceRatio;
  });
}

/**
 * Computes edge-triggered threshold transitions so new breaches (or escalations from
 * WARNING to CRITICAL) emit notifications immediately without duplicate steady-state spam.
 */
export function computeThresholdTransitions(
  previousStates: Record<string, ThresholdBreachSeverity>,
  currentBreaches: RiskThresholdBreach[]
): {
  triggered: RiskThresholdBreach[];
  nextStates: Record<string, ThresholdBreachSeverity>;
} {
  const triggered: RiskThresholdBreach[] = [];
  const nextStates: Record<string, ThresholdBreachSeverity> = {};

  for (const breach of currentBreaches) {
    nextStates[breach.indexId] = breach.severity;
    const prev = previousStates[breach.indexId];
    if (!prev || (prev === 'WARNING' && breach.severity === 'CRITICAL')) {
      triggered.push(breach);
    }
  }

  return { triggered, nextStates };
}

export function buildBreachSignature(breaches: RiskThresholdBreach[]): string {
  return breaches
    .map((b) => `${b.indexId}:${b.severity}`)
    .sort()
    .join('|');
}
