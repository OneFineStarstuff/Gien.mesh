import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GovernanceProvider } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { WebSocketConnectionBadge } from '../components/common/WebSocketConnectionBadge.tsx';
import { RealTimeSystemAlertStream } from '../components/risk/RealTimeSystemAlertStream.tsx';
import { TlaFormalVerificationVisualizer } from '../components/constitutional/TlaFormalVerificationVisualizer.tsx';
import { RegulatorySearchGroundingPanel } from '../components/compliance/RegulatorySearchGroundingPanel.tsx';
import {
  sanitizeRiskThresholdPayload,
  cloudPayloadToTrajectoryThresholds,
} from '../utils/firestorePayloads.ts';
import {
  buildSystemAlertStreamItems,
  canTriggerContainment,
} from '../utils/systemAlertStream.ts';
import { buildTlaVisualizerModel } from '../utils/tlaStateGraphBuilder.ts';
import { DEFAULT_TRAJECTORY_THRESHOLDS } from '../utils/riskTrajectoryMonitor.ts';
import { RISK_INDICES_DATA, AUTONOMOUS_AGENTS } from '../data/mockData.ts';

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <GovernanceProvider>
        <RealTimeNotificationProvider>{ui}</RealTimeNotificationProvider>
      </GovernanceProvider>
    </MemoryRouter>
  );
}

describe('New Supervisory Enhancements Verification', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    if (typeof globalThis.fetch === 'function') {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({}),
      } as Response);
    }
  });

  it('sanitizes and roundtrips risk_thresholds Firestore payloads within strict bounds', () => {
    const valid = sanitizeRiskThresholdPayload('uid-123', {
      s_sys: { maxDelta24h: 0.08, maxPctIncrease24h: 35 },
      p_doom: { maxDelta24h: 0.0004, maxPctIncrease24h: 40 },
    });
    expect(valid.id).toBe('uid-123');
    expect(valid.ownerUid).toBe('uid-123');
    expect(valid.sSysMaxDelta24h).toBe(0.08);
    expect(cloudPayloadToTrajectoryThresholds(valid)?.p_doom.maxDelta24h).toBe(0.0004);

    // Invalid out-of-range values fall back safely to statutory defaults
    const clamped = sanitizeRiskThresholdPayload('uid-123', {
      s_sys: { maxDelta24h: 9.5, maxPctIncrease24h: -5 },
      p_doom: { maxDelta24h: 2.0, maxPctIncrease24h: 9999 },
    });
    expect(clamped.sSysMaxDelta24h).toBe(DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxDelta24h);
    expect(clamped.pDoomMaxDelta24h).toBe(DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxDelta24h);
  });

  it('builds alert stream items for breaches, p(doom) spikes, and agent drift with RBAC checks', () => {
    const shockedIndices = RISK_INDICES_DATA.map(idx => {
      if (idx.id === 's_sys') return { ...idx, value: 0.92, status: 'CRITICAL' as const };
      if (idx.id === 'p_doom') {
        return { ...idx, value: 0.002, trend: [0.0003, 0.002], status: 'CRITICAL' as const };
      }
      return idx;
    });
    const driftingAgents = AUTONOMOUS_AGENTS.map((a, i) =>
      i === 0 ? { ...a, driftDelta: 0.068, containmentStatus: 'DRIFTING' as const } : a
    );
    const items = buildSystemAlertStreamItems(shockedIndices, driftingAgents, '09:00:00 UTC');
    expect(items.some(i => i.kind === 'BREACH')).toBe(true);
    expect(items.some(i => i.kind === 'P_DOOM')).toBe(true);
    expect(items.some(i => i.kind === 'AGENT_DRIFT')).toBe(true);
    expect(canTriggerContainment('REGULATOR')).toBe(true);
    expect(canTriggerContainment('EXECUTIVE')).toBe(true);
    expect(canTriggerContainment('ENGINEER')).toBe(true);
    expect(canTriggerContainment('RESEARCHER')).toBe(false);
  });

  it('builds TLA+ state-transition models for nominal proof and counterexample traces', () => {
    const nominal = buildTlaVisualizerModel('CI-014', null);
    expect(nominal.proof.status).toBe('PASS');
    expect(nominal.nodes.length).toBeGreaterThanOrEqual(4);
    expect(nominal.edges.some(e => e.isCounterexamplePath)).toBe(false);

    const counterexample = buildTlaVisualizerModel('CI-014', 'ROGUE_ASA_DRIFT');
    expect(counterexample.proof.status).toBe('FAIL');
    expect(counterexample.proof.counterexampleTrace?.length).toBeGreaterThanOrEqual(3);
    expect(counterexample.edges.some(e => e.isCounterexamplePath)).toBe(true);
  });

  it('renders WebSocketConnectionBadge with retry button and updates retry count', async () => {
    renderWithProviders(<WebSocketConnectionBadge />);
    expect(screen.getByTestId('ws-connection-badge')).toBeTruthy();
    const retryBtn = screen.getByTestId('ws-retry-btn') as HTMLButtonElement;
    await waitFor(() => {
      expect(retryBtn.disabled).toBe(false);
    });
    fireEvent.click(retryBtn);
    await waitFor(() => {
      expect(screen.getByTestId('ws-retry-count').textContent).toContain('#1');
    });
  });

  it('renders RealTimeSystemAlertStream and TlaFormalVerificationVisualizer interactively', () => {
    renderWithProviders(
      <>
        <RealTimeSystemAlertStream />
        <TlaFormalVerificationVisualizer />
      </>
    );
    expect(screen.getByTestId('realtime-system-alert-stream')).toBeTruthy();
    expect(screen.getByTestId('tla-formal-verification-visualizer')).toBeTruthy();

    // Inject counterexample on CI-014 and verify trace renders
    fireEvent.click(screen.getByTestId('tla-viz-inject-btn'));
    expect(screen.getByTestId('tla-viz-status-badge').textContent).toContain('COUNTEREXAMPLE');
    expect(screen.getByTestId('tla-counterexample-trace')).toBeTruthy();

    // Reset to nominal proof
    fireEvent.click(screen.getByTestId('tla-viz-reset-btn'));
    expect(screen.getByTestId('tla-viz-status-badge').textContent).toContain('INVARIANT PROVED');
  });

  it('renders RegulatorySearchGroundingPanel with NIST/EU preset chips and fallback cards', async () => {
    renderWithProviders(<RegulatorySearchGroundingPanel />);
    expect(screen.getByTestId('regulatory-search-grounding-panel')).toBeTruthy();
    await waitFor(() => {
      expect(screen.getAllByTestId('grounding-update-card').length).toBeGreaterThanOrEqual(1);
    });
    fireEvent.click(screen.getByTestId('grounding-preset-nist-ai-rmf'));
    await waitFor(() => {
      expect((screen.getByTestId('grounding-query-input') as HTMLInputElement).value).toContain(
        'NIST'
      );
    });
  });
});
