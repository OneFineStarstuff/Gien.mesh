import test from 'node:test';
import assert from 'node:assert/strict';
import { 
  computeSimulatedMerkleRoot, 
  calculateComplianceScore, 
  evaluateSystemicRiskThreshold,
  formatPqcSignature,
  runOscalValidation
} from './cryptoSim.ts';

test('computeSimulatedMerkleRoot handles empty and populated inputs', () => {
  const emptyRoot = computeSimulatedMerkleRoot([]);
  assert.equal(emptyRoot.length, 66);
  assert.match(emptyRoot, /^0x0+/);

  const hashes = [
    '0x1111111111111111111111111111111111111111111111111111111111111111',
    '0x2222222222222222222222222222222222222222222222222222222222222222'
  ];
  const root = computeSimulatedMerkleRoot(hashes);
  assert.equal(root.length, 66);
  assert.ok(root.startsWith('0x'));
});

test('calculateComplianceScore returns expected weighted percentage', () => {
  assert.equal(calculateComplianceScore(8, 2, 10), 90); // 8*1 + 2*0.5 = 9 / 10 = 90%
  assert.equal(calculateComplianceScore(10, 0, 10), 100);
  assert.equal(calculateComplianceScore(0, 0, 10), 0);
  assert.equal(calculateComplianceScore(0, 0, 0), 100);
});

test('evaluateSystemicRiskThreshold accurately classifies risk states', () => {
  assert.deepEqual(evaluateSystemicRiskThreshold(0.24, 0.31, 0.00004), { isAlert: false, level: 'NOMINAL' });
  assert.deepEqual(evaluateSystemicRiskThreshold(0.38, 0.31, 0.00004), { isAlert: true, level: 'ELEVATED' });
  assert.deepEqual(evaluateSystemicRiskThreshold(0.55, 0.31, 0.00004), { isAlert: true, level: 'CRITICAL' });
  assert.deepEqual(evaluateSystemicRiskThreshold(0.20, 0.20, 0.00012), { isAlert: true, level: 'CRITICAL' });
});

test('formatPqcSignature formats and truncates long hex values', () => {
  const signature = '0x1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b';
  const truncated = formatPqcSignature(signature, 8);
  assert.ok(truncated.includes('...'));
  assert.equal(truncated.slice(0, 8), '0x1a2b3c');
});

test('runOscalValidation validates valid and invalid OSCAL documents', () => {
  const valid = runOscalValidation({
    metadata: { title: 'GIEN System Security Plan' },
    controls: [{ id: 'CD-01-AC-1', title: 'Constitutional Invariant' }]
  });
  assert.equal(valid.isValid, true);
  assert.equal(valid.errors.length, 0);

  const invalid = runOscalValidation({
    metadata: {},
    controls: []
  });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.length >= 2);
});

test('statutory citations data contains complete EU AI Act, GDPR, and Basel III mappings', async () => {
  const { STATUTORY_CITATIONS } = await import('../data/automatedCitationsData.ts');
  assert.ok(STATUTORY_CITATIONS.length >= 9);

  const frameworks = new Set(STATUTORY_CITATIONS.map(c => c.framework));
  assert.ok(frameworks.has('EU_AI_ACT'));
  assert.ok(frameworks.has('GDPR'));
  assert.ok(frameworks.has('BASEL_III'));

  for (const citation of STATUTORY_CITATIONS) {
    assert.ok(citation.article.length > 0);
    assert.ok(citation.paragraph.length > 0);
    assert.ok(citation.merkleLeafHash.startsWith('0x'));
    assert.ok(citation.externalCitationUrl.startsWith('http'));
    assert.ok(citation.opaPolicySnippet.includes('package'));
  }
});

test('zkML models data defines zero-knowledge weight commitments and low latency', async () => {
  const { ZKML_MODELS } = await import('../data/zkmlProofsData.ts');
  assert.ok(ZKML_MODELS.length >= 5);

  for (const model of ZKML_MODELS) {
    assert.ok(model.weightCommitment.length > 10);
    assert.ok(model.privacyGuarantee.length > 20);
    assert.ok(model.publicInputs.driftEpsilon < 0.00001);
    assert.ok(model.verificationLatencyMs < 100);
  }
});

test('stakeholder personas data defines Regulator, Financial Institution, and Executive views with distinct RBAC rules', async () => {
  const { STAKEHOLDER_PERSONAS } = await import('../data/personaData.ts');
  assert.ok(STAKEHOLDER_PERSONAS.REGULATOR);
  assert.ok(STAKEHOLDER_PERSONAS.FINANCIAL_INSTITUTION);
  assert.ok(STAKEHOLDER_PERSONAS.EXECUTIVE);

  // Regulator has full supervisory clearance
  assert.equal(STAKEHOLDER_PERSONAS.REGULATOR.dataFilteringRules.showConfidentialSupervisoryNotes, true);
  assert.equal(STAKEHOLDER_PERSONAS.REGULATOR.dataFilteringRules.maskClassifiedSupervisoryNotes, false);

  // Financial Institution has operational view but masked supervisory deliberations
  assert.equal(STAKEHOLDER_PERSONAS.FINANCIAL_INSTITUTION.dataFilteringRules.showConfidentialSupervisoryNotes, false);
  assert.equal(STAKEHOLDER_PERSONAS.FINANCIAL_INSTITUTION.dataFilteringRules.maskClassifiedSupervisoryNotes, true);
  assert.equal(STAKEHOLDER_PERSONAS.FINANCIAL_INSTITUTION.dataFilteringRules.showEngineeringProofs, true);

  // Executive has abstracted complexity and expanded board executive summary
  assert.equal(STAKEHOLDER_PERSONAS.EXECUTIVE.dataFilteringRules.abstractTechnicalComplexity, true);
  assert.equal(STAKEHOLDER_PERSONAS.EXECUTIVE.dataFilteringRules.showExecutiveSummary, true);
});

test('phase comparison data contains complete specifications for Phase VI-δ and Ω-GAR across policy and constraints', async () => {
  const { DETAILED_PHASES, COMPARISON_ATTRIBUTES, QUICK_COMPARISON_PRESETS } = await import('../data/phaseComparisonData.ts');
  
  assert.ok(DETAILED_PHASES['Phase VI-δ']);
  assert.ok(DETAILED_PHASES['Ω-GAR']);
  assert.ok(COMPARISON_ATTRIBUTES.length >= 12);
  assert.ok(QUICK_COMPARISON_PRESETS.length >= 4);

  const phaseA = DETAILED_PHASES['Phase VI-δ'];
  const phaseB = DETAILED_PHASES['Ω-GAR'];

  // Check Phase VI-δ properties
  assert.equal(phaseA.isCurrent, true);
  assert.ok(phaseA.governancePolicy.constitutionalInvariants.includes('CI-001'));
  assert.ok(phaseA.architecturalConstraints.cryptographicPrimitives.includes('ML-DSA-65'));

  // Check Phase Ω-GAR properties
  assert.equal(phaseB.status, 'ETERNAL_DISSOLUTION');
  assert.ok(phaseB.governancePolicy.supervisoryOversightModel.includes('Dissolved'));
  assert.ok(phaseB.architecturalConstraints.interstellarBeaconStatus.includes('PERMANENT'));

  // Check comparison attributes covers both categories
  const categories = new Set(COMPARISON_ATTRIBUTES.map(a => a.category));
  assert.ok(categories.has('GOVERNANCE_POLICY'));
  assert.ok(categories.has('ARCHITECTURAL_CONSTRAINTS'));
});
