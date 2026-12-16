import { RiskIndexItem } from '../types/index.ts';

export interface RealtimeTelemetrySample {
  seq: number;
  timestampMs: number;
  timeLabel: string;
  sSys: number;
  gSri: number;
  cSri: number;
  deltaDrift: number;
  pDoom: number;
  breachDetected: boolean;
}

export type RealtimeD3SeriesKey = 'sSys' | 'gSri' | 'cSri' | 'deltaDriftScaled' | 'pDoomScaled';

export interface RealtimeD3SeriesMeta {
  key: RealtimeD3SeriesKey;
  label: string;
  rawLabel: string;
  color: string;
  scaleNote: string;
}

export const REALTIME_D3_SERIES_META: RealtimeD3SeriesMeta[] = [
  { key: 'sSys', label: 'S_sys', rawLabel: 'Composite Systemic Risk', color: '#818cf8', scaleNote: 'raw (0–0.45)' },
  { key: 'gSri', label: 'G-SRI', rawLabel: 'Global Systemic Risk', color: '#34d399', scaleNote: 'raw (0–0.45)' },
  { key: 'cSri', label: 'C-SRI', rawLabel: 'Contagion Risk Index', color: '#f472b6', scaleNote: 'raw (0–0.45)' },
  { key: 'deltaDriftScaled', label: 'Δ_drift (×5)', rawLabel: 'Agent Drift Delta', color: '#fb923c', scaleNote: 'scaled ×5 for axis alignment' },
  { key: 'pDoomScaled', label: 'p(doom) (×200)', rawLabel: 'Tail-Risk Probability', color: '#22d3ee', scaleNote: 'scaled ×200 for axis alignment' },
];

export const STATUTORY_CEILING_S_SYS = 0.35;

/**
 * Extracts a normalized real-time telemetry sample from live RiskIndexItem[].
 */
export function extractRealtimeSampleFromIndices(
  indices: RiskIndexItem[],
  seq: number,
  timestampMs: number = Date.now()
): RealtimeTelemetrySample {
  const findVal = (id: string, fallback: number): number =>
    indices.find(item => item.id === id)?.value ?? fallback;

  const sSys = Number(findVal('s_sys', 0.242).toFixed(4));
  const gSri = Number(findVal('g_sri', 0.268).toFixed(4));
  const cSri = Number(findVal('c_sri', 0.194).toFixed(4));
  const deltaDrift = Number(findVal('delta_drift', 0.032).toFixed(4));
  const pDoom = Number(findVal('p_doom', 0.00042).toFixed(6));

  const date = new Date(timestampMs);
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');

  return {
    seq,
    timestampMs,
    timeLabel: `${hh}:${mm}:${ss}Z`,
    sSys,
    gSri,
    cSri,
    deltaDrift,
    pDoom,
    breachDetected: sSys >= STATUTORY_CEILING_S_SYS || deltaDrift >= 0.04 || pDoom >= 0.001,
  };
}

/**
 * Seeds a clean rolling initial window using existing trend arrays on the liveRiskIndices
 * so the real-time D3 stream starts with coherent historical context and immediately appends
 * incoming ticks as they stream in.
 */
export function seedInitialRealtimeBuffer(
  indices: RiskIndexItem[],
  anchorTimestampMs: number = Date.now(),
  stepMs: number = 5000
): RealtimeTelemetrySample[] {
  const sSysTrend = indices.find(i => i.id === 's_sys')?.trend ?? [0.232, 0.236, 0.239, 0.241, 0.242];
  const gSriTrend = indices.find(i => i.id === 'g_sri')?.trend ?? [0.254, 0.258, 0.262, 0.265, 0.268];
  const cSriTrend = indices.find(i => i.id === 'c_sri')?.trend ?? [0.184, 0.187, 0.190, 0.192, 0.194];
  const driftTrend = indices.find(i => i.id === 'delta_drift')?.trend ?? [0.025, 0.027, 0.029, 0.031, 0.032];
  const pDoomTrend = indices.find(i => i.id === 'p_doom')?.trend ?? [0.00039, 0.00040, 0.00041, 0.000415, 0.00042];

  const len = Math.max(
    sSysTrend.length,
    gSriTrend.length,
    cSriTrend.length,
    driftTrend.length,
    pDoomTrend.length,
    5
  );

  const samples: RealtimeTelemetrySample[] = [];
  for (let i = 0; i < len; i++) {
    const ts = anchorTimestampMs - (len - 1 - i) * stepMs;
    const sSys = Number((sSysTrend[Math.min(i, sSysTrend.length - 1)] ?? 0.242).toFixed(4));
    const gSri = Number((gSriTrend[Math.min(i, gSriTrend.length - 1)] ?? 0.268).toFixed(4));
    const cSri = Number((cSriTrend[Math.min(i, cSriTrend.length - 1)] ?? 0.194).toFixed(4));
    const deltaDrift = Number((driftTrend[Math.min(i, driftTrend.length - 1)] ?? 0.032).toFixed(4));
    const pDoom = Number((pDoomTrend[Math.min(i, pDoomTrend.length - 1)] ?? 0.00042).toFixed(6));

    const date = new Date(ts);
    const hh = String(date.getUTCHours()).padStart(2, '0');
    const mm = String(date.getUTCMinutes()).padStart(2, '0');
    const ss = String(date.getUTCSeconds()).padStart(2, '0');

    samples.push({
      seq: i + 1,
      timestampMs: ts,
      timeLabel: `${hh}:${mm}:${ss}Z`,
      sSys,
      gSri,
      cSri,
      deltaDrift,
      pDoom,
      breachDetected: sSys >= STATUTORY_CEILING_S_SYS || deltaDrift >= 0.04 || pDoom >= 0.001,
    });
  }

  return samples;
}

/**
 * Appends a live sample into a bounded rolling ring buffer while ensuring monotonically increasing timestamps.
 */
export function appendRealtimeSample(
  buffer: RealtimeTelemetrySample[],
  indices: RiskIndexItem[],
  maxPoints: number = 36,
  candidateTimestampMs: number = Date.now()
): RealtimeTelemetrySample[] {
  const last = buffer[buffer.length - 1];
  const nextSeq = last ? last.seq + 1 : 1;
  const safeTimestampMs = last ? Math.max(candidateTimestampMs, last.timestampMs + 1000) : candidateTimestampMs;
  const sample = extractRealtimeSampleFromIndices(indices, nextSeq, safeTimestampMs);
  const nextBuffer = [...buffer, sample];
  return nextBuffer.length > maxPoints ? nextBuffer.slice(nextBuffer.length - maxPoints) : nextBuffer;
}

/**
 * Returns the plotted Y-value for a given series key (applying consistent axis multipliers for Δ_drift & p(doom)).
 */
export function getPlottedSeriesValue(sample: RealtimeTelemetrySample, key: RealtimeD3SeriesKey): number {
  switch (key) {
    case 'sSys':
      return sample.sSys;
    case 'gSri':
      return sample.gSri;
    case 'cSri':
      return sample.cSri;
    case 'deltaDriftScaled':
      return Number((sample.deltaDrift * 5).toFixed(4));
    case 'pDoomScaled':
      return Number((sample.pDoom * 200).toFixed(4));
  }
}

/**
 * Computes upper Y-axis domain cleanly covering 0.42 or peak incoming metric + headroom.
 */
export function computeRealtimeYDomain(
  samples: RealtimeTelemetrySample[],
  activeKeys: RealtimeD3SeriesKey[]
): [number, number] {
  let maxVal = 0.42;
  for (const s of samples) {
    for (const k of activeKeys) {
      const v = getPlottedSeriesValue(s, k);
      if (v > maxVal) maxVal = v;
    }
  }
  return [0, Number(Math.min(1.2, Math.max(0.42, maxVal * 1.12)).toFixed(3))];
}
