import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_COMPLETED_CHECKLIST_IDS,
  REGULATORY_MILESTONES,
  computeChecklistProgress,
} from './regulatoryChecklist';

test('computeChecklistProgress calculates totals across all frameworks and per framework', () => {
  const allProgress = computeChecklistProgress(
    REGULATORY_MILESTONES,
    DEFAULT_COMPLETED_CHECKLIST_IDS,
    'ALL'
  );
  assert.equal(allProgress.total, REGULATORY_MILESTONES.length);
  assert.equal(allProgress.completed, DEFAULT_COMPLETED_CHECKLIST_IDS.length);
  assert.ok(allProgress.percentage > 0 && allProgress.percentage < 100);

  const euProgress = computeChecklistProgress(
    REGULATORY_MILESTONES,
    ['EUAIA-01', 'EUAIA-02', 'EUAIA-03', 'EUAIA-04'],
    'EU_AI_ACT'
  );
  assert.equal(euProgress.total, 4);
  assert.equal(euProgress.completed, 4);
  assert.equal(euProgress.percentage, 100);
});
