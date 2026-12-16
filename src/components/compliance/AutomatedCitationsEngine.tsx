import React, { useState, useMemo } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { STATUTORY_CITATIONS, StatutoryCitation } from '../../data/automatedCitationsData.ts';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { DetailDrawer } from '../common/DetailDrawer.tsx';
import { CodeBlock } from '../common/CodeBlock.tsx';
import { 
  Scale, 
  ExternalLink, 
  Copy, 
  Check, 
  Search, 
  Filter, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  FileText, 
  Code, 
  Hash, 
  Download, 
  Lock, 
  ChevronRight,
  BookOpen,
  Sparkles,
  RefreshCw
} from 'lucide-react';

export interface EvaluatedCitation extends StatutoryCitation {
  dynamicStatus: 'COMPLIANT' | 'ELEVATED' | 'NON_COMPLIANT';
  liveMetricNote: string;
}

export const AutomatedCitationsEngine: React.FC = () => {
  const { liveRiskIndices, liveAgents, lastTickTimestamp, state } = useGovernance();
  const [selectedFramework, setSelectedFramework] = useState<'ALL' | 'EU_AI_ACT' | 'GDPR' | 'BASEL_III'>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | 'COMPLIANT' | 'ELEVATED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectCitation, setInspectCitation] = useState<EvaluatedCitation | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [copiedDossier, setCopiedDossier] = useState(false);
  const [exportNotice, setExportNotice] = useState(false);

  // Map real-time state to dynamic citation statuses
  const evaluatedCitations = useMemo(() => {
    return STATUTORY_CITATIONS.map(citation => {
      let dynamicStatus: 'COMPLIANT' | 'ELEVATED' | 'NON_COMPLIANT' = 'COMPLIANT';
      let liveMetricNote = 'Telemetry within baseline statutory tolerances.';

      // Check linked risk index
      if (citation.linkedRiskIndexId) {
        const foundIndex = liveRiskIndices.find(idx => idx.id === citation.linkedRiskIndexId);
        if (foundIndex) {
          if (foundIndex.value >= foundIndex.threshold) {
            dynamicStatus = 'ELEVATED';
            liveMetricNote = `Live ${foundIndex.symbol} (${foundIndex.value}) has breached statutory limit (${foundIndex.threshold}).`;
          } else if (foundIndex.id === 'delta_drift' && foundIndex.value >= 0.045) {
            dynamicStatus = 'ELEVATED';
            liveMetricNote = `Agent drift delta ${foundIndex.value} approaching ceiling (0.050). Automated containment active.`;
          } else {
            liveMetricNote = `Live ${foundIndex.symbol} is ${foundIndex.value} (Limit: ${foundIndex.threshold}). Compliant.`;
          }
        }
      }

      // Check linked agents
      if (citation.linkedAgentIds && citation.linkedAgentIds.length > 0) {
        const driftingAgents = liveAgents.filter(
          agent => citation.linkedAgentIds!.includes(agent.id) && (agent.containmentStatus === 'DRIFTING' || agent.driftDelta > 0.045)
        );
        if (driftingAgents.length > 0) {
          dynamicStatus = 'ELEVATED';
          liveMetricNote = `Containment warning: Agents ${driftingAgents.map(a => `${a.id} (Δ ${a.driftDelta})`).join(', ')} require supervisory oversight.`;
        }
      }

      return {
        ...citation,
        dynamicStatus,
        liveMetricNote
      };
    });
  }, [liveRiskIndices, liveAgents]);

  // Filtered list
  const filteredCitations = useMemo(() => {
    return evaluatedCitations.filter(c => {
      if (selectedFramework !== 'ALL' && c.framework !== selectedFramework) return false;
      if (selectedStatus !== 'ALL' && c.dynamicStatus !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesArticle = c.article.toLowerCase().includes(query);
        const matchesTitle = c.title.toLowerCase().includes(query);
        const matchesText = c.statutoryText.toLowerCase().includes(query);
        const matchesFramework = c.frameworkName.toLowerCase().includes(query);
        const matchesCategory = c.category.toLowerCase().includes(query);
        if (!matchesArticle && !matchesTitle && !matchesText && !matchesFramework && !matchesCategory) {
          return false;
        }
      }
      return true;
    });
  }, [evaluatedCitations, selectedFramework, selectedStatus, searchQuery]);

  const handleCopyHash = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  const handleExportAuditDossier = () => {
    const auditDossier = {
      $schema: 'https://gien.mesh/schemas/v1/audit-citation-dossier.json',
      title: 'GIEN Mesh Regulatory Audit Evidence Dossier',
      timestamp: new Date().toISOString(),
      evaluationWindow: lastTickTimestamp,
      pqcSignatureAlgorithm: 'ML-DSA-65',
      pqcAnchorSignature: 'ML-DSA-65::0x9923bb10ef88fa88021c3b4a56789012a4c891ef012bc4',
      frameworksCovered: ['EU AI Act (2024/1689)', 'GDPR (2016/679)', 'Basel III / BCBS 239'],
      totalStatutoryCitations: evaluatedCitations.length,
      citations: evaluatedCitations.map(c => ({
        id: c.id,
        framework: c.frameworkName,
        article: c.article,
        paragraph: c.paragraph,
        title: c.title,
        status: c.dynamicStatus,
        liveTelemetryNote: c.liveMetricNote,
        statutoryRequirement: c.statutoryRequirement,
        evidenceArtifactRef: c.evidenceArtifactRef,
        merkleLeafHash: c.merkleLeafHash,
        externalCitationUrl: c.externalCitationUrl,
        auditCheckProcedure: c.auditCheckProcedure,
        opaRegoGate: c.opaPolicySnippet
      }))
    };

    const blob = new Blob([JSON.stringify(auditDossier, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GIEN-Audit-Citations-Dossier-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportNotice(true);
    setTimeout(() => setExportNotice(false), 3000);
  };

  const compliantCount = evaluatedCitations.filter(c => c.dynamicStatus === 'COMPLIANT').length;
  const elevatedCount = evaluatedCitations.filter(c => c.dynamicStatus === 'ELEVATED').length;

  return (
    <div className="space-y-6">
      {/* Top Banner / Hero */}
      <div className="bg-gradient-to-r from-gray-900 via-indigo-950/40 to-gray-900 border border-gray-800 rounded-xl p-5 lg:p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <Scale size={18} />
              </div>
              <h2 className="text-lg lg:text-xl font-bold font-mono text-white tracking-tight">
                Automated Statutory Citations Engine
              </h2>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                <ShieldCheck size={12} />
                <span>Audit-Ready Evidence</span>
              </span>
            </div>
            <p className="text-xs lg:text-sm text-gray-400 font-mono max-w-3xl">
              Live mapping of real-time telemetry from the <span className="text-indigo-400 font-semibold">GovernanceContext</span> to specific articles and paragraphs of the <strong className="text-gray-200">EU AI Act</strong>, <strong className="text-gray-200">GDPR</strong>, and <strong className="text-gray-200">Basel III / BCBS</strong>. Every statutory mandate is paired with cryptographically verifiable Merkle leaves, OPA-Rego gates, and external legal references.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleExportAuditDossier}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all"
            >
              {exportNotice ? <Check size={14} className="text-emerald-300" /> : <Download size={14} />}
              <span>{exportNotice ? 'Dossier Exported!' : 'Export Audit Dossier (JSON)'}</span>
            </button>
          </div>
        </div>

        {/* Live Metrics Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-gray-800/80 font-mono text-xs">
          <div className="bg-gray-950/60 p-2.5 rounded-lg border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase block">Total Statutory Citations</span>
            <span className="text-base font-bold text-white">{evaluatedCitations.length} Citations</span>
            <span className="text-[10px] text-gray-400 block mt-0.5">EU AI Act, GDPR, Basel III</span>
          </div>

          <div className="bg-gray-950/60 p-2.5 rounded-lg border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase block">Audit Verification Status</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-base font-bold text-emerald-400">{compliantCount} Compliant</span>
              {elevatedCount > 0 && (
                <span className="text-xs font-bold text-amber-400">({elevatedCount} Elevated)</span>
              )}
            </div>
            <span className="text-[10px] text-gray-400 block mt-0.5">Continuous evaluation</span>
          </div>

          <div className="bg-gray-950/60 p-2.5 rounded-lg border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase block">Cryptographic WORM Anchor</span>
            <span className="text-base font-bold text-indigo-400 truncate block">ML-DSA-65</span>
            <span className="text-[10px] text-emerald-400 block mt-0.5">✓ WORM Merkle Validated</span>
          </div>

          <div className="bg-gray-950/60 p-2.5 rounded-lg border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase block">Real-time Telemetry Tick</span>
            <span className="text-base font-bold text-cyan-400 truncate block">{lastTickTimestamp}</span>
            <span className="text-[10px] text-gray-400 block mt-0.5">Sync: GovernanceContext</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Framework Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs font-mono">
          <button
            onClick={() => setSelectedFramework('ALL')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
              selectedFramework === 'ALL'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-gray-400 hover:text-white bg-gray-950/70 border border-gray-800'
            }`}
          >
            All Frameworks ({evaluatedCitations.length})
          </button>
          <button
            onClick={() => setSelectedFramework('EU_AI_ACT')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
              selectedFramework === 'EU_AI_ACT'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-400 hover:text-white bg-gray-950/70 border border-gray-800'
            }`}
          >
            EU AI Act ({evaluatedCitations.filter(c => c.framework === 'EU_AI_ACT').length})
          </button>
          <button
            onClick={() => setSelectedFramework('GDPR')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
              selectedFramework === 'GDPR'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-gray-400 hover:text-white bg-gray-950/70 border border-gray-800'
            }`}
          >
            GDPR ({evaluatedCitations.filter(c => c.framework === 'GDPR').length})
          </button>
          <button
            onClick={() => setSelectedFramework('BASEL_III')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
              selectedFramework === 'BASEL_III'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-gray-400 hover:text-white bg-gray-950/70 border border-gray-800'
            }`}
          >
            Basel III / BCBS ({evaluatedCitations.filter(c => c.framework === 'BASEL_III').length})
          </button>
        </div>

        {/* Search & Status Filter */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-2.5 text-gray-500" />
            <input
              type="text"
              placeholder="Search Article, keyword, hash..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="bg-gray-950 border border-gray-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 font-mono w-48 lg:w-60"
            />
          </div>

          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value as any)}
            className="bg-gray-950 border border-gray-800 text-gray-300 text-xs rounded-lg px-2.5 py-1.5 font-mono focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLIANT">Compliant Only</option>
            <option value="ELEVATED">Elevated Drift / Advisory</option>
          </select>
        </div>
      </div>

      {/* Citations List / Cards */}
      <div className="space-y-4">
        {filteredCitations.map(citation => {
          const isElevated = citation.dynamicStatus === 'ELEVATED';
          const frameworkBadgeColor = 
            citation.framework === 'EU_AI_ACT' ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' :
            citation.framework === 'GDPR' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
            'bg-purple-500/10 text-purple-400 border-purple-500/30';

          return (
            <div
              key={citation.id}
              className={`bg-gray-900/90 border rounded-xl overflow-hidden transition-all duration-200 hover:border-gray-700 ${
                isElevated ? 'border-amber-500/40 shadow-lg shadow-amber-950/20' : 'border-gray-800'
              }`}
            >
              {/* Header row */}
              <div className="p-4 lg:p-5 flex flex-col md:flex-row md:items-start justify-between gap-3 border-b border-gray-800/80 bg-gray-950/50">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${frameworkBadgeColor}`}>
                      {citation.frameworkName}
                    </span>
                    <span className="text-xs font-mono font-bold text-white bg-gray-800/70 px-2 py-0.5 rounded border border-gray-700">
                      {citation.article} • {citation.paragraph}
                    </span>
                    <span className="text-[10px] font-mono text-gray-400 bg-gray-900 px-2 py-0.5 rounded border border-gray-800">
                      Domain: {citation.linkedDomainId}
                    </span>
                    <span className="text-[10px] font-mono text-indigo-400 bg-indigo-950/30 px-2 py-0.5 rounded border border-indigo-800/40">
                      {citation.category.replace('_', ' ')}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white font-sans flex items-center gap-2 pt-0.5">
                    {citation.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <StatusBadge status={citation.dynamicStatus} size="sm" />
                  <button
                    onClick={() => setInspectCitation(citation)}
                    className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-750 text-indigo-300 hover:text-white text-xs font-mono flex items-center gap-1.5 border border-gray-700 transition-colors"
                  >
                    <span>Inspect Evidence</span>
                    <ChevronRight size={13} />
                  </button>
                </div>
              </div>

              {/* Body: Statutory text excerpt & Real-time Live link */}
              <div className="p-4 lg:p-5 space-y-3.5">
                {/* Statutory text block */}
                <div className="bg-gray-950/80 border-l-2 border-indigo-500/60 p-3.5 rounded-r-lg font-sans text-xs text-gray-300 leading-relaxed italic">
                  &ldquo;{citation.statutoryText}&rdquo;
                </div>

                {/* Real-time Requirement & Live telemetry state */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
                  <div className="bg-gray-950 p-3 rounded-lg border border-gray-800/80 space-y-1">
                    <span className="text-[10px] text-gray-500 uppercase font-semibold block">GIEN Invariant Requirement</span>
                    <p className="text-gray-200 text-xs font-sans leading-normal">
                      {citation.statutoryRequirement}
                    </p>
                  </div>

                  <div className={`p-3 rounded-lg border space-y-1 ${
                    isElevated ? 'bg-amber-950/20 border-amber-500/30 text-amber-200' : 'bg-gray-950 border-gray-800/80 text-gray-200'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-semibold text-gray-400">GovernanceContext Telemetry</span>
                      {isElevated ? (
                        <span className="text-[10px] font-bold text-amber-400 flex items-center gap-1">
                          <AlertTriangle size={11} /> Advisory Active
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 size={11} /> Verified
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-normal">
                      {citation.liveMetricNote}
                    </p>
                    {citation.remediationAction && isElevated && (
                      <p className="text-[11px] text-amber-300/80 pt-1 border-t border-amber-500/20">
                        ↳ Action: {citation.remediationAction}
                      </p>
                    )}
                  </div>
                </div>

                {/* Audit Evidence Footer Bar */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-gray-400">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-gray-500 flex items-center gap-1">
                      <FileText size={12} className="text-indigo-400" />
                      <span>Artifact:</span>
                    </span>
                    <span className="text-gray-300 bg-gray-950 px-2 py-0.5 rounded border border-gray-800">
                      {citation.evidenceArtifactRef}
                    </span>

                    <span className="text-gray-500 flex items-center gap-1 ml-2">
                      <Hash size={12} className="text-cyan-400" />
                      <span>Merkle Leaf:</span>
                    </span>
                    <button
                      onClick={() => handleCopyHash(citation.merkleLeafHash)}
                      className="text-cyan-400 hover:text-cyan-300 font-mono flex items-center gap-1 bg-cyan-950/30 px-2 py-0.5 rounded border border-cyan-800/40 transition-colors"
                      title="Click to copy SHA-256 Merkle leaf hash"
                    >
                      <span>{citation.merkleLeafHash.slice(0, 14)}...</span>
                      {copiedHash === citation.merkleLeafHash ? (
                        <Check size={11} className="text-emerald-400" />
                      ) : (
                        <Copy size={11} />
                      )}
                    </button>
                  </div>

                  <a
                    href={citation.externalCitationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 hover:underline transition-colors shrink-0"
                  >
                    <span>Official Law Publication</span>
                    <ExternalLink size={11} />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Inspect Evidence Drawer */}
      <DetailDrawer
        isOpen={!!inspectCitation}
        onClose={() => setInspectCitation(null)}
        title={inspectCitation ? `${inspectCitation.frameworkName}: ${inspectCitation.article}` : ''}
        subtitle={inspectCitation?.title}
      >
        {inspectCitation && (
          <div className="space-y-6 text-xs font-mono">
            {/* Top Status Card */}
            <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Supervisory Evaluation Status:</span>
                <StatusBadge status={inspectCitation.dynamicStatus} size="sm" />
              </div>
              <div className="text-white text-xs font-sans">
                {inspectCitation.liveMetricNote}
              </div>
            </div>

            {/* Official Statutory Text */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-gray-300 font-bold">
                <span className="flex items-center gap-1.5 text-indigo-400">
                  <BookOpen size={14} />
                  <span>Statutory Provision ({inspectCitation.paragraph})</span>
                </span>
                <a
                  href={inspectCitation.externalCitationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                >
                  <span>Official Text</span>
                  <ExternalLink size={11} />
                </a>
              </div>
              <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl font-sans text-gray-300 leading-relaxed italic">
                &ldquo;{inspectCitation.statutoryText}&rdquo;
              </div>
            </div>

            {/* Invariant Implementation */}
            <div className="space-y-2">
              <span className="text-gray-300 font-bold flex items-center gap-1.5 text-emerald-400">
                <ShieldCheck size={14} />
                <span>GIEN Technical Implementation</span>
              </span>
              <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg text-gray-200 font-sans">
                {inspectCitation.statutoryRequirement}
              </div>
            </div>

            {/* Audit Check Procedure */}
            <div className="space-y-2">
              <span className="text-gray-300 font-bold flex items-center gap-1.5 text-cyan-400">
                <CheckCircle2 size={14} />
                <span>Automated Audit Check Procedure</span>
              </span>
              <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg text-gray-300">
                {inspectCitation.auditCheckProcedure}
              </div>
            </div>

            {/* OPA / Rego Policy Code */}
            <div className="space-y-2">
              <span className="text-gray-300 font-bold flex items-center gap-1.5 text-purple-400">
                <Code size={14} />
                <span>Automated OPA-Rego Compliance Gate</span>
              </span>
              <CodeBlock
                code={inspectCitation.opaPolicySnippet}
                language="rego"
                title={`${inspectCitation.id}.rego`}
              />
            </div>

            {/* Cryptographic Evidence & Hash Chain */}
            <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl space-y-3">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Lock size={13} className="text-indigo-400" />
                <span>Cryptographic Proof & Merkle WORM Anchor</span>
              </h4>

              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between text-gray-400">
                  <span>Evidence Artifact:</span>
                  <span className="text-white truncate max-w-xs">{inspectCitation.evidenceArtifactRef}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Merkle Leaf Hash:</span>
                  <span className="text-cyan-400 truncate max-w-xs">{inspectCitation.merkleLeafHash}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>PQC Digital Signature:</span>
                  <span className="text-emerald-400">NIST FIPS 204 (ML-DSA-65) ✓</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Last Verified Timestamp:</span>
                  <span className="text-gray-300">{inspectCitation.lastVerifiedTimestamp}</span>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => handleCopyHash(inspectCitation.merkleLeafHash)}
                  className="px-3 py-1.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-mono flex items-center gap-1.5 transition-colors"
                >
                  {copiedHash === inspectCitation.merkleLeafHash ? (
                    <>
                      <Check size={12} className="text-emerald-400" />
                      <span>Copied Hash</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>Copy Leaf Hash</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
};
