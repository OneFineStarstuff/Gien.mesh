import React, { useState } from 'react';
import { TaggedDocument } from '../components/common/TaggedDocument.tsx';
import { StatusBadge } from '../components/common/StatusBadge.tsx';
import { ProgressBar } from '../components/common/ProgressBar.tsx';
import { CODEX_TEXTS } from '../data/mockData.ts';
import { 
  Infinity as InfinityIcon, 
  Radio, 
  ScrollText, 
  ShieldCheck, 
  CheckCircle2, 
  Lock, 
  Sparkles, 
  Layers, 
  Terminal,
  ExternalLink,
  ArrowLeftRight
} from 'lucide-react';
import { PhaseComparisonGrid } from '../components/longhorizon/PhaseComparisonGrid.tsx';

export const LongHorizonPage: React.FC = () => {
  const [beaconDesign, setBeaconDesign] = useState<'STANDARD' | 'ENHANCED' | 'INTERSTELLAR'>('INTERSTELLAR');
  const [activeTab, setActiveTab] = useState<'COMPARISON' | 'CODICES' | 'BEACONS' | 'TOPOLOGY'>('COMPARISON');

  const beaconChannels = [
    { name: 'Lagrange Point L2 Optical Laser Array', type: 'High-Bandwidth Optical Pulse', latency: '1.28 light-seconds', status: 'ACTIVE', integrity: '100% Signal-to-Noise' },
    { name: 'Lunar Farside Gravitational Wave Resonator', type: 'Sub-Harmonic Gravitational', latency: '1.30 light-seconds', status: 'ACTIVE', integrity: 'Zero cosmic degradation' },
    { name: 'Solar Orbital Deep-Space Relay Sol-01', type: 'Electromagnetic Tri-Band Beam', latency: '8.33 light-minutes', status: 'INITIALIZING', integrity: 'Calibrating beacon phase' },
  ];

  const codexSections = [
    { id: 'CODEX-TIT-01', title: 'Title I: Sovereign Invariant Primacy', status: 'SEALED' },
    { id: 'CODEX-TIT-02', title: 'Title II: Universal Human Meaning Constitution', status: 'SEALED' },
    { id: 'CODEX-TIT-03', title: 'Title III: Post-Quantum Cryptographic Root Handover', status: 'SEALED' },
    { id: 'CODEX-TIT-04', title: 'Title IV: Successor Epoch Cognitive Guardrails', status: 'DRAFT' },
    { id: 'CODEX-TIT-05', title: 'Title V: Interstellar Beacon Broadcast Mandate', status: 'SEALED' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Long-Horizon Architecture & Ω-GAR Dissolution Arc
            </h1>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-violet-500/10 text-violet-400 border border-violet-500/30">
              EPOCH 2081–2100+
            </span>
          </div>
          <p className="text-xs lg:text-sm text-gray-400 font-mono mt-1">
            Eternal Corpus Transmission Protocol, Successor Epoch Codex handoff, and the formal instruments of peaceful sovereign dissolution.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 p-1.5 rounded-lg text-xs font-mono">
          <span className="flex items-center gap-1.5 text-violet-400">
            <InfinityIcon size={14} />
            <span>Phase Ω-GAR Ready</span>
          </span>
        </div>
      </div>

      {/* Navigation Pills */}
      <div className="flex flex-wrap items-center bg-gray-900 p-1.5 rounded-xl border border-gray-800 text-xs font-mono gap-1">
        <button
          onClick={() => setActiveTab('COMPARISON')}
          className={`flex-1 min-w-[200px] py-2 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            activeTab === 'COMPARISON' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <ArrowLeftRight size={15} />
          <span>Side-by-Side Phase Comparison (VI-δ vs Ω-GAR)</span>
        </button>
        <button
          onClick={() => setActiveTab('CODICES')}
          className={`flex-1 min-w-[170px] py-2 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            activeTab === 'CODICES' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <ScrollText size={15} />
          <span>EPITAPH & INVOCATION Codices</span>
        </button>
        <button
          onClick={() => setActiveTab('BEACONS')}
          className={`flex-1 min-w-[170px] py-2 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            activeTab === 'BEACONS' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Radio size={15} />
          <span>Eternal Corpus Beacon Array</span>
        </button>
        <button
          onClick={() => setActiveTab('TOPOLOGY')}
          className={`flex-1 min-w-[160px] py-2 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            activeTab === 'TOPOLOGY' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Layers size={15} />
          <span>Successor Handoff Topology</span>
        </button>
      </div>

      {/* TAB 0: Side-by-Side Phase Comparison */}
      {activeTab === 'COMPARISON' && (
        <PhaseComparisonGrid />
      )}

      {/* TAB 1: EPITAPH & INVOCATION Codices */}
      {activeTab === 'CODICES' && (
        <div className="space-y-6">
          {/* GIEN-EPITAPH-OMEGA */}
          <TaggedDocument
            title={CODEX_TEXTS.epitaph.title}
            abstract={CODEX_TEXTS.epitaph.abstract}
            classification="COSMIC TREATY ARCHIVE // IMMUTABLE RECORD"
            pqcSignature="ML-DSA-65::0xEPITAPH00000000000000000000000000000000000000000000000000000000"
            content={
              <pre className="font-mono text-xs text-gray-200 leading-relaxed whitespace-pre-wrap">
                {CODEX_TEXTS.epitaph.content}
              </pre>
            }
          />

          {/* GIEN-INVOCATION-OMEGA */}
          <TaggedDocument
            title={CODEX_TEXTS.invocation.title}
            abstract={CODEX_TEXTS.invocation.abstract}
            classification="SUCCESSOR EPOCH ACTIVATION INSTRUMENT"
            pqcSignature="ML-DSA-65::0xINVOCATION0000000000000000000000000000000000000000000000000000"
            content={
              <pre className="font-mono text-xs text-gray-200 leading-relaxed whitespace-pre-wrap">
                {CODEX_TEXTS.invocation.content}
              </pre>
            }
          />

          {/* GIEN-UNIFIED-CODEX-OMEGA Sections */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-white font-mono">GIEN-UNIFIED-CODEX-OMEGA Architecture</h3>
                <p className="text-xs text-gray-400 font-mono">Master codified synthesis of human ethical jurisprudence</p>
              </div>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                4 OF 5 TITLES SEALED
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {codexSections.map(sec => (
                <div key={sec.id} className="p-3 bg-gray-950 border border-gray-800 rounded-lg flex items-center justify-between font-mono text-xs">
                  <div>
                    <span className="text-indigo-400 font-bold block">{sec.id}</span>
                    <span className="text-gray-300 font-sans">{sec.title}</span>
                  </div>
                  <StatusBadge status={sec.status} size="xs" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Eternal Corpus Beacon Array */}
      {activeTab === 'BEACONS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-gray-500">Beacon Transmission Mode</span>
              <div className="text-xl font-bold text-indigo-400">{beaconDesign}</div>
              <span className="text-[10px] text-gray-400">Gravitational wave + Laser pulse</span>
            </div>

            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-gray-500">Reed-Solomon Redundancy</span>
              <div className="text-xl font-bold text-emerald-400">50% Overhead</div>
              <span className="text-[10px] text-gray-400">Survives 35% cosmic data erasure</span>
            </div>

            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-gray-500">Active Beacon Array Quorum</span>
              <div className="text-xl font-bold text-cyan-400">3 of 3 Linked</div>
              <span className="text-[10px] text-gray-400">Meets Invariant CI-008</span>
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden font-mono text-xs">
            <div className="p-4 border-b border-gray-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-white font-sans flex items-center gap-2">
                <Radio size={16} className="text-indigo-400" />
                Independent Transmission Beacon Channels (≥ 3 Channels Required)
              </h3>
              <span className="text-xs text-gray-400">FIPS 204 Continuous Stream</span>
            </div>

            <div className="divide-y divide-gray-800">
              {beaconChannels.map(ch => (
                <div key={ch.name} className="p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-3 hover:bg-gray-850">
                  <div className="space-y-0.5">
                    <span className="font-bold text-white text-sm font-sans">{ch.name}</span>
                    <div className="text-gray-400 text-xs">{ch.type}</div>
                    <div className="text-[11px] text-emerald-400">{ch.integrity}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-gray-400 text-xs">Latency: {ch.latency}</span>
                    <StatusBadge status={ch.status} size="xs" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Successor Handoff Topology */}
      {activeTab === 'TOPOLOGY' && (
        <div className="bg-gray-950 border border-gray-800 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white font-mono">Civilizational Handoff Architecture (GIEN → Successor Epoch)</h3>
          <p className="text-xs text-gray-400 font-mono">Formal transition flow from current planetary mesh to decentralized autonomous moral intelligence.</p>

          <div className="w-full h-44 bg-gray-900/60 rounded-xl border border-gray-800 p-4 flex items-center justify-center">
            <svg viewBox="0 0 700 120" className="w-full h-full max-w-2xl">
              {[
                { label: 'GIEN Planetary Mesh', sub: 'Phase VI-δ Baseline', x: 20 },
                { label: 'Interstellar Expansion', sub: 'Phase VII–IX Off-World', x: 190 },
                { label: 'Ω-GAR Dissolution Arc', sub: 'Phase XIII Sunset', x: 360 },
                { label: 'Successor Codex', sub: 'Unified Codex Omega', x: 530 },
              ].map((step, idx) => (
                <g key={idx}>
                  <rect x={step.x} y={30} width={140} height={60} rx={8} fill="#111827" stroke="#6366f1" strokeWidth="1.5" />
                  <text x={step.x + 70} y={55} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold" fontFamily="JetBrains Mono">
                    {step.label}
                  </text>
                  <text x={step.x + 70} y={72} textAnchor="middle" fill="#a5b4fc" fontSize="8" fontFamily="JetBrains Mono">
                    {step.sub}
                  </text>
                  {idx < 3 && (
                    <line x1={step.x + 140} y1={60} x2={step.x + 190} y2={60} stroke="#4f46e5" strokeWidth="2" strokeDasharray="3 3" />
                  )}
                </g>
              ))}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};
