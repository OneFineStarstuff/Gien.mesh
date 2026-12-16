import { jsPDF } from 'jspdf';
import { computeSimulatedMerkleRoot } from './cryptoSim.ts';
import { IaCScanReport } from './iacRegoScanner.ts';
import { OscalScanSummary } from './oscalScanner.ts';

export interface SecurityScoreTrendPoint {
  dayIndex: number;
  dayLabel: string;
  date: string;
  securityScore: number;
  opaPassRate: number;
  statutoryFloor: number;
  openVulnerabilities: number;
  milestone?: string;
}

export interface ScannerRegressionEvaluation {
  isRegression: boolean;
  isCriticalViolation: boolean;
  severity: 'CRITICAL' | 'HIGH' | 'INFO';
  deltaPct: number;
  reason: string;
}

export interface SignedScannerAuditArtifact {
  artifactVersion: 'GIEN-SCANNER-AUDIT-1.0';
  protocol: 'Protocol SGR-028';
  oscalVersion: '1.1.2';
  generatedAtUtc: string;
  evaluationWindow: string;
  signerRole: string;
  summary: {
    oscalComplianceRatePct: number;
    oscalActiveDeviations: number;
    oscalCriticalDeviations: number;
    iacVerdict: 'PASS' | 'FAIL';
    iacPolicyScorePct: number;
    iacFailedRules: number;
  };
  iacFindings: IaCScanReport['findings'];
  oscalDeviations: OscalScanSummary['deviations'];
  cryptographicAttestation: {
    algorithm: 'NIST FIPS 204 (ML-DSA-65)';
    merkleRoot: string;
    signatureDigest: string;
    wormImmutable: true;
  };
}

/**
 * Generates a deterministic 30-day security score & OPA compliance improvement trajectory.
 * Anchors Day 30 ("Today") to the live compliance scanner score when provided.
 */
export function generateSecurityScoreHistory(
  liveSecurityScore?: number,
  referenceDate: Date = new Date('2026-10-20T09:00:00Z')
): SecurityScoreTrendPoint[] {
  const baselineMilestones = [
    74.2, 74.8, 75.5, 76.1, 76.4, 77.9, 78.5, 79.2, 80.1, 81.4,
    82.0, 83.2, 83.8, 84.5, 85.1, 86.7, 87.9, 88.4, 89.6, 90.3,
    91.2, 91.8, 92.5, 93.4, 94.1, 94.9, 95.6, 96.8, 97.9, 99.08,
  ];

  const opaMilestones = [
    66.7, 66.7, 66.7, 66.7, 66.7, 83.3, 83.3, 83.3, 83.3, 83.3,
    83.3, 83.3, 83.3, 83.3, 83.3, 100, 100, 100, 100, 100,
    100, 100, 100, 100, 100, 100, 100, 100, 100, 100,
  ];

  const milestoneNotes: Record<number, string> = {
    5: 'ML-DSA-65 Header Gate Enabled',
    11: 'GIEN-ZTAI-02 Batch 1 Patched',
    15: 'OPA-Rego 6/6 IaC Enforcement',
    19: 'Crossed 90% Statutory Floor',
    27: '94% RTEE Enclave Closure',
    29: 'Latest Continuous Scan',
  };

  return baselineMilestones.map((score, idx) => {
    const pointDate = new Date(referenceDate.getTime() - (29 - idx) * 86400000);
    const isoDate = pointDate.toISOString().slice(0, 10);
    const isToday = idx === 29;
    const securityScore =
      isToday && typeof liveSecurityScore === 'number'
        ? Number(Math.max(0, Math.min(100, liveSecurityScore)).toFixed(2))
        : score;
    const openVulnerabilities = Math.max(0, Math.round(((100 - securityScore) / 100) * 542));

    return {
      dayIndex: idx + 1,
      dayLabel: isToday ? 'Today' : `D-${29 - idx}`,
      date: isoDate,
      securityScore,
      opaPassRate: opaMilestones[idx],
      statutoryFloor: 90.0,
      openVulnerabilities,
      milestone: milestoneNotes[idx],
    };
  });
}

/**
 * Evaluates whether a scan run introduces a regression or critical policy violation.
 */
export function detectScannerRegression(
  previousScorePct: number,
  nextScorePct: number,
  criticalFindingsCount: number,
  failedRulesCount: number
): ScannerRegressionEvaluation {
  const deltaPct = Number((nextScorePct - previousScorePct).toFixed(2));
  const isRegression = deltaPct < -0.05;
  const isCriticalViolation = criticalFindingsCount > 0 || failedRulesCount > 0;

  let severity: 'CRITICAL' | 'HIGH' | 'INFO' = 'INFO';
  if (criticalFindingsCount > 0 || (isRegression && deltaPct <= -2) || failedRulesCount >= 2) {
    severity = 'CRITICAL';
  } else if (isRegression || failedRulesCount > 0) {
    severity = 'HIGH';
  }

  let reason = 'All assessed policies operate within baseline thresholds.';
  if (isRegression && isCriticalViolation) {
    reason = `Security score regressed by ${deltaPct}% with ${criticalFindingsCount + failedRulesCount} critical policy failure(s).`;
  } else if (isRegression) {
    reason = `Security compliance rate regressed by ${Math.abs(deltaPct)}% compared to prior scan.`;
  } else if (criticalFindingsCount > 0) {
    reason = `${criticalFindingsCount} critical OSCAL baseline deviation(s) detected.`;
  } else if (failedRulesCount > 0) {
    reason = `${failedRulesCount} OPA-Rego policy gate(s) failed validation.`;
  }

  return {
    isRegression,
    isCriticalViolation,
    severity,
    deltaPct,
    reason,
  };
}

/**
 * Builds a PQC-signed regulatory audit artifact bundling OSCAL 1.1.2 & OPA-Rego IaC scan findings.
 */
export function buildSignedScannerAuditArtifact(params: {
  oscalSummary: OscalScanSummary;
  iacReport: IaCScanReport;
  signerRole: string;
  evaluationWindow: string;
}): SignedScannerAuditArtifact {
  const { oscalSummary, iacReport, signerRole, evaluationWindow } = params;
  const leafHashes = [
    ...oscalSummary.deviations.map(d => d.wormEvidenceHash),
    ...iacReport.findings.map(f => `${f.ruleId}-${f.passed ? '1' : '0'}`),
    oscalSummary.wormAuditSeal,
  ];
  const merkleRoot = computeSimulatedMerkleRoot(leafHashes);

  return {
    artifactVersion: 'GIEN-SCANNER-AUDIT-1.0',
    protocol: 'Protocol SGR-028',
    oscalVersion: '1.1.2',
    generatedAtUtc: new Date().toISOString(),
    evaluationWindow,
    signerRole,
    summary: {
      oscalComplianceRatePct: oscalSummary.overallComplianceRate,
      oscalActiveDeviations: oscalSummary.deviationsCount,
      oscalCriticalDeviations: oscalSummary.criticalCount,
      iacVerdict: iacReport.overallVerdict,
      iacPolicyScorePct: iacReport.complianceScorePct,
      iacFailedRules: iacReport.failedCount,
    },
    iacFindings: iacReport.findings,
    oscalDeviations: oscalSummary.deviations,
    cryptographicAttestation: {
      algorithm: 'NIST FIPS 204 (ML-DSA-65)',
      merkleRoot,
      signatureDigest: `ML-DSA-65::${merkleRoot.slice(0, 34)}`,
      wormImmutable: true,
    },
  };
}

export function downloadSignedScannerJson(artifact: SignedScannerAuditArtifact): string {
  const filename = `GIEN-Signed-Scanner-Audit-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([JSON.stringify(artifact, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return filename;
}

/**
 * Generates a PQC-signed regulator-ready PDF audit report of scanner vulnerabilities and OPA findings.
 */
export function exportScannerSignedPdfReport(params: {
  oscalSummary: OscalScanSummary;
  iacReport: IaCScanReport;
  signerRole: string;
  evaluationWindow: string;
}): string {
  const { oscalSummary, iacReport, signerRole, evaluationWindow } = params;
  const artifact = buildSignedScannerAuditArtifact(params);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = 36;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setFillColor(16, 185, 129);
  doc.rect(0, 27, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text('GIEN COMPLIANCE SCANNER // SIGNED AUDIT REPORT', margin, 12);

  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(167, 243, 208);
  doc.text(`OSCAL 1.1.2 & OPA-REGO VULNERABILITY ASSESSMENT • SIGNER: ${signerRole}`, margin, 18);
  doc.text(`WINDOW: ${evaluationWindow} • SCAN ID: ${oscalSummary.scanId}`, margin, 23);

  // KPI Box
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, y, pageWidth - margin * 2, 18, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, pageWidth - margin * 2, 18, 'S');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(`OSCAL Compliance Score: ${oscalSummary.overallComplianceRate}% (${oscalSummary.compliantControls}/${oscalSummary.totalControlsAssessed})`, margin + 4, y + 6.5);
  doc.text(`Active Deviations: ${oscalSummary.deviationsCount} (${oscalSummary.criticalCount} Critical)`, margin + 4, y + 13);
  doc.text(`IaC OPA-Rego Verdict: ${iacReport.overallVerdict} (${iacReport.complianceScorePct}%)`, margin + 102, y + 6.5);
  doc.text(`Manifest Format: ${iacReport.manifestFormat}`, margin + 102, y + 13);

  y += 26;

  // Section 1: OPA-Rego Policy Findings
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('1. OPA-REGO INFRASTRUCTURE-AS-CODE POLICY VERIFICATION', margin, y);
  y += 6;

  iacReport.findings.forEach(f => {
    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    if (f.passed) {
      doc.setTextColor(5, 150, 105);
    } else {
      doc.setTextColor(220, 38, 38);
    }
    doc.text(`[${f.passed ? 'PASS' : 'FAIL'}] ${f.ruleId} — ${f.title}`, margin, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${f.frameworkCitation} | ${f.message}`, margin + 3, y);
    y += 5.5;
  });

  y += 4;

  // Section 2: OSCAL 1.1.2 Vulnerability & Deviation Findings
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('2. OSCAL 1.1.2 RUNTIME DEVIATIONS & REMEDIATION EVIDENCE', margin, y);
  y += 6;

  oscalSummary.deviations.forEach(dev => {
    if (y > pageHeight - 38) return;
    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    if (dev.status === 'REMEDIATED') {
      doc.setTextColor(5, 150, 105);
    } else if (dev.severity === 'CRITICAL') {
      doc.setTextColor(220, 38, 38);
    } else {
      doc.setTextColor(217, 119, 6);
    }
    doc.text(`[${dev.status}/${dev.severity}] ${dev.controlId}: ${dev.title}`, margin, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Observed: ${dev.observedValue} | Framework: ${dev.framework}`, margin + 3, y);
    y += 4;
    doc.text(`Evidence Hash: ${dev.wormEvidenceHash.slice(0, 46)}...`, margin + 3, y);
    y += 6;
  });

  // Cryptographic Signature Footer
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, pageHeight - 24, pageWidth - margin * 2, 16, 'F');
  doc.setDrawColor(199, 210, 254);
  doc.rect(margin, pageHeight - 24, pageWidth - margin * 2, 16, 'S');
  doc.setFont('courier', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(67, 56, 202);
  doc.text('POST-QUANTUM CRYPTOGRAPHIC AUDIT SEAL (NIST FIPS 204)', margin + 3, pageHeight - 19);
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Merkle Root: ${artifact.cryptographicAttestation.merkleRoot}`, margin + 3, pageHeight - 14.5);
  doc.text(`Signature: ${artifact.cryptographicAttestation.signatureDigest} • Generated: ${artifact.generatedAtUtc}`, margin + 3, pageHeight - 10.5);

  const filename = `GIEN-Scanner-Signed-Audit-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
  return filename;
}
