import test from 'node:test';
import assert from 'node:assert/strict';
import { computeNavHealthMap } from './navHealthStatus.ts';
import { RISK_INDICES_DATA, AUTONOMOUS_AGENTS } from '../data/mockData.ts';
import { INITIAL_PQC_LEDGER_TELEMETRY } from './telemetrySimulationEngine.ts';

test('computeNavHealthMap marks Risk Indices RED on systemic breach and Compliance Scanner AMBER on OSCAL warning', () => {
  const map = computeNavHealthMap({
    liveRiskIndices: RISK_INDICES_DATA.map(i =>
      i.id === 's_sys' ? { ...i, value: 0.41, status: 'CRITICAL' } : i
    ),
    liveAgents: AUTONOMOUS_AGENTS,
    alertHistory: [],
    scannerAlerts: [],
    regulatoryAuditLog: [
      {
        id: 'REG-1',
        timestamp: '2026-12-08 08:00:00 UTC',
        actorRole: 'ENGINEER',
        delegateName: 'Aria Chen',
        institutionCode: 'GIEN',
        source: 'OSCAL_SCANNER',
        action: 'OSCAL_FULL_SCAN',
        target: 'OSCAL 1.1.2',
        outcome: 'WARNING',
        summary: '4 deviations flagged',
        merkleDigest: '0x1',
      },
    ],
    pqcLedgerTelemetry: INITIAL_PQC_LEDGER_TELEMETRY,
    globalAlerts: 0,
  });

  assert.equal(map['/risk-indices'].level, 'RED');
  assert.equal(map['/risk-indices'].pulse, true);
  assert.equal(map['/compliance-scanner'].level, 'AMBER');
  assert.equal(map['/cryptographic-integrity'].level, 'GREEN');
  assert.equal(map['/constitutional'].level, 'GREEN');
});

test('computeNavHealthMap returns GREEN for Risk Indices & Compliance Scanner when all clear', () => {
  const map = computeNavHealthMap({
    liveRiskIndices: RISK_INDICES_DATA.map(i =>
      i.id === 'delta_drift'
        ? { ...i, value: 0.02, status: 'NOMINAL' }
        : { ...i, status: 'NOMINAL' }
    ),
    liveAgents: AUTONOMOUS_AGENTS.map(a => ({ ...a, containmentStatus: 'NOMINAL' })),
    alertHistory: [],
    scannerAlerts: [],
    regulatoryAuditLog: [
      {
        id: 'REG-2',
        timestamp: '2026-12-08 09:00:00 UTC',
        actorRole: 'ENGINEER',
        delegateName: 'Aria Chen',
        institutionCode: 'GIEN',
        source: 'OSCAL_SCANNER',
        action: 'OSCAL_REMEDIATION',
        target: 'OSCAL 1.1.2',
        outcome: 'PASSED',
        summary: 'All controls remediated',
        merkleDigest: '0x2',
      },
    ],
    pqcLedgerTelemetry: INITIAL_PQC_LEDGER_TELEMETRY,
    globalAlerts: 0,
  });

  assert.equal(map['/risk-indices'].level, 'GREEN');
  assert.equal(map['/compliance-scanner'].level, 'GREEN');
  assert.equal(map['/dashboard'].level, 'GREEN');
});
