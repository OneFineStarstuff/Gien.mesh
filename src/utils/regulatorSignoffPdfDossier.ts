import { jsPDF } from 'jspdf';
import {
  AutonomousAgent,
  GovernanceState,
  RegulatoryAuditEvent,
  RiskIndexItem,
  StakeholderActivityLogItem,
} from '../types/index.ts';
import { computeSimulatedMerkleRoot } from './cryptoSim.ts';
import { seededHex } from './prng.ts';

export interface RegulatorSignoffCrossSectorItem {
  sector: string;
  category: string;
  riskScore: number;
  contagionVelocity: number;
  exposureBln: number;
  status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
}

export interface RegulatorSignoffDossierInput {
  filingRef: string;
  state: Pick<
    GovernanceState,
    'role' | 'phase' | 'evaluationWindow' | 'computeMode' | 'killSwitchArmed'
  >;
  riskIndices: RiskIndexItem[];
  agents: AutonomousAgent[];
  crossSectorRisks: RegulatorSignoffCrossSectorItem[];
  regulatoryAuditLog: RegulatoryAuditEvent[];
  stakeholderActivityLog?: StakeholderActivityLogItem[];
  pqcBlockHeight?: number;
  pqcLedgerMerkleRoot?: string;
  pqcIntegrityPct?: number;
  simulationMode?: boolean;
  generatedAtIso?: string;
  signatoryTitle?: string;
}

export interface RegulatorSignoffAuditRow {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  outcome: string;
  summary: string;
  digest: string;
}

export interface RegulatorSignoffDossierPayload {
  schemaVersion: 'GIEN-REGULATOR-SIGNOFF-DOSSIER-v1.0';
  filingRef: string;
  generatedAtUtc: string;
  simulationMode: boolean;
  role: string;
  phase: string;
  evaluationWindow: string;
  signatoryTitle: string;
  summary: {
    totalIndices: number;
    criticalIndices: number;
    elevatedIndices: number;
    driftingAgents: number;
    totalAuditRecords: number;
    pqcBlockHeight: number;
    pqcIntegrityPct: number;
  };
  riskIndexHashes: { id: string; symbol: string; value: number; threshold: number; status: string; leafHash: string }[];
  auditRows: RegulatorSignoffAuditRow[];
  cryptographicBundle: {
    algorithm: 'NIST FIPS 204 ML-DSA-65 (Simulated Attestation)';
    riskIndicesMerkleRoot: string;
    auditLogMerkleRoot: string;
    combinedBundleMerkleRoot: string;
    signatureDigest: string;
    ledgerMerkleRoot: string;
  };
}

/**
 * Pure builder bundling live systemic risk indices, compliance audit logs,
 * cross-sector exposure, and deterministic cryptographic Merkle hashes for
 * an official regulator sign-off dossier PDF.
 */
export function buildRegulatorSignoffDossierPayload(
  input: RegulatorSignoffDossierInput
): RegulatorSignoffDossierPayload {
  const generatedAtUtc = input.generatedAtIso ?? new Date().toISOString();
  const simulationMode = input.simulationMode ?? true;
  const pqcBlockHeight = input.pqcBlockHeight ?? 842100;
  const pqcIntegrityPct = input.pqcIntegrityPct ?? 100;
  const ledgerMerkleRoot =
    input.pqcLedgerMerkleRoot ||
    `0x${seededHex(64, `${input.filingRef}|${generatedAtUtc.slice(0, 10)}|LEDGER`)}`;

  const riskIndexHashes = input.riskIndices.map(idx => {
    const decimals = idx.id.includes('doom') ? 6 : 3;
    const formattedVal = Number(idx.value.toFixed(decimals));
    const leafHash = `0x${seededHex(
      32,
      `RISK|${idx.id}|${formattedVal}|${idx.threshold}|${idx.status}|${input.state.phase}`
    )}`;
    return {
      id: idx.id,
      symbol: idx.symbol,
      value: formattedVal,
      threshold: idx.threshold,
      status: idx.status,
      leafHash,
    };
  });

  const auditRows: RegulatorSignoffAuditRow[] = [
    ...input.regulatoryAuditLog.slice(0, 20).map(evt => ({
      id: evt.id,
      timestamp: evt.timestamp,
      actor: `${evt.delegateName} (${evt.actorRole})`,
      action: evt.action,
      outcome: evt.outcome,
      summary: evt.summary,
      digest: evt.merkleDigest || `0x${seededHex(32, `AUDIT|${evt.id}|${evt.summary}`)}`,
    })),
    ...(input.stakeholderActivityLog ?? []).slice(0, 10).map(ev => ({
      id: ev.id,
      timestamp: ev.timestamp,
      actor: `${ev.delegateName} (${ev.role})`,
      action: ev.action,
      outcome: 'RECORDED',
      summary: ev.details,
      digest: ev.pqcAttestationDigest || `0x${seededHex(32, `STAKEHOLDER|${ev.id}`)}`,
    })),
  ];

  const riskIndicesMerkleRoot = computeSimulatedMerkleRoot(
    riskIndexHashes.length > 0
      ? riskIndexHashes.map(r => `${r.id}:${r.value}:${r.leafHash}`)
      : ['EMPTY_RISK_SET']
  );

  const auditLogMerkleRoot = computeSimulatedMerkleRoot(
    auditRows.length > 0
      ? auditRows.map(a => `${a.id}:${a.outcome}:${a.digest}`)
      : ['EMPTY_AUDIT_LOG']
  );

  const combinedBundleMerkleRoot = computeSimulatedMerkleRoot([
    input.filingRef,
    riskIndicesMerkleRoot,
    auditLogMerkleRoot,
    ledgerMerkleRoot,
    input.state.phase,
    input.state.role,
  ]);

  const signatureDigest = `ML-DSA-65::0x${seededHex(48, `SIGN|${combinedBundleMerkleRoot}|${generatedAtUtc}`)}`;

  return {
    schemaVersion: 'GIEN-REGULATOR-SIGNOFF-DOSSIER-v1.0',
    filingRef: input.filingRef,
    generatedAtUtc,
    simulationMode,
    role: input.state.role,
    phase: input.state.phase,
    evaluationWindow: input.state.evaluationWindow,
    signatoryTitle: input.signatoryTitle || 'Lead Supervisory Regulator / Authorized Delegate',
    summary: {
      totalIndices: input.riskIndices.length,
      criticalIndices: input.riskIndices.filter(r => r.status === 'CRITICAL').length,
      elevatedIndices: input.riskIndices.filter(r => r.status === 'ELEVATED').length,
      driftingAgents: input.agents.filter(
        a => a.containmentStatus !== 'NOMINAL' || a.driftDelta >= 0.04
      ).length,
      totalAuditRecords: auditRows.length,
      pqcBlockHeight,
      pqcIntegrityPct,
    },
    riskIndexHashes,
    auditRows,
    cryptographicBundle: {
      algorithm: 'NIST FIPS 204 ML-DSA-65 (Simulated Attestation)',
      riskIndicesMerkleRoot,
      auditLogMerkleRoot,
      combinedBundleMerkleRoot,
      signatureDigest,
      ledgerMerkleRoot,
    },
  };
}

/**
 * Generates and downloads a multi-page full-size A4 official Regulator Sign-Off
 * PDF dossier using jsPDF bundling risk indices, audit logs, cryptographic hashes,
 * and dual-control attestation signature lines.
 */
export function exportRegulatorSignoffPdfDossier(
  input: RegulatorSignoffDossierInput
): { filename: string; payload: RegulatorSignoffDossierPayload } {
  const payload = buildRegulatorSignoffDossierPayload(input);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const footerLimit = pageHeight - 24;
  let pageNumber = 1;
  let y = 34;

  const drawHeader = (isContinuation = false) => {
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 26, 'F');
    doc.setFillColor(99, 102, 241);
    doc.rect(0, 26, pageWidth, 1.5, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(
      isContinuation
        ? 'OFFICIAL REGULATOR SIGN-OFF DOSSIER (CONT.)'
        : 'OFFICIAL REGULATOR SIGN-OFF DOSSIER',
      margin,
      11
    );

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(199, 210, 254);
    doc.text(
      `FILING: ${payload.filingRef} | ROLE: ${payload.role} | PHASE: ${payload.phase} | WINDOW: ${payload.evaluationWindow}`,
      margin,
      17
    );
    doc.text(
      `MODE: ${payload.simulationMode ? 'SIMULATED PREVIEW TELEMETRY' : 'SUPERVISORY VIEW'} | SCHEMA: ${payload.schemaVersion}`,
      margin,
      22
    );
  };

  const drawFooter = () => {
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, pageHeight - 19, contentWidth, 12, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, pageHeight - 19, contentWidth, 12, 'S');
    doc.setFont('courier', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(55, 48, 163);
    doc.text(
      `BUNDLE MERKLE ROOT: ${payload.cryptographicBundle.combinedBundleMerkleRoot}`,
      margin + 3,
      pageHeight - 14.3
    );
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Generated UTC: ${payload.generatedAtUtc} | Integrity Seal: ${payload.cryptographicBundle.algorithm} | Page ${pageNumber}`,
      margin + 3,
      pageHeight - 9.8
    );
  };

  const ensureSpace = (heightNeeded: number) => {
    if (y + heightNeeded > footerLimit) {
      drawFooter();
      doc.addPage();
      pageNumber += 1;
      drawHeader(true);
      y = 34;
    }
  };

  drawHeader(false);

  // Executive Summary Card
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, 24, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('EXECUTIVE SUPERVISORY SUMMARY & BOUNDARY NOTICE', margin + 3.5, y + 5.5);

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(30, 41, 59);
  doc.text(
    `Risk Indices: ${payload.summary.totalIndices} (${payload.summary.criticalIndices} Critical, ${payload.summary.elevatedIndices} Elevated) | Drifting Agents: ${payload.summary.driftingAgents} | Audit Records: ${payload.summary.totalAuditRecords}`,
    margin + 3.5,
    y + 11
  );
  doc.text(
    `PQC Ledger Block #${payload.summary.pqcBlockHeight.toLocaleString()} | Integrity: ${payload.summary.pqcIntegrityPct}% | Kill-Switch Armed: ${input.state.killSwitchArmed ? 'YES' : 'NO'}`,
    margin + 3.5,
    y + 15.8
  );
  doc.setTextColor(146, 64, 14);
  doc.setFontSize(6.6);
  doc.text(
    'NOTICE: Synthetic telemetry metrics and simulated ML-DSA-65 digests require external HSM signing before legally binding filing.',
    margin + 3.5,
    y + 20.6
  );

  y += 30;

  // Section 1: Current Risk Indices
  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`1. CURRENT SYSTEMIC RISK INDICES (${payload.riskIndexHashes.length})`, margin, y);
  y += 4.5;

  // Table header
  doc.setFillColor(226, 232, 240);
  doc.rect(margin, y, contentWidth, 6.5, 'F');
  doc.setFont('courier', 'bold');
  doc.setFontSize(6.9);
  doc.setTextColor(30, 41, 59);
  doc.text('INDEX', margin + 2, y + 4.3);
  doc.text('VALUE', margin + 40, y + 4.3);
  doc.text('CEILING', margin + 62, y + 4.3);
  doc.text('STATUS', margin + 84, y + 4.3);
  doc.text('CRYPTOGRAPHIC LEAF HASH', margin + 108, y + 4.3);
  y += 6.5;

  payload.riskIndexHashes.forEach((row, idx) => {
    ensureSpace(6.8);
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, contentWidth, 6.2, 'F');
    }
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(15, 23, 42);
    doc.text(`${row.symbol}`.slice(0, 20), margin + 2, y + 4.1);
    doc.text(`${row.value}`, margin + 40, y + 4.1);
    doc.text(`< ${row.threshold}`, margin + 62, y + 4.1);
    if (row.status === 'CRITICAL') doc.setTextColor(185, 28, 28);
    else if (row.status === 'ELEVATED') doc.setTextColor(180, 83, 9);
    else doc.setTextColor(5, 150, 105);
    doc.text(row.status, margin + 84, y + 4.1);
    doc.setTextColor(71, 85, 105);
    doc.text(`${row.leafHash.slice(0, 34)}...`, margin + 108, y + 4.1);
    y += 6.2;
  });

  y += 5;

  // Section 2: Compliance Audit Logs
  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`2. COMPLIANCE AUDIT LOGS & INTERVENTIONS (${payload.auditRows.length})`, margin, y);
  y += 4.5;

  if (payload.auditRows.length === 0) {
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(100, 116, 139);
    doc.text('No recorded compliance audit events in the current session window.', margin + 2, y + 4);
    y += 9;
  } else {
    payload.auditRows.forEach((evt, idx) => {
      const summaryLines = doc.splitTextToSize(`${evt.summary}`, contentWidth - 8);
      const boxHeight = 11.5 + summaryLines.length * 3.2;
      ensureSpace(boxHeight + 2.5);

      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.setDrawColor(226, 232, 240);
      doc.rect(margin, y, contentWidth, boxHeight, 'FD');

      doc.setFont('courier', 'bold');
      doc.setFontSize(6.9);
      doc.setTextColor(30, 41, 59);
      doc.text(`[${evt.outcome}] ${evt.id} | ${evt.action} | ${evt.timestamp}`, margin + 2.5, y + 4.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.1);
      doc.setTextColor(51, 65, 85);
      doc.text(summaryLines, margin + 2.5, y + 8);

      doc.setFont('courier', 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(99, 102, 241);
      doc.text(`Actor: ${evt.actor} | Digest: ${evt.digest.slice(0, 42)}`, margin + 2.5, y + boxHeight - 2);

      y += boxHeight + 1.8;
    });
  }

  y += 4;

  // Section 3: Cross-Sector Contagion Snapshot
  if (input.crossSectorRisks.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('3. CROSS-SECTOR CONTAGION EXPOSURE SNAPSHOT', margin, y);
    y += 4.5;

    doc.setFillColor(226, 232, 240);
    doc.rect(margin, y, contentWidth, 6, 'F');
    doc.setFont('courier', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(30, 41, 59);
    doc.text('SECTOR', margin + 2, y + 4);
    doc.text('RISK', margin + 78, y + 4);
    doc.text('VELOCITY', margin + 98, y + 4);
    doc.text('EXPOSURE', margin + 124, y + 4);
    doc.text('STATUS', margin + 154, y + 4);
    y += 6;

    input.crossSectorRisks.slice(0, 8).forEach((sec, idx) => {
      ensureSpace(6);
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, contentWidth, 5.8, 'F');
      }
      doc.setFont('courier', 'normal');
      doc.setFontSize(6.7);
      doc.setTextColor(15, 23, 42);
      doc.text(sec.sector.slice(0, 36), margin + 2, y + 4);
      doc.text(`${sec.riskScore}%`, margin + 78, y + 4);
      doc.text(`${sec.contagionVelocity} ms`, margin + 98, y + 4);
      doc.text(`$${sec.exposureBln.toLocaleString()}B`, margin + 124, y + 4);
      doc.text(sec.status, margin + 154, y + 4);
      y += 5.8;
    });
    y += 5;
  }

  // Section 4: Cryptographic Hashes & Merkle Chain
  ensureSpace(34);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('4. CRYPTOGRAPHIC HASHES & MERKLE INTEGRITY BUNDLE', margin, y);
  y += 4.5;

  doc.setFillColor(238, 242, 255);
  doc.setDrawColor(129, 140, 248);
  doc.roundedRect(margin, y, contentWidth, 27, 1.5, 1.5, 'FD');

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.7);
  doc.setTextColor(49, 46, 129);
  doc.text(`Algorithm:          ${payload.cryptographicBundle.algorithm}`, margin + 3, y + 5.2);
  doc.text(`Risk Indices Root:  ${payload.cryptographicBundle.riskIndicesMerkleRoot}`, margin + 3, y + 10);
  doc.text(`Audit Log Root:     ${payload.cryptographicBundle.auditLogMerkleRoot}`, margin + 3, y + 14.8);
  doc.text(`PQC Ledger Root:    ${payload.cryptographicBundle.ledgerMerkleRoot}`, margin + 3, y + 19.6);
  doc.text(`Combined Seal:      ${payload.cryptographicBundle.signatureDigest}`, margin + 3, y + 24.4);

  y += 33;

  // Section 5: Official Regulator Sign-Off Block
  ensureSpace(36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('5. OFFICIAL REGULATOR SIGN-OFF & DUAL-CONTROL ATTESTATION', margin, y);
  y += 5;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(148, 163, 184);
  doc.roundedRect(margin, y, contentWidth, 28, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Primary Supervisory Signatory:', margin + 4, y + 6.5);
  doc.text('Counter-Signing Officer (Dual Control):', margin + 98, y + 6.5);

  doc.setDrawColor(100, 116, 139);
  doc.line(margin + 4, y + 16, margin + 84, y + 16);
  doc.line(margin + 98, y + 16, margin + contentWidth - 4, y + 16);

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(71, 85, 105);
  doc.text(`Role: ${payload.signatoryTitle.slice(0, 42)}`, margin + 4, y + 20.5);
  doc.text('Date (UTC): ____-__-__  __:__ UTC', margin + 4, y + 24.8);
  doc.text('Title: Compliance & Audit Verification Officer', margin + 98, y + 20.5);
  doc.text('Date (UTC): ____-__-__  __:__ UTC', margin + 98, y + 24.8);

  drawFooter();

  const dateSlug = payload.generatedAtUtc.slice(0, 10);
  const safeFiling = payload.filingRef.replace(/[^a-zA-Z0-9_-]/g, '-');
  const filename = `GIEN-Regulator-Signoff-Dossier-${safeFiling}-${dateSlug}.pdf`;
  doc.save(filename);
  return { filename, payload };
}
