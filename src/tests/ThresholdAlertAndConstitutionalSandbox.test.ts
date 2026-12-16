import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GovernanceProvider } from '../context/GovernanceContext.tsx';
import {
  RealTimeNotificationProvider,
  RealTimeNotificationService,
} from '../components/common/RealTimeNotificationService.tsx';
import { GlobalThresholdAlertBanner } from '../components/common/GlobalThresholdAlertBanner.tsx';
import { RecentRiskAlerts } from '../components/dashboard/RecentRiskAlerts.tsx';
import { ConstitutionalPage } from '../pages/ConstitutionalPage.tsx';

describe('Automated Threshold Alerting & Constitutional Invariant Sandbox', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('triggers GlobalThresholdAlertBanner and RealTimeNotificationService toast with Risk ID and severity upon threshold breach', () => {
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
            React.createElement(GlobalThresholdAlertBanner),
            React.createElement(RecentRiskAlerts),
            React.createElement(RealTimeNotificationService)
          )
        )
      )
    );

    // Baseline should have zero active systemic index threshold breach banners or index breach toasts
    expect(screen.queryByTestId('global-threshold-alert-banner')).toBeNull();
    const initialRiskIds = screen
      .queryAllByTestId('toast-risk-id')
      .map((el) => el.textContent || '');
    expect(initialRiskIds.some((t) => t.includes('S_sys') || t.includes('p(doom)'))).toBe(false);

    // Simulate System Shock (pushes S_sys > 0.35 and p(doom) > 0.001)
    fireEvent.click(screen.getByTestId('dashboard-simulate-breach'));

    // Global high-visibility banner appears with Risk IDs and CRITICAL severity
    const banner = screen.getByTestId('global-threshold-alert-banner');
    expect(banner.textContent).toContain('CRITICAL THRESHOLD BREACH');
    expect(banner.textContent).toContain('S_sys');
    expect(banner.textContent).toContain('p(doom)');

    // Toast notifications appear immediately with explicit Risk ID and severity badges
    const toasts = screen.getAllByTestId('realtime-notification-toast');
    expect(toasts.length).toBeGreaterThan(0);

    const riskIdBadges = screen.getAllByTestId('toast-risk-id').map((el) => el.textContent);
    const severityBadges = screen
      .getAllByTestId('toast-severity-badge')
      .map((el) => el.textContent);

    expect(riskIdBadges.some((text) => text?.includes('S_sys') || text?.includes('p(doom)'))).toBe(true);
    expect(severityBadges).toContain('CRITICAL');

    // Acknowledge banner dismisses it
    fireEvent.click(screen.getByRole('button', { name: /Acknowledge threshold breach banner/i }));
    expect(screen.queryByTestId('global-threshold-alert-banner')).toBeNull();
  });

  it('renders Constitutional Invariant Sandbox on /constitutional with CI-001..CI-024 Pass/Fail toggles and TLA+ traces', () => {
    render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(GovernanceProvider, null, React.createElement(ConstitutionalPage))
      )
    );

    const summary = screen.getByTestId('sandbox-pass-fail-summary');
    expect(summary.textContent).toContain('ENGINE VERDICT: PASS');
    expect(summary.textContent).toContain('PASS: 24 / 24');
    expect(summary.textContent).toContain('FAIL: 0 / 24');

    // Confirm CI-001 and CI-024 both render inside the sandbox grid
    expect(screen.getByTestId('sandbox-status-CI-001').textContent).toContain('PASS');
    expect(screen.getByTestId('sandbox-status-CI-024').textContent).toContain('PASS');

    // Toggle hypothetical Rogue ASA Drift scenario
    const driftCheckbox = screen.getByRole('checkbox', {
      name: /Rogue ASA Drift Surge/i,
    });
    fireEvent.click(driftCheckbox);

    expect(summary.textContent).toContain('ENGINE VERDICT: FAIL');
    expect(summary.textContent).toContain('PASS: 20 / 24');
    expect(summary.textContent).toContain('FAIL: 4 / 24');
    expect(screen.getByTestId('sandbox-status-CI-003').textContent).toContain('FAIL');
    expect(screen.getByTestId('sandbox-status-CI-014').textContent).toContain('FAIL');

    // Expand CI-014 proof to verify TLA+ counterexample trace renders
    const ci014Card = screen.getByTestId('sandbox-invariant-CI-014');
    const inspectBtn = ci014Card.querySelector('button');
    expect(inspectBtn).toBeTruthy();
    if (inspectBtn) fireEvent.click(inspectBtn);
    expect(ci014Card.textContent).toContain('TLA+ Counterexample State Trace');

    // Trigger all scenarios -> 24 FAIL
    fireEvent.click(screen.getByRole('button', { name: /Trigger All Scenarios/i }));
    expect(summary.textContent).toContain('PASS: 0 / 24');
    expect(summary.textContent).toContain('FAIL: 24 / 24');

    // Reset baseline -> 24 PASS
    fireEvent.click(screen.getByRole('button', { name: /Reset Baseline/i }));
    expect(summary.textContent).toContain('ENGINE VERDICT: PASS');
    expect(summary.textContent).toContain('PASS: 24 / 24');
  });

  it('triggers 24-hour Risk Trajectory Alert toast notifications when S_sys and p(doom) drift velocity exceeds safety guidelines', () => {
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
            React.createElement(RecentRiskAlerts),
            React.createElement(RealTimeNotificationService)
          )
        )
      )
    );

    const monitor = screen.getByTestId('risk-trajectory-monitor');
    expect(monitor.textContent).toContain('WITHIN GUIDELINE');
    expect(screen.getByTestId('trajectory-status-s_sys').textContent).toContain('S_sys 24h Drift Velocity');
    expect(screen.getByTestId('trajectory-status-p_doom').textContent).toContain('p(doom) 24h Drift Velocity');

    // Trigger 24h drift velocity surge
    fireEvent.click(screen.getByTestId('simulate-trajectory-alert'));

    expect(screen.getByTestId('trajectory-status-s_sys').textContent).toContain('CRITICAL VELOCITY');
    expect(screen.getByTestId('trajectory-status-p_doom').textContent).toContain('CRITICAL VELOCITY');

    const toasts = screen.getAllByTestId('realtime-notification-toast');
    const trajectoryToastTexts = toasts.map((el) => el.textContent || '');
    expect(
      trajectoryToastTexts.some((t) => t.includes('RISK TRAJECTORY ALERT') && t.includes('S_sys'))
    ).toBe(true);
    expect(
      trajectoryToastTexts.some((t) => t.includes('RISK TRAJECTORY ALERT') && t.includes('p(doom)'))
    ).toBe(true);
  });
});
