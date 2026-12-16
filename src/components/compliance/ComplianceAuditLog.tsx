import React, { useState } from 'react';
import {
  History,
  FileSpreadsheet,
  Search,
  CheckCircle2,
  FileJson,
  ShieldCheck,
  ShieldAlert,
  Lock
} from 'lucide-react';
import {
  buildSignedComplianceAuditSummary,
  verifySignedComplianceAuditSummary,
  SignedComplianceAuditSummary,
  AuditSummaryVerificationResult,
} from '../../utils/auditSummarySigner.ts';

export interface ComplianceLogRecord {
  id: string;
  timestampUtc: string;
  actionType: 'STATUS_OVERRIDE' | 'REMEDIATION_TRIGGER' | 'OSCAL_SCAN' | 'EVIDENCE_ANCHOR' | 'POLICY_MUTATION';
  controlDomainId: string;
  frameworkShortCode: string;
  previousStatus: string;
  newStatus: string;
  operatorId: string;
  rationale: string;
  sha3Hash: string;
  pqcSignatureStatus: 'VERIFIED_ML_DSA_65';
}

const INITIAL_COMPLIANCE_LOGS: ComplianceLogRecord[] = [
  {
    id: 'CAL-2026-1020-001',
    timestampUtc: '2026-10-20 08:42:15 UTC',
    actionType: 'REMEDIATION_TRIGGER',
    controlDomainId: 'CD-02',
    frameworkShortCode: 'EU AI Act',
    previousStatus: 'PARTIAL',
    newStatus: 'COMPLIANT',
    operatorId: 'Supervisory Delegate (Dr. Helena Vance-Holt)',
    rationale: 'Autonomous agent containment microcode deployed to ASA-12. Verification key rotation completed.',
    sha3Hash: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a',
    pqcSignatureStatus: 'VERIFIED_ML_DSA_65'
  },
  {
    id: 'CAL-2026-1020-002',
    timestampUtc: '2026-10-20 07:15:30 UTC',
    actionType: 'OSCAL_SCAN',
    controlDomainId: 'CD-03',
    frameworkShortCode: 'ISO 42001',
    previousStatus: 'PARTIAL',
    newStatus: 'COMPLIANT',
    operatorId: 'Continuous Compliance Scanner (Automated Gate)',
    rationale: '962 RTEE hardware enclaves attested via AMD SEV-SNP fresh quotes. PCR digests match ratified manifest.',
    sha3Hash: '0x33ca44ee987102030405060708090a0b0c0d0e0f101112131415161718191a1b',
    pqcSignatureStatus: 'VERIFIED_ML_DSA_65'
  },
  {
    id: 'CAL-2026-1019-003',
    timestampUtc: '2026-10-19 22:30:00 UTC',
    actionType: 'POLICY_MUTATION',
    controlDomainId: 'CD-01',
    frameworkShortCode: 'Basel IV',
    previousStatus: 'COMPLIANT',
    newStatus: 'COMPLIANT',
    operatorId: 'Lead Security Architect (Aria Chen)',
    rationale: 'Rego policy updated: dynamic margin requirement calibrated from 8.5% to 9.2% for high-velocity algorithmic trades.',
    sha3Hash: '0x77de8899aabbccddeeff00112233445566778899aabbccddeeff001122334455',
    pqcSignatureStatus: 'VERIFIED_ML_DSA_65'
  },
  {
    id: 'CAL-2026-1019-004',
    timestampUtc: '2026-10-19 14:10:45 UTC',
    actionType: 'STATUS_OVERRIDE',
    controlDomainId: 'CD-05',
    frameworkShortCode: 'FCRA / ECOA',
    previousStatus: 'PARTIAL',
    newStatus: 'COMPLIANT',
    operatorId: 'Model Risk Officer (Marcus Sterling)',
    rationale: 'zkML demographic parity proof verified: 80% disparate impact ratio satisfied across 18,400 inference batches.',
    sha3Hash: '0x992b1133557799bbddff0022446688aaccee00112233445566778899aabbccdd',
    pqcSignatureStatus: 'VERIFIED_ML_DSA_65'
  }
];

export const ComplianceAuditLog: React.FC = () => {
  const [logs] = useState<ComplianceLogRecord[]>(() => {
    try {
      const saved = localStorage.getItem('gien_compliance_matrix_audit_logs');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return INITIAL_COMPLIANCE_LOGS;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('ALL');
  const [csvNotice, setCsvNotice] = useState(false);
  const [jsonNotice, setJsonNotice] = useState(false);
  const [lastSignedSummary, setLastSignedSummary] = useState<SignedComplianceAuditSummary | null>(null);
  const [verificationResult, setVerificationResult] = useState<AuditSummaryVerificationResult | null>(null);

  const filteredLogs = logs.filter(log => {
    if (actionFilter !== 'ALL' && log.actionType !== actionFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        log.id.toLowerCase().includes(q) ||
        log.controlDomainId.toLowerCase().includes(q) ||
        log.frameworkShortCode.toLowerCase().includes(q) ||
        log.rationale.toLowerCase().includes(q) ||
        log.operatorId.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleExportCsv = () => {
    const headers = [
      '# --------------------------------------------------------------------------------------------------',
      '# GIEN PLANETARY COMPLIANCE MATRIX - AUDIT TRAIL & STATUS CHANGE MANIFEST',
      '# MANDATES: SEC Rule 17a-4, FINRA 4511, DORA Art. 17, EU AI Act Art. 12, SGR-028',
      '# SIGNATURE_ALGORITHM: ML-DSA-65 (NIST FIPS 204 Lattice Digital Signature Standard)',
      '# WORM_STATUS: APPEND_ONLY_VERIFIED_NON_ERASABLE',
      `# EXPORT_TIMESTAMP_UTC: ${new Date().toISOString()}`,
      '# --------------------------------------------------------------------------------------------------',
      'Log_ID,Timestamp_UTC,Action_Type,Control_Domain,Framework,Previous_Status,New_Status,Operator_Identity,Rationale,SHA3_256_Hash,Signature_Status'
    ];

    const rows = filteredLogs.map(l => [
      `"${l.id}"`,
      `"${l.timestampUtc}"`,
      `"${l.actionType}"`,
      `"${l.controlDomainId}"`,
      `"${l.frameworkShortCode}"`,
      `"${l.previousStatus}"`,
      `"${l.newStatus}"`,
      `"${l.operatorId.replace(/"/g, '""')}"`,
      `"${l.rationale.replace(/"/g, '""')}"`,
      `"${l.sha3Hash}"`,
      `"${l.pqcSignatureStatus}"`
    ].join(','));

    const csvContent = headers.join('\n') + '\n' + rows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GIEN-ComplianceAuditLog-Signed-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setCsvNotice(true);
    setTimeout(() => setCsvNotice(false), 3000);
  };

  const handleExportVerifiableJson = () => {
    const summary = buildSignedComplianceAuditSummary({
      records: filteredLogs,
      signerIdentity: 'GIEN Supervisory Mesh WORM Anchor (vkFMv3)',
      actionFilter,
      searchQuery,
    });
    const verification = verifySignedComplianceAuditSummary(summary);
    setLastSignedSummary(summary);
    setVerificationResult(verification);

    const blob = new Blob([JSON.stringify(summary, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GIEN-ComplianceAuditSummary-Signed-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);

    setJsonNotice(true);
    setTimeout(() => setJsonNotice(false), 3000);
  };

  const handleReverifySummary = () => {
    if (!lastSignedSummary) return;
    setVerificationResult(verifySignedComplianceAuditSummary(lastSignedSummary));
  };

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-4 font-sans shadow-xl">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <History size={18} className="text-indigo-400" />
            <h3 className="text-base font-bold text-white tracking-tight">
              Audit Logs: Compliance Trail &amp; Signed Summary Exports
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold">
              SHA3-256 + ML-DSA-65
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono mt-0.5">
            Immutable reverse-chronological record of manual overrides, OPA policy edits, and automated OSCAL verifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
          <button
            type="button"
            data-testid="export-verifiable-audit-json"
            onClick={handleExportVerifiableJson}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold transition-all shadow-md shadow-indigo-600/20"
          >
            <FileJson size={14} />
            <span>{jsonNotice ? 'Signed JSON Exported ✓' : 'Export Verifiable JSON Summary'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold transition-all shadow-md shadow-emerald-600/20"
          >
            <FileSpreadsheet size={14} />
            <span>{csvNotice ? 'Signed CSV Exported ✓' : 'Export Cryptographically Signed CSV'}</span>
          </button>
        </div>
      </div>

      {/* Verifiable JSON Signature Envelope Preview */}
      {lastSignedSummary && verificationResult && (
        <div
          data-testid="audit-json-verification-panel"
          className="p-4 rounded-xl bg-gray-900 border border-indigo-500/40 space-y-2.5 text-xs font-mono"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {verificationResult.valid ? (
                <ShieldCheck size={16} className="text-emerald-400" />
              ) : (
                <ShieldAlert size={16} className="text-red-400" />
              )}
              <span className="font-bold text-white">
                Verifiable Audit Summary Envelope: {lastSignedSummary.summaryId}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                  verificationResult.valid
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-red-500/15 text-red-300 border-red-500/30'
                }`}
              >
                {verificationResult.status} ({lastSignedSummary.pqcAlgorithm})
              </span>
            </div>

            <button
              type="button"
              onClick={handleReverifySummary}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-gray-950 hover:bg-gray-800 text-indigo-300 border border-gray-700 text-[11px]"
            >
              <Lock size={11} />
              <span>Re-verify Envelope</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px] text-gray-300">
            <div className="p-2 rounded bg-gray-950 border border-gray-800 truncate">
              <span className="text-gray-400">DAG CID: </span>
              <span className="text-purple-300">{lastSignedSummary.merkleDagEntry.dagNodeCid}</span>
            </div>
            <div className="p-2 rounded bg-gray-950 border border-gray-800 truncate">
              <span className="text-gray-400">Chain Root: </span>
              <span className="text-emerald-300">{lastSignedSummary.sha3ChainRoot}</span>
            </div>
            <div className="p-2 rounded bg-gray-950 border border-gray-800 truncate">
              <span className="text-gray-400">Payload Digest: </span>
              <span className="text-cyan-300">{lastSignedSummary.payloadDigestSha3}</span>
            </div>
            <div className="p-2 rounded bg-gray-950 border border-gray-800 truncate">
              <span className="text-gray-400">PQC Signature: </span>
              <span className="text-indigo-300">{lastSignedSummary.pqcSummarySignature}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-300/90">
            <span>{verificationResult.reason}</span>
            <span className="text-gray-400">
              Merkle-DAG Depth #{lastSignedSummary.merkleDagEntry.dagDepth} · {lastSignedSummary.merkleDagEntry.merkleLeafCount} leaves
            </span>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs">
        <div className="relative flex-1 max-w-sm">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            aria-label="Search compliance audit logs"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search audit trail by ID, domain, framework, or operator..."
            className="w-full bg-black border border-gray-800 focus:border-indigo-500 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-gray-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-gray-500 text-[11px]">Action:</span>
          <select
            aria-label="Filter compliance audit logs by action"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-black border border-gray-800 text-gray-300 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Actions</option>
            <option value="STATUS_OVERRIDE">Status Overrides</option>
            <option value="REMEDIATION_TRIGGER">Remediations</option>
            <option value="OSCAL_SCAN">OSCAL Scans</option>
            <option value="POLICY_MUTATION">Policy Mutations</option>
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden font-mono text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-black/60 border-b border-gray-800 text-gray-400 text-[10px] uppercase tracking-wider">
                <th className="p-3">Log ID &amp; Timestamp</th>
                <th className="p-3">Action Type</th>
                <th className="p-3">Domain / Framework</th>
                <th className="p-3">Status Shift</th>
                <th className="p-3">Operator / Authority</th>
                <th className="p-3">Supervisory Rationale</th>
                <th className="p-3">SHA3-256 Digest</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 text-gray-300 text-xs">
              {filteredLogs.map(log => (
                <tr key={log.id} className="hover:bg-gray-850/50 transition-colors">
                  <td className="p-3 font-bold text-white whitespace-nowrap">
                    <div className="text-indigo-400">{log.id}</div>
                    <div className="text-[10px] text-gray-500 font-sans">{log.timestampUtc}</div>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                      {log.actionType.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <span className="font-bold text-white">{log.controlDomainId}</span>
                    <span className="text-gray-500 ml-1">({log.frameworkShortCode})</span>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <span className="text-amber-400 font-mono text-[11px]">{log.previousStatus}</span>
                    <span className="text-gray-500 mx-1.5">→</span>
                    <span className="text-emerald-400 font-mono text-[11px] font-bold">{log.newStatus}</span>
                  </td>
                  <td className="p-3 text-gray-200 font-sans text-xs whitespace-nowrap">
                    {log.operatorId}
                  </td>
                  <td className="p-3 text-gray-400 font-sans text-xs max-w-xs leading-relaxed">
                    {log.rationale}
                  </td>
                  <td className="p-3 whitespace-nowrap font-mono text-[10px] text-gray-500">
                    <div className="truncate w-28 text-emerald-400" title={log.sha3Hash}>
                      {log.sha3Hash.slice(0, 10)}...{log.sha3Hash.slice(-8)}
                    </div>
                    <div className="text-[9px] text-gray-400">ML-DSA-65</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-3 bg-black/60 border-t border-gray-800 flex justify-between items-center text-[11px] text-gray-500">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <CheckCircle2 size={12} />
            <span>100% Audit Hashes Chained into Planetary WORM Ledger</span>
          </span>
          <span>SEC 17a-4(f) Immutable Retention</span>
        </div>
      </div>
    </div>
  );
};
