import { RiskIndexItem } from '../types/index.ts';
import { createSeededRng, hashSeedString } from './prng.ts';

export interface RegressionPoint {
  step: number;
  label: string;
  primaryValue: number;
  secondaryValue: number;
  predictedSecondary: number;
  residual: number;
}

export interface LinearRegressionResult {
  primaryId: string;
  primarySymbol: string;
  primaryName: string;
  secondaryId: string;
  secondarySymbol: string;
  secondaryName: string;
  sampleSize: number;
  slope: number;
  intercept: number;
  rSquared: number;
  pearsonR: number;
  residualStdErr: number;
  meanPrimary: number;
  meanSecondary: number;
  primaryDelta: number;
  secondaryDelta: number;
  projectedStepsToCeiling: number | null;
  correlationLabel: 'STRONG_POSITIVE' | 'MODERATE_POSITIVE' | 'WEAK' | 'MODERATE_NEGATIVE' | 'STRONG_NEGATIVE';
  points: RegressionPoint[];
}

export interface MultiIndexComparisonRow {
  id: string;
  symbol: string;
  name: string;
  currentValue: number;
  threshold: number;
  headroomPct: number;
  slopePerStep: number;
  pearsonWithPrimary: number;
  rSquaredWithPrimary: number;
  status: RiskIndexItem['status'];
  decimals: number;
}

/**
 * Generates an aligned 16-step historical window for a given RiskIndexItem
 * combining its deterministic baseline history with its live trend tail.
 */
export function buildAlignedHistorySeries(
  item: RiskIndexItem,
  targetLength = 16
): number[] {
  const existing = Array.isArray(item.trend) ? item.trend.filter(Number.isFinite) : [];
  if (existing.length >= targetLength) {
    return existing.slice(-targetLength);
  }

  const baseAnchor = existing.length > 0 ? existing[0] : item.value;
  const rng = createSeededRng(hashSeedString(`REG-${item.id}-${item.symbol}`));
  const prefixCount = targetLength - existing.length;
  const prefix: number[] = [];

  let cursor = baseAnchor;
  for (let i = prefixCount - 1; i >= 0; i--) {
    const jitter = (rng() - 0.52) * Math.max(Math.abs(item.threshold) * 0.045, 1e-6);
    cursor = Math.max(0, cursor - jitter);
    prefix.unshift(Number(cursor.toFixed(item.id.includes('doom') ? 6 : 4)));
  }

  const merged = [...prefix, ...existing];
  if (merged.length === 0) {
    return Array.from({ length: targetLength }, () => item.value);
  }
  return merged;
}

export function classifyCorrelation(r: number): LinearRegressionResult['correlationLabel'] {
  if (r >= 0.7) return 'STRONG_POSITIVE';
  if (r >= 0.35) return 'MODERATE_POSITIVE';
  if (r <= -0.7) return 'STRONG_NEGATIVE';
  if (r <= -0.35) return 'MODERATE_NEGATIVE';
  return 'WEAK';
}

/**
 * Computes Ordinary Least Squares (OLS) linear regression y = mx + b
 * between two risk index series (Primary X -> Secondary Y), plus Pearson r, R²,
 * residual standard error, and projected breach horizon along current step trend.
 */
export function computeLinearRegression(
  primary: RiskIndexItem,
  secondary: RiskIndexItem,
  windowSteps = 16
): LinearRegressionResult {
  const xSeries = buildAlignedHistorySeries(primary, windowSteps);
  const ySeries = buildAlignedHistorySeries(secondary, windowSteps);
  const n = Math.min(xSeries.length, ySeries.length);

  const xs = xSeries.slice(-n);
  const ys = ySeries.slice(-n);

  const meanX = xs.reduce((acc, v) => acc + v, 0) / Math.max(1, n);
  const meanY = ys.reduce((acc, v) => acc + v, 0) / Math.max(1, n);

  let ssXX = 0;
  let ssYY = 0;
  let ssXY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    ssXX += dx * dx;
    ssYY += dy * dy;
    ssXY += dx * dy;
  }

  const slope = ssXX > 1e-18 ? ssXY / ssXX : 0;
  const intercept = meanY - slope * meanX;
  const denom = Math.sqrt(ssXX * ssYY);
  const pearsonR = denom > 1e-18 ? Math.max(-1, Math.min(1, ssXY / denom)) : 0;
  const rSquared = Math.max(0, Math.min(1, pearsonR * pearsonR));

  let sse = 0;
  const points: RegressionPoint[] = [];
  for (let i = 0; i < n; i++) {
    const predicted = slope * xs[i] + intercept;
    const residual = ys[i] - predicted;
    sse += residual * residual;
    points.push({
      step: i + 1,
      label: `T-${n - 1 - i === 0 ? '0h' : `${n - 1 - i}h`}`,
      primaryValue: xs[i],
      secondaryValue: ys[i],
      predictedSecondary: predicted,
      residual,
    });
  }

  const residualStdErr = n > 2 ? Math.sqrt(sse / (n - 2)) : 0;
  const primaryDelta = n >= 2 ? xs[n - 1] - xs[0] : 0;
  const secondaryDelta = n >= 2 ? ys[n - 1] - ys[0] : 0;

  // Compute time-step slope on secondary index to estimate horizon until threshold breach
  const stepMean = (n - 1) / 2;
  let tSS = 0;
  let tY = 0;
  for (let i = 0; i < n; i++) {
    tSS += (i - stepMean) * (i - stepMean);
    tY += (i - stepMean) * (ys[i] - meanY);
  }
  const secondaryStepSlope = tSS > 0 ? tY / tSS : 0;
  let projectedStepsToCeiling: number | null = null;
  if (secondary.value >= secondary.threshold) {
    projectedStepsToCeiling = 0;
  } else if (secondaryStepSlope > 1e-9) {
    projectedStepsToCeiling = Math.min(
      999,
      Math.max(1, Math.ceil((secondary.threshold - secondary.value) / secondaryStepSlope - 1e-9))
    );
  }

  return {
    primaryId: primary.id,
    primarySymbol: primary.symbol,
    primaryName: primary.name,
    secondaryId: secondary.id,
    secondarySymbol: secondary.symbol,
    secondaryName: secondary.name,
    sampleSize: n,
    slope,
    intercept,
    rSquared,
    pearsonR,
    residualStdErr,
    meanPrimary: meanX,
    meanSecondary: meanY,
    primaryDelta,
    secondaryDelta,
    projectedStepsToCeiling,
    correlationLabel: classifyCorrelation(pearsonR),
    points,
  };
}

/**
 * Computes pairwise correlation and headroom table of all indices relative to a primary anchor.
 */
export function buildMultiIndexComparisonMatrix(
  indices: RiskIndexItem[],
  primaryId: string,
  windowSteps = 16
): MultiIndexComparisonRow[] {
  const primary = indices.find(i => i.id === primaryId) ?? indices[0];
  if (!primary) return [];

  return indices.map(item => {
    const reg = computeLinearRegression(primary, item, windowSteps);
    const series = buildAlignedHistorySeries(item, windowSteps);
    const n = series.length;
    const meanT = (n - 1) / 2;
    const meanVal = series.reduce((a, b) => a + b, 0) / Math.max(1, n);
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      num += (i - meanT) * (series[i] - meanVal);
      den += (i - meanT) * (i - meanT);
    }
    const slopePerStep = den > 0 ? num / den : 0;
    const headroomPct =
      item.threshold > 0
        ? Number((((item.threshold - item.value) / item.threshold) * 100).toFixed(1))
        : 0;

    return {
      id: item.id,
      symbol: item.symbol,
      name: item.name,
      currentValue: item.value,
      threshold: item.threshold,
      headroomPct,
      slopePerStep,
      pearsonWithPrimary: reg.pearsonR,
      rSquaredWithPrimary: reg.rSquared,
      status: item.status,
      decimals: item.id.toLowerCase().includes('doom') ? 6 : 3,
    };
  });
}
