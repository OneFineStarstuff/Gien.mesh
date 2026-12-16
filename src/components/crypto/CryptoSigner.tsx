import React, { useState } from 'react';
import {
  PqcSigningAlgorithm,
  SIGNABLE_AUDIT_ACTIONS,
  ZkCircuitId,
  ZkSnarkProof,
  generateSimulatedZkSnarkProof,
  signGovernanceAction,
} from '../../utils/cryptoSigner.ts';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { Key, ShieldCheck, CheckCircle2, Binary, Lock, Sparkles } from 'lucide-react';

interface CryptoSignerProps {
  onInspectProof?: (proofJson: string) => void;
}

export const CryptoSigner: React.FC<CryptoSignerProps> = ({ onInspectProof }) => {
  const {
    state,
    personaMetadata,
    wormLogEntries,
    appendWormLogEntry,
    logStakeholderActivity,
  } = useGovernance();

  const [selectedActionId, setSelectedActionId] = useState<string>(SIGNABLE_AUDIT_ACTIONS[0].eventId);
  const [customActionTitle, setCustomActionTitle] = useState<string>('');
  const [circuit, setCircuit] = useState<ZkCircuitId>('groth16-gien-audit-v2');
  const [pqcAlgorithm, setPqcAlgorithm] = useState<PqcSigningAlgorithm>('ML-DSA-65');
  const [nonce, setNonce] = useState<number>(1);
  const [activeProof, setActiveProof] = useState<ZkSnarkProof | null>(null);
  const [commitSuccessMsg, setCommitSuccessMsg] = useState<string | null>(null);

  const selectedTemplate =
    SIGNABLE_AUDIT_ACTIONS.find(a => a.eventId === selectedActionId) || SIGNABLE_AUDIT_ACTIONS[0];
  const effectiveTitle = customActionTitle.trim() || selectedTemplate.title;
  const activePersona = personaMetadata[state.role];

  const handleGenerateProof = () => {
    const nextNonce = nonce + 1;
    setNonce(nextNonce);
    setCommitSuccessMsg(null);
    const proof = generateSimulatedZkSnarkProof({
      eventId: selectedTemplate.eventId,
      actionTitle: effectiveTitle,
      actorRole: state.role,
      signerName: activePersona?.delegateName || `${state.role} Delegate`,
      circuit,
      nonce: nextNonce,
    });
    setActiveProof(proof);
  };

  const handleCommitSignOff = () => {
    const proof =
      activeProof ||
      generateSimulatedZkSnarkProof({
        eventId: selectedTemplate.eventId,
        actionTitle: effectiveTitle,
        actorRole: state.role,
        signerName: activePersona?.delegateName || `${state.role} Delegate`,
        circuit,
        nonce,
      });

    if (!activeProof) {
      setActiveProof(proof);
    }

    const latestEntry = wormLogEntries[0];
    const newEntry = signGovernanceAction({
      eventId: selectedTemplate.eventId,
      actionTitle: effectiveTitle,
      actionCategory: selectedTemplate.category,
      actorName: activePersona?.delegateName || `${state.role} Delegate`,
      actorRole: state.role,
      pqcAlgorithm,
      previousEntry: latestEntry,
      zkProof: proof,
    });

    appendWormLogEntry(newEntry);

    logStakeholderActivity({
      role: state.role,
      delegateName: activePersona?.delegateName || `${state.role} Delegate`,
      institutionCode: activePersona?.institutionCode || 'GIEN-WORM-SIGNER',
      action: 'PROFILE_SAVED',
      details: `Signed off on governance event ${selectedTemplate.eventId} with ${proof.protocol} (${proof.proofId}) and ${pqcAlgorithm} into WORM Block #${newEntry.blockHeight}.`,
      previousValue: `Block #${latestEntry?.blockHeight ?? 1849204}`,
      newValue: `Block #${newEntry.blockHeight} (${newEntry.id})`,
    });

    setCommitSuccessMsg(
      `Committed ${newEntry.id} (Block #${newEntry.blockHeight}) to WORM Ledger with zk-SNARK ${proof.proofId} and ${pqcAlgorithm} signature.`
    );
  };

  return (
    <section
      aria-label="CryptoSigner zk-SNARK Proof Generator and Audit Sign-Off"
      className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4 shadow-xl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3 min-w-0">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="p-2 rounded-lg bg-purple-500/15 text-purple-400 border border-purple-500/30 shrink-0">
            <Key size={18} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm lg:text-base font-bold text-white font-mono flex flex-wrap items-center gap-2">
              <span>CryptoSigner — zk-SNARK Proof &amp; Audit Sign-Off</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
                GROTH16 / PLONK + PQC
              </span>
            </h3>
            <p className="text-xs text-gray-400 font-mono">
              Generate simulated zero-knowledge compliance proofs and seal governance sign-offs into the immutable WORM ledger.
            </p>
          </div>
        </div>

        <div className="text-[11px] font-mono text-gray-300 bg-gray-950 px-3 py-1.5 rounded-lg border border-gray-800 shrink-0 self-start sm:self-center">
          Signer: <strong className="text-indigo-300">{activePersona?.delegateName || state.role}</strong> ({state.role})
        </div>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs min-w-0">
        <div className="space-y-1 min-w-0">
          <label htmlFor="signer-audit-event" className="text-[11px] text-gray-400 block">
            Audit Timeline Governance Action
          </label>
          <select
            id="signer-audit-event"
            value={selectedActionId}
            onChange={(e) => {
              setSelectedActionId(e.target.value);
              setActiveProof(null);
              setCommitSuccessMsg(null);
            }}
            className="w-full min-w-0 truncate bg-gray-950 border border-gray-800 text-gray-200 rounded-lg px-2.5 py-2 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {SIGNABLE_AUDIT_ACTIONS.map(action => (
              <option key={action.eventId} value={action.eventId}>
                {action.eventId} — {action.title}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1 min-w-0">
          <label htmlFor="signer-zk-circuit" className="text-[11px] text-gray-400 block">
            zk-SNARK Circuit Architecture
          </label>
          <select
            id="signer-zk-circuit"
            value={circuit}
            onChange={(e) => {
              setCircuit(e.target.value as ZkCircuitId);
              setActiveProof(null);
            }}
            className="w-full min-w-0 truncate bg-gray-950 border border-gray-800 text-gray-200 rounded-lg px-2.5 py-2 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="groth16-gien-audit-v2">Groth16 (BN254) — Audit Sign-Off v2</option>
            <option value="plonk-cfe-compliance-v1">PLONK (BLS12-381) — CFE Compliance v1</option>
          </select>
        </div>

        <div className="space-y-1 min-w-0">
          <label htmlFor="signer-pqc-alg" className="text-[11px] text-gray-400 block">
            PQC Ledger Signing Algorithm
          </label>
          <select
            id="signer-pqc-alg"
            value={pqcAlgorithm}
            onChange={(e) => setPqcAlgorithm(e.target.value as PqcSigningAlgorithm)}
            className="w-full min-w-0 truncate bg-gray-950 border border-gray-800 text-gray-200 rounded-lg px-2.5 py-2 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="ML-DSA-65">ML-DSA-65 (NIST FIPS 204 Cat 3)</option>
            <option value="ML-DSA-87">ML-DSA-87 (NIST FIPS 204 Cat 5)</option>
            <option value="SLH-DSA-SHA2-128s">SLH-DSA-SHA2-128s (NIST FIPS 205)</option>
          </select>
        </div>
      </div>

      {/* Optional Custom Attestation Note */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end font-mono text-xs">
        <div className="flex-1 space-y-1">
          <label htmlFor="signer-custom-note" className="text-[11px] text-gray-400 block">
            Custom Sign-Off Attestation Title (Optional override)
          </label>
          <input
            id="signer-custom-note"
            type="text"
            value={customActionTitle}
            onChange={(e) => setCustomActionTitle(e.target.value)}
            placeholder={selectedTemplate.title}
            className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleGenerateProof}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold transition-colors"
          >
            <Binary size={14} />
            <span>Generate zk-SNARK Proof</span>
          </button>

          <button
            type="button"
            onClick={handleCommitSignOff}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors"
          >
            <Lock size={14} />
            <span>Sign &amp; Commit to WORM Ledger</span>
          </button>
        </div>
      </div>

      {/* Simulated zk-SNARK Proof Display */}
      {activeProof && (
        <div className="p-4 rounded-xl bg-gray-950 border border-purple-500/40 font-mono text-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 pb-2">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-purple-400" />
              <span className="font-bold text-white">{activeProof.proofId}</span>
              <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 text-[10px]">
                {activeProof.protocol}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-400 text-[11px]">Prover Time: {activeProof.verificationTimeMs}ms</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1">
                <CheckCircle2 size={11} />
                PROOF VERIFIED
              </span>
              {onInspectProof && (
                <button
                  type="button"
                  onClick={() => onInspectProof(JSON.stringify(activeProof, null, 2))}
                  className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold transition-colors"
                >
                  Inspect in Side-Panel
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
            <div>
              <span className="text-gray-400 block mb-1">Proof Hash (SHA3-256 Commitment):</span>
              <div className="bg-black p-2 rounded border border-gray-800 text-emerald-400 break-all">
                {activeProof.proofHash}
              </div>
            </div>
            <div>
              <span className="text-gray-400 block mb-1">Public Signals [event, role, vk, invariant_ok]:</span>
              <div className="bg-black p-2 rounded border border-gray-800 text-cyan-300 break-all">
                [{activeProof.publicSignals.map((s, i) => (i < 3 ? s.slice(0, 14) + '..' : s)).join(', ')}]
              </div>
            </div>
          </div>

          <div className="bg-black p-2.5 rounded border border-gray-800 text-[10px] text-gray-300 overflow-x-auto">
            <div>pi_a: [{activeProof.pi_a[0].slice(0, 22)}..., {activeProof.pi_a[1].slice(0, 22)}...]</div>
            <div>pi_b[0]: [{activeProof.pi_b[0][0].slice(0, 18)}..., {activeProof.pi_b[0][1].slice(0, 18)}...]</div>
            <div>pi_c: [{activeProof.pi_c[0].slice(0, 22)}..., {activeProof.pi_c[1].slice(0, 22)}...]</div>
          </div>
        </div>
      )}

      {commitSuccessMsg && (
        <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/40 text-xs font-mono text-emerald-300 flex items-center gap-2">
          <ShieldCheck size={15} className="text-emerald-400 shrink-0" />
          <span>{commitSuccessMsg}</span>
        </div>
      )}
    </section>
  );
};
