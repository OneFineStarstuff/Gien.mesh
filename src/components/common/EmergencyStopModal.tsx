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
  Lock,
  Unlock,
  KeyRound,
  Fingerprint,
  Cpu,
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
    pqcLedgerLocked,
    agentDriftHalted,
    haltAutonomousAgentDrift,
    togglePqcLedgerLockdown,
  } = useGovernance();

  const [confirmText, setConfirmText] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [hardwareKeyAttested, setHardwareKeyAttested] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const targetConfirmPhrase = 'CONTAIN-MESH';
  const phraseOk = confirmText.trim().toUpperCase() === targetConfirmPhrase;
  const totpOk = /^\d{6}$/.test(totpCode.trim());
  const factorsVerified = [phraseOk, totpOk, hardwareKeyAttested].filter(Boolean).length;
  const mfaUnlocked = factorsVerified === 3;

  const resetFormAndClose = () => {
    setConfirmText('');
    setTotpCode('');
    setHardwareKeyAttested(false);
    setStatusMessage(null);
    onClose();
  };

  const handleToggleSafeguard = () => {
    if (!mfaUnlocked) return;
    setIsExecuting(true);
    setTimeout(() => {
      if (safeguardMode) {
        disarmSafeguardMode();
        setStatusMessage('Safeguard Mode disarmed across all governance stacks.');
      } else {
        engageSafeguardMode(
          'Executive 3-Factor MFA Containment Panel Confirmed',
          'HEADER_EMERGENCY_STOP'
        );
        setStatusMessage('CRITICAL AUDIT LOGGED: Safeguard Mode engaged across all stacks.');
      }
      setIsExecuting(false);
    }, 250);
  };

  const handleHaltDrift = () => {
    if (!mfaUnlocked) return;
    haltAutonomousAgentDrift('Executive 3-Factor MFA panel halted autonomous agent drift.');
    setStatusMessage('Autonomous agent drift halted; ASA-01..12 quarantined.');
  };

  const handleTogglePqcLock = () => {
    if (!mfaUnlocked) return;
    const nextLocked = !pqcLedgerLocked;
    togglePqcLedgerLockdown(nextLocked);
    setStatusMessage(
      nextLocked
        ? 'PQC WORM ledger locked in read-only freeze.'
        : 'PQC WORM ledger unlocked; append sealing resumed.'
    );
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/85 font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stop-modal-title"
      data-testid="executive-emergency-control-panel"
    >
      <div className="relative w-full max-w-2xl bg-gray-950 border-2 border-red-500/60 rounded-2xl shadow-2xl overflow-hidden p-6 space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Title bar */}
        <div className="flex items-start justify-between gap-3 border-b border-red-500/30 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-600/20 text-red-400 border border-red-500/40 animate-pulse shrink-0">
              <ShieldAlert size={22} />
            </div>
            <div>
              <h3
                id="stop-modal-title"
                className="text-base font-bold text-red-400 tracking-tight flex flex-wrap items-center gap-2"
              >
                <span>EXECUTIVE EMERGENCY CONTROL PANEL</span>
                <span
                  data-testid="mfa-status-badge"
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                    mfaUnlocked
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {mfaUnlocked ? `MFA VERIFIED (3/3)` : `MFA LOCKED (${factorsVerified}/3)`}
                </span>
              </h3>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                Multi-factor authorization for Safeguard Mode, autonomous drift halt &amp; PQC ledger lockdown
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetFormAndClose}
            aria-label="Close Executive Emergency Control Panel"
            className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-gray-900"
          >
            <X size={18} />
          </button>
        </div>

        {/* Live Containment Status Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono text-xs">
          <div
            className={`p-3 rounded-xl border ${
              safeguardMode
                ? 'bg-red-950/60 border-red-500/60 text-red-200'
                : 'bg-gray-900 border-gray-800 text-gray-300'
            }`}
          >
            <span className="text-[10px] text-gray-400 block">SAFEGUARD MODE</span>
            <span className={`font-bold ${safeguardMode ? 'text-red-300' : 'text-emerald-400'}`}>
              {safeguardMode ? 'ENGAGED' : 'STANDBY'}
            </span>
          </div>
          <div
            className={`p-3 rounded-xl border ${
              agentDriftHalted
                ? 'bg-amber-950/50 border-amber-500/60 text-amber-200'
                : 'bg-gray-900 border-gray-800 text-gray-300'
            }`}
          >
            <span className="text-[10px] text-gray-400 block">AGENT DRIFT (ASA)</span>
            <span className={`font-bold ${agentDriftHalted ? 'text-amber-300' : 'text-cyan-300'}`}>
              {agentDriftHalted ? 'HALTED' : 'STREAMING'}
            </span>
          </div>
          <div
            className={`p-3 rounded-xl border ${
              pqcLedgerLocked
                ? 'bg-purple-950/50 border-purple-500/60 text-purple-200'
                : 'bg-gray-900 border-gray-800 text-gray-300'
            }`}
          >
            <span className="text-[10px] text-gray-400 block">PQC WORM LEDGER</span>
            <span className={`font-bold ${pqcLedgerLocked ? 'text-purple-300' : 'text-emerald-400'}`}>
              {pqcLedgerLocked ? 'READ-ONLY LOCKED' : 'APPEND ACTIVE'}
            </span>
          </div>
        </div>

        {/* Active Safeguard details */}
        {safeguardMode && (
          <div className="p-3.5 bg-red-950/40 border border-red-500/40 rounded-xl space-y-1 font-mono text-xs text-red-100">
            <div className="font-bold text-red-300 flex items-center gap-1.5">
              <ZapOff size={14} />
              <span>Active trigger: {safeguardTriggerSource || 'MANUAL'} • {safeguardEngagedAt}</span>
            </div>
            {safeguardReason && <div className="text-[11px] text-red-200">{safeguardReason}</div>}
          </div>
        )}

        {/* 3-Factor MFA Authorization Gate */}
        <div className="p-4 bg-gray-900/90 border border-gray-800 rounded-xl space-y-3.5 font-mono text-xs">
          <div className="flex items-center justify-between">
            <div className="font-bold text-white flex items-center gap-1.5">
              <KeyRound size={14} className="text-amber-400" />
              <span>3-Factor Executive Authorization Flow</span>
            </div>
            <span className="text-[10px] text-gray-400">
              Persona: <strong className="text-white">{state.role}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="text-[11px] text-gray-300 flex items-center justify-between">
                <span>1. Directive phrase ({targetConfirmPhrase})</span>
                {phraseOk && <CheckCircle2 size={13} className="text-emerald-400" />}
              </span>
              <input
                type="text"
                data-testid="mfa-phrase-input"
                value={confirmText}
                onChange={e => setConfirmText(e.target.value.toUpperCase())}
                placeholder={targetConfirmPhrase}
                className="w-full bg-black border border-gray-700 focus:border-red-400 rounded-lg px-3 py-2 text-red-300 tracking-widest uppercase focus:outline-none"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] text-gray-300 flex items-center justify-between">
                <span>2. Authenticator TOTP (6 digits)</span>
                {totpOk && <CheckCircle2 size={13} className="text-emerald-400" />}
              </span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                data-testid="mfa-totp-input"
                value={totpCode}
                onChange={e => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="e.g. 482910"
                className="w-full bg-black border border-gray-700 focus:border-amber-400 rounded-lg px-3 py-2 text-amber-300 tracking-widest focus:outline-none"
              />
            </label>
          </div>

          <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-black/60 border border-gray-800 hover:border-cyan-500/40 cursor-pointer">
            <input
              type="checkbox"
              data-testid="mfa-hardware-key-checkbox"
              checked={hardwareKeyAttested}
              onChange={e => setHardwareKeyAttested(e.target.checked)}
              className="w-4 h-4 accent-emerald-500"
            />
            <Fingerprint size={15} className="text-cyan-400 shrink-0" />
            <span className="text-[11px] text-gray-200">
              3. Attest FIDO2 / WebAuthn Hardware Security Key touch (simulated enclave check)
            </span>
          </label>
        </div>

        {/* Warning note */}
        <div className="p-3 bg-red-950/25 border border-red-500/25 rounded-xl flex items-start gap-2 font-mono text-[11px] text-gray-300">
          <AlertTriangle size={14} className="text-red-400 shrink-0 mt-0.5" />
          <span>
            Authorizing unlocks direct execution across Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0. All actions emit ML-DSA-65 signed audit records.
          </span>
        </div>

        {statusMessage && (
          <div
            data-testid="mfa-action-confirmation"
            className="p-3 bg-emerald-600/90 text-white rounded-xl font-mono text-xs font-bold flex items-center gap-2"
          >
            <CheckCircle2 size={16} className="shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Executive Action Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-gray-800">
          <button
            type="button"
            data-testid="mfa-toggle-safeguard-btn"
            disabled={!mfaUnlocked || isExecuting}
            onClick={handleToggleSafeguard}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-mono font-bold transition-all whitespace-nowrap ${
              !mfaUnlocked
                ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                : safeguardMode
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-red-600 hover:bg-red-500 text-white'
            }`}
          >
            {isExecuting ? (
              <RotateCcw size={14} className="animate-spin" />
            ) : safeguardMode ? (
              <ShieldCheck size={14} />
            ) : (
              <ZapOff size={14} />
            )}
            <span>{safeguardMode ? 'Disarm Safeguard' : 'Trigger Safeguard'}</span>
          </button>

          <button
            type="button"
            data-testid="mfa-halt-drift-btn"
            disabled={!mfaUnlocked || agentDriftHalted}
            onClick={handleHaltDrift}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-mono font-bold transition-all whitespace-nowrap ${
              !mfaUnlocked || agentDriftHalted
                ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                : 'bg-amber-600 hover:bg-amber-500 text-white'
            }`}
          >
            <Cpu size={14} />
            <span>{agentDriftHalted ? 'Drift Halted' : 'Halt Agent Drift'}</span>
          </button>

          <button
            type="button"
            data-testid="mfa-toggle-pqc-lock-btn"
            disabled={!mfaUnlocked}
            onClick={handleTogglePqcLock}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-mono font-bold transition-all whitespace-nowrap ${
              !mfaUnlocked
                ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                : pqcLedgerLocked
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                : 'bg-purple-600 hover:bg-purple-500 text-white'
            }`}
          >
            {pqcLedgerLocked ? <Unlock size={14} /> : <Lock size={14} />}
            <span>{pqcLedgerLocked ? 'Unlock PQC Ledger' : 'Lock PQC Ledger'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
