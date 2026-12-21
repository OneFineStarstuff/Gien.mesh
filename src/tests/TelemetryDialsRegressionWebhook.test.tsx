import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { GovernanceProvider } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { AppShell } from '../components/layout/AppShell.tsx';
import { TelemetrySpringDials } from '../components/dashboard/TelemetrySpringDials.tsx';
import { RiskRegressionComparisonModal } from '../components/telemetry/RiskRegressionComparisonModal.tsx';
import { WebhookDispatchModal } from '../components/common/WebhookDispatchModal.tsx';
import { ComplianceMatrixPage } from '../pages/ComplianceMatrixPage.tsx';
import { RiskTrendAnalysisWidget } from '../components/charts/RiskTrendAnalysisWidget.tsx';
import { SystemicRiskTrendLine } from '../components/charts/SystemicRiskTrendLine.tsx';
import { DriftVelocity7DayChart } from '../components/charts/DriftVelocity7DayChart.tsx';

describe('Top Alert Ticker, Spring Telemetry Dials, OLS Regression Modal, Compliance Matrix Motion, Webhook Dispatch & Recharts Animations', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('AppShell renders top real-time risk alert ticker and escalates + auto-dispatches webhook on systemic shock', async () => {
    render(
      <MotionConfig reducedMotion="user">
        <MemoryRouter initialEntries={['/dashboard']}>
          <RealTimeNotificationProvider>
            <GovernanceProvider>
              <AppShell>
                <TelemetrySpringDials />
                <WebhookDispatchModal />
              </AppShell>
            </GovernanceProvider>
          </RealTimeNotificationProvider>
        </MemoryRouter>
      </MotionConfig>
    );

    fireEvent.click(screen.getByTestId('header-toggle-ticker-btn'));
    const ticker = screen.getByTestId('appshell-risk-alert-ticker');
    expect(ticker).toBeTruthy();
    expect(screen.getByTestId('telemetry-spring-dials')).toBeTruthy();
    expect(screen.getByTestId('spring-dial-s_sys')).toBeTruthy();
    expect(screen.getByTestId('spring-dial-g_sri')).toBeTruthy();
    expect(screen.getByTestId('spring-dial-p_doom')).toBeTruthy();
    expect(screen.getByTestId('spring-dial-delta_drift')).toBeTruthy();

    // Pause / Next controls work on ticker
    const pauseBtn = screen.getByLabelText('Pause risk alert ticker');
    fireEvent.click(pauseBtn);
    expect(screen.getByLabelText('Resume risk alert ticker')).toBeTruthy();

    // Simulate Shock -> ticker escalates to CRITICAL BREACH and webhook auto-dispatches
    fireEvent.click(screen.getByTestId('dials-trigger-shock-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('appshell-ticker-severity').textContent).toContain('CRITICAL');
    });

    // Open Webhook Dispatch Modal and verify auto-dispatched logs exist + fire manual test alert
    fireEvent.click(screen.getByTestId('ticker-open-webhooks-btn'));
    expect(screen.getByTestId('webhook-dispatch-modal')).toBeTruthy();

    await waitFor(() => {
      expect(screen.getAllByTestId('webhook-dispatch-record').length).toBeGreaterThanOrEqual(1);
    });

    fireEvent.click(screen.getByTestId('webhook-test-fire-btn'));
    await waitFor(() => {
      expect(screen.getAllByTestId('webhook-dispatch-record').length).toBeGreaterThanOrEqual(2);
    });
  });

  it('RiskRegressionComparisonModal opens, computes OLS equation & R^2, switches indices, and shows 12-index matrix', () => {
    render(
      <MotionConfig reducedMotion="user">
        <MemoryRouter initialEntries={['/dashboard']}>
          <RealTimeNotificationProvider>
            <GovernanceProvider>
              <TelemetrySpringDials />
              <RiskRegressionComparisonModal />
            </GovernanceProvider>
          </RealTimeNotificationProvider>
        </MemoryRouter>
      </MotionConfig>
    );

    fireEvent.click(screen.getByTestId('open-regression-modal-btn'));
    const modal = screen.getByTestId('risk-regression-modal');
    expect(modal).toBeTruthy();

    expect(screen.getByTestId('regression-equation-readout').textContent).toContain('ŷ =');
    expect(screen.getByTestId('regression-rsquared-readout').textContent).toContain('R² =');

    // Change Target Index (Y) to p_doom
    const secondarySelect = screen.getByTestId('regression-secondary-select') as HTMLSelectElement;
    fireEvent.change(secondarySelect, { target: { value: 'p_doom' } });
    expect(secondarySelect.value).toBe('p_doom');

    // Switch to 12-Index Correlation Matrix view
    fireEvent.click(screen.getByTestId('regression-matrix-tab-btn'));
    expect(modal.textContent).toContain('Headroom');
    expect(modal.textContent).toContain('S_sys');

    // Close modal cleanly
    fireEvent.click(screen.getByTestId('close-regression-modal-btn'));
    expect(screen.queryByTestId('risk-regression-modal')).toBeNull();
  });

  it('ComplianceMatrixPage switches tabs inside Framer Motion wrapper synchronously and renders dashboard Recharts widgets', () => {
    render(
      <MotionConfig reducedMotion="user">
        <MemoryRouter initialEntries={['/compliance']}>
          <RealTimeNotificationProvider>
            <GovernanceProvider>
              <ComplianceMatrixPage />
              <RiskTrendAnalysisWidget />
              <SystemicRiskTrendLine />
              <DriftVelocity7DayChart />
            </GovernanceProvider>
          </RealTimeNotificationProvider>
        </MemoryRouter>
      </MotionConfig>
    );

    const wrapper = screen.getByTestId('compliance-tab-motion-wrapper');
    expect(wrapper.getAttribute('data-active-tab')).toBe('MATRIX');

    fireEvent.click(screen.getByTestId('tab-oscal-123-scanner'));
    expect(screen.getByTestId('compliance-tab-motion-wrapper').getAttribute('data-active-tab')).toBe(
      'OSCAL123_SCANNER'
    );

    expect(screen.getByTestId('risk-trend-analysis-widget')).toBeTruthy();
    expect(screen.getByTestId('dashboard-recharts-telemetry-card')).toBeTruthy();
    expect(screen.getByTestId('drift-velocity-7d-chart')).toBeTruthy();
  });
});
