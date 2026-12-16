import React, { useEffect, useMemo, useState } from 'react';
import { Compass, ChevronDown, ChevronUp, ArrowUp } from 'lucide-react';
import {
  countDashboardCards,
  DASHBOARD_NAVIGATOR_THRESHOLD,
  DashboardSectionMeta,
  getVisibleDashboardSections,
  shouldShowDashboardNavigator,
} from '../../utils/dashboardNavigator.ts';
import { useGovernance } from '../../context/GovernanceContext.tsx';

export interface DashboardNavigatorProps {
  viewMode: 'FULL' | 'SIMPLIFIED';
  cardCountOverride?: number;
  threshold?: number;
}

export const DashboardNavigator: React.FC<DashboardNavigatorProps> = ({
  viewMode,
  cardCountOverride,
  threshold = DASHBOARD_NAVIGATOR_THRESHOLD,
}) => {
  const { liveRiskIndices, pqcLedgerTelemetry } = useGovernance();
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [activeSectionId, setActiveSectionId] = useState<string>('section-system-status');

  const sections = useMemo(() => getVisibleDashboardSections(viewMode), [viewMode]);
  const computedCardCount = cardCountOverride ?? countDashboardCards(viewMode);
  const visible = shouldShowDashboardNavigator(computedCardCount, threshold);

  // Track active dashboard section during scroll inside the main scroll container
  useEffect(() => {
    if (!visible || typeof document === 'undefined') return;
    const mainEl = document.querySelector('main.print-main-unlock');
    const handleScroll = () => {
      let currentId = sections[0]?.id ?? 'section-system-status';
      for (const sec of sections) {
        const el = document.getElementById(sec.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 240) {
          currentId = sec.id;
        }
      }
      setActiveSectionId(currentId);
    };

    mainEl?.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      mainEl?.removeEventListener('scroll', handleScroll);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [sections, visible]);

  if (!visible) return null;

  const sSys = liveRiskIndices.find(i => i.id === 's_sys')?.value ?? 0.242;
  const deltaDrift = liveRiskIndices.find(i => i.id === 'delta_drift')?.value ?? 0.018;

  const getSectionStatus = (sec: DashboardSectionMeta): 'NOMINAL' | 'ELEVATED' | 'CRITICAL' => {
    if (sec.group === 'TELEMETRY') {
      if (sSys >= 0.35) return 'CRITICAL';
      if (sSys >= 0.28) return 'ELEVATED';
    }
    if (sec.group === 'HEALTH' && deltaDrift >= 0.04) return 'ELEVATED';
    if (sec.group === 'ASSURANCE' && pqcLedgerTelemetry.integrityPct < 100) return 'ELEVATED';
    return 'NOMINAL';
  };

  const jumpToSection = (sectionId: string) => {
    setActiveSectionId(sectionId);
    const el = document.getElementById(sectionId);
    if (!el) return;
    const mainEl = document.querySelector('main.print-main-unlock');
    const navEl = document.querySelector('[data-testid="dashboard-navigator"]');
    if (mainEl && typeof mainEl.scrollTo === 'function' && mainEl.scrollHeight > mainEl.clientHeight) {
      const mainRect = mainEl.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const navHeight = navEl ? navEl.getBoundingClientRect().height : 96;
      const targetTop = mainEl.scrollTop + (elRect.top - mainRect.top) - navHeight - 12;
      mainEl.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    } else if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToTop = () => {
    const mainEl = document.querySelector('main.print-main-unlock');
    if (mainEl && typeof mainEl.scrollTo === 'function') {
      mainEl.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setActiveSectionId(sections[0]?.id ?? 'section-system-status');
  };

  const slotWidth = 108;
  const slotGap = 6;
  const svgWidth = sections.length * (slotWidth + slotGap) + 8;

  return (
    <aside
      aria-label="Dashboard Navigator"
      data-testid="dashboard-navigator"
      className="no-print sticky top-0 z-20 bg-gray-950/95 backdrop-blur border border-gray-800 ring-1 ring-cyan-500/20 rounded-xl shadow-lg overflow-hidden font-sans"
    >
      <div className="px-3.5 py-2 bg-gray-900/90 border-b border-gray-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setCollapsed(prev => !prev)}
            aria-expanded={!collapsed}
            data-testid="dashboard-navigator-toggle"
            className="flex items-center gap-2 text-xs font-mono font-bold text-white hover:text-cyan-300 transition-colors whitespace-nowrap"
          >
            <Compass size={14} className="text-cyan-400 shrink-0" />
            <span>Dashboard Navigator</span>
            <span className="text-[10px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-1.5 py-0.5 rounded tabular-nums">
              ({computedCardCount} cards)
            </span>
          </button>

          {/* Compact Quick-Jump Strip inside Header */}
          <div className="hidden xl:flex items-center gap-1 overflow-x-auto">
            {sections.map(sec => {
              const isActive = activeSectionId === sec.id;
              return (
                <button
                  key={`btn-${sec.id}`}
                  type="button"
                  onClick={() => jumpToSection(sec.id)}
                  data-testid={`navigator-jump-${sec.id}`}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-indigo-600 text-white border-indigo-400 font-bold'
                      : 'bg-gray-950 text-gray-300 border-gray-800 hover:border-indigo-500/40 hover:text-white'
                  }`}
                >
                  {sec.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Scroll to top of dashboard"
            title="Scroll to top"
            className="px-2 py-1 rounded text-[10px] font-mono text-gray-300 hover:text-white bg-gray-950 hover:bg-gray-800 border border-gray-800 flex items-center gap-1 transition-colors whitespace-nowrap"
          >
            <ArrowUp size={12} />
            <span className="hidden sm:inline">Top</span>
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(prev => !prev)}
            aria-label={collapsed ? 'Expand dashboard navigator' : 'Collapse dashboard navigator'}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
          >
            {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="px-3 py-2 space-y-1.5">
          {/* Interactive Horizontal SVG Mini-Map Representation of Dashboard Card Sections */}
          <div className="bg-black/70 border border-gray-800/90 rounded-lg px-2 py-1.5 overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgWidth} 38`}
              className="w-full h-9 min-w-[680px]"
              role="img"
              aria-label="Dashboard risk sections mini-map"
            >
              <title>Dashboard Risk Sections Mini-Map</title>
              {sections.map((sec, idx) => {
                const x = 6 + idx * (slotWidth + slotGap);
                const isActive = activeSectionId === sec.id;
                const status = getSectionStatus(sec);
                const statusStroke =
                  status === 'CRITICAL' ? '#ef4444' : status === 'ELEVATED' ? '#f59e0b' : '#10b981';

                return (
                  <g
                    key={sec.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Jump to ${sec.title}`}
                    data-testid={`navigator-map-node-${sec.id}`}
                    className="cursor-pointer"
                    onClick={() => jumpToSection(sec.id)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        jumpToSection(sec.id);
                      }
                    }}
                  >
                    <rect
                      x={x}
                      y={3}
                      width={slotWidth}
                      height={32}
                      rx={6}
                      fill={isActive ? '#312e81' : '#111827'}
                      stroke={isActive ? '#818cf8' : '#1f2937'}
                      strokeWidth={isActive ? 1.6 : 1}
                    />
                    <rect
                      x={x + 6}
                      y={8}
                      width={4}
                      height={22}
                      rx={2}
                      fill={statusStroke}
                    />
                    <text
                      x={x + 15}
                      y={17}
                      fill={isActive ? '#ffffff' : '#e5e7eb'}
                      fontSize="9"
                      fontWeight={isActive ? '700' : '600'}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {sec.shortLabel}
                    </text>
                    <text
                      x={x + 15}
                      y={28.5}
                      fill="#9ca3af"
                      fontSize="7.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {sec.title.slice(0, 13)}
                    </text>
                    <text
                      x={x + slotWidth - 6}
                      y={17}
                      textAnchor="end"
                      fill="#22d3ee"
                      fontSize="8.5"
                      fontWeight="600"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {sec.cardCount}c
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Mobile / Tablet Quick Jump Chips (visible below xl breakpoint) */}
          <div className="flex xl:hidden flex-wrap gap-1">
            {sections.map(sec => {
              const isActive = activeSectionId === sec.id;
              return (
                <button
                  key={`mobile-btn-${sec.id}`}
                  type="button"
                  onClick={() => jumpToSection(sec.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-indigo-600 text-white border-indigo-400 font-bold'
                      : 'bg-gray-900 text-gray-300 border-gray-800 hover:border-indigo-500/40 hover:text-white'
                  }`}
                >
                  {sec.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
};
