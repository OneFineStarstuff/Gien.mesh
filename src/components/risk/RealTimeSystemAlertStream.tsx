import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  buildSystemAlertStreamItems,
  canTriggerContainment,
  SystemAlertStreamItem,
  SystemAlertStreamKind,
} from '../../utils/systemAlertStream.ts';

type FilterTab = 'ALL' | SystemAlertStreamKind;

export const RealTimeSystemAlertStream: React.FC = () => {
  const {
    state,
    liveRiskIndices,
    liveAgents,
    lastTickTimestamp,
    isStreaming,
    safeguardMode,
    engageSafeguardMode,
    quarantineAgent,
  } = useGovernance();

  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [paused, setPaused] = useState(false);
  const [containedIds, setContainedIds] = useState<Record<string, boolean>>({});
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const isAdmin = canTriggerContainment(state.role);

  const streamItems = useMemo(
    () => buildSystemAlertStreamItems(liveRiskIndices, liveAgents, lastTickTimestamp),
    // Freeze snapshot visually while paused without halting global telemetry
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [paused ? 'PAUSED' : lastTickTimestamp, paused ? 0 : liveRiskIndices, paused ? 0 : liveAgents]
  );

  const filteredItems = useMemo(() => {
    if (filter === 'ALL') return streamItems;
    return streamItems.filter(item => item.kind === filter);
  }, [streamItems, filter]);

  const counts = useMemo(
    () => ({
      ALL: streamItems.length,
      BREACH: streamItems.filter(i => i.kind === 'BREACH').length,
      P_DOOM: streamItems.filter(i => i.kind === 'P_DOOM').length,
      AGENT_DRIFT: streamItems.filter(i => i.kind === 'AGENT_DRIFT').length,
    }),
    [streamItems]
  );

  const handleTriggerContainment = (item: SystemAlertStreamItem) => {
    if (!isAdmin) return;
    if (item.agentId) {
      quarantineAgent(
        item.agentId,
        `Administrator (${state.role}) contained drifting agent ${item.agentId} (${item.currentValueText} vs ${item.thresholdText}).`
      );
      setContainedIds(prev => ({ ...prev, [item.id]: true }));
      setFeedbackBanner(
        `Containment executed: Agent ${item.agentId} quarantined and audit event signed.`
      );
    } else {
      engageSafeguardMode(
        `Real-time Alert Stream containment triggered for ${item.title} (${item.currentValueText} vs ${item.thresholdText}).`,
        'AUTOMATED'
      );
      setContainedIds(prev => ({ ...prev, [item.id]: true }));
      setFeedbackBanner(
        `Safeguard Mode engaged across Sentinel v2.4, Omni-Sentinel v4.0 & SCP v3.0 for ${item.title}.`
      );
    }
  };

  const kindIcon = (kind: SystemAlertStreamKind) => {
    if (kind === 'P_DOOM') return <TrendingUp size={13} className="text-red-400 shrink-0" />;
    if (kind === 'AGENT_DRIFT') return <Bot size={13} className="text-amber-400 shrink-0" />;
    return <AlertOctagon size={13} className="text-rose-400 shrink-0" />;
  };

  return (
    <section
      data-testid="realtime-system-alert-stream"
      aria-label="Real-Time System Alert Stream"
      className="bg-gray-900/90 border border-gray-800 rounded-xl overflow-hidden shadow-xl"
    >
      <div className="p-4 sm:p-5 border-b border-gray-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldAlert size={17} className="text-red-400 shrink-0" />
            <h2 className="text-base font-bold text-white tracking-tight">
              Real-Time System Alert Stream
            </h2>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border inline-flex items-center gap-1 ${
                paused || !isStreaming
                  ? 'bg-gray-800 text-gray-300 border-gray-700'
                  : streamItems.length > 0
                  ? 'bg-red-500/15 text-red-300 border-red-500/40'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
              }`}
            >
              <Activity size={11} className={!paused && isStreaming ? 'animate-pulse' : ''} />
              {paused ? 'PAUSED' : isStreaming ? `LIVE • ${streamItems.length} ACTIVE` : 'STREAM IDLE'}
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono">
            Live threshold breaches, p(doom) acceleration spikes, and Autonomous Agent (ASA-01..12) drift alerts with administrator containment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-gray-950 border border-gray-800 rounded-lg p-0.5 text-[11px] font-mono">
            {(
              [
                { id: 'ALL', label: `All (${counts.ALL})` },
                { id: 'BREACH', label: `Breach (${counts.BREACH})` },
                { id: 'P_DOOM', label: `p(doom) (${counts.P_DOOM})` },
                { id: 'AGENT_DRIFT', label: `Drift (${counts.AGENT_DRIFT})` },
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="alert-stream-pause-btn"
            onClick={() => setPaused(p => !p)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 border border-gray-800 text-xs font-mono text-gray-200 whitespace-nowrap"
          >
            {paused ? <Play size={12} /> : <Pause size={12} />}
            <span>{paused ? 'Resume' : 'Pause'}</span>
          </button>
        </div>
      </div>

      {feedbackBanner && (
        <div
          data-testid="alert-stream-feedback"
          className="px-4 py-2.5 bg-emerald-950/40 border-b border-emerald-500/35 flex items-center justify-between gap-2 text-xs font-mono text-emerald-200"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
            {feedbackBanner}
          </span>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-emerald-300 hover:text-white underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {!isAdmin && (
        <div className="px-4 py-2 bg-amber-950/30 border-b border-amber-500/25 text-[11px] font-mono text-amber-200 flex items-center gap-2">
          <AlertTriangle size={13} className="text-amber-400 shrink-0" />
          <span>
            Read-only observer view ({state.role}). Switch to REGULATOR, EXECUTIVE, or ENGINEER clearance to execute containment actions.
          </span>
        </div>
      )}

      <div className="p-4 sm:p-5">
        {filteredItems.length === 0 ? (
          <div className="p-6 rounded-xl border border-emerald-500/25 bg-emerald-950/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
            <div className="flex items-center gap-3 text-emerald-200">
              <ShieldCheck size={20} className="text-emerald-400 shrink-0" />
              <div>
                <div className="font-bold text-white">No Active Alerts in Selected Stream</div>
                <div className="text-gray-400 mt-0.5">
                  All monitored risk indices, p(doom) ceilings, and active autonomous agents remain within statutory bounds.
                </div>
              </div>
            </div>
            <span className="text-[11px] text-emerald-300 shrink-0">
              Sample: {lastTickTimestamp}
            </span>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {filteredItems.map(item => {
              const isContained =
                Boolean(containedIds[item.id]) || (!item.agentId && safeguardMode);
              return (
                <div
                  key={item.id}
                  data-testid={`alert-stream-item-${item.id}`}
                  className={`p-3.5 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors ${
                    item.severity === 'CRITICAL'
                      ? 'bg-red-950/25 border-red-500/45'
                      : 'bg-amber-950/20 border-amber-500/35'
                  }`}
                >
                  <div className="min-w-0 space-y-1 font-mono text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {kindIcon(item.kind)}
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${
                          item.severity === 'CRITICAL'
                            ? 'bg-red-600 text-white'
                            : 'bg-amber-500 text-gray-950'
                        }`}
                      >
                        {item.severity}
                      </span>
                      <span className="font-bold text-white font-sans text-sm">
                        {item.title}
                      </span>
                      <span className="text-[10px] text-gray-400">{item.timestampUtc}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-300">
                      <span>{item.metricLabel}</span>
                      <span className="tabular-nums font-bold text-red-300">
                        {item.currentValueText}
                      </span>
                      <span className="text-gray-500">/ limit {item.thresholdText}</span>
                      <span className="text-cyan-300">{item.citation}</span>
                    </div>
                    <p className="text-[11px] font-sans text-gray-400">
                      {item.recommendedAction}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid={`trigger-containment-${item.id}`}
                      disabled={!isAdmin || isContained}
                      onClick={() => handleTriggerContainment(item)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition-all whitespace-nowrap shrink-0 ${
                        isContained
                          ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 cursor-default'
                          : isAdmin
                          ? 'bg-red-600 hover:bg-red-500 text-white border-red-400/60 shadow-sm shadow-red-600/20'
                          : 'bg-gray-800 text-gray-500 border-gray-700 cursor-not-allowed'
                      }`}
                    >
                      {isContained ? (
                        <>
                          <ShieldCheck size={13} />
                          <span>Contained</span>
                        </>
                      ) : (
                        <>
                          <AlertOctagon size={13} />
                          <span>Trigger Containment</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
