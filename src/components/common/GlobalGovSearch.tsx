import React, { useState, useEffect, useRef, useMemo } from 'react';
import Fuse from 'fuse.js';
import { useNavigate } from 'react-router-dom';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  FRAMEWORKS,
  CONTROL_DOMAINS,
  RISK_INDICES_DATA,
  AUTONOMOUS_AGENTS,
  CONSTITUTIONAL_INVARIANTS,
  INFINITY_PILLARS,
  GOVERNANCE_PHASES
} from '../../data/mockData.ts';
import { INITIAL_OSCAL_DEVIATIONS } from '../../utils/oscalScanner.ts';
import {
  fetchRegulatorySearchGrounding,
  SearchGroundingResult,
} from '../../services/googleSearchGrounding.ts';
import {
  Search,
  X,
  Scale,
  Activity,
  ShieldCheck,
  Cpu,
  Lock,
  Terminal,
  ChevronRight,
  CornerDownLeft,
  Filter,
  Sparkles,
  FileClock,
  Globe,
  ExternalLink,
  Loader2,
  BookOpen
} from 'lucide-react';

export type SearchCategory =
  | 'ALL'
  | 'FRAMEWORKS'
  | 'DEVSECOPS_DOCS'
  | 'COMPLIANCE_LOGS'
  | 'RISK_INDICES'
  | 'INVARIANTS'
  | 'CONTROL_DOMAINS'
  | 'AGENTS'
  | 'OSCAL_POLICIES';

export interface SearchItem {
  id: string;
  category: SearchCategory;
  categoryLabel: string;
  code: string;
  title: string;
  description: string;
  citation?: string;
  targetRoute: string;
  badge: string;
  tags: string[];
}

export const GlobalGovSearch: React.FC = () => {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    regulatoryAuditLog,
    stakeholderActivityLog,
  } = useGovernance();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<SearchCategory>('ALL');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [groundingResult, setGroundingResult] = useState<SearchGroundingResult | null>(null);
  const [isGroundingLoading, setIsGroundingLoading] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  // Build the unified corpus including regulatory docs, compliance logs, and risk indices
  const searchCorpus: SearchItem[] = useMemo(() => {
    const items: SearchItem[] = [];

    // Frameworks
    FRAMEWORKS.forEach(fw => {
      items.push({
        id: `fw-${fw.id}`,
        category: 'FRAMEWORKS',
        categoryLabel: 'Regulatory Framework',
        code: fw.shortCode,
        title: `${fw.frameworkName} (${fw.jurisdiction})`,
        description: `Covers ${fw.totalControls} statutory controls. Compliant: ${fw.compliantCount}, Partial: ${fw.partialCount}, Non-Compliant: ${fw.nonCompliantCount}.`,
        citation: fw.category === 'TREATY' ? 'Treaty-Grade Statutory Accord' : 'Statutory Regulatory Framework',
        targetRoute: '/compliance',
        badge: fw.category,
        tags: [fw.jurisdiction, fw.category, 'OSCAL', 'Statutory', 'Compliance']
      });
    });

    // Control Domains
    CONTROL_DOMAINS.forEach(cd => {
      items.push({
        id: `cd-${cd.id}`,
        category: 'CONTROL_DOMAINS',
        categoryLabel: 'Control Domain',
        code: cd.code,
        title: cd.name,
        description: cd.description,
        citation: `Lead Architect: ${cd.leadArchitect} | Score: ${cd.score}/100`,
        targetRoute: '/governance-stacks',
        badge: cd.status,
        tags: ['Control Domain', 'Architecture', cd.status, cd.leadArchitect]
      });
    });

    // Risk Indices
    RISK_INDICES_DATA.forEach(risk => {
      items.push({
        id: `risk-${risk.id}`,
        category: 'RISK_INDICES',
        categoryLabel: 'Systemic Risk Index',
        code: risk.symbol,
        title: `${risk.name} (${risk.symbol})`,
        description: `${risk.description} Current value: ${risk.value} (Ceiling: ${risk.threshold}).`,
        citation: risk.regulatoryMappings.join(', '),
        targetRoute: '/risk-indices',
        badge: risk.status,
        tags: ['Telemetry', risk.symbol, 'FRTB', 'Basel IV', 'DORA', 'Contagion']
      });
    });

    // Constitutional Invariants
    CONSTITUTIONAL_INVARIANTS.forEach(inv => {
      items.push({
        id: `inv-${inv.id}`,
        category: 'INVARIANTS',
        categoryLabel: 'Constitutional Invariant',
        code: inv.code,
        title: `${inv.code}: ${inv.name}`,
        description: inv.formalStatement,
        citation: `TLA+ Model Checker: ${inv.tlaModelChecker} | Proof: ${inv.proofStatus}`,
        targetRoute: '/constitutional',
        badge: inv.verificationStatus,
        tags: ['CFE-1.0', 'TLA+', inv.code, 'Invariant', 'Formal Proof']
      });
    });

    // Autonomous Agents
    AUTONOMOUS_AGENTS.forEach(ag => {
      items.push({
        id: `agent-${ag.id}`,
        category: 'AGENTS',
        categoryLabel: 'Autonomous Agent',
        code: ag.id,
        title: `${ag.id} — ${ag.role}`,
        description: `Cluster: ${ag.cluster} | Drift Delta: Δ_drift = ${ag.driftDelta} | Containment: ${ag.containmentStatus} | Interventions (24h): ${ag.interventions24h}`,
        citation: `Last Attestation: ${ag.lastAttestation}`,
        targetRoute: '/governance-stacks',
        badge: ag.containmentStatus,
        tags: ['Agent', ag.id, ag.cluster, ag.containmentStatus]
      });
    });

    // OSCAL Policies & Deviations
    INITIAL_OSCAL_DEVIATIONS.forEach(dev => {
      items.push({
        id: `dev-${dev.id}`,
        category: 'OSCAL_POLICIES',
        categoryLabel: 'OSCAL Control & Policy',
        code: dev.controlId,
        title: `${dev.controlId}: ${dev.title}`,
        description: dev.deviationSummary,
        citation: `${dev.framework} | OPA-Rego Action: ${dev.remediationActionName}`,
        targetRoute: '/compliance',
        badge: dev.severity,
        tags: ['OSCAL', '1.1.2', 'OPA', 'Rego', dev.controlId, dev.severity]
      });
    });

    // Compliance & Regulatory Audit Logs
    regulatoryAuditLog.forEach(ev => {
      items.push({
        id: `reglog-${ev.id}`,
        category: 'COMPLIANCE_LOGS',
        categoryLabel: 'Compliance Audit Log',
        code: ev.action,
        title: `${ev.target} — ${ev.action}`,
        description: ev.summary,
        citation: `${ev.delegateName} (${ev.institutionCode}) | ${ev.timestamp} | ${ev.merkleDigest.slice(0, 18)}...`,
        targetRoute: '/compliance',
        badge: ev.outcome,
        tags: ['Audit Log', 'Compliance', ev.source, ev.action, ev.target, ev.actorRole]
      });
    });

    // Stakeholder Activity Audit Logs
    stakeholderActivityLog.forEach(act => {
      items.push({
        id: `stlog-${act.id}`,
        category: 'COMPLIANCE_LOGS',
        categoryLabel: 'Stakeholder Audit Trail',
        code: act.action,
        title: `${act.delegateName} (${act.institutionCode}) — ${act.action}`,
        description: act.details,
        citation: `Role: ${act.role} | ${act.timestamp} | PQC: ${act.pqcAttestationDigest.slice(0, 18)}...`,
        targetRoute: '/dashboard',
        badge: act.role,
        tags: ['Stakeholder', 'Audit Log', act.action, act.delegateName, act.institutionCode]
      });
    });

    // Long Horizon Pillars & Phases
    INFINITY_PILLARS.forEach(p => {
      items.push({
        id: `pil-${p.pillarNumber}`,
        category: 'INVARIANTS',
        categoryLabel: 'Infinity Pillar',
        code: `Pillar ${p.pillarNumber}`,
        title: `Infinity Pillar ${p.pillarNumber}: ${p.name}`,
        description: p.description,
        citation: `Readiness Score: ${p.readinessScore}%`,
        targetRoute: '/long-horizon',
        badge: p.status,
        tags: ['Pillar', 'Infinity', 'Long Horizon', 'CFE-1.0']
      });
    });

    GOVERNANCE_PHASES.forEach(ph => {
      items.push({
        id: `phase-${ph.code}`,
        category: 'FRAMEWORKS',
        categoryLabel: 'Governance Phase',
        code: ph.code,
        title: `Phase ${ph.code}: ${ph.name}`,
        description: `Epoch: ${ph.epoch}. Objectives: ${ph.objectives.join('; ')}`,
        citation: `Active Invariants: ${ph.invariantsActive}`,
        targetRoute: '/long-horizon',
        badge: ph.isCurrent ? 'CURRENT' : 'FUTURE',
        tags: ['Phase', ph.code, ph.epoch, 'Dissolution Arc', 'Ω-GAR']
      });
    });

    // DevSecOps & Platform Architecture Documentation
    const devSecOpsDocs = [
      {
        id: 'doc-sentinel-v24',
        code: 'SENTINEL-2.4',
        title: 'Sentinel v2.4 DevSecOps Pipeline & vkFMv3 Key Rotation Runbook',
        description: 'CI/CD evidence-gated release pipeline automating zkML verification key rotation (vkFMv2 → vkFMv3), drift gates (Δ_drift < 0.050), and signed SLSA provenance.',
        citation: 'DevSecOps Spec §4.2 • NIST SP 800-218A SSDF',
        targetRoute: '/governance-stacks',
        badge: 'RUNBOOK',
        tags: ['DevSecOps', 'Sentinel', 'CI/CD', 'SSDF', 'vkFMv3']
      },
      {
        id: 'doc-ztai-02',
        code: 'GIEN-ZTAI-02',
        title: 'Zero-Trust AI-Interface (GIEN-ZTAI-02) Enclave Remediation Playbook',
        description: 'Hardware microcode isolation hardening for AMD SEV-SNP and Intel TDX confidential compute enclaves across 1,024 planetary RTEE clusters.',
        citation: 'SecOps Bulletin ZTAI-02 • CVE-GIEN-2026-02',
        targetRoute: '/cryptographic-integrity',
        badge: 'SECURITY',
        tags: ['DevSecOps', 'TEE', 'SEV-SNP', 'Zero-Trust', 'RTEE']
      },
      {
        id: 'doc-oscal-rego',
        code: 'OSCAL-REGO',
        title: 'OSCAL 1.1.2 & OPA-Rego Automated Policy Gate Architecture',
        description: 'Compliance-as-code pipeline validating OSCAL 1.1.2 assessment-results and SSP artifacts against deterministic OPA-Rego supervisory policies.',
        citation: 'OSCAL v1.1.2 • Protocol SGR-028 Gatekeeper',
        targetRoute: '/compliance',
        badge: 'POLICY-AS-CODE',
        tags: ['DevSecOps', 'OSCAL', 'OPA-Rego', 'SSP', 'Compliance']
      },
      {
        id: 'doc-mldsa-worm',
        code: 'FIPS-204-WORM',
        title: 'ML-DSA-65 Post-Quantum WORM Merkle-DAG Ledger Architecture',
        description: 'Append-only cryptographic evidence anchoring using NIST FIPS 204 ML-DSA-65 lattice signatures and verifiable Merkle inclusion proofs.',
        citation: 'NIST FIPS 204 • WORM Block #1849204',
        targetRoute: '/cryptographic-integrity',
        badge: 'CRYPTO',
        tags: ['DevSecOps', 'PQC', 'ML-DSA-65', 'Merkle-DAG', 'WORM']
      },
      {
        id: 'doc-digital-twin',
        code: 'TWIN-REPLAY',
        title: 'Supervisory Digital Twin Panels 13–15 Deterministic Replay Guide',
        description: 'Deterministic counterfactual shock simulation and DRILL-042 through DRILL-045 liquidity contagion replay verification protocol.',
        citation: 'Digital Twin Spec v3.0 • DRILL-042–045',
        targetRoute: '/digital-twin',
        badge: 'SIMULATION',
        tags: ['DevSecOps', 'Digital Twin', 'Contagion', 'Stress Drill']
      },
      {
        id: 'doc-omega-gar',
        code: 'OMEGA-GAR',
        title: 'Ω-GAR Dissolution Arc & Eternal Corpus Beacon Protocol',
        description: 'Multi-epoch treaty-mandated sovereign dissolution sequence and deep-space tri-channel Eternal Corpus transmission verification.',
        citation: 'CFE-1.0 Charter §Ω-GAR • Epoch 2081–2100+',
        targetRoute: '/scenario-planner',
        badge: 'TREATY-DOC',
        tags: ['DevSecOps', 'Ω-GAR', 'Dissolution', 'Eternal Corpus', 'TLA+']
      }
    ];

    devSecOpsDocs.forEach(doc => {
      items.push({
        id: doc.id,
        category: 'DEVSECOPS_DOCS',
        categoryLabel: 'DevSecOps Doc',
        code: doc.code,
        title: doc.title,
        description: doc.description,
        citation: doc.citation,
        targetRoute: doc.targetRoute,
        badge: doc.badge,
        tags: doc.tags,
      });
    });

    return items;
  }, [regulatoryAuditLog, stakeholderActivityLog]);

  // Initialize Fuse.js instance
  const fuse = useMemo(() => {
    return new Fuse(searchCorpus, {
      keys: [
        { name: 'title', weight: 0.35 },
        { name: 'code', weight: 0.25 },
        { name: 'description', weight: 0.20 },
        { name: 'tags', weight: 0.10 },
        { name: 'citation', weight: 0.10 }
      ],
      threshold: 0.38,
      ignoreLocation: true,
      includeScore: true,
      minMatchCharLength: 2
    });
  }, [searchCorpus]);

  // Filter & Search Logic
  const filteredResults: SearchItem[] = useMemo(() => {
    let list: SearchItem[] = [];

    if (!query.trim()) {
      list = searchCorpus;
    } else {
      const results = fuse.search(query.trim());
      list = results.map(r => r.item);
    }

    if (selectedCategory !== 'ALL') {
      list = list.filter(item => item.category === selectedCategory);
    }

    return list.slice(0, 30);
  }, [query, selectedCategory, fuse, searchCorpus]);

  useEffect(() => {
    if (commandPaletteOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
    }
  }, [commandPaletteOpen]);

  const close = () => {
    setCommandPaletteOpen(false);
  };

  const handleSelect = (item: SearchItem) => {
    navigate(item.targetRoute);
    close();
  };

  const handleRunSearchGrounding = async (overrideTopic?: string) => {
    setIsGroundingLoading(true);
    try {
      const q = (overrideTopic ?? query).trim();
      const topic = q
        ? `${q} DevSecOps EU AI Act DORA compliance regulatory governance`
        : 'DevSecOps NIST SP 800-218A EU AI Act compliance DORA digital operational resilience 2026';
      const result = await fetchRegulatorySearchGrounding(topic);
      setGroundingResult(result);
    } finally {
      setIsGroundingLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % (filteredResults.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + (filteredResults.length || 1)) % (filteredResults.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredResults[selectedIndex]) {
        handleSelect(filteredResults[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      close();
    }
  };

  if (!commandPaletteOpen) return null;

  const categories: { id: SearchCategory; label: string }[] = [
    { id: 'ALL', label: 'All Entities' },
    { id: 'DEVSECOPS_DOCS', label: 'DevSecOps Docs' },
    { id: 'FRAMEWORKS', label: 'Regulatory Frameworks' },
    { id: 'COMPLIANCE_LOGS', label: 'Compliance Logs' },
    { id: 'RISK_INDICES', label: 'Risk Indices' },
    { id: 'CONTROL_DOMAINS', label: 'Control Domains' },
    { id: 'OSCAL_POLICIES', label: 'OSCAL & Rego' },
    { id: 'INVARIANTS', label: 'CFE Invariants' },
    { id: 'AGENTS', label: 'Autonomous Agents' }
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto p-3 sm:p-6 md:p-16 flex items-start justify-center">
      {/* Backdrop */}
      <div
        onClick={close}
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity"
      />

      {/* Main Search Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Global Governance Search"
        className="relative w-full max-w-4xl bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden font-sans z-10 flex flex-col max-h-[85vh]"
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-gray-800 bg-gray-900/90 gap-3">
          <Search size={18} className="text-indigo-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            aria-label="Search regulatory frameworks, compliance logs, and risk indices"
            placeholder="Search regulatory frameworks, compliance logs, risk indices, or run live Search Grounding..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            className="w-full bg-transparent text-white placeholder-gray-500 focus:outline-none text-sm font-mono"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="text-gray-400 hover:text-white p-1"
            >
              <X size={14} />
            </button>
          )}
          <button
            type="button"
            data-testid="global-search-grounding-btn"
            onClick={() => handleRunSearchGrounding()}
            disabled={isGroundingLoading}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-[11px] font-mono font-semibold shrink-0 transition-colors disabled:opacity-60"
            title="Fetch live DevSecOps & regulatory Search Grounding intelligence"
          >
            {isGroundingLoading ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Globe size={12} />
            )}
            <span>{isGroundingLoading ? 'Grounding...' : 'Search Grounding'}</span>
          </button>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] text-gray-400 bg-gray-800 border border-gray-700 rounded font-mono">
            ESC
          </kbd>
        </div>

        {/* Category Pills Bar */}
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-gray-800/80 bg-gray-950 overflow-x-auto text-xs font-mono">
          <Filter size={12} className="text-gray-500 shrink-0 mr-1" />
          {categories.map(cat => (
            <button
              type="button"
              key={cat.id}
              onClick={() => { setSelectedCategory(cat.id); setSelectedIndex(0); }}
              className={`px-2.5 py-1 rounded-lg shrink-0 transition-all text-[11px] ${
                selectedCategory === cat.id
                  ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                  : 'bg-gray-900 text-gray-400 hover:text-gray-200 border border-gray-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Live Search Grounding Results Strip (when triggered) */}
        {groundingResult && (
          <div
            data-testid="global-search-grounding-results"
            className="border-b border-cyan-500/30 bg-cyan-950/15 px-4 py-3 space-y-2 max-h-56 overflow-y-auto"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <div className="flex items-center gap-2 text-cyan-300 font-semibold">
                <Globe size={13} />
                <span>Live DevSecOps &amp; Regulatory Search Grounding ({groundingResult.updates.length} verified briefs)</span>
                {groundingResult.sourceMode && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-200 border border-cyan-500/30">
                    {groundingResult.sourceMode === 'GEMINI_SEARCH_GROUNDING' ? 'LIVE GOOGLE GROUNDING' : 'CURATED GROUNDED BRIEF'}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setGroundingResult(null)}
                className="text-gray-400 hover:text-white text-[10px]"
              >
                Hide Grounding
              </button>
            </div>
            {groundingResult.groundingSearchQueries && groundingResult.groundingSearchQueries.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                <span className="text-gray-400">Grounding Queries:</span>
                {groundingResult.groundingSearchQueries.map((gq, idx) => (
                  <button
                    key={`${gq}-${idx}`}
                    type="button"
                    onClick={() => {
                      setQuery(gq);
                      handleRunSearchGrounding(gq);
                    }}
                    className="px-2 py-0.5 rounded bg-gray-900/90 hover:bg-indigo-600/20 text-indigo-300 border border-gray-700 transition-colors"
                  >
                    {gq}
                  </button>
                ))}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {groundingResult.updates.map((upd, idx) => (
                <div
                  key={`${upd.title}-${idx}`}
                  className="p-2.5 rounded-lg bg-gray-900/80 border border-gray-800 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      {upd.frameworkTag}
                    </span>
                    <span className="text-[10px] font-mono text-gray-400">{upd.timestamp}</span>
                  </div>
                  <div className="font-semibold text-white text-xs leading-snug">{upd.title}</div>
                  <p className="text-[11px] text-gray-400 line-clamp-2">{upd.summary}</p>
                  {upd.url && (
                    <a
                      href={upd.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] font-mono text-indigo-300 hover:text-indigo-200"
                    >
                      <span>{upd.source}</span>
                      <ExternalLink size={10} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main Body: List + Quick Preview Drawer */}
        <div className="flex-1 flex overflow-hidden">
          {/* Results List */}
          <div className="flex-1 overflow-y-auto p-2 divide-y divide-gray-800/40">
            {filteredResults.length === 0 ? (
              <div className="p-12 text-center text-gray-500 font-mono text-xs">
                <Search size={28} className="mx-auto text-gray-600 mb-2 opacity-50" />
                <p>No matching entities found for "{query}".</p>
                <p className="text-[11px] text-gray-600 mt-1">
                  Try searching for "EU AI Act", "S_sys", "DORA", "Audit Log", or click Search Grounding.
                </p>
              </div>
            ) : (
              filteredResults.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full text-left flex items-start justify-between p-3 rounded-xl cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-600/20 border border-indigo-500/50 text-white'
                        : 'text-gray-300 hover:bg-gray-900/60'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 pr-2">
                      <div className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                        isSelected ? 'bg-indigo-600 text-white' : 'bg-gray-900 text-gray-400 border border-gray-800'
                      }`}>
                        {item.category === 'FRAMEWORKS' && <Scale size={15} />}
                        {item.category === 'DEVSECOPS_DOCS' && <BookOpen size={15} />}
                        {item.category === 'COMPLIANCE_LOGS' && <FileClock size={15} />}
                        {item.category === 'RISK_INDICES' && <Activity size={15} />}
                        {item.category === 'CONTROL_DOMAINS' && <Cpu size={15} />}
                        {item.category === 'OSCAL_POLICIES' && <Terminal size={15} />}
                        {item.category === 'INVARIANTS' && <ShieldCheck size={15} />}
                        {item.category === 'AGENTS' && <Lock size={15} />}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                          <span className="font-bold text-xs text-white">
                            {item.title}
                          </span>
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-gray-900 text-indigo-300 uppercase border border-gray-800">
                            {item.code}
                          </span>
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-gray-900 text-gray-500 uppercase border border-gray-800">
                            {item.categoryLabel}
                          </span>
                        </div>

                        <p className="text-[11px] text-gray-400 line-clamp-1 leading-relaxed">
                          {item.description}
                        </p>

                        {item.citation && (
                          <div className="text-[10px] font-mono text-cyan-400/80 truncate mt-1">
                            {item.citation}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-center">
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-gray-950 text-gray-400 border border-gray-800">
                        {item.targetRoute}
                      </span>
                      {isSelected && (
                        <CornerDownLeft size={14} className="text-indigo-400" />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Quick Preview Panel (Desktop) */}
          {filteredResults[selectedIndex] && (
            <div className="hidden lg:flex w-72 border-l border-gray-800 p-4 bg-gray-950/80 flex-col justify-between text-xs font-mono">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-gray-800 pb-2">
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Entity Inspector</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                    {filteredResults[selectedIndex].badge}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-white text-sm font-sans mb-1">
                    {filteredResults[selectedIndex].title}
                  </h4>
                  <div className="text-indigo-400 font-mono text-xs">
                    Code: {filteredResults[selectedIndex].code}
                  </div>
                </div>

                <div className="p-2.5 rounded bg-gray-900 border border-gray-800 text-[11px] text-gray-300 font-sans leading-relaxed">
                  {filteredResults[selectedIndex].description}
                </div>

                {filteredResults[selectedIndex].citation && (
                  <div>
                    <span className="text-[10px] text-gray-500 uppercase block mb-0.5">Citation / Telemetry:</span>
                    <div className="text-[11px] text-cyan-300 break-words">
                      {filteredResults[selectedIndex].citation}
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-[10px] text-gray-500 uppercase block mb-1">Faceted Tags:</span>
                  <div className="flex flex-wrap gap-1">
                    {filteredResults[selectedIndex].tags.map((tg, i) => (
                      <span key={i} className="text-[9px] px-1.5 py-0.5 rounded bg-gray-900 text-gray-400 border border-gray-800">
                        #{tg}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSelect(filteredResults[selectedIndex])}
                className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs font-mono transition-all flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/20"
              >
                <span>Jump to View</span>
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-gray-900/80 border-t border-gray-800 flex justify-between items-center text-[10px] font-mono text-gray-400">
          <div className="flex items-center gap-4">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>ESC Dismiss</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles size={11} className="text-indigo-400" />
            <span>Indexed: {searchCorpus.length} governance entities (Fuse.js + Search Grounding)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
