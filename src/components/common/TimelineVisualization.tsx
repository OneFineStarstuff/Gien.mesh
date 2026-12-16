import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, ShieldCheck } from 'lucide-react';

interface TimelineEvent {
  time: string;
  label: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING' | 'EXCEPTION';
  detail: string;
}

export const TimelineVisualization: React.FC = () => {
  const events: TimelineEvent[] = [
    {
      time: '08:00 UTC',
      label: 'Archive Transmission',
      status: 'COMPLETED',
      detail: 'Supervisory College Receipt confirmed. 1,024 enclaves dispatched encrypted bundles.'
    },
    {
      time: '08:15 UTC',
      label: 'Merkle Root Validation',
      status: 'COMPLETED',
      detail: 'Merkle-DAG consistency proved across all shards; ML-DSA-65 signature verified.'
    },
    {
      time: '08:30 UTC',
      label: 'Compliance Derivation',
      status: 'COMPLETED',
      detail: 'Cross-Jurisdictional bundle derived: 20 frameworks synchronized via OPA-Rego.'
    },
    {
      time: '14:00 UTC',
      label: 'Mid-Cycle SLA Exception Check',
      status: 'IN_PROGRESS',
      detail: 'Monitoring ASA-09 and ASA-12 drift containment. StaR-MoE stability at sigma=0.02.'
    },
    {
      time: '23:59 UTC',
      label: 'Cycle Closure & Archive Seal',
      status: 'PENDING',
      detail: 'Final cryptographic block sealing and permanent WORM Merkle-DAG anchor.'
    }
  ];

  return (
    <div className="w-full bg-gray-950 border border-gray-800 rounded-xl p-5">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-6">
        <div>
          <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <Clock size={16} className="text-indigo-400" />
            24-Hour Unified Supervisory Control Plane Cycle
          </h3>
          <p className="text-xs text-gray-400 font-mono">
            Cycle Ref: SCP-3.0-CYCLE-2026-10-20 | Execution Anchor: ML-DSA-65
          </p>
        </div>
        <span className="text-xs font-mono px-2.5 py-1 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-semibold self-start sm:self-auto">
          Phase 3: Active Supervisory Monitoring
        </span>
      </div>

      {/* Responsive Horizontal Stepper Timeline */}
      <div className="relative">
        {/* Connecting track line */}
        <div className="hidden lg:block absolute top-7 left-8 right-8 h-0.5 bg-gray-800" />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 relative">
          {events.map((evt, idx) => {
            const isCompleted = evt.status === 'COMPLETED';
            const isInProgress = evt.status === 'IN_PROGRESS';
            const isPending = evt.status === 'PENDING';

            return (
              <div
                key={idx}
                className={`flex flex-col p-3.5 rounded-lg border transition-all ${
                  isInProgress
                    ? 'bg-indigo-950/20 border-indigo-500/50 shadow-lg shadow-indigo-500/5'
                    : isCompleted
                    ? 'bg-gray-900/60 border-gray-800'
                    : 'bg-gray-900/30 border-gray-800/60 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-bold text-indigo-400">
                    {evt.time}
                  </span>
                  <div>
                    {isCompleted && (
                      <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/40">
                        <CheckCircle2 size={13} />
                      </span>
                    )}
                    {isInProgress && (
                      <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/40 animate-pulse">
                        <Clock size={13} />
                      </span>
                    )}
                    {isPending && (
                      <span className="w-5 h-5 rounded-full bg-gray-800 text-gray-500 flex items-center justify-center border border-gray-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-600" />
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-sm font-bold text-white font-sans mb-1">
                  {evt.label}
                </div>

                <div className="text-[11px] text-gray-400 leading-relaxed font-mono">
                  {evt.detail}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
