import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ShieldAlert,
  UserCheck,
  Search,
  ArrowUpRight,
  Clock,
  Cpu,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  buildActiveOperationsFeed,
  filterActiveOperations,
  OperationFeedCategory,
  OperationFeedSeverity,
  summarizeOperationsCounts,
} from '../../utils/activeOperationsFeed.ts';

export interface ActiveGovernanceOperationsFeedProps {
  className?: string;
  maxItems?: number;
}

export const ActiveGovernanceOperationsFeed: React.FC<
  ActiveGovernanceOperationsFeedProps
> = ({ className = '', maxItems = 24 }) => {
  const navigate = useNavigate();
  const {
    state,
    alertHistory,
    scannerAlerts,
    regulatoryAuditLog,
    stakeholderActivityLog,
    exportNotifications,
    wormLogEntries,
  } = useGovernance();

  const [category, setCategory] = useState<'ALL' | OperationFeedCategory>('ALL');
  const [severity, setSeverity] = useState<'ALL' | OperationFeedSeverity>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const allOperations = useMemo(
    () =>
      buildActiveOperationsFeed({
        state,
        alertHistory,
        scannerAlerts,
        regulatoryAuditLog,
        stakeholderActivityLog,
        exportNotifications,
        wormLogEntries,
      }),
    [
      state,
      alertHistory,
      scannerAlerts,
      regulatoryAuditLog,
      stakeholderActivityLog,
      exportNotifications,
      wormLogEntries,
    ]
  );

  const counts = useMemo(
    () => summarizeOperationsCounts(allOperations),
    [allOperations]
  );

  const visibleOperations = useMemo(
    () =>
      filterActiveOperations(allOperations, category, searchQuery, severity).slice(
        0,
        maxItems
      ),
    [allOperations, category, searchQuery, severity, maxItems]
  );

  const categoryMeta: Record<
    OperationFeedCategory,
    { label: string; badgeClass: string; Icon: React.ElementType }
  > = {
    SYSTEM_EVENT: {
      label: 'System Event',
      badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
      Icon: Cpu,
    },
    COMPLIANCE_FINDING: {
      label: 'Compliance Finding',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
      Icon: ShieldAlert,
    },
    USER_ACTION: {
      label: 'User Action',
      badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35',
      Icon: UserCheck,
    },
  };

  const severityMeta: Record<
    OperationFeedSeverity,
    { className: string; Icon: React.ElementType }
  > = {
    CRITICAL: {
      className: 'bg-red-500/20 text-red-300 border-red-500/45',
      Icon: AlertOctagon,
    },
    ELEVATED: {
      className: 'bg-amber-500/20 text-amber-300 border-amber-500/45',
      Icon: AlertTriangle,
    },
    NOMINAL: {
      className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
      Icon: CheckCircle2,
    },
    INFO: {
      className: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
      Icon: Info,
    },
  };

  return (
    <section
      aria-label="Active Governance Operations"
      data-testid="active-governance-operations"
      className={`bg-gray-900/95 border border-gray-800 rounded-2xl p-4 sm:p-5 space-y-4 font-sans ${className}`}
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-800 pb-3.5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 shrink-0">
            <Activity size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm lg:text-base font-bold text-white tracking-tight">
                Active Governance Operations
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold tabular-nums">
                {counts.total} LIVE EVENTS
              </span>
            </div>
            <p className="text-[11px] text-gray-400 font-mono mt-0.5">
              Unified context stream combining system events, compliance findings, and operator actions
            </p>
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div
          className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]"
          role="group"
          aria-label="Filter operations by category"
        >
          {(
            [
              { key: 'ALL', label: `All (${counts.total})` },
              { key: 'SYSTEM_EVENT', label: `System Events (${counts.systemEvents})` },
              {
                key: 'COMPLIANCE_FINDING',
                label: `Compliance Findings (${counts.complianceFindings})`,
              },
              { key: 'USER_ACTION', label: `User Actions (${counts.userActions})` },
            ] as const
          ).map(tab => {
            const active = category === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                data-testid={`ops-filter-${tab.key}`}
                onClick={() => setCategory(tab.key)}
                className={`px-2.5 py-1 rounded-lg border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-400 font-bold'
                    : 'bg-gray-950 text-gray-300 border-gray-800 hover:border-indigo-500/40 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Severity Filter Toggles & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div
          className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]"
          role="group"
          aria-label="Filter operations by severity"
        >
          <span className="text-gray-400 uppercase font-semibold mr-1">Severity:</span>
          {(
            [
              { key: 'ALL', label: `All (${counts.total})`, activeClass: 'bg-slate-700 text-white border-slate-500' },
              { key: 'CRITICAL', label: `Critical (${counts.severityCounts.critical})`, activeClass: 'bg-red-600/80 text-white border-red-400' },
              { key: 'ELEVATED', label: `Elevated (${counts.severityCounts.elevated})`, activeClass: 'bg-amber-600/80 text-white border-amber-400' },
              { key: 'NOMINAL', label: `Nominal (${counts.severityCounts.nominal})`, activeClass: 'bg-emerald-600/80 text-white border-emerald-400' },
              { key: 'INFO', label: `Info (${counts.severityCounts.info})`, activeClass: 'bg-sky-600/80 text-white border-sky-400' },
            ] as const
          ).map(sevTab => {
            const active = severity === sevTab.key;
            return (
              <button
                key={sevTab.key}
                type="button"
                aria-pressed={active}
                data-testid={`ops-severity-${sevTab.key}`}
                onClick={() => setSeverity(sevTab.key)}
                className={`px-2 py-1 rounded-md border transition-colors whitespace-nowrap font-semibold ${
                  active
                    ? sevTab.activeClass
                    : 'bg-gray-950 text-gray-400 border-gray-800 hover:border-gray-600 hover:text-gray-200'
                }`}
              >
                {sevTab.label}
              </button>
            );
          })}
        </div>

        {/* Search Bar */}
        <div className="relative flex-1 max-w-md">
          <Search size={13} className="absolute left-3 top-2.5 text-gray-500" />
          <input
            type="text"
            aria-label="Filter active governance operations"
            placeholder="Search by event, framework, control ID, operator..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-gray-950 border border-gray-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-cyan-500 font-mono"
          />
        </div>
      </div>

      {/* Feed List */}
      <div
        className="max-h-80 overflow-y-auto pr-1 space-y-2.5"
        data-testid="active-operations-list"
      >
        {visibleOperations.length === 0 ? (
          <div className="py-8 text-center text-gray-400 space-y-1.5">
            <CheckCircle2 size={24} className="mx-auto text-emerald-400/70" />
            <p className="text-xs font-medium text-gray-300">
              No operations match current filter criteria
            </p>
            <p className="text-[11px] font-mono text-gray-500">
              Adjust search, category, or severity toggles to inspect active governance events.
            </p>
          </div>
        ) : (
          visibleOperations.map(item => {
            const cat = categoryMeta[item.category];
            const sev = severityMeta[item.severity];
            const CatIcon = cat.Icon;
            const SevIcon = sev.Icon;

            return (
              <div
                key={item.id}
                data-testid={`operation-item-${item.category}`}
                data-severity={item.severity}
                className="p-3 rounded-xl bg-gray-950/85 border border-gray-800 hover:border-indigo-500/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border uppercase font-bold ${cat.badgeClass}`}
                    >
                      <CatIcon size={10} />
                      {cat.label}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border uppercase font-bold ${sev.className}`}
                    >
                      <SevIcon size={10} />
                      {item.severity} · {item.badge}
                    </span>
                    <span className="text-gray-400 flex items-center gap-1 tabular-nums">
                      <Clock size={10} />
                      {item.timestamp}
                    </span>
                    <span className="text-gray-500 hidden sm:inline">•</span>
                    <span className="text-cyan-300/90 truncate max-w-[260px]">
                      {item.actorOrSource}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-white truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-gray-300 line-clamp-2 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <span
                    className="hidden md:inline text-[10px] font-mono text-gray-400 bg-gray-900 border border-gray-800 px-2 py-1 rounded max-w-[190px] truncate tabular-nums"
                    title={item.reference}
                  >
                    {item.reference}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(item.route)}
                    aria-label={`Inspect ${item.title}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-gray-800 hover:border-indigo-500 text-[11px] font-mono font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>Inspect</span>
                    <ArrowUpRight size={12} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
