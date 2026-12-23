import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { 
  Role, 
  ComputeMode, 
  GovernanceState, 
  AutonomousAgent, 
  RiskIndexItem,
  StakeholderPreferences,
  SystemicRiskAlertItem,
  PersonaMetadata,
  ExportNotificationItem,
  StakeholderActivityLogItem,
  ScannerAlertNotification,
  ClearanceLevel,
  RegulatoryAuditEvent,
  RegulatoryAuditSource,
  RegulatoryAuditAction,
  HotkeyActionId,
  HotkeyBinding,
  HotkeyConfig,
} from '../types/index.ts';
import { nextSequenceToken, seededHex } from '../utils/prng.ts';
import { EVALUATION_WINDOW_DEFAULT, CURRENT_PHASE, RISK_INDICES_DATA, AUTONOMOUS_AGENTS } from '../data/mockData.ts';
import {
  PqcLedgerTelemetry,
  INITIAL_PQC_LEDGER_TELEMETRY,
  stepRiskIndices,
  stepAutonomousAgents,
  stepCrossSectorRisks,
  stepPqcLedgerTelemetry,
  applySystemShock,
  applyCrossSectorShock,
  applyAgentDriftIncrease
} from '../utils/telemetrySimulationEngine.ts';
import {
  TelemetryService,
  fetchSystemicRiskTelemetrySnapshot
} from '../services/TelemetryService.ts';
import {
  validateCrossModuleAccess,
  CrossModuleValidationResult
} from '../utils/rbac.ts';
import {
  DEFAULT_COMPLETED_CHECKLIST_IDS,
  REGULATORY_MILESTONES,
} from '../utils/regulatoryChecklist.ts';
import {
  PqcWormLogEntry,
  buildInitialWormLogEntries,
} from '../utils/cryptoSigner.ts';
import { OscalScanSummary, runOscalScan } from '../utils/oscalScanner.ts';
import {
  MOCK_OSCAL_123_ASSESSMENT_JSON,
  MOCK_OPA_REGO_POLICY,
  Oscal123RegoScanReport,
  scanOscal123WithRego,
} from '../utils/oscal123RegoScanner.ts';
import {
  applyTrajectoryVelocitySurge,
  TrajectoryThresholdConfig,
  DEFAULT_TRAJECTORY_THRESHOLDS,
  loadTrajectoryThresholds,
  saveTrajectoryThresholds,
  validateTrajectoryThresholds,
  TRAJECTORY_THRESHOLDS_STORAGE_KEY,
} from '../utils/riskTrajectoryMonitor.ts';
import {
  evaluateRiskThresholdBreaches,
  computeThresholdTransitions,
  ThresholdBreachSeverity,
  RiskThresholdBreach,
} from '../utils/riskThresholdMonitor.ts';
import {
  SecurityWebhookEndpoint,
  WebhookDispatchRecord,
  WebhookChannelProvider,
  WebhookSeverityTrigger,
  loadWebhookEndpoints,
  saveWebhookEndpoints,
  loadWebhookDispatchLog,
  saveWebhookDispatchLog,
  dispatchBreachesToWebhooks,
  validateWebhookEndpointInput,
} from '../utils/webhookDispatcher.ts';
import {
  GameScoreState,
  GovernanceActivityCategory,
  applyChoiceAnswer,
  applyGovernanceActivityScore,
  applySecretDiscovery,
  resetGameState,
  loadGameScoreState,
  saveGameScoreState,
} from '../utils/governanceGameEngine.ts';
import {
  VoiceCommandHistoryEntry,
  createVoiceHistoryEntry,
  appendVoiceHistoryEntry,
  loadVoiceCommandHistory,
  saveVoiceCommandHistory,
} from '../utils/voiceCommandHistory.ts';
import { VoiceCommandExecutionResult } from '../utils/voiceCommander.ts';
import {
  CloudSyncState,
  fetchGameScoreFromCloud,
  fetchRecentAuditEventsFromCloud,
  fetchRiskThresholdsFromCloud,
  fetchUserProfileFromCloud,
  saveGameScoreToCloud,
  saveRiskThresholdsToCloud,
  saveUserProfileToCloud,
  subscribeFirebaseAuthState,
  subscribeGameScoreFromCloud,
  subscribeRecentAuditEventsFromCloud,
  subscribeRiskThresholdsFromCloud,
  triggerOperatorSignIn,
  triggerOperatorSignOut,
  writeAuditEventToCloud,
} from '../services/firestoreSyncService.ts';
import {
  CloudAuditEventType,
  CloudAuditStatus,
  cloudPayloadToTrajectoryThresholds,
  mapCloudAuditToRegulatoryEvent,
  mergeCloudAndLocalGameScore,
} from '../utils/firestorePayloads.ts';

export type ThemeMode = 'dark' | 'light' | 'system';
export type TelemetryWsStatus = 'CONNECTED' | 'CONNECTING' | 'FALLBACK_SIMULATED' | 'DISCONNECTED';

export interface CrossSectorRisk {
  sector: string;
  category: string;
  riskScore: number; // 0 to 100
  contagionVelocity: number; // 0 to 100
  exposureBln: number;
  status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
  correlatedAgents: string[];
}

interface GovernanceContextType {
  state: GovernanceState;
  setRole: (role: Role) => void;
  setPhase: (phase: string) => void;
  setComputeMode: (mode: ComputeMode) => void;
  toggleComputeMode: () => void;
  toggleKillSwitch: () => void;
  setSearchQuery: (query: string) => void;
  dismissAlert: () => void;
  isSpeaking: boolean;
  startVoiceBriefing: () => void;
  stopVoiceBriefing: () => void;
  
  // Real-time streaming
  isStreaming: boolean;
  toggleStreaming: () => void;
  streamingSpeed: 1000 | 2000 | 5000 | 8000 | 12000 | 15000;
  setStreamingSpeed: (speed: 1000 | 2000 | 5000 | 8000 | 12000 | 15000) => void;
  liveRiskIndices: RiskIndexItem[];
  liveAgents: AutonomousAgent[];
  crossSectorRisks: CrossSectorRisk[];
  pqcLedgerTelemetry: PqcLedgerTelemetry;
  lastTickTimestamp: string;
  streamTransportMode: 'SSE_LIVE' | 'LOCAL_SIMULATION' | 'PAUSED';

  // Command palette
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;

  // Stakeholder Profile & Local Preferences
  preferences: StakeholderPreferences;
  updatePreferences: (prefs: Partial<StakeholderPreferences>) => void;
  resetPreferences: () => void;
  profileModalOpen: boolean;
  setProfileModalOpen: (open: boolean) => void;

  // Stakeholder Persona Metadata & Clearance + Cross-Module UserProfileSettings
  personaMetadata: Record<Role, PersonaMetadata>;
  updatePersonaMetadata: (role: Role, metadata: Partial<PersonaMetadata>) => void;
  personaModalOpen: boolean;
  setPersonaModalOpen: (open: boolean) => void;
  userProfileSettingsOpen: boolean;
  setUserProfileSettingsOpen: (open: boolean) => void;
  validateModuleAccess: (pathname: string, overrideClearance?: ClearanceLevel, overrideOrganization?: string) => CrossModuleValidationResult;

  // 60-second Mock Endpoint Telemetry Polling Service
  isPollingEnabled: boolean;
  togglePolling: () => void;
  lastPollTimestamp: string;
  pollCount: number;
  isPollingFetching: boolean;
  pollTelemetryNow: () => Promise<void>;

  // Systemic Risk Alert History & Notification History Panel
  alertHistory: SystemicRiskAlertItem[];
  addAlertToHistory: (alert: Omit<SystemicRiskAlertItem, 'id' | 'timestamp'>) => void;
  acknowledgeAlert: (id: string) => void;
  acknowledgeAllAlerts: () => void;
  clearAlertHistory: () => void;
  alertHistoryDrawerOpen: boolean;
  setAlertHistoryDrawerOpen: (open: boolean) => void;
  notificationHistoryOpen: boolean;
  setNotificationHistoryOpen: (open: boolean) => void;

  // Stakeholder Profile Modification Audit Log
  stakeholderActivityLog: StakeholderActivityLogItem[];
  logStakeholderActivity: (item: Omit<StakeholderActivityLogItem, 'id' | 'timestamp' | 'pqcAttestationDigest'>) => void;
  clearStakeholderActivityLog: () => void;

  // Export Toast Notification System
  exportNotifications: ExportNotificationItem[];
  triggerExportToast: (title: string, format: 'PDF' | 'JSON' | 'CSV' | 'OSCAL' | 'XML', filename?: string) => void;
  dismissExportToast: (id: string) => void;

  // Real-Time Compliance Scanner Violation & Regression Alerts
  scannerAlerts: ScannerAlertNotification[];
  triggerScannerAlert: (alert: Omit<ScannerAlertNotification, 'id' | 'timestamp'>) => void;
  dismissScannerAlert: (id: string) => void;

  // Global Simulation Mode Branding State
  simulationMode: boolean;
  setSimulationMode: (enabled: boolean) => void;
  toggleSimulationMode: () => void;

  // Voice Command Reference Modal
  voiceRefModalOpen: boolean;
  setVoiceRefModalOpen: (open: boolean) => void;

  // Onboarding Walkthrough Modal
  walkthroughOpen: boolean;
  setWalkthroughOpen: (open: boolean) => void;

  // Theme preference (light / dark / system persisted in localStorage)
  theme: ThemeMode;
  resolvedTheme: 'dark' | 'light';
  setTheme: (theme: ThemeMode) => void;

  // Interactive Risk & Agent Shock Simulation Triggers & Custom Trajectory Thresholds
  triggerSystemShock: () => void;
  triggerAgentDriftIncrease: () => void;
  triggerTrajectoryVelocityBreach: () => void;
  trajectoryThresholds: TrajectoryThresholdConfig;
  updateTrajectoryThresholds: (next: TrajectoryThresholdConfig) => void;
  resetTrajectoryThresholds: () => void;
  trajectoryModalOpen: boolean;
  setTrajectoryModalOpen: (open: boolean) => void;

  // Aggregated Compliance Scanner State (shared between ComplianceScanner & DashboardPage)
  oscalScanSummary: OscalScanSummary;
  updateOscalScanSummary: (summary: OscalScanSummary) => void;
  runComplianceSummarySweep: () => OscalScanSummary;
  oscal123Report: Oscal123RegoScanReport;
  updateOscal123Report: (report: Oscal123RegoScanReport) => void;

  // Regulatory Checklist Milestone Progress
  completedChecklistIds: string[];
  toggleChecklistMilestone: (milestoneId: string) => void;
  resetFrameworkChecklist: (frameworkId: string) => void;

  // PQC WORM Ledger Entries (immutable append-only)
  wormLogEntries: PqcWormLogEntry[];
  appendWormLogEntry: (entry: PqcWormLogEntry) => void;

  // Regulatory Interaction Audit Log (Compliance Matrix & Scanner interactions)
  regulatoryAuditLog: RegulatoryAuditEvent[];
  logRegulatoryInteraction: (event: {
    source: RegulatoryAuditSource;
    action: RegulatoryAuditAction;
    target: string;
    outcome?: 'PASSED' | 'WARNING' | 'FAILED' | 'RECORDED';
    summary: string;
  }) => void;
  clearRegulatoryAuditLog: () => void;

  // Configurable Global Hotkey Bindings
  hotkeyConfig: HotkeyConfig;
  updateHotkeyConfig: (actionId: HotkeyActionId, combo: string) => void;
  resetHotkeyConfig: () => void;
  hotkeyModalOpen: boolean;
  setHotkeyModalOpen: (open: boolean) => void;

  // Global Export Data Archival Modal
  exportDataModalOpen: boolean;
  setExportDataModalOpen: (open: boolean) => void;

  // Risk Metrics Comparison & Historical Regression Modal
  regressionModalOpen: boolean;
  setRegressionModalOpen: (open: boolean) => void;

  // Automated Security Officer Webhook Dispatch System
  webhookEndpoints: SecurityWebhookEndpoint[];
  webhookDispatchLog: WebhookDispatchRecord[];
  webhookModalOpen: boolean;
  setWebhookModalOpen: (open: boolean) => void;
  addWebhookEndpoint: (input: {
    name: string;
    officerRole: string;
    provider: WebhookChannelProvider;
    url: string;
    severityTrigger: WebhookSeverityTrigger;
    liveHttpDispatch?: boolean;
  }) => { ok: boolean; error?: string };
  toggleWebhookEndpoint: (id: string) => void;
  removeWebhookEndpoint: (id: string) => void;
  fireTestWebhook: (breachOverride?: RiskThresholdBreach) => Promise<WebhookDispatchRecord[]>;
  clearWebhookDispatchLog: () => void;

  // Global Safeguard Mode across all governance stacks (Sentinel v2.4, Omni-Sentinel v4.0, SCP v3.0)
  safeguardMode: boolean;
  safeguardEngagedAt: string | null;
  safeguardTriggerSource: 'HEADER_EMERGENCY_STOP' | 'VOICE_COMMAND' | 'AUTOMATED' | null;
  safeguardReason: string | null;
  engageSafeguardMode: (
    reason?: string,
    source?: 'HEADER_EMERGENCY_STOP' | 'VOICE_COMMAND' | 'AUTOMATED'
  ) => void;
  disarmSafeguardMode: () => void;
  pqcLedgerLocked: boolean;
  agentDriftHalted: boolean;
  haltAutonomousAgentDrift: (reason?: string) => void;
  quarantineAgent: (agentId: string, reason?: string) => void;
  togglePqcLedgerLockdown: (lock?: boolean) => void;
  exportOscalBundle: () => void;

  // Live Telemetry WebSocket Connection Status & Retry
  wsStatus: TelemetryWsStatus;
  wsRetryCount: number;
  wsLastMessageUtc: string;
  reconnectTelemetrySocket: () => void;

  // Game Score Tracking System (starts at 0, increments on correct choices & secrets)
  gameScoreState: GameScoreState;
  submitGameChoice: (
    questionId: string,
    optionId: string
  ) => { isCorrect: boolean; pointsAwarded: number; rationale: string };
  discoverGameSecret: (
    secretId: string
  ) => { newlyDiscovered: boolean; pointsAwarded: number; codename?: string };
  awardGovernanceActivity: (input: {
    id: string;
    category: GovernanceActivityCategory;
    label: string;
    points: number;
  }) => { newlyAwarded: boolean; pointsAwarded: number };
  resetGameScore: () => void;

  // VoiceCommand History Drawer & Execution Audit Log
  voiceCommandHistory: VoiceCommandHistoryEntry[];
  voiceHistoryDrawerOpen: boolean;
  setVoiceHistoryDrawerOpen: (open: boolean) => void;
  recordVoiceCommandHistory: (
    result: VoiceCommandExecutionResult,
    executionTimeMs?: number
  ) => VoiceCommandHistoryEntry;
  clearVoiceCommandHistory: () => void;

  // Cloud Firestore Persistence & Operator Auth State
  cloudAuthReady: boolean;
  cloudUserUid: string | null;
  cloudUserEmail: string | null;
  cloudSyncStatus: CloudSyncState;
  cloudAuthError: string | null;
  signInToCloudSync: () => Promise<boolean>;
  signOutFromCloudSync: () => Promise<void>;
  persistAuditEventToCloud: (input: {
    id?: string;
    eventType: CloudAuditEventType;
    controlDomainId: string;
    frameworkShortCode: string;
    status: CloudAuditStatus;
    rationale: string;
    pqcDigest?: string;
  }) => Promise<void>;

  // End-to-End Breach -> Containment -> Audit -> Signed OSCAL 1.2.3 Pipeline Drawer
  breachPipelineOpen: boolean;
  setBreachPipelineOpen: (open: boolean) => void;
}

const INITIAL_CROSS_SECTOR_RISKS: CrossSectorRisk[] = [
  { sector: 'G-SIFI Interbank Clearing', category: 'Financial', riskScore: 28, contagionVelocity: 65, exposureBln: 2840, status: 'NOMINAL', correlatedAgents: ['ASA-01', 'ASA-02'] },
  { sector: 'Sovereign Debt Collateral', category: 'Liquidity', riskScore: 34, contagionVelocity: 45, exposureBln: 5200, status: 'NOMINAL', correlatedAgents: ['ASA-01', 'ASA-04'] },
  { sector: 'Synthetic Derivatives & Swaps', category: 'Contagion', riskScore: 48, contagionVelocity: 82, exposureBln: 1950, status: 'ELEVATED', correlatedAgents: ['ASA-12', 'ASA-04'] },
  { sector: 'Autonomous Market-Making AI', category: 'Agentic', riskScore: 54, contagionVelocity: 90, exposureBln: 1400, status: 'ELEVATED', correlatedAgents: ['ASA-08', 'ASA-12'] },
  { sector: 'Cross-Border FX Settlement', category: 'Settlement', riskScore: 31, contagionVelocity: 55, exposureBln: 3100, status: 'NOMINAL', correlatedAgents: ['ASA-04', 'ASA-06'] },
  { sector: 'RTEE Cloud Silicon Fabric', category: 'Infra / TEE', riskScore: 42, contagionVelocity: 70, exposureBln: 890, status: 'ELEVATED', correlatedAgents: ['ASA-05', 'ASA-09'] },
  { sector: 'Orbital & Lunar Satellite Relays', category: 'Deep-Space', riskScore: 58, contagionVelocity: 35, exposureBln: 450, status: 'ELEVATED', correlatedAgents: ['ASA-09', 'ASA-10'] },
  { sector: 'Critical Grid & Energy Invariant', category: 'Physical Infra', riskScore: 19, contagionVelocity: 40, exposureBln: 4200, status: 'NOMINAL', correlatedAgents: ['ASA-03', 'ASA-07'] },
];

const DEFAULT_PREFERENCES: StakeholderPreferences = {
  reportingFrequency: 'REAL_TIME_STREAM',
  focusGovernanceDomains: [
    'G-SIFI Interbank Clearing',
    'Sovereign Debt Collateral',
    'Synthetic Derivatives & Swaps',
    'Autonomous Market-Making AI',
    'Cross-Border FX Settlement',
    'RTEE Cloud Silicon Fabric',
    'Orbital & Lunar Satellite Relays',
    'Critical Grid & Energy Invariant',
  ],
  cloakingSensitivity: 'STRICT_REGULATORY',
  thresholdSensitivity: 'STATUTORY_0_35',
  enableSoundAlerts: false,
  autoFirebreakOnBreach: false,
};

const INITIAL_ALERTS: SystemicRiskAlertItem[] = [
  {
    id: 'ALT-2026-1026-001',
    timestamp: '2026-10-26 08:48:12 UTC',
    sector: 'Autonomous Market-Making AI',
    shockVector: 'Sub-millisecond Agent Drift Breach',
    metricName: 'Agent Drift Delta (Δdrift)',
    breachValue: 0.048,
    thresholdCeiling: 0.040,
    severity: 'BREACH',
    status: 'ACTIVE',
    regulatoryCitation: 'EU AI Act Art. 14(4)(a) & NIST AI RMF GOVERN 1.2',
    mitigationAction: 'Automated sandboxing active on ASA-12. Circuit breakers armed.'
  },
  {
    id: 'ALT-2026-1026-002',
    timestamp: '2026-10-26 07:15:30 UTC',
    sector: 'Synthetic Derivatives & Swaps',
    shockVector: 'Flash Illiquidity Contagion',
    metricName: 'Cross-Entity Contagion Velocity',
    breachValue: 0.382,
    thresholdCeiling: 0.350,
    severity: 'CRITICAL',
    status: 'ACKNOWLEDGED',
    regulatoryCitation: 'Basel III Pillar 2 / Fundamental Review of Trading Book (FRTB)',
    mitigationAction: 'Collateral haircut escalation enacted across Tier-1 clearing members.'
  },
  {
    id: 'ALT-2026-1025-003',
    timestamp: '2026-10-25 21:04:19 UTC',
    sector: 'Orbital & Lunar Satellite Relays',
    shockVector: 'Radiation Burst Bitflip & TEE Quorum Delay',
    metricName: 'Consensus Latency & Attestation Jitter',
    breachValue: 0.362,
    thresholdCeiling: 0.350,
    severity: 'CAUTION',
    status: 'REMEDIATED',
    regulatoryCitation: 'NIST AI RMF 1.0 GOVERN 2.1 & IEEE 7000',
    mitigationAction: 'Failover to terrestrial Frankfurt & London super-nodes completed.'
  },
  {
    id: 'ALT-2026-1025-004',
    timestamp: '2026-10-25 14:22:05 UTC',
    sector: 'RTEE Cloud Silicon Fabric',
    shockVector: 'Microcode Isolation Leak (GIEN-ZTAI-02)',
    metricName: 'Enclave Side-Channel Telemetry',
    breachValue: 0.395,
    thresholdCeiling: 0.350,
    severity: 'BREACH',
    status: 'REMEDIATED',
    regulatoryCitation: 'ISO/IEC 42001 Cl. 8.4 & EU AI Act Art. 15',
    mitigationAction: 'Microcode patch cycle 94% complete across 962 of 1,024 RTEE enclaves.'
  }
];

export const DEFAULT_PERSONA_METADATA: Record<Role, PersonaMetadata> = {
  REGULATOR: {
    delegateName: 'Dr. Helena Vance-Holt',
    organization: 'European Supervisory College (ECB / PRA / FINMA)',
    institutionCode: 'ECB-PRA-FINMA-COLLEGE-01',
    sectoralAuthority: 'Global Cross-Border Prudential & Systemic AI Directorate',
    clearanceLevel: 'UNRESTRICTED_SUPERVISORY',
    pqcCredentialHash: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271',
    lastCredentialRotation: '2026-10-15 00:00 UTC'
  },
  FINANCIAL_INSTITUTION: {
    delegateName: 'Marcus Sterling, CFA',
    organization: 'Global Clearing Consortium (G-SIFI Desk)',
    institutionCode: 'GSIFI-AMRO-CITI-CLEARING',
    sectoralAuthority: 'Global Model Risk Governance & Algorithmic Hedging Oversight',
    clearanceLevel: 'TIER1_GSIFI_OFFICER',
    pqcCredentialHash: '0x33ca44ee987102030405060708090a0b0c0d0e0f',
    lastCredentialRotation: '2026-10-18 12:00 UTC'
  },
  ENGINEER: {
    delegateName: 'Aria Chen, Lead Security Architect',
    organization: 'GIEN Core DevSecOps & Enclave Engineering',
    institutionCode: 'GIEN-CORE-DEVSECOPS-LABS',
    sectoralAuthority: 'Zero-Trust AI Interface & RTEE Hardware Enclave Attestation',
    clearanceLevel: 'TS_COSMIC_CLEARANCE',
    pqcCredentialHash: '0x77de8899aabbccddeeff00112233445566778899',
    lastCredentialRotation: '2026-10-19 08:30 UTC'
  },
  EXECUTIVE: {
    delegateName: 'Elena Rostova, Group Chief Risk Officer',
    organization: 'GIEN Group Board Risk Committee',
    institutionCode: 'GIEN-GOV-BOARD-DIRECTORS',
    sectoralAuthority: 'Fiduciary AI Solvency & Macro Capital Allocation Committee',
    clearanceLevel: 'TIER1_GSIFI_OFFICER',
    pqcCredentialHash: '0x11fa22bb33cc44dd55ee66ff77aa889900112233',
    lastCredentialRotation: '2026-10-01 00:00 UTC'
  },
  RESEARCHER: {
    delegateName: 'Prof. Julian Thorne',
    organization: 'Centre for Existential AI Safety & Formal Alignment',
    institutionCode: 'CENTRE-FOR-EXISTENTIAL-AI-SAFETY',
    sectoralAuthority: 'Constitutional Invariant Verification & Mathematical Alignment',
    clearanceLevel: 'PUBLIC_SCRUTINY',
    pqcCredentialHash: '0x992b1133557799bbddff0022446688aaccee0011',
    lastCredentialRotation: '2026-09-20 00:00 UTC'
  }
};

export const INITIAL_STAKEHOLDER_ACTIVITY_LOG: StakeholderActivityLogItem[] = [
  {
    id: 'ACT-2026-1020-001',
    timestamp: '2026-10-20 08:30:15 UTC',
    role: 'REGULATOR',
    delegateName: 'Dr. Helena Vance-Holt',
    institutionCode: 'ECB-PRA-FINMA-COLLEGE-01',
    action: 'CLEARANCE_CHANGED',
    details: 'Security clearance escalated to Level 3: Sectoral Authority / Regulator.',
    previousValue: 'Level 2: Risk Officer',
    newValue: 'Level 3: Sectoral Authority / Regulator',
    pqcAttestationDigest: 'ML-DSA-65::0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a49382'
  },
  {
    id: 'ACT-2026-1019-002',
    timestamp: '2026-10-19 14:12:00 UTC',
    role: 'ENGINEER',
    delegateName: 'Aria Chen, Lead Security Architect',
    institutionCode: 'GIEN-CORE-DEVSECOPS-LABS',
    action: 'AUTHORITY_UPDATED',
    details: 'Assigned sectoral supervisory mandate for Zero-Trust AI & Hardware Enclaves (CD-02).',
    previousValue: 'General DevSecOps',
    newValue: 'Zero-Trust AI Interface & RTEE Hardware Enclaves',
    pqcAttestationDigest: 'ML-DSA-65::0x77de8899aabbccddeeff001122334455667788'
  },
  {
    id: 'ACT-2026-1018-003',
    timestamp: '2026-10-18 09:45:22 UTC',
    role: 'FINANCIAL_INSTITUTION',
    delegateName: 'Marcus Sterling, CFA',
    institutionCode: 'GSIFI-AMRO-CITI-CLEARING',
    action: 'FREQUENCY_MODIFIED',
    details: 'Telemetry stream cadence adjusted to Real-Time Stream for high-frequency liquidity supervision.',
    previousValue: 'HOURLY_ROLLUP',
    newValue: 'REAL_TIME_STREAM',
    pqcAttestationDigest: 'ML-DSA-65::0x33ca44ee987102030405060708090a0b0c0d0e'
  }
];

export const DEFAULT_HOTKEY_CONFIG: HotkeyConfig = {
  OPEN_COMMAND_PALETTE: {
    id: 'OPEN_COMMAND_PALETTE',
    label: 'Command Palette (GlobalGovSearch)',
    description: 'Open Fuse.js supervisory search across frameworks, indices, and controls',
    combo: 'Ctrl+K',
  },
  GO_DASHBOARD: {
    id: 'GO_DASHBOARD',
    label: 'Navigate: Daily Brief Dashboard',
    description: 'Jump directly to the 24h systemic oversight Daily Brief',
    combo: 'Ctrl+D',
    route: '/dashboard',
  },
  GO_COMPLIANCE_MATRIX: {
    id: 'GO_COMPLIANCE_MATRIX',
    label: 'Navigate: Compliance Matrix',
    description: 'Open the 10x20 Compliance Matrix & OPA-Rego cell drawer',
    combo: 'Ctrl+Shift+M',
    route: '/compliance',
  },
  GO_COMPLIANCE_SCANNER: {
    id: 'GO_COMPLIANCE_SCANNER',
    label: 'Navigate: Compliance Scanner & Audit Trail',
    description: 'Open OSCAL 1.1.2 continuous assessment and interaction audit log',
    combo: 'Ctrl+Shift+S',
    route: '/compliance-scanner',
  },
  GO_RISK_INDICES: {
    id: 'GO_RISK_INDICES',
    label: 'Navigate: Systemic Risk Telemetry',
    description: 'Open 12-axis Risk Constellation and real-time volatility charts',
    combo: 'Ctrl+Shift+R',
    route: '/risk-indices',
  },
  GO_SUBMISSION_PACKAGES: {
    id: 'GO_SUBMISSION_PACKAGES',
    label: 'Navigate: Submission Package Builder',
    description: 'Open regulator dossier builder, watermark config, and WORM dispatch',
    combo: 'Ctrl+Shift+P',
    route: '/submission-packages',
  },
  OPEN_HOTKEY_CONFIG: {
    id: 'OPEN_HOTKEY_CONFIG',
    label: 'Configure Global Hotkeys',
    description: 'Inspect or customize global keyboard shortcuts',
    combo: 'Ctrl+Shift+H',
  },
};

export const INITIAL_REGULATORY_AUDIT_LOG: RegulatoryAuditEvent[] = [
  {
    id: 'REG-2026-0001-A91C',
    timestamp: '2026-10-20 08:42:10 UTC',
    actorRole: 'REGULATOR',
    delegateName: 'Dr. Helena Vance-Holt',
    institutionCode: 'ECB-PRA-FINMA-COLLEGE-01',
    source: 'COMPLIANCE_MATRIX',
    action: 'REGO_EVALUATION',
    target: 'CD-02 :: EU_AI_ACT (Art. 14)',
    outcome: 'PASSED',
    summary: 'Executed OPA-Rego policy simulation for GIEN-ZTAI-02 human-oversight threshold.',
    merkleDigest: 'ML-DSA-65::0x9c41e28a10f4389b72d6e5a4c3b201948576abcd',
  },
  {
    id: 'REG-2026-0002-7B3E',
    timestamp: '2026-10-20 08:51:04 UTC',
    actorRole: 'ENGINEER',
    delegateName: 'Aria Chen, Lead Security Architect',
    institutionCode: 'GIEN-CORE-DEVSECOPS-LABS',
    source: 'OSCAL_SCANNER',
    action: 'OSCAL_FULL_SCAN',
    target: 'OSCAL 1.1.2 (542 Controls)',
    outcome: 'WARNING',
    summary: 'Baseline OSCAL sweep completed; 4 deviations flagged (ASA-12 & vkFMv3 pinning).',
    merkleDigest: 'ML-DSA-65::0x41fe7d20b89310ca55e12098746352ab19c0de44',
  },
];

const GovernanceContext = createContext<GovernanceContextType | null>(null);

export const GovernanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<GovernanceState>({
    role: 'REGULATOR',
    phase: CURRENT_PHASE,
    evaluationWindow: EVALUATION_WINDOW_DEFAULT,
    globalAlerts: 3,
    computeMode: 'BASELINE',
    killSwitchArmed: true,
    searchQuery: '',
  });

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [exportDataModalOpen, setExportDataModalOpen] = useState(false);
  const [safeguardMode, setSafeguardMode] = useState(false);
  const [safeguardEngagedAt, setSafeguardEngagedAt] = useState<string | null>(null);
  const [safeguardTriggerSource, setSafeguardTriggerSource] = useState<
    'HEADER_EMERGENCY_STOP' | 'VOICE_COMMAND' | 'AUTOMATED' | null
  >(null);
  const [safeguardReason, setSafeguardReason] = useState<string | null>(null);
  const [pqcLedgerLocked, setPqcLedgerLocked] = useState(false);
  const [agentDriftHalted, setAgentDriftHalted] = useState(false);
  const pqcLedgerLockedRef = React.useRef(false);
  const agentDriftHaltedRef = React.useRef(false);
  pqcLedgerLockedRef.current = pqcLedgerLocked;
  agentDriftHaltedRef.current = agentDriftHalted;
  
  // Stakeholder Profile & Local Preferences state (with localStorage persistence)
  const [preferences, setPreferencesState] = useState<StakeholderPreferences>(() => {
    try {
      const saved = localStorage.getItem('gien_stakeholder_preferences');
      if (saved) {
        return { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) };
      }
    } catch {
      // fallback
    }
    return DEFAULT_PREFERENCES;
  });

  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const updatePreferences = (prefs: Partial<StakeholderPreferences>) => {
    setPreferencesState(prev => {
      const next = { ...prev, ...prefs };
      try {
        localStorage.setItem('gien_stakeholder_preferences', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const resetPreferences = () => {
    setPreferencesState(DEFAULT_PREFERENCES);
    try {
      localStorage.removeItem('gien_stakeholder_preferences');
    } catch {
      // ignore
    }
  };

  // Stakeholder Persona Metadata & Clearance state
  const [personaMetadata, setPersonaMetadata] = useState<Record<Role, PersonaMetadata>>(() => {
    const initial: Record<Role, PersonaMetadata> = { ...DEFAULT_PERSONA_METADATA };
    try {
      const roles: Role[] = ['REGULATOR', 'FINANCIAL_INSTITUTION', 'ENGINEER', 'EXECUTIVE', 'RESEARCHER'];
      roles.forEach(r => {
        const saved = localStorage.getItem(`gien_persona_metadata_${r}`);
        if (saved) {
          initial[r] = JSON.parse(saved);
        }
      });
    } catch {
      // fallback
    }
    return initial;
  });

  const [personaModalOpen, setPersonaModalOpen] = useState(false);
  const [userProfileSettingsOpen, setUserProfileSettingsOpen] = useState(false);

  const validateModuleAccess = useCallback(
    (
      pathname: string,
      overrideClearance?: ClearanceLevel,
      overrideOrganization?: string
    ): CrossModuleValidationResult => {
      const meta = personaMetadata[state.role] || DEFAULT_PERSONA_METADATA[state.role];
      const clearance = overrideClearance || meta?.clearanceLevel || 'PUBLIC_SCRUTINY';
      const org = overrideOrganization !== undefined
        ? overrideOrganization
        : (meta?.organization || meta?.institutionCode);
      return validateCrossModuleAccess(state.role, pathname, clearance, org);
    },
    [personaMetadata, state.role]
  );

  const updatePersonaMetadata = (role: Role, metadata: Partial<PersonaMetadata>) => {
    setPersonaMetadata(prev => {
      const updated = {
        ...prev,
        [role]: { ...prev[role], ...metadata }
      };
      try {
        localStorage.setItem(`gien_persona_metadata_${role}`, JSON.stringify(updated[role]));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  // Export Toast Notification System state
  const [exportNotifications, setExportNotifications] = useState<ExportNotificationItem[]>([]);

  const triggerExportToast = (title: string, format: 'PDF' | 'JSON' | 'CSV' | 'OSCAL' | 'XML', filename?: string) => {
    const newItem: ExportNotificationItem = {
      id: nextSequenceToken('EXP'),
      title,
      format,
      filename: filename || `${title.replace(/\s+/g, '-')}.${format.toLowerCase()}`,
      timestamp: new Date().toISOString().slice(11, 19) + ' UTC',
      merkleSeal: `0x${seededHex(64, `${title}-${format}-${Date.now()}`)}`
    };
    setExportNotifications(prev => [newItem, ...prev].slice(0, 5));
  };

  const dismissExportToast = (id: string) => {
    setExportNotifications(prev => prev.filter(n => n.id !== id));
  };

  // Real-Time Compliance Scanner Regression & Violation Alerts
  const [scannerAlerts, setScannerAlerts] = useState<ScannerAlertNotification[]>([]);

  const triggerScannerAlert = useCallback(
    (alert: Omit<ScannerAlertNotification, 'id' | 'timestamp'>) => {
      const nextItem: ScannerAlertNotification = {
        ...alert,
        id: nextSequenceToken('SCN-ALT'),
        timestamp: new Date().toISOString().slice(11, 19) + ' UTC',
      };
      setScannerAlerts(prev => [nextItem, ...prev].slice(0, 4));
    },
    []
  );

  const dismissScannerAlert = useCallback((id: string) => {
    setScannerAlerts(prev => prev.filter(item => item.id !== id));
  }, []);

  // Systemic Risk Alert History state
  const [alertHistory, setAlertHistory] = useState<SystemicRiskAlertItem[]>(() => {
    try {
      const saved = localStorage.getItem('gien_systemic_alert_history');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // fallback
    }
    return INITIAL_ALERTS;
  });

  const [alertHistoryDrawerOpen, setAlertHistoryDrawerOpen] = useState(false);
  const [voiceRefModalOpen, setVoiceRefModalOpen] = useState(false);
  const [walkthroughOpen, setWalkthroughOpen] = useState<boolean>(() => {
    try {
      const completed = localStorage.getItem('gien_walkthrough_completed');
      return completed === null; // true on first login
    } catch {
      return false;
    }
  });

  const addAlertToHistory = (newAlert: Omit<SystemicRiskAlertItem, 'id' | 'timestamp'>) => {
    const item: SystemicRiskAlertItem = {
      ...newAlert,
      id: nextSequenceToken('ALT'),
      timestamp: new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC'
    };
    setAlertHistory(prev => {
      const next = [item, ...prev].slice(0, 50); // keep up to 50 alerts
      try {
        localStorage.setItem('gien_systemic_alert_history', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const acknowledgeAlert = (id: string) => {
    setAlertHistory(prev => {
      const next = prev.map(a => a.id === id ? { ...a, status: 'ACKNOWLEDGED' as const } : a);
      try {
        localStorage.setItem('gien_systemic_alert_history', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const acknowledgeAllAlerts = () => {
    setAlertHistory(prev => {
      const next = prev.map(a => a.status === 'ACTIVE' ? { ...a, status: 'ACKNOWLEDGED' as const } : a);
      try {
        localStorage.setItem('gien_systemic_alert_history', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const clearAlertHistory = () => {
    setAlertHistory([]);
    try {
      localStorage.removeItem('gien_systemic_alert_history');
    } catch {
      // ignore
    }
  };

  const [notificationHistoryOpen, setNotificationHistoryOpen] = useState(false);

  // Stakeholder Profile Modification Audit Log state
  const [stakeholderActivityLog, setStakeholderActivityLog] = useState<StakeholderActivityLogItem[]>(() => {
    try {
      const saved = localStorage.getItem('gien_stakeholder_activity_log');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // fallback
    }
    return INITIAL_STAKEHOLDER_ACTIVITY_LOG;
  });

  const logStakeholderActivity = (item: Omit<StakeholderActivityLogItem, 'id' | 'timestamp' | 'pqcAttestationDigest'>) => {
    const digestHex = seededHex(40, `${item.role}-${item.action}-${item.details}-${Date.now()}`);
    const logItem: StakeholderActivityLogItem = {
      ...item,
      id: nextSequenceToken('ACT'),
      timestamp: new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC',
      pqcAttestationDigest: `ML-DSA-65::0x${digestHex}`
    };
    setStakeholderActivityLog(prev => {
      const next = [logItem, ...prev].slice(0, 50);
      try {
        localStorage.setItem('gien_stakeholder_activity_log', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const clearStakeholderActivityLog = () => {
    setStakeholderActivityLog([]);
    try {
      localStorage.removeItem('gien_stakeholder_activity_log');
    } catch {
      // ignore
    }
  };

  // Regulatory Interaction Audit Log (Compliance Matrix + Scanner + IaC)
  const [regulatoryAuditLog, setRegulatoryAuditLog] = useState<RegulatoryAuditEvent[]>(() => {
    try {
      const saved = localStorage.getItem('gien_regulatory_audit_log');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_REGULATORY_AUDIT_LOG;
  });

  const logRegulatoryInteraction = useCallback(
    (event: {
      source: RegulatoryAuditSource;
      action: RegulatoryAuditAction;
      target: string;
      outcome?: 'PASSED' | 'WARNING' | 'FAILED' | 'RECORDED';
      summary: string;
    }) => {
      const activeMeta = personaMetadata[state.role] || DEFAULT_PERSONA_METADATA[state.role];
      const nextId = nextSequenceToken('REG');
      const digest = seededHex(40, `${nextId}-${event.source}-${event.action}-${event.target}`);
      const nextEvent: RegulatoryAuditEvent = {
        id: nextId,
        timestamp: new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC',
        actorRole: state.role,
        delegateName: activeMeta?.delegateName || 'Supervisory Operator',
        institutionCode: activeMeta?.institutionCode || 'GIEN-NODE',
        source: event.source,
        action: event.action,
        target: event.target,
        outcome: event.outcome || 'RECORDED',
        summary: event.summary,
        merkleDigest: `ML-DSA-65::0x${digest}`,
      };
      setRegulatoryAuditLog(prev => {
        const next = [nextEvent, ...prev].slice(0, 100);
        try {
          localStorage.setItem('gien_regulatory_audit_log', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      if (cloudUserUidRef.current) {
        const eventTypeMap: Partial<Record<RegulatoryAuditAction, CloudAuditEventType>> = {
          OSCAL_FULL_SCAN: 'OSCAL_VALIDATION',
          OSCAL_REMEDIATION: 'COMPLIANCE_SCAN',
          IAC_REGO_SCAN: 'REGO_GATE_PASS',
          REGO_EVALUATION: 'REGO_GATE_PASS',
          MATRIX_FILTER: 'STATUS_OVERRIDE',
          POLICY_CHANGE: 'USER_ACTION',
        };
        const statusMap: Record<NonNullable<typeof event.outcome>, CloudAuditStatus> = {
          PASSED: 'VERIFIED',
          WARNING: 'PARTIAL',
          FAILED: 'NON_COMPLIANT',
          RECORDED: 'SEALED',
        };
        void writeAuditEventToCloud(cloudUserUidRef.current, {
          id: nextId,
          eventType: eventTypeMap[event.action] || 'USER_ACTION',
          controlDomainId: event.target.slice(0, 32) || 'CD-01',
          frameworkShortCode: event.source.slice(0, 64) || 'GIEN-MESH',
          status: statusMap[event.outcome || 'RECORDED'],
          operatorRole: state.role,
          rationale: event.summary,
          pqcDigest: nextEvent.merkleDigest,
        });
      }
    },
    [personaMetadata, state.role]
  );

  const clearRegulatoryAuditLog = useCallback(() => {
    setRegulatoryAuditLog([]);
    try {
      localStorage.removeItem('gien_regulatory_audit_log');
    } catch {
      // ignore
    }
  }, []);

  // Configurable Global Hotkey Bindings
  const [hotkeyModalOpen, setHotkeyModalOpen] = useState(false);
  const [hotkeyConfig, setHotkeyConfig] = useState<HotkeyConfig>(() => {
    try {
      const saved = localStorage.getItem('gien_hotkey_config');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<HotkeyConfig>;
        return {
          ...DEFAULT_HOTKEY_CONFIG,
          ...Object.fromEntries(
            (Object.keys(DEFAULT_HOTKEY_CONFIG) as HotkeyActionId[]).map(k => [
              k,
              { ...DEFAULT_HOTKEY_CONFIG[k], ...(parsed[k] || {}) },
            ])
          ),
        } as HotkeyConfig;
      }
    } catch {
      // ignore
    }
    return DEFAULT_HOTKEY_CONFIG;
  });

  const updateHotkeyConfig = useCallback((actionId: HotkeyActionId, combo: string) => {
    const trimmed = combo.trim();
    if (!trimmed) return;
    setHotkeyConfig(prev => {
      const next: HotkeyConfig = {
        ...prev,
        [actionId]: {
          ...prev[actionId],
          combo: trimmed,
        },
      };
      try {
        localStorage.setItem('gien_hotkey_config', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const resetHotkeyConfig = useCallback(() => {
    setHotkeyConfig(DEFAULT_HOTKEY_CONFIG);
    try {
      localStorage.removeItem('gien_hotkey_config');
    } catch {
      // ignore
    }
  }, []);

  // Configurable 24h Risk Trajectory Alert Thresholds (S_sys, p(doom))
  const [trajectoryModalOpen, setTrajectoryModalOpen] = useState(false);
  const [trajectoryThresholds, setTrajectoryThresholds] = useState<TrajectoryThresholdConfig>(() =>
    loadTrajectoryThresholds()
  );

  const updateTrajectoryThresholds = useCallback(
    (next: TrajectoryThresholdConfig) => {
      if (!validateTrajectoryThresholds(next).valid) return;
      setTrajectoryThresholds(next);
      saveTrajectoryThresholds(next);
      logRegulatoryInteraction({
        source: 'SYSTEMIC_RISK',
        action: 'POLICY_CHANGE',
        target: 'Risk Trajectory Thresholds',
        outcome: 'RECORDED',
        summary: `Updated 24h trajectory drift limits: S_sys Δ≤${next.s_sys.maxDelta24h} (+${next.s_sys.maxPctIncrease24h}%), p(doom) Δ≤${next.p_doom.maxDelta24h} (+${next.p_doom.maxPctIncrease24h}%).`,
      });
      if (cloudUserUidRef.current) {
        void saveRiskThresholdsToCloud(cloudUserUidRef.current, next).then(res => {
          if (!isMountedRef.current) return;
          if (res.offline) setCloudSyncStatus('OFFLINE_CACHE');
          else if (res.ok) setCloudSyncStatus('SYNCED');
        });
      }
    },
    [logRegulatoryInteraction]
  );

  const resetTrajectoryThresholds = useCallback(() => {
    setTrajectoryThresholds(DEFAULT_TRAJECTORY_THRESHOLDS);
    try {
      localStorage.removeItem(TRAJECTORY_THRESHOLDS_STORAGE_KEY);
    } catch {
      // ignore
    }
    logRegulatoryInteraction({
      source: 'SYSTEMIC_RISK',
      action: 'POLICY_CHANGE',
      target: 'Risk Trajectory Thresholds',
      outcome: 'RECORDED',
      summary: 'Reset 24h risk trajectory drift thresholds to statutory Protocol SGR-028 defaults.',
    });
    if (cloudUserUidRef.current) {
      void saveRiskThresholdsToCloud(cloudUserUidRef.current, DEFAULT_TRAJECTORY_THRESHOLDS).then(
        res => {
          if (!isMountedRef.current) return;
          if (res.offline) setCloudSyncStatus('OFFLINE_CACHE');
          else if (res.ok) setCloudSyncStatus('SYNCED');
        }
      );
    }
  }, [logRegulatoryInteraction]);
  
  // Global Simulation Mode Branding State
  const [simulationMode, setSimulationMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('gien_simulation_mode');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const toggleSimulationMode = useCallback(() => {
    setSimulationMode(prev => {
      const next = !prev;
      try {
        localStorage.setItem('gien_simulation_mode', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Theme state (light / dark / system persisted in localStorage)
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('gien_theme');
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // fallback
    }
    return 'dark';
  });

  const [systemPrefersLight, setSystemPrefersLight] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: light)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersLight(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'dark' | 'light' =
    theme === 'system' ? (systemPrefersLight ? 'light' : 'dark') : theme;

  const setTheme = (nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
    try {
      localStorage.setItem('gien_theme', nextTheme);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', resolvedTheme);
      document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
      document.documentElement.classList.toggle('light-theme', resolvedTheme === 'light');
    }
  }, [resolvedTheme]);

  // Real-time telemetry streaming state (updates S_sys, p(doom), drift & PQC ledger every 5s by default)
  const [isStreaming, setIsStreaming] = useState(true);
  const [streamingSpeed, setStreamingSpeed] = useState<1000 | 2000 | 5000 | 8000 | 12000 | 15000>(5000);
  const [liveRiskIndices, setLiveRiskIndices] = useState<RiskIndexItem[]>(RISK_INDICES_DATA);
  const [liveAgents, setLiveAgents] = useState<AutonomousAgent[]>(AUTONOMOUS_AGENTS);
  const [crossSectorRisks, setCrossSectorRisks] = useState<CrossSectorRisk[]>(INITIAL_CROSS_SECTOR_RISKS);
  const [pqcLedgerTelemetry, setPqcLedgerTelemetry] = useState<PqcLedgerTelemetry>(INITIAL_PQC_LEDGER_TELEMETRY);
  const [lastTickTimestamp, setLastTickTimestamp] = useState<string>(new Date().toISOString().slice(11, 19) + ' UTC');
  const [streamTransportMode, setStreamTransportMode] = useState<'SSE_LIVE' | 'LOCAL_SIMULATION' | 'PAUSED'>('LOCAL_SIMULATION');

  // Shared Aggregated Compliance Scanner State (OSCAL 1.1.2 + OSCAL 1.2.3)
  const [oscalScanSummary, setOscalScanSummary] = useState<OscalScanSummary>(() =>
    runOscalScan(AUTONOMOUS_AGENTS, RISK_INDICES_DATA)
  );
  const [oscal123Report, setOscal123Report] = useState<Oscal123RegoScanReport>(() =>
    scanOscal123WithRego(MOCK_OSCAL_123_ASSESSMENT_JSON, MOCK_OPA_REGO_POLICY)
  );

  const updateOscalScanSummary = useCallback((summary: OscalScanSummary) => {
    setOscalScanSummary(summary);
  }, []);

  const updateOscal123Report = useCallback((report: Oscal123RegoScanReport) => {
    setOscal123Report(report);
  }, []);

  const runComplianceSummarySweep = useCallback((): OscalScanSummary => {
    const nextSummary = runOscalScan(liveAgents, liveRiskIndices);
    setOscalScanSummary(prev => {
      const remediatedIds = new Set(
        prev.deviations.filter(d => d.status === 'REMEDIATED').map(d => d.id)
      );
      if (remediatedIds.size === 0) return nextSummary;
      const mergedDeviations = nextSummary.deviations.map(d =>
        remediatedIds.has(d.id) ? { ...d, status: 'REMEDIATED' as const } : d
      );
      const activeDevs = mergedDeviations.filter(d => d.status === 'DETECTED');
      return {
        ...nextSummary,
        deviations: mergedDeviations,
        deviationsCount: activeDevs.length,
        criticalCount: activeDevs.filter(d => d.severity === 'CRITICAL').length,
        majorCount: activeDevs.filter(d => d.severity === 'MAJOR').length,
        minorCount: activeDevs.filter(d => d.severity === 'MINOR').length,
        compliantControls: nextSummary.totalControlsAssessed - activeDevs.length,
        overallComplianceRate: Number(
          (((nextSummary.totalControlsAssessed - activeDevs.length) / nextSummary.totalControlsAssessed) * 100).toFixed(2)
        ),
      };
    });
    return nextSummary;
  }, [liveAgents, liveRiskIndices]);

  // 60-second Mock Endpoint Telemetry Polling State
  const [isPollingEnabled, setIsPollingEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('gien_telemetry_polling_enabled');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });
  const [lastPollTimestamp, setLastPollTimestamp] = useState<string>(new Date().toISOString().slice(11, 19) + ' UTC');
  const [pollCount, setPollCount] = useState<number>(0);
  const [isPollingFetching, setIsPollingFetching] = useState<boolean>(false);

  const togglePolling = useCallback(() => {
    setIsPollingEnabled(prev => {
      const next = !prev;
      try {
        localStorage.setItem('gien_telemetry_polling_enabled', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Regulatory Checklist Milestone Progress persisted in localStorage
  const [completedChecklistIds, setCompletedChecklistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('gien_regulatory_checklists');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return DEFAULT_COMPLETED_CHECKLIST_IDS;
  });

  const toggleChecklistMilestone = useCallback((milestoneId: string) => {
    setCompletedChecklistIds(prev => {
      const exists = prev.includes(milestoneId);
      const next = exists ? prev.filter(id => id !== milestoneId) : [...prev, milestoneId];
      try {
        localStorage.setItem('gien_regulatory_checklists', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const resetFrameworkChecklist = useCallback((frameworkId: string) => {
    setCompletedChecklistIds(prev => {
      const frameworkIds = REGULATORY_MILESTONES
        .filter(m => frameworkId === 'ALL' || m.frameworkId === frameworkId)
        .map(m => m.id);
      const defaultsForFramework = REGULATORY_MILESTONES
        .filter(m => (frameworkId === 'ALL' || m.frameworkId === frameworkId) && m.defaultCompleted)
        .map(m => m.id);
      const withoutScope = prev.filter(id => !frameworkIds.includes(id));
      const next = Array.from(new Set([...withoutScope, ...defaultsForFramework]));
      try {
        localStorage.setItem('gien_regulatory_checklists', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Append-only PQC WORM Ledger Entries persisted in localStorage
  const [wormLogEntries, setWormLogEntries] = useState<PqcWormLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem('gien_pqc_worm_logs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return buildInitialWormLogEntries();
  });

  const appendWormLogEntry = useCallback((entry: PqcWormLogEntry) => {
    setWormLogEntries(prev => {
      const next = [entry, ...prev].slice(0, 100);
      try {
        localStorage.setItem('gien_pqc_worm_logs', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const setRole = (role: Role) => {
    setState(prev => ({ ...prev, role }));
  };

  const setPhase = (phase: string) => {
    const epochMap: Record<string, string> = {
      'Phase VI-δ': '2026-10-20 09:00 UTC',
      'Phase VII': '2029-06-15 12:00 UTC',
      'Phase VIII': '2035-03-21 00:00 UTC',
      'Phase IX': '2041-09-01 06:00 UTC',
      'Phase X': '2050-01-01 00:00 UTC',
      'Phase XI': '2060-07-20 18:00 UTC',
      'Phase XII': '2070-11-12 04:00 UTC',
      'Phase XIII': '2078-04-30 22:00 UTC',
      'Ω-GAR': '2085-12-31 23:59 UTC'
    };

    setState(prev => ({
      ...prev,
      phase,
      evaluationWindow: epochMap[phase] || prev.evaluationWindow
    }));
  };

  const setComputeMode = (computeMode: ComputeMode) => {
    setState(prev => ({ ...prev, computeMode }));
  };

  const toggleComputeMode = () => {
    setState(prev => ({
      ...prev,
      computeMode: prev.computeMode === 'BASELINE' ? 'ELEVATED' : 'BASELINE'
    }));
  };

  const toggleKillSwitch = () => {
    setState(prev => ({
      ...prev,
      killSwitchArmed: !prev.killSwitchArmed
    }));
  };

  const engageSafeguardMode = useCallback(
    (
      reason = 'Emergency Stop Tripwire Engaged',
      source: 'HEADER_EMERGENCY_STOP' | 'VOICE_COMMAND' | 'AUTOMATED' = 'HEADER_EMERGENCY_STOP'
    ) => {
      const engagedIso = new Date().toISOString();
      const engagedUtc = engagedIso.slice(11, 19) + ' UTC';
      const activeMeta = personaMetadata[state.role] || DEFAULT_PERSONA_METADATA[state.role];
      setSafeguardMode(true);
      setSafeguardEngagedAt(engagedUtc);
      setSafeguardTriggerSource(source);
      setSafeguardReason(reason);
      setState(prev => ({
        ...prev,
        computeMode: 'ELEVATED',
        killSwitchArmed: true,
        globalAlerts: prev.globalAlerts + 1,
      }));
      setLiveAgents(prev =>
        prev.map(agent => ({
          ...agent,
          containmentStatus: 'QUARANTINED',
          interventions24h: agent.interventions24h + 1,
        }))
      );
      const digest = `ML-DSA-65::0x${seededHex(40, `${engagedIso}:${source}:${reason}`)}`;
      setStakeholderActivityLog(prev => [
        {
          id: nextSequenceToken('SG-ENGAGE'),
          timestamp: engagedIso.replace('T', ' ').slice(0, 19) + ' UTC',
          role: state.role,
          delegateName: activeMeta?.delegateName || 'Supervisory Authority',
          institutionCode: activeMeta?.institutionCode || 'GIEN-CORE',
          action: 'CLEARANCE_CHANGED',
          details: `Safeguard Mode ENGAGED across Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0 (${source}): ${reason}`,
          previousValue: 'OPERATIONAL_BASELINE',
          newValue: 'SAFEGUARD_CONTAINMENT_LOCKED',
          pqcAttestationDigest: digest,
        },
        ...prev.slice(0, 49),
      ]);
      setAlertHistory(prev => [
        {
          id: nextSequenceToken('SAFEGUARD-ALERT'),
          timestamp: engagedUtc,
          sector: 'All Operational Governance Stacks',
          shockVector: reason,
          metricName: 'Global Safeguard Containment State',
          breachValue: 1.0,
          thresholdCeiling: 0.05,
          severity: 'CRITICAL',
          status: 'ACTIVE',
          regulatoryCitation: 'Protocol SGR-028 §4.4 & EU AI Act Art. 14(4)(b)',
          mitigationAction:
            'Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0 locked in Safeguard Mode; ASA-01..12 quarantined.',
        },
        ...prev.slice(0, 49),
      ]);
      setRegulatoryAuditLog(prev => [
        {
          id: nextSequenceToken('REG-SG'),
          timestamp: engagedIso.replace('T', ' ').slice(0, 19) + ' UTC',
          actorRole: state.role,
          delegateName: activeMeta?.delegateName || 'Supervisory Delegate',
          institutionCode: activeMeta?.institutionCode || 'GIEN-NODE',
          source: 'SYSTEMIC_RISK',
          action: 'POLICY_CHANGE',
          target: 'Sentinel v2.4 / Omni-Sentinel v4.0 / SCP v3.0',
          outcome: 'PASSED',
          summary: `Global Safeguard Mode engaged (${source}): ${reason}`,
          merkleDigest: digest,
        },
        ...prev.slice(0, 99),
      ]);
    },
    [state.role, personaMetadata]
  );

  const disarmSafeguardMode = useCallback(() => {
    const disarmedIso = new Date().toISOString();
    const activeMeta = personaMetadata[state.role] || DEFAULT_PERSONA_METADATA[state.role];
    setSafeguardMode(false);
    setSafeguardEngagedAt(null);
    setSafeguardTriggerSource(null);
    setSafeguardReason(null);
    setAgentDriftHalted(false);
    setState(prev => ({
      ...prev,
      computeMode: 'BASELINE',
    }));
    setLiveAgents(prev =>
      prev.map(agent =>
        agent.containmentStatus === 'QUARANTINED'
          ? {
              ...agent,
              containmentStatus: agent.driftDelta >= 0.04 ? 'DRIFTING' : 'NOMINAL',
            }
          : agent
      )
    );
    const digest = `ML-DSA-65::0x${seededHex(40, `${disarmedIso}:DISARM`)}`;
    setRegulatoryAuditLog(prev => [
      {
        id: nextSequenceToken('REG-SG-OFF'),
        timestamp: disarmedIso.replace('T', ' ').slice(0, 19) + ' UTC',
        actorRole: state.role,
        delegateName: activeMeta?.delegateName || 'Supervisory Delegate',
        institutionCode: activeMeta?.institutionCode || 'GIEN-NODE',
        source: 'SYSTEMIC_RISK',
        action: 'POLICY_CHANGE',
        target: 'Sentinel v2.4 / Omni-Sentinel v4.0 / SCP v3.0',
        outcome: 'RECORDED',
        summary: 'Safeguard Mode disarmed; governance stacks restored to BASELINE supervision.',
        merkleDigest: digest,
      },
      ...prev.slice(0, 99),
    ]);
  }, [state.role, personaMetadata]);

  const exportOscalBundle = useCallback(() => {
    const nowIso = new Date().toISOString();
    const activeMeta = personaMetadata[state.role] || DEFAULT_PERSONA_METADATA[state.role];
    const oscalPayload = {
      $schema: 'https://raw.githubusercontent.com/usnistgov/OSCAL/v1.2.3/json/schema/oscal_assessment_results_schema.json',
      'assessment-results': {
        uuid: '5bbede71-7180-45de-b925-01fafceccb6d',
        metadata: {
          title: 'GIEN Planetary Mesh OSCAL 1.2.3 Voice-Triggered Assessment Results',
          'last-modified': nowIso,
          version: '2026.10.20-voice-oscal',
          'oscal-version': '1.2.3',
          'pqc-signature-algorithm': 'ML-DSA-65',
          'safeguard-mode-active': safeguardMode,
        },
        summary: oscalScanSummary,
        'oscal-123-rego-report': oscal123Report,
        'base-assessment': MOCK_OSCAL_123_ASSESSMENT_JSON,
      },
    };
    const filename = `OSCAL-1.2.3-GIEN-Assessment-${nowIso.slice(0, 10)}.json`;
    try {
      const blob = new Blob([JSON.stringify(oscalPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Safe fallback in non-DOM test environments
    }
    triggerExportToast('OSCAL 1.2.3 Assessment Results', 'OSCAL', filename);
    setRegulatoryAuditLog(prev => [
      {
        id: nextSequenceToken('REG-OSCAL'),
        timestamp: nowIso.replace('T', ' ').slice(0, 19) + ' UTC',
        actorRole: state.role,
        delegateName: activeMeta?.delegateName || 'Supervisory Delegate',
        institutionCode: activeMeta?.institutionCode || 'GIEN-NODE',
        source: 'OSCAL_SCANNER',
        action: 'OSCAL_FULL_SCAN',
        target: filename,
        outcome: 'PASSED',
        summary: 'Exported signed OSCAL 1.2.3 assessment results bundle.',
        merkleDigest: `ML-DSA-65::0x${seededHex(40, `${nowIso}:${filename}`)}`,
      },
      ...prev.slice(0, 99),
    ]);
  }, [safeguardMode, oscalScanSummary, oscal123Report, state.role, personaMetadata]);

  const setSearchQuery = (searchQuery: string) => {
    setState(prev => ({ ...prev, searchQuery }));
  };

  const dismissAlert = () => {
    setState(prev => ({
      ...prev,
      globalAlerts: Math.max(0, prev.globalAlerts - 1)
    }));
  };

  const toggleStreaming = () => {
    setIsStreaming(prev => !prev);
  };

  const triggerSystemShock = () => {
    const nowStr = new Date().toISOString().slice(11, 19) + ' UTC';
    setLastTickTimestamp(nowStr);
    setLiveRiskIndices(prev => applySystemShock(prev));
    setCrossSectorRisks(prev => applyCrossSectorShock(prev));
    addAlertToHistory({
      sector: 'Cross-Sector Planetary Mesh',
      shockVector: 'Manual Systemic Shock Simulation',
      metricName: 'Systemic Risk Index (S_sys) & p(doom)',
      breachValue: 0.425,
      thresholdCeiling: 0.350,
      severity: 'CRITICAL',
      status: 'ACTIVE',
      regulatoryCitation: 'Protocol SGR-028 §3.1 & Basel III FRTB',
      mitigationAction: 'Stress simulation active: liquidity haircuts & enclave firebreaks staged.'
    });
  };

  const triggerAgentDriftIncrease = () => {
    const nowStr = new Date().toISOString().slice(11, 19) + ' UTC';
    setLastTickTimestamp(nowStr);
    setLiveAgents(prev => applyAgentDriftIncrease(prev));
    setLiveRiskIndices(prev =>
      prev.map(idx => {
        if (idx.id !== 'delta_drift') return idx;
        const bumped = Math.min(0.085, Number((idx.value + 0.015).toFixed(3)));
        return {
          ...idx,
          value: bumped,
          trend: [...idx.trend.slice(1), bumped],
          status: bumped >= 0.05 ? 'CRITICAL' : 'ELEVATED',
        };
      })
    );
    addAlertToHistory({
      sector: 'Autonomous Market-Making AI',
      shockVector: 'Simulated Fleet Agent Drift Surge',
      metricName: 'Agent Drift Delta (Δdrift)',
      breachValue: 0.059,
      thresholdCeiling: 0.040,
      severity: 'BREACH',
      status: 'ACTIVE',
      regulatoryCitation: 'EU AI Act Art. 14(4) & NIST AI RMF GOVERN 1.2',
      mitigationAction: 'Simulated drift surge: optical throttling & Merkle checkpoint verification active.'
    });
  };

  const triggerTrajectoryVelocityBreach = () => {
    const nowStr = new Date().toISOString().slice(11, 19) + ' UTC';
    setLastTickTimestamp(nowStr);
    setLiveRiskIndices(prev => applyTrajectoryVelocitySurge(prev));
  };

  // Real-time data streaming: connects to /api/telemetry-stream SSE when available,
  // with seamless deterministic TelemetryService fallback when paused, offline, or in static preview.
  useEffect(() => {
    if (!isStreaming) {
      setStreamTransportMode('PAUSED');
      return;
    }

    let sseActive = false;
    let eventSource: EventSource | null = null;

    if (typeof EventSource === 'function') {
      try {
        eventSource = new EventSource('/api/telemetry-stream');
        eventSource.addEventListener('open', () => {
          if (!isMountedRef.current) return;
          sseActive = true;
          setStreamTransportMode('SSE_LIVE');
        });
        eventSource.addEventListener('telemetry', (evt: MessageEvent) => {
          if (!isMountedRef.current) return;
          if (typeof document !== 'undefined' && document.hidden) return;
          try {
            const payload = JSON.parse(String(evt.data || '{}')) as {
              timestampUtc?: string;
              metrics?: Partial<Record<'s_sys' | 'g_sri' | 'c_sri' | 'p_doom' | 'delta_drift', number>>;
              integrity?: {
                blockHeight?: number;
                integrityPct?: number;
                txCountLastBlock?: number;
                pqcSignatureValid?: boolean;
              };
            };
            sseActive = true;
            setStreamTransportMode('SSE_LIVE');
            if (payload.timestampUtc) setLastTickTimestamp(payload.timestampUtc);
            if (payload.metrics) {
              const m = payload.metrics;
              setLiveRiskIndices(prev =>
                prev.map(idx => {
                  const key = idx.id as keyof typeof m;
                  const nextVal = m[key];
                  if (typeof nextVal !== 'number' || !Number.isFinite(nextVal)) return idx;
                  const nextStatus =
                    nextVal >= idx.threshold
                      ? 'CRITICAL'
                      : nextVal >= idx.threshold * 0.85
                      ? 'ELEVATED'
                      : 'NOMINAL';
                  return {
                    ...idx,
                    value: nextVal,
                    trend: [...idx.trend.slice(1), nextVal],
                    status: nextStatus,
                  };
                })
              );
            }
            if (payload.integrity && !pqcLedgerLockedRef.current) {
              const integ = payload.integrity;
              setPqcLedgerTelemetry(prev => ({
                ...prev,
                blockHeight:
                  typeof integ.blockHeight === 'number' ? integ.blockHeight : prev.blockHeight + 1,
                integrityPct:
                  typeof integ.integrityPct === 'number' ? integ.integrityPct : prev.integrityPct,
                txCountLastBlock:
                  typeof integ.txCountLastBlock === 'number'
                    ? integ.txCountLastBlock
                    : prev.txCountLastBlock,
                pqcSignatureValid:
                  typeof integ.pqcSignatureValid === 'boolean'
                    ? integ.pqcSignatureValid
                    : prev.pqcSignatureValid,
                lastSealUtc: payload.timestampUtc || prev.lastSealUtc,
              }));
            }
          } catch {
            // ignore malformed SSE chunk
          }
        });
        eventSource.addEventListener('error', () => {
          if (!isMountedRef.current) return;
          sseActive = false;
          setStreamTransportMode('LOCAL_SIMULATION');
        });
      } catch {
        setStreamTransportMode('LOCAL_SIMULATION');
      }
    } else {
      setStreamTransportMode('LOCAL_SIMULATION');
    }

    const service = new TelemetryService(streamingSpeed);
    service.start((nowStr) => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (!agentDriftHaltedRef.current) {
        setLiveAgents(prev => stepAutonomousAgents(prev));
      }
      setCrossSectorRisks(prev => stepCrossSectorRisks(prev));
      if (!sseActive) {
        setLastTickTimestamp(nowStr);
        setLiveRiskIndices(prev => stepRiskIndices(prev));
        if (!pqcLedgerLockedRef.current) {
          setPqcLedgerTelemetry(prev => stepPqcLedgerTelemetry(prev));
        }
      }
    }, streamingSpeed);

    return () => {
      service.stop();
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [isStreaming, streamingSpeed]);

  const haltAutonomousAgentDrift = useCallback(
    (reason = 'Executive MFA directive halted autonomous agent drift') => {
      setAgentDriftHalted(true);
      setLiveAgents(prev =>
        prev.map(agent => ({
          ...agent,
          containmentStatus: 'QUARANTINED',
        }))
      );
      logRegulatoryInteraction({
        source: 'SYSTEMIC_RISK',
        action: 'POLICY_CHANGE',
        target: 'ASA-01..12 DRIFT HALT',
        outcome: 'WARNING',
        summary: reason,
      });
    },
    [logRegulatoryInteraction]
  );

  const quarantineAgent = useCallback(
    (agentId: string, reason = 'Manual containment action from real-time system alert stream') => {
      setLiveAgents(prev =>
        prev.map(agent =>
          agent.id === agentId
            ? {
                ...agent,
                containmentStatus: 'QUARANTINED',
                driftDelta: Number(Math.min(agent.driftDelta, 0.019).toFixed(3)),
                interventions24h: agent.interventions24h + 1,
                lastAttestation: new Date().toISOString().slice(11, 19) + ' UTC',
              }
            : agent
        )
      );
      logRegulatoryInteraction({
        source: 'SYSTEMIC_RISK',
        action: 'POLICY_CHANGE',
        target: `AGENT-CONTAINMENT::${agentId}`,
        outcome: 'WARNING',
        summary: reason,
      });
    },
    [logRegulatoryInteraction]
  );

  const togglePqcLedgerLockdown = useCallback(
    (lock?: boolean) => {
      setPqcLedgerLocked(prev => {
        const next = typeof lock === 'boolean' ? lock : !prev;
        logRegulatoryInteraction({
          source: 'SYSTEMIC_RISK',
          action: 'POLICY_CHANGE',
          target: 'PQC-WORM-LEDGER',
          outcome: next ? 'WARNING' : 'PASSED',
          summary: next
            ? 'PQC WORM ledger locked in read-only freeze via Executive MFA control panel.'
            : 'PQC WORM ledger read-only freeze released; append sealing resumed.',
        });
        return next;
      });
    },
    [logRegulatoryInteraction]
  );

  // Live Telemetry WebSocket Status & Retry Probe (honest graceful fallback on desktop preview)
  const [wsStatus, setWsStatus] = useState<TelemetryWsStatus>('CONNECTING');
  const [wsRetryCount, setWsRetryCount] = useState<number>(0);
  const [wsLastMessageUtc, setWsLastMessageUtc] = useState<string>(() =>
    new Date().toISOString().slice(11, 19) + ' UTC'
  );
  const wsProbeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const runTelemetrySocketProbe = useCallback((isManualRetry: boolean) => {
    if (typeof window === 'undefined') return;
    if (isManualRetry) {
      setWsRetryCount(prev => prev + 1);
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setWsStatus('DISCONNECTED');
      return;
    }

    setWsStatus('CONNECTING');
    if (wsProbeTimerRef.current !== null) {
      clearTimeout(wsProbeTimerRef.current);
      wsProbeTimerRef.current = null;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    void fetch('/api/telemetry-snapshot', { method: 'GET', signal: controller.signal })
      .then(res => {
        clearTimeout(timeoutId);
        if (!isMountedRef.current) return;
        const ts = new Date().toISOString().slice(11, 19) + ' UTC';
        setWsLastMessageUtc(ts);
        if (res.ok) {
          setWsStatus('CONNECTED');
        } else {
          setWsStatus('FALLBACK_SIMULATED');
        }
      })
      .catch(() => {
        clearTimeout(timeoutId);
        if (!isMountedRef.current) return;
        setWsLastMessageUtc(new Date().toISOString().slice(11, 19) + ' UTC');
        setWsStatus(
          typeof navigator !== 'undefined' && navigator.onLine === false
            ? 'DISCONNECTED'
            : 'FALLBACK_SIMULATED'
        );
      });
  }, []);

  const reconnectTelemetrySocket = useCallback(() => {
    runTelemetrySocketProbe(true);
  }, [runTelemetrySocketProbe]);

  useEffect(() => {
    runTelemetrySocketProbe(false);
    const handleOnline = () => runTelemetrySocketProbe(false);
    const handleOffline = () => setWsStatus('DISCONNECTED');
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (wsProbeTimerRef.current !== null) {
        clearTimeout(wsProbeTimerRef.current);
      }
    };
  }, [runTelemetrySocketProbe]);

  useEffect(() => {
    if (wsStatus === 'CONNECTED' || wsStatus === 'FALLBACK_SIMULATED') {
      setWsLastMessageUtc(new Date().toISOString().slice(11, 19) + ' UTC');
    }
  }, [lastTickTimestamp, wsStatus]);

  // 60-second Mock Endpoint Systemic Risk Polling Service
  const liveIndicesRef = React.useRef<RiskIndexItem[]>(liveRiskIndices);
  liveIndicesRef.current = liveRiskIndices;
  const isMountedRef = React.useRef<boolean>(true);
  const isPollingInFlightRef = React.useRef<boolean>(false);
  const voiceFallbackTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (voiceFallbackTimerRef.current !== null) {
        clearTimeout(voiceFallbackTimerRef.current);
        voiceFallbackTimerRef.current = null;
      }
    };
  }, []);

  const pollTelemetryNow = useCallback(async () => {
    if (isPollingInFlightRef.current) return;
    isPollingInFlightRef.current = true;
    setIsPollingFetching(true);
    try {
      const result = await fetchSystemicRiskTelemetrySnapshot(liveIndicesRef.current);
      if (!isMountedRef.current) return;
      setLiveRiskIndices(result.riskIndices);
      setLastPollTimestamp(result.timestampUtc);
      setLastTickTimestamp(result.timestampUtc);
      setPollCount(prev => prev + 1);
    } finally {
      isPollingInFlightRef.current = false;
      if (isMountedRef.current) {
        setIsPollingFetching(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isPollingEnabled) return;

    const intervalId = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void pollTelemetryNow();
    }, 60000);

    return () => clearInterval(intervalId);
  }, [isPollingEnabled, pollTelemetryNow]);

  // Risk Comparison & Regression Modal state
  const [regressionModalOpen, setRegressionModalOpen] = useState(false);

  // Automated Security Officer Webhook Dispatch System
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [webhookEndpoints, setWebhookEndpoints] = useState<SecurityWebhookEndpoint[]>(() =>
    loadWebhookEndpoints()
  );
  const [webhookDispatchLog, setWebhookDispatchLog] = useState<WebhookDispatchRecord[]>(() =>
    loadWebhookDispatchLog()
  );
  const webhookEndpointsRef = React.useRef<SecurityWebhookEndpoint[]>(webhookEndpoints);
  webhookEndpointsRef.current = webhookEndpoints;
  const prevWebhookBreachStatesRef = React.useRef<Record<string, ThresholdBreachSeverity>>({});

  const appendWebhookDeliveries = useCallback((records: WebhookDispatchRecord[]) => {
    if (records.length === 0) return;
    setWebhookDispatchLog(prev => {
      const next = [...records, ...prev].slice(0, 80);
      saveWebhookDispatchLog(next);
      return next;
    });
  }, []);

  const addWebhookEndpoint = useCallback(
    (input: {
      name: string;
      officerRole: string;
      provider: WebhookChannelProvider;
      url: string;
      severityTrigger: WebhookSeverityTrigger;
      liveHttpDispatch?: boolean;
    }) => {
      const check = validateWebhookEndpointInput(input);
      if (!check.valid) return { ok: false, error: check.error };
      const newEndpoint: SecurityWebhookEndpoint = {
        id: nextSequenceToken('WH-EP'),
        name: input.name.trim(),
        officerRole: input.officerRole.trim(),
        provider: input.provider,
        url: input.url.trim(),
        enabled: true,
        severityTrigger: input.severityTrigger,
        liveHttpDispatch: Boolean(input.liveHttpDispatch),
        signingKeyId: 'ML-DSA-65-KEY-SEC',
        createdAtUtc: new Date().toISOString(),
      };
      setWebhookEndpoints(prev => {
        const next = [newEndpoint, ...prev];
        saveWebhookEndpoints(next);
        return next;
      });
      logRegulatoryInteraction({
        source: 'SYSTEMIC_RISK',
        action: 'POLICY_CHANGE',
        target: newEndpoint.name,
        outcome: 'RECORDED',
        summary: `Registered ${newEndpoint.provider} webhook endpoint for ${newEndpoint.officerRole}.`,
      });
      return { ok: true };
    },
    [logRegulatoryInteraction]
  );

  const toggleWebhookEndpoint = useCallback((id: string) => {
    setWebhookEndpoints(prev => {
      const next = prev.map(ep => (ep.id === id ? { ...ep, enabled: !ep.enabled } : ep));
      saveWebhookEndpoints(next);
      return next;
    });
  }, []);

  const removeWebhookEndpoint = useCallback((id: string) => {
    setWebhookEndpoints(prev => {
      const next = prev.filter(ep => ep.id !== id);
      saveWebhookEndpoints(next);
      return next;
    });
  }, []);

  const fireTestWebhook = useCallback(
    async (breachOverride?: RiskThresholdBreach): Promise<WebhookDispatchRecord[]> => {
      const activeBreaches = evaluateRiskThresholdBreaches(liveIndicesRef.current);
      const targetBreach: RiskThresholdBreach =
        breachOverride ??
        activeBreaches[0] ?? {
          indexId: 's_sys',
          riskId: 'S_sys',
          name: 'Composite Systemic Risk Index (Drill)',
          value: 0.412,
          threshold: 0.35,
          exceedanceRatio: 1.177,
          severity: 'CRITICAL',
          decimals: 3,
          citation: 'Protocol SGR-028 §3.1 (Test Dispatch)',
          mitigationAction: 'Supervisory officer webhook verification test.',
        };
      const records = await dispatchBreachesToWebhooks(webhookEndpointsRef.current, [targetBreach]);
      if (isMountedRef.current && records.length > 0) {
        appendWebhookDeliveries(records);
        logRegulatoryInteraction({
          source: 'SYSTEMIC_RISK',
          action: 'POLICY_CHANGE',
          target: 'Security Officer Webhook Dispatch',
          outcome: records.every(r => r.status === 'DELIVERED') ? 'PASSED' : 'WARNING',
          summary: `Dispatched ${records.length} signed webhook alert(s) for ${targetBreach.riskId} (${targetBreach.severity}).`,
        });
      }
      return records;
    },
    [appendWebhookDeliveries, logRegulatoryInteraction]
  );

  const clearWebhookDispatchLog = useCallback(() => {
    setWebhookDispatchLog([]);
    saveWebhookDispatchLog([]);
  }, []);

  // Automatically dispatch webhook alerts whenever systemic indices cross critical/warning ceilings
  useEffect(() => {
    const activeBreaches = evaluateRiskThresholdBreaches(liveRiskIndices);
    const { triggered, nextStates } = computeThresholdTransitions(
      prevWebhookBreachStatesRef.current,
      activeBreaches
    );
    prevWebhookBreachStatesRef.current = nextStates;

    if (triggered.length === 0) return;

    let cancelled = false;
    void dispatchBreachesToWebhooks(webhookEndpointsRef.current, triggered).then(records => {
      if (cancelled || !isMountedRef.current || records.length === 0) return;
      appendWebhookDeliveries(records);
    });

    return () => {
      cancelled = true;
    };
  }, [liveRiskIndices, appendWebhookDeliveries]);

  // Game Score Tracking System (persisted in localStorage + Firestore when signed in, starts at 0)
  const [gameScoreState, setGameScoreState] = useState<GameScoreState>(() => loadGameScoreState());
  const gameScoreRef = React.useRef<GameScoreState>(gameScoreState);
  gameScoreRef.current = gameScoreState;

  // Cloud Firestore Persistence & Operator Auth State
  const [cloudAuthReady, setCloudAuthReady] = useState(false);
  const [cloudUserUid, setCloudUserUid] = useState<string | null>(null);
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncState>('SIGNED_OUT');
  const [cloudAuthError, setCloudAuthError] = useState<string | null>(null);
  const [breachPipelineOpen, setBreachPipelineOpen] = useState(false);
  const cloudUserUidRef = React.useRef<string | null>(null);
  cloudUserUidRef.current = cloudUserUid;
  const profileSyncReadyRef = React.useRef<boolean>(false);

  const persistAuditEventToCloud = useCallback(
    async (input: {
      id?: string;
      eventType: CloudAuditEventType;
      controlDomainId: string;
      frameworkShortCode: string;
      status: CloudAuditStatus;
      rationale: string;
      pqcDigest?: string;
    }) => {
      if (!cloudUserUidRef.current) return;
      setCloudSyncStatus('SYNCING');
      const res = await writeAuditEventToCloud(cloudUserUidRef.current, {
        ...input,
        operatorRole: state.role,
      });
      setCloudSyncStatus(res.offline ? 'OFFLINE_CACHE' : res.ok ? 'SYNCED' : 'ERROR');
    },
    [state.role]
  );

  // Hydrate & attach real-time onSnapshot listeners for profile, score, risk thresholds, and WORM audit events
  useEffect(() => {
    let activeUnsubs: Array<() => void> = [];
    const cleanupSubscriptions = () => {
      for (const unsub of activeUnsubs) {
        try {
          unsub();
        } catch {
          // ignore cleanup errors
        }
      }
      activeUnsubs = [];
    };

    const unsubscribeAuth = subscribeFirebaseAuthState(({ authReady, user }) => {
      cleanupSubscriptions();
      setCloudAuthReady(authReady);
      if (!user) {
        setCloudUserUid(null);
        setCloudUserEmail(null);
        setCloudSyncStatus('SIGNED_OUT');
        profileSyncReadyRef.current = false;
        return;
      }

      setCloudUserUid(user.uid);
      setCloudUserEmail(user.email || user.displayName || user.uid);
      setCloudAuthError(null);
      setCloudSyncStatus('SYNCING');

      const operatorLabel = user.displayName || user.email || 'Authenticated Operator';

      const applyCloudAudits = (
        cloudAudits: Awaited<ReturnType<typeof fetchRecentAuditEventsFromCloud>>
      ) => {
        if (!cloudAudits.length) return;
        setRegulatoryAuditLog(prev => {
          const existingIds = new Set(prev.map(item => item.id));
          const mapped = cloudAudits
            .filter(c => !existingIds.has(c.id))
            .map(c =>
              mapCloudAuditToRegulatoryEvent(c, operatorLabel, 'CLOUD-FIRESTORE')
            );
          if (mapped.length === 0) return prev;
          const combined = [...mapped, ...prev].slice(0, 100);
          try {
            localStorage.setItem('gien_regulatory_audit_log', JSON.stringify(combined));
          } catch {
            // ignore
          }
          return combined;
        });
      };

      const applyCloudThresholds = (
        raw: Awaited<ReturnType<typeof fetchRiskThresholdsFromCloud>>
      ) => {
        const parsed = cloudPayloadToTrajectoryThresholds(raw);
        if (!parsed) return;
        setTrajectoryThresholds(parsed);
        saveTrajectoryThresholds(parsed);
      };

      void (async () => {
        try {
          const [cloudProfile, cloudScore, cloudAudits, cloudThresholds] = await Promise.all([
            fetchUserProfileFromCloud(user.uid),
            fetchGameScoreFromCloud(user.uid),
            fetchRecentAuditEventsFromCloud(user.uid, 30),
            fetchRiskThresholdsFromCloud(user.uid),
          ]);

          if (!isMountedRef.current) return;

          if (cloudProfile) {
            setState(prev => ({ ...prev, role: cloudProfile.activeRole }));
            setPersonaMetadata(prev => {
              const updated = {
                ...prev,
                [cloudProfile.activeRole]: {
                  ...prev[cloudProfile.activeRole],
                  delegateName: cloudProfile.delegateName,
                  organization: cloudProfile.organization,
                  institutionCode: cloudProfile.institutionCode,
                  sectoralAuthority: cloudProfile.sectoralAuthority,
                  clearanceLevel: cloudProfile.clearanceLevel,
                },
              };
              try {
                localStorage.setItem(
                  `gien_persona_metadata_${cloudProfile.activeRole}`,
                  JSON.stringify(updated[cloudProfile.activeRole])
                );
              } catch {
                // ignore
              }
              return updated;
            });
            setTheme(cloudProfile.theme);
            setSimulationMode(cloudProfile.simulationMode);
            setIsPollingEnabled(cloudProfile.telemetryPolling);
          }

          if (cloudScore) {
            const merged = mergeCloudAndLocalGameScore(gameScoreRef.current, cloudScore);
            gameScoreRef.current = merged;
            setGameScoreState(merged);
            saveGameScoreState(merged);
          }

          applyCloudAudits(cloudAudits);
          applyCloudThresholds(cloudThresholds);

          // Attach real-time onSnapshot listeners (read-only updates, never write inside callbacks)
          if (isMountedRef.current) {
            activeUnsubs = [
              subscribeGameScoreFromCloud(
                user.uid,
                liveScore => {
                  if (!isMountedRef.current) return;
                  const merged = mergeCloudAndLocalGameScore(gameScoreRef.current, liveScore);
                  gameScoreRef.current = merged;
                  setGameScoreState(merged);
                  saveGameScoreState(merged);
                  setCloudSyncStatus('SYNCED');
                },
                () => {
                  if (isMountedRef.current) setCloudSyncStatus('OFFLINE_CACHE');
                }
              ),
              subscribeRecentAuditEventsFromCloud(
                user.uid,
                liveAudits => {
                  if (!isMountedRef.current) return;
                  applyCloudAudits(liveAudits);
                  setCloudSyncStatus('SYNCED');
                },
                30,
                () => {
                  if (isMountedRef.current) setCloudSyncStatus('OFFLINE_CACHE');
                }
              ),
              subscribeRiskThresholdsFromCloud(
                user.uid,
                liveThresholds => {
                  if (!isMountedRef.current) return;
                  applyCloudThresholds(liveThresholds);
                  setCloudSyncStatus('SYNCED');
                },
                () => {
                  if (isMountedRef.current) setCloudSyncStatus('OFFLINE_CACHE');
                }
              ),
            ];
          }

          profileSyncReadyRef.current = true;
          setCloudSyncStatus('SYNCED');
        } catch {
          if (isMountedRef.current) {
            profileSyncReadyRef.current = true;
            setCloudSyncStatus('OFFLINE_CACHE');
          }
        }
      })();
    });

    return () => {
      cleanupSubscriptions();
      unsubscribeAuth();
    };
  }, []);

  // Debounced sync of active UserProfileDoc when role, metadata, theme, or polling changes
  useEffect(() => {
    if (!cloudUserUid || !profileSyncReadyRef.current) return;
    const activeMeta = personaMetadata[state.role] || DEFAULT_PERSONA_METADATA[state.role];

    const timer = setTimeout(() => {
      void saveUserProfileToCloud(cloudUserUid, {
        activeRole: state.role,
        clearanceLevel: activeMeta?.clearanceLevel || 'UNRESTRICTED_SUPERVISORY',
        delegateName: activeMeta?.delegateName || 'Supervisory Operator',
        organization: activeMeta?.organization || activeMeta?.institutionCode || 'GIEN-NODE',
        institutionCode: activeMeta?.institutionCode || 'GIEN-NODE',
        sectoralAuthority: activeMeta?.sectoralAuthority || 'Global Prudential AI Directorate',
        theme,
        simulationMode,
        telemetryPolling: isPollingEnabled,
      }).then(res => {
        if (!isMountedRef.current) return;
        if (res.offline) setCloudSyncStatus('OFFLINE_CACHE');
        else if (res.ok) setCloudSyncStatus('SYNCED');
      });
    }, 1000);

    return () => clearTimeout(timer);
  }, [cloudUserUid, state.role, personaMetadata, theme, simulationMode, isPollingEnabled]);

  const signInToCloudSync = useCallback(async (): Promise<boolean> => {
    setCloudAuthError(null);
    const res = await triggerOperatorSignIn();
    if (!res.user) {
      if (res.errorMessage) setCloudAuthError(res.errorMessage);
      return false;
    }
    return true;
  }, []);

  const signOutFromCloudSync = useCallback(async (): Promise<void> => {
    await triggerOperatorSignOut();
    setCloudUserUid(null);
    setCloudUserEmail(null);
    setCloudSyncStatus('SIGNED_OUT');
  }, []);

  const submitGameChoice = useCallback((questionId: string, optionId: string) => {
    const outcome = applyChoiceAnswer(gameScoreRef.current, questionId, optionId);
    gameScoreRef.current = outcome.nextState;
    setGameScoreState(outcome.nextState);
    saveGameScoreState(outcome.nextState);
    if (cloudUserUidRef.current) {
      void saveGameScoreToCloud(cloudUserUidRef.current, outcome.nextState);
    }
    return {
      isCorrect: outcome.isCorrect,
      pointsAwarded: outcome.pointsAwarded,
      rationale: outcome.rationale,
    };
  }, []);

  const discoverGameSecret = useCallback((secretId: string) => {
    const outcome = applySecretDiscovery(gameScoreRef.current, secretId);
    if (outcome.newlyDiscovered) {
      gameScoreRef.current = outcome.nextState;
      setGameScoreState(outcome.nextState);
      saveGameScoreState(outcome.nextState);
      if (cloudUserUidRef.current) {
        void saveGameScoreToCloud(cloudUserUidRef.current, outcome.nextState);
      }
    }
    return {
      newlyDiscovered: outcome.newlyDiscovered,
      pointsAwarded: outcome.pointsAwarded,
      codename: outcome.secret?.codename,
    };
  }, []);

  const awardGovernanceActivity = useCallback(
    (input: {
      id: string;
      category: GovernanceActivityCategory;
      label: string;
      points: number;
    }) => {
      const outcome = applyGovernanceActivityScore(gameScoreRef.current, input);
      if (outcome.newlyAwarded) {
        gameScoreRef.current = outcome.nextState;
        setGameScoreState(outcome.nextState);
        saveGameScoreState(outcome.nextState);
        if (cloudUserUidRef.current) {
          void saveGameScoreToCloud(cloudUserUidRef.current, outcome.nextState);
        }
      }
      return {
        newlyAwarded: outcome.newlyAwarded,
        pointsAwarded: outcome.pointsAwarded,
      };
    },
    []
  );

  const resetGameScore = useCallback(() => {
    const fresh = resetGameState();
    gameScoreRef.current = fresh;
    setGameScoreState(fresh);
    saveGameScoreState(fresh);
    if (cloudUserUidRef.current) {
      void saveGameScoreToCloud(cloudUserUidRef.current, fresh);
    }
  }, []);

  // VoiceCommand History Drawer state & persistence
  const [voiceHistoryDrawerOpen, setVoiceHistoryDrawerOpen] = useState(false);
  const [voiceCommandHistory, setVoiceCommandHistory] = useState<VoiceCommandHistoryEntry[]>(() =>
    loadVoiceCommandHistory()
  );

  const recordVoiceCommandHistory = useCallback(
    (result: VoiceCommandExecutionResult, executionTimeMs = 14): VoiceCommandHistoryEntry => {
      const entry = createVoiceHistoryEntry(result, new Date().toISOString(), executionTimeMs);
      setVoiceCommandHistory(prev => {
        const next = appendVoiceHistoryEntry(prev, entry);
        saveVoiceCommandHistory(next);
        return next;
      });
      return entry;
    },
    []
  );

  const clearVoiceCommandHistory = useCallback(() => {
    setVoiceCommandHistory([]);
    saveVoiceCommandHistory([]);
  }, []);

  // Global hotkeys (including Ctrl+K / Ctrl+D / custom bindings) are dispatched
  // inside AppContent (under Router) so navigation bindings execute smoothly.

  const startVoiceBriefing = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const text = `GIEN Supervisory Brief for evaluation window ending 09:00 UTC. Overall governance posture is nominal. Systemic risk score S sys is 0.242. Two autonomous supervisory agents, ASA-09 and ASA-12, are showing elevated drift. GIEN Zero Trust AI interface remediation is at 94 percent. PQC ledger integrity is verified under ML-DSA-65.`;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 0.95;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } else {
      if (voiceFallbackTimerRef.current !== null) {
        clearTimeout(voiceFallbackTimerRef.current);
      }
      setIsSpeaking(true);
      voiceFallbackTimerRef.current = setTimeout(() => {
        voiceFallbackTimerRef.current = null;
        if (isMountedRef.current) setIsSpeaking(false);
      }, 4000);
    }
  };

  const stopVoiceBriefing = () => {
    if (voiceFallbackTimerRef.current !== null) {
      clearTimeout(voiceFallbackTimerRef.current);
      voiceFallbackTimerRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return (
    <GovernanceContext.Provider
      value={{
        state,
        setRole,
        setPhase,
        setComputeMode,
        toggleComputeMode,
        toggleKillSwitch,
        setSearchQuery,
        dismissAlert,
        isSpeaking,
        startVoiceBriefing,
        stopVoiceBriefing,
        isStreaming,
        toggleStreaming,
        streamingSpeed,
        setStreamingSpeed,
        liveRiskIndices,
        liveAgents,
        crossSectorRisks,
        pqcLedgerTelemetry,
        lastTickTimestamp,
        streamTransportMode,
        commandPaletteOpen,
        setCommandPaletteOpen,
        preferences,
        updatePreferences,
        resetPreferences,
        profileModalOpen,
        setProfileModalOpen,
        personaMetadata,
        updatePersonaMetadata,
        personaModalOpen,
        setPersonaModalOpen,
        userProfileSettingsOpen,
        setUserProfileSettingsOpen,
        validateModuleAccess,
        isPollingEnabled,
        togglePolling,
        lastPollTimestamp,
        pollCount,
        isPollingFetching,
        pollTelemetryNow,
        alertHistory,
        addAlertToHistory,
        acknowledgeAlert,
        acknowledgeAllAlerts,
        clearAlertHistory,
        alertHistoryDrawerOpen,
        setAlertHistoryDrawerOpen,
        notificationHistoryOpen,
        setNotificationHistoryOpen,
        stakeholderActivityLog,
        logStakeholderActivity,
        clearStakeholderActivityLog,
        exportNotifications,
        triggerExportToast,
        dismissExportToast,
        scannerAlerts,
        triggerScannerAlert,
        dismissScannerAlert,
        simulationMode,
        setSimulationMode,
        toggleSimulationMode,
        voiceRefModalOpen,
        setVoiceRefModalOpen,
        walkthroughOpen,
        setWalkthroughOpen,
        theme,
        resolvedTheme,
        setTheme,
        triggerSystemShock,
        triggerAgentDriftIncrease,
        triggerTrajectoryVelocityBreach,
        trajectoryThresholds,
        updateTrajectoryThresholds,
        resetTrajectoryThresholds,
        trajectoryModalOpen,
        setTrajectoryModalOpen,
        oscalScanSummary,
        updateOscalScanSummary,
        runComplianceSummarySweep,
        oscal123Report,
        updateOscal123Report,
        completedChecklistIds,
        toggleChecklistMilestone,
        resetFrameworkChecklist,
        wormLogEntries,
        appendWormLogEntry,
        regulatoryAuditLog,
        logRegulatoryInteraction,
        clearRegulatoryAuditLog,
        hotkeyConfig,
        updateHotkeyConfig,
        resetHotkeyConfig,
        hotkeyModalOpen,
        setHotkeyModalOpen,
        exportDataModalOpen,
        setExportDataModalOpen,
        regressionModalOpen,
        setRegressionModalOpen,
        webhookEndpoints,
        webhookDispatchLog,
        webhookModalOpen,
        setWebhookModalOpen,
        addWebhookEndpoint,
        toggleWebhookEndpoint,
        removeWebhookEndpoint,
        fireTestWebhook,
        clearWebhookDispatchLog,
        safeguardMode,
        safeguardEngagedAt,
        safeguardTriggerSource,
        safeguardReason,
        engageSafeguardMode,
        disarmSafeguardMode,
        pqcLedgerLocked,
        agentDriftHalted,
        haltAutonomousAgentDrift,
        quarantineAgent,
        togglePqcLedgerLockdown,
        exportOscalBundle,
        wsStatus,
        wsRetryCount,
        wsLastMessageUtc,
        reconnectTelemetrySocket,
        gameScoreState,
        submitGameChoice,
        discoverGameSecret,
        awardGovernanceActivity,
        resetGameScore,
        voiceCommandHistory,
        voiceHistoryDrawerOpen,
        setVoiceHistoryDrawerOpen,
        recordVoiceCommandHistory,
        clearVoiceCommandHistory,
        cloudAuthReady,
        cloudUserUid,
        cloudUserEmail,
        cloudSyncStatus,
        cloudAuthError,
        signInToCloudSync,
        signOutFromCloudSync,
        persistAuditEventToCloud,
        breachPipelineOpen,
        setBreachPipelineOpen,
      }}
    >
      {children}
    </GovernanceContext.Provider>
  );
};

export const useGovernance = () => {
  const context = useContext(GovernanceContext);
  if (!context) {
    throw new Error('useGovernance must be used within a GovernanceProvider');
  }
  return context;
};
