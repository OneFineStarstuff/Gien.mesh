import React, { useMemo, useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { RegulatoryAuditSource } from '../../types/index.ts';
import {
  ClipboardList,
  Search,
  Download,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  FileCode2,
} from 'lucide-react';

export const RegulatoryAuditLog: React.FC = () => {
  const { regulatoryAuditLog, clearRegulatoryAuditLog, triggerExportToast } = useGovernance();
  const [sourceFilter, setSourceFilter] = useState<'ALL' | RegulatoryAuditSource>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return regulatoryAuditLog.filter(ev => {
      if (sourceFilter !== 'ALL' && ev.source !== sourceFilter) return false;
      if (
        q &&
        !ev.target.toLowerCase().includes(q) &&
        !ev.summary.toLowerCase().includes(q) &&
        !ev.action.toLowerCase().includes(q) &&
        !ev.actorRole.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [regulatoryAuditLog, sourceFilter, searchQuery]);

  const handleExportJson = () => {
    const filename = `gien-regulatory-interaction-audit-${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            schema: 'GIEN-WORM-INTERACTION-AUDIT-v1',
            exportedAtUtc: new Date().toISOString(),
            recordCount: filteredEvents.length,
            events: filteredEvents,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    triggerExportToast('Regulatory Interaction Audit Trail', 'JSON', filename);
  };

  const outcomeStyle = (outcome: string) => {
    if (outcome === 'PASSED') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    if (outcome === 'WARNING') return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    if (outcome === 'FAILED') return 'bg-red-500/15 text-red-300 border-red-500/30';
    return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
  };

  return (
    <div
      className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-5 font-sans shadow-xl"
      data-testid="regulatory-audit-log"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
            <ClipboardList size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-white tracking-tight">
                Regulatory Interaction Audit Trail
              </h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-bold tabular-nums">
                {regulatoryAuditLog.length} ATTESTED EVENTS
              </span>
            </div>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Immutable WORM-signed chronological log of Compliance Matrix inspections, OPA-Rego simulations, and OSCAL Policy Scanner actions persisted in GovernanceContext.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-colors"
          >
            <Download size={13} />
            <span>Export Audit Trail JSON</span>
          </button>

          <button
            type="button"
            onClick={clearRegulatoryAuditLog}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-red-950/40 text-gray-300 hover:text-red-300 border border-gray-800 hover:border-red-500/40 transition-colors"
          >
            <Trash2 size={13} />
            <span>Clear Log</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-gray-950 p-1 rounded-lg border border-gray-800 text-xs font-mono">
          {(
            [
              { id: 'ALL', label: 'All Sources' },
              { id: 'COMPLIANCE_MATRIX', label: 'Compliance Matrix' },
              { id: 'OSCAL_SCANNER', label: 'OSCAL Scanner' },
              { id: 'IAC_REGO_SCANNER', label: 'IaC Rego Scanner' },
              { id: 'SYSTEMIC_RISK', label: 'Systemic Risk' },
            ] as const
          ).map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSourceFilter(opt.id)}
              className={`px-2.5 py-1 rounded transition-colors ${
                sourceFilter === opt.id
                  ? 'bg-indigo-600 text-white font-bold'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Filter by target, action, role..."
            aria-label="Filter Regulatory Audit Trail"
            className="bg-black border border-gray-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-indigo-500 font-mono w-64"
          />
        </div>
      </div>

      {/* Event Stream */}
      {filteredEvents.length === 0 ? (
        <div className="p-10 rounded-xl bg-gray-950 border border-gray-800 text-center space-y-2">
          <FileCode2 size={24} className="text-gray-600 mx-auto" />
          <p className="text-xs font-mono text-gray-400">
            No regulatory interaction events match the current filter.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
          {filteredEvents.map(ev => (
            <div
              key={ev.id}
              className="p-4 rounded-xl bg-gray-950 border border-gray-800 hover:border-indigo-500/30 transition-colors space-y-2 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                <div className="flex items-center gap-2 flex-wrap">
                  {ev.outcome === 'PASSED' ? (
                    <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                  ) : ev.outcome === 'WARNING' ? (
                    <AlertTriangle size={14} className="text-amber-400 shrink-0" />
                  ) : ev.outcome === 'FAILED' ? (
                    <XCircle size={14} className="text-red-400 shrink-0" />
                  ) : (
                    <FileCode2 size={14} className="text-indigo-400 shrink-0" />
                  )}
                  <span className="font-bold text-white">{ev.action}</span>
                  <span className="px-2 py-0.5 rounded bg-gray-900 border border-gray-800 text-cyan-300 text-[10px]">
                    {ev.source}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-bold ${outcomeStyle(
                      ev.outcome
                    )}`}
                  >
                    {ev.outcome}
                  </span>
                </div>

                <span className="text-[11px] text-gray-400 tabular-nums">{ev.timestamp}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-indigo-300">
                <span>Target: {ev.target}</span>
                <span className="text-gray-600">•</span>
                <span className="text-gray-300">
                  Actor: {ev.delegateName} ({ev.actorRole})
                </span>
              </div>

              <p className="text-gray-300 font-sans leading-relaxed">{ev.summary}</p>

              <div className="pt-1.5 border-t border-gray-900 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-gray-500">
                <span>
                  {ev.id} • {ev.institutionCode}
                </span>
                <span className="text-emerald-400/90 truncate max-w-sm">
                  {ev.merkleDigest}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
