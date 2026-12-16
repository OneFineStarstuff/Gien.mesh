import React, { useMemo, useState } from 'react';
import {
  PqcWormLogEntry,
  SignedWormManifest,
  generateSignedWormManifest,
  verifyWormLogSignature,
} from '../../utils/cryptoSigner.ts';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  Lock,
  ShieldCheck,
  Search,
  Download,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  FileCheck2,
} from 'lucide-react';

export const PqcWormLogViewer: React.FC = () => {
  const { wormLogEntries, state, personaMetadata, triggerExportToast } = useGovernance();
  const [searchQuery, setSearchQuery] = useState('');
  const [algFilter, setAlgFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(wormLogEntries[0]?.id || null);
  const [verifiedNoticeMap, setVerifiedNoticeMap] = useState<Record<string, string>>({});
  const [lastManifest, setLastManifest] = useState<SignedWormManifest | null>(null);

  const filteredEntries = useMemo(() => {
    return wormLogEntries.filter(entry => {
      if (algFilter !== 'ALL' && entry.pqcAlgorithm !== algFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          entry.id.toLowerCase().includes(q) ||
          entry.actionTitle.toLowerCase().includes(q) ||
          entry.actorName.toLowerCase().includes(q) ||
          entry.merkleLeafHash.toLowerCase().includes(q) ||
          entry.eventId.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [wormLogEntries, algFilter, searchQuery]);

  const handleVerifyEntry = (entry: PqcWormLogEntry) => {
    const result = verifyWormLogSignature(entry);
    setVerifiedNoticeMap(prev => ({
      ...prev,
      [entry.id]: `${result.status}: ${result.reason}`,
    }));
  };

  const handleDownloadSignedManifest = () => {
    const exporterName = personaMetadata[state.role]?.delegateName || `${state.role} Delegate`;
    const manifest = generateSignedWormManifest(filteredEntries, exporterName, state.role);
    setLastManifest(manifest);

    const filename = `GIEN-PQC-WORM-SignedManifest-${manifest.manifestId}.json`;
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    triggerExportToast('Signed PQC WORM Audit Manifest', 'JSON', filename);
  };

  return (
    <section
      aria-label="PQC WORM Immutable Audit Log Viewer"
      className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4 shadow-xl"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <Lock size={18} />
          </div>
          <div>
            <h3 className="text-sm lg:text-base font-bold text-white font-mono flex flex-wrap items-center gap-2">
              <span>PqcWormLogViewer — Immutable Governance Audit Ledger</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                SEC 17a-4 WORM LOCKED
              </span>
            </h3>
            <p className="text-xs text-gray-400 font-mono">
              Write-Once-Read-Many append-only governance ledger with cryptographic ML-DSA / SLH-DSA signature verification and regulator manifest export.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadSignedManifest}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold transition-colors shadow-md shadow-indigo-600/20 self-start lg:self-auto"
        >
          <Download size={14} />
          <span>Download Signed Cryptographic Manifest</span>
        </button>
      </div>

      {/* Manifest Export Confirmation Banner */}
      {lastManifest && (
        <div className="p-3.5 rounded-xl bg-indigo-950/30 border border-indigo-500/40 font-mono text-xs space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-indigo-200">
            <span className="font-bold flex items-center gap-1.5">
              <FileCheck2 size={14} className="text-emerald-400" />
              Signed Manifest Generated: {lastManifest.manifestId} ({lastManifest.verifiedCount}/{lastManifest.entryCount} entries verified)
            </span>
            <span className="text-[10px] text-emerald-400">{lastManifest.pqcAlgorithm} SIGNED</span>
          </div>
          <div className="text-[11px] text-gray-300 break-all">
            Manifest SHA3: {lastManifest.manifestDigestSha3}
          </div>
          <div className="text-[11px] text-emerald-400 break-all">
            Signature: {lastManifest.pqcManifestSignature}
          </div>
        </div>
      )}

      {/* Search & Algorithm Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs">
        <div className="relative flex-1 max-w-md">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search WORM ID, action, actor, or Merkle hash..."
            className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-lg pl-8 pr-3 py-1.5 text-white placeholder:text-gray-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="worm-alg-filter" className="text-gray-400 text-[11px]">
            Algorithm:
          </label>
          <select
            id="worm-alg-filter"
            value={algFilter}
            onChange={(e) => setAlgFilter(e.target.value)}
            className="bg-gray-950 border border-gray-800 text-gray-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All PQC Primitives</option>
            <option value="ML-DSA-65">ML-DSA-65</option>
            <option value="ML-DSA-87">ML-DSA-87</option>
            <option value="SLH-DSA-SHA2-128s">SLH-DSA-SHA2-128s</option>
          </select>
        </div>
      </div>

      {/* Entries List */}
      <div className="space-y-2.5 font-mono text-xs">
        {filteredEntries.map(entry => {
          const check = verifyWormLogSignature(entry);
          const isExpanded = expandedId === entry.id;
          const manualMsg = verifiedNoticeMap[entry.id];

          return (
            <div
              key={entry.id}
              className="bg-gray-950 border border-gray-800 rounded-xl p-3.5 space-y-2.5"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                    aria-expanded={isExpanded}
                    aria-label={`Inspect WORM payload for ${entry.id}`}
                    className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white mt-0.5"
                  >
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-indigo-300">{entry.id}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-gray-900 border border-gray-700 text-gray-300">
                        Block #{entry.blockHeight}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
                        {entry.pqcAlgorithm}
                      </span>
                      {entry.zkProofHash && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/15 border border-purple-500/30 text-purple-300">
                          zk-SNARK ATTACHED
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-sans font-semibold text-white mt-1">
                      {entry.actionTitle}
                    </div>
                    <div className="text-[11px] text-gray-400 mt-0.5">
                      Actor: <span className="text-gray-200">{entry.actorName}</span> ({entry.actorRole}) • {entry.timestampUtc}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-bold flex items-center gap-1 ${
                      check.valid
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-red-500/10 text-red-400 border-red-500/40'
                    }`}
                  >
                    {check.valid ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
                    <span>{check.status}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => handleVerifyEntry(entry)}
                    className="px-2.5 py-1 rounded-lg bg-gray-900 hover:bg-gray-800 text-indigo-300 border border-indigo-500/30 text-[11px] font-bold transition-colors flex items-center gap-1"
                  >
                    <ShieldCheck size={12} />
                    <span>Verify Signature</span>
                  </button>
                </div>
              </div>

              {manualMsg && (
                <div className="p-2 rounded bg-emerald-950/30 border border-emerald-500/30 text-[11px] text-emerald-300">
                  {manualMsg}
                </div>
              )}

              {isExpanded && (
                <div className="p-3 rounded-lg bg-black border border-gray-800 space-y-1.5 text-[11px]">
                  <div className="flex justify-between text-gray-400">
                    <span>Retention Class:</span>
                    <span className="text-cyan-300 font-bold">{entry.retentionClass} (LOCKED)</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Merkle Leaf Hash:</span>
                    <span className="text-emerald-400 break-all">{entry.merkleLeafHash}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Parent Root Hash:</span>
                    <span className="text-gray-300 break-all">{entry.parentRootHash}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">PQC Lattice Signature:</span>
                    <span className="text-indigo-300 break-all">{entry.pqcSignature}</span>
                  </div>
                  {entry.zkProofHash && (
                    <div>
                      <span className="text-gray-500 block">Attached zk-SNARK Proof ({entry.zkCircuit}):</span>
                      <span className="text-purple-300 break-all">{entry.zkProofHash}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
