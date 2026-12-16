import { jsPDF } from 'jspdf';
import { ControlDomain, FrameworkMapping, Status } from '../types/index.ts';
import { getCellData, getCellSeverity } from './complianceMatrixEngine.ts';

export interface ComplianceExportOptions {
  frameworks: FrameworkMapping[];
  controlDomains: ControlDomain[];
  overallComplianceScore: number;
  filingRef?: string;
  governancePhase?: string;
  evaluationWindow?: string;
  activeCategory?: string;
  statusFilter?: string;
  standardFilter?: string;
  severityFilter?: string;
  treatyOnly?: boolean;
  searchQuery?: string;
  pqcSignature?: string;
}

function getStatusBadgePalette(status: Status | string): {
  bg: [number, number, number];
  border: [number, number, number];
  text: [number, number, number];
  shortLabel: string;
} {
  switch (status) {
    case 'COMPLIANT':
    case 'NOMINAL':
    case 'VERIFIED':
      return {
        bg: [209, 250, 229],
        border: [16, 185, 129],
        text: [6, 95, 70],
        shortLabel: 'COMPLIANT',
      };
    case 'PARTIAL':
    case 'ELEVATED':
      return {
        bg: [254, 243, 199],
        border: [245, 158, 11],
        text: [146, 64, 14],
        shortLabel: 'PARTIAL',
      };
    case 'NON_COMPLIANT':
    case 'CRITICAL':
      return {
        bg: [254, 226, 226],
        border: [239, 68, 68],
        text: [153, 27, 27],
        shortLabel: 'NON_COMP',
      };
    case 'PENDING':
      return {
        bg: [224, 231, 255],
        border: [99, 102, 241],
        text: [55, 48, 163],
        shortLabel: 'PENDING',
      };
    default:
      return {
        bg: [241, 245, 249],
        border: [148, 163, 184],
        text: [71, 85, 105],
        shortLabel: 'N/A',
      };
  }
}

function drawStatusBadge(
  doc: jsPDF,
  label: string,
  status: Status | string,
  x: number,
  y: number,
  width = 24,
  height = 5
): void {
  const palette = getStatusBadgePalette(status);
  doc.setFillColor(...palette.bg);
  doc.setDrawColor(...palette.border);
  doc.roundedRect(x, y, width, height, 1.2, 1.2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...palette.text);
  doc.text(label.slice(0, 14), x + width / 2, y + height - 1.4, { align: 'center' });
}

function drawFooter(
  doc: jsPDF,
  pageWidth: number,
  pageHeight: number,
  margin: number,
  pqcSignature: string,
  pageNumber: number
): void {
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, pageHeight - 20, pageWidth - margin * 2, 13, 'F');
  doc.setDrawColor(199, 210, 254);
  doc.rect(margin, pageHeight - 20, pageWidth - margin * 2, 13, 'S');

  doc.setFont('courier', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(67, 56, 202);
  doc.text(
    `PQC ENCLAVE DIGITAL SIGNATURE & WORM AUDIT PROOF (PAGE ${pageNumber})`,
    margin + 3,
    pageHeight - 15.5
  );

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(71, 85, 105);
  doc.text(`Signature: ${pqcSignature}`, margin + 3, pageHeight - 11.5);
  doc.text(
    `Generated: ${new Date().toISOString()} • Confidential Supervisory Record • Protocol SGR-028`,
    margin + 3,
    pageHeight - 8.2
  );
}

/**
 * Generates a structured, branded, multi-page PDF report using jsPDF
 * of the currently filtered compliance matrix, including all status badges and domain descriptions.
 */
export function exportCompliancePdf(options: ComplianceExportOptions): string {
  const {
    frameworks,
    controlDomains,
    overallComplianceScore,
    filingRef = 'SGR-028-2026-1020-0900UTC',
    governancePhase = 'Phase VI-δ',
    evaluationWindow = '2026-10-20 09:00 UTC',
    activeCategory = 'ALL',
    statusFilter = 'ALL',
    standardFilter = 'ALL',
    severityFilter = 'ALL',
    treatyOnly = false,
    searchQuery = '',
    pqcSignature = 'ML-DSA-65 (NIST FIPS 204) :: 0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a49382',
  } = options;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 25;
  let pageNumber = 1;
  let y = 34;

  const drawHeaderBanner = (isContinuation = false) => {
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 27, 'F');
    doc.setFillColor(99, 102, 241);
    doc.rect(0, 26, pageWidth, 1.5, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.text(
      isContinuation
        ? 'GIEN PLANETARY MESH // COMPLIANCE DOSSIER (CONT.)'
        : 'GIEN PLANETARY MESH // REGULATORY COMPLIANCE DOSSIER',
      margin,
      11.5
    );

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(165, 180, 252);
    doc.text(`PROTOCOL SGR-028 • OSCAL 1.1.2 AUDIT CATALOG • FILING: ${filingRef}`, margin, 17.5);
    doc.text(`PHASE: ${governancePhase} • WINDOW: ${evaluationWindow}`, margin, 22.5);

    drawStatusBadge(doc, 'VERIFIED', 'VERIFIED', pageWidth - margin - 26, 8, 26, 5.5);
  };

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > bottomLimit) {
      drawFooter(doc, pageWidth, pageHeight, margin, pqcSignature, pageNumber);
      doc.addPage();
      pageNumber += 1;
      drawHeaderBanner(true);
      y = 34;
    }
  };

  drawHeaderBanner(false);

  // Filter Summary & Metadata Card
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, contentWidth, 23, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('FILTERED COMPLIANCE SNAPSHOT METADATA', margin + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  doc.text(`Aggregate Score: ${overallComplianceScore}%`, margin + 4, y + 11.5);
  doc.text(`Filtered Frameworks: ${frameworks.length}`, margin + 4, y + 16.5);
  doc.text(`Category Filter: ${activeCategory}`, margin + 62, y + 11.5);
  doc.text(`Status: ${statusFilter} | Std: ${standardFilter}`, margin + 62, y + 16.5);
  doc.text(`Filtered Domains: ${controlDomains.length} | Sev: ${severityFilter}`, margin + 118, y + 11.5);
  doc.text(
    `Treaty Only: ${treatyOnly ? 'YES' : 'NO'}${searchQuery ? ` | Q: "${searchQuery.slice(0, 14)}"` : ''}`,
    margin + 118,
    y + 16.5
  );
  doc.text('Synthetic deterministic simulation baseline for supervisory reporting.', margin + 4, y + 21);

  y += 29;

  // Section 1: Filtered GIEN Control Domains with Full Descriptions & Status Badges
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`1. FILTERED GIEN CONTROL DOMAINS & DESCRIPTIONS (${controlDomains.length})`, margin, y);
  y += 5;

  if (controlDomains.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('No control domains match the active filter criteria.', margin, y + 4);
    y += 10;
  } else {
    controlDomains.forEach((cd, idx) => {
      const descLines = doc.splitTextToSize(cd.description, contentWidth - 8);
      const cardHeight = 11 + descLines.length * 3.6;
      ensureSpace(cardHeight + 3);

      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, contentWidth, cardHeight, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(15, 23, 42);
      doc.text(`${cd.id}: ${cd.name}`, margin + 3.5, y + 5.5);

      doc.setFont('courier', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `Score: ${cd.score}% | Controls: ${cd.activeControls} | Findings: ${cd.openFindings} | Lead: ${cd.leadArchitect}`,
        margin + 3.5,
        y + 9.5
      );

      drawStatusBadge(doc, cd.status, cd.status, pageWidth - margin - 27, y + 2.2, 24, 5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(51, 65, 85);
      doc.text(descLines, margin + 3.5, y + 13.5);

      y += cardHeight + 2.5;
    });
  }

  y += 3;

  // Section 2: Filtered Regulatory Frameworks Breakdown with Status Badges
  ensureSpace(18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`2. FILTERED REGULATORY FRAMEWORKS BREAKDOWN (${frameworks.length})`, margin, y);
  y += 5;

  const drawFrameworkHeader = () => {
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, y, contentWidth, 6.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(51, 65, 85);
    doc.text('FRAMEWORK', margin + 2, y + 4.4);
    doc.text('JURISDICTION', margin + 56, y + 4.4);
    doc.text('CATEGORY', margin + 92, y + 4.4);
    doc.text('COMPLIANT', margin + 124, y + 4.4);
    doc.text('STATUS BADGE', margin + 150, y + 4.4);
    y += 6.5;
  };

  if (frameworks.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('No regulatory frameworks match the active filters.', margin, y + 4);
    y += 10;
  } else {
    drawFrameworkHeader();
    frameworks.forEach((fw, idx) => {
      if (y + 6.5 > bottomLimit) {
        drawFooter(doc, pageWidth, pageHeight, margin, pqcSignature, pageNumber);
        doc.addPage();
        pageNumber += 1;
        drawHeaderBanner(true);
        y = 34;
        drawFrameworkHeader();
      }

      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.rect(margin, y, contentWidth, 6.5, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 6.5, margin + contentWidth, y + 6.5);

      const rate = fw.totalControls > 0 ? Math.round((fw.compliantCount / fw.totalControls) * 100) : 0;
      const fwStatus: Status =
        rate >= 95 ? 'COMPLIANT' : rate >= 80 ? 'PARTIAL' : 'NON_COMPLIANT';

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(15, 23, 42);
      doc.text(`${fw.shortCode}: ${fw.frameworkName.slice(0, 26)}`, margin + 2, y + 4.4);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(fw.jurisdiction.slice(0, 18), margin + 56, y + 4.4);
      doc.text(fw.category.replace('_', ' '), margin + 92, y + 4.4);
      doc.text(`${fw.compliantCount}/${fw.totalControls} (${rate}%)`, margin + 124, y + 4.4);

      drawStatusBadge(doc, fwStatus, fwStatus, margin + 150, y + 1, 28, 4.6);
      y += 6.5;
    });
  }

  y += 5;

  // Section 3: Filtered Control Domain x Framework Crosswalk Cell Badges
  if (controlDomains.length > 0 && frameworks.length > 0) {
    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('3. FILTERED DOMAIN × FRAMEWORK CELL STATUS ATTESTATION', margin, y);
    y += 5;

    const drawCrosswalkHeader = () => {
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(203, 213, 225);
      doc.rect(margin, y, contentWidth, 6, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(51, 65, 85);
      doc.text('DOMAIN', margin + 2, y + 4.1);
      doc.text('FRAMEWORK', margin + 26, y + 4.1);
      doc.text('OSCAL CONTROL ID', margin + 62, y + 4.1);
      doc.text('ARTICLE REF', margin + 106, y + 4.1);
      doc.text('CELL STATUS', margin + 152, y + 4.1);
      y += 6;
    };

    drawCrosswalkHeader();
    controlDomains.forEach(cd => {
      frameworks.forEach(fw => {
        const cell = getCellData(cd, fw);
        if (statusFilter !== 'ALL' && cell.status !== statusFilter) {
          return;
        }
        if (
          severityFilter !== 'ALL' &&
          getCellSeverity(cd, fw, cell.status) !== severityFilter
        ) {
          return;
        }
        if (y + 5.8 > bottomLimit) {
          drawFooter(doc, pageWidth, pageHeight, margin, pqcSignature, pageNumber);
          doc.addPage();
          pageNumber += 1;
          drawHeaderBanner(true);
          y = 34;
          drawCrosswalkHeader();
        }

        doc.setFillColor(255, 255, 255);
        doc.rect(margin, y, contentWidth, 5.8, 'F');
        doc.setDrawColor(241, 245, 249);
        doc.line(margin, y + 5.8, margin + contentWidth, y + 5.8);

        doc.setFont('courier', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(15, 23, 42);
        doc.text(cd.id, margin + 2, y + 4);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        doc.text(fw.shortCode.slice(0, 18), margin + 26, y + 4);

        doc.setFont('courier', 'normal');
        doc.text(cell.oscalControlId.slice(0, 22), margin + 62, y + 4);

        doc.setFont('helvetica', 'normal');
        doc.text(cell.articleRef.slice(0, 24), margin + 106, y + 4);

        drawStatusBadge(doc, cell.status, cell.status, margin + 152, y + 0.7, 27, 4.4);
        y += 5.8;
      });
    });
  }

  drawFooter(doc, pageWidth, pageHeight, margin, pqcSignature, pageNumber);

  const filename = `GIEN-Compliance-Matrix-Dossier-${activeCategory}-${Date.now()}.pdf`;
  doc.save(filename);
  return filename;
}
