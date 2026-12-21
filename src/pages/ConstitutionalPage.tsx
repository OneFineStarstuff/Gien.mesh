import React, { useState } from 'react';
import { 
  INFINITY_PILLARS, 
  GOVERNANCE_PHASES 
} from '../data/mockData.ts';
import { ALL_CONSTITUTIONAL_INVARIANTS } from '../utils/tlaInvariantSandbox.ts';
import { ConstitutionalInvariantSandbox } from '../components/constitutional/ConstitutionalInvariantSandbox.tsx';
import { TlaFormalVerificationVisualizer } from '../components/constitutional/TlaFormalVerificationVisualizer.tsx';
import { StatusBadge } from '../components/common/StatusBadge.tsx';
import { ProgressBar } from '../components/common/ProgressBar.tsx';
import { CodeBlock } from '../components/common/CodeBlock.tsx';
import { 
  Scale, 
  CheckCircle2, 
  ChevronDown, 
  ChevronUp, 
  Clock, 
  Layers, 
  ScrollText, 
  Search
} from 'lucide-react';

export const ConstitutionalPage: React.FC = () => {
  const [expandedId, setExpandedId] = useState<string | null>('CI-001');
  const [activeTab, setActiveTab] = useState<'INVARIANTS' | 'TREATIES' | 'EPOCHS' | 'PILLARS'>('INVARIANTS');
  const [searchQuery, setSearchQuery] = useState('');

  const allInvariants = ALL_CONSTITUTIONAL_INVARIANTS;

  const filteredInvariants = allInvariants.filter(inv => {
    if (!searchQuery) return true;
    return inv.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
           inv.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           inv.formalStatement.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Constitutional Invariants &amp; Treaty Architecture
            </h1>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              CFE-1.0 &amp; PROTOCOL SGR-028
            </span>
          </div>
          <p className="text-xs lg:text-sm text-gray-400 font-mono mt-1">
            Formal mathematical proof of sovereignty preservation, cryptographic continuity, and long-horizon treaty obligations verified via TLA+ and Apalache.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 p-1 rounded-lg text-xs font-mono">
          <span className="flex items-center gap-1.5 px-3 py-1 text-emerald-400">
            <CheckCircle2 size={13} />
            <span>{allInvariants.length}/{allInvariants.length} Invariants Proved</span>
          </span>
        </div>
      </div>

      {/* Navigation Pills */}
      <div className="flex flex-wrap items-center bg-gray-900 p-1.5 rounded-xl border border-gray-800 text-xs font-mono gap-1">
        <button
          onClick={() => setActiveTab('INVARIANTS')}
          className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            activeTab === 'INVARIANTS' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Scale size={15} />
          <span>Constitutional Invariants (CI-001–24)</span>
        </button>
        <button
          onClick={() => setActiveTab('TREATIES')}
          className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            activeTab === 'TREATIES' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <ScrollText size={15} />
          <span>Treaty Framework Accords</span>
        </button>
        <button
          onClick={() => setActiveTab('EPOCHS')}
          className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            activeTab === 'EPOCHS' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Clock size={15} />
          <span>Governance Epoch Timeline (2026–2100+)</span>
        </button>
        <button
          onClick={() => setActiveTab('PILLARS')}
          className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            activeTab === 'PILLARS' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Layers size={15} />
          <span>Infinity Pillars (I–VII)</span>
        </button>
      </div>

      {/* TAB 1: Constitutional Invariants + TLA+ State Visualizer + Interactive Sandbox */}
      {activeTab === 'INVARIANTS' && (
        <div className="space-y-6">
          <TlaFormalVerificationVisualizer />
          <ConstitutionalInvariantSandbox />

          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 p-4 bg-gray-900 border border-gray-800 rounded-xl">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-gray-400">Formal Verification Engine:</span>
              <span className="text-xs font-mono font-bold text-cyan-400">Apalache v0.44.1 / TLC Model Checker</span>
              <span className="text-gray-600">|</span>
              <span className="text-xs font-mono text-emerald-400 font-bold">0 Counterexamples Found</span>
            </div>

            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search invariants..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-black border border-gray-800 rounded-lg pl-8 pr-3 py-1 text-xs text-white placeholder-gray-400 font-mono w-48"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredInvariants.map(inv => {
              const isExpanded = expandedId === inv.id;
              return (
                <div
                  key={inv.id}
                  className="bg-gray-900/90 border border-gray-800 hover:border-indigo-500/50 rounded-xl overflow-hidden transition-colors"
                >
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : inv.id)}
                    className="p-4 flex items-center justify-between cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-500/30">
                        {inv.code}
                      </span>
                      <h3 className="text-sm font-bold text-white font-sans">{inv.name}</h3>
                      <StatusBadge status={inv.verificationStatus} size="xs" />
                    </div>

                    <div className="flex items-center gap-3 text-xs font-mono text-gray-400">
                      <span className="hidden md:inline text-gray-500">{inv.applicableEpoch}</span>
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-5 border-t border-gray-800/80 bg-gray-950 space-y-4 font-mono text-xs">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block mb-1">
                          Formal Mathematical Statement
                        </span>
                        <p className="text-xs font-sans text-gray-200 leading-relaxed bg-gray-900/60 p-3 rounded-lg border border-gray-800">
                          {inv.formalStatement}
                        </p>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 block mb-1.5">
                          TLA+ Formal Specification Snippet
                        </span>
                        <CodeBlock code={inv.tlaSpecification} language="tla" title={`spec_${inv.code.toLowerCase()}.tla`} />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] pt-1">
                        <div className="p-2.5 bg-gray-900 rounded border border-gray-800">
                          <span className="text-gray-500 block text-[10px]">Model Checker</span>
                          <span className="text-white font-bold">{inv.tlaModelChecker}</span>
                        </div>
                        <div className="p-2.5 bg-gray-900 rounded border border-gray-800">
                          <span className="text-gray-500 block text-[10px]">Proof Hash</span>
                          <span className="text-indigo-400 font-bold truncate block">{inv.proofHash}</span>
                        </div>
                        <div className="p-2.5 bg-gray-900 rounded border border-gray-800">
                          <span className="text-gray-500 block text-[10px]">Last Checked</span>
                          <span className="text-gray-300 font-bold">{inv.lastVerificationTimestamp}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-gray-500 text-[10px] uppercase">Framework Alignment:</span>
                        {inv.regulatoryMappings.map(reg => (
                          <span key={reg} className="px-2 py-0.5 rounded bg-gray-900 text-gray-300 border border-gray-800 text-[10px]">
                            {reg}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Treaty Framework Accords */}
      {activeTab === 'TREATIES' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[
            {
              title: 'CFE-1.0 Constitutional Framework',
              ratification: '2026-01-15',
              signatories: '194 Sovereign Entities',
              desc: 'Foundational planetary treaty codifying the supremacy of formal mathematical invariants over autonomous AI heuristics and speculative sovereign directives.',
              details: ['Invariants CI-001 through CI-024 entrenched', 'Supermajority 67% requirement for amendments', 'WORM Merkle-DAG declared sole source of legal truth']
            },
            {
              title: 'Protocol SGR-028 Binding Accord',
              ratification: '2026-07-01',
              signatories: 'Global Supervisory College & 30 G-SIFIs',
              desc: 'Enforceable regulatory protocol establishing real-time continuous assurance lifecycles, automated forensic packaging, and the 09:00 UTC daily supervisory brief.',
              details: ['Filing SGR-028 certified daily', 'NIST FIPS 204 ML-DSA-65 mandatory signatures', 'Direct execution authority over non-compliant AI models']
            },
            {
              title: 'ICGC / GASO Accords',
              ratification: '2027 Projected',
              signatories: 'Intergovernmental AI Safety Council',
              desc: 'Cross-border intelligence-sharing and mutual recognition of zkML proofs and hardware remote TEE attestations across all continents.',
              details: ['Zero-knowledge validation of foreign models', 'Unified zero-trust supply chain tracking', 'Reciprocal model quarantine enforcement']
            },
            {
              title: 'Interstellar AI Governance Accord & GTF',
              ratification: '2032 Projected (Phase VIII)',
              signatories: 'Planetary Assembly & Orbital Outposts',
              desc: 'Long-horizon treaty establishing latency-tolerant governance for off-world computing clusters, deep-space beacon broadcasts, and Ω-GAR dissolution.',
              details: ['Deep-space optical beacon protocol', 'Omega-Seal immutable archival guarantees', 'Pre-dissolution successor epoch handoff procedures']
            }
          ].map(treaty => (
            <div key={treaty.title} className="p-5 bg-gray-900 border border-gray-800 rounded-xl space-y-3 font-mono">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-white font-sans">{treaty.title}</h3>
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                  RATIFIED
                </span>
              </div>
              <p className="text-xs text-gray-300 font-sans leading-relaxed">{treaty.desc}</p>
              <div className="space-y-1.5 pt-2 border-t border-gray-800 text-xs">
                {treaty.details.map((d, i) => (
                  <div key={i} className="flex items-center gap-2 text-gray-400">
                    <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
                    <span>{d}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: Epoch Timeline */}
      {activeTab === 'EPOCHS' && (
        <div className="space-y-6">
          {/* SVG Epoch Timeline */}
          <div className="bg-gray-950 border border-gray-800 rounded-xl p-5">
            <h3 className="text-sm font-bold text-white font-mono mb-4">
              Governance Epoch Horizons (2026 → 2035 → 2081 → Post-Ω-GAR)
            </h3>
            <div className="w-full h-32 bg-gray-900/50 rounded-lg border border-gray-800 p-2 overflow-x-auto flex items-center justify-between">
              <svg viewBox="0 0 750 80" className="w-full h-full min-w-[650px]">
                {/* Horizontal line */}
                <line x1="40" y1="40" x2="710" y2="40" stroke="#4f46e5" strokeWidth="3" />

                {[
                  { epoch: '2026–2028', phase: 'Phase VI-δ', x: 80, current: true },
                  { epoch: '2028–2032', phase: 'Phase VII', x: 230 },
                  { epoch: '2032–2045', phase: 'Phase VIII–IX', x: 380 },
                  { epoch: '2045–2075', phase: 'Phase X–XII', x: 530 },
                  { epoch: '2081–2100+', phase: 'Phase Ω-GAR', x: 670, omega: true },
                ].map((item, idx) => (
                  <g key={idx}>
                    <circle
                      cx={item.x}
                      cy={40}
                      r={item.current ? 9 : 6}
                      fill={item.current ? '#10b981' : item.omega ? '#8b5cf6' : '#6366f1'}
                      stroke="#030712"
                      strokeWidth="2"
                    />
                    <text x={item.x} y={22} textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="bold" fontFamily="JetBrains Mono">
                      {item.phase}
                    </text>
                    <text x={item.x} y={62} textAnchor="middle" fill="#9ca3af" fontSize="8.5" fontFamily="JetBrains Mono">
                      {item.epoch}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>

          {/* Phase Cards Carousel */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {GOVERNANCE_PHASES.map(ph => (
              <div
                key={ph.code}
                className={`p-4 rounded-xl border flex flex-col justify-between font-mono space-y-3 ${
                  ph.isCurrent
                    ? 'bg-indigo-950/30 border-indigo-500 shadow-lg shadow-indigo-500/10'
                    : 'bg-gray-900 border-gray-800'
                }`}
              >
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-white text-sm">{ph.code}</span>
                    <span className="text-[10px] text-gray-400">{ph.epoch}</span>
                  </div>
                  <h4 className="text-xs font-bold text-indigo-400 font-sans">{ph.name}</h4>
                  <ul className="mt-2.5 space-y-1 text-[11px] text-gray-400 font-sans">
                    {ph.objectives.map((obj, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-indigo-400">•</span>
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="pt-2 border-t border-gray-800 text-[10px] text-gray-500 flex justify-between">
                  <span>{ph.invariantsActive}</span>
                  <span className="text-cyan-400">{ph.pillarStatus}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Infinity Pillars */}
      {activeTab === 'PILLARS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 font-mono">
          {INFINITY_PILLARS.map(pillar => (
            <div key={pillar.pillarNumber} className="p-5 bg-gray-900 border border-gray-800 rounded-xl space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-indigo-400">Pillar 0{pillar.pillarNumber}</span>
                <StatusBadge status={pillar.status} size="xs" />
              </div>
              <h3 className="text-sm font-bold text-white font-sans">{pillar.name}</h3>
              <p className="text-xs text-gray-400 font-sans leading-relaxed">{pillar.description}</p>
              <ProgressBar label="Readiness Score" value={pillar.readinessScore} threshold={85} />
              <div className="pt-2 border-t border-gray-800 text-[10px] text-gray-500">
                Prerequisites: {pillar.activationPrerequisites.join(', ')}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
