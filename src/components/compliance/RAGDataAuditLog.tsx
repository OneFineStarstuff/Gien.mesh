import React, { useMemo, useState } from 'react';
import {
  INITIAL_RAG_SAMPLES,
  RagDocumentSample,
  RagProvenanceAuditRecord,
  fetchRagProvenanceRecords,
  stepRagRetrievalSamples,
} from '../../utils/ragTelemetry.ts';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  Database,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Clock,
  FileCheck,
} from 'lucide-react';

interface RAGDataAuditLogProps {
  samples?: RagDocumentSample[];
}

export const RAGDataAuditLog: React.FC<RAGDataAuditLogProps> = ({ samples }) => {
  const { lastTickTimestamp } = useGovernance();
  const [localSamples, setLocalSamples] = useState<RagDocumentSample[]>(INITIAL_RAG_SAMPLES);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'VERIFIED' | 'STALE' | 'UNVERIFIED'>('ALL');
  const [refreshTick, setRefreshTick] = useState(0);
  const [lastFetchedUtc, setLastFetchedUtc] = useState<string>(lastTickTimestamp);

  const activeSamples = samples ?? localSamples;

  const records: RagProvenanceAuditRecord[] = useMemo(
    () => fetchRagProvenanceRecords(activeSamples, statusFilter),
    [activeSamples, statusFilter]
  );

  const handleFetchRecords = () => {
    const nowUtc = new Date().toISOString().slice(11, 19) + ' UTC';
    const nextTick = refreshTick + 1;
    setRefreshTick(nextTick);
    setLastFetchedUtc(nowUtc);
    if (!samples) {
      setLocalSamples(prev => stepRagRetrievalSamples(prev, nextTick, nowUtc));
    }
  };

  const statusBadgeMap = (status: RagProvenanceAuditRecord['verificationStatus']) => {
    if (status === 'VERIFIED') return 'VERIFIED';
    if (status === 'STALE') return 'PARTIAL';
    return 'NON_COMPLIANT';
  };

  return (
    <section
      aria-label="RAG Data Provenance Audit Log"
      className="bg-gray-900/95 border border-gray-800 rounded-xl p-5 space-y-4 shadow-xl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <Database size={18} />
          </div>
          <div>
            <h3 className="text-sm lg:text-base font-bold text-white font-mono flex items-center gap-2">
              <span>RAGDataAuditLog — Document Provenance Registry</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                MOCK SERVICE FEED
              </span>
            </h3>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Retrieved document timestamps, hardware verifier enclaves, and Merkle provenance verification status.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-gray-400 flex items-center gap-1">
            <Clock size={12} className="text-indigo-400" />
            Synced: {lastFetchedUtc}
          </span>
          <button
            type="button"
            onClick={handleFetchRecords}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold transition-colors"
          >
            <RefreshCw size={13} />
            <span>Fetch Provenance Records</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-1 bg-gray-950 p-1 rounded-lg border border-gray-800" role="group" aria-label="Filter provenance status">
          {(['ALL', 'VERIFIED', 'STALE', 'UNVERIFIED'] as const).map(st => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded transition-colors ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white font-bold'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <span className="text-gray-400 text-[11px]">
          Showing <strong className="text-white">{records.length}</strong> provenance records
        </span>
      </div>

      {/* Audit Records Table */}
      <div className="bg-gray-950 border border-gray-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="sticky top-0 bg-gray-900 border-b border-gray-800 text-[10px] uppercase text-gray-400">
              <tr>
                <th className="py-2.5 px-3">Audit ID</th>
                <th className="py-2.5 px-3">Retrieved Document &amp; Source</th>
                <th className="py-2.5 px-3">Timestamp (UTC)</th>
                <th className="py-2.5 px-3">Verifier Enclave</th>
                <th className="py-2.5 px-3">Merkle Digest</th>
                <th className="py-2.5 px-3">Verification Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/70 text-gray-300">
              {records.map(rec => (
                <tr key={rec.auditId} className="hover:bg-gray-900/50 transition-colors">
                  <td className="py-2.5 px-3 font-bold text-indigo-300 whitespace-nowrap">
                    {rec.auditId}
                    <div className="text-[10px] text-gray-500">{rec.documentId}</div>
                  </td>
                  <td className="py-2.5 px-3 min-w-[220px]">
                    <div className="text-white font-sans font-semibold">{rec.docTitle}</div>
                    <div className="text-[10px] text-gray-400">{rec.corpusSource} • {rec.jurisdiction}</div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-gray-300">
                    <div>{rec.retrievedAtUtc}</div>
                    <div className="text-[10px] text-gray-500">{rec.retrievalLatencyMs}ms • {rec.confidenceScore}% conf</div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-cyan-300">
                    {rec.verifierNode}
                  </td>
                  <td className="py-2.5 px-3 text-[11px] text-emerald-400 whitespace-nowrap">
                    {rec.merkleDigest.slice(0, 12)}...{rec.merkleDigest.slice(-6)}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      {rec.verificationStatus === 'VERIFIED' ? (
                        <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                      ) : rec.verificationStatus === 'STALE' ? (
                        <AlertTriangle size={13} className="text-amber-400 shrink-0" />
                      ) : (
                        <ShieldAlert size={13} className="text-red-400 shrink-0" />
                      )}
                      <StatusBadge status={statusBadgeMap(rec.verificationStatus)} size="xs" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-3.5 py-2 bg-gray-900/70 border-t border-gray-800 flex items-center justify-between text-[11px] font-mono text-gray-400">
          <span className="flex items-center gap-1.5">
            <FileCheck size={13} className="text-emerald-400" />
            SHA3-256 vector shard attestation enforced on high-assurance queries
          </span>
          <span className="text-indigo-400">NIST AI 600-1 Provenance Log</span>
        </div>
      </div>
    </section>
  );
};
