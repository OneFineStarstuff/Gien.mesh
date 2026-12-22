import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { Role } from '../../types/index.ts';
import { probeFirestoreEndpoint, isFirestoreNetworkPaused } from '../../firebase.ts';
import { 
  LayoutDashboard, 
  Activity, 
  ShieldCheck, 
  Cpu, 
  Lock, 
  Binary, 
  GitBranch, 
  Scale, 
  FileText, 
  Infinity as InfinityIcon, 
  Volume2, 
  VolumeX, 
  Search, 
  Sliders, 
  ChevronRight,
  ChevronDown,
  Menu, 
  X,
  Zap,
  Bell,
  AlertOctagon,
  Radar,
  FlaskConical,
  Sparkles,
  UserCheck,
  Sun,
  Moon,
  Monitor,
  ShieldOff,
  UserCog,
  Radio,
  Keyboard,
  Printer,
  Download,
  ScrollText,
  Trophy,
  History,
  Wrench,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  FileCheck2,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  PinOff,
  KeyRound
} from 'lucide-react';
import { GlobalGovSearch } from '../common/GlobalGovSearch.tsx';
import { GlobalRiskIndexTooltipOverlay } from '../common/GlobalRiskIndexTooltip.tsx';
import { StakeholderPersona } from '../common/StakeholderPersona.tsx';
import { SystemicRiskAlertToasts } from '../common/SystemicRiskAlertToasts.tsx';
import { StakeholderProfileModal } from '../common/StakeholderProfileModal.tsx';
import { AlertHistoryDrawer } from '../common/AlertHistoryDrawer.tsx';
import { NotificationHistory } from '../dashboard/NotificationHistory.tsx';
import { VoiceCommandIndicator } from '../common/VoiceCommandIndicator.tsx';
import { VoiceCommandHistoryDrawer } from '../common/VoiceCommandHistoryDrawer.tsx';
import { EmergencyStopModal } from '../common/EmergencyStopModal.tsx';
import { VoiceCommandReferenceModal } from '../common/VoiceCommandReferenceModal.tsx';
import { AppWalkthrough } from '../common/AppWalkthrough.tsx';
import { PersonaModal } from '../common/PersonaModal.tsx';
import { UserProfileSettings } from '../common/UserProfileSettings.tsx';
import { RealTimeNotificationService } from '../common/RealTimeNotificationService.tsx';
import { AppShellRiskTickerBar } from '../common/AppShellRiskTickerBar.tsx';
import { GlobalThresholdAlertBanner } from '../common/GlobalThresholdAlertBanner.tsx';
import { ExportNotificationToast } from '../common/ExportNotificationToast.tsx';
import { ExportDataModal } from '../common/ExportDataModal.tsx';
import { ApiKeySettingsModal } from '../common/ApiKeySettingsModal.tsx';
import { BreachToOscalPipelineDrawer } from '../common/BreachToOscalPipelineDrawer.tsx';
import { ScannerAlertToast } from '../compliance/ScannerAlertToast.tsx';
import { useVoiceCommands } from '../../hooks/useVoiceCommands.ts';
import { CLEARANCE_LABELS, ROLES_CONFIG, canAccessRoute } from '../../utils/rbac.ts';
import { computeNavHealthMap } from '../../utils/navHealthStatus.ts';
import {
  buildSanitizedAppConfigSnapshot,
  fetchServerRateLimitPolicy,
  triggerAppConfigJsonDownload,
} from '../../utils/appConfigExport.ts';
import { NavHealthDot } from './NavHealthDot.tsx';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { 
    state, 
    setRole, 
    toggleComputeMode, 
    isSpeaking, 
    startVoiceBriefing, 
    stopVoiceBriefing,
    setCommandPaletteOpen,
    setProfileModalOpen,
    alertHistory,
    notificationHistoryOpen,
    setNotificationHistoryOpen,
    simulationMode,
    toggleSimulationMode,
    setWalkthroughOpen,
    theme,
    resolvedTheme,
    setTheme,
    setUserProfileSettingsOpen,
    validateModuleAccess,
    isPollingEnabled,
    togglePolling,
    isPollingFetching,
    lastPollTimestamp,
    hotkeyConfig,
    setHotkeyModalOpen,
    triggerExportToast,
    personaMetadata,
    setExportDataModalOpen,
    liveRiskIndices,
    liveAgents,
    scannerAlerts,
    regulatoryAuditLog,
    pqcLedgerTelemetry,
    safeguardMode,
    safeguardEngagedAt,
    safeguardTriggerSource,
    safeguardReason,
    engageSafeguardMode,
    disarmSafeguardMode,
    gameScoreState,
    voiceCommandHistory,
    voiceHistoryDrawerOpen,
    setVoiceHistoryDrawerOpen,
    cloudAuthReady,
    cloudUserUid,
    cloudUserEmail,
    cloudSyncStatus,
    cloudAuthError,
    signInToCloudSync,
    signOutFromCloudSync,
    setBreachPipelineOpen,
    isStreaming,
    streamingSpeed,
    pqcLedgerLocked,
    agentDriftHalted,
    trajectoryThresholds,
    webhookEndpoints,
  } = useGovernance();

  const [emergencyStopOpen, setEmergencyStopOpen] = useState(false);
  const [personaModalOpen, setPersonaModalOpen] = useState(false);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [utilitiesMenuOpen, setUtilitiesMenuOpen] = useState(false);
  const utilitiesMenuRef = useRef<HTMLDivElement | null>(null);
  const [sidebarPinned, setSidebarPinned] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('gien_sidebar_pinned');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gien_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [sidebarHovered, setSidebarHovered] = useState(false);

  const toggleSidebarPin = () => {
    setSidebarPinned(prev => {
      const next = !prev;
      try {
        localStorage.setItem('gien_sidebar_pinned', String(next));
      } catch {
        // ignore storage errors
      }
      if (!next) setSidebarCollapsed(true);
      else setSidebarCollapsed(false);
      return next;
    });
  };

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('gien_sidebar_collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const isSidebarCompact = sidebarCollapsed && !( !sidebarPinned && sidebarHovered );
  const [headerTickerExpanded, setHeaderTickerExpanded] = useState(false);
  const [connectivityState, setConnectivityState] = useState<'LIVE' | 'SIMULATED' | 'OFFLINE'>(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'OFFLINE';
    return isFirestoreNetworkPaused() ? 'SIMULATED' : 'LIVE';
  });

  useEffect(() => {
    if (!utilitiesMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        utilitiesMenuRef.current &&
        !utilitiesMenuRef.current.contains(event.target as Node)
      ) {
        setUtilitiesMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setUtilitiesMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [utilitiesMenuOpen]);

  useEffect(() => {
    let active = true;
    const evaluateConnectivity = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (active) setConnectivityState('OFFLINE');
        return;
      }
      if (isFirestoreNetworkPaused()) {
        if (active) setConnectivityState('SIMULATED');
        return;
      }
      const reachable = await probeFirestoreEndpoint(2500).catch(() => false);
      if (active) {
        setConnectivityState(reachable ? 'LIVE' : 'SIMULATED');
      }
    };

    void evaluateConnectivity();
    const handleOnline = () => void evaluateConnectivity();
    const handleOffline = () => {
      if (active) setConnectivityState('OFFLINE');
    };
    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        void evaluateConnectivity();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }
    const interval = window.setInterval(evaluateConnectivity, 30000);
    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      window.clearInterval(interval);
    };
  }, []);
  const location = useLocation();
  const navigate = useNavigate();

  // Voice commands integration
  const voice = useVoiceCommands();

  const activeAlertsCount = alertHistory.filter(a => a.status === 'ACTIVE').length;

  const navHealthMap = React.useMemo(
    () =>
      computeNavHealthMap({
        liveRiskIndices,
        liveAgents,
        alertHistory,
        scannerAlerts,
        regulatoryAuditLog,
        pqcLedgerTelemetry,
        globalAlerts: state.globalAlerts,
      }),
    [
      liveRiskIndices,
      liveAgents,
      alertHistory,
      scannerAlerts,
      regulatoryAuditLog,
      pqcLedgerTelemetry,
      state.globalAlerts,
    ]
  );

  const navItems = [
    { path: '/dashboard', label: 'Daily Brief', icon: LayoutDashboard, badge: '24h' },
    { path: '/risk-indices', label: 'Risk Indices', icon: Activity, badge: 'Realtime' },
    { path: '/compliance', label: 'Compliance Matrix', icon: ShieldCheck, badge: '20 Regs' },
    { path: '/compliance-scanner', label: 'Compliance Scanner', icon: Radar, badge: 'OSCAL 1.1.2' },
    { path: '/governance-stacks', label: 'Governance Stacks', icon: Cpu },
    { path: '/cryptographic-integrity', label: 'Crypto Integrity', icon: Lock, badge: 'PQC' },
    { path: '/audit-logs', label: 'Audit Logs', icon: ScrollText, badge: 'WORM' },
    { path: '/digital-twin', label: 'Digital Twin', icon: Binary, badge: 'Panels 13–15' },
    { path: '/scenario-planner', label: 'Scenario Simulator', icon: GitBranch, badge: 'CFE-1.0' },
    { path: '/constitutional', label: 'Constitutional', icon: Scale, badge: 'CI-001–24' },
    { path: '/submission-packages', label: 'Submission Builder', icon: FileText, badge: 'SGR-028' },
    { path: '/long-horizon', label: 'Long Horizon', icon: InfinityIcon, badge: 'Ω-GAR' },
    { path: '/governance-game', label: 'Sentinel Game', icon: Trophy, badge: `${gameScoreState.score} pts` },
  ];

  const rolesList: { id: Role; label: string; desc: string }[] = [
    { id: 'REGULATOR', label: 'Regulator / Authority', desc: 'SGR-028 statutory compliance & oversight' },
    { id: 'ENGINEER', label: 'Governance Engineer', desc: 'OSCAL validation, TEE quotes & zkML health' },
    { id: 'EXECUTIVE', label: 'Executive Leadership & Board', desc: 'Systemic risk scores & capital solvency' },
    { id: 'RESEARCHER', label: 'Educational & Research Stakeholder', desc: 'Curriculum walkthroughs, formal proofs & scenario simulations' },
    { id: 'FINANCIAL_INSTITUTION', label: 'Financial Institution (G-SIFI)', desc: 'Model risk (SR 11-7) & TEE enclaves' },
  ];

  const visibleNavItems = navItems.filter(item => canAccessRoute(state.role, item.path));
  const accessCheck = validateModuleAccess(location.pathname);
  const routeAllowed = accessCheck.allowed;

  // Derive page title for breadcrumb
  const currentNav = navItems.find(item => item.path === location.pathname);
  const pageTitle = currentNav?.label || 'Supervisory Brief';
  const activeClearance = personaMetadata[state.role]?.clearanceLevel || 'UNRESTRICTED_SUPERVISORY';

  const handleHeaderPdfExport = () => {
    const safeTitle = pageTitle.replace(/[^a-zA-Z0-9]+/g, '-');
    triggerExportToast(
      `${pageTitle} PDF Dossier`,
      'PDF',
      `GIEN-${safeTitle}-${new Date().toISOString().slice(0, 10)}.pdf`
    );
    window.print();
  };

  return (
    <div className="print-root-unlock flex h-screen bg-[var(--gien-bg-canvas)] text-[var(--gien-text-primary)] font-sans overflow-hidden transition-colors duration-200">
      {/* Sidebar Desktop (Collapsible & Pinnable) */}
      <aside
        data-testid="desktop-sidebar"
        onMouseEnter={() => {
          if (!sidebarPinned) setSidebarHovered(true);
        }}
        onMouseLeave={() => {
          if (!sidebarPinned) setSidebarHovered(false);
        }}
        className={`hidden lg:flex ${
          isSidebarCompact ? 'w-[72px]' : 'w-[292px]'
        } transition-[width] duration-200 bg-gray-950 border-r border-gray-800/80 flex-col justify-between shrink-0 z-20 overflow-hidden`}
      >
        <div>
          {/* Brand header */}
          <div className={`p-3 border-b border-gray-800/80 flex items-center ${isSidebarCompact ? 'justify-center flex-col gap-2' : 'justify-between'}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-500/20 font-mono text-base shrink-0">
                Ω
              </div>
              {!isSidebarCompact && (
                <div className="min-w-0">
                  <span className="font-bold text-sm tracking-tight text-white block truncate">GIEN Planetary Mesh</span>
                  <span className="text-[10px] font-mono text-cyan-400 font-semibold">{state.phase}</span>
                </div>
              )}
            </div>
            <div className={`flex items-center gap-1 shrink-0 ${isSidebarCompact ? 'flex-col' : ''}`}>
              <button
                type="button"
                data-testid="sidebar-pin-btn"
                onClick={toggleSidebarPin}
                title={sidebarPinned ? 'Unpin sidebar (auto-collapse with hover expand)' : 'Pin sidebar open'}
                aria-label={sidebarPinned ? 'Unpin sidebar' : 'Pin sidebar'}
                className={`p-1 rounded-md border transition-colors ${
                  sidebarPinned
                    ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-300'
                    : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                {sidebarPinned ? <Pin size={12} /> : <PinOff size={12} />}
              </button>
              <button
                type="button"
                data-testid="sidebar-collapse-btn"
                onClick={toggleSidebarCollapse}
                title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="p-1 rounded-md bg-gray-900 border border-gray-800 text-gray-400 hover:text-white transition-colors"
              >
                {sidebarCollapsed ? <PanelLeftOpen size={12} /> : <PanelLeftClose size={12} />}
              </button>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="p-2 space-y-1 overflow-y-auto max-h-[calc(100vh-270px)]">
            {!isSidebarCompact && (
              <div className="px-2 py-1 text-[10px] font-mono text-gray-400 uppercase tracking-wider font-semibold flex items-center justify-between">
                <span>Supervisory Navigation</span>
                <span className="text-[9px] text-indigo-400">{visibleNavItems.length}/{navItems.length}</span>
              </div>
            )}
            {visibleNavItems.map(item => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={isSidebarCompact ? item.label : undefined}
                  className={({ isActive }) => `
                    flex items-center ${isSidebarCompact ? 'justify-center px-1.5' : 'justify-between px-2.5'} gap-2 py-2 rounded-lg text-xs font-medium transition-all group
                    ${isActive
                      ? 'bg-indigo-600/20 text-white border border-indigo-500/40 shadow-sm'
                      : 'text-gray-400 hover:bg-gray-900 hover:text-gray-200'
                    }
                  `}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon size={15} className="text-gray-400 group-hover:text-indigo-400 transition-colors shrink-0" />
                    {!isSidebarCompact && <span className="truncate">{item.label}</span>}
                  </div>
                  {!isSidebarCompact ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <NavHealthDot
                        indicator={navHealthMap[item.path]}
                        routePath={item.path}
                        routeLabel={item.label}
                      />
                      {item.badge && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-gray-900 border border-gray-800 text-gray-400 group-hover:text-indigo-300">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  ) : (
                    <NavHealthDot
                      indicator={navHealthMap[item.path]}
                      routePath={item.path}
                      routeLabel={item.label}
                    />
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar: Session Role & Enclave Heartbeat */}
        <div className="p-2.5 border-t border-gray-800/80 bg-gray-950/60 space-y-2 font-mono text-xs">
          {!isSidebarCompact && (
            <div className="p-2.5 rounded-lg bg-gray-900 border border-gray-800">
              <div className="flex justify-between items-center text-[10px] text-gray-400 mb-1">
                <span>ACTIVE ROLE (RBAC)</span>
                <span className="text-indigo-400 font-semibold">{ROLES_CONFIG[state.role]?.shortLabel || state.role}</span>
              </div>
              <select
                value={state.role}
                onChange={(e) => setRole(e.target.value as Role)}
                className="w-full bg-black text-gray-200 text-[11px] rounded p-1.5 border border-gray-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                {rolesList.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            data-testid="sidebar-simulation-badge"
            onClick={toggleSimulationMode}
            className={`w-full flex items-center ${isSidebarCompact ? 'justify-center px-1' : 'justify-between px-2.5'} py-1.5 rounded-lg border text-[10px] font-mono font-bold transition-colors ${
              simulationMode
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
            }`}
            title="Toggle Global Simulation vs Production Supervisory State"
          >
            <span>
              {isSidebarCompact
                ? simulationMode
                  ? 'SIM'
                  : 'PRD'
                : simulationMode
                ? 'FICTIONAL / SIMULATION ONLY'
                : 'PRODUCTION SUPERVISORY'}
            </span>
            {!isSidebarCompact && <span className="opacity-75">SGR-028</span>}
          </button>

          {!isSidebarCompact && (
            <div className="flex items-center justify-between px-1 text-[10px] text-gray-400">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                WORM Root Sync
              </span>
              <span className="text-gray-400">ML-DSA-65</span>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="print-root-unlock flex-1 min-w-0 flex flex-col overflow-x-clip overflow-y-hidden">
        {/* Top Header (Single Compact Supervisory Row — stacked banners collapsed into toggle menu) */}
        <header className="no-print h-14 border-b border-gray-800/80 bg-gray-950/95 px-3 sm:px-4 lg:px-5 flex items-center justify-between gap-2 shrink-0 relative z-30">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1.5 rounded-lg bg-gray-900 text-gray-400 hover:text-white border border-gray-800 shrink-0"
              aria-label="Toggle mobile navigation"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            {/* Breadcrumb & Subtle Pulsing Connectivity Indicator */}
            <div className="flex items-center gap-2 text-xs font-mono text-gray-400 min-w-0 flex-1 overflow-hidden">
              <span className="text-gray-300 font-medium hidden sm:inline shrink-0">GIEN</span>
              <ChevronRight size={13} className="text-gray-500 hidden sm:inline shrink-0" />
              <span className="text-indigo-400 font-bold truncate">{pageTitle}</span>
              <span className="hidden 2xl:inline text-gray-600">|</span>
              <span className="hidden 2xl:inline text-[11px] text-gray-400 font-sans truncate">
                Window: {state.evaluationWindow}
              </span>
              <span
                data-testid="header-connectivity-indicator"
                role="status"
                aria-live="polite"
                title={
                  connectivityState === 'LIVE'
                    ? 'Firebase Auth & Telemetry Gateway Reachable'
                    : connectivityState === 'SIMULATED'
                    ? 'Operating on deterministic local simulation & cached telemetry fallback'
                    : 'Browser network offline — cached telemetry active'
                }
                className={`hidden xl:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10px] font-mono shrink-0 ${
                  connectivityState === 'LIVE'
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    : connectivityState === 'SIMULATED'
                    ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                    : 'bg-red-500/10 text-red-300 border-red-500/30'
                }`}
              >
                <span className="relative flex h-2 w-2">
                  {connectivityState !== 'OFFLINE' && (
                    <span
                      className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                        connectivityState === 'LIVE' ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      connectivityState === 'LIVE'
                        ? 'bg-emerald-400'
                        : connectivityState === 'SIMULATED'
                        ? 'bg-amber-400'
                        : 'bg-red-400'
                    }`}
                  />
                </span>
                <span className="hidden 2xl:inline">
                  {connectivityState === 'LIVE'
                    ? 'Backend: Live'
                    : connectivityState === 'SIMULATED'
                    ? 'Telemetry: Simulated'
                    : 'Offline Cache'}
                </span>
                <span className="2xl:hidden">
                  {connectivityState === 'LIVE'
                    ? 'Live'
                    : connectivityState === 'SIMULATED'
                    ? 'Sim'
                    : 'Offline'}
                </span>
                {cloudUserUid && (
                  <span className="ml-0.5 text-cyan-300 border-l border-white/15 pl-1.5">
                    Cloud
                  </span>
                )}
              </span>
              <button
                type="button"
                data-testid="header-toggle-ticker-btn"
                aria-expanded={headerTickerExpanded}
                onClick={() => setHeaderTickerExpanded(prev => !prev)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-mono font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  headerTickerExpanded
                    ? 'bg-indigo-600/25 text-indigo-200 border-indigo-400/60'
                    : activeAlertsCount > 0 || state.globalAlerts > 0
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                    : 'bg-gray-900 text-gray-300 border-gray-800 hover:border-gray-700'
                }`}
                title="Expand or collapse the supervisory risk ticker & threshold alert banners"
              >
                <Activity size={11} className="shrink-0" />
                <span className="hidden sm:inline">{headerTickerExpanded ? 'Hide Ticker' : 'Ticker'}</span>
              </button>
            </div>
          </div>

          {/* Right Action Bar (7 Crisp Controls Max) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* 1. Quick Search & GlobalGovSearch Trigger (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-850 text-gray-300 border border-gray-800 hover:border-indigo-500/50 text-xs font-mono transition-all group whitespace-nowrap shrink-0"
              title={`Search regulatory corpus with Fuse.js (${hotkeyConfig.OPEN_COMMAND_PALETTE.combo})`}
            >
              <Search size={13} className="text-gray-400 group-hover:text-indigo-400" />
              <span className="hidden 2xl:inline text-gray-300 group-hover:text-white">Search</span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] text-gray-400 bg-gray-950 border border-gray-800 rounded font-mono">
                {hotkeyConfig.OPEN_COMMAND_PALETTE.combo}
              </kbd>
            </button>

            {/* 2. Compact Game Score HUD Link */}
            <button
              type="button"
              data-testid="header-game-score-badge"
              onClick={() => navigate('/governance-game')}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0"
              title="Open Sentinel Alignment Challenge & Recon Vault"
            >
              <Trophy size={13} className="text-amber-400" />
              <span className="tabular-nums">{gameScoreState.score} pts</span>
            </button>

            {/* 3. Primary Dark / Light Mode Toggle + System Preset */}
            <div
              className="flex items-center bg-gray-900 border border-gray-800 rounded-lg p-0.5 text-[11px] font-mono shrink-0"
              role="group"
              aria-label="Theme Selector"
            >
              <button
                type="button"
                data-testid="dark-mode-toggle"
                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                aria-pressed={resolvedTheme === 'dark'}
                aria-label={resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                title={`Toggle Dark/Light Mode (Current: ${resolvedTheme})`}
                className="flex items-center gap-1 px-2 py-1 rounded-md bg-indigo-600 text-white font-semibold transition-colors"
              >
                {resolvedTheme === 'dark' ? <Moon size={12} /> : <Sun size={12} />}
                <span className="hidden sm:inline">{resolvedTheme === 'dark' ? 'Dark' : 'Light'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('system')}
                aria-label="Switch to System Theme"
                title={`System Theme (${resolvedTheme})${theme === 'system' ? ' (Active)' : ''}`}
                className={`hidden sm:inline-flex p-1.5 rounded-md transition-colors ${
                  theme === 'system'
                    ? 'bg-indigo-500/30 text-indigo-300'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Monitor size={12} />
              </button>
            </div>

            {/* 4. Web Speech API Voice Command Indicator */}
            <VoiceCommandIndicator
              isListening={voice.isListening}
              isSupported={voice.isSupported}
              transcript={voice.transcript}
              lastCommand={voice.lastCommand}
              feedback={voice.feedback}
              error={voice.error}
              waveformMode={voice.waveformMode}
              toggleListening={voice.toggleListening}
              executeCommand={voice.executeCommand}
            />

            {/* 5. Persistent Notification History Side-Panel Trigger */}
            <button
              type="button"
              data-testid="header-alerts-toggle"
              aria-expanded={notificationHistoryOpen}
              aria-label="Toggle Systemic Risk Alert History Drawer"
              onClick={() => setNotificationHistoryOpen(!notificationHistoryOpen)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all whitespace-nowrap shrink-0 ${
                activeAlertsCount > 0
                  ? 'bg-red-500/15 text-red-300 border-red-500/40 hover:bg-red-500/25'
                  : 'bg-gray-900 text-gray-300 border-gray-800 hover:border-gray-700'
              }`}
              title="Toggle Systemic Risk Alert History Drawer"
            >
              <Bell size={14} className={activeAlertsCount > 0 ? 'text-red-400 animate-pulse' : 'text-gray-400'} />
              <span className="hidden lg:inline">Alerts</span>
              {activeAlertsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px] font-bold tabular-nums">
                  {activeAlertsCount}
                </span>
              )}
            </button>

            {/* 5b. Server-Side AI Key Verification & Quota Settings */}
            <button
              type="button"
              data-testid="header-api-key-settings-btn"
              onClick={() => setApiKeyModalOpen(true)}
              aria-label="Open Server-Side AI Key Verification Settings"
              title="Server-Side AI Key Verification & Rate-Limit Quota Settings"
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-cyan-300 border border-gray-800 hover:border-cyan-500/40 text-xs font-mono transition-colors shrink-0"
            >
              <KeyRound size={13} className="text-cyan-400" />
              <span className="hidden xl:inline">AI Key</span>
            </button>

            {/* 6. Compact Categorized Supervisory Utilities Menu */}
            <div className="relative" ref={utilitiesMenuRef}>
              <button
                type="button"
                data-testid="header-utilities-menu-btn"
                aria-expanded={utilitiesMenuOpen}
                aria-haspopup="menu"
                onClick={() => setUtilitiesMenuOpen(prev => !prev)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all whitespace-nowrap shrink-0 ${
                  utilitiesMenuOpen
                    ? 'bg-indigo-600/25 text-indigo-200 border-indigo-400'
                    : 'bg-gray-900 text-gray-200 border-gray-800 hover:border-indigo-500/40'
                }`}
                title="Role, Cloud Sync, Telemetry Controls, Voice Log & Exports"
              >
                <Wrench size={13} className="text-indigo-400" />
                <span className="hidden sm:inline">Utilities</span>
                <ChevronDown size={12} className={`transition-transform ${utilitiesMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {utilitiesMenuOpen && (
                <div
                  data-testid="header-utilities-menu"
                  role="menu"
                  className="absolute right-0 top-11 w-[330px] sm:w-[360px] max-h-[80vh] overflow-y-auto bg-gray-950 border border-gray-800 rounded-xl shadow-2xl p-3.5 space-y-3.5 z-50 font-mono text-xs"
                >
                  {/* Section 1: Stakeholder Persona & RBAC */}
                  <div className="space-y-2 pb-3 border-b border-gray-800/80">
                    <div className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                      Stakeholder &amp; RBAC Clearance
                    </div>
                    <StakeholderPersona variant="compact" />
                    <div className="flex items-center gap-1.5 bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5">
                      <label htmlFor="header-rbac-role" className="text-[10px] text-gray-400 uppercase font-semibold shrink-0">
                        Role:
                      </label>
                      <select
                        id="header-rbac-role"
                        aria-label="Header RBAC Role Selector"
                        value={state.role}
                        onChange={(e) => setRole(e.target.value as Role)}
                        className="w-full bg-transparent text-indigo-300 text-xs font-semibold focus:outline-none cursor-pointer"
                      >
                        {rolesList.map(r => (
                          <option key={r.id} value={r.id} className="bg-gray-950 text-gray-100">
                            {ROLES_CONFIG[r.id]?.name || r.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setUtilitiesMenuOpen(false);
                          setUserProfileSettingsOpen(true);
                        }}
                        className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-800 text-[11px]"
                      >
                        <UserCog size={12} className="text-indigo-400" />
                        <span>Settings</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUtilitiesMenuOpen(false);
                          setPersonaModalOpen(true);
                        }}
                        className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-800 text-[11px]"
                      >
                        <UserCheck size={12} className="text-cyan-400" />
                        <span>Clearance</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUtilitiesMenuOpen(false);
                          setProfileModalOpen(true);
                        }}
                        className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-800 text-[11px]"
                      >
                        <Sliders size={12} className="text-indigo-400" />
                        <span>Profile</span>
                      </button>
                    </div>
                  </div>

                  {/* Section 2: Cloud Firestore Persistence */}
                  <div className="space-y-2 pb-3 border-b border-gray-800/80">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-wider text-gray-400 font-bold flex items-center gap-1">
                        {cloudUserUid ? (
                          <Cloud size={12} className="text-emerald-400" />
                        ) : (
                          <CloudOff size={12} className="text-gray-400" />
                        )}
                        Firestore Cloud Sync
                      </span>
                      <span
                        data-testid="utilities-cloud-status-badge"
                        className={`text-[10px] px-1.5 py-0.5 rounded border ${
                          cloudUserUid
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                            : 'bg-gray-900 text-gray-400 border-gray-800'
                        }`}
                      >
                        {cloudSyncStatus}
                      </span>
                    </div>
                    {cloudUserUid ? (
                      <div className="flex items-center justify-between gap-2 bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5">
                        <span className="text-[11px] text-emerald-300 truncate">
                          {cloudUserEmail || 'Signed in'}
                        </span>
                        <button
                          type="button"
                          data-testid="utilities-cloud-signout-btn"
                          onClick={() => void signOutFromCloudSync()}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 text-[10px] shrink-0"
                        >
                          <LogOut size={11} />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        data-testid="utilities-cloud-signin-btn"
                        disabled={!cloudAuthReady}
                        onClick={() => void signInToCloudSync()}
                        className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 disabled:opacity-50 text-indigo-200 border border-indigo-500/40 text-[11px] font-bold transition-colors"
                      >
                        <LogIn size={12} />
                        <span>Sign In with Google to Sync Cloud State</span>
                      </button>
                    )}
                    {cloudAuthError && (
                      <p className="text-[10px] text-amber-300 leading-snug">{cloudAuthError}</p>
                    )}
                  </div>

                  {/* Section 3: Telemetry, Simulation & Voice Controls */}
                  <div className="space-y-2 pb-3 border-b border-gray-800/80">
                    <div className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                      Telemetry, Audio &amp; Simulation
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={togglePolling}
                        aria-pressed={isPollingEnabled}
                        title={`Last poll: ${lastPollTimestamp}`}
                        className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] ${
                          isPollingEnabled
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                            : 'bg-gray-900 text-gray-300 border-gray-800'
                        }`}
                      >
                        <Radio
                          size={12}
                          className={
                            isPollingFetching
                              ? 'text-cyan-400 animate-spin'
                              : isPollingEnabled
                              ? 'text-emerald-400'
                              : 'text-gray-500'
                          }
                        />
                        <span>{isPollingEnabled ? '60s Poll: ON' : '60s Poll: OFF'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={toggleComputeMode}
                        className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] ${
                          state.computeMode === 'ELEVATED'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/45'
                            : 'bg-gray-900 text-gray-300 border-gray-800'
                        }`}
                      >
                        <Zap size={12} />
                        <span>{state.computeMode}</span>
                      </button>

                      <button
                        type="button"
                        onClick={toggleSimulationMode}
                        className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] ${
                          simulationMode
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        }`}
                      >
                        <FlaskConical size={12} />
                        <span>{simulationMode ? 'Simulation: ON' : 'Production View'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={isSpeaking ? stopVoiceBriefing : startVoiceBriefing}
                        className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] ${
                          isSpeaking
                            ? 'bg-indigo-600 text-white border-indigo-400'
                            : 'bg-gray-900 text-gray-300 border-gray-800'
                        }`}
                      >
                        {isSpeaking ? <VolumeX size={12} /> : <Volume2 size={12} className="text-indigo-400" />}
                        <span>{isSpeaking ? 'Stop Audio' : 'Audio Brief'}</span>
                      </button>

                      <button
                        type="button"
                        data-testid="header-voice-history-btn"
                        aria-expanded={voiceHistoryDrawerOpen}
                        aria-label="Open VoiceCommand History Drawer"
                        onClick={() => {
                          setUtilitiesMenuOpen(false);
                          setVoiceHistoryDrawerOpen(!voiceHistoryDrawerOpen);
                        }}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-800 text-[11px]"
                      >
                        <History size={12} className="text-indigo-400" />
                        <span>Voice Log ({voiceCommandHistory.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setUtilitiesMenuOpen(false);
                          setHotkeyModalOpen(true);
                        }}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-800 text-[11px]"
                      >
                        <Keyboard size={12} className="text-indigo-400" />
                        <span>Hotkeys</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      data-testid="utilities-toggle-ticker-btn"
                      aria-pressed={headerTickerExpanded}
                      onClick={() => {
                        setHeaderTickerExpanded(prev => !prev);
                        setUtilitiesMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-800 text-[11px]"
                    >
                      <Activity size={12} className="text-cyan-400" />
                      <span>{headerTickerExpanded ? 'Collapse Risk Ticker & Banners' : 'Expand Risk Ticker & Banners'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setUtilitiesMenuOpen(false);
                        setWalkthroughOpen(true);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-800 text-[11px]"
                    >
                      <Sparkles size={12} className="text-indigo-400" />
                      <span>Launch Supervisory Walkthrough Tour</span>
                    </button>
                  </div>

                  {/* Section 4: Workflows & Archival Exports */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                      Workflows &amp; Regulatory Exports
                    </div>
                    <button
                      type="button"
                      data-testid="utilities-mfa-emergency-btn"
                      onClick={() => {
                        setUtilitiesMenuOpen(false);
                        setEmergencyStopOpen(true);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/35 text-red-200 border border-red-500/45 text-[11px] font-bold"
                    >
                      <AlertOctagon size={13} className="text-red-400" />
                      <span>Executive MFA Emergency Control Panel</span>
                    </button>
                    <button
                      type="button"
                      data-testid="utilities-breach-oscal-btn"
                      onClick={() => {
                        setUtilitiesMenuOpen(false);
                        setBreachPipelineOpen(true);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-200 border border-emerald-500/45 text-[11px] font-bold"
                    >
                      <FileCheck2 size={13} className="text-emerald-400" />
                      <span>Breach → Containment → OSCAL 1.2.3</span>
                    </button>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        data-testid="header-export-data"
                        aria-label="Open global Export Data modal"
                        onClick={() => {
                          setUtilitiesMenuOpen(false);
                          setExportDataModalOpen(true);
                        }}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/30 text-emerald-200 border border-emerald-500/40 text-[11px] font-semibold"
                      >
                        <Download size={12} className="text-emerald-400" />
                        <span>Export Data</span>
                      </button>
                      <button
                        type="button"
                        data-testid="header-export-pdf"
                        aria-label="Export Report as print or PDF"
                        onClick={() => {
                          setUtilitiesMenuOpen(false);
                          handleHeaderPdfExport();
                        }}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-200 border border-indigo-500/40 text-[11px] font-semibold"
                      >
                        <Printer size={12} className="text-cyan-400" />
                        <span>Export Report</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      data-testid="utilities-export-config-json-btn"
                      onClick={() => {
                        setUtilitiesMenuOpen(false);
                        void (async () => {
                          const rateLimitPolicy = await fetchServerRateLimitPolicy();
                          const snapshot = buildSanitizedAppConfigSnapshot({
                            state,
                            theme,
                            resolvedTheme,
                            simulationMode,
                            isPollingEnabled,
                            isStreaming,
                            streamingSpeedMs: streamingSpeed,
                            safeguardMode,
                            pqcLedgerLocked,
                            agentDriftHalted,
                            trajectoryThresholds,
                            hotkeyConfig,
                            personaMetadata,
                            webhookEndpoints,
                            cloudSync: {
                              connected: Boolean(cloudUserUid),
                              status: cloudSyncStatus,
                            },
                            rateLimitPolicy: rateLimitPolicy || undefined,
                          });
                          const filename = triggerAppConfigJsonDownload(snapshot);
                          triggerExportToast('App Configuration & Environment', 'JSON', filename);
                        })();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-600/15 hover:bg-cyan-600/30 text-cyan-200 border border-cyan-500/40 text-[11px] font-semibold"
                      title="Export sanitized application configuration and environment settings as JSON (secrets redacted)"
                    >
                      <Sliders size={12} className="text-cyan-400" />
                      <span>Export App Config &amp; Env (JSON)</span>
                    </button>
                    <button
                      type="button"
                      data-testid="utilities-api-key-settings-btn"
                      onClick={() => {
                        setUtilitiesMenuOpen(false);
                        setApiKeyModalOpen(true);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600/15 hover:bg-indigo-600/30 text-indigo-200 border border-indigo-500/40 text-[11px] font-semibold"
                    >
                      <KeyRound size={12} className="text-indigo-400" />
                      <span>Server AI Key Verification &amp; Quotas</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 7. Global Instant EMERGENCY STOP Button */}
            <button
              type="button"
              data-testid="header-emergency-stop-btn"
              onClick={() => {
                if (safeguardMode) {
                  setEmergencyStopOpen(true);
                } else {
                  engageSafeguardMode('Header Emergency Stop tripwire activated', 'HEADER_EMERGENCY_STOP');
                }
              }}
              aria-pressed={safeguardMode}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 border ${
                safeguardMode
                  ? 'bg-red-600 hover:bg-red-500 text-white border-red-400 shadow-lg shadow-red-600/30 animate-pulse'
                  : 'bg-red-950/60 hover:bg-red-700 text-red-200 hover:text-white border-red-500/60 shadow-sm shadow-red-500/15'
              }`}
              title={
                safeguardMode
                  ? 'Safeguard Mode ENGAGED across all governance stacks — click to inspect or disarm'
                  : 'Instantly engage Safeguard Mode across Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0'
              }
            >
              <AlertOctagon size={14} className={safeguardMode ? 'text-white' : 'text-red-400 animate-pulse'} />
              <span className="hidden sm:inline">{safeguardMode ? 'SAFEGUARD ACTIVE' : 'EMERGENCY STOP'}</span>
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-gray-950 border-b border-gray-800 p-4 space-y-2 z-30">
            <div className="grid grid-cols-2 gap-2">
              {visibleNavItems.map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 p-2 rounded bg-gray-900 text-xs text-gray-300 hover:text-white"
                >
                  <item.icon size={14} className="text-indigo-400 shrink-0" />
                  <span className="truncate flex-1">{item.label}</span>
                  <NavHealthDot
                    indicator={navHealthMap[item.path]}
                    routePath={item.path}
                    routeLabel={item.label}
                  />
                </NavLink>
              ))}
            </div>
            <div className="pt-2 border-t border-gray-800 flex items-center justify-between">
              <span className="text-xs text-gray-400 font-mono">Role:</span>
              <select
                value={state.role}
                onChange={(e) => setRole(e.target.value as Role)}
                className="bg-black text-xs text-white p-1 rounded border border-gray-700"
              >
                {rolesList.map(r => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Global Safeguard Mode Instant Containment Banner */}
        {safeguardMode && (
          <div
            data-testid="global-safeguard-banner"
            role="alert"
            className="bg-red-950/85 border-b-2 border-red-500 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-red-100 shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertOctagon size={15} className="text-red-400 shrink-0 animate-pulse" />
              <span className="px-1.5 py-0.5 rounded bg-red-600 text-white font-bold text-[10px] uppercase tracking-wider shrink-0">
                SAFEGUARD MODE ACTIVE
              </span>
              <span className="truncate">
                Sentinel v2.4, Omni-Sentinel v4.0 &amp; SCP v3.0 locked ({safeguardTriggerSource || 'TRIPWIRE'} @ {safeguardEngagedAt || 'NOW'}). {safeguardReason || ''}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/governance-stacks')}
                className="px-2.5 py-1 rounded bg-gray-950/80 hover:bg-gray-900 text-red-200 border border-red-500/40 text-[11px] font-bold transition-colors"
              >
                Inspect Stacks
              </button>
              <button
                type="button"
                onClick={() => setEmergencyStopOpen(true)}
                className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white border border-red-400/50 text-[11px] font-bold transition-colors"
              >
                Details
              </button>
              <button
                type="button"
                data-testid="banner-disarm-safeguard-btn"
                onClick={disarmSafeguardMode}
                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition-colors"
              >
                Disarm Safeguard
              </button>
            </div>
          </div>
        )}

        {/* Collapsible Secondary Status Banner (Expanded via compact header toggle or Utilities menu) */}
        {headerTickerExpanded && (
          <div data-testid="header-expanded-banner-tray" className="shrink-0">
            <AppShellRiskTickerBar />
          </div>
        )}

        {/* Automated Systemic Risk Threshold Breach Global Banner (renders null when nominal) */}
        <GlobalThresholdAlertBanner />

        {/* Page Content Viewport */}
        <main className="print-main-unlock flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-8 bg-gray-950">
          {/* Print-only Supervisory Attribution Header */}
          <div className="hidden print:block mb-4 pb-3 border-b-2 border-gray-800 text-xs font-mono">
            <div className="flex items-center justify-between">
              <strong className="text-base uppercase tracking-wider">GIEN Planetary Governance Mesh — Supervisory PDF Dossier</strong>
              <span>Protocol SGR-028 // {state.phase}</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-4 text-[11px]">
              <span>View: {pageTitle}</span>
              <span>Role: {ROLES_CONFIG[state.role]?.name || state.role}</span>
              <span>Clearance: {CLEARANCE_LABELS[activeClearance] || activeClearance}</span>
              <span>Window: {state.evaluationWindow}</span>
              <span>Anchor: NIST FIPS 204 ML-DSA-65</span>
            </div>
          </div>
          <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6">
            {routeAllowed ? (
              children
            ) : (
              <div className="p-8 rounded-2xl bg-gray-900 border border-amber-500/40 max-w-2xl mx-auto mt-10 space-y-4 font-sans shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                    <ShieldOff size={22} />
                  </div>
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold block">
                      RBAC Route Guard — Access Scoped
                    </span>
                    <h2 className="text-xl font-bold text-white">
                      {pageTitle} is outside the {ROLES_CONFIG[state.role]?.shortLabel || state.role} mandate
                    </h2>
                  </div>
                </div>
                <p className="text-sm text-gray-300 leading-relaxed">
                  {accessCheck.message}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setUserProfileSettingsOpen(true)}
                    className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold transition-colors"
                  >
                    Configure User Profile Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold transition-colors"
                  >
                    Return to Daily Brief
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('REGULATOR')}
                    className="px-4 py-2 rounded-lg bg-gray-950 hover:bg-gray-800 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold transition-colors"
                  >
                    Switch Role to Lead Regulator
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Global Fuse.js Search Modal (Ctrl+K or Cmd+K) */}
      <GlobalGovSearch />

      {/* Real-time Systemic Risk Alert Toast Notification System */}
      <SystemicRiskAlertToasts />

      {/* Stakeholder Profile & Clearance Modal (Level 1-5, Sectoral Authority, Cadence) */}
      <StakeholderProfileModal />

      {/* Systemic Risk Alert History Drawer */}
      <AlertHistoryDrawer />

      {/* Persistent Notification History Side-Panel */}
      <NotificationHistory />

      {/* Emergency Stop Safeguard Modal */}
      <EmergencyStopModal 
        isOpen={emergencyStopOpen} 
        onClose={() => setEmergencyStopOpen(false)} 
      />

      {/* Voice Command Reference Modal */}
      <VoiceCommandReferenceModal />

      {/* VoiceCommand Directive History Header Drawer */}
      <VoiceCommandHistoryDrawer onReplayCommand={voice.executeCommand} />

      {/* Stakeholder Clearance & Persona Metadata Modal */}
      <PersonaModal
        isOpen={personaModalOpen}
        onClose={() => setPersonaModalOpen(false)}
      />

      {/* User Profile & Cross-Module Affiliation / Clearance Settings Modal */}
      <UserProfileSettings />

      {/* Real-Time Regulatory Notification Feed */}
      <RealTimeNotificationService />

      {/* Export Submission Package & Report Toast Notification System */}
      <ExportNotificationToast />

      {/* Global Archival Export Data Modal */}
      <ExportDataModal />

      {/* Server-Side AI Key Verification & Quota Settings Modal */}
      <ApiKeySettingsModal
        isOpen={apiKeyModalOpen}
        onClose={() => setApiKeyModalOpen(false)}
      />

      {/* Compliance Scanner Real-Time Regression & Violation Toast Alerts */}
      <ScannerAlertToast />

      {/* Onboarding & Platform Walkthrough Modal */}
      <AppWalkthrough />

      {/* End-to-End Breach Detection -> Containment -> WORM Audit -> Signed OSCAL 1.2.3 Pipeline */}
      <BreachToOscalPipelineDrawer />

      {/* Global EU AI Act & DORA Risk Index Hover Tooltip */}
      <GlobalRiskIndexTooltipOverlay />
    </div>
  );
};
