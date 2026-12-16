import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GovernanceProvider } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { AuditLogsPage } from '../pages/AuditLogsPage.tsx';
import { ActiveGovernanceOperationsFeed } from '../components/dashboard/ActiveGovernanceOperationsFeed.tsx';
import { RiskTrendAnalysisWidget } from '../components/charts/RiskTrendAnalysisWidget.tsx';
import { DriftVelocity7DayChart } from '../components/charts/DriftVelocity7DayChart.tsx';

describe('Audit Logs Page, 24h Risk Trend Analysis, 7D Drift Velocity & Severity Filters', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('AuditLogsPage renders chronological read-only feed, supports filters, inspector, signed exports, and unified governance dossier', () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-audit');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/audit-logs']}>
        <RealTimeNotificationProvider>
          <GovernanceProvider>
            <AuditLogsPage />
          </GovernanceProvider>
        </RealTimeNotificationProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId('audit-logs-page')).toBeTruthy();
    expect(screen.getByTestId('forensic-audit-feed-list').textContent).toContain(
      'ASA-12 Optical Circuit Breaker'
    );

    // Filter by ZK_PROOF_VALIDATION and verify inspector updates when selecting record
    fireEvent.click(screen.getByTestId('audit-cat-ZK_PROOF_VALIDATION'));
    const zkListText = screen.getByTestId('forensic-audit-feed-list').textContent || '';
    expect(zkListText).toContain('SnarkPack 128:1');
    expect(zkListText).not.toContain('ASA-12 Optical Circuit Breaker');

    // Reset filter and test severity filter CRITICAL
    fireEvent.click(screen.getByTestId('audit-cat-ALL'));
    fireEvent.click(screen.getByTestId('audit-sev-CRITICAL'));
    expect(screen.getByTestId('forensic-audit-feed-list').textContent).toContain('ASA-12');
    fireEvent.click(screen.getByTestId('audit-sev-ALL'));

    // Export cryptographically signed JSON & CSV audit trails
    fireEvent.click(screen.getByTestId('export-signed-audit-json'));
    expect(screen.getByTestId('signed-audit-export-receipt').textContent).toContain('ML-DSA-65::0x');
    fireEvent.click(screen.getByTestId('export-signed-audit-csv'));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(2);
    expect(clickSpy).toHaveBeenCalledTimes(2);
    expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(2);

    // Switch to Technical Dossier, Runbook & PQC Spec tab
    fireEvent.click(screen.getByTestId('audit-tab-dossier'));
    const dossier = screen.getByTestId('unified-governance-dossier');
    expect(dossier.textContent).toContain('Navigating the Landscape of AI Safety and Global Governance');

    // Check Omni-Sentinel OS-TASK-01..OS-TASK-06
    fireEvent.click(screen.getByTestId('dossier-tab-RUNBOOK'));
    expect(screen.getByTestId('runbook-card-OS-TASK-01')).toBeTruthy();
    expect(screen.getByTestId('runbook-card-OS-TASK-06')).toBeTruthy();

    // Check PQC Spec & CBOM & OSCAL SC-12/13/AU-9
    fireEvent.click(screen.getByTestId('dossier-tab-PQC_CBOM'));
    expect(dossier.textContent).toContain('NIST IR 8547');
    expect(dossier.textContent).toContain('Executive Order 14412');
    expect(dossier.textContent).toContain('OMB M-26-15');
    expect(dossier.textContent).toContain('IETF RFC 10024');
    expect(dossier.textContent).toContain('SC-12');
    expect(dossier.textContent).toContain('AU-9');

    // Check 24h Telemetry, Twin Panels 13-15 & Preceding 24h Ops tab
    fireEvent.click(screen.getByTestId('dossier-tab-TELEMETRY_24H'));
    const telemetryPanel = screen.getByTestId('dossier-panel-telemetry-24h');
    expect(telemetryPanel.textContent).toContain('G-SRI-VII');
    expect(telemetryPanel.textContent).toContain('p(doom)_kernel');
    expect(telemetryPanel.textContent).toContain('GIEN-ZTAI-02');
    expect(telemetryPanel.textContent).toContain('SnarkPack');

    // Check CFE-1.0, SGR-028 & 2035-2100+ tab
    fireEvent.click(screen.getByTestId('dossier-tab-CONSTITUTIONAL_EPOCHS'));
    const epochsPanel = screen.getByTestId('dossier-panel-constitutional-epochs');
    expect(epochsPanel.textContent).toContain('CFE_1_0_InvariantSafety.tla');
    expect(epochsPanel.textContent).toContain('2035–2100+');

    // Check EU AI Act & DORA CI Backbone tab
    fireEvent.click(screen.getByTestId('dossier-tab-CI_BACKBONE_EU'));
    const backbonePanel = screen.getByTestId('dossier-panel-ci-backbone-eu');
    expect(backbonePanel.textContent).toContain('Reg. (EU) 2024/1689');
    expect(backbonePanel.textContent).toContain('Reg. (EU) 2022/2554');
    expect(backbonePanel.textContent).toContain('Guard the Invariants');

    // Check 09:00 UTC Template & Example toggle
    fireEvent.click(screen.getByTestId('dossier-tab-TEMPLATE_0900UTC'));
    expect(screen.getByTestId('dossier-template-xml-preview').textContent).toContain('<title>');
    expect(screen.getByTestId('dossier-template-xml-preview').textContent).toContain('SIMULATED PLACEHOLDER EXAMPLE');
    fireEvent.click(screen.getByTestId('toggle-dossier-blank-template'));
    expect(screen.getByTestId('dossier-template-xml-preview').textContent).toContain('[ORGANIZATION / MESH NAME]');
  });

  it('ActiveGovernanceOperationsFeed filters simultaneously by category and severity toggles', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <RealTimeNotificationProvider>
          <GovernanceProvider>
            <ActiveGovernanceOperationsFeed />
          </GovernanceProvider>
        </RealTimeNotificationProvider>
      </MemoryRouter>
    );

    const listEl = screen.getByTestId('active-operations-list');
    expect(listEl.textContent).toContain('Autonomous Market-Making AI');

    // Toggle CRITICAL severity
    fireEvent.click(screen.getByTestId('ops-severity-CRITICAL'));
    const critItems = listEl.querySelectorAll('[data-severity="CRITICAL"]');
    const nonCritItems = listEl.querySelectorAll('[data-severity="NOMINAL"], [data-severity="INFO"]');
    expect(critItems.length).toBeGreaterThan(0);
    expect(nonCritItems.length).toBe(0);

    // Toggle USER_ACTION + CRITICAL (should match 0 items)
    fireEvent.click(screen.getByTestId('ops-filter-USER_ACTION'));
    expect(listEl.textContent).toContain('No operations match current filter criteria');

    // Switch severity to INFO -> stakeholder activity logs appear
    fireEvent.click(screen.getByTestId('ops-severity-INFO'));
    expect(listEl.textContent).toContain('CLEARANCE CHANGED');
  });

  it('RiskTrendAnalysisWidget and DriftVelocity7DayChart render interactive controls and telemetry summaries', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <RealTimeNotificationProvider>
          <GovernanceProvider>
            <RiskTrendAnalysisWidget />
            <DriftVelocity7DayChart />
          </GovernanceProvider>
        </RealTimeNotificationProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId('risk-trend-analysis-widget')).toBeTruthy();
    expect(screen.getByTestId('selected-governance-marker-detail').textContent).toContain(
      'ASA-12 Optical Circuit Breaker'
    );

    fireEvent.click(screen.getByTestId('event-marker-btn-MKR-03'));
    expect(screen.getByTestId('selected-governance-marker-detail').textContent).toContain(
      'Groth16 (BN254)'
    );

    fireEvent.click(screen.getByTestId('toggle-governance-markers-btn'));
    expect(screen.queryByTestId('selected-governance-marker-detail')).toBeNull();

    expect(screen.getByTestId('drift-velocity-7d-chart')).toBeTruthy();
    fireEvent.click(screen.getByTestId('velocity-7d-toggle-S_SYS'));
    expect(screen.getByTestId('velocity-7d-toggle-S_SYS').getAttribute('aria-pressed')).toBe('true');
  });
});
