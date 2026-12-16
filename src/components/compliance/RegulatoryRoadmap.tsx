import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  RefreshCw,
  Printer,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Filter,
  Globe,
  Layers
} from 'lucide-react';
import {
  REGULATORY_ROADMAP_MILESTONES,
  RegulatoryRoadmapMilestone,
  RoadmapFrameworkId,
  MilestoneStatus,
  HorizonFilter,
  filterRoadmapMilestones,
  computeRoadmapStats,
  mergeGroundingUpdatesIntoMilestones,
} from '../../utils/regulatoryRoadmapData.ts';
import {
  fetchRegulatorySearchGrounding,
  SearchGroundingResult,
} from '../../services/googleSearchGrounding.ts';

export const RegulatoryRoadmap: React.FC = () => {
  const [frameworkFilter, setFrameworkFilter] = useState<'ALL' | RoadmapFrameworkId>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | MilestoneStatus>('ALL');
  const [horizonFilter, setHorizonFilter] = useState<HorizonFilter>('ALL');
  const [groundingResult, setGroundingResult] = useState<SearchGroundingResult | null>(null);
  const [isLoadingGrounding, setIsLoadingGrounding] = useState<boolean>(false);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string>('AIACT-2026-HIGHRISK');

  const refreshGroundingDates = async () => {
    setIsLoadingGrounding(true);
    try {
      const res = await fetchRegulatorySearchGrounding(
        'EU AI Act Regulation (EU) 2024/1689 milestones and DORA Regulation (EU) 2022/2554 enforcement timeline'
      );
      setGroundingResult(res);
    } finally {
      setIsLoadingGrounding(false);
    }
  };

  useEffect(() => {
    void refreshGroundingDates();
  }, []);

  const enrichedMilestones = useMemo(() => {
    return mergeGroundingUpdatesIntoMilestones(
      REGULATORY_ROADMAP_MILESTONES,
      groundingResult?.updates || []
    );
  }, [groundingResult]);

  const visibleMilestones = useMemo(() => {
    return filterRoadmapMilestones(enrichedMilestones, {
      frameworkFilter,
      statusFilter,
      horizonFilter,
    });
  }, [enrichedMilestones, frameworkFilter, statusFilter, horizonFilter]);

  const stats = useMemo(() => computeRoadmapStats(visibleMilestones), [visibleMilestones]);

  const selectedMilestone: RegulatoryRoadmapMilestone | undefined =
    visibleMilestones.find(m => m.id === selectedMilestoneId) || visibleMilestones[0];

  const handlePrintTimeline = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  // SVG timeline geometry (normalized across visible milestones)
  const svgWidth = 960;
  const svgHeight = 200;
  const paddingX = 64;
  const minTime = visibleMilestones.length > 0
    ? new Date(visibleMilestones[0].effectiveDateIso).getTime()
    : new Date('2023-01-16').getTime();
  const maxTime = visibleMilestones.length > 1
    ? new Date(visibleMilestones[visibleMilestones.length - 1].effectiveDateIso).getTime()
    : new Date('2027-08-02').getTime();
  const timeSpan = Math.max(maxTime - minTime, 86400000);

  return (
    <div
      data-testid="regulatory-roadmap-panel"
      className="bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-5 font-sans shadow-xl"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Calendar size={18} className="text-indigo-400" />
            <h2 className="text-lg font-bold text-white tracking-tight">
              Regulatory Roadmap: EU AI Act &amp; DORA Statutory Timeline
            </h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-bold">
              EUR-LEX VERIFIED
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono mt-1">
            Dynamic statutory compliance timeline plotting Regulation (EU) 2022/2554 (DORA) &amp; Regulation (EU) 2024/1689 (EU AI Act) against GIEN phases.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="roadmap-refresh-grounding"
            onClick={refreshGroundingDates}
            disabled={isLoadingGrounding}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-mono font-semibold transition-colors disabled:opacity-60"
          >
            <RefreshCw size={13} className={isLoadingGrounding ? 'animate-spin' : ''} />
            <span>{isLoadingGrounding ? 'Syncing Grounding...' : 'Refresh Live Grounding'}</span>
          </button>

          <button
            type="button"
            data-testid="roadmap-print-pdf"
            onClick={handlePrintTimeline}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold transition-colors shadow-md shadow-indigo-600/20"
          >
            <Printer size={13} />
            <span>Print / Export PDF</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
        <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
          <div className="text-[10px] text-gray-400 uppercase">Plotted Milestones</div>
          <div className="text-xl font-bold text-white mt-0.5 tabular-nums">{stats.total}</div>
          <div className="text-[10px] text-gray-400 mt-0.5">
            EU AI Act: {stats.euAiActCount} | DORA: {stats.doraCount}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
          <div className="text-[10px] text-gray-400 uppercase">Enforced Statutory Gates</div>
          <div className="text-xl font-bold text-emerald-400 mt-0.5 tabular-nums">{stats.enforced}</div>
          <div className="text-[10px] text-emerald-300/80 mt-0.5">Active binding law</div>
        </div>

        <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
          <div className="text-[10px] text-gray-400 uppercase">Active Audit Window</div>
          <div className="text-xl font-bold text-amber-400 mt-0.5 tabular-nums">{stats.activeWindow}</div>
          <div className="text-[10px] text-amber-300/80 mt-0.5">2026 enforcement horizon</div>
        </div>

        <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
          <div className="text-[10px] text-gray-400 uppercase">Upcoming Transitions</div>
          <div className="text-xl font-bold text-cyan-400 mt-0.5 tabular-nums">{stats.upcoming}</div>
          <div className="text-[10px] text-cyan-300/80 mt-0.5">2027+ Annex I &amp; PQC</div>
        </div>
      </div>

      {/* Dynamic Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-gray-900 border border-gray-800 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-2">
          <Filter size={13} className="text-gray-400" />
          <span className="text-gray-400">Framework:</span>
          {(['ALL', 'EU_AI_ACT', 'DORA'] as const).map(fw => (
            <button
              key={fw}
              type="button"
              data-testid={`roadmap-filter-fw-${fw}`}
              onClick={() => setFrameworkFilter(fw)}
              className={`px-2.5 py-1 rounded-lg border transition-colors ${
                frameworkFilter === fw
                  ? 'bg-indigo-600 text-white border-indigo-500 font-bold'
                  : 'bg-gray-950 text-gray-400 border-gray-800 hover:text-white'
              }`}
            >
              {fw === 'ALL' ? 'All Statutory' : fw === 'EU_AI_ACT' ? 'EU AI Act (2024/1689)' : 'DORA (2022/2554)'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter milestones by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | MilestoneStatus)}
            className="bg-gray-950 border border-gray-800 text-gray-200 rounded-lg px-2.5 py-1 text-xs focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="ENFORCED">Enforced</option>
            <option value="ACTIVE_WINDOW">Active Audit Window</option>
            <option value="UPCOMING">Upcoming Transition</option>
          </select>

          <select
            aria-label="Filter milestones by horizon window"
            value={horizonFilter}
            onChange={(e) => setHorizonFilter(e.target.value as HorizonFilter)}
            className="bg-gray-950 border border-gray-800 text-gray-200 rounded-lg px-2.5 py-1 text-xs focus:outline-none"
          >
            <option value="ALL">Full Horizon (2023–2027)</option>
            <option value="2023_2025">Foundation &amp; Enforcement (2023–2025)</option>
            <option value="2026_2027">High-Risk &amp; PQC Transition (2026–2027)</option>
          </select>
        </div>
      </div>

      {/* Dynamic SVG Timeline Plot */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 overflow-x-auto">
        <div className="flex items-center justify-between text-[11px] font-mono text-gray-400 mb-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 inline-block" />
              <span>EU AI Act (Reg. 2024/1689)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" />
              <span>DORA (Reg. 2022/2554)</span>
            </span>
          </div>
          {groundingResult && (
            <span className="text-[10px] text-cyan-300 flex items-center gap-1">
              <Globe size={11} />
              <span>Grounding synced: {groundingResult.lastUpdatedUtc.slice(0, 19)} UTC</span>
            </span>
          )}
        </div>

        {visibleMilestones.length === 0 ? (
          <div className="py-10 text-center text-xs font-mono text-gray-400">
            No statutory milestones match the selected filters.
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full min-w-[700px] h-48 select-none"
            role="img"
            aria-label="Interactive EU AI Act and DORA Regulatory Roadmap Timeline"
          >
            <line
              x1={paddingX}
              y1={64}
              x2={svgWidth - paddingX}
              y2={64}
              stroke="#312e81"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
            <line
              x1={paddingX}
              y1={134}
              x2={svgWidth - paddingX}
              y2={134}
              stroke="#164e63"
              strokeWidth="2"
              strokeDasharray="4 4"
            />

            <text x={10} y={68} fill="#a5b4fc" fontSize="10" fontFamily="monospace" fontWeight="bold">
              AI ACT
            </text>
            <text x={10} y={138} fill="#67e8f9" fontSize="10" fontFamily="monospace" fontWeight="bold">
              DORA
            </text>

            {visibleMilestones.map((m, idx) => {
              const t = new Date(m.effectiveDateIso).getTime();
              const ratio = visibleMilestones.length === 1 ? 0.5 : (t - minTime) / timeSpan;
              const cx = paddingX + ratio * (svgWidth - paddingX * 2);
              const cy = m.framework === 'EU_AI_ACT' ? 64 : 134;
              const isSelected = selectedMilestone?.id === m.id;
              const labelYOffset = m.framework === 'EU_AI_ACT'
                ? (idx % 2 === 0 ? -24 : 24)
                : (idx % 2 === 0 ? 24 : -22);

              const fill =
                m.status === 'ENFORCED'
                  ? '#10b981'
                  : m.status === 'ACTIVE_WINDOW'
                  ? '#f59e0b'
                  : '#38bdf8';

              return (
                <g
                  key={m.id}
                  onClick={() => setSelectedMilestoneId(m.id)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={13}
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="2"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 8 : 6}
                    fill={fill}
                    stroke="#030712"
                    strokeWidth="2"
                  />
                  <text
                    x={cx}
                    y={cy + labelYOffset}
                    textAnchor="middle"
                    fill={isSelected ? '#ffffff' : '#cbd5e1'}
                    fontSize="9.5"
                    fontFamily="monospace"
                    fontWeight={isSelected ? 'bold' : 'normal'}
                  >
                    {m.effectiveDateIso}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Chronological Cards + Selected Milestone Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
          {visibleMilestones.map(m => {
            const isSelected = selectedMilestone?.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                data-testid={`roadmap-milestone-${m.id}`}
                onClick={() => setSelectedMilestoneId(m.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-indigo-950/30 border-indigo-500/60 shadow-lg shadow-indigo-950/30'
                    : 'bg-gray-900 border-gray-800 hover:border-gray-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                        m.framework === 'EU_AI_ACT'
                          ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                          : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                      }`}
                    >
                      {m.framework === 'EU_AI_ACT' ? 'EU AI Act' : 'DORA'}
                    </span>
                    <span className="text-xs font-mono font-bold text-white">
                      {m.effectiveDateIso}
                    </span>
                    <span className="text-[10px] font-mono text-gray-400">
                      ({m.quarterLabel})
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                      m.status === 'ENFORCED'
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : m.status === 'ACTIVE_WINDOW'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                    }`}
                  >
                    {m.status === 'ENFORCED' ? (
                      <CheckCircle2 size={10} />
                    ) : m.status === 'ACTIVE_WINDOW' ? (
                      <AlertTriangle size={10} />
                    ) : (
                      <Clock size={10} />
                    )}
                    <span>{m.status.replace('_', ' ')}</span>
                  </span>
                </div>

                <div className="text-sm font-bold text-white">{m.title}</div>
                <div className="text-[11px] font-mono text-gray-400 mt-0.5">
                  {m.regulationRef} • {m.articles}
                </div>
              </button>
            );
          })}
        </div>

        {selectedMilestone && (
          <div
            data-testid="roadmap-milestone-inspector"
            className="lg:col-span-5 bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-300 font-bold">
                  Statutory Milestone Inspector
                </span>
                <span className="text-[10px] font-mono text-gray-400">
                  {selectedMilestone.effectiveDateIso}
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-white leading-snug">
                  {selectedMilestone.title}
                </h3>
                <div className="text-xs font-mono text-cyan-300 mt-0.5">
                  {selectedMilestone.regulationRef} • {selectedMilestone.articles}
                </div>
              </div>

              <p className="text-xs text-gray-300 leading-relaxed">
                {selectedMilestone.summary}
              </p>

              <div className="p-3 rounded-lg bg-gray-950 border border-gray-800 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 text-emerald-300 font-mono text-[11px] font-bold">
                  <ShieldCheck size={13} />
                  <span>CI/CD &amp; Supervisory Release Gate</span>
                </div>
                <div className="text-gray-300">{selectedMilestone.deliverableGate}</div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-950 border border-gray-800 text-purple-300">
                  <Layers size={11} />
                  <span>{selectedMilestone.gienPhaseAlignment}</span>
                </span>
                {selectedMilestone.controlDomains.map(cd => (
                  <span
                    key={cd}
                    className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300"
                  >
                    {cd}
                  </span>
                ))}
              </div>

              {selectedMilestone.liveGroundingNote && (
                <div className="p-2.5 rounded-lg bg-cyan-950/20 border border-cyan-500/30 text-[11px] text-cyan-200 font-mono">
                  <span className="font-bold block text-cyan-300 mb-0.5">
                    Live Grounding Intelligence:
                  </span>
                  <span>{selectedMilestone.liveGroundingNote}</span>
                </div>
              )}
            </div>

            <a
              href={selectedMilestone.eurLexUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-gray-950 hover:bg-gray-800 text-indigo-300 border border-gray-800 text-xs font-mono font-semibold transition-colors"
            >
              <span>Inspect Official EUR-Lex Text</span>
              <ExternalLink size={12} />
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
