import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ErrorBoundary } from '../components/common/ErrorBoundary.tsx';
import { getCapturedErrors, clearCapturedErrors } from '../utils/errorLogger.ts';

const ThrowingChild: React.FC<{ shouldThrow: boolean }> = ({ shouldThrow }) => {
  if (shouldThrow) {
    throw new Error('Simulated lazy module exception');
  }
  return <div data-testid="healthy-child">Module Healthy</div>;
};

describe('ErrorBoundary', () => {
  beforeEach(() => {
    localStorage.clear();
    clearCapturedErrors();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('catches runtime errors in children, persists to localStorage crash log, and recovers via Retry Module', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onErrorCaptured = vi.fn();

    const Wrapper: React.FC = () => {
      const [broken, setBroken] = React.useState(true);
      return (
        <div>
          <button onClick={() => setBroken(false)}>Fix Child</button>
          <ErrorBoundary onErrorCaptured={onErrorCaptured} resetKey="/test-route">
            <ThrowingChild shouldThrow={broken} />
          </ErrorBoundary>
        </div>
      );
    };

    render(<Wrapper />);

    expect(screen.getByTestId('gien-error-boundary-fallback')).toBeTruthy();
    expect(screen.getByText('Simulated lazy module exception')).toBeTruthy();
    expect(onErrorCaptured).toHaveBeenCalledTimes(1);
    expect(consoleSpy).toHaveBeenCalled();

    const stored = getCapturedErrors();
    expect(stored.length).toBe(1);
    expect(stored[0].message).toBe('Simulated lazy module exception');
    expect(stored[0].route).toBe('/test-route');

    fireEvent.click(screen.getByTestId('error-history-toggle'));
    expect(screen.getByTestId('error-history-list')).toBeTruthy();

    fireEvent.click(screen.getByTestId('error-history-clear'));
    expect(getCapturedErrors().length).toBe(0);

    fireEvent.click(screen.getByText('Fix Child'));
    fireEvent.click(screen.getByText('Retry Module'));
    expect(screen.getByTestId('healthy-child').textContent).toBe('Module Healthy');
  });

  it('resets automatically when resetKey changes and invokes Return to Daily Brief', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onNavigateHome = vi.fn();

    const { rerender } = render(
      <ErrorBoundary resetKey="/broken" onNavigateHome={onNavigateHome}>
        <ThrowingChild shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByTestId('gien-error-boundary-fallback')).toBeTruthy();

    fireEvent.click(screen.getByText('Return to Daily Brief'));
    expect(onNavigateHome).toHaveBeenCalledTimes(1);

    rerender(
      <ErrorBoundary resetKey="/healthy" onNavigateHome={onNavigateHome}>
        <ThrowingChild shouldThrow={false} />
      </ErrorBoundary>
    );
    expect(screen.getByTestId('healthy-child')).toBeTruthy();
  });
});
