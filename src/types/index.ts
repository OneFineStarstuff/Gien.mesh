export type Role = 
  | 'REGULATOR' 
  | 'FINANCIAL_INSTITUTION'
  | 'ENGINEER' 
  | 'EXECUTIVE' 
  | 'RESEARCHER';

export type Status = 
  | 'NOMINAL' 
  | 'ELEVATED' 
  | 'CRITICAL' 
  | 'SAFEGUARD' 
  | 'COMPLIANT' 
  | 'PARTIAL' 
  | 'NON_COMPLIANT' 
  | 'PENDING' 
  | 'NOT_APPLICABLE' 
  | 'VERIFIED' 
  | 'SEALED';

export type ComputeMode = 'BASELINE' | 'ELEVATED';

export interface GovernanceState {
  role: Role;
  phase: string;
  evaluationWindow: string;
  globalAlerts: number;
  computeMode: ComputeMode;
  killSwitchArmed: boolean;
  searchQuery: string;
}

export interface RiskIndexItem {
  id: string;
  symbol: string;
  name: string;
  value: number;
  threshold: number;
  status: Status;
  trend: number[];
  unit?: string;
  description: string;
  methodology: string;
  contributingFactors: string[];
  remediationTriggers: string;
  regulatoryMappings: string[];
}

export interface AutonomousAgent {
  id: string;
  role: string;
  driftDelta: number;
  containmentStatus: 'CONTAINED' | 'DRIFTING' | 'QUARANTINED' | 'NOMINAL';
  lastAttestation: string;
  interventions24h: number;
  cluster: string;
}

export interface ControlDomain {
  id: string;
  code: string;
  name: string;
  score: number;
  activeControls: number;
  openFindings: number;
  status: Status;
  description: string;
  leadArchitect: string;
}

export interface FrameworkMapping {
  id: string;
  frameworkName: string;
  shortCode: string;
  category: 'AI_SAFETY' | 'FINANCIAL' | 'CYBER_PRIVACY' | 'TREATY';
  jurisdiction: string;
  totalControls: number;
  compliantCount: number;
  partialCount: number;
  nonCompliantCount: number;
  isTreatyGrade?: boolean;
}

export interface ComplianceCellEvidenceArtifact {
  artifactName: string;
  algorithm: string;
  hash: string;
}

export interface ComplianceCellData {
  domainId: string;
  frameworkId: string;
  status: Status;
  articleRef: string;
  oscalControlId: string;
  regoPolicySnippet: string;
  assessmentTimestamp: string;
  evidenceMerkleHash: string;
  evidenceArtifactHashes: ComplianceCellEvidenceArtifact[];
  remediationPlan?: string;
}

export interface PQCSuiteItem {
  algorithm: string;
  standard: string;
  status: 'ACTIVE' | 'STANDBY' | 'DEPRECATED';
  keySize: string;
  lastRotation: string;
  securityCategory: string;
}

export interface AuditLedgerBlock {
  blockNumber: number;
  timestamp: string;
  merkleRoot: string;
  txCount: number;
  pqcSignature: string;
  parentHash: string;
  wormVerified: boolean;
  operationType: string;
}

export interface ZkProofStats {
  inferenceProofsCount: number;
  snarkCount: number;
  starkCount: number;
  snarkPackAggregated: number;
  avgGenTimeMs: number;
  livenessPct: number;
  fairnessProofs: {
    demographicParity: { count: number; status: Status };
    equalizedOdds: { count: number; status: Status };
    counterfactual: { count: number; status: Status };
  };
  vkRotationProgress: number; // 0 to 100 (vkFMv2 -> vkFMv3)
}

export interface RteeNode {
  nodeId: string;
  type: 'TEE' | 'TPM' | 'vTPM' | 'RTEE';
  platform: string;
  attestationStatus: Status;
  lastQuoteTimestamp: string;
  pcrDigest: string;
  firmwareVersion: string;
  pqcLedgerContinuous: boolean;
}

export interface DigitalTwinPanel {
  id: string;
  panelNumber: 13 | 14 | 15;
  title: string;
  scenarioName: string;
  description: string;
  lastReplayTimestamp: string;
  determinismStatus: 'DETERMINISTIC' | 'NON-DETERMINISTIC';
  replayBundleHash: string;
  shockMagnitude: string;
  contagionVelocity: string;
  recoveryHorizon: string;
  peakS_sys: number;
  peakG_SRI: number;
  expectedOutcome: string;
  actualOutcome: string;
  breachedFrameworks: string[];
  executionLogs: string[];
}

export interface DrillRecord {
  id: string;
  scenario: string;
  status: 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'FAILED';
  startTime: string;
  durationMinutes: number;
  outcomeScore: number;
  lessonsLearnedRef: string;
}

export interface ConstitutionalInvariant {
  id: string;
  code: string;
  name: string;
  formalStatement: string;
  tlaSpecification: string;
  tlaModelChecker: string;
  proofStatus: 'PROVED' | 'UNPROVED' | 'COUNTEREXAMPLE FOUND';
  verificationStatus: 'VERIFIED' | 'UNVERIFIED' | 'VIOLATED';
  lastVerificationTimestamp: string;
  proofHash: string;
  applicableEpoch: string;
  regulatoryMappings: string[];
}

export interface InfinityPillar {
  pillarNumber: number;
  name: string;
  description: string;
  readinessScore: number;
  activationPrerequisites: string[];
  status: 'DORMANT' | 'INITIALIZING' | 'ACTIVE' | 'SEALED';
}

export interface GovernancePhase {
  code: string;
  name: string;
  epoch: string;
  objectives: string[];
  invariantsActive: string;
  pillarStatus: string;
  isCurrent?: boolean;
}

export interface SubmissionPackageConfig {
  packageType: string;
  targetAudience: Role | 'SUPERVISORY_COLLEGE' | 'PUBLIC_REDACTED';
  filingRef: string;
  evaluationWindow: string;
  includedSections: string[];
}

export type ReportingFrequency = 'REAL_TIME_STREAM' | 'HOURLY_ROLLUP' | 'DAILY_SUMMARY';
export type CloakingSensitivity = 'STRICT_REGULATORY' | 'CONFIDENTIAL_COMMERCIAL' | 'EXECUTIVE_ABSTRACTED';
export type ThresholdSensitivity = 'STRICT_0_25' | 'STATUTORY_0_35' | 'RELAXED_0_45';

export interface StakeholderPreferences {
  reportingFrequency: ReportingFrequency;
  focusGovernanceDomains: string[];
  cloakingSensitivity: CloakingSensitivity;
  thresholdSensitivity: ThresholdSensitivity;
  enableSoundAlerts: boolean;
  autoFirebreakOnBreach: boolean;
}

export interface SystemicRiskAlertItem {
  id: string;
  timestamp: string;
  sector: string;
  shockVector: string;
  metricName: string;
  breachValue: number;
  thresholdCeiling: number;
  severity: 'CRITICAL' | 'BREACH' | 'CAUTION' | 'ELEVATED';
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'REMEDIATED';
  regulatoryCitation: string;
  mitigationAction?: string;
}

export type ClearanceLevel = 
  | 'UNRESTRICTED_SUPERVISORY'
  | 'TS_COSMIC_CLEARANCE'
  | 'TIER1_GSIFI_OFFICER'
  | 'PUBLIC_SCRUTINY';

export interface PersonaMetadata {
  delegateName: string;
  organization?: string;
  institutionCode: string;
  sectoralAuthority: string;
  clearanceLevel: ClearanceLevel;
  pqcCredentialHash: string;
  lastCredentialRotation: string;
}

export interface ExportNotificationItem {
  id: string;
  title: string;
  format: 'PDF' | 'JSON' | 'CSV' | 'OSCAL' | 'XML';
  filename?: string;
  timestamp: string;
  merkleSeal?: string;
}

export interface StakeholderActivityLogItem {
  id: string;
  timestamp: string;
  role: Role;
  delegateName: string;
  institutionCode: string;
  action: 'CLEARANCE_CHANGED' | 'AUTHORITY_UPDATED' | 'FREQUENCY_MODIFIED' | 'PREFERENCES_RESET' | 'PROFILE_SAVED' | 'ORGANIZATION_UPDATED';
  details: string;
  previousValue?: string;
  newValue?: string;
  pqcAttestationDigest: string;
}

export interface ScannerAlertNotification {
  id: string;
  title: string;
  message: string;
  severity: 'CRITICAL' | 'HIGH' | 'REGRESSION';
  source: 'OSCAL_SCANNER' | 'OPA_REGO_IAC';
  ruleOrControlIds: string[];
  citation: string;
  timestamp: string;
}

export type RegulatoryAuditSource =
  | 'COMPLIANCE_MATRIX'
  | 'OSCAL_SCANNER'
  | 'IAC_REGO_SCANNER'
  | 'SYSTEMIC_RISK';

export type RegulatoryAuditAction =
  | 'MATRIX_FILTER'
  | 'DOMAIN_EXPAND'
  | 'CELL_INSPECT'
  | 'REGO_EVALUATION'
  | 'MATRIX_EXPORT'
  | 'OSCAL_FULL_SCAN'
  | 'OSCAL_REMEDIATION'
  | 'SCANNER_FILTER'
  | 'IAC_REGO_SCAN'
  | 'GROUNDING_QUERY'
  | 'POLICY_INSPECT'
  | 'POLICY_CHANGE';

export interface RegulatoryAuditEvent {
  id: string;
  timestamp: string;
  actorRole: Role;
  delegateName: string;
  institutionCode: string;
  source: RegulatoryAuditSource;
  action: RegulatoryAuditAction;
  target: string;
  outcome: 'PASSED' | 'WARNING' | 'FAILED' | 'RECORDED';
  summary: string;
  merkleDigest: string;
}

export type HotkeyActionId =
  | 'OPEN_COMMAND_PALETTE'
  | 'GO_DASHBOARD'
  | 'GO_COMPLIANCE_MATRIX'
  | 'GO_COMPLIANCE_SCANNER'
  | 'GO_RISK_INDICES'
  | 'GO_SUBMISSION_PACKAGES'
  | 'OPEN_HOTKEY_CONFIG';

export interface HotkeyBinding {
  id: HotkeyActionId;
  label: string;
  description: string;
  combo: string;
  route?: string;
}

export type HotkeyConfig = Record<HotkeyActionId, HotkeyBinding>;

export interface WatermarkConfig {
  enabled: boolean;
  style: 'DIAGONAL_STAMP' | 'TILED_GRID';
  opacity: number;
  customTag?: string;
  role: Role;
  clearanceLevel: ClearanceLevel;
  delegateName?: string;
  institutionCode?: string;
}

