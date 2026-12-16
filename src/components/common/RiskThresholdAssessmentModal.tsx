import React, { useEffect, useState, useRef } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { RiskIndexItem } from '../../types/index.ts';
import { AlertOctagon, ShieldAlert, CheckCircle2, Download, X } from 'lucide-react';

export const RiskThresholdAssessmentModal: React.FC = () => {
  const { liveRiskIndices, state, lastTickTimestamp } = useGovernance();
  const [isOpen, setIsOpen] = useState(false);
  const [acknowledgedKeys, setAcknowledgedKeys] = useState<string>('');

  const breachedIndices: RiskIndexItem[] = liveRiskIndices.filter(
    idx => idx.value >= idx.threshold
  );
  const currentSignature = breachedIndices.map(b => b.id).sort().join('|');
  const prevCountRef = useRef<number>(breachedIndices.length);

  useEffect(() => {
    // Open automatically when any new breach occurs (crossed from calm -> breached or added new breached index)
    if (breachedIndices.length > 0 && currentSignature !== acknowledgedKeys && prevCountRef.current !== breachedIndices.length) {
      setIsOpen(true);
    } else if (breachedIndices.length > 0 && currentSignature !== acknowledgedKeys && prevCountRef.current === 0) {
      setIsOpen(true);
    }
    prevCountRef.current = breachedIndices.length;
  }, [breachedIndices.length, currentSignature, acknowledgedKeys]);

  const handleAcknowledge = () => {
    setAcknowledgedKeys(currentSignature);
    setIsOpen(false);
  };

  const handleExportAssessment = () => {
    const payload = {
      assessmentType: 'GIEN_THRESHOLD_BREACH_ASSESSMENT',
      timestamp: new Date().toISOString(),
      telemetryTick: lastTickTimestamp,
      actorRole: state.role,
      breachedCount: breachedIndices.length,
      breaches: breachedIndices.map(b => ({
        id: b.id,
        symbol: b.symbol,
        name: b.name,
        observedValue: b.value,
        statutoryThreshold: b.threshold,
        remediationTriggers: b.remediationTriggers,
        regulatoryMappings: b.regulatoryMappings,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `risk-threshold-assessment-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (breachedIndices.length === 0) return null;

  return (
    <>
      {/* Persistent non-intrusive status pill to reopen if dismissed while breach remains active */}
      {!isOpen && (
        <div
          className="p-3 rounded-xl bg-red-950/35 border border-red-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono"
          data-testid="active-threshold-breach-banner"
        >
          <div className="flex items-center gap-2 text-red-200">
            <AlertOctagon size={15} className="text-red-400 shrink-0" />
            <span>
              <strong>{breachedIndices.length}</strong> statutory risk threshold breach
              {breachedIndices.length > 1 ? 'es' : ''} active ({breachedIndices.map(b => b.symbol).join(', ')}).
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-[11px] shrink-0"
          >
            Inspect Risk Assessment
          </button>
        </div>
      )}

      {isOpen && (
        <div
          className="fixed inset-0 z-[96] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md font-sans"
          role="dialog"
          aria-modal="true"
          aria-labelledby="risk-threshold-modal-title"
          data-testid="risk-threshold-assessment-modal"
        >
          <div className="bg-gray-950 border border-red-500/50 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="p-5 border-b border-red-900/50 bg-red-950/40 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-red-500/20 border border-red-500/40 text-red-400">
                  <ShieldAlert size={22} />
                </div>
                <div>
                  <h2
                    id="risk-threshold-modal-title"
                    className="text-base font-bold text-white tracking-tight"
                  >
                    Supervisory Risk Threshold Breach Assessment
                  </h2>
                  <p className="text-xs font-mono text-red-300 mt-0.5">
                    {breachedIndices.length} systemic risk metric{breachedIndices.length > 1 ? 's' : ''} breached statutory ceilings • Tick {lastTickTimestamp}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAcknowledge}
                aria-label="Close Risk Assessment Modal"
                className="p-1.5 rounded-lg bg-gray-900 text-gray-300 hover:text-white border border-gray-800"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-3 overflow-y-auto text-xs">
              {breachedIndices.map(item => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-red-950/20 border border-red-500/40 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 font-mono">
                    <span className="font-bold text-white text-sm">
                      {item.symbol} — {item.name}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40 font-bold tabular-nums">
                      {item.value} ≥ Limit {item.threshold}
                    </span>
                  </div>
                  <p className="text-gray-300 leading-relaxed">{item.remediationTriggers}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.regulatoryMappings.map(m => (
                      <span
                        key={m}
                        className="px-2 py-0.5 rounded bg-gray-900 border border-gray-800 text-[10px] font-mono text-cyan-300"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-gray-800 bg-gray-900/80 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <button
                type="button"
                onClick={handleExportAssessment}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-cyan-300 border border-cyan-500/40 transition-colors"
              >
                <Download size={13} />
                <span>Export Breach Assessment JSON</span>
              </button>

              <button
                type="button"
                onClick={handleAcknowledge}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold transition-colors"
              >
                <CheckCircle2 size={14} />
                <span>Acknowledge &amp; Arm Containment</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
