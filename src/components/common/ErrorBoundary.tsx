import React from 'react';
import { AlertTriangle, RotateCcw, Home, Terminal, History, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import {
  CapturedErrorLogEntry,
  clearCapturedErrors,
  getCapturedErrors,
  logCapturedError,
} from '../../utils/errorLogger.ts';

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
  onErrorCaptured?: (error: Error, info: React.ErrorInfo) => void;
  onNavigateHome?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  componentStack: string;
  capturedAtUtc: string;
  historyOpen: boolean;
  crashHistory: CapturedErrorLogEntry[];
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      componentStack: '',
      capturedAtUtc: '',
      historyOpen: false,
      crashHistory: getCapturedErrors(),
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
      capturedAtUtc: new Date().toISOString().slice(11, 19) + ' UTC',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('[GIEN Supervisory ErrorBoundary]', error, errorInfo);
    logCapturedError({
      error,
      componentStack: errorInfo.componentStack || '',
      route: this.props.resetKey,
      source: 'ErrorBoundary',
    });
    this.setState({
      componentStack: errorInfo.componentStack || '',
      crashHistory: getCapturedErrors(),
    });
    this.props.onErrorCaptured?.(error, errorInfo);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({
        hasError: false,
        error: null,
        componentStack: '',
        capturedAtUtc: '',
      });
    }
  }

  handleRetry = (): void => {
    this.setState({
      hasError: false,
      error: null,
      componentStack: '',
      capturedAtUtc: '',
    });
  };

  handleReturnHome = (): void => {
    this.handleRetry();
    if (this.props.onNavigateHome) {
      this.props.onNavigateHome();
    } else if (typeof window !== 'undefined') {
      window.location.hash = '#/dashboard';
    }
  };

  handleClearHistory = (): void => {
    clearCapturedErrors();
    this.setState({ crashHistory: [] });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        data-testid="gien-error-boundary-fallback"
        className="max-w-2xl mx-auto my-8 p-6 rounded-2xl bg-gray-900 border border-red-500/40 shadow-2xl space-y-4 font-sans text-gray-100"
      >
        <div className="flex items-start gap-3">
          <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 shrink-0">
            <AlertTriangle size={22} />
          </div>
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30 font-bold">
                Supervisory Module Containment
              </span>
              {this.state.capturedAtUtc && (
                <span className="text-[10px] font-mono text-gray-400 tabular-nums">
                  {this.state.capturedAtUtc}
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight">
              Runtime Exception Caught in Module
            </h2>
            <p className="text-xs text-gray-300 leading-relaxed">
              The isolated UI module encountered an unexpected runtime error. Telemetry streams and
              GovernanceContext state remain intact and the incident has been recorded to local crash history.
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-black/70 border border-gray-800 space-y-2 font-mono text-xs">
          <div className="flex items-center gap-1.5 text-red-300 font-semibold">
            <Terminal size={13} />
            <span>{this.state.error?.message || 'Unknown supervisory module fault'}</span>
          </div>
          {this.state.componentStack && (
            <pre className="text-[10px] text-gray-400 overflow-x-auto max-h-32 whitespace-pre-wrap leading-relaxed">
              {this.state.componentStack.trim()}
            </pre>
          )}
        </div>

        {/* Persistent Crash History Accordion */}
        <div className="rounded-xl border border-gray-800 bg-gray-950/70 overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-gray-800/80">
            <button
              type="button"
              onClick={() => this.setState(prev => ({ historyOpen: !prev.historyOpen }))}
              className="flex items-center gap-2 text-xs font-mono text-gray-200 hover:text-white"
              aria-expanded={this.state.historyOpen}
              data-testid="error-history-toggle"
            >
              <History size={13} className="text-amber-400" />
              <span>Trapped Crash History ({this.state.crashHistory.length})</span>
              {this.state.historyOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>

            {this.state.crashHistory.length > 0 && (
              <button
                type="button"
                onClick={this.handleClearHistory}
                data-testid="error-history-clear"
                className="flex items-center gap-1 text-[11px] font-mono text-gray-400 hover:text-red-300 transition-colors"
              >
                <Trash2 size={12} />
                <span>Clear Log</span>
              </button>
            )}
          </div>

          {this.state.historyOpen && (
            <div className="max-h-48 overflow-y-auto divide-y divide-gray-800/70 p-2 space-y-1" data-testid="error-history-list">
              {this.state.crashHistory.length === 0 ? (
                <div className="p-3 text-center text-[11px] font-mono text-gray-500">
                  No captured crashes in local storage.
                </div>
              ) : (
                this.state.crashHistory.map(item => (
                  <div key={item.id} className="p-2 rounded bg-gray-900/70 text-[11px] font-mono space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-gray-400">
                      <span className="text-red-300 font-semibold truncate">{item.name}: {item.message}</span>
                      <span className="text-[10px] shrink-0 tabular-nums">{item.timestampUtc}</span>
                    </div>
                    <div className="text-[10px] text-gray-500">
                      Route: {item.route} · Ref: {item.id}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={this.handleRetry}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold transition-colors"
          >
            <RotateCcw size={13} />
            <span>Retry Module</span>
          </button>
          <button
            type="button"
            onClick={this.handleReturnHome}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-200 border border-gray-700 text-xs font-mono font-semibold transition-colors"
          >
            <Home size={13} />
            <span>Return to Daily Brief</span>
          </button>
        </div>
      </div>
    );
  }
}
