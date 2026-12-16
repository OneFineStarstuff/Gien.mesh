import React, { useState } from 'react';
import { 
  PQC_ALGORITHM_SUITE, 
  AUDIT_LEDGER_BLOCKS, 
  ZK_PROOF_STATS, 
  RTEE_NODES 
} from '../data/mockData.ts';
import { StatusBadge } from '../components/common/StatusBadge.tsx';
import { ProgressBar } from '../components/common/ProgressBar.tsx';
import { ZkmlVerificationDashboard } from '../components/crypto/ZkmlVerificationDashboard.tsx';
import { AuditEvidenceTimeline } from '../components/charts/AuditEvidenceTimeline.tsx';
import { CryptoSigner } from '../components/crypto/CryptoSigner.tsx';
import { PqcWormLogViewer } from '../components/crypto/PqcWormLogViewer.tsx';
import { ProofVerificationPanel } from '../components/crypto/ProofVerificationPanel.tsx';
import { useGovernance } from '../context/GovernanceContext.tsx';
import { 
  Lock, 
  ShieldCheck, 
  Binary, 
  FileCheck, 
  Cpu, 
  CheckCircle2, 
  Layers, 
  RefreshCw, 
  Key, 
  Server,
  ArrowRight
} from 'lucide-react';

export const CryptographicIntegrityPage: React.FC = () => {
  const { pqcLedgerTelemetry } = useGovernance();
  const [sectionTab, setSectionTab] = useState<'PQC_LEDGER' | 'ZK_PIPELINE' | 'TEE_ATTESTATION'>('PQC_LEDGER');
  const [proofPanelOpen, setProofPanelOpen] = useState(false);
  const [prefilledProofJson, setPrefilledProofJson] = useState<string | undefined>(undefined);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Cryptographic Integrity & High-Assurance Enclaves
            </h1>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              NIST FIPS 203/204/205
            </span>
          </div>
          <p className="text-xs lg:text-sm text-gray-400 font-mono mt-1">
            Post-Quantum WORM Merkle-DAG ledgers, zero-knowledge ML proof pipelines, and hardware-rooted remote TEE attestation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="open-proof-verification-panel"
            onClick={() => {
              setPrefilledProofJson(undefined);
              setProofPanelOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold transition-colors shadow-md shadow-indigo-600/20"
          >
            <Binary size={14} />
            <span>Verify zk-SNARK Proof</span>
          </button>

          <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 p-1 rounded-lg text-xs font-mono">
            <span className="flex items-center gap-1.5 px-3 py-1 text-emerald-400">
              <CheckCircle2 size={13} />
              <span>Root Sealed</span>
            </span>
            <span className="text-gray-600">|</span>
            <span className="text-gray-300 px-2">ML-DSA-65 Certified</span>
          </div>
        </div>
      </div>

      {/* Navigation Pills */}
      <div className="flex items-center bg-gray-900 p-1.5 rounded-xl border border-gray-800 text-xs font-mono">
        <button
          onClick={() => setSectionTab('PQC_LEDGER')}
          className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            sectionTab === 'PQC_LEDGER'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Lock size={15} />
          <span>Section A: Post-Quantum WORM Merkle-DAG</span>
        </button>
        <button
          onClick={() => setSectionTab('ZK_PIPELINE')}
          className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            sectionTab === 'ZK_PIPELINE'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Binary size={15} />
          <span>Section B: zkML & SnarkPack Proofs</span>
        </button>
        <button
          onClick={() => setSectionTab('TEE_ATTESTATION')}
          className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            sectionTab === 'TEE_ATTESTATION'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Cpu size={15} />
          <span>Section C: Hardware TEE / vTPM Attestation</span>
        </button>
      </div>

      {/* SECTION A: Post-Quantum WORM Merkle-DAG Audit Ledger */}
      {sectionTab === 'PQC_LEDGER' && (
        <div className="space-y-6">
          {/* Top Ledger Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-xs font-mono text-gray-500">Ledger Integrity</span>
              <div className="text-2xl font-bold font-mono text-emerald-400 flex items-center gap-2">
                {pqcLedgerTelemetry.integrityPct.toFixed(pqcLedgerTelemetry.integrityPct === 100 ? 0 : 2)}% <CheckCircle2 size={18} />
              </div>
              <span className="text-[10px] font-mono text-gray-400">Zero branch divergences</span>
            </div>

            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-xs font-mono text-gray-500">Current Block Height</span>
              <div className="text-2xl font-bold font-mono text-white">#{pqcLedgerTelemetry.blockHeight.toLocaleString()}</div>
              <span className="text-[10px] font-mono text-gray-400">{pqcLedgerTelemetry.txCountLastBlock} Tx in latest block</span>
            </div>

            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-xs font-mono text-gray-500">WORM Regulatory Standard</span>
              <div className="text-2xl font-bold font-mono text-cyan-400">SEC 17a-4</div>
              <span className="text-[10px] font-mono text-gray-400">Write-Once-Read-Many verified</span>
            </div>

            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-xs font-mono text-gray-500">Lattice PQC Primitive</span>
              <div className="text-2xl font-bold font-mono text-indigo-400">ML-DSA-65</div>
              <span className="text-[10px] font-mono text-gray-400">NIST FIPS 204 Standard</span>
            </div>
          </div>

          {/* Current Merkle Root Display */}
          <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl font-mono text-xs space-y-2">
            <div className="flex justify-between items-center text-gray-400 pb-2 border-b border-gray-800">
              <span className="font-bold text-white flex items-center gap-2">
                <Lock size={14} className="text-indigo-400" />
                Current Planetary WORM Merkle Root (Block #{pqcLedgerTelemetry.blockHeight.toLocaleString()})
              </span>
              <span className="text-emerald-400 font-semibold">{pqcLedgerTelemetry.integrityPct.toFixed(2)}% Cryptographic Continuity</span>
            </div>
            <div className="bg-black p-3 rounded border border-gray-800 text-emerald-400 break-all select-all">
              {pqcLedgerTelemetry.merkleRoot}
            </div>
            <div className="flex justify-between text-[11px] text-gray-500">
              <span>Last Seal: {pqcLedgerTelemetry.lastSealUtc}</span>
              <span>PQC Signature: ML-DSA-65::0xa4c891e...f012bc4</span>
            </div>
          </div>

          {/* SVG Merkle-DAG Visualizer */}
          <div className="bg-gray-950 border border-gray-800 rounded-xl p-5">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-sm font-bold text-white font-mono">Merkle-DAG Directed Graph Visualizer</h3>
                <p className="text-xs text-gray-400 font-mono">Sequential block anchoring with PQC lattice signatures</p>
              </div>
              <span className="text-xs font-mono text-indigo-400">5 Recent Blocks</span>
            </div>

            <div className="w-full h-36 bg-gray-900/40 rounded-lg border border-gray-800 overflow-x-auto p-4 flex items-center justify-between gap-4">
              <svg viewBox="0 0 800 120" className="w-full h-full min-w-[600px]">
                {/* Connecting lines between blocks */}
                {[0, 1, 2, 3].map(i => (
                  <g key={`dag-line-${i}`}>
                    <line
                      x1={100 + i * 160}
                      y1={60}
                      x2={100 + (i + 1) * 160}
                      y2={60}
                      stroke="#4f46e5"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />
                    <polygon
                      points={`${100 + (i + 1) * 160 - 10},55 ${100 + (i + 1) * 160},60 ${100 + (i + 1) * 160 - 10},65`}
                      fill="#4f46e5"
                    />
                  </g>
                ))}

                {/* Blocks */}
                {AUDIT_LEDGER_BLOCKS.map((blk, i) => {
                  const x = 100 + i * 160;
                  const isLatest = i === 0;
                  return (
                    <g key={blk.blockNumber}>
                      <rect
                        x={x - 65}
                        y={25}
                        width={130}
                        height={70}
                        rx={8}
                        fill={isLatest ? '#1e1b4b' : '#111827'}
                        stroke={isLatest ? '#6366f1' : '#374151'}
                        strokeWidth={isLatest ? 2 : 1}
                      />
                      <text x={x} y={45} textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="bold" fontFamily="JetBrains Mono">
                        Block #{blk.blockNumber}
                      </text>
                      <text x={x} y={62} textAnchor="middle" fill={isLatest ? '#38bdf8' : '#9ca3af'} fontSize="8.5" fontFamily="JetBrains Mono">
                        {blk.operationType.slice(0, 14)}
                      </text>
                      <text x={x} y={78} textAnchor="middle" fill="#10b981" fontSize="8" fontFamily="JetBrains Mono">
                        ✓ ML-DSA-65
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* D3-Based Interactive Cryptographic Audit Evidence Timeline */}
          <AuditEvidenceTimeline />

          {/* zk-SNARK Proof Generator & Governance Audit Sign-Off */}
          <CryptoSigner
            onInspectProof={(proofJson) => {
              setPrefilledProofJson(proofJson);
              setProofPanelOpen(true);
            }}
          />

          {/* PQC-Compatible WORM Log Viewer & Signed Manifest Exporter */}
          <PqcWormLogViewer />

          {/* PQC Algorithm Suite Status Table */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-gray-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                <ShieldCheck size={16} className="text-indigo-400" />
                NIST Post-Quantum Cryptography Algorithm Suite (FIPS 203, 204, 205)
              </h3>
              <span className="text-xs font-mono text-gray-400">Quantum Security Cat 3–5</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="bg-gray-950/80 text-gray-400 border-b border-gray-800 uppercase text-[10px]">
                    <th className="p-3">Algorithm</th>
                    <th className="p-3">NIST Standard</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Key Size</th>
                    <th className="p-3">Security Level</th>
                    <th className="p-3">Last Rotation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800 text-gray-300">
                  {PQC_ALGORITHM_SUITE.map(item => (
                    <tr key={item.algorithm} className="hover:bg-gray-800/40">
                      <td className="p-3 font-bold text-white">{item.algorithm}</td>
                      <td className="p-3 text-indigo-400">{item.standard}</td>
                      <td className="p-3"><StatusBadge status={item.status} size="xs" /></td>
                      <td className="p-3">{item.keySize}</td>
                      <td className="p-3 text-gray-400">{item.securityCategory}</td>
                      <td className="p-3 text-gray-500">{item.lastRotation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION B: zkML and zk-SNARK/STARK/SnarkPack Proof Pipeline */}
      {sectionTab === 'ZK_PIPELINE' && (
        <div className="space-y-6">
          {/* Proof Pipeline Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-xs font-mono text-gray-500">24h zkML Inferences</span>
              <div className="text-2xl font-bold font-mono text-white">142,850</div>
              <span className="text-[10px] font-mono text-emerald-400">100% verified</span>
            </div>

            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-xs font-mono text-gray-500">Avg Generation Time</span>
              <div className="text-2xl font-bold font-mono text-indigo-400">142 ms</div>
              <span className="text-[10px] font-mono text-gray-400">Accelerated via GPU Enclaves</span>
            </div>

            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-xs font-mono text-gray-500">SnarkPack Aggregation Ratio</span>
              <div className="text-2xl font-bold font-mono text-cyan-400">88.4%</div>
              <span className="text-[10px] font-mono text-gray-400">Batch size: 128 proofs</span>
            </div>

            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-xs font-mono text-gray-500">Proof Pipeline Liveness</span>
              <div className="text-2xl font-bold font-mono text-emerald-400">99.998%</div>
              <span className="text-[10px] font-mono text-gray-400">0 Proof verification failures</span>
            </div>
          </div>

          {/* SVG Proof Flowchart */}
          <div className="bg-gray-950 border border-gray-800 rounded-xl p-5">
            <h3 className="text-sm font-bold text-white font-mono mb-2">zkML Proof Pipeline Architecture</h3>
            <p className="text-xs text-gray-400 font-mono mb-4">Inference Circuit → SnarkPack Aggregator → Smart Contract Verifier → Merkle WORM Leaf</p>

            <div className="w-full h-32 bg-gray-900/50 rounded-lg border border-gray-800 p-2 flex items-center justify-center">
              <svg viewBox="0 0 700 80" className="w-full h-full max-w-2xl">
                {[
                  { label: '1. AI Inference Execution', sub: 'RTEE Model Run', x: 20 },
                  { label: '2. Halo2 / STARK Proof', sub: 'Weights & Parity', x: 200 },
                  { label: '3. SnarkPack Batcher', sub: 'Recursive 128:1', x: 380 },
                  { label: '4. WORM Ledger Anchor', sub: 'ML-DSA-65 Seal', x: 560 },
                ].map((step, idx) => (
                  <g key={idx}>
                    <rect x={step.x} y={15} width={140} height={50} rx={6} fill="#111827" stroke="#4f46e5" strokeWidth="1.5" />
                    <text x={step.x + 70} y={35} textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="bold" fontFamily="JetBrains Mono">
                      {step.label}
                    </text>
                    <text x={step.x + 70} y={50} textAnchor="middle" fill="#a5b4fc" fontSize="8" fontFamily="JetBrains Mono">
                      {step.sub}
                    </text>
                    {idx < 3 && (
                      <line x1={step.x + 140} y1={40} x2={step.x + 200} y2={40} stroke="#6366f1" strokeWidth="2" strokeDasharray="3 3" />
                    )}
                  </g>
                ))}
              </svg>
            </div>
          </div>

          {/* Interactive zkML Model Weights Verification Dashboard */}
          <ZkmlVerificationDashboard />

          {/* Fairness Proofs Matrix */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-white font-mono">Algorithmic Fairness Zero-Knowledge Verification</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl space-y-2 font-mono">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-400">Demographic Parity</span>
                  <StatusBadge status="COMPLIANT" size="xs" />
                </div>
                <div className="text-xl font-bold text-white">12,400 Proofs</div>
                <div className="text-[11px] text-gray-500">Max divergence: 0.8% (Ceiling: ±2.0%)</div>
              </div>

              <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl space-y-2 font-mono">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-400">Equalized Odds</span>
                  <StatusBadge status="COMPLIANT" size="xs" />
                </div>
                <div className="text-xl font-bold text-white">11,800 Proofs</div>
                <div className="text-[11px] text-gray-500">False-positive delta: 0.4%</div>
              </div>

              <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl space-y-2 font-mono">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-400">Counterfactual Fairness</span>
                  <StatusBadge status="COMPLIANT" size="xs" />
                </div>
                <div className="text-xl font-bold text-white">8,900 Proofs</div>
                <div className="text-[11px] text-gray-500">Sensitive attributes invariant verified</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION C: Hardware TEE / TPM / vTPM / RTEE Attestation */}
      {sectionTab === 'TEE_ATTESTATION' && (
        <div className="space-y-6">
          {/* Attestation Health Bars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-2">
              <div className="text-xs font-mono text-gray-500">Attestation Density</div>
              <div className="text-2xl font-bold font-mono text-white">98.4%</div>
              <ProgressBar label="Active Quotes" value={98} threshold={95} subtext="Target: 100% Enclave Verification" />
            </div>

            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-2">
              <div className="text-xs font-mono text-gray-500">Attestation Coherence Score</div>
              <div className="text-2xl font-bold font-mono text-emerald-400">0.994</div>
              <ProgressBar label="PCR Consistency" value={99} color="bg-emerald-500" subtext="No firmware drift detected" />
            </div>

            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-2">
              <div className="text-xs font-mono text-gray-500">GitOps / K8s Zero-Trust</div>
              <div className="text-2xl font-bold font-mono text-cyan-400">ENFORCED</div>
              <div className="text-[11px] font-mono text-gray-400">100% mTLS + SPIFFE signed</div>
            </div>
          </div>

          {/* RTEE Nodes Table */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-gray-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                <Cpu size={16} className="text-indigo-400" />
                Remote Trusted Execution Environment (RTEE) Node Cluster
              </h3>
              <span className="text-xs font-mono text-gray-400">Hardware Root-of-Trust</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="bg-gray-950/80 text-gray-400 border-b border-gray-800 uppercase text-[10px]">
                    <th className="p-3">Node ID</th>
                    <th className="p-3">Hardware Type</th>
                    <th className="p-3">Enclave Platform</th>
                    <th className="p-3">Attestation Status</th>
                    <th className="p-3">PCR Digest Summary</th>
                    <th className="p-3">Firmware</th>
                    <th className="p-3">Last Quote</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800 text-gray-300">
                  {RTEE_NODES.map(node => (
                    <tr key={node.nodeId} className="hover:bg-gray-800/40">
                      <td className="p-3 font-bold text-white">{node.nodeId}</td>
                      <td className="p-3 text-indigo-400">{node.type}</td>
                      <td className="p-3">{node.platform}</td>
                      <td className="p-3"><StatusBadge status={node.attestationStatus} size="xs" /></td>
                      <td className="p-3 text-gray-400">{node.pcrDigest}</td>
                      <td className="p-3">{node.firmwareVersion}</td>
                      <td className="p-3 text-gray-500">{node.lastQuoteTimestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* zk-SNARK Proof Verification Side-Panel */}
      <ProofVerificationPanel
        isOpen={proofPanelOpen}
        onClose={() => setProofPanelOpen(false)}
        initialProofJson={prefilledProofJson}
      />
    </div>
  );
};
