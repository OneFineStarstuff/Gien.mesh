import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { RegulatoryRoadmap } from './RegulatoryRoadmap.tsx';
import {
  REGULATORY_ROADMAP_MILESTONES,
  filterRoadmapMilestones,
  computeRoadmapStats,
} from '../../utils/regulatoryRoadmapData.ts';

vi.mock('../../services/googleSearchGrounding.ts', () => ({
  fetchRegulatorySearchGrounding: vi.fn(async () => ({
    query: 'mock-query',
    lastUpdatedUtc: '2026-10-20T09:00:00.000Z',
    updates: [
      {
        title: 'EU AI Act Annex IV Technical Documentation Enforcement Deadlines',
        source: 'European Commission AI Office Bulletin',
        summary: 'Standardized templates for high-risk AI technical documentation.',
        timestamp: '2026-10-18',
        jurisdiction: 'European Union',
        frameworkTag: 'EU AI Act',
      },
      {
        title: 'DORA Article 17 Post-Quantum Cryptographic Migration Guidelines',
        source: 'European Supervisory Authorities',
        summary: 'Migration to NIST FIPS 204 lattice primitives.',
        timestamp: '2026-10-08',
        jurisdiction: 'European Union',
        frameworkTag: 'DORA',
      },
    ],
    groundingSearchQueries: ['EU AI Act', 'DORA'],
  })),
}));

describe('RegulatoryRoadmap', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates official EUR-Lex statutory dates in pure roadmap dataset', () => {
    const euAiActHighRisk = REGULATORY_ROADMAP_MILESTONES.find(m => m.id === 'AIACT-2026-HIGHRISK');
    const doraApply = REGULATORY_ROADMAP_MILESTONES.find(m => m.id === 'DORA-2025-APPLY');

    expect(euAiActHighRisk?.effectiveDateIso).toBe('2026-08-02');
    expect(doraApply?.effectiveDateIso).toBe('2025-01-17');

    const doraOnly = filterRoadmapMilestones(REGULATORY_ROADMAP_MILESTONES, {
      frameworkFilter: 'DORA',
      statusFilter: 'ALL',
      horizonFilter: 'ALL',
    });
    expect(doraOnly.every(m => m.framework === 'DORA')).toBe(true);
    expect(computeRoadmapStats(doraOnly).doraCount).toBe(doraOnly.length);
  });

  it('renders milestones, synchronizes Search Grounding, and filters by framework', async () => {
    render(<RegulatoryRoadmap />);

    expect(
      screen.getByText(/Regulatory Roadmap: EU AI Act & DORA Statutory Timeline/i)
    ).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText(/Grounding synced:/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId('roadmap-filter-fw-DORA'));
    expect(screen.getByText('DORA Full Statutory Application')).toBeTruthy();
    expect(screen.queryByText('EU AI Act Entry into Force')).toBeNull();
  });
});
