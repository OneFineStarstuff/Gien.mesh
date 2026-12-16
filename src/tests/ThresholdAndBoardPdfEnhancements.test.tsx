import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GovernanceProvider } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { RecentRiskAlerts } from '../components/dashboard/RecentRiskAlerts.tsx';
import { ExecutiveComplianceSummary } from '../components/dashboard/ExecutiveComplianceSummary.tsx';

const { mockBoardPdfSave, mockBoardPdfText, mockBoardPdfLines } = vi.hoisted(() => ({
  mockBoardPdfSave: vi.fn(),
  mockBoardPdfText: vi.fn(),
  mockBoardPdfLines: vi.fn(),
}));

vi.mock('jspdf', () => {
  class MockJsPDF {
    internal = { pageSize: { getWidth: () => 210, getHeight: () => 297 } };
    setFillColor = vi.fn();
    setDrawColor = vi.fn();
    setTextColor = vi.fn();
    setFont = vi.fn();
    setFontSize = vi.fn();
    rect = vi.fn();
    roundedRect = vi.fn();
    circle = vi.fn();
    lines = mockBoardPdfLines;
    line = vi.fn();
    text = mockBoardPdfText;
    splitTextToSize = (text: string) => [text];
    addPage = vi.fn();
    save = mockBoardPdfSave;
  }
  return { jsPDF: MockJsPDF };
});

describe('Trajectory Threshold Configuration Modal & Executive Compliance Board PDF Export', () => {
  beforeEach(() => {
    localStorage.clear();
    mockBoardPdfSave.mockClear();
    mockBoardPdfText.mockClear();
    mockBoardPdfLines.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('opens TrajectoryThresholdModal, validates bounds strictly, saves custom limits, updates UI, and resets defaults', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <GovernanceProvider>
          <RealTimeNotificationProvider>
            <RecentRiskAlerts />
          </RealTimeNotificationProvider>
        </GovernanceProvider>
      </MemoryRouter>
    );

    const configBtn = screen.getByTestId('configure-trajectory-thresholds-btn');
    expect(configBtn.textContent).toContain('Configure Thresholds');
    fireEvent.click(configBtn);

    const modal = screen.getByTestId('trajectory-threshold-modal');
    expect(modal).toBeTruthy();

    const sSysDeltaInput = screen.getByTestId('input-s-sys-max-delta') as HTMLInputElement;
    const saveBtn = screen.getByTestId('save-trajectory-thresholds-btn') as HTMLButtonElement;

    // Invalid negative bound shows alert and disables save
    fireEvent.change(sSysDeltaInput, { target: { value: '-0.05' } });
    expect(screen.getByRole('alert').textContent).toContain('valid positive threshold bounds');
    expect(saveBtn.disabled).toBe(true);

    // Valid tighter custom bound saves cleanly and updates UI limit
    fireEvent.change(sSysDeltaInput, { target: { value: '0.025' } });
    expect(saveBtn.disabled).toBe(false);
    fireEvent.click(saveBtn);

    expect(screen.queryByTestId('trajectory-threshold-modal')).toBeNull();
    expect(screen.getByTestId('configure-trajectory-thresholds-btn').textContent).toContain(
      'Thresholds (Custom)'
    );
    expect(screen.getByTestId('trajectory-status-s_sys').textContent).toContain('Limit: ≤+0.025');

    // Reopen and reset back to statutory defaults
    fireEvent.click(screen.getByTestId('configure-trajectory-thresholds-btn'));
    fireEvent.click(screen.getByTestId('reset-trajectory-thresholds-btn'));
    expect(screen.getByTestId('trajectory-status-s_sys').textContent).toContain('Limit: ≤+0.050');
  });

  it('ExecutiveComplianceSummary Export Board PDF button generates vector donut + control stats PDF', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <GovernanceProvider>
          <ExecutiveComplianceSummary />
        </GovernanceProvider>
      </MemoryRouter>
    );

    const exportBtn = screen.getByTestId('exec-export-board-pdf-btn');
    expect(exportBtn.textContent).toContain('Export Board PDF');
    fireEvent.click(exportBtn);

    expect(mockBoardPdfSave).toHaveBeenCalledTimes(1);
    expect(mockBoardPdfSave.mock.calls[0][0]).toMatch(
      /^GIEN-Board-Compliance-Summary-\d{4}-\d{2}-\d{2}\.pdf$/
    );
    expect(mockBoardPdfLines.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(exportBtn.textContent).toContain('Board PDF ✓');
  });
});
