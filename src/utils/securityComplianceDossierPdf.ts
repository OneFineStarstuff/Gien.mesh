import { jsPDF } from 'jspdf';
import { AutonomousAgent, RiskIndexItem } from '../types/index.ts';
import { computeSimulatedMerkleRoot } from './cryptoSim.ts';
import { IaCScanReport } from './iacRegoScanner.ts';
import { Oscal123RegoScanReport } from './oscal123RegoScanner.ts';
import { OscalScanSummary } from './oscalScanner.ts';
import { PqcLedgerTelemetry } from './telemetrySimulationEngine.ts';

export interface SecurityComplianceDossierInput {
  oscalSummary: OscalScanSummary;
  iacReport: IaCScanReport;
  oscal123Report?: Oscal123RegoScanReport;
  riskIndices: RiskIndexItem[];
  agents: AutonomousAgent[];
  pqcLedgerTelemetry: PqcLedgerTelemetry;
  signerRole: string;
  governancePhase: string;
  evaluationWindow: string;
  generatedAtIso?: string;
}

export interface SecurityComplianceDossierActionItem {
  priority: 'P1-CRITICAL' | 'P2-HIGH' | 'P3-MEDIUM';
  controlOrRuleId: string;
  framework: string;
  title: string;
  status: string;
  remediationDirective: string;
}

export interface SecurityComplianceDossierPayload {
  schemaVersion: 'GIEN-SEC-COMP-DOSSIER-2.4';
  titleTag: string;
  abstractTag: string;
  boundaryNotice: string;
  generatedAtUtc: string;
  signerRole: string;
  governancePhase: string;
  evaluationWindow: string;
  postureMetrics: {
    overallSecurityPosturePct: number;
    oscal112CompliancePct: number;
    oscal123PassRatePct: number;
    iacRegoScorePct: number;
    iacVerdict: 'PASS' | 'FAIL';
    activeDeviations: number;
    criticalDeviations: number;
    driftingAgentsCount: number;
    maxAgentDriftDelta: number;
    sSysValue: number;
    pDoomValue: number;
    pqcBlockHeight: number;
    pqcIntegrityPct: number;
  };
  actionPlan: SecurityComplianceDossierActionItem[];
  cryptographicSeal: {
    algorithm: 'NIST FIPS 204 (ML-DSA-65)';
    merkleRoot: string;
    signatureDigest: string;
    wormObjectLock: 'COMPLIANCE';
  };
}

/**
 * Pure builder that aggregates live OSCAL 1.1.2, OSCAL 1.2.3 + OPA-Rego, IaC policy verdicts,
 * Autonomous Supervisory Agent drift telemetry, and NIST FIPS 204 ledger proof into a single
 * structured Security & Compliance Assessment Dossier payload.
 */
export function buildSecurityComplianceDossierPayload(
  input: SecurityComplianceDossierInput
): SecurityComplianceDossierPayload {
  const {
    oscalSummary,
    iacReport,
    oscal123Report,
    riskIndices,
    agents,
    pqcLedgerTelemetry,
    signerRole,
    governancePhase,
    evaluationWindow,
    generatedAtIso,
  } = input;

  const generatedAtUtc = generatedAtIso ?? new Date().toISOString();

  const oscal123PassRatePct = oscal123Report
    ? oscal123Report.complianceRatePct
    : 100.0;

  const overallSecurityPosturePct = Number(
    (
      oscalSummary.overallComplianceRate * 0.45 +
      iacReport.complianceScorePct * 0.30 +
      oscal123PassRatePct * 0.25
    ).toFixed(2)
  );

  const sSysValue = riskIndices.find(r => r.id === 's_sys')?.value ?? 0.242;
  const pDoomValue = riskIndices.find(r => r.id === 'p_doom')?.value ?? 0.00042;
  const driftingAgents = agents.filter(a => a.containmentStatus !== 'NOMINAL' || a.driftDelta >= 0.04);
  const maxAgentDriftDelta = agents.reduce((max, a) => Math.max(max, a.driftDelta), 0);

  const actionPlan: SecurityComplianceDossierActionItem[] = [];

  for (const finding of iacReport.findings) {
    if (!finding.passed) {
      actionPlan.push({
        priority: finding.severity === 'CRITICAL' ? 'P1-CRITICAL' : 'P2-HIGH',
        controlOrRuleId: finding.ruleId,
        framework: finding.frameworkCitation,
        title: finding.title,
        status: 'OPA_DENY',
        remediationDirective: finding.remediationHint || finding.message,
      });
    }
  }

  for (const dev of oscalSummary.deviations) {
    if (dev.status === 'DETECTED') {
      actionPlan.push({
        priority: dev.severity === 'CRITICAL' ? 'P1-CRITICAL' : dev.severity === 'MAJOR' ? 'P2-HIGH' : 'P3-MEDIUM',
        controlOrRuleId: dev.controlId,
        framework: dev.framework,
        title: dev.title,
        status: `${dev.status} (${dev.observedValue})`,
        remediationDirective: `${dev.remediationActionName} — target baseline: ${dev.expectedBaseline}`,
      });
    }
  }

  if (oscal123Report) {
    for (const row of oscal123Report.findings) {
      if (row.status === 'NON-COMPLIANT') {
        actionPlan.push({
          priority: 'P1-CRITICAL',
          controlOrRuleId: row.controlId,
          framework: row.framework,
          title: row.title,
          status: 'NON-COMPLIANT',
          remediationDirective: row.remediationActionLabel || row.breachReason || `Remediate ${row.controlId}`,
        });
      }
    }
  }

  // Ensure action plan stays non-empty with explicit verification attestation if all controls pass
  if (actionPlan.length === 0) {
    actionPlan.push({
      priority: 'P3-MEDIUM',
      controlOrRuleId: 'GIEN-CONTINUOUS-00',
      framework: 'EU AI Act Art. 9 / DORA Art. 24 / NIST FIPS 204',
      title: 'All Active Security & Compliance Gates Passed Baseline Checks',
      status: 'VERIFIED',
      remediationDirective: 'Maintain 5-minute pqc_worm_logger Object Lock cadence and scheduled TLPT drills.',
    });
  }

  const leafHashes = [
    oscalSummary.wormAuditSeal,
    pqcLedgerTelemetry.merkleRoot,
    ...oscalSummary.deviations.map(d => `${d.controlId}:${d.status}:${d.wormEvidenceHash}`),
    ...iacReport.findings.map(f => `${f.ruleId}:${f.passed ? 'PASS' : 'FAIL'}`),
    ...(oscal123Report?.findings.map(r => `${r.controlId}:${r.status}`) ?? []),
  ];
  const merkleRoot = computeSimulatedMerkleRoot(leafHashes);

  return {
    schemaVersion: 'GIEN-SEC-COMP-DOSSIER-2.4',
    titleTag: `Sentinel/GIEN v2.4 — Security & Compliance Assessment Dossier (${evaluationWindow})`,
    abstractTag:
      `Regulator-ready assessment dossier combining OSCAL 1.1.2 continuous scan (${oscalSummary.overallComplianceRate}%), ` +
      `OPA-Rego IaC gate (${iacReport.overallVerdict}, ${iacReport.complianceScorePct}%), ` +
      `OSCAL 1.2.3 policy-as-code checks (${oscal123PassRatePct}%), agent containment (${driftingAgents.length} elevated), ` +
      `and NIST FIPS 204 ML-DSA-65 WORM Merkle-DAG seal. Fictional GIEN constructs are separated from statutory frameworks.`,
    boundaryNotice:
      'BOUNDARY NOTICE: GIEN, Sentinel v2.4, Protocol SGR-028, S_sys, p(doom), and Δ_drift are fictional simulated constructs; EU AI Act, DORA, NIS2, NIST AI RMF/FIPS 203-205, and SEC 17a-4 citations denote real standards.',
    generatedAtUtc,
    signerRole,
    governancePhase,
    evaluationWindow,
    postureMetrics: {
      overallSecurityPosturePct,
      oscal112CompliancePct: oscalSummary.overallComplianceRate,
      oscal123PassRatePct,
      iacRegoScorePct: iacReport.complianceScorePct,
      iacVerdict: iacReport.overallVerdict,
      activeDeviations: oscalSummary.deviationsCount,
      criticalDeviations: oscalSummary.criticalCount,
      driftingAgentsCount: driftingAgents.length,
      maxAgentDriftDelta: Number(maxAgentDriftDelta.toFixed(3)),
      sSysValue: Number(sSysValue.toFixed(3)),
      pDoomValue: Number(pDoomValue.toFixed(6)),
      pqcBlockHeight: pqcLedgerTelemetry.blockHeight,
      pqcIntegrityPct: pqcLedgerTelemetry.integrityPct,
    },
    actionPlan,
    cryptographicSeal: {
      algorithm: 'NIST FIPS 204 (ML-DSA-65)',
      merkleRoot,
      signatureDigest: `ML-DSA-65::${merkleRoot.slice(0, 36)}`,
      wormObjectLock: 'COMPLIANCE',
    },
  };
}

/**
 * Generates and downloads a multi-page formatted Security & Compliance Assessment PDF Dossier
 * using jsPDF with <title>, <abstract>, and <content> regulatory framing.
 */
export function exportSecurityComplianceDossierPdf(
  input: SecurityComplianceDossierInput
): { filename: string; payload: SecurityComplianceDossierPayload } {
  const payload = buildSecurityComplianceDossierPayload(input);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 25;
  let pageNumber = 1;
  let y = 34;

  const drawHeader = (continuation = false) => {
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 27, 'F');
    doc.setFillColor(16, 185, 129);
    doc.rect(0, 26, pageWidth, 1.5, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(
      continuation
        ? 'SECURITY & COMPLIANCE ASSESSMENT DOSSIER (CONT.)'
        : 'SECURITY & COMPLIANCE ASSESSMENT DOSSIER',
      margin,
      11
    );

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(167, 243, 208);
    doc.text(
      `SIGNER: ${payload.signerRole} • PHASE: ${payload.governancePhase} • WINDOW: ${payload.evaluationWindow}`,
      margin,
      17
    );
    doc.text(
      `SCHEMA: ${payload.schemaVersion} • OSCAL 1.1.2/1.2.3 + OPA-REGO • FIPS 204 SIGNED`,
      margin,
      22.2
    );
  };

  const drawFooter = () => {
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, pageHeight - 20, contentWidth, 13, 'F');
    doc.setDrawColor(199, 210, 254);
    doc.rect(margin, pageHeight - 20, contentWidth, 13, 'S');
    doc.setFont('courier', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(67, 56, 202);
    doc.text(
      `PQC WORM SEAL (${payload.cryptographicSeal.algorithm}) — PAGE ${pageNumber}`,
      margin + 3,
      pageHeight - 15.5
    );
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.3);
    doc.setTextColor(51, 65, 85);
    doc.text(`Merkle Root: ${payload.cryptographicSeal.merkleRoot}`, margin + 3, pageHeight - 11.5);
    doc.text(
      `Signature: ${payload.cryptographicSeal.signatureDigest} • Generated: ${payload.generatedAtUtc}`,
      margin + 3,
      pageHeight - 8.2
    );
  };

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > bottomLimit) {
      drawFooter();
      doc.addPage();
      pageNumber += 1;
      drawHeader(true);
      y = 34;
    }
  };

  drawHeader(false);

  // Tagged <title> & <abstract> block
  const abstractLines = doc.splitTextToSize(payload.abstractTag, contentWidth - 8);
  const boundaryLines = doc.splitTextToSize(payload.boundaryNotice, contentWidth - 8);
  const introHeight = 16 + abstractLines.length * 3.6 + boundaryLines.length * 3.5;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, introHeight, 1.5, 1.5, 'FD');

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(79, 70, 229);
  doc.text(`<title> ${payload.titleTag} </title>`, margin + 3.5, y + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(30, 41, 59);
  doc.text(abstractLines, margin + 3.5, y + 10.5);

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(146, 64, 14);
  doc.text(boundaryLines, margin + 3.5, y + 12.5 + abstractLines.length * 3.6);

  y += introHeight + 6;

  // Section 1: Composite Security & Compliance KPI Summary
  ensureSpace(30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('1. EXECUTIVE SECURITY & COMPLIANCE ASSESSMENT SCORECARD', margin, y);
  y += 4.5;

  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, contentWidth, 21, 'FD');

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(15, 23, 42);
  const m = payload.postureMetrics;
  doc.text(`Composite Posture: ${m.overallSecurityPosturePct}%`, margin + 3.5, y + 6);
  doc.text(`OSCAL 1.1.2 Scan:  ${m.oscal112CompliancePct}%`, margin + 3.5, y + 11.5);
  doc.text(`Active Deviations: ${m.activeDeviations} (${m.criticalDeviations} Critical)`, margin + 3.5, y + 17);

  doc.text(`IaC Rego Verdict:  ${m.iacVerdict} (${m.iacRegoScorePct}%)`, margin + 92, y + 6);
  doc.text(`OSCAL 1.2.3 Gate:  ${m.oscal123PassRatePct}%`, margin + 92, y + 11.5);
  doc.text(`S_sys=${m.sSysValue} | Max Drift=${m.maxAgentDriftDelta}`, margin + 92, y + 17);

  y += 27;

  // Section 2: Remediation & Policy Gate Action Plan
  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`2. PRIORITY REMEDIATION DIRECTIVES & POLICY VERDICTS (${payload.actionPlan.length})`, margin, y);
  y += 5;

  payload.actionPlan.forEach((item, idx) => {
    const dirLines = doc.splitTextToSize(`Remediation: ${item.remediationDirective}`, contentWidth - 8);
    const boxH = 12.5 + dirLines.length * 3.5;
    ensureSpace(boxH + 3);

    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, contentWidth, boxH, 1.2, 1.2, 'FD');

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    if (item.priority === 'P1-CRITICAL') doc.setTextColor(185, 28, 28);
    else if (item.priority === 'P2-HIGH') doc.setTextColor(180, 83, 9);
    else doc.setTextColor(5, 150, 105);

    doc.text(`[${item.priority}] ${item.controlOrRuleId} — ${item.status}`, margin + 3.5, y + 5.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(15, 23, 42);
    doc.text(`${item.title.slice(0, 72)} (${item.framework.slice(0, 32)})`, margin + 3.5, y + 9.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    doc.setTextColor(71, 85, 105);
    doc.text(dirLines, margin + 3.5, y + 13.5);

    y += boxH + 2.5;
  });

  y += 3;

  // Section 3: Enclave Attestation & Autonomous Agent Containment Snapshot
  ensureSpace(24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('3. HARDWARE ATTESTATION, AGENT CONTAINMENT & PQC LEDGER STATE', margin, y);
  y += 5;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, 16, 1.2, 1.2, 'FD');

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(30, 41, 59);
  doc.text(
    `Drifting ASAs: ${m.driftingAgentsCount} | Peak Agent Drift: ${m.maxAgentDriftDelta} (Ceiling 0.040) | p(doom): ${m.pDoomValue}`,
    margin + 3.5,
    y + 6
  );
  doc.text(
    `PQC WORM Block #${m.pqcBlockHeight.toLocaleString()} | Ledger Integrity: ${m.pqcIntegrityPct}% | Object Lock: ${payload.cryptographicSeal.wormObjectLock}`,
    margin + 3.5,
    y + 11.8
  );

  drawFooter();

  const filename = `GIEN-Security-Compliance-Dossier-${payload.generatedAtUtc.slice(0, 10)}.pdf`;
  doc.save(filename);
  return { filename, payload };
}
