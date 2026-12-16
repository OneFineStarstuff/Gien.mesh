import { describe, it, expect } from 'vitest';
import { CONTROL_DOMAINS, RISK_INDICES_DATA } from '../data/mockData.ts';
import {
  computeStakeholderImpactMatrix,
  summarizeStakeholderImpact,
} from './stakeholderImpactEngine.ts';

describe('stakeholderImpactEngine', () => {
  it('computes 50 organizational risk-tolerance cells across 10 GIEN control domains and 5 roles', () => {
    const cells = computeStakeholderImpactMatrix({
      controlDomains: CONTROL_DOMAINS,
      riskIndices: RISK_INDICES_DATA,
      thresholdSensitivity: 'STATUTORY_0_35',
    });

    expect(cells.length).toBe(50);
    const summary = summarizeStakeholderImpact(cells);
    expect(summary.totalCells).toBe(50);
    expect(summary.withinCount + summary.approachingCount + summary.exceedsCount).toBe(50);
  });

  it('tightens organizational ceilings under STRICT_0_25 sensitivity compared to RELAXED_0_45', () => {
    const strictCells = computeStakeholderImpactMatrix({
      controlDomains: CONTROL_DOMAINS,
      riskIndices: RISK_INDICES_DATA,
      thresholdSensitivity: 'STRICT_0_25',
    });
    const relaxedCells = computeStakeholderImpactMatrix({
      controlDomains: CONTROL_DOMAINS,
      riskIndices: RISK_INDICES_DATA,
      thresholdSensitivity: 'RELAXED_0_45',
    });

    expect(strictCells[0].toleranceCeiling).toBeLessThan(relaxedCells[0].toleranceCeiling);
    expect(strictCells[0].utilizationPct).toBeGreaterThanOrEqual(relaxedCells[0].utilizationPct);
  });
});
