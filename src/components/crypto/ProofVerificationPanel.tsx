import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Binary,
  FileCode
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { generateSimulatedZkSnarkProof } from '../../utils/cryptoSigner.ts';
import {
  verifyRawZkSnarkArtifact,
  ZkProofVerificationReport,
} from '../../utils/zkProofVerifier.ts';

interface ProofVerificationPanelProps {
  isOpen: boolean;
  onClose: () => void;
  initialProofJson?: string;
}

export const ProofVerificationPanel: React.FC<ProofVerificationPanelProps> = ({
  isOpen,
  onClose,
  initialProofJson,
}) => {
  const { state, preferences, pqcLedgerTelemetry, personaMetadata } = useGovernance();
  const [rawProofInput, setRawProofInput] = useState<string>(initialProofJson || '');
  const [report, setReport] = useState<ZkProofVerificationReport | null>(null);

  useEffect(() => {
    if (initialProofJson) {
      setRawProofInput(initialProofJson);
      const res = verifyRawZkSnarkArtifact(initialProofJson, {
        role: state.role,
        phase: state.phase,
        computeMode: state.computeMode,
        killSwitchArmed: state.killSwitchArmed,
        thresholdSensitivity: preferences.thresholdSensitivity,
        merkleRoot: pqcLedgerTelemetry.merkleRoot,
      });
      setReport(res);
    }
  }, [
    initialProofJson,
    state.role,
    state.phase,
    state.computeMode,
    state.killSwitchArmed,
    preferences.thresholdSensitivity,
    pqcLedgerTelemetry.merkleRoot,
  ]);

  if (!isOpen) return null;

  const activePolicy = {
    role: state.role,
    phase: state.phase,
    computeMode: state.computeMode,
    killSwitchArmed: state.killSwitchArmed,
    thresholdSensitivity: preferences.thresholdSensitivity,
    merkleRoot: pqcLedgerTelemetry.merkleRoot,
  };

  const handleLoadValidSample = () => {
    const activePersona = personaMetadata[state.role];
    const sample = generateSimulatedZkSnarkProof({
      eventId: 'EVT-SAFEGUARD-108',
      actionTitle: 'Constitutional Invariant & Compliance Matrix Attestation',
      actorRole: state.role,
      signerName: activePersona?.delegateName || `${state.role} Delegate`,
      circuit: 'groth16-gien-audit-v2',
      nonce: 42,
    });
    const serialized = JSON.stringify(sample, null, 2);
    setRawProofInput(serialized);
    setReport(verifyRawZkSnarkArtifact(serialized, activePolicy));
  };

  const handleLoadTamperedSample = () => {
    const activePersona = personaMetadata[state.role];
    const sample = generateSimulatedZkSnarkProof({
      eventId: 'EVT-104',
      actionTitle: 'Tampered Proof Artifact Test',
      actorRole: state.role,
      signerName: activePersona?.delegateName || `${state.role} Delegate`,
      circuit: 'groth16-gien-audit-v2',
      nonce: 7,
    });
    const tampered = {
      ...sample,
      pi_a: ['0xINVALID_CURVE_POINT', sample.pi_a[1]],
      publicSignals: [...sample.publicSignals.slice(0, -1), '0'],
    };
    const serialized = JSON.stringify(tampered, null, 2);
    setRawProofInput(serialized);
    setReport(verifyRawZkSnarkArtifact(serialized, activePolicy));
  };

  const handleVerify = () => {
    const res = verifyRawZkSnarkArtifact(rawProofInput, activePolicy);
    setReport(res);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
      />

      {/* Slide-in Right Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="zk-SNARK Proof Verification Side Panel"
        data-testid="proof-verification-panel"
        className="relative z-10 w-full max-w-2xl bg-gray-950 border-l border-gray-800 h-full overflow-y-auto p-6 space-y-5 shadow-2xl font-sans"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Binary size={18} className="text-indigo-400" />
              <h2 className="text-lg font-bold text-white tracking-tight">
                Proof Verification Side-Panel
              </h2>
            </div>
            <p className="text-xs text-gray-400 font-mono">
              Paste raw Groth16 / PLONK zk-SNARK JSON artifacts to verify cryptographic curve integrity against active GovernanceContext policy state.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close proof verification side-panel"
            className="p-2 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800"
          >
            <X size={16} />
          </button>
        </div>

        {/* Active GovernanceContext Policy Snapshot */}
        <div
          data-testid="proof-panel-active-policy"
          className="p-3.5 rounded-xl bg-gray-900 border border-gray-800 space-y-2 text-xs font-mono"
        >
          <div className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider">
            Active GovernanceContext Policy State
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
            <div>
              <span className="text-gray-400">Role: </span>
              <span className="text-white font-semibold">{state.role}</span>
            </div>
            <div>
              <span className="text-gray-400">Phase: </span>
              <span className="text-cyan-300 font-semibold">{state.phase}</span>
            </div>
            <div>
              <span className="text-gray-400">Compute: </span>
              <span className="text-emerald-300 font-semibold">{state.computeMode}</span>
            </div>
            <div>
              <span className="text-gray-400">Kill-Switch: </span>
              <span className={state.killSwitchArmed ? 'text-red-400 font-bold' : 'text-emerald-400'}>
                {state.killSwitchArmed ? 'ARMED' : 'STANDBY'}
              </span>
            </div>
            <div className="col-span-2 truncate">
              <span className="text-gray-400">Sensitivity: </span>
              <span className="text-amber-300">{preferences.thresholdSensitivity}</span>
            </div>
          </div>
        </div>

        {/* Sample Loaders & Input Textarea */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="raw-zksnark-textarea"
              className="text-xs font-mono font-semibold text-gray-200 flex items-center gap-1.5"
            >
              <FileCode size={13} className="text-indigo-400" />
              <span>Raw zk-SNARK Proof Artifact (JSON)</span>
            </label>

            <div className="flex items-center gap-2 text-xs font-mono">
              <button
                type="button"
                data-testid="load-sample-valid-proof"
                onClick={handleLoadValidSample}
                className="px-2.5 py-1 rounded-md bg-gray-900 hover:bg-gray-800 text-indigo-300 border border-gray-700"
              >
                Load Valid Proof
              </button>
              <button
                type="button"
                data-testid="load-sample-tampered-proof"
                onClick={handleLoadTamperedSample}
                className="px-2.5 py-1 rounded-md bg-gray-900 hover:bg-gray-800 text-amber-300 border border-gray-700"
              >
                Load Tampered Proof
              </button>
            </div>
          </div>

          <textarea
            id="raw-zksnark-textarea"
            data-testid="zk-proof-raw-input"
            rows={11}
            value={rawProofInput}
            onChange={(e) => setRawProofInput(e.target.value)}
            placeholder='Paste raw zk-SNARK JSON artifact containing circuit, pi_a, pi_b, pi_c, publicSignals, and proofHash...'
            className="w-full rounded-xl bg-black border border-gray-800 focus:border-indigo-500 p-3 text-xs font-mono text-emerald-300 placeholder:text-gray-500 focus:outline-none"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="zk-proof-verify-btn"
              onClick={handleVerify}
              className="flex-1 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold transition-colors shadow-md shadow-indigo-600/20"
            >
              Verify Proof Integrity Against Policy
            </button>
            {rawProofInput && (
              <button
                type="button"
                onClick={() => {
                  setRawProofInput('');
                  setReport(null);
                }}
                className="py-2.5 px-3 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800 font-mono text-xs"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Verification Results */}
        {report && (
          <div
            data-testid="zk-proof-verification-result"
            className={`p-4 rounded-xl border space-y-3 ${
              report.overallStatus === 'VERIFIED'
                ? 'bg-emerald-950/20 border-emerald-500/40'
                : report.overallStatus === 'POLICY_MISMATCH'
                ? 'bg-amber-950/20 border-amber-500/40'
                : 'bg-red-950/20 border-red-500/40'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {report.overallStatus === 'VERIFIED' ? (
                  <ShieldCheck size={18} className="text-emerald-400" />
                ) : report.overallStatus === 'POLICY_MISMATCH' ? (
                  <AlertTriangle size={18} className="text-amber-400" />
                ) : (
                  <ShieldAlert size={18} className="text-red-400" />
                )}
                <span className="font-mono font-bold text-sm text-white">
                  {report.overallStatus}
                </span>
              </div>
              <span className="text-[11px] font-mono text-gray-400">
                {report.verifiedAtUtc}
              </span>
            </div>

            <p className="text-xs text-gray-200 leading-relaxed">{report.summary}</p>

            <div className="space-y-2 pt-1">
              {report.checks.map(chk => (
                <div
                  key={chk.id}
                  className="p-2.5 rounded-lg bg-gray-950/90 border border-gray-800 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 font-mono">
                    <span className="font-semibold text-white flex items-center gap-1.5">
                      {chk.passed ? (
                        <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle size={13} className="text-red-400 shrink-0" />
                      )}
                      <span>{chk.label}</span>
                    </span>
                    <span className={chk.passed ? 'text-emerald-400' : 'text-red-400'}>
                      {chk.passed ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-400 pl-5">{chk.detail}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
