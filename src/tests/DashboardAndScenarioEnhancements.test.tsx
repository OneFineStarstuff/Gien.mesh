import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GovernanceProvider } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { AppShell } from '../components/layout/AppShell.tsx';
import { DashboardPage } from '../pages/DashboardPage.tsx';
import { ScenarioPlannerPage } from '../pages/ScenarioPlannerPage.tsx';

// Mock heavy chart visualizations to isolate dashboard telemetry & navigation tests in jsdom
vi.mock('../components/charts/SystemicRiskTrendLine.tsx', () => ({
  SystemicRiskTrendLine: () => React.createElement('div', { 'data-testid': 'mock-trend-line' }),
}));
vi.mock('../components/charts/LiveRiskIndicesBarChart.tsx', () => ({
  LiveRiskIndicesBarChart: () => React.createElement('div', { 'data-testid': 'mock-bar-chart' }),
}));
vi.mock('../components/charts/SystemicRiskHistory.tsx', () => ({
  SystemicRiskHistory: () => React.createElement('div', { 'data-testid': 'mock-risk-history' }),
}));
vi.mock('../components/charts/SystemicRiskHeatmap.tsx', () => ({
  SystemicRiskHeatmap: () => React.createElement('div', { 'data-testid': 'mock-risk-heatmap' }),
}));
vi.mock('../components/charts/D3SystemicRiskHeatmap.tsx', () => ({
  D3SystemicRiskHeatmap: () => React.createElement('div', { 'data-testid': 'mock-d3-heatmap' }),
}));
vi.mock('../components/charts/RiskHeatmap.tsx', () => ({
  RiskHeatmap: () => React.createElement('div', { 'data-testid': 'mock-risk-matrix' }),
}));
vi.mock('../components/charts/SectorInfluenceGraph.tsx', () => ({
  SectorInfluenceGraph: () => React.createElement('div', { 'data-testid': 'mock-sector-graph' }),
}));
vi.mock('../components/charts/StakeholderImpactHeatmap.tsx', () => ({
  StakeholderImpactHeatmap: () => React.createElement('div', { 'data-testid': 'mock-stakeholder-heatmap' }),
}));
vi.mock('../components/common/RegulatoryAlertTicker.tsx', () => ({
  RegulatoryAlertTicker: () => React.createElement('div', { 'data-testid': 'mock-alert-ticker' }),
}));

describe('Dashboard CSV, Navigator, System Status, Export Report, and Scenario SVG Timeline', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('DashboardPage displays SystemStatusCard from /api/telemetry-snapshot, downloads CSV telemetry, and toggles DashboardNavigator by card count', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        timestampUtc: '2026-12-07T09:00:00Z',
        source: 'GIEN-API-MOCK',
        sampleMetrics: {
          s_sys: 0.238,
          p_doom: 0.000041,
          delta_drift: 0.017,
        },
      }),
    } as Response);

    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-csv');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const scrollIntoViewSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewSpy;

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <RealTimeNotificationProvider>
          <GovernanceProvider>
            <DashboardPage />
          </GovernanceProvider>
        </RealTimeNotificationProvider>
      </MemoryRouter>
    );

    // 1. SystemStatusCard consumes /api/telemetry-snapshot and displays Health Score
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/telemetry-snapshot',
        expect.objectContaining({ method: 'GET' })
      );
      expect(screen.getByTestId('system-status-card').textContent).toContain('API Snapshot');
    });
    expect(screen.getByTestId('system-health-score-value').textContent).toMatch(/^\d+\.\d%$/);

    // 2. Download CSV button exports snapshot metrics
    const csvBtn = screen.getByTestId('dashboard-download-csv');
    expect(csvBtn.textContent).toContain('Download CSV');
    fireEvent.click(csvBtn);
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(1);

    // 3. DashboardNavigator renders in FULL view (29 cards >= 15 threshold) and jumps to section
    const navigatorEl = screen.getByTestId('dashboard-navigator');
    expect(navigatorEl).toBeTruthy();
    expect(navigatorEl.textContent).toContain('(29 cards)');
    expect(screen.getByTestId('navigator-jump-section-active-operations')).toBeTruthy();

    fireEvent.click(screen.getByTestId('navigator-jump-section-risk-trends'));
    expect(scrollIntoViewSpy).toHaveBeenCalled();

    // 4. ExecutiveComplianceSummary renders Verified vs Pending donut chart from compliance scanner totals
    const execCompliance = screen.getByTestId('executive-compliance-summary');
    expect(execCompliance).toBeTruthy();
    expect(execCompliance.textContent).toContain('Executive Compliance Summary');
    expect(screen.getByTestId('executive-compliance-donut')).toBeTruthy();
    expect(screen.getByTestId('donut-segment-verified')).toBeTruthy();
    expect(screen.getByTestId('donut-segment-pending')).toBeTruthy();
    expect(screen.getByTestId('exec-verified-controls').textContent).toContain('540');
    expect(screen.getByTestId('exec-pending-controls').textContent).toContain('8');
    fireEvent.click(screen.getByTestId('exec-refresh-scan-btn'));
    expect(screen.getByTestId('exec-verified-pct').textContent).toMatch(/^\d+\.\d%$/);

    // 5. ActiveGovernanceOperationsFeed renders unified context items and reflects the CSV export user action
    const opsFeed = screen.getByTestId('active-governance-operations');
    expect(opsFeed).toBeTruthy();
    expect(opsFeed.textContent).toContain('Active Governance Operations');
    expect(opsFeed.textContent).toContain('Exported CSV Report');

    fireEvent.click(screen.getByTestId('ops-filter-COMPLIANCE_FINDING'));
    expect(screen.getByTestId('active-operations-list').textContent).toContain('Compliance Finding');
    fireEvent.click(screen.getByTestId('ops-filter-ALL'));

    // 6. Switching to Simplified Supervisory View drops cards to 14 < 15 and hides DashboardNavigator
    fireEvent.click(screen.getByRole('button', { name: /Simplified Supervisory View/i }));
    expect(screen.queryByTestId('dashboard-navigator')).toBeNull();
  });

  it('AppShell navigation Export Report button triggers browser-native window.print() and renders pulsing nav health dots that react to risk breaches', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <GovernanceProvider>
          <RealTimeNotificationProvider>
            <AppShell>
              <DashboardPage />
            </AppShell>
          </RealTimeNotificationProvider>
        </GovernanceProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId('header-utilities-menu-btn'));
    const exportBtn = screen.getByTestId('header-export-pdf');
    expect(exportBtn.textContent).toContain('Export Report');
    fireEvent.click(exportBtn);
    expect(printSpy).toHaveBeenCalledTimes(1);

    // Key navigation pages have pulsing green/amber/red health dots
    const riskDot = screen.getByTestId('nav-health-dot-risk-indices');
    const scannerDot = screen.getByTestId('nav-health-dot-compliance-scanner');
    const cryptoDot = screen.getByTestId('nav-health-dot-cryptographic-integrity');
    expect(riskDot.getAttribute('data-health-level')).toBe('RED'); // initial active alert in INITIAL_ALERTS triggers RED
    expect(scannerDot.getAttribute('data-health-level')).toBe('AMBER'); // initial OSCAL warning
    expect(cryptoDot.getAttribute('data-health-level')).toBe('GREEN'); // 100% WORM continuity
  });

  it('ScenarioPlannerPage renders interactive SVG timeline with Phase VI-δ to VII and Ω-GAR Dissolution presets plus S_sys and p(doom) SVG trajectories', () => {
    render(
      <MemoryRouter initialEntries={['/scenario-planner']}>
        <ScenarioPlannerPage />
      </MemoryRouter>
    );

    // 1. Initial baseline renders interactive SVG timeline and both S_sys & p(doom) lines
    expect(screen.getByTestId('interactive-svg-timeline')).toBeTruthy();
    expect(screen.getByTestId('transition-risk-svg-chart')).toBeTruthy();
    expect(screen.getByTestId('svg-line-sSys')).toBeTruthy();
    expect(screen.getByTestId('svg-line-pDoom')).toBeTruthy();

    const initialPoints = screen.getByTestId('svg-line-pDoom').getAttribute('points');

    // 2. Click Ω-GAR Dissolution preset and confirm timeline & p(doom) trajectory update
    fireEvent.click(screen.getByTestId('preset-omega-gar-dissolution'));
    expect(screen.getByTestId('interactive-svg-timeline').textContent).toContain('Ω-GAR Dissolution Sequence');
    const updatedPoints = screen.getByTestId('svg-line-pDoom').getAttribute('points');
    expect(updatedPoints).not.toBe(initialPoints);

    // 3. Click interactive timeline milestone node and confirm synchronized SVG chart tooltip
    fireEvent.click(screen.getByTestId('timeline-milestone-2'));
    const tooltip = screen.getByTestId('svg-trajectory-tooltip');
    expect(tooltip.textContent).toContain('S_sys:');
    expect(tooltip.textContent).toContain('p(doom):');

    // 4. Switch back to Phase VI-δ to VII preset
    fireEvent.click(screen.getByTestId('preset-phase-vi-to-vii'));
    expect(screen.getByTestId('interactive-svg-timeline').textContent).toContain('Phase VI-δ → Phase VII');
  });
});
