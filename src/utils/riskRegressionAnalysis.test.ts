import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLinearRegression,
  buildMultiIndexComparisonMatrix,
  classifyCorrelation,
} from './riskRegressionAnalysis.ts';
import { RiskIndexItem } from '../types/index.ts';

function makeIndex(
  id: string,
  symbol: string,
  value: number,
  threshold: number,
  trend: number[]
): RiskIndexItem {
  return {
    id,
    symbol,
    name: `${symbol} Index`,
    value,
    threshold,
    status: value > threshold ? 'CRITICAL' : 'NOMINAL',
    trend,
    description: 'Test index',
    methodology: 'OLS test',
    contributingFactors: [],
    remediationTriggers: 'Auto',
    regulatoryMappings: ['Protocol SGR-028'],
  };
}

test('computeLinearRegression fits exact positive linear relation y = 2x + 0.1', () => {
  const xTrend = [0.1, 0.12, 0.14, 0.16, 0.18, 0.2, 0.22, 0.24, 0.26, 0.28, 0.3, 0.32, 0.34, 0.36, 0.38, 0.4];
  const yTrend = xTrend.map(x => Number((2 * x + 0.1).toFixed(4)));
  const primary = makeIndex('s_sys', 'S_sys', 0.4, 0.35, xTrend);
  const secondary = makeIndex('g_sri', 'G-SRI', 0.9, 0.4, yTrend);

  const result = computeLinearRegression(primary, secondary, 16);

  assert.equal(result.sampleSize, 16);
  assert.ok(Math.abs(result.slope - 2) < 1e-6);
  assert.ok(Math.abs(result.intercept - 0.1) < 1e-6);
  assert.ok(Math.abs(result.rSquared - 1) < 1e-6);
  assert.ok(Math.abs(result.pearsonR - 1) < 1e-6);
  assert.equal(result.correlationLabel, 'STRONG_POSITIVE');
  assert.equal(result.projectedStepsToCeiling, 0);
});

test('computeLinearRegression estimates positive ceiling horizon when secondary trends upward below limit', () => {
  const xTrend = Array.from({ length: 16 }, (_, i) => Number((0.1 + i * 0.01).toFixed(3)));
  const yTrend = Array.from({ length: 16 }, (_, i) => Number((0.2 + i * 0.01).toFixed(3)));
  const primary = makeIndex('s_sys', 'S_sys', 0.25, 0.35, xTrend);
  const secondary = makeIndex('g_sri', 'G-SRI', 0.35, 0.45, yTrend);

  const result = computeLinearRegression(primary, secondary, 16);
  assert.equal(result.projectedStepsToCeiling, 10);
});

test('buildMultiIndexComparisonMatrix ranks headroom and correlation across indices', () => {
  const xTrend = Array.from({ length: 16 }, (_, i) => Number((0.15 + i * 0.01).toFixed(3)));
  const negTrend = Array.from({ length: 16 }, (_, i) => Number((0.35 - i * 0.01).toFixed(3)));
  const indices = [
    makeIndex('s_sys', 'S_sys', 0.3, 0.35, xTrend),
    makeIndex('p_sri', 'P-SRI', 0.2, 0.4, negTrend),
  ];

  const matrix = buildMultiIndexComparisonMatrix(indices, 's_sys', 16);
  assert.equal(matrix.length, 2);
  assert.equal(matrix[0].symbol, 'S_sys');
  assert.ok(Math.abs(matrix[0].pearsonWithPrimary - 1) < 1e-6);
  assert.ok(matrix[1].pearsonWithPrimary < -0.99);
  assert.equal(classifyCorrelation(matrix[1].pearsonWithPrimary), 'STRONG_NEGATIVE');
});
