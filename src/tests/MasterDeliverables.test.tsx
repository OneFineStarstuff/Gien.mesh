import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GovernanceProvider } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { ComplianceScannerPage } from '../pages/ComplianceScannerPage.tsx';
import { RealTimeD3TelemetryChart } from '../components/charts/RealTimeD3TelemetryChart.tsx';
import { UnifiedGovernanceDossierViewer } from '../components/governance/UnifiedGovernanceDossierViewer.tsx';

const { mockDossierPdfSave, mockDossierPdfText } = vi.hoisted(() => ({
  mockDossierPdfSave: vi.fn(),
  mockDossierPdfText: vi.fn(),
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
    lines = vi.fn();
    line = vi.fn();
    text = mockDossierPdfText;
    splitTextToSize = (text: string) => [text];
    addPage = vi.fn();
    save = mockDossierPdfSave;
  }
  return { jsPDF: MockJsPDF };
});

describe('Security Assessment PDF Dossier, Real-Time D3 Chart & 2026-2035 Master Blueprint', () => {
  beforeEach(() => {
    localStorage.clear();
    mockDossierPdfSave.mockClear();
    mockDossierPdfText.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('ComplianceScannerPage exports formatted Security & Compliance Assessment PDF Dossier', () => {
    render(
      <MemoryRouter initialEntries={['/compliance-scanner']}>
        <GovernanceProvider>
          <RealTimeNotificationProvider>
            <ComplianceScannerPage />
          </RealTimeNotificationProvider>
        </GovernanceProvider>
      </MemoryRouter>
    );

    const exportBtn = screen.getByTestId('export-security-compliance-dossier-pdf');
    expect(exportBtn.textContent).toContain('Export PDF Dossier');
    fireEvent.click(exportBtn);

    expect(mockDossierPdfSave).toHaveBeenCalledTimes(1);
    expect(mockDossierPdfSave.mock.calls[0][0]).toMatch(
      /^GIEN-Security-Compliance-Dossier-\d{4}-\d{2}-\d{2}\.pdf$/
    );
    const renderedText = mockDossierPdfText.mock.calls.map(c => String(c[0])).join('\n');
    expect(renderedText).toContain('SECURITY & COMPLIANCE ASSESSMENT DOSSIER');
    expect(renderedText).toContain('EXECUTIVE SECURITY & COMPLIANCE ASSESSMENT SCORECARD');
  });

  it('RealTimeD3TelemetryChart renders live D3 SVG paths, appends samples, and toggles series', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <GovernanceProvider>
          <RealTimeD3TelemetryChart />
        </GovernanceProvider>
      </MemoryRouter>
    );

    const chart = screen.getByTestId('realtime-d3-telemetry-chart');
    expect(chart.textContent).toContain('Real-Time D3 Systemic Risk Telemetry Stream');
    expect(chart.textContent).toContain('6 samples');

    // Capture manual sample and confirm buffer advances to 7 samples
    const sampleBtn = screen.getByTestId('realtime-d3-sample-tick');
    fireEvent.click(sampleBtn);
    expect(chart.textContent).toContain('7 samples');

    // Verify D3 SVG generated path elements and axes
    const svg = screen.getByTestId('realtime-d3-svg');
    expect(svg).toBeTruthy();
    expect(svg.querySelectorAll('path').length).toBeGreaterThanOrEqual(7);

    // Toggle series button updates aria-pressed cleanly
    const gSriBtn = screen.getByTestId('realtime-d3-series-gSri');
    expect(gSriBtn.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(gSriBtn);
    expect(gSriBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('UnifiedGovernanceDossierViewer renders 2026-2035 Master Blueprint tab and triggers Markdown export', () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-blueprint');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/audit-logs']}>
        <GovernanceProvider>
          <UnifiedGovernanceDossierViewer />
        </GovernanceProvider>
      </MemoryRouter>
    );

    const blueprintTab = screen.getByTestId('dossier-tab-MASTER_BLUEPRINT_2035');
    fireEvent.click(blueprintTab);

    const panel = screen.getByTestId('dossier-panel-master-blueprint');
    expect(panel.textContent).toContain('Enterprise AI Agent Interoperability Protocol');
    expect(panel.textContent).toContain('GovernancePolicySimulator');
    expect(panel.textContent).toContain('PromptArchitect');
    expect(panel.textContent).toContain('verify_tpm_pcr_quote');

    const mdBtn = screen.getByTestId('download-master-blueprint-md');
    fireEvent.click(mdBtn);
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(1);
  });
});
