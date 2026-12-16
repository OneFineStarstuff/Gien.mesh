import { describe, it, expect } from 'vitest';
import {
  evaluateIaCManifest,
  runAllScannerUnitTests,
  SAMPLE_IAC_MANIFESTS,
} from './iacRegoScanner.ts';

describe('iacRegoScanner OPA-Rego policy scanner', () => {
  it('passes hardened G-SIFI Kubernetes deployment across all 6 Rego rules', () => {
    const report = evaluateIaCManifest(SAMPLE_IAC_MANIFESTS[0].content);
    expect(report.overallVerdict).toBe('PASS');
    expect(report.failedCount).toBe(0);
    expect(report.passedCount).toBe(6);
    expect(report.complianceScorePct).toBe(100);
  });

  it('flags exposed privileged Pod across security & compliance gates', () => {
    const report = evaluateIaCManifest(SAMPLE_IAC_MANIFESTS[1].content);
    expect(report.overallVerdict).toBe('FAIL');
    expect(report.failedCount).toBe(6);
    expect(report.findings.some(f => f.ruleId === 'GIEN-REGO-02' && !f.passed)).toBe(true);
  });

  it('executes built-in ScannerTestRunner suite with 100% assertion pass rate', () => {
    const suite = runAllScannerUnitTests();
    expect(suite.totalTests).toBe(3);
    expect(suite.passedTests).toBe(3);
    expect(suite.failedTests).toBe(0);
  });
});
