import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildActiveOperationsFeed,
  filterActiveOperations,
  summarizeOperationsCounts,
} from './activeOperationsFeed.ts';
import { buildInitialWormLogEntries } from './cryptoSigner.ts';

const baseState = {
  role: 'REGULATOR' as const,
  phase: 'Phase VI-δ',
  evaluationWindow: '2026-12-07 09:00 UTC -> 2026-12-08 09:00 UTC',
  globalAlerts: 1,
  computeMode: 'BASELINE' as const,
  killSwitchArmed: true,
  searchQuery: '',
};

test('buildActiveOperationsFeed aggregates system events, compliance findings, and user actions', () => {
  const feed = buildActiveOperationsFeed({
    state: baseState,
    alertHistory: [
      {
        id: 'ALT-1',
        timestamp: '2026-12-08 08:55:00 UTC',
        sector: 'Autonomous Market-Making AI',
        shockVector: 'Agent Drift Breach',
        metricName: 'Δ_drift',
        breachValue: 0.048,
        thresholdCeiling: 0.04,
        severity: 'CRITICAL',
        status: 'ACTIVE',
        regulatoryCitation: 'EU AI Act Art. 14',
        mitigationAction: 'Sandboxed ASA-12',
      },
    ],
    scannerAlerts: [
      {
        id: 'SCN-1',
        title: 'OSCAL Control Deviation',
        message: 'SC-13 verification key pinning pending.',
        severity: 'HIGH',
        source: 'OSCAL_SCANNER',
        ruleOrControlIds: ['SC-13'],
        citation: 'OSCAL 1.1.2',
        timestamp: '08:50:00 UTC',
      },
    ],
    regulatoryAuditLog: [
      {
        id: 'REG-1',
        timestamp: '2026-12-08 08:40:00 UTC',
        actorRole: 'REGULATOR',
        delegateName: 'Dr. Helena Vance-Holt',
        institutionCode: 'ECB-01',
        source: 'COMPLIANCE_MATRIX',
        action: 'CELL_INSPECT',
        target: 'CD-02 :: EU_AI_ACT',
        outcome: 'RECORDED',
        summary: 'Inspected compliance matrix evidence artifacts.',
        merkleDigest: 'ML-DSA-65::0x1234',
      },
    ],
    stakeholderActivityLog: [
      {
        id: 'ACT-1',
        timestamp: '2026-12-08 08:30:00 UTC',
        role: 'REGULATOR',
        delegateName: 'Dr. Helena Vance-Holt',
        institutionCode: 'ECB-01',
        action: 'CLEARANCE_CHANGED',
        details: 'Updated security clearance level.',
        pqcAttestationDigest: 'ML-DSA-65::0xabcd',
      },
    ],
    exportNotifications: [
      {
        id: 'EXP-1',
        title: 'Telemetry Snapshot',
        format: 'CSV',
        filename: 'GIEN-Telemetry.csv',
        timestamp: '09:00:00 UTC',
      },
    ],
    wormLogEntries: buildInitialWormLogEntries().slice(0, 2),
  });

  const counts = summarizeOperationsCounts(feed);
  assert.equal(counts.systemEvents, 3); // 1 alert + 2 WORM logs
  assert.equal(counts.complianceFindings, 1); // 1 scanner alert
  assert.equal(counts.userActions, 3); // 1 cell inspect + 1 stakeholder log + 1 export
  assert.equal(counts.total, 7);
  assert.equal(counts.severityCounts.critical, 1);
  assert.equal(counts.severityCounts.elevated, 1);
  assert.equal(counts.severityCounts.nominal, 3);
  assert.equal(counts.severityCounts.info, 2);

  const findingsOnly = filterActiveOperations(feed, 'COMPLIANCE_FINDING');
  assert.equal(findingsOnly.length, 1);
  assert.equal(findingsOnly[0].badge, 'HIGH');

  const criticalOnly = filterActiveOperations(feed, 'ALL', '', 'CRITICAL');
  assert.equal(criticalOnly.length, 1);
  assert.equal(criticalOnly[0].severity, 'CRITICAL');

  const systemNominalOnly = filterActiveOperations(feed, 'SYSTEM_EVENT', '', 'NOMINAL');
  assert.equal(systemNominalOnly.length, 2);

  const csvMatches = filterActiveOperations(feed, 'ALL', 'GIEN-Telemetry.csv', 'INFO');
  assert.equal(csvMatches.length, 1);
  assert.equal(csvMatches[0].category, 'USER_ACTION');
});
