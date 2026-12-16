import React, { useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  ShieldAlert,
  AlertTriangle,
  X,
  CheckCircle2,
  RotateCcw,
  ZapOff,
  ShieldCheck,
} from 'lucide-react';

interface EmergencyStopModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EmergencyStopModal: React.FC<EmergencyStopModalProps> = ({ isOpen, onClose }) => {
  const {
    state,
    safeguardMode,
    safeguardEngagedAt,
    safeguardTriggerSource,
    safeguardReason,
    engageSafeguardMode,
    disarmSafeguardMode,
  } = useGovernance();
  const [confirmText, setConfirmText] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [executedToast, setExecutedToast] = useState(false);

  if (!isOpen) return null;

  const targetConfirmPhrase = 'CONTAIN-MESH';

  const handleExecuteEmergencyStop = () => {
    setIsExecuting(true);
    setTimeout(() => {
      engageSafeguardMode('Two-Person Emergency Containment Tripwire Confirmed', 'HEADER_EMERGENCY_STOP');
      setIsExecuting(false);
      setExecutedToast(true);
      setTimeout(() => {
        setExecutedToast(false);
        onClose();
        setConfirmText('');
      }, 1800);
    }, 300);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stop-modal-title"
    >
      <div className="relative w-full max-w-lg bg-gray-950 border-2 border-red-500/60 rounded-2xl shadow-2xl overflow-hidden p-6 space-y-5 animate-in fade-in zoom-in-95">
        {/* Title bar */}
        <div className="flex items-center justify-between border-b border-red-500/30 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-red-600/20 text-red-400 border border-red-500/40 animate-pulse">
              <ShieldAlert size={22} />
            </div>
            <div>
              <h3 id="stop-modal-title" className="text-base font-bold text-red-400 tracking-tight flex items-center gap-2">
                <span>EMERGENCY-STOP SAFEGUARD CONTAINMENT</span>
                <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40">
                  {safeguardMode ? 'ENGAGED' : 'SIMULATION'}
                </span>
              </h3>
              <p className="text-xs text-gray-400 font-mono">
                Cross-stack tripwire locking Sentinel v2.4, Omni-Sentinel v4.0 &amp; SCP v3.0
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Emergency Stop modal"
            className="text-gray-400 hover:text-white p-1 rounded-lg"
          >
            <X size={18} />
          </button>
        </div>

        {/* Active Safeguard Status Summary */}
        {safeguardMode && (
          <div className="p-4 bg-red-950/50 border border-red-500/50 rounded-xl space-y-2 font-mono text-xs text-red-100">
            <div className="flex items-center justify-between">
              <span className="font-bold text-red-300 flex items-center gap-1.5">
                <ZapOff size={14} />
                SAFEGUARD MODE ACTIVE ACROSS ALL STACKS
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-red-600 text-white font-bold">
                LOCKED
              </span>
            </div>
            <div className="text-[11px] text-gray-300">
              Trigger: <strong>{safeguardTriggerSource}</strong> • At: <strong>{safeguardEngagedAt}</strong>
            </div>
            {safeguardReason && (
              <div className="text-[11px] text-red-200">{safeguardReason}</div>
            )}
          </div>
        )}

        {/* Warning content */}
        <div className="p-4 bg-red-950/30 border border-red-500/30 rounded-xl space-y-2 font-mono text-xs text-red-200">
          <div className="font-bold flex items-center gap-1.5 text-red-400">
            <AlertTriangle size={15} />
            <span>CRITICAL STATUTORY CONTAINMENT DIRECTIVE:</span>
          </div>
          <p className="text-gray-300 leading-relaxed">
            Engaging Safeguard Mode broadcasts an authenticated <strong>ML-DSA-65</strong> containment packet across Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0, quarantining all 12 Autonomous Supervisory Agents (ASA-01..12) and elevating compute governance.
          </p>
          <div className="text-[11px] text-gray-400 pt-1">
            Active Persona: <strong className="text-white">{state.role}</strong> | Window: {state.evaluationWindow}
          </div>
        </div>

        {!safeguardMode && (
          <div className="space-y-2 font-mono text-xs">
            <label className="text-gray-300 block">
              Optional secondary attestation: type{' '}
              <span className="text-red-400 font-bold select-all">{targetConfirmPhrase}</span> below:
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={e => setConfirmText(e.target.value.toUpperCase())}
              placeholder={`Type "${targetConfirmPhrase}"`}
              className="w-full bg-black border border-red-500/40 rounded-lg p-2.5 text-red-300 font-mono tracking-widest uppercase focus:outline-none focus:border-red-400"
            />
          </div>
        )}

        {executedToast && (
          <div className="p-3 bg-red-600 text-white rounded-xl font-mono text-xs font-bold flex items-center gap-2">
            <CheckCircle2 size={16} />
            <span>CRITICAL AUDIT LOGGED: Mesh containment tripwire executed. WORM seal intact.</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-gray-800 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 text-xs font-mono border border-gray-800 transition-all"
          >
            Close
          </button>

          {safeguardMode ? (
            <button
              type="button"
              onClick={() => {
                disarmSafeguardMode();
                onClose();
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold transition-all shadow-lg shadow-emerald-600/30"
            >
              <ShieldCheck size={14} />
              <span>DISARM SAFEGUARD MODE</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleExecuteEmergencyStop}
              disabled={confirmText !== targetConfirmPhrase || isExecuting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:bg-gray-800 disabled:text-gray-500 text-white text-xs font-mono font-bold transition-all shadow-lg shadow-red-600/30"
            >
              {isExecuting ? (
                <>
                  <RotateCcw size={14} className="animate-spin" />
                  <span>Broadcasting Containment...</span>
                </>
              ) : (
                <>
                  <ZapOff size={14} />
                  <span>CONFIRM EMERGENCY CONTAINMENT</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
