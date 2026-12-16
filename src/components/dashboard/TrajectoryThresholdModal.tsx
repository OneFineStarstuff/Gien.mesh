import React, { useEffect, useState } from 'react';
import { X, Sliders, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  DEFAULT_TRAJECTORY_THRESHOLDS,
  TrajectoryThresholdConfig,
  validateTrajectoryThresholds,
} from '../../utils/riskTrajectoryMonitor.ts';

export interface TrajectoryThresholdModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentThresholds: TrajectoryThresholdConfig;
  onSave: (next: TrajectoryThresholdConfig) => void;
  onReset: () => void;
}

export const TrajectoryThresholdModal: React.FC<TrajectoryThresholdModalProps> = ({
  isOpen,
  onClose,
  currentThresholds,
  onSave,
  onReset,
}) => {
  const [sSysDeltaStr, setSSysDeltaStr] = useState(
    String(currentThresholds.s_sys.maxDelta24h)
  );
  const [sSysPctStr, setSSysPctStr] = useState(
    String(currentThresholds.s_sys.maxPctIncrease24h)
  );
  const [pDoomDeltaStr, setPDoomDeltaStr] = useState(
    String(currentThresholds.p_doom.maxDelta24h)
  );
  const [pDoomPctStr, setPDoomPctStr] = useState(
    String(currentThresholds.p_doom.maxPctIncrease24h)
  );

  useEffect(() => {
    if (!isOpen) return;
    setSSysDeltaStr(String(currentThresholds.s_sys.maxDelta24h));
    setSSysPctStr(String(currentThresholds.s_sys.maxPctIncrease24h));
    setPDoomDeltaStr(String(currentThresholds.p_doom.maxDelta24h));
    setPDoomPctStr(String(currentThresholds.p_doom.maxPctIncrease24h));
  }, [isOpen, currentThresholds]);

  if (!isOpen) return null;

  const candidate: TrajectoryThresholdConfig = {
    s_sys: {
      maxDelta24h: Number(sSysDeltaStr),
      maxPctIncrease24h: Number(sSysPctStr),
    },
    p_doom: {
      maxDelta24h: Number(pDoomDeltaStr),
      maxPctIncrease24h: Number(pDoomPctStr),
    },
  };

  const validation = validateTrajectoryThresholds(candidate);

  const sSysHourly = Number.isFinite(candidate.s_sys.maxDelta24h) && candidate.s_sys.maxDelta24h > 0
    ? (candidate.s_sys.maxDelta24h / 24).toFixed(5)
    : '—';
  const pDoomHourly = Number.isFinite(candidate.p_doom.maxDelta24h) && candidate.p_doom.maxDelta24h > 0
    ? (candidate.p_doom.maxDelta24h / 24).toFixed(7)
    : '—';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.valid) return;
    onSave(candidate);
    onClose();
  };

  const handleReset = () => {
    setSSysDeltaStr(String(DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxDelta24h));
    setSSysPctStr(String(DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxPctIncrease24h));
    setPDoomDeltaStr(String(DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxDelta24h));
    setPDoomPctStr(String(DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxPctIncrease24h));
    onReset();
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm font-sans animate-in fade-in duration-150"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="trajectory-threshold-modal-title"
        data-testid="trajectory-threshold-modal"
        className="w-full max-w-xl bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-800 bg-gray-950">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300">
              <Sliders size={16} />
            </div>
            <div>
              <h3
                id="trajectory-threshold-modal-title"
                className="text-sm font-bold text-white tracking-tight"
              >
                Configure Risk Trajectory Alert Thresholds
              </h3>
              <p className="text-[11px] font-mono text-gray-400">
                Customize 24-hour drift velocity trigger limits for S_sys and p(doom)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trajectory threshold configuration"
            className="p-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-400 hover:text-white border border-gray-800 transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {/* S_sys Config Block */}
          <fieldset className="p-4 rounded-xl bg-gray-950 border border-gray-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <legend className="font-bold text-indigo-300 font-mono text-xs">
                S_sys (Systemic Risk Score) Drift Limits
              </legend>
              <span className="text-[11px] font-mono text-cyan-300 tabular-nums">
                Hourly Cap: +{sSysHourly}/h
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="s-sys-max-delta"
                  className="block text-[11px] font-mono text-gray-300"
                >
                  Max 24h Δ Ceiling (Default: {DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxDelta24h})
                </label>
                <input
                  id="s-sys-max-delta"
                  data-testid="input-s-sys-max-delta"
                  type="number"
                  step="0.001"
                  value={sSysDeltaStr}
                  onChange={e => setSSysDeltaStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-black border border-gray-700 text-white font-mono focus:outline-none focus:border-indigo-500"
                />
                {validation.errors.s_sys_delta && (
                  <p className="text-[10px] text-red-400 font-mono">
                    {validation.errors.s_sys_delta}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="s-sys-max-pct"
                  className="block text-[11px] font-mono text-gray-300"
                >
                  Max 24h % Increase (Default: {DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxPctIncrease24h}%)
                </label>
                <input
                  id="s-sys-max-pct"
                  data-testid="input-s-sys-max-pct"
                  type="number"
                  step="1"
                  value={sSysPctStr}
                  onChange={e => setSSysPctStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-black border border-gray-700 text-white font-mono focus:outline-none focus:border-indigo-500"
                />
                {validation.errors.s_sys_pct && (
                  <p className="text-[10px] text-red-400 font-mono">
                    {validation.errors.s_sys_pct}
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          {/* p(doom) Config Block */}
          <fieldset className="p-4 rounded-xl bg-gray-950 border border-gray-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <legend className="font-bold text-cyan-300 font-mono text-xs">
                p(doom) (Existential Tail-Risk) Drift Limits
              </legend>
              <span className="text-[11px] font-mono text-cyan-300 tabular-nums">
                Hourly Cap: +{pDoomHourly}/h
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="p-doom-max-delta"
                  className="block text-[11px] font-mono text-gray-300"
                >
                  Max 24h Δ Ceiling (Default: {DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxDelta24h})
                </label>
                <input
                  id="p-doom-max-delta"
                  data-testid="input-p-doom-max-delta"
                  type="number"
                  step="0.00001"
                  value={pDoomDeltaStr}
                  onChange={e => setPDoomDeltaStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-black border border-gray-700 text-white font-mono focus:outline-none focus:border-cyan-500"
                />
                {validation.errors.p_doom_delta && (
                  <p className="text-[10px] text-red-400 font-mono">
                    {validation.errors.p_doom_delta}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="p-doom-max-pct"
                  className="block text-[11px] font-mono text-gray-300"
                >
                  Max 24h % Increase (Default: {DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxPctIncrease24h}%)
                </label>
                <input
                  id="p-doom-max-pct"
                  data-testid="input-p-doom-max-pct"
                  type="number"
                  step="1"
                  value={pDoomPctStr}
                  onChange={e => setPDoomPctStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-black border border-gray-700 text-white font-mono focus:outline-none focus:border-cyan-500"
                />
                {validation.errors.p_doom_pct && (
                  <p className="text-[10px] text-red-400 font-mono">
                    {validation.errors.p_doom_pct}
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          {!validation.valid && (
            <div
              role="alert"
              className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 font-mono text-[11px] flex items-center gap-2"
            >
              <AlertTriangle size={14} className="text-red-400 shrink-0" />
              <span>Please enter valid positive threshold bounds before saving.</span>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-800">
            <button
              type="button"
              data-testid="reset-trajectory-thresholds-btn"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-300 border border-gray-700 font-mono text-xs transition-colors"
            >
              <RotateCcw size={13} />
              <span>Reset Statutory Defaults</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-300 border border-gray-700 font-mono text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="save-trajectory-thresholds-btn"
                disabled={!validation.valid}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-mono text-xs font-bold transition-colors"
              >
                <CheckCircle2 size={13} />
                <span>Save Thresholds</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
