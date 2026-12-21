import React from 'react';
import { RefreshCw, Wifi, WifiOff, Radio } from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';

export interface WebSocketConnectionBadgeProps {
  compact?: boolean;
}

export const WebSocketConnectionBadge: React.FC<WebSocketConnectionBadgeProps> = ({
  compact = false,
}) => {
  const { wsStatus, wsRetryCount, wsLastMessageUtc, reconnectTelemetrySocket } = useGovernance();

  const statusMeta = {
    CONNECTED: {
      label: compact ? 'WS: Live' : 'WebSocket: Live',
      tone: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
      dot: 'bg-emerald-400',
      ping: true,
      Icon: Wifi,
      hint: 'Live telemetry gateway reachable and synchronized.',
    },
    CONNECTING: {
      label: compact ? 'WS: Connecting' : 'WebSocket: Connecting…',
      tone: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
      dot: 'bg-cyan-400',
      ping: true,
      Icon: Radio,
      hint: 'Probing live telemetry gateway endpoint.',
    },
    FALLBACK_SIMULATED: {
      label: compact ? 'WS: Simulated' : 'WebSocket: Local Fallback',
      tone: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
      dot: 'bg-amber-400',
      ping: false,
      Icon: Radio,
      hint: 'Gateway unavailable; running deterministic local simulation stream.',
    },
    DISCONNECTED: {
      label: compact ? 'WS: Offline' : 'WebSocket: Disconnected',
      tone: 'bg-red-500/15 text-red-300 border-red-500/40',
      dot: 'bg-red-400',
      ping: false,
      Icon: WifiOff,
      hint: 'Network offline — retry when connection is restored.',
    },
  }[wsStatus];

  const Icon = statusMeta.Icon;

  return (
    <div
      data-testid="ws-connection-badge"
      data-ws-status={wsStatus}
      role="status"
      aria-live="polite"
      title={`${statusMeta.hint} Last tick: ${wsLastMessageUtc}`}
      className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-mono shrink-0 ${statusMeta.tone}`}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {statusMeta.ping && (
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${statusMeta.dot}`}
          />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${statusMeta.dot}`} />
      </span>

      <Icon size={13} className="shrink-0" />
      <span className="font-semibold whitespace-nowrap">{statusMeta.label}</span>

      {!compact && (
        <span className="hidden xl:inline text-[10px] opacity-80 border-l border-current/25 pl-2 tabular-nums whitespace-nowrap">
          {wsLastMessageUtc}
        </span>
      )}

      {wsRetryCount > 0 && (
        <span
          data-testid="ws-retry-count"
          className="text-[10px] px-1 rounded bg-black/25 tabular-nums whitespace-nowrap"
        >
          #{wsRetryCount}
        </span>
      )}

      <button
        type="button"
        data-testid="ws-retry-btn"
        onClick={reconnectTelemetrySocket}
        disabled={wsStatus === 'CONNECTING'}
        aria-label="Retry telemetry WebSocket connection"
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/30 hover:bg-black/50 disabled:opacity-50 border border-current/30 text-[10px] font-bold transition-colors whitespace-nowrap shrink-0"
      >
        <RefreshCw size={11} className={wsStatus === 'CONNECTING' ? 'animate-spin' : ''} />
        <span>Retry</span>
      </button>
    </div>
  );
};
