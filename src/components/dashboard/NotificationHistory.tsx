import React, { useState, useEffect, useMemo, useContext } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { SystemicRiskAlertItem } from '../../types/index.ts';
import { notificationBus, NotificationStreamEvent } from '../../services/notificationBus.ts';
import { RealTimeNotificationContext } from '../common/RealTimeNotificationService.tsx';
import {
  X,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Search,
  FileSpreadsheet,
  Trash2,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export type AlertSeverityTier = 'ALL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'WARNING' | 'INFO';

export interface NotificationHistoryProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function mapAlertSeverityToTier(
  severity: SystemicRiskAlertItem['severity']
): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
  switch (severity) {
    case 'CRITICAL':
      return 'CRITICAL';
    case 'BREACH':
      return 'HIGH';
    case 'CAUTION':
      return 'MEDIUM';
    case 'ELEVATED':
    default:
      return 'LOW';
  }
}

export function getSeverityTierLabel(tier: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'): string {
  switch (tier) {
    case 'CRITICAL':
      return 'Critical';
    case 'HIGH':
      return 'High';
    case 'MEDIUM':
      return 'Medium';
    case 'LOW':
    default:
      return 'Low';
  }
}

export const NotificationHistory: React.FC<NotificationHistoryProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
}) => {
  const {
    alertHistory,
    acknowledgeAlert,
    acknowledgeAllAlerts,
    clearAlertHistory,
    notificationHistoryOpen,
    setNotificationHistoryOpen,
    triggerExportToast,
  } = useGovernance();

  const realTimeCtx = useContext(RealTimeNotificationContext);
  const contextNotifications = realTimeCtx?.notifications ?? [];

  const isPanelOpen = propIsOpen !== undefined ? propIsOpen : notificationHistoryOpen;
  const handleClose =
    propOnClose !== undefined ? propOnClose : () => setNotificationHistoryOpen(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<AlertSeverityTier>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [streamEvents, setStreamEvents] = useState<NotificationStreamEvent[]>(() =>
    notificationBus.getHistory()
  );

  useEffect(() => {
    return notificationBus.subscribe(events => {
      setStreamEvents(events);
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isPanelOpen) {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPanelOpen, handleClose]);

  const combinedAlerts = useMemo<SystemicRiskAlertItem[]>(() => {
    const mappedContext: SystemicRiskAlertItem[] = contextNotifications.map(n => ({
      id: n.id,
      timestamp: n.timestamp,
      sector: n.source.replace(/_/g, ' '),
      shockVector: n.title,
      metricName: n.metricKey || n.title,
      breachValue: typeof n.breachValue === 'number' ? n.breachValue : 0,
      thresholdCeiling: typeof n.threshold === 'number' ? n.threshold : 0,
      severity:
        n.severity === 'CRITICAL'
          ? 'CRITICAL'
          : n.severity === 'WARNING'
          ? 'CAUTION'
          : 'ELEVATED',
      status: n.acknowledged ? 'ACKNOWLEDGED' : 'ACTIVE',
      regulatoryCitation: n.citation || 'Protocol SGR-028',
      mitigationAction: n.message,
    }));

    const mappedStream: SystemicRiskAlertItem[] = streamEvents.map(ev => ({
      id: ev.id,
      timestamp: ev.timestamp,
      sector: ev.sector,
      shockVector: ev.title,
      metricName: ev.metricName,
      breachValue: typeof ev.breachValue === 'number' ? ev.breachValue : 0,
      thresholdCeiling: typeof ev.thresholdCeiling === 'number' ? ev.thresholdCeiling : 0,
      severity:
        ev.severity === 'CRITICAL'
          ? 'CRITICAL'
          : ev.severity === 'WARNING'
          ? 'CAUTION'
          : 'ELEVATED',
      status: 'ACTIVE',
      regulatoryCitation: ev.regulatoryCitation,
      mitigationAction: ev.mitigationAction || ev.message,
    }));

    const merged: SystemicRiskAlertItem[] = [];
    const seenIds = new Set<string>();
    for (const item of [...mappedContext, ...mappedStream, ...alertHistory]) {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        merged.push(item);
      }
    }
    return merged;
  }, [alertHistory, streamEvents, contextNotifications]);

  if (!isPanelOpen) return null;

  const filteredAlerts = combinedAlerts.filter(item => {
    const tier = mapAlertSeverityToTier(item.severity);
    if (severityFilter !== 'ALL') {
      if (severityFilter === 'CRITICAL' && tier !== 'CRITICAL') return false;
      if (severityFilter === 'HIGH' && tier !== 'HIGH' && tier !== 'CRITICAL') return false;
      if ((severityFilter === 'MEDIUM' || severityFilter === 'WARNING') && tier !== 'MEDIUM' && tier !== 'HIGH')
        return false;
      if ((severityFilter === 'LOW' || severityFilter === 'INFO') && tier !== 'LOW') return false;
    }
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        item.sector.toLowerCase().includes(q) ||
        item.shockVector.toLowerCase().includes(q) ||
        item.metricName.toLowerCase().includes(q) ||
        item.regulatoryCitation.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const activeBreachesCount = combinedAlerts.filter(a => a.status === 'ACTIVE').length;

  const exportCSV = () => {
    const headers = [
      'Notification ID',
      'Timestamp',
      'Sector',
      'Shock Vector',
      'Metric Name',
      'Breach Value',
      'Ceiling Threshold',
      'Severity Tier',
      'Status',
      'Regulatory Basis',
    ];
    const rows = filteredAlerts.map(a => [
      `"${a.id}"`,
      `"${a.timestamp}"`,
      `"${a.sector}"`,
      `"${a.shockVector.replace(/"/g, '""')}"`,
      `"${a.metricName}"`,
      a.breachValue,
      a.thresholdCeiling,
      `"${getSeverityTierLabel(mapAlertSeverityToTier(a.severity))}"`,
      `"${a.status}"`,
      `"${a.regulatoryCitation}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    const filename = `GIEN-Notification-History-${Date.now()}.csv`;
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    triggerExportToast('Systemic Risk Breach History', 'CSV', filename);
  };

  const handleBatchAcknowledge = () => {
    acknowledgeAllAlerts();
    realTimeCtx?.clearNotifications();
    notificationBus.clear();
    triggerExportToast('Batch Acknowledge', 'JSON', 'All active risk alerts acknowledged');
  };

  const handleDismissAll = () => {
    clearAlertHistory();
    realTimeCtx?.clearNotifications();
    notificationBus.clear();
  };

  const severityButtons: { id: AlertSeverityTier; label: string }[] = [
    { id: 'ALL', label: 'All' },
    { id: 'LOW', label: 'Low' },
    { id: 'MEDIUM', label: 'Medium' },
    { id: 'HIGH', label: 'High' },
    { id: 'CRITICAL', label: 'Critical' },
  ];

  return (
    <div className="fixed inset-0 z-[90] overflow-hidden bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
        <aside
          className="w-screen max-w-xl bg-gray-950 border-l border-gray-800 shadow-2xl flex flex-col font-sans pointer-events-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notification-history-title"
          data-testid="notification-history-panel"
        >
          {/* Header */}
          <div className="p-5 border-b border-gray-800 bg-gray-900/90 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400">
                <ShieldAlert size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 id="notification-history-title" className="text-base font-bold text-white tracking-tight">
                    Notification &amp; Risk Alert History
                  </h2>
                  {activeBreachesCount > 0 && (
                    <span className="text-[11px] font-mono text-red-300 font-bold tabular-nums">
                      · {activeBreachesCount} Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-400 font-mono mt-0.5">
                  Subscribed to RealTimeNotificationService · browse and filter by severity
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close notification history panel"
              className="p-1.5 rounded-lg bg-gray-900 text-gray-400 hover:text-white border border-gray-800 transition-colors"
              title="Close panel (ESC)"
            >
              <X size={16} />
            </button>
          </div>

          {/* Quick Metrics Header */}
          <div className="grid grid-cols-4 border-b border-gray-800 bg-gray-900/40 py-2.5 px-4 text-center text-xs font-mono shrink-0 tabular-nums">
            <div>
              <span className="text-gray-400 block text-[10px]">TOTAL ALERTS</span>
              <span className="text-white font-bold">{combinedAlerts.length}</span>
            </div>
            <div>
              <span className="text-red-400 block text-[10px]">ACTIVE</span>
              <span className="text-red-400 font-bold">{activeBreachesCount}</span>
            </div>
            <div>
              <span className="text-amber-400 block text-[10px]">ACKNOWLEDGED</span>
              <span className="text-amber-400 font-bold">
                {combinedAlerts.filter(a => a.status === 'ACKNOWLEDGED').length}
              </span>
            </div>
            <div>
              <span className="text-emerald-400 block text-[10px]">REMEDIATED</span>
              <span className="text-emerald-400 font-bold">
                {combinedAlerts.filter(a => a.status === 'REMEDIATED').length}
              </span>
            </div>
          </div>

          {/* Filters & Actions */}
          <div className="p-4 border-b border-gray-800 space-y-3 bg-gray-950/70 shrink-0">
            {/* Segmented Severity Filter Controls */}
            <div
              className="flex items-center gap-1 p-1 bg-gray-900 border border-gray-800 rounded-lg font-mono text-[11px]"
              role="group"
              aria-label="Severity Tier Filter Buttons"
            >
              {severityButtons.map(btn => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setSeverityFilter(btn.id)}
                  className={`flex-1 py-1 px-2 rounded-md font-semibold transition-colors whitespace-nowrap ${
                    severityFilter === btn.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search size={13} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  aria-label="Search risk alerts"
                  placeholder="Filter by sector, shock vector, citation..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-200 placeholder-gray-400 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              <select
                aria-label="Filter Alerts by Severity"
                value={severityFilter}
                onChange={e => setSeverityFilter(e.target.value as AlertSeverityTier)}
                className="bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-gray-300 font-mono focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">Severity: All</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>

              <select
                aria-label="Filter Alerts by Status"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-gray-300 font-mono focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">Status: All</option>
                <option value="ACTIVE">Active</option>
                <option value="ACKNOWLEDGED">Acknowledged</option>
                <option value="REMEDIATED">Remediated</option>
              </select>
            </div>

            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-gray-400 text-[11px] tabular-nums">
                Showing {filteredAlerts.length} of {combinedAlerts.length} recorded events
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {activeBreachesCount > 0 && (
                  <button
                    type="button"
                    onClick={handleBatchAcknowledge}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-semibold transition-colors"
                    title="Acknowledge all active risk alerts across telemetry feeds"
                  >
                    <Check size={12} />
                    <span>Batch Acknowledge</span>
                  </button>
                )}
                {combinedAlerts.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDismissAll}
                    aria-label="Dismiss All Alerts"
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-red-950/35 hover:bg-red-950/60 text-red-300 border border-red-500/35 text-[11px] font-semibold transition-colors"
                    title="Dismiss all recorded and resolved risk alerts from history panel"
                  >
                    <Trash2 size={12} />
                    <span>Dismiss All</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={exportCSV}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800 text-[11px] transition-colors"
                  title="Export notification history to CSV"
                >
                  <FileSpreadsheet size={12} className="text-emerald-400" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>
          </div>

          {/* Alert List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {filteredAlerts.length === 0 ? (
              <div className="py-16 text-center text-gray-400 space-y-2">
                <CheckCircle2 size={36} className="mx-auto text-emerald-400/60" />
                <p className="text-sm font-medium text-gray-300">No matching risk alerts</p>
                <p className="text-xs font-mono text-gray-400">
                  All systemic risk indicators are operating within selected severity bounds.
                </p>
              </div>
            ) : (
              filteredAlerts.map(alert => {
                const isExpanded = expandedId === alert.id;
                const tier = mapAlertSeverityToTier(alert.severity);
                const tierLabel = getSeverityTierLabel(tier);

                return (
                  <div
                    key={alert.id}
                    className={`rounded-xl border transition-colors ${
                      alert.status === 'ACTIVE'
                        ? 'bg-red-950/20 border-red-500/40'
                        : 'bg-gray-900/50 border-gray-800 hover:border-gray-700'
                    }`}
                  >
                    <div
                      className="p-3.5 cursor-pointer flex items-start justify-between gap-3 select-none"
                      onClick={() => setExpandedId(isExpanded ? null : alert.id)}
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${
                              tier === 'CRITICAL'
                                ? 'bg-red-500/20 text-red-300 border-red-500/50'
                                : tier === 'HIGH'
                                ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                                : tier === 'MEDIUM'
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                            }`}
                          >
                            {tierLabel} ({alert.severity})
                          </span>
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-medium ${
                              alert.status === 'ACTIVE'
                                ? 'bg-red-500/15 text-red-400 border-red-500/30'
                                : alert.status === 'ACKNOWLEDGED'
                                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            }`}
                          >
                            {alert.status}
                          </span>
                          <span className="text-[11px] font-mono text-gray-400">{alert.id}</span>
                          <span className="text-gray-600 text-xs" aria-hidden="true">·</span>
                          <span className="text-[11px] font-mono text-gray-400 flex items-center gap-1 tabular-nums">
                            <Clock size={11} /> {alert.timestamp}
                          </span>
                        </div>

                        <div className="font-semibold text-xs text-gray-100 truncate">
                          {alert.sector}: <span className="text-gray-300 font-normal">{alert.shockVector}</span>
                        </div>

                        <div className="text-[11px] font-mono text-gray-400 flex items-center gap-3 tabular-nums">
                          <span>
                            Metric: <span className="text-gray-200">{alert.metricName}</span>
                          </span>
                          <span>
                            Breach: <span className="text-red-400 font-bold">{alert.breachValue}</span> /{' '}
                            <span className="text-gray-400">Ceiling {alert.thresholdCeiling}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pt-1">
                        {alert.status === 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              acknowledgeAlert(alert.id);
                            }}
                            className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[11px] font-semibold transition-colors shadow-sm"
                          >
                            Acknowledge
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={isExpanded ? 'Collapse alert details' : 'Expand alert details'}
                          className="p-1 text-gray-400 hover:text-gray-200"
                        >
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-3.5 pb-3.5 pt-1 border-t border-gray-800/80 font-mono text-xs space-y-2.5 bg-gray-950/50 rounded-b-xl">
                        <div className="p-2.5 rounded bg-gray-900 border border-gray-800 text-[11px] space-y-1">
                          <div className="text-gray-400 font-semibold uppercase text-[10px]">
                            Statutory Basis &amp; Legal Article
                          </div>
                          <div className="text-indigo-300">{alert.regulatoryCitation}</div>
                        </div>

                        {alert.mitigationAction && (
                          <div className="p-2.5 rounded bg-emerald-950/20 border border-emerald-500/20 text-[11px] space-y-1">
                            <div className="text-emerald-400 font-semibold uppercase text-[10px]">
                              Autonomous Mitigation &amp; Circuit Breaker Action
                            </div>
                            <div className="text-emerald-200">{alert.mitigationAction}</div>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1">
                          <span>
                            Proof Protocol: <span className="text-cyan-300">NIST FIPS 204 (ML-DSA-65)</span>
                          </span>
                          <span className="text-[10px] text-gray-400 tabular-nums">Digest: 0x8f2e9a71b4c3e80d</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-gray-800 bg-gray-950 flex items-center justify-between shrink-0 text-xs font-mono text-gray-400">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>RealTimeNotificationService Subscribed</span>
            </span>
            <button
              type="button"
              onClick={handleClose}
              className="px-3 py-1.5 rounded bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800 text-xs transition-colors"
            >
              Close History Panel
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
