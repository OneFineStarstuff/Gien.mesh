import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_CONSTITUTIONAL_INVARIANTS,
  SANDBOX_SCENARIOS,
  runTlaInvariantProofEngine,
} from './tlaInvariantSandbox.ts';

test('registry defines all 24 invariants CI-001 through CI-024 in sequential order', () => {
  assert.equal(ALL_CONSTITUTIONAL_INVARIANTS.length, 24);
  for (let i = 0; i < 24; i++) {
    const expectedCode = `CI-${String(i + 1).padStart(3, '0')}`;
    assert.equal(ALL_CONSTITUTIONAL_INVARIANTS[i].id, expectedCode);
    assert.equal(ALL_CONSTITUTIONAL_INVARIANTS[i].code, expectedCode);
  }
});

test('baseline TLA+ sandbox run passes all 24 invariants with 0 failures', () => {
  const report = runTlaInvariantProofEngine([]);
  assert.equal(report.overallStatus, 'PASS');
  assert.equal(report.totalInvariants, 24);
  assert.equal(report.passedCount, 24);
  assert.equal(report.failedCount, 0);
  assert.ok(report.results.every((r) => r.status === 'PASS' && r.counterexampleTrace === null));
});

test('toggling ROGUE_ASA_DRIFT fails CI-003, CI-013, CI-014, CI-023 with counterexample traces', () => {
  const report = runTlaInvariantProofEngine(['ROGUE_ASA_DRIFT']);
  assert.equal(report.overallStatus, 'FAIL');
  assert.equal(report.failedCount, 4);
  assert.equal(report.passedCount, 20);

  const failedIds = report.results
    .filter((r) => r.status === 'FAIL')
    .map((r) => r.id);
  assert.deepEqual(failedIds, ['CI-003', 'CI-013', 'CI-014', 'CI-023']);

  for (const failed of report.results.filter((r) => r.status === 'FAIL')) {
    assert.ok(Array.isArray(failed.counterexampleTrace));
    assert.equal(failed.counterexampleTrace.length, 3);
  }
});

test('activating all 6 scenarios triggers deterministic FAIL across all 24 invariants', () => {
  const allIds = SANDBOX_SCENARIOS.map((s) => s.id);
  const reportA = runTlaInvariantProofEngine(allIds);
  const reportB = runTlaInvariantProofEngine([...allIds].reverse());

  assert.equal(reportA.overallStatus, 'FAIL');
  assert.equal(reportA.failedCount, 24);
  assert.equal(reportA.passedCount, 0);
  assert.equal(reportA.proofDigest, reportB.proofDigest);
});
