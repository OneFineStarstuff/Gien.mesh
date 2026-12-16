import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act, fireEvent, cleanup } from '@testing-library/react';
import { GovernanceProvider, useGovernance } from './GovernanceContext.tsx';

const TestHarness: React.FC = () => {
    const {
      state,
      setRole,
      setPhase,
      preferences,
      updatePreferences,
      personaMetadata,
      updatePersonaMetadata,
      stakeholderActivityLog,
      logStakeholderActivity,
      alertHistory,
      addAlertToHistory,
      acknowledgeAlert,
      streamingSpeed,
      pqcLedgerTelemetry,
      exportNotifications,
      triggerExportToast,
      theme,
      setTheme,
      liveRiskIndices,
      liveAgents,
      triggerSystemShock,
      triggerAgentDriftIncrease,
    } = useGovernance();

  return (
    <div>
      <div data-testid="role">{state.role}</div>
      <div data-testid="phase">{state.phase}</div>
      <div data-testid="window">{state.evaluationWindow}</div>
      <div data-testid="frequency">{preferences.reportingFrequency}</div>
      <div data-testid="clearance">{personaMetadata.REGULATOR.clearanceLevel}</div>
      <div data-testid="activity-count">{stakeholderActivityLog.length}</div>
      <div data-testid="alert-count">{alertHistory.length}</div>
      <div data-testid="first-alert-status">{alertHistory[0]?.status ?? 'NONE'}</div>
      <div data-testid="streaming-speed">{streamingSpeed}</div>
      <div data-testid="pqc-block">{pqcLedgerTelemetry.blockHeight}</div>
      <div data-testid="export-toast-count">{exportNotifications.length}</div>
      <div data-testid="theme">{theme}</div>
      <div data-testid="s-sys">{liveRiskIndices.find(i => i.id === 's_sys')?.value}</div>
      <div data-testid="asa-01-drift">{liveAgents[0]?.driftDelta}</div>

      <button onClick={() => setRole('ENGINEER')}>Switch Engineer</button>
      <button onClick={() => setPhase('Ω-GAR')}>Set Omega GAR</button>
      <button onClick={() => updatePreferences({ reportingFrequency: 'DAILY_SUMMARY' })}>
        Set Daily Report
      </button>
      <button
        onClick={() =>
          updatePersonaMetadata('REGULATOR', { clearanceLevel: 'TS_COSMIC_CLEARANCE' })
        }
      >
        Escalate Clearance
      </button>
      <button
        onClick={() =>
          logStakeholderActivity({
            role: 'REGULATOR',
            delegateName: 'Dr. Helena Vance-Holt',
            institutionCode: 'ECB-PRA-FINMA-COLLEGE-01',
            action: 'CLEARANCE_CHANGED',
            details: 'Escalated to Level 5 during stress test.',
            previousValue: 'Level 3',
            newValue: 'Level 5',
          })
        }
      >
        Log Activity
      </button>
      <button
        onClick={() =>
          addAlertToHistory({
            sector: 'Autonomous Market-Making AI',
            shockVector: 'Simulated Latency Breach',
            metricName: 'S_sys',
            breachValue: 0.41,
            thresholdCeiling: 0.35,
            severity: 'CRITICAL',
            status: 'ACTIVE',
            regulatoryCitation: 'DORA Art. 17',
            mitigationAction: 'Quarantined inference nodes.',
          })
        }
      >
        Add Alert
      </button>
      <button onClick={() => acknowledgeAlert(alertHistory[0]?.id)}>
        Ack First Alert
      </button>
      <button onClick={() => triggerExportToast('Unit Test Export', 'JSON', 'test.json')}>
        Trigger Export
      </button>
      <button onClick={() => setTheme('light')}>Set Light Theme</button>
      <button onClick={triggerSystemShock}>Simulate System Shock</button>
      <button onClick={triggerAgentDriftIncrease}>Simulate Agent Drift</button>
    </div>
  );
};

describe('GovernanceContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('initializes with REGULATOR role, Phase VI-δ, and 5s simulation interval', () => {
    render(
      <GovernanceProvider>
        <TestHarness />
      </GovernanceProvider>
    );

    expect(screen.getByTestId('role').textContent).toBe('REGULATOR');
    expect(screen.getByTestId('phase').textContent).toBe('Phase VI-δ');
    expect(screen.getByTestId('streaming-speed').textContent).toBe('5000');
    expect(screen.getByTestId('theme').textContent).toBe('dark');
  });

  it('updates role, phase epoch, stakeholder preferences, theme, and persona clearance with persistence', () => {
    render(
      <GovernanceProvider>
        <TestHarness />
      </GovernanceProvider>
    );

    fireEvent.click(screen.getByText('Switch Engineer'));
    expect(screen.getByTestId('role').textContent).toBe('ENGINEER');

    fireEvent.click(screen.getByText('Set Omega GAR'));
    expect(screen.getByTestId('phase').textContent).toBe('Ω-GAR');
    expect(screen.getByTestId('window').textContent).toBe('2085-12-31 23:59 UTC');

    fireEvent.click(screen.getByText('Set Daily Report'));
    expect(screen.getByTestId('frequency').textContent).toBe('DAILY_SUMMARY');

    fireEvent.click(screen.getByText('Escalate Clearance'));
    expect(screen.getByTestId('clearance').textContent).toBe('TS_COSMIC_CLEARANCE');
    expect(localStorage.getItem('gien_persona_metadata_REGULATOR')).toContain('TS_COSMIC_CLEARANCE');

    fireEvent.click(screen.getByText('Set Light Theme'));
    expect(screen.getByTestId('theme').textContent).toBe('light');
    expect(localStorage.getItem('gien_theme')).toBe('light');
  });

  it('logs stakeholder activity, records & acknowledges alerts, simulates shocks, and emits export toasts', () => {
    render(
      <GovernanceProvider>
        <TestHarness />
      </GovernanceProvider>
    );

    const initialLogCount = Number(screen.getByTestId('activity-count').textContent);
    fireEvent.click(screen.getByText('Log Activity'));
    expect(Number(screen.getByTestId('activity-count').textContent)).toBe(initialLogCount + 1);

    const initialAlertCount = Number(screen.getByTestId('alert-count').textContent);
    fireEvent.click(screen.getByText('Add Alert'));
    expect(Number(screen.getByTestId('alert-count').textContent)).toBe(initialAlertCount + 1);
    expect(screen.getByTestId('first-alert-status').textContent).toBe('ACTIVE');

    fireEvent.click(screen.getByText('Ack First Alert'));
    expect(screen.getByTestId('first-alert-status').textContent).toBe('ACKNOWLEDGED');

    fireEvent.click(screen.getByText('Trigger Export'));
    expect(screen.getByTestId('export-toast-count').textContent).toBe('1');

    const baseSSys = Number(screen.getByTestId('s-sys').textContent);
    fireEvent.click(screen.getByText('Simulate System Shock'));
    expect(Number(screen.getByTestId('s-sys').textContent)).toBeGreaterThan(baseSSys);

    const baseDrift = Number(screen.getByTestId('asa-01-drift').textContent);
    fireEvent.click(screen.getByText('Simulate Agent Drift'));
    expect(Number(screen.getByTestId('asa-01-drift').textContent)).toBeGreaterThan(baseDrift);
  });

  it('ticks live simulation telemetry automatically at the 5-second interval', () => {
    vi.useFakeTimers();
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.9);

    render(
      <GovernanceProvider>
        <TestHarness />
      </GovernanceProvider>
    );

    const initialBlock = Number(screen.getByTestId('pqc-block').textContent);
    act(() => {
      vi.advanceTimersByTime(5050);
    });

    const nextBlock = Number(screen.getByTestId('pqc-block').textContent);
    expect(nextBlock).toBe(initialBlock + 1);

    randomSpy.mockRestore();
  });
});
