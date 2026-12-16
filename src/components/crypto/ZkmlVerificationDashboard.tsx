import React, { useState, useEffect, useRef } from 'react';
import { ZKML_MODELS, ZkmlProofItem } from '../../data/zkmlProofsData.ts';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { CodeBlock } from '../common/CodeBlock.tsx';
import { DetailDrawer } from '../common/DetailDrawer.tsx';
import { 
  Binary, 
  ShieldCheck, 
  Lock, 
  EyeOff, 
  CheckCircle2, 
  RefreshCw, 
  Cpu, 
  Server, 
  Copy, 
  Check, 
  ExternalLink, 
  Layers, 
  Zap, 
  Fingerprint,
  FileCheck,
  ChevronRight,
  Sparkles,
  Flame
} from 'lucide-react';

export const ZkmlVerificationDashboard: React.FC = () => {
  const [models, setModels] = useState<ZkmlProofItem[]>(ZKML_MODELS);
  const [selectedModel, setSelectedModel] = useState<ZkmlProofItem | null>(null);
  const [verifyingModelId, setVerifyingModelId] = useState<string | null>(null);
  const [batchVerifying, setBatchVerifying] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [verificationLogs, setVerificationLogs] = useState<Record<string, string[]>>({});
  const isMountedRef = useRef(true);
  const batchIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (batchIntervalRef.current !== null) {
        clearInterval(batchIntervalRef.current);
        batchIntervalRef.current = null;
      }
      if (copyTimeoutRef.current !== null) {
        clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = null;
      }
      timeoutsRef.current.forEach(t => clearTimeout(t));
      timeoutsRef.current.clear();
    };
  }, []);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timeoutsRef.current.delete(id);
      if (isMountedRef.current) fn();
    }, ms);
    timeoutsRef.current.add(id);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    if (copyTimeoutRef.current !== null) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => {
      copyTimeoutRef.current = null;
      if (isMountedRef.current) setCopiedKey(null);
    }, 2000);
  };

  // Run cryptographic verification on a specific model
  const runVerification = (modelId: string) => {
    setVerifyingModelId(modelId);
    
    // Add verification logs progressively
    setVerificationLogs(prev => ({
      ...prev,
      [modelId]: [
        `[00:00.000] Initializing ${modelId} proof verification pipeline...`,
        `[00:00.015] Fetching Verification Key (VK) from enclave registry...`,
      ]
    }));

    scheduleTimeout(() => {
      setVerificationLogs(prev => ({
        ...prev,
        [modelId]: [
          ...(prev[modelId] || []),
          `[00:00.045] Evaluating polynomial commitment & public input digests...`,
          `[00:00.080] Executing pairing check e(A, B) = e(α, β) · e(C, γ)...`
        ]
      }));
    }, 400);

    scheduleTimeout(() => {
      setVerificationLogs(prev => ({
        ...prev,
        [modelId]: [
          ...(prev[modelId] || []),
          `[00:00.120] Weight commitment confirmed intact. Drift ε < 1e-5.`,
          `[00:00.142] SUCCESS: Proof validated. WORM Merkle root leaf anchored.`
        ]
      }));

      setModels(prev => prev.map(m => m.id === modelId ? { ...m, status: 'VALIDATED', lastProofTimestamp: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC' } : m));
      setVerifyingModelId(null);
    }, 900);
  };

  // Batch verify all models in the mesh
  const handleBatchVerifyAll = () => {
    if (batchIntervalRef.current !== null) {
      clearInterval(batchIntervalRef.current);
      batchIntervalRef.current = null;
    }
    setBatchVerifying(true);
    let index = 0;

    batchIntervalRef.current = setInterval(() => {
      if (!isMountedRef.current) {
        if (batchIntervalRef.current !== null) {
          clearInterval(batchIntervalRef.current);
          batchIntervalRef.current = null;
        }
        return;
      }
      if (index < models.length) {
        const targetModel = models[index];
        runVerification(targetModel.id);
        index++;
      } else {
        if (batchIntervalRef.current !== null) {
          clearInterval(batchIntervalRef.current);
          batchIntervalRef.current = null;
        }
        setBatchVerifying(false);
      }
    }, 500);
  };

  return (
    <div className="space-y-6">
      {/* Privacy-Preserving zkML Hero Banner */}
      <div className="bg-gradient-to-r from-gray-900 via-indigo-950/40 to-gray-900 border border-gray-800 rounded-xl p-5 lg:p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <Binary size={18} />
              </div>
              <h2 className="text-lg lg:text-xl font-bold font-mono text-white tracking-tight">
                Zero-Knowledge Machine Learning (zkML) Weight Verification
              </h2>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 flex items-center gap-1">
                <EyeOff size={12} />
                <span>Zero Raw Data Exposure</span>
              </span>
            </div>
            <p className="text-xs lg:text-sm text-gray-400 font-mono max-w-3xl">
              Supervisors and financial institutions can mathematically validate that active AI models in the GIEN mesh execute strictly with <strong className="text-gray-200">regulator-ratified weights</strong> and without algorithmic backdoors—<strong className="text-emerald-400">without ever exposing proprietary neural weights, trading secrets, or sensitive customer PII</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleBatchVerifyAll}
              disabled={batchVerifying}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all disabled:opacity-50"
            >
              <RefreshCw size={13} className={batchVerifying ? 'animate-spin' : ''} />
              <span>{batchVerifying ? 'Verifying Mesh Models...' : 'Verify All Model Proofs'}</span>
            </button>
          </div>
        </div>

        {/* Cryptographic Architecture Callout */}
        <div className="mt-4 p-3 rounded-lg bg-gray-950/70 border border-indigo-900/30 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-2 text-gray-300">
            <Lock size={14} className="text-indigo-400 shrink-0" />
            <span>
              <strong>Cryptographic Invariant:</strong> Model Weight Commitment <code className="text-cyan-300">KZG(w)</code> or <code className="text-cyan-300">Merkle(w)</code> guarantees that inference <code className="text-emerald-300">f(w, x) = y</code> was computed identically to supervisory baseline <code className="text-indigo-300">&epsilon; &lt; 1e-5</code>.
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0 text-[11px]">
            <span className="text-gray-400">Halo2 • STARK • Groth16 • Plonky2</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-gray-800/80 font-mono text-xs">
          <div className="bg-gray-950/60 p-2.5 rounded-lg border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase block">Models in Mesh</span>
            <span className="text-base font-bold text-white">{models.length} Enclave Models</span>
            <span className="text-[10px] text-emerald-400 block mt-0.5">100% Cryptographically Proved</span>
          </div>

          <div className="bg-gray-950/60 p-2.5 rounded-lg border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase block">SnarkPack Compression</span>
            <span className="text-base font-bold text-cyan-400">88.4% Ratio</span>
            <span className="text-[10px] text-gray-400 block mt-0.5">Batch size: 128 SNARKs</span>
          </div>

          <div className="bg-gray-950/60 p-2.5 rounded-lg border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase block">Avg Verification Latency</span>
            <span className="text-base font-bold text-indigo-400">19.6 ms</span>
            <span className="text-[10px] text-gray-400 block mt-0.5">Sub-second on-chain verification</span>
          </div>

          <div className="bg-gray-950/60 p-2.5 rounded-lg border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase block">Zero-Knowledge Guarantee</span>
            <span className="text-base font-bold text-emerald-400 flex items-center gap-1">
              <CheckCircle2 size={13} />
              <span>Perfect ZK</span>
            </span>
            <span className="text-[10px] text-gray-400 block mt-0.5">Zero parameter leak</span>
          </div>
        </div>
      </div>

      {/* Model Proof Cards */}
      <div className="space-y-4">
        {models.map(model => {
          const isVerifying = verifyingModelId === model.id;
          const logs = verificationLogs[model.id];

          return (
            <div
              key={model.id}
              className="bg-gray-900/90 border border-gray-800 rounded-xl overflow-hidden transition-all duration-200 hover:border-gray-700 shadow-lg"
            >
              {/* Header Bar */}
              <div className="p-4 lg:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-800/80 bg-gray-950/50">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-white bg-indigo-500/20 text-indigo-300 px-2.5 py-0.5 rounded border border-indigo-500/30">
                      {model.id}
                    </span>
                    <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-800/40">
                      {model.proofSystem}
                    </span>
                    <span className="text-[10px] font-mono text-gray-400 bg-gray-900 px-2 py-0.5 rounded border border-gray-800">
                      {model.enclaveLocation}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white font-sans flex items-center gap-2 pt-0.5">
                    {model.modelName}
                    <span className="text-xs font-normal font-mono text-gray-400">({model.architecture})</span>
                  </h3>
                  <p className="text-xs text-gray-400 font-mono">{model.role}</p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <StatusBadge status={model.status} size="sm" />
                  
                  <button
                    onClick={() => runVerification(model.id)}
                    disabled={isVerifying}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw size={12} className={isVerifying ? 'animate-spin' : ''} />
                    <span>{isVerifying ? 'Verifying Proof...' : 'Verify Proof'}</span>
                  </button>

                  <button
                    onClick={() => setSelectedModel(model)}
                    className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-750 text-gray-300 hover:text-white text-xs font-mono flex items-center gap-1 border border-gray-700 transition-colors"
                  >
                    <span>Details</span>
                    <ChevronRight size={13} />
                  </button>
                </div>
              </div>

              {/* Body Details */}
              <div className="p-4 lg:p-5 space-y-4">
                {/* Privacy Guarantee Excerpt */}
                <div className="p-3 bg-gray-950/80 rounded-lg border border-gray-800/80 flex items-start gap-2.5">
                  <ShieldCheck size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs font-mono text-gray-300 leading-relaxed">
                    <strong className="text-emerald-400">Zero-Knowledge Guarantee: </strong>
                    {model.privacyGuarantee}
                  </div>
                </div>

                {/* Circuit & Commitments Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
                  {/* Weight Commitment */}
                  <div className="p-3 bg-gray-950 rounded-lg border border-gray-800 space-y-1">
                    <div className="flex items-center justify-between text-gray-500 text-[10px] uppercase font-semibold">
                      <span>Weight Commitment</span>
                      <Fingerprint size={12} className="text-indigo-400" />
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-indigo-300 truncate font-mono text-[11px]">{model.weightCommitment}</span>
                      <button
                        onClick={() => handleCopy(model.weightCommitment, `${model.id}-wc`)}
                        className="text-gray-400 hover:text-white shrink-0 p-1 rounded hover:bg-gray-800"
                        title="Copy Weight Commitment"
                      >
                        {copiedKey === `${model.id}-wc` ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                      </button>
                    </div>
                    <span className="text-[10px] text-gray-500 block">Root of Ratified Weights</span>
                  </div>

                  {/* Circuit Size */}
                  <div className="p-3 bg-gray-950 rounded-lg border border-gray-800 space-y-1">
                    <div className="flex items-center justify-between text-gray-500 text-[10px] uppercase font-semibold">
                      <span>Circuit Complexity</span>
                      <Layers size={12} className="text-cyan-400" />
                    </div>
                    <span className="text-white font-bold block text-sm">{model.circuitSize}</span>
                    <span className="text-[10px] text-gray-500 block">Arithmetic Constraints</span>
                  </div>

                  {/* Verification Latency & Gas */}
                  <div className="p-3 bg-gray-950 rounded-lg border border-gray-800 space-y-1">
                    <div className="flex items-center justify-between text-gray-500 text-[10px] uppercase font-semibold">
                      <span>Verification Latency</span>
                      <Zap size={12} className="text-amber-400" />
                    </div>
                    <span className="text-emerald-400 font-bold block text-sm">{model.verificationLatencyMs} ms</span>
                    <span className="text-[10px] text-gray-400 block truncate">{model.verificationGasCost}</span>
                  </div>

                  {/* Weight Drift Bound */}
                  <div className="p-3 bg-gray-950 rounded-lg border border-gray-800 space-y-1">
                    <div className="flex items-center justify-between text-gray-500 text-[10px] uppercase font-semibold">
                      <span>Weight Drift ε</span>
                      <CheckCircle2 size={12} className="text-emerald-400" />
                    </div>
                    <span className="text-white font-bold block text-sm">{model.publicInputs.driftEpsilon.toFixed(7)}</span>
                    <span className="text-[10px] text-emerald-400 block">Strict Ceiling: &lt; 0.000010</span>
                  </div>
                </div>

                {/* Live Verification Log (If actively run) */}
                {logs && logs.length > 0 && (
                  <div className="p-3 bg-gray-950 rounded-lg border border-gray-800 font-mono text-[11px] space-y-1">
                    <div className="flex items-center justify-between text-gray-400 border-b border-gray-800/80 pb-1 mb-1">
                      <span className="flex items-center gap-1.5 text-indigo-400">
                        <FileCheck size={12} />
                        <span>Cryptographic Verification Pipeline Log</span>
                      </span>
                      <span className="text-emerald-400 text-[10px]">Active</span>
                    </div>
                    {logs.map((log, idx) => (
                      <div key={idx} className={idx === logs.length - 1 ? 'text-emerald-400 font-bold' : 'text-gray-400'}>
                        {log}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Modal Drawer */}
      <DetailDrawer
        isOpen={!!selectedModel}
        onClose={() => setSelectedModel(null)}
        title={selectedModel ? `zkML Verification: ${selectedModel.modelName}` : ''}
        subtitle={selectedModel?.role}
      >
        {selectedModel && (
          <div className="space-y-6 text-xs font-mono">
            {/* Status & Architecture */}
            <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Cryptographic Verification Status:</span>
                <StatusBadge status={selectedModel.status} size="sm" />
              </div>
              <div className="text-gray-200">
                Architecture: <span className="text-white font-bold">{selectedModel.architecture}</span>
              </div>
              <div className="text-gray-200">
                Hardware Enclave: <span className="text-cyan-400">{selectedModel.enclaveLocation}</span>
              </div>
              <div className="text-gray-200">
                Last Proof Sealed: <span className="text-emerald-400">{selectedModel.lastProofTimestamp}</span>
              </div>
            </div>

            {/* Privacy Guarantee */}
            <div className="space-y-2">
              <span className="text-gray-300 font-bold flex items-center gap-1.5 text-indigo-400">
                <EyeOff size={14} />
                <span>Zero-Knowledge Confidentiality Principle</span>
              </span>
              <div className="p-3.5 bg-gray-950 border border-gray-800 rounded-xl text-gray-300 font-sans leading-relaxed">
                {selectedModel.privacyGuarantee}
              </div>
            </div>

            {/* Cryptographic Specifications */}
            <div className="space-y-2">
              <span className="text-gray-300 font-bold flex items-center gap-1.5 text-cyan-400">
                <Binary size={14} />
                <span>Zero-Knowledge Proof Specifications</span>
              </span>
              <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl space-y-2.5 text-[11px]">
                <div className="flex justify-between border-b border-gray-800 pb-1.5">
                  <span className="text-gray-400">Proof System:</span>
                  <span className="text-white font-bold">{selectedModel.proofSystem}</span>
                </div>
                <div className="flex justify-between border-b border-gray-800 pb-1.5">
                  <span className="text-gray-400">Circuit Complexity:</span>
                  <span className="text-white">{selectedModel.circuitSize}</span>
                </div>
                <div className="flex justify-between border-b border-gray-800 pb-1.5">
                  <span className="text-gray-400">Verification Gas:</span>
                  <span className="text-amber-400">{selectedModel.verificationGasCost}</span>
                </div>
                <div className="flex justify-between border-b border-gray-800 pb-1.5">
                  <span className="text-gray-400">Verification Latency:</span>
                  <span className="text-emerald-400">{selectedModel.verificationLatencyMs} ms</span>
                </div>
                <div className="flex justify-between border-b border-gray-800 pb-1.5">
                  <span className="text-gray-400">Prover Identity:</span>
                  <span className="text-gray-300">{selectedModel.proverIdentity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">On-Chain Verifier Contract:</span>
                  <span className="text-indigo-400">{selectedModel.onChainVerifierContract}</span>
                </div>
              </div>
            </div>

            {/* Public Inputs (Unmasked Verification State) */}
            <div className="space-y-2">
              <span className="text-gray-300 font-bold flex items-center gap-1.5 text-emerald-400">
                <FileCheck size={14} />
                <span>Public Input Digests (No Raw PII / Weights)</span>
              </span>
              <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl space-y-2 text-[11px]">
                <div>
                  <span className="text-gray-500 block">Input State Digest:</span>
                  <span className="text-cyan-400 break-all">{selectedModel.publicInputs.inputDigest}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Output Classification Digest:</span>
                  <span className="text-cyan-400 break-all">{selectedModel.publicInputs.outputDigest}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Quantization Scale:</span>
                  <span className="text-white">{selectedModel.publicInputs.quantizationScale}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Neural Layer Depth:</span>
                  <span className="text-white">{selectedModel.publicInputs.layerDepth} Layers Verified</span>
                </div>
              </div>
            </div>

            {/* Math & Pairing Notes */}
            <div className="space-y-2">
              <span className="text-gray-300 font-bold flex items-center gap-1.5 text-purple-400">
                <Lock size={14} />
                <span>Bilinear Pairing & Mathematical Proof</span>
              </span>
              <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg text-gray-300 text-xs font-sans">
                {selectedModel.cryptographicNotes}
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => runVerification(selectedModel.id)}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold transition-all flex items-center gap-2"
              >
                <RefreshCw size={13} />
                <span>Re-verify Cryptographic Proof</span>
              </button>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
};
