import type { RiskIndexItem, AutonomousAgent } from '../types/index.ts';
import { defaultDeterministicRng, createSeededRng, hashSeedString } from './prng.ts';

export interface PqcLedgerTelemetry {
  blockHeight: number;
  integrityPct: number;
  txCountLastBlock: number;
  merkleRoot: string;
  lastSealUtc: string;
  pqcSignatureValid: boolean;
}

export interface CrossSectorRiskSnapshot {
  sector: string;
  category: string;
  riskScore: number;
  contagionVelocity: number;
  exposureBln: number;
  status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
  correlatedAgents: string[];
}

export const INITIAL_PQC_LEDGER_TELEMETRY: PqcLedgerTelemetry = {
  blockHeight: 1849204,
  integrityPct: 100.0,
  txCountLastBlock: 142,
  merkleRoot: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a',
  lastSealUtc: '2026-10-20 09:00:00 UTC',
  pqcSignatureValid: true,
};

/**
 * Generates a realistic updated step for the 12 Systemic Risk Indices.
 * Accepts an optional deterministic PRNG function (defaults to defaultDeterministicRng) for unit testing.
 */
export function stepRiskIndices(
  indices: RiskIndexItem[],
  rng: () => number = defaultDeterministicRng
): RiskIndexItem[] {
  return indices.map(idx => {
    const delta = (rng() - 0.5) * (idx.threshold * 0.045);
    const decimals = idx.id.includes('doom') ? 6 : 3;
    let nextVal = Math.max(0.00001, Number((idx.value + delta).toFixed(decimals)));

    if (idx.id === 'delta_drift') {
      nextVal = Math.min(0.049, Math.max(0.018, nextVal));
    } else if (idx.id === 'S_sys' || idx.id === 's_sys') {
      nextVal = Math.min(0.39, Math.max(0.18, nextVal));
    }

    const nextTrend = [...idx.trend.slice(1), nextVal];
    const nextStatus =
      idx.id === 'delta_drift' && nextVal >= 0.04
        ? 'ELEVATED'
        : nextVal >= idx.threshold
          ? 'ELEVATED'
          : 'NOMINAL';

    return {
      ...idx,
      value: nextVal,
      trend: nextTrend,
      status: nextStatus,
    };
  });
}

/**
 * Generates realistic telemetry updates for Autonomous Supervisory Agents (ASA-01..ASA-12).
 */
export function stepAutonomousAgents(
  agents: AutonomousAgent[],
  rng: () => number = defaultDeterministicRng
): AutonomousAgent[] {
  return agents.map(agent => {
    const delta = (rng() - 0.48) * 0.003;
    const newDrift = Math.max(0.001, Number((agent.driftDelta + delta).toFixed(3)));
    let containment = agent.containmentStatus;
    if (newDrift >= 0.045) containment = 'DRIFTING';
    else if (newDrift <= 0.038 && containment === 'DRIFTING') containment = 'NOMINAL';

    return {
      ...agent,
      driftDelta: newDrift,
      containmentStatus: containment,
      interventions24h: rng() > 0.85 ? agent.interventions24h + 1 : agent.interventions24h,
    };
  });
}

/**
 * Generates realistic cross-sector systemic risk transitions across the 8+ planetary sectors.
 */
export function stepCrossSectorRisks(
  sectors: CrossSectorRiskSnapshot[],
  rng: () => number = defaultDeterministicRng
): CrossSectorRiskSnapshot[] {
  return sectors.map(sec => {
    const delta = Math.floor((rng() - 0.5) * 4);
    const nextScore = Math.min(95, Math.max(10, sec.riskScore + delta));
    const status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL' =
      nextScore >= 75 ? 'CRITICAL' : nextScore >= 50 ? 'ELEVATED' : 'NOMINAL';

    return {
      ...sec,
      riskScore: nextScore,
      status,
    };
  });
}

/**
 * Advances PQC WORM Merkle-DAG ledger metrics (block height, tx batch count, integrity, hash).
 */
export function stepPqcLedgerTelemetry(
  current: PqcLedgerTelemetry,
  rng: () => number = defaultDeterministicRng
): PqcLedgerTelemetry {
  const shouldAdvanceBlock = rng() > 0.35;
  const nextHeight = shouldAdvanceBlock ? current.blockHeight + 1 : current.blockHeight;
  const txCount = shouldAdvanceBlock
    ? Math.floor(110 + rng() * 65)
    : current.txCountLastBlock;

  // Compute subtle hash tail shift on new block
  let nextMerkleRoot = current.merkleRoot;
  if (shouldAdvanceBlock) {
    const hexSegment = Math.floor(rng() * 0xffffffff)
      .toString(16)
      .padStart(8, '0');
    nextMerkleRoot = current.merkleRoot.slice(0, 58) + hexSegment;
  }

  // Integrity stays 99.98% - 100.00%
  const integrityJitter = rng() > 0.92 ? 99.99 : 100.0;

  return {
    blockHeight: nextHeight,
    integrityPct: integrityJitter,
    txCountLastBlock: txCount,
    merkleRoot: nextMerkleRoot,
    lastSealUtc: new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC',
    pqcSignatureValid: true,
  };
}

/**
 * Simulates an acute macro-systemic liquidity/compute shock across systemic risk indices.
 */
export function applySystemShock(indices: RiskIndexItem[]): RiskIndexItem[] {
  return indices.map(idx => {
    const isDoom = idx.id.includes('doom');
    const decimals = isDoom ? 6 : 3;
    const multiplier = isDoom ? 1.85 : 1.38;
    const spikedVal = Number(Math.max(idx.threshold * 1.12, idx.value * multiplier).toFixed(decimals));
    const bounded = isDoom
      ? Math.min(0.0045, spikedVal)
      : idx.id === 'delta_drift'
        ? Math.min(0.085, spikedVal)
        : Math.min(0.89, spikedVal);

    return {
      ...idx,
      value: bounded,
      trend: [...idx.trend.slice(1), bounded],
      status: bounded >= idx.threshold * 1.15 ? 'CRITICAL' : 'ELEVATED',
    };
  });
}

/**
 * Simulates cross-sector systemic contagion elevation during a shock event.
 */
export function applyCrossSectorShock(
  sectors: CrossSectorRiskSnapshot[]
): CrossSectorRiskSnapshot[] {
  return sectors.map(sec => {
    const nextScore = Math.min(96, sec.riskScore + 22);
    return {
      ...sec,
      riskScore: nextScore,
      contagionVelocity: Math.min(99, sec.contagionVelocity + 15),
      status: nextScore >= 75 ? 'CRITICAL' : 'ELEVATED',
    };
  });
}

/**
 * Simulates elevated cognitive/policy drift across Autonomous Supervisory Agents (ASA).
 */
export function applyAgentDriftIncrease(agents: AutonomousAgent[]): AutonomousAgent[] {
  return agents.map((agent, idx) => {
    const boost = idx % 2 === 0 ? 0.019 : 0.014;
    const nextDrift = Math.min(0.078, Number((agent.driftDelta + boost).toFixed(3)));
    return {
      ...agent,
      driftDelta: nextDrift,
      containmentStatus: nextDrift >= 0.045 ? 'DRIFTING' : agent.containmentStatus,
      interventions24h: agent.interventions24h + (nextDrift >= 0.045 ? 1 : 0),
    };
  });
}

export type DashboardMetricKey =
  | 's_sys'
  | 'g_sri'
  | 'c_sri'
  | 'a_sri'
  | 'p_sri'
  | 'delta_drift'
  | 'p_doom';

export interface DashboardMetricDescriptor {
  key: DashboardMetricKey;
  indexId: string;
  symbol: string;
  label: string;
  color: string;
  threshold: number;
  decimals: number;
  axis: 'left' | 'right';
}

export const DASHBOARD_TOGGLEABLE_METRICS: DashboardMetricDescriptor[] = [
  { key: 's_sys', indexId: 's_sys', symbol: 'S_sys', label: 'Systemic Fragility', color: '#818cf8', threshold: 0.35, decimals: 4, axis: 'left' },
  { key: 'g_sri', indexId: 'g_sri', symbol: 'G-SRI', label: 'Global Systemic Risk', color: '#34d399', threshold: 0.40, decimals: 4, axis: 'left' },
  { key: 'c_sri', indexId: 'c_sri', symbol: 'C-SRI', label: 'Contagion Spillover', color: '#f472b6', threshold: 0.45, decimals: 4, axis: 'left' },
  { key: 'a_sri', indexId: 'a_sri', symbol: 'A-SRI', label: 'Autonomous Agent SRI', color: '#fbbf24', threshold: 0.45, decimals: 4, axis: 'left' },
  { key: 'p_sri', indexId: 'p_sri', symbol: 'P-SRI', label: 'Post-Quantum SRI', color: '#a78bfa', threshold: 0.15, decimals: 4, axis: 'left' },
  { key: 'delta_drift', indexId: 'delta_drift', symbol: 'Δ_drift', label: 'Agent Drift Delta', color: '#fb923c', threshold: 0.05, decimals: 4, axis: 'left' },
  { key: 'p_doom', indexId: 'p_doom', symbol: 'p(doom)', label: 'Existential Tail Risk', color: '#22d3ee', threshold: 0.001, decimals: 6, axis: 'right' },
];

export interface TelemetryHistoryPoint {
  time: string;
  s_sys: number;
  g_sri: number;
  c_sri: number;
  a_sri: number;
  p_sri: number;
  delta_drift: number;
  p_doom: number;
  threshold: number;
}

function formatUtcWindowTick(offsetStepsFromEnd: number, intervalMinutes = 45): string {
  const endMinutes = 9 * 60;
  let mins = endMinutes - offsetStepsFromEnd * intervalMinutes;
  while (mins < 0) mins += 24 * 60;
  const hh = String(Math.floor(mins / 60) % 24).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Deterministically synthesizes multi-metric historical telemetry from live risk indices
 * using the seeded PRNG so DashboardPage Recharts displays authentic simulation trajectories.
 */
export function generateTelemetryHistorySeries(
  indices: RiskIndexItem[],
  pointsCount = 16,
  seedKey = 'GIEN-DASHBOARD-HISTORY'
): TelemetryHistoryPoint[] {
  const rng = createSeededRng(hashSeedString(seedKey));

  const getMetricValue = (id: string, fallback: number) =>
    indices.find(i => i.id === id)?.value ?? fallback;

  const currentValues: Record<DashboardMetricKey, number> = {
    s_sys: getMetricValue('s_sys', 0.242),
    g_sri: getMetricValue('g_sri', 0.185),
    c_sri: getMetricValue('c_sri', 0.219),
    a_sri: getMetricValue('a_sri', 0.342),
    p_sri: getMetricValue('p_sri', 0.089),
    delta_drift: getMetricValue('delta_drift', 0.041),
    p_doom: getMetricValue('p_doom', 0.00072),
  };

  // Walk backwards cleanly from currentValues with seeded oscillations
  const series: TelemetryHistoryPoint[] = [];
  for (let i = 0; i < pointsCount; i++) {
    const progress = i / Math.max(1, pointsCount - 1);
    const isFinal = i === pointsCount - 1;
    const envelope = 1 - progress; // oscillation decays to 0 on final point

    const sampleVal = (key: DashboardMetricKey, decimals: number, minBound: number, maxBound: number) => {
      const target = currentValues[key];
      if (isFinal) return Number(target.toFixed(decimals));
      const trend = indices.find(idx => idx.id === key)?.trend;
      const baseAnchor =
        trend && trend.length > 0
          ? trend[Math.min(trend.length - 1, Math.floor(progress * trend.length))]
          : target;
      const jitter = (rng() - 0.5) * target * 0.16 * (0.35 + envelope);
      const interpolated = baseAnchor * (1 - progress * 0.4) + target * (progress * 0.4) + jitter;
      return Number(Math.min(maxBound, Math.max(minBound, interpolated)).toFixed(decimals));
    };

    series.push({
      time: formatUtcWindowTick(pointsCount - 1 - i, 45),
      s_sys: sampleVal('s_sys', 4, 0.12, 0.55),
      g_sri: sampleVal('g_sri', 4, 0.08, 0.55),
      c_sri: sampleVal('c_sri', 4, 0.09, 0.55),
      a_sri: sampleVal('a_sri', 4, 0.12, 0.60),
      p_sri: sampleVal('p_sri', 4, 0.03, 0.25),
      delta_drift: sampleVal('delta_drift', 4, 0.012, 0.08),
      p_doom: sampleVal('p_doom', 6, 0.0001, 0.002),
      threshold: 0.35,
    });
  }

  return series;
}
