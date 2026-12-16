import { describe, it, expect } from 'vitest';
import {
  generateSecurityScoreHistory,
  detectScannerRegression,
  buildSignedScannerAuditArtifact,
} from './scannerAuditExport.ts';
import { evaluateIaCManifest, SAMPLE_IAC_MANIFESTS } from './iacRegoScanner.ts';
import { runOscalScan } from './oscalScanner.ts';

describe('scannerAuditExport', () => {
  it('generates 30 days of monotonic-bounded security score data anchored to live score', () => {
    const series = generateSecurityScoreHistory(96.4);
    expect(series).toHaveLength(30);
    expect(series[0].dayLabel).toBe('D-29');
    expect(series[29].dayLabel).toBe('Today');
    expect(series[29].securityScore).toBe(96.4);
    expect(series.every(p => p.securityScore >= 0 && p.securityScore <= 100)).toBe(true);
  });

  it('detects compliance regressions and critical policy violations accurately', () => {
    const criticalReg = detectScannerRegression(99.1, 95.0, 1, 2);
    expect(criticalReg.isRegression).toBe(true);
    expect(criticalReg.isCriticalViolation).toBe(true);
    expect(criticalReg.severity).toBe('CRITICAL');
    expect(criticalReg.deltaPct).toBe(-4.1);

    const healthy = detectScannerRegression(98.5, 99.2, 0, 0);
    expect(healthy.isRegression).toBe(false);
    expect(healthy.isCriticalViolation).toBe(false);
    expect(healthy.severity).toBe('INFO');
  });

  it('builds a ML-DSA-65 signed audit artifact bundling OSCAL and OPA-Rego findings', () => {
    const oscalSummary = runOscalScan();
    const iacReport = evaluateIaCManifest(SAMPLE_IAC_MANIFESTS[1].content); // non-compliant pod

    const artifact = buildSignedScannerAuditArtifact({
      oscalSummary,
      iacReport,
      signerRole: 'ENGINEER',
      evaluationWindow: '2026-10-20 09:00 UTC',
    });

    expect(artifact.artifactVersion).toBe('GIEN-SCANNER-AUDIT-1.0');
    expect(artifact.oscalVersion).toBe('1.1.2');
    expect(artifact.summary.iacVerdict).toBe('FAIL');
    expect(artifact.summary.iacFailedRules).toBeGreaterThan(0);
    expect(artifact.cryptographicAttestation.algorithm).toBe('NIST FIPS 204 (ML-DSA-65)');
    expect(artifact.cryptographicAttestation.merkleRoot).toMatch(/^0x[0-9a-f]{64}$/);
    expect(artifact.cryptographicAttestation.wormImmutable).toBe(true);
  });
});
