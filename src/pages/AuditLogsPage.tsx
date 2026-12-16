import React, { useMemo, useState } from 'react';
import {
  ScrollText,
  ShieldCheck,
  Search,
  Download,
  Lock,
  Cpu,
  Scale,
  Binary,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  FileJson,
  FileSpreadsheet,
  BookOpen,
} from 'lucide-react';
import { useGovernance } from '../context/GovernanceContext.tsx';
import {
  buildForensicAuditTrail,
  filterForensicAuditTrail,
  summarizeForensicTrail,
  verifyForensicRecord,
  buildSignedForensicManifestJson,
  buildSignedForensicCsv,
  ForensicAuditRecord,
  ForensicCategory,
  ForensicSeverity,
} from '../utils/forensicAuditTrail.ts';
import { UnifiedGovernanceDossierViewer } from '../components/governance/UnifiedGovernanceDossierViewer.tsx';

export const AuditLogsPage: React.FC = () => {
  const {
    state,
    personaMetadata,
    wormLogEntries,
    regulatoryAuditLog,
    alertHistory,
    oscal123Report,
    triggerExportToast,
  } = useGovernance();

  const [activeTab, setActiveTab] = useState<'FORENSIC_FEED' | 'DOSSIER_REPORT'>('FORENSIC_FEED');
  const [category, setCategory] = useState<'ALL' | ForensicCategory>('ALL');
  const [severity, setSeverity] = useState<'ALL' | ForensicSeverity>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [lastExportManifest, setLastExportManifest] = useState<{
    manifestId: string;
    format: 'JSON' | 'CSV';
    signature: string;
    recordCount: number;
  } | null>(null);

  const activePersona = personaMetadata[state.role];
  const exporterName = activePersona?.delegateName || 'Supervisory Authority Delegate';

  const allRecords = useMemo(
    () =>
      buildForensicAuditTrail({
        wormLogEntries,
        regulatoryAuditLog,
        alertHistory,
        oscal123Report,
      }),
    [wormLogEntries, regulatoryAuditLog, alertHistory, oscal123Report]
  );

  const summary = useMemo(() => summarizeForensicTrail(allRecords), [allRecords]);

  const filteredRecords = useMemo(
    () => filterForensicAuditTrail(allRecords, category, severity, searchQuery),
    [allRecords, category, severity, searchQuery]
  );

  const selectedRecord: ForensicAuditRecord | null = useMemo(() => {
    if (selectedRecordId) {
      return allRecords.find(r => r.id === selectedRecordId) || filteredRecords[0] || null;
    }
    return filteredRecords[0] || null;
  }, [allRecords, filteredRecords, selectedRecordId]);

  const selectedVerification = useMemo(
    () => (selectedRecord ? verifyForensicRecord(selectedRecord) : null),
    [selectedRecord]
  );

  const handleExportSignedJson = () => {
    const manifest = buildSignedForensicManifestJson(
      filteredRecords,
      exporterName,
      state.role
    );
    const filename = `${manifest.manifestId}-Signed-Audit-Trail.json`;
    const blob = new Blob([JSON.stringify(manifest, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);

    setLastExportManifest({
      manifestId: manifest.manifestId,
      format: 'JSON',
      signature: manifest.pqcManifestSignature,
      recordCount: manifest.totalRecords,
    });
    triggerExportToast('Signed Forensic Audit Trail', 'JSON', filename);
  };

  const handleExportSignedCsv = () => {
    const { csvText, manifest } = buildSignedForensicCsv(
      filteredRecords,
      exporterName,
      state.role
    );
    const filename = `${manifest.manifestId}-Signed-Audit-Trail.csv`;
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);

    setLastExportManifest({
      manifestId: manifest.manifestId,
      format: 'CSV',
      signature: manifest.pqcManifestSignature,
      recordCount: manifest.totalRecords,
    });
    triggerExportToast('Signed Forensic Audit Trail', 'CSV', filename);
  };

  const categoryMeta: Record<
    ForensicCategory,
    { label: string; className: string; Icon: React.ElementType }
  > = {
    SYSTEM_INTERVENTION: {
      label: 'System Intervention',
      className: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
      Icon: Cpu,
    },
    POLICY_CHANGE: {
      label: 'Policy Change',
      className: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
      Icon: Scale,
    },
    ZK_PROOF_VALIDATION: {
      label: 'zk-Proof Validation',
      className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
      Icon: Binary,
    },
  };

  return (
    <div data-testid="audit-logs-page" className="space-y-6 font-sans">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-gray-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
              <ScrollText size={24} className="text-indigo-400 shrink-0" />
              <span>Forensic Audit Logs &amp; Governance Dossier</span>
            </h1>
            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 font-bold flex items-center gap-1">
              <Lock size={11} /> READ-ONLY WORM STREAM
            </span>
          </div>
          <p className="text-xs lg:text-sm text-gray-400 font-mono mt-1">
            Chronological SEC Rule 17a-4(f) audit feed of system interventions, OPA-Rego policy changes, and zkML proof validations sealed with NIST FIPS 204 ML-DSA-65.
          </p>
        </div>

        {/* Export Controls */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 no-print shrink-0">
          <button
            type="button"
            data-testid="export-signed-audit-json"
            onClick={handleExportSignedJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold transition-colors shadow-lg shadow-indigo-600/20 whitespace-nowrap"
          >
            <FileJson size={14} />
            <span>Export Signed JSON Trail</span>
          </button>
          <button
            type="button"
            data-testid="export-signed-audit-csv"
            onClick={handleExportSignedCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold transition-colors shadow-lg shadow-emerald-600/20 whitespace-nowrap"
          >
            <FileSpreadsheet size={14} />
            <span>Export Signed CSV Trail</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher: Forensic Feed vs Unified Regulator Dossier */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Audit Logs View Mode"
          className="flex items-center bg-gray-900 border border-gray-800 rounded-xl p-1 text-xs font-mono gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'FORENSIC_FEED'}
            data-testid="audit-tab-forensic"
            onClick={() => setActiveTab('FORENSIC_FEED')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold transition-colors ${
              activeTab === 'FORENSIC_FEED'
                ? 'bg-indigo-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <ScrollText size={14} />
            <span>Chronological Forensic Trail ({summary.total})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'DOSSIER_REPORT'}
            data-testid="audit-tab-dossier"
            onClick={() => setActiveTab('DOSSIER_REPORT')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg font-bold transition-colors ${
              activeTab === 'DOSSIER_REPORT'
                ? 'bg-indigo-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <BookOpen size={14} />
            <span>Technical Dossier, Runbook &amp; PQC Spec</span>
          </button>
        </div>
      </div>

      {lastExportManifest && (
        <div
          role="status"
          data-testid="signed-audit-export-receipt"
          className="p-3.5 rounded-xl bg-emerald-950/35 border border-emerald-500/40 text-xs font-mono text-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
            <span>
              Exported cryptographically signed {lastExportManifest.format} trail{' '}
              <strong>{lastExportManifest.manifestId}</strong> ({lastExportManifest.recordCount}{' '}
              records)
            </span>
          </div>
          <span className="text-[11px] text-cyan-300 truncate max-w-md">
            {lastExportManifest.signature}
          </span>
        </div>
      )}

      {activeTab === 'DOSSIER_REPORT' ? (
        <UnifiedGovernanceDossierViewer />
      ) : (
        <>
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono text-xs tabular-nums">
            <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
              <span className="text-[10px] text-gray-400 block">TOTAL RECORDS</span>
              <span className="text-lg font-bold text-white">{summary.total}</span>
            </div>
            <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
              <span className="text-[10px] text-gray-400 block">INTERVENTIONS</span>
              <span className="text-lg font-bold text-rose-300">{summary.interventions}</span>
            </div>
            <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
              <span className="text-[10px] text-gray-400 block">POLICY CHANGES</span>
              <span className="text-lg font-bold text-amber-300">{summary.policyChanges}</span>
            </div>
            <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
              <span className="text-[10px] text-gray-400 block">ZK-PROOF VALIDATIONS</span>
              <span className="text-lg font-bold text-emerald-300">{summary.zkProofs}</span>
            </div>
            <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
              <span className="text-[10px] text-gray-400 block">PQC VERIFIED</span>
              <span className="text-lg font-bold text-cyan-300">
                {summary.verifiedSignatures} / {summary.total}
              </span>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div
                role="group"
                aria-label="Filter forensic audit logs by category"
                className="flex flex-wrap items-center gap-1.5 font-mono text-xs"
              >
                {(
                  [
                    { key: 'ALL', label: `All (${summary.total})` },
                    { key: 'SYSTEM_INTERVENTION', label: `Interventions (${summary.interventions})` },
                    { key: 'POLICY_CHANGE', label: `Policy Changes (${summary.policyChanges})` },
                    { key: 'ZK_PROOF_VALIDATION', label: `zk-Proofs (${summary.zkProofs})` },
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.key}
                    type="button"
                    aria-pressed={category === tab.key}
                    data-testid={`audit-cat-${tab.key}`}
                    onClick={() => setCategory(tab.key)}
                    className={`px-3 py-1.5 rounded-lg border transition-colors ${
                      category === tab.key
                        ? 'bg-indigo-600 text-white border-indigo-400 font-bold'
                        : 'bg-gray-950 text-gray-300 border-gray-800 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div
                role="group"
                aria-label="Filter forensic audit logs by severity"
                className="flex flex-wrap items-center gap-1.5 font-mono text-xs"
              >
                {(['ALL', 'CRITICAL', 'ELEVATED', 'NOMINAL'] as const).map(sev => (
                  <button
                    key={sev}
                    type="button"
                    aria-pressed={severity === sev}
                    data-testid={`audit-sev-${sev}`}
                    onClick={() => setSeverity(sev)}
                    className={`px-2.5 py-1 rounded-md border transition-colors ${
                      severity === sev
                        ? 'bg-cyan-600/30 text-cyan-200 border-cyan-400 font-bold'
                        : 'bg-gray-950 text-gray-400 border-gray-800 hover:text-white'
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <Search size={14} className="absolute left-3 top-2.5 text-gray-500" />
              <input
                type="text"
                aria-label="Search forensic audit logs"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search forensic feed by event ID, Merkle hash, PQC signature, actor, or regulatory citation..."
                className="w-full bg-gray-950 border border-gray-800 rounded-lg pl-9 pr-3 py-2 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          </div>

          {/* Two-Column Forensic Stream & Inspection Pane */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            {/* Left 2 cols: Chronological Feed */}
            <div
              data-testid="forensic-audit-feed-list"
              className="xl:col-span-2 space-y-2.5 max-h-[640px] overflow-y-auto pr-1"
            >
              {filteredRecords.length === 0 ? (
                <div className="p-8 rounded-xl bg-gray-900 border border-gray-800 text-center text-xs text-gray-400">
                  No forensic records match current filter criteria.
                </div>
              ) : (
                filteredRecords.map(rec => {
                  const meta = categoryMeta[rec.category];
                  const Icon = meta.Icon;
                  const isSelected = selectedRecord?.id === rec.id;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      data-testid={`forensic-record-${rec.id}`}
                      onClick={() => setSelectedRecordId(rec.id)}
                      className={`w-full text-left p-4 rounded-xl border transition-all space-y-2 ${
                        isSelected
                          ? 'bg-indigo-950/30 border-indigo-500/70 shadow-lg shadow-indigo-500/10'
                          : 'bg-gray-900/90 border-gray-800 hover:border-gray-700'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-bold uppercase ${meta.className}`}
                          >
                            <Icon size={11} />
                            {meta.label}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-bold uppercase ${
                              rec.severity === 'CRITICAL'
                                ? 'bg-red-500/20 text-red-300 border-red-500/40'
                                : rec.severity === 'ELEVATED'
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                            }`}
                          >
                            {rec.severity === 'CRITICAL' ? (
                              <AlertOctagon size={10} />
                            ) : rec.severity === 'ELEVATED' ? (
                              <AlertTriangle size={10} />
                            ) : (
                              <CheckCircle2 size={10} />
                            )}
                            {rec.severity}
                          </span>
                          <span className="text-gray-400">#{rec.sequence}</span>
                        </div>
                        <span className="text-cyan-300 tabular-nums">{rec.timestampUtc}</span>
                      </div>

                      <div className="text-sm font-bold text-white">{rec.title}</div>
                      <p className="text-xs text-gray-300 leading-relaxed">{rec.summary}</p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-gray-400">
                        <span>
                          {rec.actorName} ({rec.actorRole}) • {rec.regulatoryCitation}
                        </span>
                        <span className="text-emerald-400 flex items-center gap-1">
                          <ShieldCheck size={12} /> {rec.pqcAlgorithm}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right Col: Forensic & Cryptographic Inspector */}
            <div
              data-testid="forensic-record-inspector"
              className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4 h-fit sticky top-4"
            >
              <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Download size={15} className="text-cyan-400 hidden" />
                  <ShieldCheck size={16} className="text-emerald-400" />
                  <span>Forensic Cryptographic Inspector</span>
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-950 border border-gray-800 text-gray-400">
                  IMMUTABLE
                </span>
              </div>

              {selectedRecord && selectedVerification ? (
                <div className="space-y-3 text-xs font-mono">
                  <div>
                    <span className="text-[10px] text-gray-400 block">RECORD IDENTIFIER</span>
                    <span className="text-white font-bold">{selectedRecord.id}</span>
                  </div>

                  <div
                    className={`p-3 rounded-lg border ${
                      selectedVerification.valid
                        ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                        : 'bg-red-950/30 border-red-500/40 text-red-200'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 size={14} />
                      <span>
                        {selectedVerification.valid
                          ? 'PQC & MERKLE PARITY VERIFIED'
                          : 'PARITY ANOMALY DETECTED'}
                      </span>
                    </div>
                    <p className="text-[11px] font-sans mt-1 opacity-90">
                      {selectedVerification.reason}
                    </p>
                  </div>

                  <div className="space-y-1.5 p-3 rounded-lg bg-gray-950 border border-gray-800">
                    <span className="text-[10px] text-gray-400 block">MERKLE LEAF HASH (SHA3-256)</span>
                    <div className="text-[11px] text-cyan-300 break-all">
                      {selectedRecord.merkleLeafHash}
                    </div>
                    <span className="text-[10px] text-gray-400 block pt-1">PARENT ROOT HASH</span>
                    <div className="text-[11px] text-gray-400 break-all">
                      {selectedRecord.parentRootHash}
                    </div>
                    <span className="text-[10px] text-gray-400 block pt-1">
                      POST-QUANTUM SIGNATURE ({selectedRecord.pqcAlgorithm})
                    </span>
                    <div className="text-[11px] text-indigo-300 break-all">
                      {selectedRecord.pqcSignature}
                    </div>
                  </div>

                  {selectedRecord.zkProofDetails && (
                    <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-500/30 space-y-1">
                      <span className="text-[10px] text-emerald-300 font-bold block">
                        ZK-PROOF VERIFICATION METADATA
                      </span>
                      <div>Circuit: {selectedRecord.zkProofDetails.circuit}</div>
                      <div>Protocol: {selectedRecord.zkProofDetails.protocol}</div>
                      <div>Verify Latency: {selectedRecord.zkProofDetails.verificationTimeMs} ms</div>
                      {selectedRecord.zkProofDetails.batchCompression && (
                        <div>Batch: {selectedRecord.zkProofDetails.batchCompression}</div>
                      )}
                      <div className="text-[10px] text-emerald-200 break-all pt-1">
                        Proof Hash: {selectedRecord.zkProofDetails.proofHash}
                      </div>
                    </div>
                  )}

                  {selectedRecord.policyDiffDetails && (
                    <div className="p-3 rounded-lg bg-amber-950/20 border border-amber-500/30 space-y-1">
                      <span className="text-[10px] text-amber-300 font-bold block">
                        POLICY DIFF ({selectedRecord.policyDiffDetails.controlId})
                      </span>
                      <div>Engine: {selectedRecord.policyDiffDetails.engine}</div>
                      <div className="text-red-300">
                        - {selectedRecord.policyDiffDetails.previousRule}
                      </div>
                      <div className="text-emerald-300">
                        + {selectedRecord.policyDiffDetails.updatedRule}
                      </div>
                    </div>
                  )}

                  {selectedRecord.interventionDetails && (
                    <div className="p-3 rounded-lg bg-rose-950/20 border border-rose-500/30 space-y-1">
                      <span className="text-[10px] text-rose-300 font-bold block">
                        CONTAINMENT INTERVENTION
                      </span>
                      <div>Target: {selectedRecord.interventionDetails.targetSystem}</div>
                      <div>Trigger: {selectedRecord.interventionDetails.triggerMetric}</div>
                      <div className="text-rose-200 font-sans">
                        Action: {selectedRecord.interventionDetails.actionTaken}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-gray-400">
                  Select any audit log entry to inspect its Merkle leaf hash and NIST PQC signature.
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
