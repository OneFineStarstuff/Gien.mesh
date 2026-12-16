import { describe, it, expect } from 'vitest';
import {
  buildSignedComplianceAuditSummary,
  verifySignedComplianceAuditSummary,
  ComplianceAuditRecordInput,
} from './auditSummarySigner.ts';

const SAMPLE_RECORDS: ComplianceAuditRecordInput[] = [
  {
    id: 'CAL-2026-1020-001',
    timestampUtc: '2026-10-20 08:42:15 UTC',
    actionType: 'REMEDIATION_TRIGGER',
    controlDomainId: 'CD-02',
    frameworkShortCode: 'EU AI Act',
    previousStatus: 'PARTIAL',
    newStatus: 'COMPLIANT',
    operatorId: 'Supervisory Delegate (Dr. Helena Vance-Holt)',
    rationale: 'Autonomous agent containment microcode deployed.',
    sha3Hash: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a',
    pqcSignatureStatus: 'VERIFIED_ML_DSA_65',
  },
  {
    id: 'CAL-2026-1020-002',
    timestampUtc: '2026-10-20 07:15:30 UTC',
    actionType: 'OSCAL_SCAN',
    controlDomainId: 'CD-03',
    frameworkShortCode: 'ISO 42001',
    previousStatus: 'PARTIAL',
    newStatus: 'COMPLIANT',
    operatorId: 'Continuous Compliance Scanner',
    rationale: '962 RTEE hardware enclaves attested.',
    sha3Hash: '0x33ca44ee987102030405060708090a0b0c0d0e0f101112131415161718191a1b',
    pqcSignatureStatus: 'VERIFIED_ML_DSA_65',
  },
];

describe('auditSummarySigner', () => {
  it('builds a deterministic ML-DSA-65 signed JSON summary and verifies it cleanly', () => {
    const summary = buildSignedComplianceAuditSummary({
      records: SAMPLE_RECORDS,
      signerIdentity: 'Dr. Helena Vance-Holt',
      actionFilter: 'ALL',
      searchQuery: '',
      generatedAtUtc: '2026-10-20T09:00:00.000Z',
    });

    expect(summary.pqcAlgorithm).toBe('ML-DSA-65');
    expect(summary.recordCount).toBe(2);
    expect(summary.domainCoverage).toEqual(['CD-02', 'CD-03']);
    expect(summary.pqcSummarySignature.startsWith('ML-DSA-65::0x')).toBe(true);

    const verification = verifySignedComplianceAuditSummary(summary);
    expect(verification.valid).toBe(true);
    expect(verification.status).toBe('VERIFIED');
  });

  it('detects tampering when record content or recordCount is altered', () => {
    const summary = buildSignedComplianceAuditSummary({
      records: SAMPLE_RECORDS,
      signerIdentity: 'Dr. Helena Vance-Holt',
      generatedAtUtc: '2026-10-20T09:00:00.000Z',
    });

    const tamperedRecord = {
      ...summary,
      records: [
        {
          ...summary.records[0],
          newStatus: 'NON_COMPLIANT',
        },
        summary.records[1],
      ],
    };

    const result = verifySignedComplianceAuditSummary(tamperedRecord);
    expect(result.valid).toBe(false);
    expect(result.status).toBe('TAMPER_DETECTED');
  });
});
