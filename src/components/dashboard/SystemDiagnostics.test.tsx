import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { GovernanceProvider, useGovernance } from '../../context/GovernanceContext.tsx';
import { SystemDiagnostics } from './SystemDiagnostics.tsx';
import { clearCapturedErrors, logCapturedError } from '../../utils/errorLogger.ts';

const DiagnosticsHarness: React.FC = () => {
  const { toggleStreaming } = useGovernance();
  return (
    <div>
      <button type="button" onClick={toggleStreaming}>
        Toggle Stream
      </button>
      <SystemDiagnostics />
    </div>
  );
};

describe('SystemDiagnostics', () => {
  beforeEach(() => {
    localStorage.clear();
    clearCapturedErrors();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders connection status, enclave latency, mesh throughput, and switches to STANDBY when stream pauses', () => {
    render(
      <GovernanceProvider>
        <DiagnosticsHarness />
      </GovernanceProvider>
    );

    expect(screen.getByTestId('system-diagnostics')).toBeTruthy();
    expect(screen.getByTestId('diagnostics-mesh-status').textContent).toBe('CONNECTED');
    expect(screen.getByTestId('diagnostics-latency-value').textContent).toMatch(/^\d+ ms$/);
    expect(screen.getByTestId('diagnostics-throughput-value').textContent).toMatch(/ev\/s$/);

    fireEvent.click(screen.getByText('Toggle Stream'));
    expect(screen.getByTestId('diagnostics-mesh-status').textContent).toBe('STANDBY');
  });

  it('runs interactive latency probe and renders/clears trapped ErrorBoundary crash logs', () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(16);
      return 1;
    });

    logCapturedError({
      error: new Error('Test enclave exception'),
      route: '#/risk-indices',
      source: 'ErrorBoundary',
    });

    render(
      <GovernanceProvider>
        <DiagnosticsHarness />
      </GovernanceProvider>
    );

    fireEvent.click(screen.getByTestId('diagnostics-ping-btn'));
    expect(screen.getByTestId('diagnostics-latency-value').textContent).toMatch(/^\d+ ms$/);

    expect(screen.getByText('(1 trapped)')).toBeTruthy();
    fireEvent.click(screen.getByTestId('diagnostics-crash-history-toggle'));
    expect(screen.getByTestId('diagnostics-crash-history-panel')).toBeTruthy();
    expect(screen.getByText(/Test enclave exception/)).toBeTruthy();

    act(() => {
      fireEvent.click(screen.getByTestId('diagnostics-clear-crashes-btn'));
    });
    expect(screen.getByText('(0 trapped)')).toBeTruthy();
  });
});
