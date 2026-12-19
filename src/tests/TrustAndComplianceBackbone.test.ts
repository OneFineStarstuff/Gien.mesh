import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { RISK_INDICES_DATA } from '../data/mockData.ts';
import {
  RISK_INDEX_REGULATORY_META,
  getRiskIndexRegulatoryMeta,
} from '../data/riskIndexRegulatoryMeta.ts';
import {
  GlobalRiskIndexTooltipOverlay,
  RiskIndexLabel,
} from '../components/common/GlobalRiskIndexTooltip.tsx';
import { GovernanceProvider, useGovernance } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { StakeholderActivityLog } from '../components/dashboard/StakeholderActivityLog.tsx';
import { NotificationHistory } from '../components/dashboard/NotificationHistory.tsx';
import { notificationBus } from '../services/notificationBus.ts';
import { useGlobalHotkeys } from '../hooks/useGlobalHotkeys.ts';
import { AppShell } from '../components/layout/AppShell.tsx';
import { SubmissionPackagesPage } from '../pages/SubmissionPackagesPage.tsx';
import { ComplianceMatrixPage } from '../pages/ComplianceMatrixPage.tsx';

vi.mock('../components/charts/OscalComplianceTimeline.tsx', () => ({
  OscalComplianceTimeline: () => React.createElement('div', { 'data-testid': 'mock-oscal-timeline' }),
}));

vi.mock('../components/compliance/RegulatoryInsightSidebar.tsx', () => ({
  RegulatoryInsightSidebar: () => null,
}));

vi.mock('../components/compliance/RegulatoryChecklistWidget.tsx', () => ({
  RegulatoryChecklistWidget: () => React.createElement('div', { 'data-testid': 'mock-checklist' }),
}));

const HotkeyHarness: React.FC = () => {
  useGlobalHotkeys();
  const { commandPaletteOpen } = useGovernance();
  const location = useLocation();
  return React.createElement(
    'div',
    null,
    React.createElement('span', { 'data-testid': 'hotkey-route' }, location.pathname),
    React.createElement('span', { 'data-testid': 'hotkey-palette' }, String(commandPaletteOpen))
  );
};

describe('Trust Backbone, EU AI Act / DORA Tooltip, Hotkeys, Print Export & Dossier', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('defines complete EU AI Act and DORA regulatory definitions for all 12 risk indices', () => {
    expect(RISK_INDEX_REGULATORY_META).toHaveLength(12);
    for (const idx of RISK_INDICES_DATA) {
      const byId = getRiskIndexRegulatoryMeta(idx.id);
      const bySymbol = getRiskIndexRegulatoryMeta(idx.symbol);
      expect(byId).not.toBeNull();
      expect(bySymbol).not.toBeNull();
      expect(byId?.fullDefinition.length).toBeGreaterThan(20);
      expect(byId?.euAiActRelevance).toMatch(/EU AI Act/i);
      expect(byId?.doraRelevance).toMatch(/DORA/i);
    }
  });

  it('activates global tooltip on hover and focus for risk index labels displaying EU AI Act & DORA standards', () => {
    render(
      React.createElement(
        'div',
        null,
        React.createElement(RiskIndexLabel, { indexKey: 'S_sys' }, 'S_sys'),
        React.createElement(RiskIndexLabel, { indexKey: 'Δ_drift' }, 'Δ_drift'),
        React.createElement(GlobalRiskIndexTooltipOverlay)
      )
    );

    const sSysEl = screen.getByText('S_sys').closest('[data-risk-index]')!;
    fireEvent.mouseOver(sSysEl);

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.textContent).toContain('Systemic Risk Score');
    expect(tooltip.textContent).toContain('EU AI Act Relevance');
    expect(tooltip.textContent).toContain('DORA Standard Relevance');

    // Switch hover to Δ_drift
    const driftEl = screen.getByText('Δ_drift').closest('[data-risk-index]')!;
    fireEvent.mouseOut(sSysEl, { relatedTarget: driftEl });
    fireEvent.mouseOver(driftEl);
    expect(screen.getByRole('tooltip').textContent).toContain('Autonomous Agent Drift Delta');

    // Escape dismisses tooltip
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('dispatches Ctrl+K Command Palette and Ctrl+D Dashboard navigation via useGlobalHotkeys', () => {
    render(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/compliance'] },
        React.createElement(
          GovernanceProvider,
          null,
          React.createElement(HotkeyHarness)
        )
      )
    );

    expect(screen.getByTestId('hotkey-route').textContent).toBe('/compliance');
    expect(screen.getByTestId('hotkey-palette').textContent).toBe('false');

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.getByTestId('hotkey-palette').textContent).toBe('true');

    fireEvent.keyDown(window, { key: 'd', ctrlKey: true });
    expect(screen.getByTestId('hotkey-route').textContent).toBe('/dashboard');
  });

  it('renders StakeholderActivityLog timeline synced with GovernanceContext profile modifications', () => {
    render(
      React.createElement(
        GovernanceProvider,
        null,
        React.createElement(StakeholderActivityLog, { maxItems: 10 })
      )
    );

    const timeline = screen.getByTestId('stakeholder-activity-timeline');
    expect(timeline.textContent).toBeTruthy();
    expect(screen.getByText(/Stakeholder Profile Audit & Modification Traceability Log/i)).toBeTruthy();
  });

  it('subscribes NotificationHistory to RealTimeNotificationService bus and filters by severity', () => {
    notificationBus.publish({
      title: 'Test Critical Contagion Alert',
      message: 'Simulated surge in C-SRI clearing risk.',
      severity: 'CRITICAL',
      source: 'TELEMETRY_MONITOR',
      sector: 'Test Clearing Sector',
      metricName: 'C-SRI',
      breachValue: 0.36,
      thresholdCeiling: 0.30,
      regulatoryCitation: 'DORA Art. 28',
    });

    render(
      React.createElement(
        GovernanceProvider,
        null,
        React.createElement(NotificationHistory, { isOpen: true, onClose: () => {} })
      )
    );

    expect(screen.getByText('Test Critical Contagion Alert')).toBeTruthy();
    const severitySelect = screen.getByLabelText('Filter Alerts by Severity');
    fireEvent.change(severitySelect, { target: { value: 'CRITICAL' } });
    expect(screen.getByText('Test Critical Contagion Alert')).toBeTruthy();
  });

  it('exports active AppShell view as PDF dossier when clicking the header Export PDF button', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/dashboard'] },
        React.createElement(
          GovernanceProvider,
          null,
          React.createElement(
            RealTimeNotificationProvider,
            null,
            React.createElement(
              AppShell,
              null,
              React.createElement('div', null, 'Supervisory Body Content')
            )
          )
        )
      )
    );

    fireEvent.click(screen.getByTestId('header-utilities-menu-btn'));
    const exportBtn = screen.getByTestId('header-export-pdf');
    fireEvent.click(exportBtn);
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it('surfaces RegulatoryAuditLog inside the ComplianceMatrixPage Audit Trail tab', () => {
    render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(
          GovernanceProvider,
          null,
          React.createElement(ComplianceMatrixPage)
        )
      )
    );

    const auditTab = screen.getByRole('button', { name: /Audit (Logs|Trail)/i });
    fireEvent.click(auditTab);
    expect(screen.getByText(/Regulatory Interaction Audit Trail/i)).toBeTruthy();
  });

  it('renders SubmissionPackagesPage dossier sections 1-11, explicit placeholder notice, watermark, and download notification toast', () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-dossier');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(
          GovernanceProvider,
          null,
          React.createElement(
            RealTimeNotificationProvider,
            null,
            React.createElement(SubmissionPackagesPage)
          )
        )
      )
    );

    expect(screen.getByText(/Simulated Placeholder Metrics Notice:/i)).toBeTruthy();
    expect(screen.getByText(/Transcript Registry Contract/i)).toBeTruthy();
    expect(screen.getByText(/Intervention Proof Verifier Contract/i)).toBeTruthy();
    expect(screen.getByText(/10\. 24-Hour GIEN \/ Sentinel Deployment/i)).toBeTruthy();
    expect(screen.getByText(/One decision\. One quarter\. One lever\./i)).toBeTruthy();
    expect(screen.getByTestId('pdf-digital-watermark')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Download JSON/i }));
    expect(screen.getByText(/Submission Dossier JSON Downloaded/i)).toBeTruthy();
  });
});
