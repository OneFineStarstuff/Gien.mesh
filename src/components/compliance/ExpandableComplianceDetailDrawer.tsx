import React, { useEffect, useState } from 'react';
import {
  X,
  Shield,
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp,
  Play,
  FileCode,
  Anchor,
  CheckCircle2,
} from 'lucide-react';
import { ControlDomain, FrameworkMapping, ComplianceCellData } from '../../types/index.ts';
import { RegoEvaluationResult } from '../../utils/complianceMatrixEngine.ts';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { CodeBlock } from '../common/CodeBlock.tsx';

export interface ActiveComplianceCell {
  domain: ControlDomain;
  framework: FrameworkMapping;
  cellData: ComplianceCellData;
  subControlLabel?: string;
}

interface ExpandableComplianceDetailDrawerProps {
  activeCell: ActiveComplianceCell | null;
  fetchState?: 'idle' | 'fetching' | 'fetched';
  fetchSource?: string | null;
  onClose: () => void;
  regoDriftInput: number;
  onRegoDriftChange: (val: number) => void;
  regoMerkleValid: boolean;
  onRegoMerkleChange: (val: boolean) => void;
  regoRteeValid: boolean;
  onRegoRteeChange: (val: boolean) => void;
  regoEvalResult: RegoEvaluationResult | null;
  onSimulateRego: () => void;
}

export const ExpandableComplianceDetailDrawer: React.FC<ExpandableComplianceDetailDrawerProps> = ({
  activeCell,
  fetchState = 'fetched',
  fetchSource,
  onClose,
  regoDriftInput,
  onRegoDriftChange,
  regoMerkleValid,
  onRegoMerkleChange,
  regoRteeValid,
  onRegoRteeChange,
  regoEvalResult,
  onSimulateRego,
}) => {
  const [entered, setEntered] = useState(false);
  const [isExpandedWidth, setIsExpandedWidth] = useState(false);
  const [sectionsOpen, setSectionsOpen] = useState({
    oscal: true,
    rego: true,
    evidence: true,
  });

  const isOpen = Boolean(activeCell);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    let rafId: number | null = null;
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
      rafId = requestAnimationFrame(() => setEntered(true));
    } else {
      setEntered(false);
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!activeCell) return null;

  const { domain, framework, cellData, subControlLabel } = activeCell;
  const title = `${subControlLabel || domain.id} ↔ ${framework.frameworkName}`;

  const toggleSection = (key: 'oscal' | 'rego' | 'evidence') => {
    setSectionsOpen(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid="expandable-compliance-detail-drawer"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-200 ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Smooth Right Slide-in Expandable Drawer */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10 pointer-events-none">
        <div
          data-testid="detail-drawer-panel"
          className={`pointer-events-auto max-w-[95vw] ${
            isExpandedWidth ? 'w-[1024px]' : 'w-[672px]'
          } bg-gray-950 border-l border-gray-800 shadow-2xl flex flex-col transform transition-all duration-300 ease-out ${
            entered ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Drawer Header */}
          <div className="px-6 py-4 bg-gray-900/95 border-b border-gray-800 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mt-0.5 shrink-0">
                <Shield size={18} />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-white tracking-tight truncate">{title}</h3>
                <p className="text-xs text-gray-400 font-mono mt-0.5 truncate">
                  OSCAL 1.1.2 Control Mapping, OPA-Rego Gate &amp; Merkle Evidence Verification
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsExpandedWidth(prev => !prev)}
                aria-label={isExpandedWidth ? 'Collapse drawer width' : 'Expand drawer width'}
                title={isExpandedWidth ? 'Standard drawer width' : 'Expand drawer width'}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-800/80 hover:bg-gray-800 text-gray-300 hover:text-white border border-gray-700 text-xs font-mono transition-colors"
              >
                {isExpandedWidth ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                <span className="hidden sm:inline">{isExpandedWidth ? 'Standard' : 'Expand'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer panel"
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Drawer Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm font-mono">
            {/* Status and Assessment Overview */}
            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs text-gray-400 block mb-1">Compliance Status</span>
                <div className="flex items-center gap-2">
                  <StatusBadge status={cellData.status} size="sm" />
                  <span
                    data-testid="drawer-fetch-status"
                    className={`text-[10px] px-2 py-0.5 rounded border font-bold ${
                      fetchState === 'fetching'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                    }`}
                  >
                    {fetchState === 'fetching' ? 'SYNCING OSCAL RECORD…' : 'OSCAL RECORD FETCHED'}
                  </span>
                </div>
                {fetchSource && (
                  <span className="text-[10px] text-gray-400 block mt-1 truncate max-w-xs">
                    {fetchSource}
                  </span>
                )}
              </div>
              <div className="text-right">
                <span className="text-xs text-gray-400 block mb-1">Assessment Timestamp</span>
                <span className="text-xs text-gray-200 font-bold tabular-nums">
                  {cellData.assessmentTimestamp}
                </span>
              </div>
            </div>

            {/* Control Domain Description & Statutory Reference */}
            <div className="grid grid-cols-1 gap-3">
              <div className="p-3.5 bg-gray-900/70 border border-gray-800 rounded-lg space-y-1">
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider block">
                  Control Domain Description ({domain.id}: {domain.name})
                </span>
                <p className="text-xs text-gray-200 font-sans leading-relaxed">
                  {domain.description}
                </p>
              </div>

              <div className="p-3.5 bg-gray-900/70 border border-gray-800 rounded-lg">
                <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider block mb-1">
                  Statutory Framework Article
                </span>
                <p className="text-xs text-white font-sans font-medium">
                  {cellData.articleRef} ({framework.jurisdiction})
                </p>
              </div>
            </div>

            {/* Collapsible Section 1: OSCAL 1.1.2 Control ID & Schema Validation */}
            <div className="bg-gray-900/70 border border-gray-800 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('oscal')}
                aria-expanded={sectionsOpen.oscal}
                className="w-full px-4 py-3 flex items-center justify-between bg-gray-900 hover:bg-gray-850 transition-colors text-left"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-cyan-400" />
                  <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                    OSCAL 1.1.2 Validation Data
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                    SCHEMA VALIDATED
                  </span>
                </div>
                {sectionsOpen.oscal ? <ChevronUp size={15} className="text-gray-400" /> : <ChevronDown size={15} className="text-gray-400" />}
              </button>

              {sectionsOpen.oscal && (
                <div className="p-4 border-t border-gray-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] text-gray-400 block mb-0.5">OSCAL 1.1.2 Control ID</span>
                    <code className="text-cyan-300 font-bold" data-testid="drawer-oscal-control-id">
                      {cellData.oscalControlId}
                    </code>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 block mb-0.5">Root Evidence Merkle Leaf</span>
                    <code className="text-indigo-300 truncate block">{cellData.evidenceMerkleHash}</code>
                  </div>
                </div>
              )}
            </div>

            {/* Collapsible Section 2: OPA-Rego Policy Code Block & Simulator */}
            <div className="bg-gray-900/70 border border-gray-800 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('rego')}
                aria-expanded={sectionsOpen.rego}
                className="w-full px-4 py-3 flex items-center justify-between bg-gray-900 hover:bg-gray-850 transition-colors text-left"
              >
                <div className="flex items-center gap-2">
                  <FileCode size={15} className="text-emerald-400" />
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    Automated OPA-Rego Policy Gate
                  </span>
                </div>
                {sectionsOpen.rego ? <ChevronUp size={15} className="text-gray-400" /> : <ChevronDown size={15} className="text-gray-400" />}
              </button>

              {sectionsOpen.rego && (
                <div className="p-4 border-t border-gray-800 space-y-3">
                  <CodeBlock
                    code={cellData.regoPolicySnippet}
                    language="rego"
                    title={`policy_${domain.id.toLowerCase()}_${framework.shortCode.toLowerCase()}.rego`}
                  />

                  <div className="p-3.5 bg-gray-900 border border-gray-800 rounded-xl space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                        Interactive OPA-Rego Policy Check
                      </span>
                      <button
                        type="button"
                        onClick={onSimulateRego}
                        className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors"
                      >
                        <Play size={12} />
                        <span>Simulate OPA-Rego Check</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <label className="flex flex-col gap-1 text-gray-300">
                        <span>input.drift_delta</span>
                        <input
                          type="number"
                          step="0.005"
                          min="0"
                          max="0.2"
                          value={regoDriftInput}
                          onChange={e => onRegoDriftChange(Number(e.target.value))}
                          className="bg-black border border-gray-700 rounded px-2 py-1 text-white tabular-nums"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-gray-300 pt-4 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={regoMerkleValid}
                          onChange={e => onRegoMerkleChange(e.target.checked)}
                        />
                        <span>merkle_leaf_valid</span>
                      </label>
                      <label className="flex items-center gap-2 text-gray-300 pt-4 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={regoRteeValid}
                          onChange={e => onRegoRteeChange(e.target.checked)}
                        />
                        <span>rtee_attestation</span>
                      </label>
                    </div>

                    {regoEvalResult && (
                      <div
                        className={`p-3 rounded-lg border text-xs space-y-1 ${
                          regoEvalResult.allow
                            ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                            : 'bg-red-950/30 border-red-500/40 text-red-200'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span>Verdict: {regoEvalResult.allow ? 'ALLOW (COMPLIANT)' : 'DENY (VIOLATION)'}</span>
                          <span className="text-[10px] opacity-80">{regoEvalResult.evaluatedAt}</span>
                        </div>
                        <ul className="list-disc list-inside text-[11px] font-sans">
                          {regoEvalResult.reasons.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                        <div className="text-[10px] opacity-75 truncate">{regoEvalResult.policyDigest}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Collapsible Section 3: Merkle-Anchored Evidence Artifacts */}
            <div className="bg-gray-900/70 border border-gray-800 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('evidence')}
                aria-expanded={sectionsOpen.evidence}
                className="w-full px-4 py-3 flex items-center justify-between bg-gray-900 hover:bg-gray-850 transition-colors text-left"
              >
                <div className="flex items-center gap-2">
                  <Anchor size={15} className="text-indigo-400" />
                  <span className="text-xs font-bold text-gray-200 uppercase tracking-wider">
                    Merkle-Anchored Evidence Artifacts — Fictional Evidence Artifact Hashes ({cellData.evidenceArtifactHashes.length})
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    Simulated Placeholders
                  </span>
                </div>
                {sectionsOpen.evidence ? <ChevronUp size={15} className="text-gray-400" /> : <ChevronDown size={15} className="text-gray-400" />}
              </button>

              {sectionsOpen.evidence && (
                <div className="p-4 border-t border-gray-800">
                  <ul className="space-y-2" data-testid="evidence-artifact-hashes-list">
                    {cellData.evidenceArtifactHashes.map((artifact) => (
                      <li
                        key={artifact.artifactName}
                        className="bg-black p-2.5 rounded border border-gray-800 space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-indigo-300 font-semibold">{artifact.artifactName}</span>
                          <span className="text-gray-400 text-[10px]">{artifact.algorithm}</span>
                        </div>
                        <code className="text-[11px] text-cyan-300 break-all block tabular-nums">
                          {artifact.hash}
                        </code>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Remediation Plan if applicable */}
            {cellData.remediationPlan && (
              <div className="p-3.5 bg-amber-950/30 border border-amber-500/40 rounded-lg">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block mb-1">
                  Active Remediation Mandate
                </span>
                <p className="text-xs text-gray-300 leading-relaxed font-sans">
                  {cellData.remediationPlan}
                </p>
              </div>
            )}
          </div>

          {/* Drawer Footer */}
          <div className="px-6 py-3 bg-gray-900/60 border-t border-gray-800 flex items-center justify-between text-xs font-mono text-gray-400">
            <span>GIEN High-Assurance Enclave Record • ML-DSA-65 Anchored</span>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded bg-gray-800 hover:bg-gray-700 text-white font-sans text-xs transition-colors"
            >
              Close Drawer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
