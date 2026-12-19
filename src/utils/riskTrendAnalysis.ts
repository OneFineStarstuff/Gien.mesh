import { RiskIndexItem } from '../types/index.ts';
import { deterministicHex } from './cryptoSigner.ts';
import {
  resolveTrajectoryGuidelines,
  TrajectoryThresholdConfig,
} from './riskTrajectoryMonitor.ts';

export type GovernanceMarkerCategory =
  | 'SYSTEM_INTERVENTION'
  | 'POLICY_CHANGE'
  | 'ZK_PROOF_VALIDATION';

export interface GovernanceEventMarker24h {
  id: string;
  hourLabel: string;
  timestampUtc: string;
  category: GovernanceMarkerCategory;
  severity: 'CRITICAL' | 'ELEVATED' | 'NOMINAL';
  shortLabel: string;
  title: string;
  summary: string;
  actor: string;
  metricSnapshot: string;
  color: string;
}

export interface RiskTrend24hPoint {
  hourLabel: string;
  hourOffset: number;
  timestampUtc: string;
  sSys: number;
  pDoom: number;
  pDoomBps: number;
  sSysCeiling: number;
  pDoomCeilingBps: number;
  marker?: GovernanceEventMarker24h;
}

export interface DriftVelocity7DayPoint {
  dayLabel: string;
  dateUtc: string;
  sSysDelta24h: number;
  sSysVelocityPerHour: number;
  pDoomDelta24h: number;
  pDoomVelocityPerHour: number;
  pDoomVelocityMicroPerHour: number;
  sSysGuidelinePerHour: number;
  pDoomGuidelineMicroPerHour: number;
  status: 'NOMINAL' | 'WARNING' | 'CRITICAL';
}

export const GOVERNANCE_24H_EVENT_MARKERS: GovernanceEventMarker24h[] = [
  {
    id: 'MKR-01',
    hourLabel: '13:00',
    timestampUtc: '2026-10-19 13:00 UTC',
    category: 'POLICY_CHANGE',
    severity: 'NOMINAL',
    shortLabel: 'POL-Gate',
    title: 'OPA-Rego Sovereign Repo Haircut Policy Committed',
    summary:
      'Committed gien.interbank.margin Rego update raising dynamic repo capital buffer from 8.5% to 9.2%.',
    actor: 'Supervisory Policy Engine v3.2',
    metricSnapshot: 'S_sys=0.228 | p(doom)=0.000039',
    color: '#38bdf8',
  },
  {
    id: 'MKR-02',
    hourLabel: '18:00',
    timestampUtc: '2026-10-19 18:00 UTC',
    category: 'SYSTEM_INTERVENTION',
    severity: 'ELEVATED',
    shortLabel: 'ZTAI-02',
    title: 'GIEN-ZTAI-02 Microcode Patch & Enclave Scrubbing',
    summary:
      'Initiated automated vTPM microcode quarantine across 962/1,024 RTEE clusters after telemetry side-channel spike.',
    actor: 'Aria Chen (DevSecOps)',
    metricSnapshot: 'S_sys=0.264 | p(doom)=0.000046',
    color: '#f59e0b',
  },
  {
    id: 'MKR-03',
    hourLabel: '01:00',
    timestampUtc: '2026-10-20 01:00 UTC',
    category: 'ZK_PROOF_VALIDATION',
    severity: 'NOMINAL',
    shortLabel: 'zkML-Proof',
    title: 'Groth16 (BN254) Clearing Solvency Proof Verified',
    summary:
      'Succinct zero-knowledge proof certified +340 bps Tier-1 solvency surplus with zero counterparty data leakage.',
    actor: 'zkML Prover Cluster-01',
    metricSnapshot: 'S_sys=0.236 | p(doom)=0.000041',
    color: '#34d399',
  },
  {
    id: 'MKR-04',
    hourLabel: '05:00',
    timestampUtc: '2026-10-20 05:00 UTC',
    category: 'ZK_PROOF_VALIDATION',
    severity: 'NOMINAL',
    shortLabel: 'SnarkPack',
    title: 'SnarkPack 128:1 Inference Weight Parity Batch',
    summary:
      'Verified 128 model inference commitments via BLS12-381 PLONK aggregation in 14ms.',
    actor: 'CFE Compliance Pipeline',
    metricSnapshot: 'S_sys=0.249 | p(doom)=0.000043',
    color: '#a78bfa',
  },
  {
    id: 'MKR-05',
    hourLabel: '08:00',
    timestampUtc: '2026-10-20 08:00 UTC',
    category: 'SYSTEM_INTERVENTION',
    severity: 'CRITICAL',
    shortLabel: 'ASA-12',
    title: 'ASA-12 Optical Circuit Breaker & Volume Throttle',
    summary:
      'Triggered 80% optical throttle after sub-millisecond drift delta reached 0.048 in Synthetic Arbitrage.',
    actor: 'Omni-Sentinel OS-TASK-03',
    metricSnapshot: 'S_sys=0.278 | p(doom)=0.000049',
    color: '#f43f5e',
  },
];

function unitNoise(seed: string): number {
  const hex = deterministicHex(seed, 8);
  const int = parseInt(hex, 16);
  return int / 0xffffffff; // [0, 1]
}

export function build24hRiskTrendWithEvents(
  liveRiskIndices: RiskIndexItem[]
): {
  points: RiskTrend24hPoint[];
  markers: GovernanceEventMarker24h[];
} {
  const currentSSys = liveRiskIndices.find(i => i.id === 's_sys')?.value ?? 0.242;
  const currentPDoom = liveRiskIndices.find(i => i.id === 'p_doom')?.value ?? 0.000042;

  const markersByHour = new Map<string, GovernanceEventMarker24h>();
  for (const m of GOVERNANCE_24H_EVENT_MARKERS) {
    markersByHour.set(m.hourLabel, m);
  }

  const points: RiskTrend24hPoint[] = [];

  // 25 hourly ticks covering T-24h (09:00 yesterday) through T-0h (09:00 UTC today)
  for (let i = 0; i <= 24; i++) {
    const hour24 = (9 + i) % 24;
    const rawHourLabel = `${String(hour24).padStart(2, '0')}:00`;
    // Keep every XAxis category distinct so Recharts preserves string category domain for ReferenceLine markers
    const hourLabel = i === 0 ? 'T-24h' : rawHourLabel;
    const datePrefix = i < 15 ? '2026-10-19' : '2026-10-20';
    const timestampUtc = `${datePrefix} ${rawHourLabel} UTC`;

    const progress = i / 24;
    const waveA = Math.sin(i * 0.42) * 0.018;
    const waveB = (unitNoise(`24H-SSYS-${i}`) - 0.5) * 0.014;
    const spikeForIntervention =
      hourLabel === '18:00' ? 0.022 : hourLabel === '08:00' ? 0.032 : 0;

    // Anchor final point closely to live S_sys & p(doom)
    const rawSSys =
      i === 24
        ? currentSSys
        : currentSSys * (0.94 + 0.06 * progress) + waveA + waveB + spikeForIntervention;

    const sSys = Number(Math.max(0.12, Math.min(0.49, rawSSys)).toFixed(4));

    const pWave = Math.cos(i * 0.35) * (currentPDoom * 0.075);
    const pJitter = (unitNoise(`24H-PDOOM-${i}`) - 0.5) * (currentPDoom * 0.055);
    const pSpike =
      hourLabel === '18:00'
        ? currentPDoom * 0.08
        : hourLabel === '08:00'
        ? currentPDoom * 0.11
        : 0;

    const rawPDoom =
      i === 24
        ? currentPDoom
        : currentPDoom * (0.92 + 0.08 * progress) + pWave + pJitter + pSpike;
    const pDoom = Number(Math.max(0.000018, Math.min(0.0025, rawPDoom)).toFixed(6));

    points.push({
      hourLabel,
      hourOffset: i - 24,
      timestampUtc,
      sSys,
      pDoom,
      pDoomBps: Number((pDoom * 10000).toFixed(3)),
      sSysCeiling: 0.35,
      pDoomCeilingBps: 10.0, // 0.0010 in bps (= 10 bps)
      marker: markersByHour.get(hourLabel),
    });
  }

  return {
    points,
    markers: GOVERNANCE_24H_EVENT_MARKERS,
  };
}

export function build7dDriftVelocitySeries(
  liveRiskIndices: RiskIndexItem[],
  customThresholds?: TrajectoryThresholdConfig
): DriftVelocity7DayPoint[] {
  const guidelines = resolveTrajectoryGuidelines(customThresholds);
  const sSysGuidelinePerHour = Number(
    guidelines.s_sys.maxVelocityPerHour.toFixed(6)
  );
  // Default 0.0002 / 24 = 0.000008333.../h -> in micro-units (1e-6 / h) = 8.333
  const pDoomGuidelineMicroPerHour = Number(
    (guidelines.p_doom.maxVelocityPerHour * 1_000_000).toFixed(3)
  );

  const sSysItem = liveRiskIndices.find(i => i.id === 's_sys');
  const pDoomItem = liveRiskIndices.find(i => i.id === 'p_doom');

  const liveSSysDelta =
    sSysItem && sSysItem.trend.length > 0
      ? sSysItem.value - sSysItem.trend[0]
      : 0.008;
  const livePDoomDelta =
    pDoomItem && pDoomItem.trend.length > 0
      ? pDoomItem.value - pDoomItem.trend[0]
      : 0.00003;

  const dates = [
    { dayLabel: 'D-6', dateUtc: '2026-10-14' },
    { dayLabel: 'D-5', dateUtc: '2026-10-15' },
    { dayLabel: 'D-4', dateUtc: '2026-10-16' },
    { dayLabel: 'D-3', dateUtc: '2026-10-17' },
    { dayLabel: 'D-2', dateUtc: '2026-10-18' },
    { dayLabel: 'D-1', dateUtc: '2026-10-19' },
    { dayLabel: 'Today', dateUtc: '2026-10-20' },
  ];

  // Historical deterministic signed 24h deltas across 7 days (Day 4 shows a brief elevated surge)
  const baseSSysDeltas = [-0.006, 0.011, 0.019, 0.044, -0.012, 0.015];
  const basePDoomDeltas = [-0.000015, 0.000025, 0.000048, 0.000165, -0.00004, 0.000042];

  return dates.map((d, idx) => {
    const isToday = idx === 6;
    const sSysDelta24h = Number(
      (isToday ? liveSSysDelta : baseSSysDeltas[idx]).toFixed(4)
    );
    const pDoomDelta24h = Number(
      (isToday ? livePDoomDelta : basePDoomDeltas[idx]).toFixed(6)
    );
    const sSysVelocityPerHour = Number((sSysDelta24h / 24).toFixed(6));
    const pDoomVelocityPerHour = Number((pDoomDelta24h / 24).toFixed(8));
    const pDoomVelocityMicroPerHour = Number(
      (pDoomVelocityPerHour * 1_000_000).toFixed(3)
    );

    const sSysExceed = sSysVelocityPerHour > sSysGuidelinePerHour;
    const pDoomExceed = pDoomVelocityMicroPerHour > pDoomGuidelineMicroPerHour;

    const ratio = Math.max(
      sSysVelocityPerHour / sSysGuidelinePerHour,
      pDoomVelocityMicroPerHour / pDoomGuidelineMicroPerHour,
      0
    );

    const status: 'NOMINAL' | 'WARNING' | 'CRITICAL' =
      sSysExceed || pDoomExceed
        ? ratio >= 1.5
          ? 'CRITICAL'
          : 'WARNING'
        : ratio >= 0.8
        ? 'WARNING'
        : 'NOMINAL';

    return {
      dayLabel: `${d.dayLabel} (${d.dateUtc.slice(5)})`,
      dateUtc: d.dateUtc,
      sSysDelta24h,
      sSysVelocityPerHour,
      pDoomDelta24h,
      pDoomVelocityPerHour,
      pDoomVelocityMicroPerHour,
      sSysGuidelinePerHour,
      pDoomGuidelineMicroPerHour,
      status,
    };
  });
}

export function summarize7dDriftVelocity(series: DriftVelocity7DayPoint[]) {
  const latest = series[series.length - 1];
  const maxSSysVel = series.reduce(
    (max, p) => (p.sSysVelocityPerHour > max ? p.sSysVelocityPerHour : max),
    -Infinity
  );
  const maxPDoomMicroVel = series.reduce(
    (max, p) => (p.pDoomVelocityMicroPerHour > max ? p.pDoomVelocityMicroPerHour : max),
    -Infinity
  );
  const elevatedDays = series.filter(p => p.status !== 'NOMINAL').length;
  return {
    latest,
    maxSSysVel,
    maxPDoomMicroVel,
    elevatedDays,
  };
}

function csvEscapeCell(value: string | number | boolean | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildHistoricalRiskTrendCsv(
  points: RiskTrend24hPoint[],
  metadata?: { exportedAtIso?: string; regime?: string }
): string {
  const exportedAt = metadata?.exportedAtIso ?? new Date().toISOString();
  const regime = metadata?.regime ?? 'SIMULATED_24H_SERIES';
  const lines: string[] = [
    `# GIEN Sentinel v2.4 Historical Risk Trend Export`,
    `# ExportedAtUTC: ${exportedAt}`,
    `# Regime: ${regime}`,
    [
      'hour_label',
      'hour_offset',
      'timestamp_utc',
      's_sys',
      's_sys_ceiling',
      'p_doom',
      'p_doom_bps',
      'p_doom_ceiling_bps',
      'event_marker_id',
      'event_marker_category',
      'event_marker_severity',
      'event_marker_title',
      'event_marker_actor',
    ].join(','),
  ];

  for (const pt of points) {
    lines.push(
      [
        pt.hourLabel,
        pt.hourOffset,
        pt.timestampUtc,
        pt.sSys.toFixed(4),
        pt.sSysCeiling.toFixed(4),
        pt.pDoom.toFixed(6),
        pt.pDoomBps.toFixed(3),
        pt.pDoomCeilingBps.toFixed(3),
        pt.marker?.id ?? '',
        pt.marker?.category ?? '',
        pt.marker?.severity ?? '',
        pt.marker?.title ?? '',
        pt.marker?.actor ?? '',
      ]
        .map(csvEscapeCell)
        .join(',')
    );
  }

  return `${lines.join('\n')}\n`;
}

export function downloadHistoricalRiskTrendCsv(
  points: RiskTrend24hPoint[],
  metadata?: { exportedAtIso?: string; regime?: string }
): string {
  const dateTag = (metadata?.exportedAtIso ?? new Date().toISOString()).slice(0, 10);
  const filename = `GIEN-Historical-Risk-Trends-24h-${dateTag}.csv`;
  const csvContent = buildHistoricalRiskTrendCsv(points, metadata);

  if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return filename;
}

