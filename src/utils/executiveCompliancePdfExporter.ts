import { jsPDF } from 'jspdf';
import { ExecutiveComplianceSummaryMetrics } from './executiveComplianceSummary.ts';

export interface ExecutiveBoardPdfOptions {
  governancePhase?: string;
  evaluationWindow?: string;
  preparedFor?: string;
}

export interface ExecutiveBoardReportPayload {
  filename: string;
  headlineStatus: string;
  verifiedControls: number;
  pendingControls: number;
  totalControls: number;
  verifiedPct: number;
  pendingPct: number;
  oscal112ComplianceRatePct: number;
  oscal123Verified: number;
  oscal123Pending: number;
  wormAuditSeal: string;
  governancePhase: string;
  evaluationWindow: string;
  preparedFor: string;
}

export function buildExecutiveBoardReportPayload(
  summary: ExecutiveComplianceSummaryMetrics,
  options: ExecutiveBoardPdfOptions = {}
): ExecutiveBoardReportPayload {
  const governancePhase = options.governancePhase || 'Phase VI-δ';
  const evaluationWindow = options.evaluationWindow || '2026-12-10 09:00 UTC';
  const preparedFor = options.preparedFor || 'Executive Risk Committee & Supervisory Board';
  const headlineStatus =
    summary.postureStatus === 'VERIFIED'
      ? 'ALL CONTROLS VERIFIED'
      : summary.postureStatus === 'CRITICAL_GAPS'
      ? `${summary.criticalPending} CRITICAL GAPS PENDING`
      : `${summary.pendingControls} CONTROLS PENDING REVIEW`;

  return {
    filename: `GIEN-Board-Compliance-Summary-${new Date().toISOString().slice(0, 10)}.pdf`,
    headlineStatus,
    verifiedControls: summary.verifiedControls,
    pendingControls: summary.pendingControls,
    totalControls: summary.totalControls,
    verifiedPct: summary.verifiedPct,
    pendingPct: summary.pendingPct,
    oscal112ComplianceRatePct: summary.oscal112ComplianceRatePct,
    oscal123Verified: summary.oscal123Verified,
    oscal123Pending: summary.oscal123Pending,
    wormAuditSeal: summary.wormAuditSeal,
    governancePhase,
    evaluationWindow,
    preparedFor,
  };
}

/**
 * Draws a crisp vector ring-arc segment inside jsPDF for board-ready donut distribution graphics.
 */
function drawDonutArcSegment(
  doc: jsPDF,
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  startDeg: number,
  endDeg: number,
  fillRgb: [number, number, number]
): void {
  const sweep = endDeg - startDeg;
  if (sweep <= 0.1) return;

  const steps = Math.max(12, Math.ceil(sweep / 4));
  const outerPts: Array<[number, number]> = [];
  const innerPts: Array<[number, number]> = [];

  for (let i = 0; i <= steps; i++) {
    const angleRad = ((startDeg + (sweep * i) / steps) * Math.PI) / 180;
    outerPts.push([
      cx + outerRadius * Math.cos(angleRad),
      cy + outerRadius * Math.sin(angleRad),
    ]);
    innerPts.push([
      cx + innerRadius * Math.cos(angleRad),
      cy + innerRadius * Math.sin(angleRad),
    ]);
  }

  const polygonPts = [...outerPts, ...innerPts.reverse()];
  const relativeVectors: Array<[number, number]> = [];
  for (let i = 1; i < polygonPts.length; i++) {
    relativeVectors.push([
      polygonPts[i][0] - polygonPts[i - 1][0],
      polygonPts[i][1] - polygonPts[i - 1][1],
    ]);
  }

  doc.setFillColor(...fillRgb);
  doc.setDrawColor(...fillRgb);
  doc.lines(relativeVectors, polygonPts[0][0], polygonPts[0][1], [1, 1], 'F', true);
}

/**
 * Generates and downloads a formatted board-ready PDF brief containing the
 * Executive Compliance Summary donut chart, control verification breakdown,
 * and PQC WORM attestation footer.
 */
export function exportExecutiveComplianceBoardPdf(
  summary: ExecutiveComplianceSummaryMetrics,
  options: ExecutiveBoardPdfOptions = {}
): string {
  const payload = buildExecutiveBoardReportPayload(summary, options);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 32, 'F');
  doc.setFillColor(16, 185, 129);
  doc.rect(0, 31, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('GIEN & SENTINEL v2.4 // EXECUTIVE COMPLIANCE BOARD BRIEF', margin, 13);

  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(167, 243, 208);
  doc.text(
    `WINDOW: ${payload.evaluationWindow}  |  PHASE: ${payload.governancePhase}  |  AUDIENCE: ${payload.preparedFor.toUpperCase()}`,
    margin,
    20.5
  );
  doc.setTextColor(203, 213, 225);
  doc.text(
    'FICTIONAL / SIMULATION NOTICE: All GIEN indices & scanner telemetry are simulated placeholder metrics.',
    margin,
    26.5
  );

  // Posture Banner Card
  let y = 40;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, 16, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('EXECUTIVE COMPLIANCE POSTURE SUMMARY', margin + 4, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Aggregated OSCAL 1.1.2 Continuous Assessment + OSCAL 1.2.3 OPA-Rego Policy Gate (${payload.totalControls} controls)`,
    margin + 4,
    y + 12
  );

  const postureBg: [number, number, number] =
    summary.postureStatus === 'VERIFIED'
      ? [209, 250, 229]
      : summary.postureStatus === 'CRITICAL_GAPS'
      ? [254, 226, 226]
      : [254, 243, 199];
  const postureText: [number, number, number] =
    summary.postureStatus === 'VERIFIED'
      ? [6, 95, 70]
      : summary.postureStatus === 'CRITICAL_GAPS'
      ? [153, 27, 27]
      : [146, 64, 14];

  doc.setFillColor(...postureBg);
  doc.roundedRect(pageWidth - margin - 50, y + 3.5, 46, 8.5, 1.5, 1.5, 'F');
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...postureText);
  doc.text(payload.headlineStatus, pageWidth - margin - 27, y + 9, { align: 'center' });

  // Donut Chart & Control Stats Grid
  y += 22;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, 72, 74, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('CONTROL VERIFICATION RATIO', margin + 36, y + 7, { align: 'center' });

  const donutCx = margin + 36;
  const donutCy = y + 37;
  const outerR = 22;
  const innerR = 14;

  // Base track circle
  drawDonutArcSegment(doc, donutCx, donutCy, outerR, innerR, -90, 270, [226, 232, 240]);

  const verifiedSweep =
    payload.totalControls > 0
      ? (payload.verifiedControls / payload.totalControls) * 360
      : 360;
  const pendingSweep = Math.max(0, 360 - verifiedSweep);

  drawDonutArcSegment(
    doc,
    donutCx,
    donutCy,
    outerR,
    innerR,
    -90,
    -90 + verifiedSweep,
    [16, 185, 129]
  );

  if (pendingSweep > 0.2) {
    drawDonutArcSegment(
      doc,
      donutCx,
      donutCy,
      outerR,
      innerR,
      -90 + verifiedSweep,
      270,
      summary.criticalPending > 0 ? [239, 68, 68] : [245, 158, 11]
    );
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(`${payload.verifiedPct.toFixed(1)}%`, donutCx, donutCy + 1, { align: 'center' });
  doc.setFont('courier', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(5, 150, 105);
  doc.text('VERIFIED', donutCx, donutCy + 5.5, { align: 'center' });

  // Donut Legend
  doc.setFillColor(16, 185, 129);
  doc.circle(margin + 12, y + 66, 1.6, 'F');
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(51, 65, 85);
  doc.text(`Verified (${payload.verifiedControls})`, margin + 15.5, y + 67);

  doc.setFillColor(summary.criticalPending > 0 ? 239 : 245, summary.criticalPending > 0 ? 68 : 158, summary.criticalPending > 0 ? 68 : 11);
  doc.circle(margin + 43, y + 66, 1.6, 'F');
  doc.text(`Pending (${payload.pendingControls})`, margin + 46.5, y + 67);

  // Right-hand KPI Breakdown Cards
  const rightX = margin + 77;
  const rightW = contentWidth - 77;

  // Card 1: Verified Controls
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(rightX, y, rightW, 34, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(6, 95, 70);
  doc.text('VERIFIED CONTROLS', rightX + 4, y + 7);
  doc.setFontSize(16);
  doc.text(`${payload.verifiedControls} / ${payload.totalControls}`, rightX + 4, y + 16);
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(30, 41, 59);
  doc.text(`OSCAL 1.1.2 Continuous Compliance: ${payload.oscal112ComplianceRatePct}%`, rightX + 4, y + 23.5);
  doc.text(`OSCAL 1.2.3 OPA-Rego Gate: ${payload.oscal123Verified} satisfied`, rightX + 4, y + 29);

  // Card 2: Pending Controls
  const pendingY = y + 38;
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(245, 158, 11);
  doc.roundedRect(rightX, pendingY, rightW, 36, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(146, 64, 14);
  doc.text('PENDING REMEDIATION CONTROLS', rightX + 4, pendingY + 7);
  doc.setFontSize(16);
  doc.text(`${payload.pendingControls} (${payload.pendingPct.toFixed(1)}%)`, rightX + 4, pendingY + 16);
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `Severity Breakdown: ${summary.criticalPending} Critical  |  ${summary.majorPending} Major  |  ${summary.minorPending} Minor`,
    rightX + 4,
    pendingY + 24
  );
  doc.text(
    `OSCAL 1.2.3 Rego Policy Findings: ${summary.oscal123Pending} pending gate items`,
    rightX + 4,
    pendingY + 30
  );

  // Section 2: Board Supervisory Takeaways & Statutory Context
  y += 82;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, 58, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('BOARD DISTRIBUTION NOTES & STATUTORY ALIGNMENT', margin + 4, y + 8);

  const boardNotes = [
    '• Real Regulatory Frameworks Tracked: EU AI Act (Reg. (EU) 2024/1689), DORA (Reg. (EU) 2022/2554), NIS2, GDPR, NIST AI RMF 1.0 & SP 800-53, ISO/IEC 42001, Basel III/IV, Fed SR 11-7 / SR 26-2, and SEC Rule 17a-4(f).',
    '• Priority Remediation Gate: Critical pending controls require signed RTEE/vTPM patch verification (GIEN-ZTAI-02) and vkFMv3 pinning under OPA-Rego v0.68 before quarterly college attestation.',
    '• Evidentiary Integrity: Every scanner sweep emits an append-only WORM record anchored with NIST FIPS 204 (ML-DSA-65) post-quantum digital signatures for supervisory inspection.',
    '• Scope Separation Notice: Fictional GIEN supervisory telemetry is isolated strictly from real regulatory deadlines for board simulation and readiness reporting.',
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  let noteY = y + 15;
  for (const note of boardNotes) {
    const wrapped = doc.splitTextToSize(note, contentWidth - 8);
    doc.text(wrapped, margin + 4, noteY);
    noteY += wrapped.length * 4 + 2;
  }

  // Footer WORM Seal
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, pageHeight - 23, contentWidth, 15, 'F');
  doc.setDrawColor(199, 210, 254);
  doc.rect(margin, pageHeight - 23, contentWidth, 15, 'S');
  doc.setFont('courier', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(67, 56, 202);
  doc.text('PQC WORM AUDIT SEAL & BOARD DISTRIBUTION MANIFEST (NIST FIPS 204 ML-DSA-65)', margin + 3, pageHeight - 17.5);
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(71, 85, 105);
  doc.text(`Audit Seal: ${payload.wormAuditSeal}`, margin + 3, pageHeight - 13);
  doc.text(
    `Last Scanner Sync: ${summary.lastScanTimestamp}  •  Generated: ${new Date().toISOString()}`,
    margin + 3,
    pageHeight - 9.5
  );

  doc.save(payload.filename);
  return payload.filename;
}
