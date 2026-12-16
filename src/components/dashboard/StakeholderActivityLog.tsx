import React, { useMemo, useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { StakeholderActivityLogItem, Role } from '../../types/index.ts';
import {
  History,
  Clock,
  Search,
  Download,
  Trash2,
  CheckCircle2,
  Lock,
  ArrowRight,
  FileSpreadsheet,
  ArrowUpDown,
} from 'lucide-react';

export interface StakeholderActivityLogProps {
  className?: string;
  roleFilter?: Role;
  maxItems?: number;
  showExportControls?: boolean;
}

export const StakeholderActivityLog: React.FC<StakeholderActivityLogProps> = ({
  className = '',
  roleFilter,
  maxItems,
  showExportControls = true,
}) => {
  const { stakeholderActivityLog, clearStakeholderActivityLog, triggerExportToast } = useGovernance();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAction, setSelectedAction] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'NEWEST_FIRST' | 'OLDEST_FIRST'>('NEWEST_FIRST');

  const filteredLogs = useMemo(() => {
    const filtered = stakeholderActivityLog.filter(item => {
      if (roleFilter && item.role !== roleFilter) return false;
      if (selectedAction !== 'ALL' && item.action !== selectedAction) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          item.delegateName.toLowerCase().includes(q) ||
          item.institutionCode.toLowerCase().includes(q) ||
          item.details.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.role.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      const cmp = a.timestamp.localeCompare(b.timestamp);
      return sortOrder === 'NEWEST_FIRST' ? -cmp : cmp;
    });

    return sorted;
  }, [stakeholderActivityLog, roleFilter, selectedAction, searchQuery, sortOrder]);

  const visibleLogs = maxItems ? filteredLogs.slice(0, maxItems) : filteredLogs;

  const getActionBadge = (action: StakeholderActivityLogItem['action']) => {
    switch (action) {
      case 'CLEARANCE_CHANGED':
        return {
          label: 'Clearance Escalation',
          color: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
        };
      case 'AUTHORITY_UPDATED':
        return {
          label: 'Sectoral Authority',
          color: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
        };
      case 'FREQUENCY_MODIFIED':
        return {
          label: 'Cadence Modified',
          color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        };
      case 'PREFERENCES_RESET':
        return {
          label: 'Preferences Reset',
          color: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        };
      case 'ORGANIZATION_UPDATED':
        return {
          label: 'Affiliation Updated',
          color: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
        };
      case 'PROFILE_SAVED':
      default:
        return {
          label: 'Profile Persisted',
          color: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
        };
    }
  };

  const exportActivityCSV = () => {
    const headers = [
      'Log ID',
      'Timestamp UTC',
      'Role',
      'Delegate Name',
      'Institution Code',
      'Action',
      'Details',
      'Previous Value',
      'New Value',
      'PQC Attestation Digest',
    ];
    const rows = filteredLogs.map(item => [
      `"${item.id}"`,
      `"${item.timestamp}"`,
      `"${item.role}"`,
      `"${item.delegateName}"`,
      `"${item.institutionCode}"`,
      `"${item.action}"`,
      `"${item.details.replace(/"/g, '""')}"`,
      `"${item.previousValue || ''}"`,
      `"${item.newValue || ''}"`,
      `"${item.pqcAttestationDigest}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `GIEN-Stakeholder-Audit-Traceability-${Date.now()}.csv`;
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    triggerExportToast('Stakeholder Activity Audit Log', 'CSV', filename);
  };

  const exportActivityJSON = () => {
    const auditPayload = {
      $schema: 'https://gien.mesh/schemas/stakeholder-activity-audit-v1.json',
      exportType: 'STAKEHOLDER_PROFILE_MODIFICATION_AUDIT_TRAIL',
      regulatoryBasis: 'Protocol SGR-028 §4.4 & SEC Rule 17a-4(f)',
      exportedAtUtc: new Date().toISOString(),
      totalRecords: filteredLogs.length,
      pqcSignatureStandard: 'ML-DSA-65 (NIST FIPS 204)',
      records: filteredLogs,
    };

    const blob = new Blob([JSON.stringify(auditPayload, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `GIEN-Stakeholder-Audit-Traceability-${Date.now()}.json`;
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    triggerExportToast('Stakeholder Activity Audit JSON', 'JSON', filename);
  };

  return (
    <section
      aria-label="Stakeholder Activity Chronological Audit Timeline"
      className={`bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-4 font-sans text-xs ${className}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
            <History size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-white tracking-tight">
                Stakeholder Profile Audit &amp; Modification Traceability Log
              </h3>
              <span className="text-[11px] font-mono text-indigo-400">
                SGR-028 §4.4 · {filteredLogs.length} events
              </span>
            </div>
            <p className="text-[11px] text-gray-400 font-mono mt-0.5">
              Scrollable chronological ledger of clearance modifications, authority shifts, and telemetry cadences
            </p>
          </div>
        </div>

        {showExportControls && (
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <button
              type="button"
              onClick={() => setSortOrder(prev => (prev === 'NEWEST_FIRST' ? 'OLDEST_FIRST' : 'NEWEST_FIRST'))}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800 text-xs font-semibold transition-colors whitespace-nowrap"
              title="Toggle chronological timeline order"
            >
              <ArrowUpDown size={13} className="text-cyan-400" />
              <span>{sortOrder === 'NEWEST_FIRST' ? 'Newest First' : 'Oldest First'}</span>
            </button>
            <button
              type="button"
              onClick={exportActivityJSON}
              disabled={filteredLogs.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-xs font-semibold transition-all disabled:opacity-40 whitespace-nowrap"
              title="Export historical profile changes as structured JSON audit file"
            >
              <Download size={13} className="text-indigo-400" />
              <span>Export Audit JSON</span>
            </button>
            <button
              type="button"
              onClick={exportActivityCSV}
              disabled={filteredLogs.length === 0}
              aria-label="Download CSV"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800 hover:border-emerald-500/40 text-xs font-semibold transition-all disabled:opacity-40 whitespace-nowrap"
              title="Download currently filtered stakeholder audit trail as CSV"
            >
              <FileSpreadsheet size={13} className="text-emerald-400" />
              <span>Download CSV</span>
            </button>
            {stakeholderActivityLog.length > 0 && (
              <button
                type="button"
                onClick={clearStakeholderActivityLog}
                aria-label="Clear stakeholder activity log"
                className="p-1.5 rounded-lg bg-gray-900 hover:bg-red-950/40 text-gray-400 hover:text-red-400 border border-gray-800 transition-colors"
                title="Clear activity log"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={13} className="absolute left-3 top-2.5 text-gray-500" />
          <input
            type="text"
            aria-label="Search stakeholder audit timeline"
            placeholder="Search by delegate, role, action, or institution..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-gray-900 border border-gray-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-indigo-500 font-mono"
          />
        </div>

        <select
          aria-label="Filter stakeholder modifications by action"
          value={selectedAction}
          onChange={e => setSelectedAction(e.target.value)}
          className="bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-gray-300 font-mono focus:outline-none focus:border-indigo-500"
        >
          <option value="ALL">All Actions</option>
          <option value="CLEARANCE_CHANGED">Clearance Escalation</option>
          <option value="ORGANIZATION_UPDATED">Affiliation Updated</option>
          <option value="AUTHORITY_UPDATED">Sectoral Authority</option>
          <option value="FREQUENCY_MODIFIED">Cadence Modified</option>
          <option value="PREFERENCES_RESET">Preferences Reset</option>
          <option value="PROFILE_SAVED">Profile Persisted</option>
        </select>
      </div>

      {/* Scrollable Chronological Timeline View */}
      <div
        className="pt-2 max-h-80 overflow-y-auto pr-1"
        data-testid="stakeholder-activity-timeline"
      >
        {visibleLogs.length === 0 ? (
          <div className="py-12 text-center text-gray-500 space-y-2">
            <CheckCircle2 size={32} className="mx-auto text-gray-600" />
            <p className="text-xs font-medium text-gray-400">No profile modifications recorded</p>
            <p className="text-[11px] font-mono text-gray-500">
              Modifications made in User Profile Settings will appear chronologically here.
            </p>
          </div>
        ) : (
          <ol className="relative border-l border-gray-800 ml-4 space-y-4 pb-2">
            {visibleLogs.map(item => {
              const badge = getActionBadge(item.action);

              return (
                <li key={item.id} className="relative pl-6 group">
                  {/* Timeline Node Marker */}
                  <div
                    aria-hidden="true"
                    className="absolute -left-2 top-2 w-4 h-4 rounded-full bg-gray-950 border border-indigo-500/70 flex items-center justify-center group-hover:border-cyan-400 transition-colors"
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 group-hover:bg-cyan-300" />
                  </div>

                  {/* Card Container */}
                  <div className="p-3.5 rounded-xl bg-gray-900/60 border border-gray-800 hover:border-gray-700 transition-colors space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${badge.color}`}>
                          {badge.label}
                        </span>
                        <span className="text-[11px] font-mono text-indigo-300 font-semibold">
                          {item.role}
                        </span>
                        <span className="text-gray-600 text-xs" aria-hidden="true">·</span>
                        <span className="text-[11px] font-sans font-medium text-white">
                          {item.delegateName}
                        </span>
                        <span className="text-[10px] font-mono text-gray-400">
                          ({item.institutionCode})
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-gray-400 tabular-nums">
                        <Clock size={11} />
                        <span>{item.timestamp}</span>
                      </div>
                    </div>

                    <p className="text-xs text-gray-300 font-sans leading-relaxed">
                      {item.details}
                    </p>

                    {(item.previousValue || item.newValue) && (
                      <div className="p-2 rounded-lg bg-gray-950/80 border border-gray-800 flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
                        <span className="text-gray-400">Transition:</span>
                        <span className="text-amber-400/90 line-through">
                          {item.previousValue || 'N/A'}
                        </span>
                        <ArrowRight size={11} className="text-gray-400" />
                        <span className="text-emerald-400 font-bold">
                          {item.newValue || 'N/A'}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1 border-t border-gray-800 text-[10px] font-mono text-gray-400">
                      <span className="flex items-center gap-1 text-gray-400">
                        <Lock size={10} className="text-indigo-400" />
                        <span>WORM Root Attestation:</span>
                      </span>
                      <span className="text-cyan-300 font-mono truncate max-w-[280px] tabular-nums">
                        {item.pqcAttestationDigest}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
};
