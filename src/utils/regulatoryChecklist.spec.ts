import { describe, it, expect } from 'vitest';
import {
  DEFAULT_COMPLETED_CHECKLIST_IDS,
  REGULATORY_MILESTONES,
  computeChecklistProgress,
} from './regulatoryChecklist.ts';

describe('regulatoryChecklist', () => {
  it('calculates completion percentage per framework', () => {
    const summary = computeChecklistProgress(REGULATORY_MILESTONES, DEFAULT_COMPLETED_CHECKLIST_IDS, 'ALL');
    expect(summary.total).toBe(REGULATORY_MILESTONES.length);
    expect(summary.completed).toBe(DEFAULT_COMPLETED_CHECKLIST_IDS.length);

    const eu = computeChecklistProgress(REGULATORY_MILESTONES, ['EUAIA-01', 'EUAIA-02'], 'EU_AI_ACT');
    expect(eu.percentage).toBe(50);
  });
});
