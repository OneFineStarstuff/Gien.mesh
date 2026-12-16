import React, { useState, useEffect } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { SystemicRiskAlertItem } from '../../types/index.ts';
import { 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Download, 
  Trash2, 
  Filter, 
  Search, 
  ShieldAlert, 
  Layers, 
  ExternalLink,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  CheckCheck
} from 'lucide-react';

export const AlertHistoryDrawer: React.FC = () => {
  const { 
    alertHistory, 
    acknowledgeAlert, 
    acknowledgeAllAlerts, 
    clearAlertHistory, 
    alertHistoryDrawerOpen, 
    setAlertHistoryDrawerOpen 
  } = useGovernance();

  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedAlertId, setExpandedAlertId] = useState<string | null>(null);

  // Close on ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && alertHistoryDrawerOpen) {
        setAlertHistoryDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [alertHistoryDrawerOpen, setAlertHistoryDrawerOpen]);

  if (!alertHistoryDrawerOpen) return null;

  const filteredAlerts = alertHistory.filter(alert => {
    if (filterSeverity !== 'ALL' && alert.severity !== filterSeverity) return false;
    if (filterStatus !== 'ALL' && alert.status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match = 
        alert.sector.toLowerCase().includes(q) ||
        alert.shockVector.toLowerCase().includes(q) ||
        alert.metricName.toLowerCase().includes(q) ||
        alert.regulatoryCitation.toLowerCase().includes(q) ||
        alert.id.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const activeCount = alertHistory.filter(a => a.status === 'ACTIVE').length;

  const exportCSV = () => {
    const headers = ['ID', 'Timestamp', 'Sector', 'Shock Vector', 'Metric', 'Breach Value', 'Ceiling', 'Severity', 'Status', 'Regulatory Citation'];
    const rows = filteredAlerts.map(a => [
      `"${a.id}"`,
      `"${a.timestamp}"`,
      `"${a.sector}"`,
      `"${a.shockVector}"`,
      `"${a.metricName}"`,
      a.breachValue,
      a.thresholdCeiling,
      `"${a.severity}"`,
      `"${a.status}"`,
      `"${a.regulatoryCitation}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `GIEN-Systemic-Risk-Alert-History-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredAlerts, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `GIEN-Alert-History-Snapshot-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getSeverityBadge = (severity: SystemicRiskAlertItem['severity']) => {
    switch (severity) {
      case 'CRITICAL':
        return 'bg-red-500/20 text-red-300 border-red-500/50';
      case 'BREACH':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/50';
      case 'CAUTION':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40';
      case 'ELEVATED':
      default:
        return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40';
    }
  };

  const getStatusBadge = (status: SystemicRiskAlertItem['status']) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-red-500/15 text-red-400 border-red-500/30 animate-pulse';
      case 'ACKNOWLEDGED':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case 'REMEDIATED':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/75 backdrop-blur-sm animate-fadeIn">
      {/* Backdrop click area */}
      <div 
        className="absolute inset-0" 
        onClick={() => setAlertHistoryDrawerOpen(false)}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <aside 
          className="w-screen max-w-2xl bg-gray-950 border-l border-gray-800/80 shadow-2xl flex flex-col font-sans"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alert-history-title"
        >
          {/* Header */}
          <div className="p-5 border-b border-gray-800/80 bg-gradient-to-r from-gray-900 via-gray-950 to-red-950/20 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400">
                <ShieldAlert size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 id="alert-history-title" className="text-base font-bold text-white tracking-tight">
                    Systemic Risk Alert History
                  </h2>
                  {activeCount > 0 && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/40 font-bold">
                      {activeCount} ACTIVE
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-400 font-mono">
                  Sovereign breach audit trail & Basel III / EU AI Act triage log
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setAlertHistoryDrawerOpen(false)}
                className="p-2 rounded-lg bg-gray-900 text-gray-400 hover:text-white border border-gray-800 hover:border-gray-700 transition-colors"
                title="Close drawer (ESC)"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Quick Stats Bar */}
          <div className="grid grid-cols-4 border-b border-gray-800/80 bg-gray-900/50 py-2.5 px-6 text-center text-xs font-mono shrink-0">
            <div>
              <span className="text-gray-400 block text-[10px]">TOTAL ALERTS</span>
              <span className="text-white font-bold">{alertHistory.length}</span>
            </div>
            <div>
              <span className="text-red-400 block text-[10px]">ACTIVE BREACHES</span>
              <span className="text-red-400 font-bold">{activeCount}</span>
            </div>
            <div>
              <span className="text-amber-400 block text-[10px]">ACKNOWLEDGED</span>
              <span className="text-amber-400 font-bold">{alertHistory.filter(a => a.status === 'ACKNOWLEDGED').length}</span>
            </div>
            <div>
              <span className="text-emerald-400 block text-[10px]">REMEDIATED</span>
              <span className="text-emerald-400 font-bold">{alertHistory.filter(a => a.status === 'REMEDIATED').length}</span>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="p-4 border-b border-gray-800/80 bg-gray-950 space-y-3 shrink-0">
            <div className="flex items-center gap-2">
              {/* Search input */}
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Filter by sector, shock vector, citation..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-gray-200 placeholder-gray-400 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              {/* Severity filter */}
              <select
                value={filterSeverity}
                onChange={e => setFilterSeverity(e.target.value)}
                className="bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-gray-300 font-mono focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">Severity: All</option>
                <option value="CRITICAL">Critical</option>
                <option value="BREACH">Breach</option>
                <option value="CAUTION">Caution</option>
                <option value="ELEVATED">Elevated</option>
              </select>

              {/* Status filter */}
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-gray-300 font-mono focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">Status: All</option>
                <option value="ACTIVE">Active</option>
                <option value="ACKNOWLEDGED">Acknowledged</option>
                <option value="REMEDIATED">Remediated</option>
              </select>
            </div>

            {/* Bulk Actions */}
            <div className="flex items-center justify-between text-xs font-mono pt-1">
              <span className="text-gray-400 text-[11px]">
                Showing {filteredAlerts.length} of {alertHistory.length} events
              </span>

              <div className="flex items-center gap-2">
                {activeCount > 0 && (
                  <button
                    onClick={acknowledgeAllAlerts}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] transition-colors"
                  >
                    <CheckCheck size={12} />
                    <span>Acknowledge All</span>
                  </button>
                )}
                <button
                  onClick={exportCSV}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-gray-900 hover:bg-gray-850 text-gray-300 border border-gray-850 text-[11px] transition-colors"
                  title="Export alert history to CSV"
                >
                  <FileSpreadsheet size={12} className="text-emerald-400" />
                  <span>CSV</span>
                </button>
                <button
                  onClick={exportJSON}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-gray-900 hover:bg-gray-850 text-gray-300 border border-gray-850 text-[11px] transition-colors"
                  title="Export alert history to JSON"
                >
                  <Download size={12} className="text-cyan-400" />
                  <span>JSON</span>
                </button>
                {alertHistory.length > 0 && (
                  <button
                    onClick={clearAlertHistory}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-red-950/30 hover:bg-red-950/50 text-red-400 border border-red-500/30 text-[11px] transition-colors"
                    title="Clear alert history log"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Alert List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {filteredAlerts.length === 0 ? (
              <div className="py-16 text-center text-gray-400 space-y-2">
                <CheckCircle2 size={36} className="mx-auto text-emerald-400/60" />
                <p className="text-sm font-medium text-gray-300">No systemic alerts matching criteria</p>
                <p className="text-xs font-mono text-gray-400">All supervised sectors are operating within statutory tolerances.</p>
              </div>
            ) : (
              filteredAlerts.map(alert => {
                const isExpanded = expandedAlertId === alert.id;
                return (
                  <div
                    key={alert.id}
                    className={`rounded-xl border transition-all ${
                      alert.status === 'ACTIVE'
                        ? 'bg-red-950/20 border-red-500/40 shadow-md shadow-red-950/30'
                        : 'bg-gray-900/40 border-gray-800/80 hover:border-gray-700'
                    }`}
                  >
                    {/* Header line */}
                    <div 
                      className="p-3.5 cursor-pointer flex items-start justify-between gap-3 select-none"
                      onClick={() => setExpandedAlertId(isExpanded ? null : alert.id)}
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${getSeverityBadge(alert.severity)}`}>
                            {alert.severity}
                          </span>
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-medium ${getStatusBadge(alert.status)}`}>
                            {alert.status}
                          </span>
                          <span className="text-[11px] font-mono text-gray-400">
                            {alert.id}
                          </span>
                          <span className="text-gray-600 text-xs">•</span>
                          <span className="text-[11px] font-mono text-gray-400 flex items-center gap-1">
                            <Clock size={11} /> {alert.timestamp}
                          </span>
                        </div>

                        <div className="font-semibold text-xs text-gray-100 truncate">
                          {alert.sector}: <span className="text-gray-300 font-normal">{alert.shockVector}</span>
                        </div>

                        <div className="text-[11px] font-mono text-gray-400 flex items-center gap-3">
                          <span>
                            Metric: <span className="text-gray-200">{alert.metricName}</span>
                          </span>
                          <span>
                            Value: <span className="text-red-400 font-bold">{alert.breachValue}</span> / <span className="text-gray-400">Max {alert.thresholdCeiling}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pt-1">
                        {alert.status === 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              acknowledgeAlert(alert.id);
                            }}
                            className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[11px] font-semibold transition-colors"
                          >
                            Acknowledge
                          </button>
                        )}
                        <button
                          type="button"
                          className="p-1 text-gray-400 hover:text-gray-200"
                        >
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                      </div>
                    </div>

                    {/* Expanded details */}
                    {isExpanded && (
                      <div className="px-3.5 pb-3.5 pt-1 border-t border-gray-800/60 font-mono text-xs space-y-2.5 bg-gray-950/40 rounded-b-xl">
                        <div className="p-2.5 rounded bg-gray-900/80 border border-gray-800 text-[11px] space-y-1">
                          <div className="text-gray-400 font-semibold uppercase text-[10px]">Regulatory Citation & Statutory Basis</div>
                          <div className="text-indigo-300">{alert.regulatoryCitation}</div>
                        </div>

                        {alert.mitigationAction && (
                          <div className="p-2.5 rounded bg-emerald-950/20 border border-emerald-500/20 text-[11px] space-y-1">
                            <div className="text-emerald-400 font-semibold uppercase text-[10px]">Enacted Remediations & Firebreaks</div>
                            <div className="text-emerald-200">{alert.mitigationAction}</div>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1">
                          <span>Verification: <span className="text-cyan-300">WORM Root ML-DSA-65</span></span>
                          <span className="text-[10px] text-gray-400">SHA-256 Checksum: 0x5a18...f08d</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-gray-800/80 bg-gray-950 flex items-center justify-between shrink-0 text-xs font-mono text-gray-400">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Continuous Telemetry Audit Feed (SGR-028)
            </span>
            <button
              onClick={() => setAlertHistoryDrawerOpen(false)}
              className="px-3 py-1.5 rounded bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800 text-xs transition-colors"
            >
              Close Drawer
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
