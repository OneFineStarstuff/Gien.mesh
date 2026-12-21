import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GovernanceProvider } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { AppShell } from '../components/layout/AppShell.tsx';
import { GovernanceGamePage } from '../pages/GovernanceGamePage.tsx';
import { SubmissionPackagesPage } from '../pages/SubmissionPackagesPage.tsx';
import { D3SystemicRiskGraph } from '../components/charts/D3SystemicRiskGraph.tsx';

vi.mock('../firebase.ts', () => ({
  auth: null,
  db: null,
  probeFirestoreEndpoint: vi.fn().mockResolvedValue(false),
  isFirestoreNetworkPaused: vi.fn().mockReturnValue(true),
}));

describe('Platform Enhancements Integration Suite', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('gien_walkthrough_completed', 'true');
    document.documentElement.classList.remove('light-theme', 'dark');
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    cleanup();
  });

  it('Game starts at 0 pts, gains points for correct choices and secret discoveries, and resets cleanly to 0', () => {
    render(
      <MemoryRouter initialEntries={['/governance-game']}>
        <GovernanceProvider>
          <RealTimeNotificationProvider>
            <AppShell>
              <GovernanceGamePage />
            </AppShell>
          </RealTimeNotificationProvider>
        </GovernanceProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId('game-score-value').textContent).toBe('0 pts');
    expect(screen.getByTestId('header-game-score-badge').textContent).toContain('0 pts');

    // Correct choice CH-01 option A (+100 pts)
    fireEvent.click(screen.getByTestId('challenge-CH-01-opt-A'));
    expect(screen.getByTestId('game-score-value').textContent).toBe('100 pts');
    expect(screen.getByTestId('header-game-score-badge').textContent).toContain('100 pts');

    // Discover vault secret SECRET_OMEGA_CIPHER (+150 pts -> 250 pts)
    fireEvent.click(screen.getByTestId('discover-secret-SECRET_OMEGA_CIPHER'));
    expect(screen.getByTestId('game-score-value').textContent).toBe('250 pts');
    expect(screen.getByTestId('game-secrets-count').textContent).toContain('1 / 4');

    // Reset back to 0
    fireEvent.click(screen.getByTestId('reset-game-score-btn'));
    expect(screen.getByTestId('game-score-value').textContent).toBe('0 pts');
  });

  it('Dark mode toggle smoothly switches html classes between dark and light-theme', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <GovernanceProvider>
          <RealTimeNotificationProvider>
            <AppShell>
              <div>Theme Probe</div>
            </AppShell>
          </RealTimeNotificationProvider>
        </GovernanceProvider>
      </MemoryRouter>
    );

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    const toggle = screen.getByTestId('dark-mode-toggle');
    fireEvent.click(toggle);

    expect(document.documentElement.classList.contains('light-theme')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    fireEvent.click(toggle);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('D3 Risk Constellation supports dynamic clustering by Systemic Sector and Compliance Tier plus SVG/PNG export and core secret', async () => {
    const createObjectUrlSpy = vi.fn(() => 'blob:constellation');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectUrlSpy, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectUrlSpy, configurable: true });

    render(
      <MemoryRouter>
        <GovernanceProvider>
          <D3SystemicRiskGraph />
        </GovernanceProvider>
      </MemoryRouter>
    );

    const container = screen.getByTestId('d3-risk-constellation-container');

    // Systemic Sector clustering
    fireEvent.click(screen.getByTestId('cluster-mode-SECTOR'));
    expect(screen.getByTestId('cluster-mode-SECTOR').getAttribute('aria-pressed')).toBe('true');
    expect(container.textContent).toContain('Prudential & Interbank Liquidity');
    expect(container.textContent).toContain('Silicon Enclaves & PQC Root');

    // Compliance Tier clustering
    fireEvent.click(screen.getByTestId('cluster-mode-COMPLIANCE_TIER'));
    expect(screen.getByTestId('cluster-mode-COMPLIANCE_TIER').getAttribute('aria-pressed')).toBe('true');
    expect(container.textContent).toContain('Tier 2: Elevated / Partial Watch');
    expect(container.textContent).toContain('Tier 3: Nominal / Certified Compliant');

    // SVG export
    fireEvent.click(screen.getByTestId('export-constellation-svg-btn'));
    expect(screen.getByTestId('constellation-export-status').textContent).toContain('.svg');
    expect(createObjectUrlSpy).toHaveBeenCalled();

    // PNG export trigger
    fireEvent.click(screen.getByTestId('export-constellation-png-btn'));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(2);

    // Discover hidden Constellation Core secret
    fireEvent.click(screen.getByTestId('constellation-secret-sigil'));
    expect(screen.getByTestId('constellation-export-status').textContent).toContain('+200 Game Points');
  });

  it('Submission Package Manager exports cryptographic OSCAL 1.2.3 compliance dossiers', () => {
    const createObjectUrlSpy = vi.fn(() => 'blob:oscal123');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectUrlSpy, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectUrlSpy, configurable: true });

    render(
      <MemoryRouter initialEntries={['/submission-packages']}>
        <GovernanceProvider>
          <RealTimeNotificationProvider>
            <SubmissionPackagesPage />
          </RealTimeNotificationProvider>
        </GovernanceProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId('oscal123-automated-exporter')).toBeTruthy();

    fireEvent.change(screen.getByTestId('oscal123-pqc-select'), {
      target: { value: 'SLH-DSA-SHA2-128s' },
    });
    fireEvent.click(screen.getByTestId('oscal123-instant-export-btn'));

    const status = screen.getByTestId('oscal123-export-status');
    expect(status.textContent).toContain('OSCAL-1.2.3-cryptographic-dossier.oscal.json');
    expect(status.textContent).toContain('SLH-DSA-SHA2-128s');
    expect(createObjectUrlSpy).toHaveBeenCalled();
  });

  it('VoiceCommand History Drawer in AppShell header records directives, timestamps, and execution logs', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <GovernanceProvider>
          <RealTimeNotificationProvider>
            <AppShell>
              <div>Voice History Probe</div>
            </AppShell>
          </RealTimeNotificationProvider>
        </GovernanceProvider>
      </MemoryRouter>
    );

    // Open VoiceCommander console and issue a command + secret voice command
    fireEvent.click(screen.getByTestId('voice-console-toggle-btn'));
    fireEvent.click(screen.getByRole('button', { name: 'Trigger Safeguard Mode' }));

    const input = screen.getByLabelText('Issue voice command phrase');
    fireEvent.change(input, { target: { value: 'unlock omega secret' } });
    fireEvent.click(screen.getByLabelText('Execute voice command'));

    // Secret voice command should unlock +200 pts in header game score badge!
    expect(screen.getByTestId('header-game-score-badge').textContent).toContain('200 pts');

    // Open VoiceCommand History Drawer from compact Utilities menu
    fireEvent.click(screen.getByTestId('header-utilities-menu-btn'));
    fireEvent.click(screen.getByTestId('header-voice-history-btn'));
    const drawer = screen.getByTestId('voice-command-history-drawer');
    expect(drawer).toBeTruthy();

    const entries = screen.getAllByTestId('voice-history-entry');
    expect(entries.length).toBe(2);
    expect(drawer.textContent).toContain('Trigger Safeguard Mode');
    expect(drawer.textContent).toContain('unlock omega secret');
    expect(drawer.textContent).toContain('CONFIRMED');
    expect(drawer.textContent).toContain('UTC');
  });

  it('Compact header Utilities menu surfaces RBAC Role, Cloud Sync sign-in, and export controls', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <GovernanceProvider>
          <RealTimeNotificationProvider>
            <AppShell>
              <div>Utilities Probe</div>
            </AppShell>
          </RealTimeNotificationProvider>
        </GovernanceProvider>
      </MemoryRouter>
    );

    expect(screen.queryByTestId('header-utilities-menu')).toBeNull();
    fireEvent.click(screen.getByTestId('header-utilities-menu-btn'));

    const menu = screen.getByTestId('header-utilities-menu');
    expect(menu.textContent).toContain('Stakeholder & RBAC Clearance');
    expect(menu.textContent).toContain('Firestore Cloud Sync');
    expect(screen.getByTestId('utilities-cloud-signin-btn')).toBeTruthy();
    expect(screen.getByTestId('utilities-breach-oscal-btn')).toBeTruthy();
    expect(screen.getByTestId('header-export-data')).toBeTruthy();
    expect(screen.getByTestId('header-export-pdf')).toBeTruthy();
  });

  it('End-to-end Breach -> Containment -> WORM Audit -> Signed OSCAL 1.2.3 Pipeline runs from AppShell ticker', () => {
    const createObjectUrlSpy = vi.fn(() => 'blob:breach-oscal');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectUrlSpy, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectUrlSpy, configurable: true });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <GovernanceProvider>
          <RealTimeNotificationProvider>
            <AppShell>
              <div>Breach Pipeline Probe</div>
            </AppShell>
          </RealTimeNotificationProvider>
        </GovernanceProvider>
      </MemoryRouter>
    );

    // Expand collapsible Risk Ticker bar from streamlined header, then launch end-to-end pipeline
    fireEvent.click(screen.getByTestId('header-toggle-ticker-btn'));
    fireEvent.click(screen.getByTestId('ticker-breach-to-oscal-btn'));
    const pipelineDrawer = screen.getByTestId('breach-to-oscal-drawer');
    expect(pipelineDrawer).toBeTruthy();

    // Execute full automated remediation chain (Safeguard Lock -> WORM Audit -> Signed OSCAL 1.2.3 Download)
    fireEvent.click(screen.getByTestId('pipeline-execute-all-btn'));

    expect(screen.getByTestId('global-safeguard-banner')).toBeTruthy();
    const receipt = screen.getByTestId('pipeline-status-banner');
    expect(receipt.textContent).toContain('Exported signed OSCAL 1.2.3 dossier');
    expect(receipt.textContent).toContain('.oscal.json');
    expect(createObjectUrlSpy).toHaveBeenCalled();
  });
});
