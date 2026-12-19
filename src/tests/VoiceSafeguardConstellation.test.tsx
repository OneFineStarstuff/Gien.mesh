import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GovernanceProvider, useGovernance } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { AppShell } from '../components/layout/AppShell.tsx';
import { GovernanceStacksPage } from '../pages/GovernanceStacksPage.tsx';
import { D3SystemicRiskGraph } from '../components/charts/D3SystemicRiskGraph.tsx';

vi.mock('../firebase.ts', () => ({
  auth: null,
  db: null,
  probeFirestoreEndpoint: vi.fn().mockResolvedValue(false),
  isFirestoreNetworkPaused: vi.fn().mockReturnValue(true),
}));

const ProbeHarness: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { safeguardMode, oscalScanSummary, liveRiskIndices, regulatoryAuditLog } = useGovernance();
  const sSys = liveRiskIndices.find(i => i.id === 's_sys')?.value;
  return (
    <div>
      <div data-testid="probe-safeguard">{String(safeguardMode)}</div>
      <div data-testid="probe-ssys">{sSys}</div>
      <div data-testid="probe-audit-count">{regulatoryAuditLog.length}</div>
      <div data-testid="probe-oscal-rate">{oscalScanSummary.overallComplianceRate}</div>
      {children}
    </div>
  );
};

describe('VoiceCommander, Global Emergency Stop & D3 Risk Constellation', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('gien_walkthrough_completed', 'true');
  });

  afterEach(() => {
    cleanup();
  });

  it('header EMERGENCY STOP instantly engages Safeguard Mode across Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0', () => {
    render(
      <MemoryRouter initialEntries={['/governance-stacks']}>
        <GovernanceProvider>
          <RealTimeNotificationProvider>
            <AppShell>
              <GovernanceStacksPage />
            </AppShell>
          </RealTimeNotificationProvider>
        </GovernanceProvider>
      </MemoryRouter>
    );

    const stopBtn = screen.getByTestId('header-emergency-stop-btn');
    expect(stopBtn.textContent).toContain('EMERGENCY STOP');

    fireEvent.click(stopBtn);

    expect(screen.getByTestId('global-safeguard-banner')).toBeTruthy();
    expect(screen.getByTestId('stacks-safeguard-banner')).toBeTruthy();
    expect(screen.getByText('SAFEGUARD LOCKED')).toBeTruthy();

    // Verify Omni-Sentinel v4.0 tab reflects Safeguard quarantine
    fireEvent.click(screen.getByRole('button', { name: /Omni-Sentinel Mesh v4.0/i }));
    expect(screen.getByText('SAFEGUARD SANDBOX ACTIVE')).toBeTruthy();

    // Verify SCP v3.0 tab reflects 100% Safeguard override
    fireEvent.click(screen.getByRole('button', { name: /Unified SCP v3.0/i }));
    expect(screen.getByText('100% Safeguard Containment Override')).toBeTruthy();

    // Disarm restores baseline
    fireEvent.click(screen.getByTestId('banner-disarm-safeguard-btn'));
    expect(screen.queryByTestId('global-safeguard-banner')).toBeNull();
  });

  it('VoiceCommander console executes Trigger Safeguard Mode, Run Simulation, and Export OSCAL', () => {
    const createObjectUrlSpy = vi.fn(() => 'blob:mock-oscal');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectUrlSpy, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectUrlSpy, configurable: true });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <GovernanceProvider>
          <RealTimeNotificationProvider>
            <AppShell>
              <ProbeHarness />
            </AppShell>
          </RealTimeNotificationProvider>
        </GovernanceProvider>
      </MemoryRouter>
    );

    const initialSSys = Number(screen.getByTestId('probe-ssys').textContent);

    fireEvent.click(screen.getByTestId('voice-console-toggle-btn'));
    expect(screen.getByTestId('voice-commander-popover')).toBeTruthy();

    // 1. Trigger Safeguard Mode -> waveform feedback + real-time confirmation toast
    const waveform = screen.getByTestId('voice-waveform-visualizer');
    expect(waveform.getAttribute('data-waveform-state')).toBe('IDLE');

    fireEvent.click(screen.getByRole('button', { name: 'Trigger Safeguard Mode' }));
    expect(screen.getByTestId('probe-safeguard').textContent).toBe('true');
    expect(waveform.getAttribute('data-waveform-state')).toBe('CONFIRMED');
    expect(screen.getByTestId('voice-waveform-compact').getAttribute('data-waveform-state')).toBe('CONFIRMED');

    const toasts = screen.getAllByTestId('realtime-notification-toast');
    expect(
      toasts.some(t => t.textContent?.includes('Voice Command Confirmed: Trigger Safeguard Mode'))
    ).toBe(true);

    // 2. Run Simulation
    fireEvent.click(screen.getByRole('button', { name: 'Run Simulation' }));
    const shockedSSys = Number(screen.getByTestId('probe-ssys').textContent);
    expect(shockedSSys).toBeGreaterThan(initialSSys);

    // 3. Export OSCAL
    fireEvent.click(screen.getByRole('button', { name: 'Export OSCAL' }));
    expect(screen.getByTestId('voice-command-feedback').textContent).toContain('OSCAL');
  });

  it('D3SystemicRiskGraph renders 12 indices, updates Contributing Factors on click, and toggles Control Domain clustering', () => {
    render(
      <MemoryRouter>
        <GovernanceProvider>
          <D3SystemicRiskGraph />
        </GovernanceProvider>
      </MemoryRouter>
    );

    const container = screen.getByTestId('d3-risk-constellation-container');
    expect(container.textContent).toContain('12 Indices, 10 Domains');

    // Click p(doom) node inside SVG
    const pDoomNode = screen.getByTestId('constellation-node-p(doom)');
    fireEvent.click(pDoomNode);

    const inspector = screen.getByTestId('constellation-node-inspector');
    expect(inspector.textContent).toContain('Contributing Factors');
    expect(inspector.textContent).toContain('Recursive Self-Improvement Boundary Pressure');

    // Toggle clustering by control domain
    const clusterBtn = screen.getByTestId('toggle-domain-clustering-btn');
    expect(clusterBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(clusterBtn);
    expect(clusterBtn.getAttribute('aria-pressed')).toBe('true');
    expect(clusterBtn.textContent).toContain('Clustered by Domain: ON');
    expect(container.textContent).toContain('Constitutional & Treaty (CD-01, CD-10)');
  });

  it('Guided Tour modal walks through Contagion Correlations & Domain Clustering and applies live graph state', () => {
    render(
      <MemoryRouter>
        <GovernanceProvider>
          <D3SystemicRiskGraph />
        </GovernanceProvider>
      </MemoryRouter>
    );

    // Open Guided Tour
    fireEvent.click(screen.getByTestId('constellation-walkthrough-btn'));
    const modal = screen.getByTestId('constellation-walkthrough-modal');
    expect(modal.textContent).toContain('Systemic Risk Indices & GIEN Control Domains');

    // Advance to Step 2 (Contagion Correlations)
    fireEvent.click(screen.getByTestId('next-constellation-walkthrough-btn'));
    expect(modal.textContent).toContain('Pearson Contagion Edges (r)');

    // Advance to Step 3 (Filtering & Clustering) and apply live state
    fireEvent.click(screen.getByTestId('next-constellation-walkthrough-btn'));
    expect(modal.textContent).toContain('Type Filters & Control Domain Clustering');

    fireEvent.click(screen.getByTestId('walkthrough-apply-action-btn'));
    expect(screen.getByTestId('walkthrough-action-applied')).toBeTruthy();

    // Advance to Step 4 & finish
    fireEvent.click(screen.getByTestId('next-constellation-walkthrough-btn'));
    expect(modal.textContent).toContain('Drag Perturbation & Contributing Factors Breakdown');
    fireEvent.click(screen.getByTestId('finish-constellation-walkthrough-btn'));
    expect(screen.queryByTestId('constellation-walkthrough-modal')).toBeNull();

    // Graph reflects clustering enabled by the walkthrough step
    expect(screen.getByTestId('toggle-domain-clustering-btn').getAttribute('aria-pressed')).toBe('true');
  });
});
