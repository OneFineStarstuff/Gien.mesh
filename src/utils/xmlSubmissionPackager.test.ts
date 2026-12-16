import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUBMISSION_DOCUMENT_CATALOG,
  assembleXmlSubmissionPackage,
  getDefaultSelectedDocumentIds,
  simulatePqcBundledDispatch,
} from './xmlSubmissionPackager';

test('assembleXmlSubmissionPackage produces valid XML with <title>, <abstract>, and <content> tags for selected documents', () => {
  const defaultIds = getDefaultSelectedDocumentIds();
  assert.equal(SUBMISSION_DOCUMENT_CATALOG.length, 6);

  const fullPkg = assembleXmlSubmissionPackage({
    filingRef: 'SGR-028-TEST-001',
    packageType: 'DAILY_SUPERVISORY_BRIEF',
    targetAudience: 'SUPERVISORY_COLLEGE',
    selectedDocumentIds: defaultIds,
    pqcAlgorithm: 'ML-DSA-65',
  });

  assert.match(fullPkg.xmlPayload, /<submissionPackage[^>]*>/);
  assert.match(fullPkg.xmlPayload, /<title>[\s\S]*SGR-028-TEST-001[\s\S]*<\/title>/);
  assert.match(fullPkg.xmlPayload, /<abstract>[\s\S]*6 core governance document\(s\)[\s\S]*<\/abstract>/);
  assert.match(fullPkg.xmlPayload, /<content>[\s\S]*<selectedDocuments count="6">[\s\S]*<\/content>/);
  assert.ok(fullPkg.pqcSignature.startsWith('ML-DSA-65::0x'));

  // Deselecting documents updates XML document count, digest, and signature deterministically
  const subsetPkg = assembleXmlSubmissionPackage({
    filingRef: 'SGR-028-TEST-001',
    packageType: 'DAILY_SUPERVISORY_BRIEF',
    targetAudience: 'SUPERVISORY_COLLEGE',
    selectedDocumentIds: ['DOC-CM-01', 'DOC-RR-01'],
    pqcAlgorithm: 'ML-DSA-87',
  });

  assert.match(subsetPkg.xmlPayload, /<selectedDocuments count="2">/);
  assert.notEqual(subsetPkg.xmlDigestSha3, fullPkg.xmlDigestSha3);
  assert.ok(subsetPkg.pqcSignature.startsWith('ML-DSA-87::0x'));
});

test('assembleXmlSubmissionPackage escapes XML special characters in user metadata', () => {
  const pkg = assembleXmlSubmissionPackage({
    filingRef: 'SGR-028 & <TEST>',
    selectedDocumentIds: ['DOC-AL-01'],
  });

  assert.ok(pkg.xmlPayload.includes('SGR-028 &amp; &lt;TEST&gt;'));
  assert.ok(!pkg.xmlPayload.includes('filingRef="SGR-028 & <TEST>"'));
});

test('simulatePqcBundledDispatch generates deterministic ML-KEM + PQC signature envelope and node receipts', () => {
  const pkg = assembleXmlSubmissionPackage({
    selectedDocumentIds: ['DOC-CM-01', 'DOC-RR-01', 'DOC-AL-01'],
    pqcAlgorithm: 'ML-DSA-87',
  });

  const receiptA = simulatePqcBundledDispatch(pkg, '2026-10-20T09:05:12.000Z');
  const receiptB = simulatePqcBundledDispatch(pkg, '2026-10-20T09:05:12.000Z');

  assert.deepEqual(receiptA, receiptB);
  assert.equal(receiptA.kemAlgorithm, 'ML-KEM-1024');
  assert.equal(receiptA.signingAlgorithm, 'ML-DSA-87');
  assert.equal(receiptA.collegeNodesReached, 194);
  assert.equal(receiptA.nodeReceipts.length, 5);
  assert.ok(receiptA.nodeReceipts.every((r) => r.status === 'ACKNOWLEDGED' && r.receiptHash.startsWith('0x')));
});
