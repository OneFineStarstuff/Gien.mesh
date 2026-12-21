import { AutonomousAgent, RiskIndexItem } from '../types/index.ts';
import {
  evaluateRiskThresholdBreaches,
  formatRiskMetricValue,
} from './riskThresholdMonitor.ts';

export type SystemAlertStreamKind = 'BREACH' | 'P_DOOM' | 'AGENT_DRIFT';
export type SystemAlertStreamSeverity = 'CRITICAL' | 'WARNING' | 'INFO';

export interface SystemAlertStreamItem {
  id: string;
  kind: SystemAlertStreamKind;
  severity: SystemAlertStreamSeverity;
  title: string;
  metricLabel: string;
  currentValueText: string;
  thresholdText: string;
  citation: string;
  agentId?: string;
  timestampUtc: string;
  recommendedAction: string;
}

export const ADMIN_CONTAINMENT_ROLES = ['REGULATOR', 'EXECUTIVE', 'ENGINEER'] as const;

export function canTriggerContainment(role: string): boolean {
  return (ADMIN_CONTAINMENT_ROLES as readonly string[]).includes(role);
}

/**
 * Builds deterministic real-time alert stream items covering:
 *  - Statutory risk threshold breaches across all 12 indices
 *  - p(doom) spike detection (absolute value >= 75% of ceiling or sharp positive delta)
 *  - Autonomous agent drift alerts (ASA-01..12 where driftDelta >= 0.030)
 */
export function buildSystemAlertStreamItems(
  indices: RiskIndexItem[],
  agents: AutonomousAgent[],
  timestampUtc: string
): SystemAlertStreamItem[] {
  const items: SystemAlertStreamItem[] = [];

  // 1. Threshold Breaches
  const breaches = evaluateRiskThresholdBreaches(indices);
  for (const b of breaches) {
    const isPDoom = b.indexId.toLowerCase().includes('doom');
    items.push({
      id: `BREACH-${b.indexId}`,
      kind: isPDoom ? 'P_DOOM' : 'BREACH',
      severity: b.severity === 'CRITICAL' ? 'CRITICAL' : 'WARNING',
      title: isPDoom
        ? `p(doom) Tail-Risk Spike Breach (${b.riskId})`
        : `Risk Threshold Breach (${b.riskId})`,
      metricLabel: b.name,
      currentValueText: formatRiskMetricValue(b.value, b.decimals),
      thresholdText: formatRiskMetricValue(b.threshold, b.decimals),
      citation: b.citation,
      timestampUtc,
      recommendedAction: b.mitigationAction,
    });
  }

  // 2. Proactive p(doom) Spike Watch (even before formal ceiling breach)
  const pDoomIndex = indices.find(i => i.id.toLowerCase().includes('doom'));
  if (pDoomIndex && !items.some(i => i.id === `BREACH-${pDoomIndex.id}`)) {
    const trend = Array.isArray(pDoomIndex.trend) ? pDoomIndex.trend : [];
    const baseline = trend.length > 0 ? trend[0] : pDoomIndex.value;
    const pctDelta = baseline > 0 ? ((pDoomIndex.value - baseline) / baseline) * 100 : 0;
    const ratio = pDoomIndex.threshold > 0 ? pDoomIndex.value / pDoomIndex.threshold : 0;
    if (ratio >= 0.65 || pctDelta >= 12) {
      items.push({
        id: `PDOOM-SPIKE-${pDoomIndex.id}`,
        kind: 'P_DOOM',
        severity: ratio >= 0.85 || pctDelta >= 25 ? 'CRITICAL' : 'WARNING',
        title: `p(doom) Acceleration Watch (+${pctDelta.toFixed(1)}%)`,
        metricLabel: pDoomIndex.name,
        currentValueText: formatRiskMetricValue(pDoomIndex.value, 6),
        thresholdText: formatRiskMetricValue(pDoomIndex.threshold, 6),
        citation: 'CFE-1.0 CI-001 / Interstellar Accord §7',
        timestampUtc,
        recommendedAction:
          'Freeze speculative weight updates and escalate to SAFEGUARD verification.',
      });
    }
  }

  // 3. Autonomous Agent Drift Alerts
  for (const agent of agents) {
    if (agent.containmentStatus === 'QUARANTINED') continue;
    if (agent.driftDelta >= 0.03 || agent.containmentStatus === 'DRIFTING') {
      const isCritical = agent.driftDelta >= 0.05;
      items.push({
        id: `DRIFT-${agent.id}`,
        kind: 'AGENT_DRIFT',
        severity: isCritical ? 'CRITICAL' : 'WARNING',
        title: `Agent Drift Alert: ${agent.id} (${agent.cluster})`,
        metricLabel: `${agent.role} KL-Divergence Δ_drift`,
        currentValueText: agent.driftDelta.toFixed(3),
        thresholdText: '0.050',
        citation: 'EU AI Act Art. 14(4) / CFE-1.0 CI-014',
        agentId: agent.id,
        timestampUtc,
        recommendedAction: `Quarantine ${agent.id} and enforce deterministic sandbox throttling.`,
      });
    }
  }

  // Sort CRITICAL first, then WARNING, then INFO
  const rank: Record<SystemAlertStreamSeverity, number> = {
    CRITICAL: 0,
    WARNING: 1,
    INFO: 2,
  };
  return items.sort((a, b) => rank[a.severity] - rank[b.severity]);
}
