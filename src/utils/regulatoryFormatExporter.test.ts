import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRegulatoryJsonLd,
  buildPdfReadyStructuredExport,
} from './regulatoryFormatExporter.ts';
import { RISK_INDICES_DATA, CONTROL_DOMAINS } from '../data/mockData.ts';

const baseInput = {
  filingRef: 'SGR-028-2026-Q4',
  packageType: 'DAILY_SUPERVISORY_BRIEF',
  targetAudience: 'SUPERVISORY_COLLEGE',
  evaluationWindow: '2026-12-05 09:00 UTC -> 2026-12-06 09:00 UTC',
  phase: 'Phase VI-δ',
  role: 'REGULATOR' as const,
  signerName: 'Dr. Helena Vance-Holt',
  institutionCode: 'SUPERVISORY-COLLEGE-EU',
  pqcAlgorithm: 'ML-DSA-65' as const,
  riskIndices: RISK_INDICES_DATA,
  controlDomains: CONTROL_DOMAINS,
  selectedDocumentIds: ['DOC-01-COMPLIANCE-MATRIX', 'DOC-02-RISK-TELEMETRY'],
  includedSections: {
    execSummary: true,
    riskIndices: true,
    complianceMatrix: true,
    cryptoIntegrity: false,
  },
  generatedAtUtc: '2026-12-06T09:00:00Z',
};

test('buildRegulatoryJsonLd outputs deterministic JSON-LD with <title>, <abstract>, <content> schema', () => {
  const resultA = buildRegulatoryJsonLd(baseInput);
  const resultB = buildRegulatoryJsonLd(baseInput);

  assert.equal(resultA.format, 'JSON_LD');
  assert.equal(resultA.sha3Digest, resultB.sha3Digest);
  assert.equal(resultA.pqcSignature, resultB.pqcSignature);

  const parsed = JSON.parse(resultA.jsonLdString);
  assert.equal(parsed['@type'], 'Report');
  assert.ok(parsed['@context']);
  assert.equal(parsed['oscal:version'], '1.2.3');
  assert.ok(typeof parsed.title === 'string' && parsed.title.includes('SGR-028-2026-Q4'));
  assert.ok(typeof parsed.abstract === 'string' && parsed.abstract.includes('Phase VI-δ'));
  assert.ok(typeof parsed.content === 'string' && parsed.content.includes('S_sys'));
  assert.equal(parsed['<title>'], parsed.title);
  assert.equal(parsed['<abstract>'], parsed.abstract);
  assert.equal(parsed['<content>'], parsed.content);
  assert.deepEqual(parsed['gien:includedSections'], [
    'execSummary',
    'riskIndices',
    'complianceMatrix',
  ]);
});

test('buildPdfReadyStructuredExport formats XML-tagged <title>, <abstract>, <content> preview deterministically', () => {
  const pdfReady = buildPdfReadyStructuredExport(baseInput);

  assert.equal(pdfReady.format, 'PDF_READY');
  assert.ok(pdfReady.filename.endsWith('.pdf'));
  assert.ok(pdfReady.structuredXmlPreview.includes('<title>'));
  assert.ok(pdfReady.structuredXmlPreview.includes('</title>'));
  assert.ok(pdfReady.structuredXmlPreview.includes('<abstract>'));
  assert.ok(pdfReady.structuredXmlPreview.includes('</abstract>'));
  assert.ok(pdfReady.structuredXmlPreview.includes('<content>'));
  assert.ok(pdfReady.structuredXmlPreview.includes('</content>'));
  assert.equal(pdfReady.sections.length, 4);

  const changedInput = {
    ...baseInput,
    selectedDocumentIds: ['DOC-01-COMPLIANCE-MATRIX'],
  };
  const changed = buildPdfReadyStructuredExport(changedInput);
  assert.notEqual(changed.sha3Digest, pdfReady.sha3Digest);
});
