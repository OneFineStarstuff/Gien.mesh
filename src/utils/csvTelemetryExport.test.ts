import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTelemetrySnapshotCsv, escapeCsvCell } from './csvTelemetryExport.ts';
import { RISK_INDICES_DATA, AUTONOMOUS_AGENTS } from '../data/mockData.ts';
import { INITIAL_PQC_LEDGER_TELEMETRY } from './telemetrySimulationEngine.ts';

test('escapeCsvCell quotes fields containing commas, quotes, or newlines', () => {
  assert.equal(escapeCsvCell('plain'), 'plain');
  assert.equal(escapeCsvCell('a,b'), '"a,b"');
  assert.equal(escapeCsvCell('say "hi"'), '"say ""hi"""');
});

test('buildTelemetrySnapshotCsv emits header and all risk indices, agents, sectors, and PQC ledger rows', () => {
  const result = buildTelemetrySnapshotCsv({
    state: {
      role: 'REGULATOR',
      phase: 'Phase VI-δ',
      evaluationWindow: '2026-12-05 09:00 UTC -> 2026-12-06 09:00 UTC',
      globalAlerts: 1,
      computeMode: 'BASELINE',
      killSwitchArmed: true,
      searchQuery: '',
    },
    riskIndices: RISK_INDICES_DATA,
    agents: AUTONOMOUS_AGENTS,
    crossSectorRisks: [
      {
        sector: 'G-SIFI Interbank Clearing',
        category: 'Financial',
        riskScore: 28,
        contagionVelocity: 65,
        exposureBln: 2840,
        status: 'NOMINAL',
        correlatedAgents: ['ASA-01'],
      },
    ],
    pqcLedgerTelemetry: INITIAL_PQC_LEDGER_TELEMETRY,
    filingRef: 'SGR-028-TEST',
    exportedAtIso: '2026-12-07T09:00:00.000Z',
  });

  const lines = result.csv.split('\n');
  assert.equal(
    lines[0],
    'section,id,label,symbol,value,threshold,status,metadata,filing_ref,governance_phase,exported_at_utc'
  );
  assert.equal(result.rowCount, RISK_INDICES_DATA.length + AUTONOMOUS_AGENTS.length + 2);
  assert.ok(result.filename.startsWith('GIEN-Telemetry-Snapshot-SGR-028-TEST-'));
  assert.ok(result.filename.endsWith('.csv'));
  assert.ok(result.csv.includes('SYSTEMIC_RISK_INDEX,s_sys,'));
  assert.ok(result.csv.includes('PQC_WORM_LEDGER,WORM-MERKLE-DAG,'));
});
