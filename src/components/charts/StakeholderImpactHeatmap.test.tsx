import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { GovernanceProvider } from '../../context/GovernanceContext.tsx';
import { StakeholderImpactHeatmap } from './StakeholderImpactHeatmap.tsx';

describe('StakeholderImpactHeatmap', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders 10 GIEN control domains across 5 stakeholder roles and syncs telemetry simulation engine', async () => {
    render(
      <GovernanceProvider>
        <StakeholderImpactHeatmap />
      </GovernanceProvider>
    );

    expect(screen.getByText('Stakeholder Impact Heatmap')).toBeTruthy();
    expect(screen.getByTestId('impact-cell-CD-01-REGULATOR')).toBeTruthy();
    expect(screen.getByTestId('impact-cell-CD-10-RESEARCHER')).toBeTruthy();

    fireEvent.click(screen.getByTestId('impact-cell-CD-08-FINANCIAL_INSTITUTION'));
    expect(screen.getByTestId('stakeholder-impact-inspector').textContent).toContain('CD-08');

    fireEvent.click(screen.getByTestId('sync-stakeholder-heatmap-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('stakeholder-impact-heatmap').textContent).toMatch(
        /Simulation Engine|Telemetry API/i
      );
    });
  });
});
