import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act, fireEvent, cleanup } from '@testing-library/react';
import { GovernanceProvider, useGovernance } from '../context/GovernanceContext.tsx';
import {
  evaluateSystemicRiskThreshold,
  calculateComplianceScore,
  computeSimulatedMerkleRoot,
  runOscalValidation,
} from '../utils/cryptoSim.ts';
import {
  stepRiskIndices,
  applySystemShock,
  applyAgentDriftIncrease,
  INITIAL_PQC_LEDGER_TELEMETRY,
} from '../utils/telemetrySimulationEngine.ts';
import { RISK_INDICES_DATA, AUTONOMOUS_AGENTS } from '../data/mockData.ts';
import { TelemetryService } from '../services/TelemetryService.ts';

const Harness: React.FC = () => {
  const {
    state,
    setRole,
    setPhase,
    liveRiskIndices,
    liveAgents,
    pqcLedgerTelemetry,
    isStreaming,
    toggleStreaming,
    streamingSpeed,
    triggerSystemShock,
    triggerAgentDriftIncrease,
    logStakeholderActivity,
    stakeholderActivityLog,
    regulatoryAuditLog,
    logRegulatoryInteraction,
    clearRegulatoryAuditLog,
    hotkeyConfig,
    updateHotkeyConfig,
    resetHotkeyConfig,
    isPollingEnabled,
    togglePolling,
    pollTelemetryNow,
    pollCount,
    validateModuleAccess,
  } = useGovernance();

  const sSys = liveRiskIndices.find(i => i.id === 's_sys')?.value ?? 0;
  const pDoom = liveRiskIndices.find(i => i.id === 'p_doom')?.value ?? 0;
  const drift = liveRiskIndices.find(i => i.id === 'delta_drift')?.value ?? 0;
  const engineerCryptoAccess = validateModuleAccess('/cryptographic-integrity');

  return React.createElement(
    'div',
    null,
    React.createElement('span', { 'data-testid': 'role' }, state.role),
    React.createElement('span', { 'data-testid': 'phase' }, state.phase),
    React.createElement('span', { 'data-testid': 'streaming' }, String(isStreaming)),
    React.createElement('span', { 'data-testid': 'speed' }, String(streamingSpeed)),
    React.createElement('span', { 'data-testid': 's-sys' }, String(sSys)),
    React.createElement('span', { 'data-testid': 'p-doom' }, String(pDoom)),
    React.createElement('span', { 'data-testid': 'delta-drift' }, String(drift)),
    React.createElement('span', { 'data-testid': 'block-height' }, String(pqcLedgerTelemetry.blockHeight)),
    React.createElement('span', { 'data-testid': 'agent-drift-0' }, String(liveAgents[0]?.driftDelta)),
    React.createElement('span', { 'data-testid': 'activity-len' }, String(stakeholderActivityLog.length)),
    React.createElement('span', { 'data-testid': 'reg-audit-len' }, String(regulatoryAuditLog.length)),
    React.createElement('span', { 'data-testid': 'hotkey-palette' }, hotkeyConfig.OPEN_COMMAND_PALETTE.combo),
    React.createElement('span', { 'data-testid': 'poll-enabled' }, String(isPollingEnabled)),
    React.createElement('span', { 'data-testid': 'poll-count' }, String(pollCount)),
    React.createElement('span', { 'data-testid': 'crypto-access' }, String(engineerCryptoAccess.allowed)),
    React.createElement('button', { onClick: () => setRole('EXECUTIVE') }, 'Switch Executive'),
    React.createElement('button', { onClick: () => setRole('RESEARCHER') }, 'Switch Researcher'),
    React.createElement('button', { onClick: () => setPhase('Phase VII') }, 'Switch Phase VII'),
    React.createElement('button', { onClick: toggleStreaming }, 'Toggle Streaming'),
    React.createElement('button', { onClick: triggerSystemShock }, 'Trigger Shock'),
    React.createElement('button', { onClick: triggerAgentDriftIncrease }, 'Trigger Drift'),
    React.createElement(
      'button',
      {
        onClick: () =>
          logStakeholderActivity({
            role: 'EXECUTIVE',
            delegateName: 'Elena Rostova',
            institutionCode: 'GIEN-GOV-BOARD',
            action: 'AUTHORITY_UPDATED',
            details: 'Updated capital solvency mandate',
          }),
      },
      'Record Log'
    ),
    React.createElement(
      'button',
      {
        onClick: () =>
          logRegulatoryInteraction({
            source: 'COMPLIANCE_MATRIX',
            action: 'REGO_EVALUATION',
            target: 'CD-04 :: DORA',
            outcome: 'PASSED',
            summary: 'Verified OPA-Rego gate.',
          }),
      },
      'Record Reg Audit'
    ),
    React.createElement('button', { onClick: clearRegulatoryAuditLog }, 'Clear Reg Audit'),
    React.createElement(
      'button',
      { onClick: () => updateHotkeyConfig('OPEN_COMMAND_PALETTE', 'Ctrl+Shift+K') },
      'Rebind Palette Hotkey'
    ),
    React.createElement('button', { onClick: resetHotkeyConfig }, 'Reset Hotkeys'),
    React.createElement('button', { onClick: togglePolling }, 'Toggle Polling'),
    React.createElement('button', { onClick: () => void pollTelemetryNow() }, 'Poll Now')
  );
};

describe('GovernanceContext & Systemic Risk Calculators', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('initializes GovernanceContext defaults and switches RBAC roles and governance phases', () => {
    render(React.createElement(GovernanceProvider, null, React.createElement(Harness)));

    expect(screen.getByTestId('role').textContent).toBe('REGULATOR');
    expect(screen.getByTestId('phase').textContent).toBe('Phase VI-δ');
    expect(screen.getByTestId('streaming').textContent).toBe('true');
    expect(screen.getByTestId('speed').textContent).toBe('5000');

    fireEvent.click(screen.getByText('Switch Executive'));
    expect(screen.getByTestId('role').textContent).toBe('EXECUTIVE');

    fireEvent.click(screen.getByText('Switch Phase VII'));
    expect(screen.getByTestId('phase').textContent).toBe('Phase VII');
  });

  it('animates S_sys, p(doom), Δ_drift, and PQC ledger blocks every 5 seconds deterministically', () => {
    vi.useFakeTimers();

    render(React.createElement(GovernanceProvider, null, React.createElement(Harness)));

    const initialSSys = Number(screen.getByTestId('s-sys').textContent);
    const initialBlock = Number(screen.getByTestId('block-height').textContent);

    act(() => {
      vi.advanceTimersByTime(5050);
    });

    expect(Number(screen.getByTestId('s-sys').textContent)).not.toBe(initialSSys);
    expect(Number(screen.getByTestId('block-height').textContent)).toBe(initialBlock + 1);

    fireEvent.click(screen.getByText('Toggle Streaming'));
    expect(screen.getByTestId('streaming').textContent).toBe('false');
  });

  it('triggers system shock, agent drift surges, and logs stakeholder profile activity', () => {
    render(React.createElement(GovernanceProvider, null, React.createElement(Harness)));

    const baseSSys = Number(screen.getByTestId('s-sys').textContent);
    fireEvent.click(screen.getByText('Trigger Shock'));
    expect(Number(screen.getByTestId('s-sys').textContent)).toBeGreaterThan(baseSSys);

    const baseDrift = Number(screen.getByTestId('delta-drift').textContent);
    fireEvent.click(screen.getByText('Trigger Drift'));
    expect(Number(screen.getByTestId('delta-drift').textContent)).toBeGreaterThan(baseDrift);

    const baseLen = Number(screen.getByTestId('activity-len').textContent);
    fireEvent.click(screen.getByText('Record Log'));
    expect(Number(screen.getByTestId('activity-len').textContent)).toBe(baseLen + 1);
  });

  it('persists RegulatoryAuditLog interactions, hotkeyConfig updates, polling toggles, and cross-module RBAC checks', async () => {
    render(React.createElement(GovernanceProvider, null, React.createElement(Harness)));

    const initialAuditCount = Number(screen.getByTestId('reg-audit-len').textContent);
    expect(initialAuditCount).toBeGreaterThan(0);

    fireEvent.click(screen.getByText('Record Reg Audit'));
    expect(Number(screen.getByTestId('reg-audit-len').textContent)).toBe(initialAuditCount + 1);

    fireEvent.click(screen.getByText('Clear Reg Audit'));
    expect(Number(screen.getByTestId('reg-audit-len').textContent)).toBe(0);

    expect(screen.getByTestId('hotkey-palette').textContent).toBe('Ctrl+K');
    fireEvent.click(screen.getByText('Rebind Palette Hotkey'));
    expect(screen.getByTestId('hotkey-palette').textContent).toBe('Ctrl+Shift+K');
    fireEvent.click(screen.getByText('Reset Hotkeys'));
    expect(screen.getByTestId('hotkey-palette').textContent).toBe('Ctrl+K');

    expect(screen.getByTestId('poll-enabled').textContent).toBe('true');
    fireEvent.click(screen.getByText('Toggle Polling'));
    expect(screen.getByTestId('poll-enabled').textContent).toBe('false');

    const beforePoll = Number(screen.getByTestId('poll-count').textContent);
    await act(async () => {
      fireEvent.click(screen.getByText('Poll Now'));
    });
    expect(Number(screen.getByTestId('poll-count').textContent)).toBe(beforePoll + 1);

    expect(screen.getByTestId('crypto-access').textContent).toBe('true');
    fireEvent.click(screen.getByText('Switch Researcher'));
    expect(screen.getByTestId('crypto-access').textContent).toBe('false');
  });

  it('verifies systemic risk threshold classification, compliance weighting, and Merkle root utilities', () => {
    expect(evaluateSystemicRiskThreshold(0.242, 0.311, 0.000041)).toEqual({
      isAlert: false,
      level: 'NOMINAL',
    });
    expect(evaluateSystemicRiskThreshold(0.36, 0.311, 0.000041)).toEqual({
      isAlert: true,
      level: 'ELEVATED',
    });
    expect(evaluateSystemicRiskThreshold(0.55, 0.65, 0.00012)).toEqual({
      isAlert: true,
      level: 'CRITICAL',
    });

    expect(calculateComplianceScore(18, 2, 20)).toBe(95);
    expect(calculateComplianceScore(0, 0, 0)).toBe(100);

    const root = computeSimulatedMerkleRoot(['0xabc123', '0xdef456']);
    expect(root).toMatch(/^0x[0-9a-f]{64}$/);

    expect(runOscalValidation({ metadata: { title: 'OSCAL' }, controls: ['CD-01'] }).isValid).toBe(true);
    expect(runOscalValidation({ metadata: {}, controls: [] }).isValid).toBe(false);
  });

  it('validates pure simulation engine steppers and TelemetryService lifecycle', () => {
    vi.useFakeTimers();
    const svc = new TelemetryService(5000, () => 0.9);
    const tickSpy = vi.fn();

    svc.start(tickSpy, 5000);
    expect(svc.isRunning()).toBe(true);
    vi.advanceTimersByTime(5000);
    expect(tickSpy).toHaveBeenCalledTimes(1);
    svc.stop();
    expect(svc.isRunning()).toBe(false);

    const stepped = stepRiskIndices(RISK_INDICES_DATA, () => 0.9);
    expect(stepped).toHaveLength(RISK_INDICES_DATA.length);

    const shocked = applySystemShock(RISK_INDICES_DATA);
    expect(shocked[0].value).toBeGreaterThan(RISK_INDICES_DATA[0].value);

    const driftedAgents = applyAgentDriftIncrease(AUTONOMOUS_AGENTS);
    expect(driftedAgents[0].driftDelta).toBeGreaterThan(AUTONOMOUS_AGENTS[0].driftDelta);

    const snapshot = svc.computeNextSnapshot({
      riskIndices: RISK_INDICES_DATA,
      agents: AUTONOMOUS_AGENTS,
      crossSectorRisks: [],
      pqcLedger: INITIAL_PQC_LEDGER_TELEMETRY,
      timestampUtc: '09:00:00 UTC',
    });
    expect(snapshot.pqcLedger.blockHeight).toBe(INITIAL_PQC_LEDGER_TELEMETRY.blockHeight + 1);
  });
});
