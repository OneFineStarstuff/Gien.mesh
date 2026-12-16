import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GovernanceProvider, useGovernance } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { ComplianceScanner } from '../components/compliance/ComplianceScanner.tsx';
import { ZkmlVerificationDashboard } from '../components/crypto/ZkmlVerificationDashboard.tsx';
import { SectorInfluenceGraph } from '../components/charts/SectorInfluenceGraph.tsx';
import { AppShell } from '../components/layout/AppShell.tsx';
import * as firebaseModule from '../firebase.ts';
import * as telemetryServiceModule from '../services/TelemetryService.ts';

describe('Background Loop Bounds & Timer Cleanup', () => {
  const originalHiddenDescriptor = Object.getOwnPropertyDescriptor(document, 'hidden');

  const setDocumentHidden = (hidden: boolean) => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => hidden,
    });
  };

  beforeEach(() => {
    localStorage.clear();
    setDocumentHidden(false);
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    if (originalHiddenDescriptor) {
      Object.defineProperty(document, 'hidden', originalHiddenDescriptor);
    } else {
      setDocumentHidden(false);
    }
  });

  it('ComplianceScanner clears scan interval on unmount without firing completion callback', () => {
    const onScanComplete = vi.fn();
    const { unmount } = render(
      <GovernanceProvider>
        <ComplianceScanner onScanComplete={onScanComplete} />
      </GovernanceProvider>
    );

    const scanBtn = screen.getByRole('button', { name: /Run Full OSCAL Scan/i });
    fireEvent.click(scanBtn);

    // Advance partway through the 120ms scan steps, then unmount
    act(() => {
      vi.advanceTimersByTime(360);
    });
    unmount();

    // Advance well past scan completion & background sweep intervals
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onScanComplete).not.toHaveBeenCalled();
  });

  it('ComplianceScanner skips 30s background sweep ticks when document.hidden is true', () => {
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval');
    render(
      <GovernanceProvider>
        <ComplianceScanner />
      </GovernanceProvider>
    );

    const initialWormTimestamp = screen.getByText(/Last Scan:/i).textContent;
    expect(setIntervalSpy).toHaveBeenCalled();

    setDocumentHidden(true);
    act(() => {
      vi.advanceTimersByTime(65000);
    });

    // Timestamp should remain unchanged because tab is hidden
    expect(screen.getByText(/Last Scan:/i).textContent).toBe(initialWormTimestamp);
  });

  it('AppShell skips 30s Firestore connectivity probes when tab is hidden and re-evaluates on visibilitychange', async () => {
    const probeSpy = vi.spyOn(firebaseModule, 'probeFirestoreEndpoint').mockResolvedValue(true);

    setDocumentHidden(true);
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <GovernanceProvider>
          <RealTimeNotificationProvider>
            <AppShell>
              <div>Dashboard Child</div>
            </AppShell>
          </RealTimeNotificationProvider>
        </GovernanceProvider>
      </MemoryRouter>
    );

    await act(async () => {
      vi.advanceTimersByTime(65000);
    });
    // Hidden tab should not run connectivity probes
    expect(probeSpy).not.toHaveBeenCalled();

    // Returning to visible tab triggers connectivity probe cleanly
    setDocumentHidden(false);
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(probeSpy).toHaveBeenCalledTimes(1);
  });

  it('SectorInfluenceGraph cancels pending cascade timeouts when Reset is clicked or component unmounts', () => {
    const { unmount } = render(
      <GovernanceProvider>
        <SectorInfluenceGraph />
      </GovernanceProvider>
    );

    const shockBtn = screen.getByRole('button', { name: /Simulate Shock on/i });
    fireEvent.click(shockBtn);
    expect(screen.getByText(/Stage 0 \(Origin\)/i)).toBeTruthy();

    // Reset before Stage 1 (700ms) fires
    const resetBtn = screen.getByRole('button', { name: /Reset/i });
    fireEvent.click(resetBtn);
    expect(screen.getByText(/Steady State/i)).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    // Still Steady State because pending timeouts were cleared
    expect(screen.getByText(/Steady State/i)).toBeTruthy();

    // Trigger again and unmount cleanly mid-cascade
    fireEvent.click(screen.getByRole('button', { name: /Simulate Shock on/i }));
    unmount();
    act(() => {
      vi.advanceTimersByTime(2000);
    });
  });

  it('ZkmlVerificationDashboard clears batch interval and scheduled verification timeouts on unmount', () => {
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

    const { unmount } = render(
      <GovernanceProvider>
        <ZkmlVerificationDashboard />
      </GovernanceProvider>
    );

    const batchBtn = screen.getByRole('button', { name: /Verify All Model Proofs/i });
    fireEvent.click(batchBtn);

    act(() => {
      vi.advanceTimersByTime(600);
    });
    unmount();

    expect(clearIntervalSpy).toHaveBeenCalled();
    expect(clearTimeoutSpy).toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
  });

  it('GovernanceContext guards 60s pollTelemetryNow against overlapping concurrent in-flight polls', async () => {
    let resolveFirstPoll: ((value: telemetryServiceModule.RemoteTelemetryPollResult) => void) | null = null;
    const fetchSpy = vi
      .spyOn(telemetryServiceModule, 'fetchSystemicRiskTelemetrySnapshot')
      .mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveFirstPoll = resolve;
          })
      );

    const PollTrigger: React.FC = () => {
      const { pollTelemetryNow, pollCount, isPollingFetching } = useGovernance();
      return (
        <div>
          <span data-testid="poll-count">{pollCount}</span>
          <span data-testid="poll-busy">{String(isPollingFetching)}</span>
          <button type="button" onClick={() => void pollTelemetryNow()}>
            Poll Now
          </button>
        </div>
      );
    };

    render(
      <GovernanceProvider>
        <PollTrigger />
      </GovernanceProvider>
    );

    const btn = screen.getByRole('button', { name: /Poll Now/i });
    fireEvent.click(btn);
    fireEvent.click(btn);
    fireEvent.click(btn);

    // Only a single in-flight fetch should run despite 3 rapid triggers
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('poll-busy').textContent).toBe('true');

    await act(async () => {
      resolveFirstPoll?.({
        riskIndices: [],
        timestampUtc: '09:00:00 UTC',
        source: 'LOCAL_SIMULATION_FALLBACK',
        endpointLatencyMs: 5,
      });
    });

    expect(screen.getByTestId('poll-busy').textContent).toBe('false');
    expect(screen.getByTestId('poll-count').textContent).toBe('1');
  });
});
