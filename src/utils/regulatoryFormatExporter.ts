import { jsPDF } from 'jspdf';
import { ControlDomain, RiskIndexItem, Role } from '../types/index.ts';
import { PqcSigningAlgorithm, computePqcSignature, deterministicHex } from './cryptoSigner.ts';

export type RegulatoryExportFormat = 'JSON_LD' | 'PDF_READY';

export interface RegulatoryDossierInput {
  filingRef: string;
  packageType: string;
  targetAudience: string;
  evaluationWindow: string;
  phase: string;
  role: Role;
  signerName: string;
  institutionCode?: string;
  pqcAlgorithm: PqcSigningAlgorithm;
  riskIndices: RiskIndexItem[];
  controlDomains: ControlDomain[];
  selectedDocumentIds: string[];
  includedSections: Record<string, boolean>;
  generatedAtUtc?: string;
}

export interface RegulatoryJsonLdOutput {
  format: 'JSON_LD';
  filename: string;
  sha3Digest: string;
  pqcSignature: string;
  jsonLdObject: Record<string, unknown>;
  jsonLdString: string;
  titleTag: string;
  abstractTag: string;
  contentTag: string;
}

export interface RegulatoryPdfReadySection {
  heading: string;
  body: string;
}

export interface RegulatoryPdfReadyOutput {
  format: 'PDF_READY';
  filename: string;
  sha3Digest: string;
  pqcSignature: string;
  titleTag: string;
  abstractTag: string;
  contentTag: string;
  sections: RegulatoryPdfReadySection[];
  structuredXmlPreview: string;
}

function formatMetricValue(value: number): string {
  return value < 0.01 ? value.toFixed(6) : value.toFixed(3);
}

function buildCoreTaggedContent(input: RegulatoryDossierInput): {
  titleText: string;
  abstractText: string;
  contentText: string;
  sections: RegulatoryPdfReadySection[];
  enabledSectionKeys: string[];
  sSysVal: number;
  pDoomVal: number;
  avgCompliancePct: number;
} {
  const sSys = input.riskIndices.find((r) => r.id === 's_sys' || r.symbol === 'S_sys');
  const gSri = input.riskIndices.find((r) => r.id === 'g_sri' || r.symbol === 'G-SRI');
  const pDoom = input.riskIndices.find((r) => r.id === 'p_doom' || r.symbol === 'p(doom)');

  const sSysVal = sSys?.value ?? 0.242;
  const gSriVal = gSri?.value ?? 0.285;
  const pDoomVal = pDoom?.value ?? 0.00072;

  const avgCompliancePct =
    input.controlDomains.length > 0
      ? Number(
          (
            input.controlDomains.reduce((acc, d) => acc + d.score, 0) /
            input.controlDomains.length
          ).toFixed(1)
        )
      : 92.4;

  const enabledSectionKeys = Object.entries(input.includedSections)
    .filter(([, enabled]) => Boolean(enabled))
    .map(([key]) => key);

  const titleText = `GIEN Supervisory Regulatory Dossier (${input.filingRef}) — ${input.packageType.replace(/_/g, ' ')}`;

  const abstractText =
    `Fictional / Simulated Supervisory Export for ${input.targetAudience} covering evaluation window ${input.evaluationWindow} under governance phase ${input.phase}. ` +
    `Composite systemic risk S_sys=${sSysVal.toFixed(3)}, G-SRI=${gSriVal.toFixed(3)}, p(doom)=${pDoomVal.toFixed(6)}, ` +
    `control domain mean=${avgCompliancePct}%, ${input.selectedDocumentIds.length} bundled documents, anchored with ${input.pqcAlgorithm} (simulated PQC attestation).`;

  const indexLines = input.riskIndices
    .map(
      (idx) =>
        `- ${idx.symbol} (${idx.name}): ${formatMetricValue(idx.value)} [threshold ${formatMetricValue(idx.threshold)}, status ${idx.status}]`
    )
    .join('\n');

  const domainLines = input.controlDomains
    .map((dom) => `- ${dom.id} ${dom.name}: ${dom.score}% (${dom.status}, open findings: ${dom.openFindings})`)
    .join('\n');

  const sections: RegulatoryPdfReadySection[] = [
    {
      heading: '1. Supervisory Metadata & Simulated Disclaimer',
      body:
        `Filing Ref: ${input.filingRef} | Evaluation Window: ${input.evaluationWindow} | Audience: ${input.targetAudience} | ` +
        `Persona Role: ${input.role} (${input.signerName}${input.institutionCode ? `, ${input.institutionCode}` : ''}). ` +
        `All GIEN telemetry and treaty constructs are simulated placeholders aligned against real EU AI Act, DORA, and NIST schemas.`,
    },
    {
      heading: '2. Systemic Risk Telemetry Summary (12 Indices)',
      body: indexLines || 'No risk indices loaded.',
    },
    {
      heading: '3. Control Domains Posture (CD-01 through CD-10)',
      body: domainLines || 'No control domains loaded.',
    },
    {
      heading: '4. Included Dossier Sections & Document Identifiers',
      body:
        `Included Sections (${enabledSectionKeys.length}): ${enabledSectionKeys.join(', ') || 'None'}\n` +
        `Bundled Documents (${input.selectedDocumentIds.length}): ${input.selectedDocumentIds.join(', ') || 'None'}`,
    },
  ];

  const contentText = sections.map((s) => `${s.heading}\n${s.body}`).join('\n\n');

  return {
    titleText,
    abstractText,
    contentText,
    sections,
    enabledSectionKeys,
    sSysVal,
    pDoomVal,
    avgCompliancePct,
  };
}

export function buildRegulatoryJsonLd(input: RegulatoryDossierInput): RegulatoryJsonLdOutput {
  const generatedAtUtc = input.generatedAtUtc || '2026-12-06T09:00:00Z';
  const core = buildCoreTaggedContent(input);

  const canonicalSeed = [
    input.filingRef,
    input.packageType,
    input.targetAudience,
    input.evaluationWindow,
    input.phase,
    input.pqcAlgorithm,
    core.sSysVal.toFixed(4),
    core.pDoomVal.toFixed(6),
    core.enabledSectionKeys.join(','),
    input.selectedDocumentIds.join(','),
  ].join('|');

  const sha3Digest = '0x' + deterministicHex(`JSONLD::${canonicalSeed}`, 64);
  const pqcSignature = computePqcSignature(input.pqcAlgorithm, sha3Digest, input.signerName);

  const jsonLdObject: Record<string, unknown> = {
    '@context': {
      '@vocab': 'https://schema.org/',
      gien: 'https://gien.mesh/vocab/v2.4#',
      oscal: 'https://pages.nist.gov/OSCAL/ns/1.2.3#',
    },
    '@type': 'Report',
    '@id': `urn:gien:filing:${input.filingRef}:jsonld`,
    'gien:simulationNotice':
      'FICTIONAL / SIMULATED TELEMETRY PLACEHOLDERS — Not live production measurements.',
    'gien:schemaStructure': 'title-abstract-content-v1',
    title: core.titleText,
    abstract: core.abstractText,
    content: core.contentText,
    '<title>': core.titleText,
    '<abstract>': core.abstractText,
    '<content>': core.contentText,
    datePublished: generatedAtUtc,
    'oscal:version': '1.2.3',
    'gien:filingRef': input.filingRef,
    'gien:packageType': input.packageType,
    'gien:targetAudience': input.targetAudience,
    'gien:evaluationWindow': input.evaluationWindow,
    'gien:governancePhase': input.phase,
    'gien:signatory': {
      role: input.role,
      name: input.signerName,
      institutionCode: input.institutionCode ?? 'SUPERVISORY-COLLEGE-CORE',
    },
    'gien:includedSections': core.enabledSectionKeys,
    'gien:selectedDocumentIds': input.selectedDocumentIds,
    'gien:systemicRiskIndices': input.riskIndices.map((idx) => ({
      symbol: idx.symbol,
      value: idx.value,
      threshold: idx.threshold,
      status: idx.status,
    })),
    'gien:controlDomains': input.controlDomains.map((dom) => ({
      id: dom.id,
      name: dom.name,
      score: dom.score,
      status: dom.status,
    })),
    'gien:cryptographicSeal': {
      algorithm: input.pqcAlgorithm,
      sha3Digest,
      pqcSignature,
      simulatedAttestation: true,
    },
  };

  return {
    format: 'JSON_LD',
    filename: `${input.filingRef}-regulatory-export.jsonld`,
    sha3Digest,
    pqcSignature,
    jsonLdObject,
    jsonLdString: JSON.stringify(jsonLdObject, null, 2),
    titleTag: core.titleText,
    abstractTag: core.abstractText,
    contentTag: core.contentText,
  };
}

function escapeXmlTags(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildPdfReadyStructuredExport(input: RegulatoryDossierInput): RegulatoryPdfReadyOutput {
  const core = buildCoreTaggedContent(input);
  const canonicalSeed = [
    'PDF_READY',
    input.filingRef,
    input.packageType,
    input.targetAudience,
    input.evaluationWindow,
    input.phase,
    input.pqcAlgorithm,
    core.sSysVal.toFixed(4),
    core.enabledSectionKeys.join(','),
    input.selectedDocumentIds.join(','),
  ].join('|');

  const sha3Digest = '0x' + deterministicHex(`PDFREADY::${canonicalSeed}`, 64);
  const pqcSignature = computePqcSignature(input.pqcAlgorithm, sha3Digest, input.signerName);

  const structuredXmlPreview = [
    '<regulatoryExport format="PDF_READY" oscalVersion="1.2.3">',
    `  <title>${escapeXmlTags(core.titleText)}</title>`,
    `  <abstract>${escapeXmlTags(core.abstractText)}</abstract>`,
    '  <content>',
    ...core.sections.map(
      (sec) => `    [${sec.heading}]\n${sec.body}`
    ),
    `    [Cryptographic Seal] Algorithm: ${input.pqcAlgorithm} | SHA3: ${sha3Digest}`,
    '  </content>',
    '</regulatoryExport>',
  ].join('\n');

  return {
    format: 'PDF_READY',
    filename: `${input.filingRef}-regulatory-dossier.pdf`,
    sha3Digest,
    pqcSignature,
    titleTag: core.titleText,
    abstractTag: core.abstractText,
    contentTag: core.contentText,
    sections: core.sections,
    structuredXmlPreview,
  };
}

export function downloadJsonLdFile(output: RegulatoryJsonLdOutput): string {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([output.jsonLdString], {
      type: 'application/ld+json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = output.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
  return output.filename;
}

export function exportRegulatoryStructuredPdf(output: RegulatoryPdfReadyOutput): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return output.filename;
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(30, 41, 59);
  const titleLines = doc.splitTextToSize(`<title> ${output.titleTag} </title>`, maxWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 16 + 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const abstractLines = doc.splitTextToSize(`<abstract> ${output.abstractTag} </abstract>`, maxWidth);
  doc.text(abstractLines, margin, y);
  y += abstractLines.length * 13 + 12;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('<content>', margin, y);
  y += 16;

  for (const sec of output.sections) {
    if (y > 740) {
      doc.addPage();
      y = 48;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(sec.heading, margin, y);
    y += 14;

    doc.setFont('courier', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    const bodyLines = doc.splitTextToSize(sec.body, maxWidth);
    for (const line of bodyLines) {
      if (y > 760) {
        doc.addPage();
        y = 48;
      }
      doc.text(line, margin, y);
      y += 11;
    }
    y += 8;
  }

  if (y > 750) {
    doc.addPage();
    y = 48;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('</content>', margin, y);
  y += 16;

  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.text(`SHA3: ${output.sha3Digest}`, margin, y);
  y += 11;
  doc.text(`PQC: ${output.pqcSignature}`, margin, y);

  doc.save(output.filename);
  return output.filename;
}
