import { describe, it, expect } from 'vitest';
import { RISK_INDICES_DATA, AUTONOMOUS_AGENTS } from '../data/mockData.ts';
import { createSeededRng } from './prng.ts';
import {
  stepRiskIndices,
  stepAutonomousAgents,
  stepCrossSectorRisks,
  stepPqcLedgerTelemetry,
  applySystemShock,
  applyAgentDriftIncrease,
  INITIAL_PQC_LEDGER_TELEMETRY,
  generateTelemetryHistorySeries,
  DASHBOARD_TOGGLEABLE_METRICS,
} from './telemetrySimulationEngine.ts';

describe('telemetrySimulationEngine', () => {
  it('deterministically steps risk indices and updates trend arrays', () => {
    const rngA = createSeededRng(0x12345);
    const rngB = createSeededRng(0x12345);

    const nextA = stepRiskIndices(RISK_INDICES_DATA, rngA);
    const nextB = stepRiskIndices(RISK_INDICES_DATA, rngB);

    expect(nextA).toEqual(nextB);
    expect(nextA).toHaveLength(RISK_INDICES_DATA.length);
    expect(nextA[0].trend.length).toBe(RISK_INDICES_DATA[0].trend.length);
  });

  it('steps autonomous agents, cross-sector risks, and PQC ledger deterministically', () => {
    const nextAgents = stepAutonomousAgents(AUTONOMOUS_AGENTS, createSeededRng(0x99));
    expect(nextAgents).toHaveLength(AUTONOMOUS_AGENTS.length);

    const sectors = [
      {
        sector: 'Global Banking Clearing',
        category: 'Financial',
        riskScore: 42,
        contagionVelocity: 18,
        exposureBln: 840,
        status: 'NOMINAL' as const,
        correlatedAgents: ['ASA-01'],
      },
    ];
    const nextSectors = stepCrossSectorRisks(sectors, createSeededRng(0x77));
    expect(nextSectors).toHaveLength(1);
    expect(nextSectors[0].riskScore).toBeGreaterThanOrEqual(10);

    const nextLedger = stepPqcLedgerTelemetry(INITIAL_PQC_LEDGER_TELEMETRY, createSeededRng(0x55));
    expect(nextLedger.pqcSignatureValid).toBe(true);
    expect(nextLedger.merkleRoot).toMatch(/^0x[0-9a-f]+$/i);
  });

  it('escalates systemic risk under shock and agent drift increase', () => {
    const shocked = applySystemShock(RISK_INDICES_DATA);
    expect(shocked[0].value).toBeGreaterThan(RISK_INDICES_DATA[0].value);
    expect(['ELEVATED', 'CRITICAL']).toContain(shocked[0].status);

    const drifted = applyAgentDriftIncrease(AUTONOMOUS_AGENTS);
    expect(drifted[0].driftDelta).toBeGreaterThan(AUTONOMOUS_AGENTS[0].driftDelta);
  });

  it('generateTelemetryHistorySeries builds deterministic historical trajectories for all toggleable metrics', () => {
    const seriesA = generateTelemetryHistorySeries(RISK_INDICES_DATA, 16, 'GIEN-TEST-SEED');
    const seriesB = generateTelemetryHistorySeries(RISK_INDICES_DATA, 16, 'GIEN-TEST-SEED');

    expect(seriesA).toHaveLength(16);
    expect(seriesA).toEqual(seriesB);

    const lastPoint = seriesA[seriesA.length - 1];
    const sSysRef = RISK_INDICES_DATA.find(i => i.id === 's_sys');
    const gSriRef = RISK_INDICES_DATA.find(i => i.id === 'g_sri');
    const pDoomRef = RISK_INDICES_DATA.find(i => i.id === 'p_doom');

    expect(sSysRef).toBeTruthy();
    expect(gSriRef).toBeTruthy();
    expect(pDoomRef).toBeTruthy();
    expect(lastPoint.s_sys).toBe(Number(sSysRef!.value.toFixed(4)));
    expect(lastPoint.g_sri).toBe(Number(gSriRef!.value.toFixed(4)));
    expect(lastPoint.p_doom).toBe(Number(pDoomRef!.value.toFixed(6)));
    expect(DASHBOARD_TOGGLEABLE_METRICS.length).toBeGreaterThanOrEqual(6);
  });
});
