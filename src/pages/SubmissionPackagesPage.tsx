import React, { useState, useEffect, useRef } from 'react';
import { useGovernance } from '../context/GovernanceContext.tsx';
import { useRealTimeNotification } from '../components/common/RealTimeNotificationService.tsx';
import { TaggedDocument } from '../components/common/TaggedDocument.tsx';
import { StatusBadge } from '../components/common/StatusBadge.tsx';
import { RiskIndexLabel } from '../components/common/GlobalRiskIndexTooltip.tsx';
import { CLEARANCE_LABELS, ROLES_CONFIG } from '../utils/rbac.ts';
import { WatermarkConfig } from '../types/index.ts';
import { PqcSigningAlgorithm } from '../utils/cryptoSigner.ts';
import {
  buildSignedSgr028Filing,
  getDefaultSelectedArtifactIds,
  SGR028_MERKLE_CATALOG,
  SGR028_OSCAL_CATALOG,
  SGR028_PROOF_CATALOG,
} from '../utils/sgr028PackageBuilder.ts';
import { Sgr028ArtifactSelector } from '../components/submission/Sgr028ArtifactSelector.tsx';
import { XmlBundledDispatchPanel } from '../components/submission/XmlBundledDispatchPanel.tsx';
import { RegulatoryFormatExporter } from '../components/submission/RegulatoryFormatExporter.tsx';
import { Oscal123AutomatedExporter } from '../components/submission/Oscal123AutomatedExporter.tsx';
import { WebhookIntegrationTab } from '../components/submission/WebhookIntegrationTab.tsx';
import { exportRegulatorSignoffPdfDossier } from '../utils/regulatorSignoffPdfDossier.ts';
import {
  buildOscal123CryptographicDossier,
  downloadOscal123Dossier,
} from '../utils/oscal123DossierExporter.ts';
import {
  SUBMISSION_DOCUMENT_CATALOG,
  assembleXmlSubmissionPackage,
  BundledDispatchReceipt,
  getDefaultSelectedDocumentIds,
  simulatePqcBundledDispatch,
} from '../utils/xmlSubmissionPackager.ts';
import {
  SUPERVISORY_FILING_REF,
  EVALUATION_WINDOW_DEFAULT,
  RISK_INDICES_DATA,
  CONTROL_DOMAINS,
  DIGITAL_TWIN_PANELS,
  PQC_ALGORITHM_SUITE,
  INFINITY_PILLARS,
  GOVERNANCE_PHASES,
} from '../data/mockData.ts';
import { 
  FileText, 
  Send, 
  Printer, 
  Copy, 
  Check, 
  ShieldCheck, 
  Download, 
  Clock, 
  CheckCircle2, 
  Layers, 
  Lock, 
  RotateCcw,
  Sparkles,
  Archive,
  HardDrive,
  ExternalLink,
  FileSpreadsheet,
  History,
  Filter,
  Search,
  Database,
  AlertTriangle,
  Fingerprint,
  Webhook,
  FileCheck2
} from 'lucide-react';

export interface ColdStorageArchiveBundle {
  id: string;
  filingRef: string;
  sealedDateUtc: string;
  ageDays: number;
  archiveTier: 'OPTICAL_WORM_TAPE' | 'GLACIER_DEEP_FREEZE' | 'LATTICE_ENCRYPTED_COLD';
  storageMediaId: string;
  sizeMb: number;
  merkleRootHash: string;
  pqcSignature: string;
  statutoryMandate: string;
  retentionExpiresUtc: string;
  integrityVerified: boolean;
}

const INITIAL_COLD_STORAGE_BUNDLES: ColdStorageArchiveBundle[] = [
  {
    id: 'COLD-2026-Q1-SGR028',
    filingRef: 'SGR-028-2026-Q1-FINAL',
    sealedDateUtc: '2026-03-31 23:59:59 UTC',
    ageDays: 218,
    archiveTier: 'OPTICAL_WORM_TAPE',
    storageMediaId: 'WORM-TAPE-VOL-881',
    sizeMb: 142.8,
    merkleRootHash: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a',
    pqcSignature: 'ML-DSA-65::0x9923bb10ef88fa88021c3b4a56789012a4c891ef012bc4',
    statutoryMandate: 'SEC Rule 17a-4(f) & DORA Art. 17',
    retentionExpiresUtc: '2033-03-31 23:59:59 UTC (7 Years)',
    integrityVerified: true
  },
  {
    id: 'COLD-2026-Q2-SGR028',
    filingRef: 'SGR-028-2026-Q2-FINAL',
    sealedDateUtc: '2026-06-30 23:59:59 UTC',
    ageDays: 127,
    archiveTier: 'GLACIER_DEEP_FREEZE',
    storageMediaId: 'GLACIER-DEEP-ARC-402',
    sizeMb: 168.4,
    merkleRootHash: '0x33ca44ee987102030405060708090a0b0c0d0e0f101112131415161718191a1b',
    pqcSignature: 'ML-DSA-65::0xa4c891ef012bc47890123456789abcdef0123456789a',
    statutoryMandate: 'Basel III Pillar 2 & EU AI Act Art. 12',
    retentionExpiresUtc: '2036-06-30 23:59:59 UTC (10 Years)',
    integrityVerified: true
  },
  {
    id: 'COLD-2026-07-MONTHLY',
    filingRef: 'SGR-028-2026-07-ROLLUP',
    sealedDateUtc: '2026-07-31 23:59:59 UTC',
    ageDays: 96,
    archiveTier: 'LATTICE_ENCRYPTED_COLD',
    storageMediaId: 'WORM-TAPE-VOL-904',
    sizeMb: 94.2,
    merkleRootHash: '0x77de8899aabbccddeeff00112233445566778899aabbccddeeff001122334455',
    pqcSignature: 'ML-DSA-65::0x11fa22bb33cc44dd55ee66ff77aa889900112233445566',
    statutoryMandate: 'FINRA Rule 4511 & ISO/IEC 42001',
    retentionExpiresUtc: '2033-07-31 23:59:59 UTC (7 Years)',
    integrityVerified: true
  }
];

export interface AuditLogEntry {
  id: string;
  timestampUtc: string;
  category: 'SYSTEMIC_BREACH' | 'POLICY_CHANGE' | 'INVARIANT_TRIP' | 'TEE_ALARM' | 'ZKML_VERIFY';
  sectorOrAgent: string;
  severity: 'CRITICAL' | 'ELEVATED' | 'NOMINAL';
  invariantRef: string;
  description: string;
  merkleLeafHash: string;
  signatoryEnclave: string;
  signatureStatus: 'VERIFIED_ML_DSA_65';
}

const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'EVT-2026-1028-0914',
    timestampUtc: '2026-10-28 09:14:02 UTC',
    category: 'SYSTEMIC_BREACH',
    sectorOrAgent: 'Synthetic Arbitrage (ASA-12)',
    severity: 'CRITICAL',
    invariantRef: 'SGR-028 §4.2 / EU AI Act Art. 9',
    description: 'Autonomous agent drift delta spiked to 0.046 against 0.040 warning ceiling. Microsecond optical circuit breaker triggered 80% volume throttle.',
    merkleLeafHash: '0x88f9b932c045b8e918d39c0fa46813a34f40f28a6e872bcf1b6a71e2311f9301',
    signatoryEnclave: 'HK1-SGX3-ENCLAVE-04',
    signatureStatus: 'VERIFIED_ML_DSA_65'
  },
  {
    id: 'EVT-2026-1028-0742',
    timestampUtc: '2026-10-28 07:42:18 UTC',
    category: 'SYSTEMIC_BREACH',
    sectorOrAgent: 'Lunar Satellite Relay (ASA-09)',
    severity: 'ELEVATED',
    invariantRef: 'CI-014 Invariant / Protocol SGR-028',
    description: 'Deep-space communication latency induced memory cache bit decay; transient drift peaked at 0.048 before TEE memory scrubbing and snapshot restoration.',
    merkleLeafHash: '0x33ca44ee987102030405060708090a0b0c0d0e0f101112131415161718191a1b',
    signatoryEnclave: 'LUNAR-RELAY-SEV-01',
    signatureStatus: 'VERIFIED_ML_DSA_65'
  },
  {
    id: 'EVT-2026-1028-0630',
    timestampUtc: '2026-10-28 06:30:45 UTC',
    category: 'POLICY_CHANGE',
    sectorOrAgent: 'G-SIFI Interbank Clearing',
    severity: 'NOMINAL',
    invariantRef: 'BCBS SR 11-7 / DORA Art. 16',
    description: 'OPA/Rego policy `gien.interbank.margin` updated: increased dynamic capital margin reserve from 8.5% to 9.2% for high-velocity algorithmic trades.',
    merkleLeafHash: '0x77de8899aabbccddeeff00112233445566778899aabbccddeeff001122334455',
    signatoryEnclave: 'CHAIR-DISPATCHER-OMEGA',
    signatureStatus: 'VERIFIED_ML_DSA_65'
  },
  {
    id: 'EVT-2026-1028-0515',
    timestampUtc: '2026-10-28 05:15:30 UTC',
    category: 'INVARIANT_TRIP',
    sectorOrAgent: 'Synthetic Derivatives & Swaps',
    severity: 'ELEVATED',
    invariantRef: 'CI-003 Invariant / Basel III',
    description: 'Contagion velocity exceeded threshold (82/100). Automatic cross-margining lock engaged to prevent cascade across counterparty nodes.',
    merkleLeafHash: '0x992b1133557799bbddff0022446688aaccee00112233445566778899aabbccdd',
    signatoryEnclave: 'RTEE-SILICON-SGX3-02',
    signatureStatus: 'VERIFIED_ML_DSA_65'
  },
  {
    id: 'EVT-2026-1028-0402',
    timestampUtc: '2026-10-28 04:02:11 UTC',
    category: 'POLICY_CHANGE',
    sectorOrAgent: 'Autonomous Market-Making AI',
    severity: 'NOMINAL',
    invariantRef: 'SEC Rule 17a-4 / FINRA 4511',
    description: 'Rego policy update committed: enforced zero-knowledge proof verification prior to all order fills > $5M notional.',
    merkleLeafHash: '0x11fa22bb33cc44dd55ee66ff77aa889900112233445566778899aabbccddeeff',
    signatoryEnclave: 'COMPLIANCE-GATEWAY-02',
    signatureStatus: 'VERIFIED_ML_DSA_65'
  },
  {
    id: 'EVT-2026-1028-0245',
    timestampUtc: '2026-10-28 02:45:50 UTC',
    category: 'TEE_ALARM',
    sectorOrAgent: 'RTEE Cloud Silicon Fabric',
    severity: 'ELEVATED',
    invariantRef: 'ISO/IEC 42001 Cl. 8 / DORA Art. 17',
    description: 'vTPM quote freshness dropped below 15-minute threshold. Microcode patch bundle auto-staged across 16 hypervisors.',
    merkleLeafHash: '0x44ee55ff66aa77bb88cc99dd00ee11ff22aa33bb44cc55dd66ee77ff88aa99bb',
    signatoryEnclave: 'FABRIC-MONITOR-09',
    signatureStatus: 'VERIFIED_ML_DSA_65'
  },
  {
    id: 'EVT-2026-1027-2310',
    timestampUtc: '2026-10-27 23:10:14 UTC',
    category: 'ZKML_VERIFY',
    sectorOrAgent: 'Cross-Border FX Settlement',
    severity: 'NOMINAL',
    invariantRef: 'EU AI Act Art. 14 / GDPR Art. 22',
    description: 'Halo2 recursive zero-knowledge proof for model weight integrity validated; 100% weights certified against reference hash.',
    merkleLeafHash: '0x66bb77cc88dd99ee00ff11aa22bb33cc44dd55ee66ff77aa88bb99cc00dd11ee',
    signatoryEnclave: 'ZKML-PROVER-CLUSTER-01',
    signatureStatus: 'VERIFIED_ML_DSA_65'
  },
  {
    id: 'EVT-2026-1027-2100',
    timestampUtc: '2026-10-27 21:00:00 UTC',
    category: 'POLICY_CHANGE',
    sectorOrAgent: 'Sovereign Debt Collateral',
    severity: 'NOMINAL',
    invariantRef: 'Basel III / SGR-028 §7',
    description: 'Haircut parameters for algorithmic sovereign repo lending updated under Emergency Council decree #491.',
    merkleLeafHash: '0x55aa66bb77cc88dd99ee00ff11aa22bb33cc44dd55ee66ff77aa88bb99cc00dd',
    signatoryEnclave: 'SUPERVISORY-COLLEGE-CORE',
    signatureStatus: 'VERIFIED_ML_DSA_65'
  }
];

export const SubmissionPackagesPage: React.FC = () => {
  const {
    state,
    personaMetadata,
    liveRiskIndices,
    liveAgents,
    crossSectorRisks,
    regulatoryAuditLog,
    stakeholderActivityLog,
    pqcLedgerTelemetry,
    simulationMode,
    triggerExportToast,
    oscal123Report,
    setBreachPipelineOpen,
  } = useGovernance();
  const { pushNotification } = useRealTimeNotification();

  // Wizard state
  const [currentStep, setCurrentStep] = useState<number>(3); // start at preview by default so user sees rich dossier instantly
  const [packageType, setPackageType] = useState<string>('DAILY_SUPERVISORY_BRIEF');
  const [targetAudience, setTargetAudience] = useState<string>('SUPERVISORY_COLLEGE');
  const [filingRef, setFilingRef] = useState<string>(SUPERVISORY_FILING_REF);
  const [evalWindow, setEvalWindow] = useState<string>(EVALUATION_WINDOW_DEFAULT);

  // Digital PDF Watermark configuration state
  const [watermarkEnabled, setWatermarkEnabled] = useState<boolean>(true);
  const [watermarkStyle, setWatermarkStyle] = useState<'DIAGONAL_STAMP' | 'TILED_GRID'>('DIAGONAL_STAMP');
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(0.18);
  const [watermarkCustomTag, setWatermarkCustomTag] = useState<string>('PROTOCOL SGR-028 // OFFICIAL');

  const activePersona = personaMetadata[state.role];
  const activeWatermark: WatermarkConfig = {
    enabled: watermarkEnabled,
    style: watermarkStyle,
    opacity: watermarkOpacity,
    customTag: watermarkCustomTag.trim() || undefined,
    role: state.role,
    clearanceLevel: activePersona?.clearanceLevel ?? 'UNRESTRICTED_SUPERVISORY',
    delegateName: activePersona?.delegateName,
    institutionCode: activePersona?.institutionCode,
  };

  // Section selections
  const [includedSections, setIncludedSections] = useState<Record<string, boolean>>({
    execSummary: true,
    complianceMatrix: true,
    riskIndices: true,
    cryptoIntegrity: true,
    oscalResults: true,
    digitalTwinPanels: true,
    constitutionalInvariants: true,
    ztaiRemediation: true,
    agentDrift: true,
    corpusManifest: true,
    infinityPillars: true,
    eternalCorpus: true,
  });

  // Interactive Core Governance Document Selection (Compliance Matrices, Risk Reports, Attestation Logs)
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>(() =>
    getDefaultSelectedDocumentIds()
  );

  const toggleDocumentId = (id: string) => {
    setSelectedDocumentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllDocuments = (selectAll: boolean) => {
    setSelectedDocumentIds(selectAll ? getDefaultSelectedDocumentIds() : []);
  };

  // Interactive SGR-028 Artefact, Merkle & Architectural Proof selection state
  const defaultArtifacts = getDefaultSelectedArtifactIds();
  const [selectedOscalIds, setSelectedOscalIds] = useState<string[]>(defaultArtifacts.oscalIds);
  const [selectedMerkleIds, setSelectedMerkleIds] = useState<string[]>(defaultArtifacts.merkleIds);
  const [selectedProofIds, setSelectedProofIds] = useState<string[]>(defaultArtifacts.proofIds);
  const [pqcAlgorithm, setPqcAlgorithm] = useState<PqcSigningAlgorithm>('ML-DSA-65');

  const toggleArtifactId = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    id: string
  ) => {
    setter((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleSelectAllArtifactCategory = (
    category: 'OSCAL' | 'MERKLE' | 'PROOF',
    selectAll: boolean
  ) => {
    if (category === 'OSCAL') {
      setSelectedOscalIds(selectAll ? SGR028_OSCAL_CATALOG.map((i) => i.id) : []);
    } else if (category === 'MERKLE') {
      setSelectedMerkleIds(selectAll ? SGR028_MERKLE_CATALOG.map((i) => i.id) : []);
    } else {
      setSelectedProofIds(selectAll ? SGR028_PROOF_CATALOG.map((i) => i.id) : []);
    }
  };

  // Action states
  const [copiedJson, setCopiedJson] = useState<boolean>(false);
  const [downloadedJson, setDownloadedJson] = useState<boolean>(false);
  const [copiedXml, setCopiedXml] = useState<boolean>(false);
  const [downloadedXml, setDownloadedXml] = useState<boolean>(false);
  const [isTransmitting, setIsTransmitting] = useState<boolean>(false);
  const [transmissionSuccess, setTransmissionSuccess] = useState<boolean>(false);
  const [dispatchReceipt, setDispatchReceipt] = useState<BundledDispatchReceipt | null>(null);
  const [isArchiving, setIsArchiving] = useState<boolean>(false);
  const [archiveSuccess, setArchiveSuccess] = useState<boolean>(false);
  const isMountedRef = useRef<boolean>(true);
  const activeTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      activeTimersRef.current.forEach(t => clearTimeout(t));
      activeTimersRef.current.clear();
    };
  }, []);

  const scheduleManagedTimeout = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      activeTimersRef.current.delete(id);
      if (isMountedRef.current) fn();
    }, ms);
    activeTimersRef.current.add(id);
    return id;
  };

  const sectionsList = [
    { key: 'execSummary', label: 'Executive Summary (<title>, <abstract>, <content> tags)', priority: 'Mandatory' },
    { key: 'complianceMatrix', label: 'Annotated Cross-Jurisdictional Compliance Matrix (20 Regs)', priority: 'Mandatory' },
    { key: 'riskIndices', label: 'Systemic Risk Index Telemetry Report (S_sys, G-SRI, C-SRI)', priority: 'Mandatory' },
    { key: 'cryptoIntegrity', label: 'Cryptographic Integrity Attestation (PQC ML-DSA-65)', priority: 'Mandatory' },
    { key: 'oscalResults', label: 'OSCAL 1.1.2 Assessment Results (JSON Evidence)', priority: 'Recommended' },
    { key: 'digitalTwinPanels', label: 'Supervisory Digital Twin Replay Bundles (Panels 13–15)', priority: 'Recommended' },
    { key: 'constitutionalInvariants', label: 'Constitutional Invariant Verification Report (TLA+ CI-001–024)', priority: 'Recommended' },
    { key: 'ztaiRemediation', label: 'Vulnerability Remediation Status (GIEN-ZTAI-02 Patch Status)', priority: 'Required' },
    { key: 'agentDrift', label: 'Autonomous Agent Drift & Containment Logs (ASA-01–12)', priority: 'Required' },
    { key: 'corpusManifest', label: 'Supervisory Corpus Manifest & Merkle Roots', priority: 'Mandatory' },
    { key: 'infinityPillars', label: 'Infinity Pillar Readiness Assessment (Pillars I–VII)', priority: 'Optional' },
    { key: 'eternalCorpus', label: 'Eternal Corpus Transmission Protocol Status', priority: 'Optional' },
  ];

  const toggleSection = (key: string) => {
    setIncludedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Navigation Tabs: BUILDER vs AUDIT_LOG vs COLD_STORAGE
  const [activeTab, setActiveTab] = useState<'BUILDER' | 'AUDIT_LOG' | 'COLD_STORAGE' | 'WEBHOOKS'>('BUILDER');

  // Cold Storage 90-Day Archive States
  const [coldStorageBundles, setColdStorageBundles] = useState<ColdStorageArchiveBundle[]>(INITIAL_COLD_STORAGE_BUNDLES);
  const [autoArchiveDays, setAutoArchiveDays] = useState<number>(90);
  const [autoArchiveEnabled, setAutoArchiveEnabled] = useState<boolean>(true);
  const [coldFilterTier, setColdFilterTier] = useState<string>('ALL');
  const [coldSearchQuery, setColdSearchQuery] = useState<string>('');
  const [sweepSuccessMessage, setSweepSuccessMessage] = useState<string | null>(null);
  const [isSweeping, setIsSweeping] = useState<boolean>(false);

  // Dedicated Audit Log States
  const [auditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [auditCategoryFilter, setAuditCategoryFilter] = useState<string>('ALL');
  const [auditSeverityFilter, setAuditSeverityFilter] = useState<string>('ALL');
  const [auditSearchQuery, setAuditSearchQuery] = useState<string>('');
  const [selectedAuditLog, setSelectedAuditLog] = useState<AuditLogEntry | null>(null);
  const [csvExportSuccess, setCsvExportSuccess] = useState<boolean>(false);

  const filteredAuditLogs = auditLogs.filter(log => {
    if (auditCategoryFilter !== 'ALL' && log.category !== auditCategoryFilter) return false;
    if (auditSeverityFilter !== 'ALL' && log.severity !== auditSeverityFilter) return false;
    if (auditSearchQuery) {
      const q = auditSearchQuery.toLowerCase();
      return (
        log.id.toLowerCase().includes(q) ||
        log.sectorOrAgent.toLowerCase().includes(q) ||
        log.description.toLowerCase().includes(q) ||
        log.invariantRef.toLowerCase().includes(q) ||
        log.signatoryEnclave.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleExportSignedCsv = () => {
    const headers = [
      '# --------------------------------------------------------------------------------------------------',
      '# GIEN PLANETARY GOVERNANCE MESH - REGULATORY AUDIT LOG & BREACH MANIFEST',
      '# COMPLIANCE MANDATES: SEC Rule 17a-4, FINRA Rule 4511, DORA Art. 17, EU AI Act Art. 12, SGR-028',
      '# CRYPTOGRAPHIC_SIGNATURE_ALGORITHM: ML-DSA-65 (NIST FIPS 204 Post-Quantum Digital Signature)',
      '# MERKLE_DAG_ROOT: 0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a',
      '# WORM_STORAGE_STATUS: APPEND_ONLY_VERIFIED_IMMUTABLE',
      `# EXPORT_TIMESTAMP_UTC: ${new Date().toISOString()}`,
      `# ACTIVE_GOVERNANCE_PHASE: ${state.phase}`,
      '# FICTIONAL_SIMULATION_NOTICE: Synthetic research telemetry for AGI/ASI supervisory stress modeling',
      '# --------------------------------------------------------------------------------------------------',
      'Event_ID,Timestamp_UTC,Category,Sector_Or_Agent,Severity,Invariant_Reference,Description,Merkle_Leaf_Hash,Signatory_Enclave,Signature_Status'
    ];

    const rows = filteredAuditLogs.map(log => [
      `"${log.id}"`,
      `"${log.timestampUtc}"`,
      `"${log.category}"`,
      `"${log.sectorOrAgent}"`,
      `"${log.severity}"`,
      `"${log.invariantRef}"`,
      `"${log.description.replace(/"/g, '""')}"`,
      `"${log.merkleLeafHash}"`,
      `"${log.signatoryEnclave}"`,
      `"${log.signatureStatus}"`
    ].join(','));

    const csvContent = headers.join('\n') + '\n' + rows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GIEN-AuditLog-Signed-PQC-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setCsvExportSuccess(true);
    triggerExportToast('Signed WORM Audit Log Exported', 'CSV', `GIEN-AuditLog-Signed-PQC.csv`);
    pushNotification({
      title: 'Signed WORM Audit CSV Exported',
      message: `Exported ${filteredAuditLogs.length} cryptographically chained WORM events under ${ROLES_CONFIG[state.role].shortLabel} clearance.`,
      severity: 'SUCCESS',
      source: 'SUBMISSION_PACKAGE',
      citation: 'SEC Rule 17a-4(f) & ML-DSA-65',
    });
    scheduleManagedTimeout(() => setCsvExportSuccess(false), 3500);
  };

  const buildMachineReadableDossier = () =>
    buildSignedSgr028Filing({
      selectedOscalIds,
      selectedMerkleIds,
      selectedProofIds,
      pqcAlgorithm,
      filingRef,
      packageType,
      targetAudience,
      evalWindow,
      phase: state.phase,
      signerIdentity: activePersona?.delegateName || 'Supervisory College Dispatcher Omega-1',
      signerRole: state.role,
      watermark: activeWatermark,
      riskIndices: liveRiskIndices,
      includedSections: Object.keys(includedSections).filter((k) => includedSections[k]),
    });

  const liveSgr028Filing = buildMachineReadableDossier();
  const canExportSgr028 = liveSgr028Filing.cryptographicSeal.selectedArtifactCount > 0;
  const liveXmlPackage = assembleXmlSubmissionPackage({
    filingRef,
    packageType,
    targetAudience,
    evalWindow,
    phase: state.phase,
    signerIdentity: activePersona?.delegateName || 'Supervisory College Dispatcher Omega-1',
    signerRole: state.role,
    pqcAlgorithm,
    selectedDocumentIds,
    includedSections: Object.keys(includedSections).filter((k) => includedSections[k]),
    sgr028Filing: liveSgr028Filing,
    riskIndices: liveRiskIndices,
  });

  const handleCopyJson = () => {
    if (!canExportSgr028) return;
    const machineReadable = buildMachineReadableDossier();
    navigator.clipboard?.writeText(JSON.stringify(machineReadable, null, 2));
    setCopiedJson(true);
    triggerExportToast('Signed SGR-028 JSON Copied', 'JSON', `${filingRef}-SGR028.json`);
    pushNotification({
      title: 'Signed SGR-028 Filing JSON Copied',
      message: `Filing ${filingRef} copied with ${machineReadable.cryptographicSeal.pqcAlgorithm} seal over ${machineReadable.cryptographicSeal.selectedArtifactCount} artefacts.`,
      severity: 'SUCCESS',
      source: 'SUBMISSION_PACKAGE',
      citation: 'NIST OSCAL 1.1.2 / Protocol SGR-028',
    });
    scheduleManagedTimeout(() => setCopiedJson(false), 2500);
  };

  const handleDownloadJson = () => {
    if (!canExportSgr028) return;
    const machineReadable = buildMachineReadableDossier();
    const blob = new Blob([JSON.stringify(machineReadable, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filingRef}-SGR028-signed.json`;
    link.click();
    URL.revokeObjectURL(url);
    setDownloadedJson(true);
    triggerExportToast('Signed SGR-028 Filing Downloaded', 'JSON', `${filingRef}-SGR028-signed.json`);
    pushNotification({
      title: 'Signed SGR-028 JSON Exported',
      message: `Downloaded ${filingRef}-SGR028-signed.json (${machineReadable.cryptographicSeal.pqcAlgorithm}, ${machineReadable.cryptographicSeal.selectedArtifactCount} artefacts) for ${ROLES_CONFIG[state.role].shortLabel}.`,
      severity: 'SUCCESS',
      source: 'SUBMISSION_PACKAGE',
      citation: 'Protocol SGR-028 & NIST FIPS 204',
    });
    scheduleManagedTimeout(() => setDownloadedJson(false), 2500);
  };

  const handleCopyXml = () => {
    if (selectedDocumentIds.length === 0) return;
    navigator.clipboard?.writeText(liveXmlPackage.xmlPayload);
    setCopiedXml(true);
    triggerExportToast('Signed XML Submission Copied', 'XML', `${filingRef}-SGR028.xml`);
    pushNotification({
      title: 'XML Submission Package Copied',
      message: `Assembled XML package (${selectedDocumentIds.length} documents, ${liveXmlPackage.pqcAlgorithm}) copied to clipboard.`,
      severity: 'SUCCESS',
      source: 'SUBMISSION_PACKAGE',
      citation: 'Protocol SGR-028 XML Envelope',
    });
    scheduleManagedTimeout(() => setCopiedXml(false), 2500);
  };

  const handleDownloadXml = () => {
    if (selectedDocumentIds.length === 0) return;
    const blob = new Blob([liveXmlPackage.xmlPayload], { type: 'application/xml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filingRef}-SGR028-package.xml`;
    link.click();
    URL.revokeObjectURL(url);
    setDownloadedXml(true);
    triggerExportToast('Signed XML Submission Downloaded', 'XML', `${filingRef}-SGR028-package.xml`);
    pushNotification({
      title: 'Signed XML Package Exported',
      message: `Downloaded ${filingRef}-SGR028-package.xml (${liveXmlPackage.selectedDocuments.length} docs, ${liveXmlPackage.pqcAlgorithm}).`,
      severity: 'SUCCESS',
      source: 'SUBMISSION_PACKAGE',
      citation: 'Protocol SGR-028 & NIST FIPS 204/205',
    });
    scheduleManagedTimeout(() => setDownloadedXml(false), 2500);
  };

  const handlePrintPdf = () => {
    triggerExportToast('PDF Print Dossier Prepared', 'PDF', `${filingRef}.pdf`);
    pushNotification({
      title: 'PDF Supervisory Dossier Export',
      message: `Prepared watermarked PDF print stream (${ROLES_CONFIG[state.role].shortLabel} • ${CLEARANCE_LABELS[activeWatermark.clearanceLevel]}).`,
      severity: 'INFO',
      source: 'SUBMISSION_PACKAGE',
      citation: 'Protocol SGR-028 Print Seal',
    });
    window.print();
  };

  const handleQuickOscal123Export = () => {
    const dossier = buildOscal123CryptographicDossier({
      filingRef,
      evaluationWindow: evalWindow,
      phase: state.phase,
      role: state.role,
      signerName: activePersona?.delegateName ?? 'Supervisory Delegate',
      institutionCode: activePersona?.institutionCode,
      pqcAlgorithm,
      includeSspAttestation: true,
      includeRegoPolicyProof: true,
      riskIndices: liveRiskIndices.length > 0 ? liveRiskIndices : RISK_INDICES_DATA,
      controlDomains: CONTROL_DOMAINS,
      oscal123Report,
    });
    const filename = downloadOscal123Dossier(dossier);
    triggerExportToast('OSCAL 1.2.3 Cryptographic Dossier', 'OSCAL', filename);
    pushNotification({
      title: 'OSCAL 1.2.3 Dossier Exported',
      message: `Downloaded signed OSCAL 1.2.3 dossier (${filename}) sealed with ${pqcAlgorithm}.`,
      severity: 'SUCCESS',
      source: 'SUBMISSION_PACKAGE',
      citation: 'NIST OSCAL 1.2.3 & FIPS 204/205',
    });
  };

  const handleSimulateTransmission = () => {
    setIsTransmitting(true);
    setTransmissionSuccess(false);
    const pkgSnapshot = liveXmlPackage;
    scheduleManagedTimeout(() => {
      const receipt = simulatePqcBundledDispatch(pkgSnapshot);
      setDispatchReceipt(receipt);
      setIsTransmitting(false);
      setTransmissionSuccess(true);
      pushNotification({
        title: 'PQC Bundled Dispatch Confirmed',
        message: `Dispatch ${receipt.dispatchId} transmitted (${receipt.documentCount} XML docs) via ${receipt.kemAlgorithm} & ${receipt.signingAlgorithm} to ${receipt.collegeNodesReached} authorities.`,
        severity: 'SUCCESS',
        source: 'SUBMISSION_PACKAGE',
        citation: `Protocol SGR-028 / ${receipt.kemStandard}`,
      });
    }, 500);
  };

  const handleGenerateArchive = () => {
    setIsArchiving(true);
    setArchiveSuccess(false);
    scheduleManagedTimeout(() => {
      setIsArchiving(false);
      setArchiveSuccess(true);
      pushNotification({
        title: 'WORM Merkle-DAG Archive Sealed',
        message: `Immutable archive anchored for ${filingRef} under NIST FIPS 203/204/205 attestation.`,
        severity: 'SUCCESS',
        source: 'SUBMISSION_PACKAGE',
        citation: 'SEC Rule 17a-4(f) & DORA Art. 17',
      });
      scheduleManagedTimeout(() => setArchiveSuccess(false), 4000);
    }, 500);
  };

  const filteredColdBundles = coldStorageBundles.filter(b => {
    if (coldFilterTier !== 'ALL' && b.archiveTier !== coldFilterTier) return false;
    if (coldSearchQuery) {
      const q = coldSearchQuery.toLowerCase();
      return (
        b.id.toLowerCase().includes(q) ||
        b.filingRef.toLowerCase().includes(q) ||
        b.storageMediaId.toLowerCase().includes(q) ||
        b.statutoryMandate.toLowerCase().includes(q) ||
        b.merkleRootHash.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleRunColdStorageSweep = () => {
    setIsSweeping(true);
    setSweepSuccessMessage(null);
    scheduleManagedTimeout(() => {
      setIsSweeping(false);
      setSweepSuccessMessage(`Cold storage policy sweep complete: verified ${coldStorageBundles.length} archival bundles. Retention compliance attested under SEC Rule 17a-4 and DORA Art. 17.`);
      scheduleManagedTimeout(() => setSweepSuccessMessage(null), 5000);
    }, 600);
  };

  const handleDownloadColdStorageManifest = (bundle: ColdStorageArchiveBundle) => {
    const manifest = {
      $schema: 'https://gien.mesh/schemas/cold-storage-worm-v1.json',
      archive_bundle_id: bundle.id,
      filing_reference: bundle.filingRef,
      sealed_date_utc: bundle.sealedDateUtc,
      age_days: bundle.ageDays,
      archive_tier: bundle.archiveTier,
      storage_media_id: bundle.storageMediaId,
      size_mb: bundle.sizeMb,
      merkle_root_hash: bundle.merkleRootHash,
      post_quantum_signature: {
        algorithm: 'ML-DSA-65',
        standard: 'NIST FIPS 204',
        signature: bundle.pqcSignature
      },
      statutory_retention: {
        mandate: bundle.statutoryMandate,
        expires_utc: bundle.retentionExpiresUtc,
        worm_compliance: 'APPEND_ONLY_NON_REWRITABLE_NON_ERASABLE'
      },
      integrity_status: 'VERIFIED_ZERO_BIT_ROT'
    };

    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${bundle.id}-WORM-Attestation.json`;
    link.click();
    URL.revokeObjectURL(url);
    pushNotification({
      title: 'Cold Storage WORM Manifest Downloaded',
      message: `Downloaded ${bundle.id}-WORM-Attestation.json (${bundle.statutoryMandate}).`,
      severity: 'SUCCESS',
      source: 'SUBMISSION_PACKAGE',
      citation: bundle.statutoryMandate,
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-gray-800 no-print">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Regulator-Ready Submission Package Builder
            </h1>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              PROTOCOL SGR-028
            </span>
          </div>
          <p className="text-xs lg:text-sm text-gray-400 font-mono mt-1">
            Assembles, seals, signs, and dispatches formal supervisory dossiers with explicit XML tagging and post-quantum Merkle-anchored proofs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="submission-launch-pipeline-btn"
            onClick={() => setBreachPipelineOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-200 border border-emerald-500/45 text-xs font-mono font-bold transition-all shadow-sm"
            title="Run End-to-End Breach Detection -> Containment -> WORM Audit -> Signed OSCAL 1.2.3 Pipeline"
          >
            <ShieldCheck size={14} className="text-emerald-400" />
            <span>Breach → OSCAL Workflow</span>
          </button>
          <button
            type="button"
            data-testid="submission-export-signoff-pdf-btn"
            onClick={() => {
              const { filename } = exportRegulatorSignoffPdfDossier({
                filingRef,
                state,
                riskIndices: liveRiskIndices,
                agents: liveAgents,
                crossSectorRisks,
                regulatoryAuditLog,
                stakeholderActivityLog,
                pqcBlockHeight: pqcLedgerTelemetry.blockHeight,
                pqcLedgerMerkleRoot: pqcLedgerTelemetry.merkleRoot,
                pqcIntegrityPct: pqcLedgerTelemetry.integrityPct,
                simulationMode,
                signatoryTitle: activePersona?.delegateName
                  ? `${activePersona.delegateName} — ${ROLES_CONFIG[state.role]?.name || state.role}`
                  : ROLES_CONFIG[state.role]?.name,
              });
              triggerExportToast('Regulator Sign-Off PDF Dossier', 'PDF', filename);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-200 border border-emerald-500/45 text-xs font-mono font-bold transition-all shadow-sm whitespace-nowrap"
            title="Generate downloadable multi-page A4 Regulator Sign-Off PDF bundling risk indices, audit logs, and Merkle hashes"
          >
            <FileCheck2 size={14} className="text-emerald-400" />
            <span>Sign-Off PDF Dossier</span>
          </button>
          <button
            onClick={handlePrintPdf}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-850 text-gray-200 border border-gray-700 text-xs font-mono font-bold transition-all shadow-sm"
            title="Download view as PDF via browser print dialog using existing print styles and configured watermark"
          >
            <Printer size={14} className="text-emerald-400" />
            <span>Download as PDF</span>
          </button>
        </div>
      </div>

      {/* Main Mode Navigation: Package Builder vs Dedicated Audit Log */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3 no-print">
        <div className="flex items-center bg-gray-900 p-1.5 rounded-xl border border-gray-800 text-xs font-mono gap-1">
          <button
            onClick={() => setActiveTab('BUILDER')}
            className={`px-4 py-2 rounded-lg flex items-center gap-2 font-bold transition-all ${
              activeTab === 'BUILDER'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <FileText size={14} />
            <span>Submission Package Builder</span>
          </button>

          <button
            onClick={() => setActiveTab('AUDIT_LOG')}
            className={`px-4 py-2 rounded-lg flex items-center gap-2 font-bold transition-all ${
              activeTab === 'AUDIT_LOG'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <History size={14} />
            <span>Audit Log & Signed Records</span>
            <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px]">
              {auditLogs.length} Events
            </span>
          </button>

          <button
            onClick={() => setActiveTab('COLD_STORAGE')}
            className={`px-4 py-2 rounded-lg flex items-center gap-2 font-bold transition-all ${
              activeTab === 'COLD_STORAGE'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Archive size={14} />
            <span>Cold Storage Archive (90+ Days)</span>
            <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px]">
              {coldStorageBundles.length} Volumes
            </span>
          </button>

          <button
            type="button"
            data-testid="tab-webhooks"
            onClick={() => setActiveTab('WEBHOOKS')}
            className={`px-4 py-2 rounded-lg flex items-center gap-2 font-bold transition-all ${
              activeTab === 'WEBHOOKS'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Webhook size={14} />
            <span>Webhook Integrations</span>
          </button>
        </div>

        {activeTab === 'BUILDER' && (
          <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 p-1.5 rounded-xl font-mono text-xs">
            {[
              { num: 1, label: 'Config' },
              { num: 2, label: 'Sections' },
              { num: 3, label: 'Preview' },
              { num: 4, label: 'Dispatch' },
            ].map(s => (
              <button
                key={s.num}
                onClick={() => setCurrentStep(s.num)}
                className={`px-3 py-1 rounded-lg transition-all ${
                  currentStep === s.num
                    ? 'bg-indigo-600 text-white font-bold shadow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {s.num}. {s.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'AUDIT_LOG' && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportSignedCsv}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold transition-all shadow-lg shadow-emerald-600/20"
              title="Export complete WORM audit log as RFC-4180 cryptographically signed CSV"
            >
              <FileSpreadsheet size={15} />
              <span>{csvExportSuccess ? 'Signed CSV Exported ✓' : 'Export Cryptographically Signed CSV'}</span>
            </button>
          </div>
        )}
      </div>

      {/* BUILDER TAB WORKFLOW */}
      {activeTab === 'BUILDER' && (
        <>
          {/* STEP 1: Package Configuration */}
          {currentStep === 1 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-6 font-mono text-xs">
          <h2 className="text-base font-bold text-white font-sans">Step 1 — Package Classification & Metadata</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-gray-400 block mb-1">Package Type</label>
              <select
                value={packageType}
                onChange={(e) => setPackageType(e.target.value)}
                className="w-full bg-black border border-gray-700 rounded-lg p-2.5 text-white"
              >
                <option value="DAILY_SUPERVISORY_BRIEF">Daily Supervisory Brief (SGR-028 Filing)</option>
                <option value="QUARTERLY_COMPLIANCE">Quarterly Compliance Dossier</option>
                <option value="INCIDENT_NOTIFICATION">Incident Notification & Containment Report</option>
                <option value="TREATY_AUDIT">Treaty Audit Submission (CFE-1.0)</option>
                <option value="OMEGA_GAR_NOTICE">Ω-GAR Dissolution Arc Notice</option>
                <option value="SUPERVISORY_COLLEGE">Supervisory College Transmission Bundle</option>
              </select>
            </div>

            <div>
              <label className="text-gray-400 block mb-1">Target Audience</label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full bg-black border border-gray-700 rounded-lg p-2.5 text-white"
              >
                <option value="SUPERVISORY_COLLEGE">Regulator / Supervisory College (Classified)</option>
                <option value="INTERNAL_ENGINEERING">Governance Engineering Staff (Technical)</option>
                <option value="EXECUTIVE">Executive Leadership & Board of Governors</option>
                <option value="PUBLIC_REDACTED">Redacted Public Stakeholder Version</option>
              </select>
            </div>

            <div>
              <label className="text-gray-400 block mb-1">Filing Reference Number</label>
              <input
                type="text"
                value={filingRef}
                onChange={(e) => setFilingRef(e.target.value)}
                className="w-full bg-black border border-gray-700 rounded-lg p-2 text-white"
              />
            </div>

            <div>
              <label className="text-gray-400 block mb-1">Evaluation Window Timestamp</label>
              <input
                type="text"
                value={evalWindow}
                onChange={(e) => setEvalWindow(e.target.value)}
                className="w-full bg-black border border-gray-700 rounded-lg p-2 text-white"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-gray-800 flex justify-end">
            <button
              onClick={() => setCurrentStep(2)}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold font-sans"
            >
              Continue to Content Selection →
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Content Selection */}
      {currentStep === 2 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-6 font-mono text-xs">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-bold text-white font-sans">Step 2 — Select Includable Dossier Sections</h2>
            <button
              onClick={() => {
                const allTrue = Object.keys(includedSections).reduce((acc, k) => ({ ...acc, [k]: true }), {});
                setIncludedSections(allTrue);
              }}
              className="text-xs text-indigo-400 hover:text-indigo-300"
            >
              Select All
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sectionsList.map(sec => {
              const isChecked = includedSections[sec.key];
              return (
                <label
                  key={sec.key}
                  className={`p-3.5 rounded-lg border cursor-pointer flex items-center justify-between transition-all ${
                    isChecked
                      ? 'bg-indigo-950/20 border-indigo-500/50 text-white'
                      : 'bg-black/40 border-gray-800 text-gray-500'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSection(sec.key)}
                      className="rounded accent-indigo-500"
                    />
                    <span className="font-sans font-medium text-xs">{sec.label}</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-gray-800 text-gray-400">
                    {sec.priority}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="pt-4 border-t border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white font-sans">
                Select Core Governance Documents for XML Assembly ({selectedDocumentIds.length}/{SUBMISSION_DOCUMENT_CATALOG.length})
              </h3>
              <button
                type="button"
                onClick={() => handleSelectAllDocuments(true)}
                className="text-xs text-indigo-400 hover:text-indigo-300"
              >
                Select All Docs
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {SUBMISSION_DOCUMENT_CATALOG.map((doc) => {
                const checked = selectedDocumentIds.includes(doc.id);
                return (
                  <label
                    key={doc.id}
                    className={`p-3 rounded-lg border cursor-pointer flex items-start gap-2.5 transition-colors ${
                      checked
                        ? 'bg-indigo-950/20 border-indigo-500/50 text-white'
                        : 'bg-black/40 border-gray-800 text-gray-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDocumentId(doc.id)}
                      className="mt-0.5 rounded accent-indigo-500"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-indigo-300">{doc.categoryLabel}</span>
                        <span className="text-[10px] text-gray-500">{doc.id}</span>
                      </div>
                      <div className="font-sans text-xs font-medium text-gray-200">{doc.title}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <Sgr028ArtifactSelector
            selectedOscalIds={selectedOscalIds}
            selectedMerkleIds={selectedMerkleIds}
            selectedProofIds={selectedProofIds}
            pqcAlgorithm={pqcAlgorithm}
            onToggleOscal={(id) => toggleArtifactId(setSelectedOscalIds, id)}
            onToggleMerkle={(id) => toggleArtifactId(setSelectedMerkleIds, id)}
            onToggleProof={(id) => toggleArtifactId(setSelectedProofIds, id)}
            onSelectAllCategory={handleSelectAllArtifactCategory}
            onChangeAlgorithm={setPqcAlgorithm}
            filingPreview={liveSgr028Filing}
            onDownloadSignedFiling={handleDownloadJson}
            downloadedJson={downloadedJson}
          />

          <div className="pt-4 border-t border-gray-800 flex justify-between">
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 font-sans"
            >
              ← Back to Config
            </button>
            <button
              type="button"
              onClick={() => setCurrentStep(3)}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold font-sans"
            >
              Proceed to Preview &amp; Assembly →
            </button>
          </div>
        </div>
      )}

      {/* STEP 3 & 4: Preview & Dispatch (Integrated) */}
      {(currentStep === 3 || currentStep === 4) && (
        <div className="space-y-6">
          {/* Action Toolbar */}
          <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl flex flex-wrap items-center justify-between gap-3 no-print font-mono text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white font-sans text-sm">Filing Ref:</span>
              <span className="text-indigo-400 font-bold">{filingRef}</span>
              <span className="text-gray-600">|</span>
              <span className="text-emerald-400">
                PQC {pqcAlgorithm} ({liveSgr028Filing.cryptographicSeal.selectedArtifactCount} Sealed)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handlePrintPdf}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-white border border-gray-700 transition-colors"
              >
                <Printer size={14} className="text-indigo-400" />
                <span>Print / Export PDF</span>
              </button>

              <button
                onClick={handleCopyJson}
                disabled={!canExportSgr028}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-white border border-gray-700 transition-colors"
              >
                {copiedJson ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                <span>{copiedJson ? 'Copied Machine JSON' : 'Copy JSON'}</span>
              </button>

              <button
                onClick={handleDownloadJson}
                disabled={!canExportSgr028}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-white border border-gray-700 transition-colors"
              >
                {downloadedJson ? <Check size={14} className="text-emerald-400" /> : <Download size={14} className="text-cyan-400" />}
                <span>{downloadedJson ? 'JSON Downloaded ✓' : 'Download JSON'}</span>
              </button>

              <button
                type="button"
                data-testid="toolbar-oscal123-export-btn"
                onClick={handleQuickOscal123Export}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-700/30 hover:bg-cyan-600/40 text-cyan-200 border border-cyan-500/45 transition-colors font-bold"
              >
                <ShieldCheck size={14} className="text-cyan-300" />
                <span>Export OSCAL 1.2.3</span>
              </button>

              <button
                onClick={handleGenerateArchive}
                disabled={isArchiving}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 transition-colors font-bold"
              >
                {isArchiving ? <RotateCcw size={14} className="animate-spin" /> : <Lock size={14} />}
                <span>{archiveSuccess ? 'Archive Sealed ✓' : 'Seal WORM Archive'}</span>
              </button>

              <button
                onClick={handleSimulateTransmission}
                disabled={isTransmitting}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors font-bold shadow-lg shadow-indigo-600/20"
              >
                {isTransmitting ? <RotateCcw size={14} className="animate-spin" /> : <Send size={14} />}
                <span>{transmissionSuccess ? 'Dispatched to College ✓' : 'Dispatch to Supervisory College'}</span>
              </button>
            </div>
          </div>

          {(downloadedJson || copiedJson || downloadedXml || copiedXml || archiveSuccess || transmissionSuccess) && (
            <div
              role="status"
              data-testid="submission-action-status"
              className="p-3 rounded-xl bg-emerald-950/35 border border-emerald-500/40 text-emerald-200 text-xs font-mono flex items-center justify-between gap-2 no-print"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                <span>
                  {downloadedJson
                    ? `Submission Dossier JSON Downloaded (${filingRef}-SGR028-signed.json)`
                    : copiedJson
                    ? `Submission Dossier JSON Copied to Clipboard (${filingRef}-SGR028)`
                    : downloadedXml
                    ? `Signed XML Package Downloaded (${filingRef}-SGR028-package.xml)`
                    : copiedXml
                    ? `Signed XML Package Copied to Clipboard (${filingRef}-SGR028.xml)`
                    : archiveSuccess
                    ? `WORM Merkle-DAG Archive Sealed (${filingRef})`
                    : `PQC Bundled Dispatch Confirmed (${dispatchReceipt?.dispatchId ?? filingRef})`}
                </span>
              </div>
              <span className="text-[10px] text-emerald-300/80 uppercase">SGR-028 Confirmed</span>
            </div>
          )}

          {/* XML Submission Package Assembly & PQC Bundled Dispatch Console */}
          <XmlBundledDispatchPanel
            selectedDocumentIds={selectedDocumentIds}
            onToggleDocument={toggleDocumentId}
            onSelectAllDocuments={handleSelectAllDocuments}
            xmlPackage={liveXmlPackage}
            dispatchReceipt={dispatchReceipt}
            isDispatching={isTransmitting}
            onTriggerBundledDispatch={handleSimulateTransmission}
            onDownloadXml={handleDownloadXml}
            onCopyXml={handleCopyXml}
            copiedXml={copiedXml}
            downloadedXml={downloadedXml}
            focusDispatch={currentStep === 4}
          />

          {/* Interactive SGR-028 Artefact, Merkle & Proof Selector */}
          <Sgr028ArtifactSelector
            selectedOscalIds={selectedOscalIds}
            selectedMerkleIds={selectedMerkleIds}
            selectedProofIds={selectedProofIds}
            pqcAlgorithm={pqcAlgorithm}
            onToggleOscal={(id) => toggleArtifactId(setSelectedOscalIds, id)}
            onToggleMerkle={(id) => toggleArtifactId(setSelectedMerkleIds, id)}
            onToggleProof={(id) => toggleArtifactId(setSelectedProofIds, id)}
            onSelectAllCategory={handleSelectAllArtifactCategory}
            onChangeAlgorithm={setPqcAlgorithm}
            filingPreview={liveSgr028Filing}
            onDownloadSignedFiling={handleDownloadJson}
            downloadedJson={downloadedJson}
          />

          {/* OSCAL 1.2.3 Automated Cryptographic Compliance Dossier Exporter */}
          <Oscal123AutomatedExporter
            filingRef={filingRef}
            evaluationWindow={evalWindow}
            phase={state.phase}
            role={state.role}
            signerName={activePersona?.delegateName ?? 'Supervisory Delegate'}
            institutionCode={activePersona?.institutionCode}
            defaultAlgorithm={pqcAlgorithm}
            riskIndices={liveRiskIndices.length > 0 ? liveRiskIndices : RISK_INDICES_DATA}
            controlDomains={CONTROL_DOMAINS}
            oscal123Report={oscal123Report}
            onExported={(filename, alg) => {
              triggerExportToast('OSCAL 1.2.3 Cryptographic Dossier', 'OSCAL', filename);
              pushNotification({
                title: 'OSCAL 1.2.3 Dossier Downloaded',
                message: `Downloaded ${filename} sealed with ${alg}.`,
                severity: 'SUCCESS',
                source: 'SUBMISSION_PACKAGE',
                citation: 'NIST OSCAL 1.2.3 & FIPS 204/205',
              });
            }}
          />

          {/* Export to Regulatory Format Utility (JSON-LD & PDF-Ready) */}
          <RegulatoryFormatExporter
            filingRef={filingRef}
            packageType={packageType}
            targetAudience={targetAudience}
            evaluationWindow={evalWindow}
            phase={state.phase}
            role={state.role}
            signerName={activePersona?.delegateName ?? 'Supervisory Delegate'}
            institutionCode={activePersona?.institutionCode}
            pqcAlgorithm={pqcAlgorithm}
            riskIndices={liveRiskIndices.length > 0 ? liveRiskIndices : RISK_INDICES_DATA}
            controlDomains={CONTROL_DOMAINS}
            selectedDocumentIds={selectedDocumentIds}
            includedSections={includedSections}
            onExportSuccess={(title, format, filename) => {
              triggerExportToast(title, format, filename);
              pushNotification({
                title: `${title} Generated`,
                message: `Converted current GIEN dossier (${filingRef}) into ${format} regulatory format (${filename}).`,
                severity: 'SUCCESS',
                source: 'SUBMISSION_PACKAGE',
                metricKey: filingRef,
              });
            }}
          />

          {/* Configurable Digital PDF Watermark Controls */}
          <div className="p-4 bg-gray-900/90 border border-indigo-500/30 rounded-xl space-y-3 no-print font-mono text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800 pb-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-indigo-400" />
                <span className="font-bold text-white font-sans text-sm">
                  Digital PDF Watermark Overlay
                </span>
                <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[10px]">
                  {ROLES_CONFIG[state.role].shortLabel} • {CLEARANCE_LABELS[activeWatermark.clearanceLevel]}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setWatermarkEnabled((prev) => !prev)}
                aria-pressed={watermarkEnabled}
                className={`px-3 py-1 rounded-lg font-bold border transition-colors ${
                  watermarkEnabled
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-gray-800 text-gray-400 border-gray-700'
                }`}
              >
                {watermarkEnabled ? 'Watermark: ENABLED' : 'Watermark: DISABLED'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label htmlFor="watermark-style-select" className="text-gray-400 block mb-1">
                  Overlay Pattern
                </label>
                <select
                  id="watermark-style-select"
                  value={watermarkStyle}
                  onChange={(e) => setWatermarkStyle(e.target.value as 'DIAGONAL_STAMP' | 'TILED_GRID')}
                  className="w-full bg-black border border-gray-700 rounded-lg px-2.5 py-1.5 text-white"
                >
                  <option value="DIAGONAL_STAMP">Diagonal Seal Stamp</option>
                  <option value="TILED_GRID">Tiled Security Grid (8x)</option>
                </select>
              </div>

              <div>
                <label htmlFor="watermark-opacity-range" className="text-gray-400 block mb-1">
                  Watermark Opacity ({Math.round(watermarkOpacity * 100)}%)
                </label>
                <input
                  id="watermark-opacity-range"
                  type="range"
                  min={0.08}
                  max={0.4}
                  step={0.02}
                  value={watermarkOpacity}
                  onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                  className="w-full accent-indigo-500 mt-1"
                />
              </div>

              <div>
                <label htmlFor="watermark-custom-tag" className="text-gray-400 block mb-1">
                  Custom Stamp Annotation
                </label>
                <input
                  id="watermark-custom-tag"
                  type="text"
                  value={watermarkCustomTag}
                  onChange={(e) => setWatermarkCustomTag(e.target.value)}
                  placeholder="PROTOCOL SGR-028 // OFFICIAL"
                  className="w-full bg-black border border-gray-700 rounded-lg px-2.5 py-1.5 text-white"
                />
              </div>
            </div>
          </div>

          {/* Assembled Regulator Document Preview (Styled with <title>, <abstract>, and <content> tags) */}
          <div className="print-container space-y-6">
            <TaggedDocument
              title={`DAILY SUPERVISORY BRIEF & TECHNICAL DOSSIER // FILING: ${filingRef}`}
              abstract={`Official certified regulatory dispatch for the Sentinel/GIEN v2.4 AI governance platform and GIEN planetary governance mesh, evaluating the 24-hour window ending 09:00 UTC (${evalWindow}). Synthesizes systemic risk telemetry, GIEN-ZTAI-02 remediation, StaR-MoE routing, zkML pipelines, NIST FIPS 203/204/205 PQC WORM-DAG proofs, RTEE attestation, Digital Twin Panels 13–15, OSCAL 1.1.2 / OPA-Rego coverage, CFE-1.0 TLA+ invariants, "Navigating the Landscape of AI Safety and Global Governance", and the Omni-Sentinel 2026–2035 AGI/ASI containment roadmap.`}
              filingRef={filingRef}
              classification={`OFFICIAL SUPERVISORY COLLEGE DISPATCH // TARGET: ${targetAudience}`}
              watermark={activeWatermark}
              content={
                <div className="space-y-6 text-xs font-sans text-gray-300">
                  {/* Explicit Simulation vs Verified Artifact Notice */}
                  <div className="p-3 rounded-lg bg-amber-950/25 border border-amber-500/40 text-amber-200 font-mono text-[11px] flex items-start gap-2">
                    <AlertTriangle size={14} className="text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="uppercase tracking-wider">Simulated Placeholder Metrics Notice:</strong>{' '}
                      Telemetry indices, model-cluster counts, proof volumes, and operational metrics in this dossier are deterministically generated synthetic simulation placeholders (PRNG seeded, zero non-deterministic jitter) structured over the verified GIEN control schema &amp; EU regulatory crosswalk.
                    </div>
                  </div>

                  {/* Section 1: Executive Posture & 24h Synthesis */}
                  {includedSections.execSummary && (
                    <div className="space-y-2">
                      <h3 className="font-mono font-bold text-white text-sm border-b border-gray-800 pb-1 flex items-center justify-between">
                        <span>1. Executive Posture &amp; 24-Hour Evaluation Summary (Ending 09:00 UTC)</span>
                        <StatusBadge status="NOMINAL" size="xs" />
                      </h3>
                      <p className="leading-relaxed">
                        Across the 24-hour window ending <strong className="text-white">09:00 UTC</strong>, overall systemic risk remains contained at{' '}
                        <RiskIndexLabel indexKey="S_sys" className="text-white font-bold tabular-nums">
                          S_sys = {(liveRiskIndices.find(i => i.id === 's_sys')?.value ?? 0.242).toFixed(3)}
                        </RiskIndexLabel>{' '}
                        (statutory ceiling 0.350), while{' '}
                        <RiskIndexLabel indexKey="p(doom)" className="text-white font-bold">p(doom)</RiskIndexLabel> holds at{' '}
                        <strong className="text-emerald-400 tabular-nums">{(liveRiskIndices.find(i => i.id === 'p_doom')?.value ?? 0.00072).toFixed(5)}</strong> and{' '}
                        <RiskIndexLabel indexKey="p(doom)_kernel" className="text-white font-bold">p(doom)_kernel</RiskIndexLabel> at{' '}
                        <strong className="text-emerald-400 tabular-nums">{(liveRiskIndices.find(i => i.id === 'p_doom_kernel')?.value ?? 0.000041).toFixed(6)}</strong>.
                        Cross-jurisdictional compliance across 20 global and treaty frameworks averages <strong className="text-emerald-400">92.4%</strong> with zero CFE-1.0 invariant violations.
                      </p>
                      <div className="p-3 rounded-lg bg-gray-900/70 border border-gray-800 text-[11px] space-y-1">
                        <div className="font-mono font-bold text-indigo-300 flex items-center gap-1.5">
                          <Sparkles size={13} />
                          Strategic Brief: &ldquo;Navigating the Landscape of AI Safety and Global Governance&rdquo; &amp; Omni-Sentinel 2026–2035 Roadmap
                        </div>
                        <p className="text-gray-400 leading-relaxed">
                          Harmonizes sovereign treaty mandates with executable OPA-Rego / OSCAL 1.1.2 control gates across the 2026–2035 Omni-Sentinel enterprise AGI/ASI containment horizon: hardware-rooted RTEE attestations (2026), sub-millisecond MoE entropy circuit breakers (2028), and mandatory zkML proof finality (2031–2035).
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Section 2: Complete 12 Systemic Risk Indices */}
                  {includedSections.riskIndices && (
                    <div className="space-y-2">
                      <h3 className="font-mono font-bold text-white text-sm border-b border-gray-800 pb-1">
                        2. Systemic-Risk Telemetry &amp; OSCAL Diffs (12 Indices)
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 font-mono text-[11px]">
                        {(liveRiskIndices.length > 0 ? liveRiskIndices : RISK_INDICES_DATA).map((idx) => (
                          <div key={idx.id} className="p-2 rounded bg-black/70 border border-gray-800 flex flex-col gap-0.5">
                            <div className="flex items-center justify-between">
                              <RiskIndexLabel indexKey={idx.symbol} className="text-indigo-300 font-bold">
                                {idx.symbol}
                              </RiskIndexLabel>
                              <StatusBadge status={idx.status} size="xs" />
                            </div>
                            <div className="text-white font-bold tabular-nums">
                              {idx.value < 0.01 ? idx.value.toFixed(6) : idx.value.toFixed(3)}
                            </div>
                            <div className="text-[9px] text-gray-500 tabular-nums">
                              Limit: {idx.threshold < 0.01 ? idx.threshold.toFixed(6) : idx.threshold.toFixed(3)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Section 3: Control Domains 01-10, StaR-MoE, zkML & OSCAL/OPA (EU Core Priority Set) */}
                  {(includedSections.complianceMatrix || includedSections.oscalResults) && (
                    <div className="space-y-2">
                      <h3 className="font-mono font-bold text-white text-sm border-b border-gray-800 pb-1">
                        3. GIEN Control Domains (CD-01–CD-10), StaR-MoE Stability, zkML Pipeline &amp; EU Core Priority Set
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
                        {CONTROL_DOMAINS.map((dom) => (
                          <div key={dom.id} className="p-2 rounded bg-gray-900/60 border border-gray-800 flex items-center justify-between gap-2">
                            <span className="text-gray-200 truncate">{dom.code}: {dom.name}</span>
                            <span className="text-indigo-300 font-bold shrink-0 tabular-nums">{dom.score}%</span>
                          </div>
                        ))}
                      </div>
                      <p className="leading-relaxed text-gray-400">
                        <strong className="text-white">Core EU Priority Set (EU AI Act Reg. (EU) 2024/1689, DORA Reg. (EU) 2022/2554, GDPR Art. 22 &amp; 35, NIS2):</strong>{' '}
                        OSCAL 1.1.2 SSP and assessment-results{' '}
                        <RiskIndexLabel indexKey="Δ_OSCAL" className="text-indigo-300 font-mono">Δ_OSCAL</RiskIndexLabel>{' '}
                        variance stands at <strong className="text-emerald-400 tabular-nums">0.012</strong> across EU AI Act (90.5%), DORA (88.6%), GDPR (93.8%), NIS2 (92.3%), NIST AI RMF, Basel IV, SGR-028, and CFE-1.0.
                      </p>
                      <p className="leading-relaxed text-gray-400">
                        <strong className="text-white">StaR-MoE &amp; zkML Pipeline:</strong> Mixture-of-Experts routing dispersion remained stable (-3 bps variance). 142,850 zk-SNARK / STARK / SnarkPack proofs generated at 142 ms mean latency (99.998% liveness); demographic parity, equalized odds, and counterfactual fairness circuits certified COMPLIANT; vkFMv2→vkFMv3 key rotation at 88.4%.
                      </p>
                    </div>
                  )}

                  {/* Section 4: Vulnerability Remediation & RTEE / K8s Zero-Trust */}
                  {includedSections.ztaiRemediation && (
                    <div className="space-y-2">
                      <h3 className="font-mono font-bold text-white text-sm border-b border-gray-800 pb-1">
                        4. GIEN-ZTAI-02 Remediation, RTEE/TEE/TPM Attestation &amp; K8s/GitOps Posture
                      </h3>
                      <p className="leading-relaxed">
                        Microcode isolation remediation for <strong className="text-white">GIEN-ZTAI-02</strong> reached{' '}
                        <strong className="text-emerald-400">94% fleet coverage</strong> (962 of 1,024 RTEE clusters across Intel TDX, AMD SEV-SNP, NVIDIA H100 Confidential, Infineon OPTIGA TPM 2.0, and KubeVirt vTPM 2.0). Final Lunar L-04 radiation-hardened RISC-V TEE validation concludes at 14:00 UTC under Kubernetes/GitOps immutable zero-trust admission gates.
                      </p>
                    </div>
                  )}

                  {/* Section 5: Autonomous Agent Drift & Panels 13-15 */}
                  {(includedSections.agentDrift || includedSections.digitalTwinPanels) && (
                    <div className="space-y-2">
                      <h3 className="font-mono font-bold text-white text-sm border-b border-gray-800 pb-1">
                        5. Autonomous Supervisory Agents (ASA-01–12) &amp; Digital Twin Panels 13–15
                      </h3>
                      <p className="leading-relaxed">
                        12 Autonomous Supervisory Agents remain actively governed; ASA-09 (0.046) and ASA-12 (0.048) triggered automated sandboxing near the 0.050{' '}
                        <RiskIndexLabel indexKey="Δ_drift" className="text-amber-300 font-mono">Δ_drift</RiskIndexLabel>{' '}
                        ceiling. Deterministic counterfactual stress replays verified across all 3 Digital Twin panels:
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 font-mono text-[11px]">
                        {DIGITAL_TWIN_PANELS.map((p) => (
                          <div key={p.id} className="p-2.5 rounded bg-black/70 border border-gray-800 space-y-1">
                            <div className="text-indigo-300 font-bold">Panel {p.panelNumber}: {p.title}</div>
                            <div className="text-gray-400 text-[10px]">Peak S_sys: {p.peakS_sys} • {p.recoveryHorizon}</div>
                            <div className="text-emerald-400 text-[10px]">{p.determinismStatus}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Section 6: Constitutional Invariants */}
                  {includedSections.constitutionalInvariants && (
                    <div className="space-y-2">
                      <h3 className="font-mono font-bold text-white text-sm border-b border-gray-800 pb-1">
                        6. CFE-1.0 Constitutional Invariants (CI-001 through CI-024)
                      </h3>
                      <p className="leading-relaxed">
                        Apalache v0.44.1 / TLC formal model verification confirms <strong className="text-emerald-400">24/24 invariants PROVED (0 counterexamples)</strong>, enforcing Sovereignty Preservation (&ge;67% quorum), Cryptographic Continuity, Agent Containment, Systemic Risk Ceilings, and Interstellar Continuity across both 2026–2035 and 2035–2100+ epochs.
                      </p>
                    </div>
                  )}

                  {/* Section 7: Cryptographic & Merkle Seal Block */}
                  {(includedSections.cryptoIntegrity || includedSections.corpusManifest) && (
                    <div className="space-y-2 font-mono">
                      <h3 className="font-mono font-bold text-white text-sm border-b border-gray-800 pb-1">
                        7. Post-Quantum WORM Merkle-DAG Ledger (NIST FIPS 203/204/205)
                      </h3>
                      <div className="p-3 bg-black rounded border border-gray-800 text-[11px] space-y-1 text-gray-400">
                        <div>Merkle Root: <span className="text-emerald-400">0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a</span></div>
                        <div>PQC Algorithms: <span className="text-indigo-400">{PQC_ALGORITHM_SUITE.slice(0, 4).map(a => `${a.algorithm} (${a.standard})`).join(' • ')}</span></div>
                        <div>Block Number: <span className="text-white">#1,849,204</span> | Consensus Quorum: <span className="text-cyan-400">100% Signed</span></div>
                        <div>Signatory Authority: <span className="text-white">Supervisory College Dispatcher Omega-1</span></div>
                      </div>
                    </div>
                  )}

                  {/* Section 8: Infinity Pillars & Long-Horizon Phase Transitions */}
                  {(includedSections.infinityPillars || includedSections.eternalCorpus) && (
                    <div className="space-y-2">
                      <h3 className="font-mono font-bold text-white text-sm border-b border-gray-800 pb-1">
                        8. Phase VI-δ → Ω-GAR 2081–2100+ Roadmap, Infinity Pillars &amp; Eternal Corpus
                      </h3>
                      <p className="leading-relaxed text-gray-300">
                        Active Phase: <strong className="text-indigo-300">{state.phase}</strong> ({GOVERNANCE_PHASES[0].epoch}). Infinity Pillars I–III &amp; V active (readiness 91–100%); Pillars IV, VI, VII initializing toward Phases VII–XIII and the 2081–2100+ Ω-GAR Dissolution Arc &amp; GIEN-UNIFIED-CODEX-OMEGA Eternal Corpus Beacon handoff ({INFINITY_PILLARS.length} pillars tracked).
                      </p>
                    </div>
                  )}

                  {/* Section 9: Smart Contracts, Continuous Assurance Traces, ZK Voting & Treaty Readiness */}
                  <div className="space-y-2">
                    <h3 className="font-mono font-bold text-white text-sm border-b border-gray-800 pb-1">
                      9. Smart Contracts, Continuous Assurance Traces, Zero-Knowledge Voting &amp; Treaty Readiness
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 font-mono text-[11px]">
                      <div className="p-2.5 rounded bg-gray-900/70 border border-gray-800 space-y-1">
                        <div className="text-cyan-300 font-bold">On-Chain Supervisory Contracts</div>
                        <p className="font-sans text-gray-300 leading-relaxed">
                          <strong className="text-white">Transcript Registry Contract</strong> (immutable SHA3-512 session commitments) &amp;{' '}
                          <strong className="text-white">Intervention Proof Verifier Contract</strong> (verifies Halo2/SnarkPack proofs prior to cross-cluster circuit-breaker state transitions).
                        </p>
                      </div>
                      <div className="p-2.5 rounded bg-gray-900/70 border border-gray-800 space-y-1">
                        <div className="text-emerald-300 font-bold">Continuous Assurance &amp; ZK Voting</div>
                        <p className="font-sans text-gray-300 leading-relaxed">
                          24/7 continuous assurance lifecycle traces bound to <strong className="text-white">Zero-Knowledge Voting Protocols</strong> for multi-jurisdictional Supervisory College quorum overrides (&ge;67% threshold) without leaking sealed sovereign weight parameters.
                        </p>
                      </div>
                    </div>
                    <p className="text-gray-400 leading-relaxed">
                      <strong className="text-white">Treaty Audit Readiness &amp; Horizon Architecture:</strong>{' '}
                      2026–2035 prioritizes deterministic CI trust backbones, EU AI Act / DORA continuous OPA-Rego enforcement, and RTEE silicon quorum pinning; 2035–2100+ enforces successor epoch codex ratifications, relativistic delay-tolerant quorum finalization, and autonomous Ω-GAR dissolution sunset proofs.
                    </p>
                  </div>

                  {/* Section 10: 24-Hour GIEN/Sentinel Deployment, GitHub Repo & App Quality Update */}
                  <div className="space-y-2">
                    <h3 className="font-mono font-bold text-white text-sm border-b border-gray-800 pb-1">
                      10. 24-Hour GIEN / Sentinel Deployment (Vercel), GitHub Repository, App Quality &amp; Governance Update (Ending 09:00 UTC)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                      <div className="p-2.5 rounded bg-black/70 border border-gray-800 space-y-1">
                        <div className="text-indigo-300 font-bold">Vercel Deployment &amp; Runtime</div>
                        <div className="text-gray-300">Route bundle &amp; static SPA build verified; edge headers &amp; zero runtime error boundary trips across 11 supervisory routes.</div>
                      </div>
                      <div className="p-2.5 rounded bg-black/70 border border-gray-800 space-y-1">
                        <div className="text-cyan-300 font-bold">GitHub CI Trust Backbone</div>
                        <div className="text-gray-300">Deterministic PRNG audit (`lint:trust`), OSCAL 1.1.2 YAML crosswalk verification (`validate:crosswalk`), and SHA-256 artifact digest (`verify:repro`).</div>
                      </div>
                      <div className="p-2.5 rounded bg-black/70 border border-gray-800 space-y-1">
                        <div className="text-emerald-300 font-bold">Application Quality &amp; Governance</div>
                        <div className="text-gray-300">Interactive OPA-Rego cell drawer, header PDF dossier export, 12-axis Risk Constellation radar, and EU AI Act / DORA hover tooltips active.</div>
                      </div>
                    </div>
                  </div>

                  {/* Section 11: Prioritized Owner-Assigned EU AI Act + DORA Compliance & Trust Rollout Plan */}
                  <div className="space-y-2">
                    <h3 className="font-mono font-bold text-white text-sm border-b border-gray-800 pb-1">
                      11. Prioritized Owner-Assigned EU AI Act + DORA Compliance &amp; Trust Backbone Rollout Plan
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left font-mono text-[11px] border-collapse">
                        <thead>
                          <tr className="border-b border-gray-800 text-gray-400">
                            <th className="py-1.5 pr-3">Priority / Quarter</th>
                            <th className="py-1.5 pr-3">Owner</th>
                            <th className="py-1.5 pr-3">Lever &amp; Statutory Control</th>
                            <th className="py-1.5">Verification Gate</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800/70 text-gray-300">
                          <tr>
                            <td className="py-1.5 pr-3 text-red-300 font-bold">P0 / Q1</td>
                            <td className="py-1.5 pr-3">SecOps Dir. (M. Thorne)</td>
                            <td className="py-1.5 pr-3 font-sans">Close GIEN-ZTAI-02 remaining 6% Lunar L-04 RTEE nodes (DORA Art. 9 &amp; 25)</td>
                            <td className="py-1.5 text-emerald-400">OPA-Rego rtee_attestation == true</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 pr-3 text-amber-300 font-bold">P1 / Q1</td>
                            <td className="py-1.5 pr-3">Treaty Counsel (S. Sterling)</td>
                            <td className="py-1.5 pr-3 font-sans">Eliminate 2 DORA non-compliant &amp; 4 EU AI Act partial controls via v2.4.0 bundle pin</td>
                            <td className="py-1.5 text-cyan-300">Δ_OSCAL &lt; 0.010 verified</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 pr-3 text-indigo-300 font-bold">P2 / Q2</td>
                            <td className="py-1.5 pr-3">Chief Crypto (H. Vane)</td>
                            <td className="py-1.5 pr-3 font-sans">Complete vkFMv2→vkFMv3 rotation &amp; SLH-DSA-SHA2-128s cold-vault archival sync</td>
                            <td className="py-1.5 text-emerald-400">FIPS 204/205 CI verify:repro</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px] font-mono pt-1">
                      <div className="p-2.5 rounded bg-black/60 border border-gray-800 space-y-1">
                        <div className="text-cyan-300 font-bold">Authoritative EU Official Portal Source Validation</div>
                        <p className="font-sans text-gray-300 leading-relaxed">
                          Primary legal texts cross-referenced against{' '}
                          <a href="https://eur-lex.europa.eu/eli/reg/2024/1689/oj" target="_blank" rel="noreferrer" className="text-indigo-300 underline">
                            EUR-Lex Regulation (EU) 2024/1689 (EU AI Act)
                          </a>{' '}
                          and{' '}
                          <a href="https://eur-lex.europa.eu/eli/reg/2022/2554/oj" target="_blank" rel="noreferrer" className="text-indigo-300 underline">
                            EUR-Lex Regulation (EU) 2022/2554 (DORA)
                          </a>
                          , European AI Office bulletins, and ESAs (EBA / ESMA / EIOPA) Technical Standards.
                        </p>
                      </div>
                      <div className="p-2.5 rounded bg-black/60 border border-gray-800 space-y-1">
                        <div className="text-amber-300 font-bold">Repository Gap Analysis &amp; Concrete CI/CD Gates</div>
                        <p className="font-sans text-gray-300 leading-relaxed">
                          Remediation prioritizes (1) zero non-deterministic jitter enforcement via <code className="text-cyan-300">npm run lint:trust</code>, (2) schema-pinned OSCAL 1.1.2 YAML mapping (<code className="text-cyan-300">npm run validate:crosswalk</code>), (3) deterministic artifact verification (<code className="text-cyan-300">npm run verify:repro</code>), and (4) GitHub Actions OPA-Rego policy gates before production release.
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-indigo-950/35 border border-indigo-500/40 text-center font-mono text-indigo-200 font-bold tracking-wide">
                      &ldquo;One decision. One quarter. One lever. Guard the Invariants. Honor the Quorum. Transmit the Proof. The future is verifiable. Let&apos;s get to work&rdquo;
                    </div>
                  </div>
                </div>
              }
            />
          </div>

          {/* 6-Stage Transmission Protocol Display */}
          <div className="bg-gray-950 border border-gray-800 rounded-xl p-5 space-y-4 font-mono text-xs no-print">
            <h3 className="text-sm font-bold text-white font-sans flex items-center gap-2">
              <Send size={16} className="text-indigo-400" />
              Bundled Dispatch Transmission Protocol Workflow (Filing {filingRef})
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { step: 1, name: 'Package Assembly & Merkle Root Hash', status: 'COMPLETED' },
                { step: 2, name: 'PQC Signature Application (ML-DSA-65)', status: 'COMPLETED' },
                { step: 3, name: 'Quantum Encryption (CRYSTALS-Kyber KEM)', status: 'COMPLETED' },
                { step: 4, name: 'Supervisory College Secure Endpoint Tx', status: transmissionSuccess ? 'COMPLETED' : 'READY' },
                { step: 5, name: 'College Receipt & Merkle Validation', status: transmissionSuccess ? 'COMPLETED' : 'PENDING' },
                { step: 6, name: 'Archive Seal & WORM DAG Anchoring', status: archiveSuccess ? 'COMPLETED' : 'STANDBY' },
              ].map(st => (
                <div key={st.step} className="p-3 bg-gray-900 border border-gray-800 rounded-lg space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-indigo-400 font-bold">Stage 0{st.step}</span>
                    <StatusBadge status={st.status} size="xs" />
                  </div>
                  <div className="text-gray-300 font-sans text-xs">{st.name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )}

  {/* AUDIT LOG TAB WORKFLOW */}
  {activeTab === 'AUDIT_LOG' && (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-gray-400 font-mono text-xs">
            <span>TOTAL WORM EVENTS</span>
            <Database size={14} className="text-indigo-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">2,842</div>
          <div className="text-[11px] text-gray-500 font-mono">100% Immutable Append-Only</div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-gray-400 font-mono text-xs">
            <span>SYSTEMIC BREACHES</span>
            <AlertTriangle size={14} className="text-red-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-red-400">2 Active</div>
          <div className="text-[11px] text-red-300/80 font-mono">ASA-09 & ASA-12 Containment</div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-gray-400 font-mono text-xs">
            <span>POLICY MUTATIONS</span>
            <FileText size={14} className="text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-cyan-400">14 Commits</div>
          <div className="text-[11px] text-gray-500 font-mono">OPA / Rego Gates Validated</div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-gray-400 font-mono text-xs">
            <span>PQC ATTESTATION</span>
            <Fingerprint size={14} className="text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">100.0%</div>
          <div className="text-[11px] text-emerald-300/80 font-mono">ML-DSA-65 Quorum Verified</div>
        </div>
      </div>

      {/* Filter Bar & Export Actions */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-3 font-mono text-xs">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              value={auditSearchQuery}
              onChange={(e) => setAuditSearchQuery(e.target.value)}
              placeholder="Search audit records by ID, sector, invariant, or finding..."
              className="w-full bg-black border border-gray-800 focus:border-indigo-500 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder:text-gray-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-black border border-gray-800 rounded-lg px-2.5 py-1">
              <Filter size={13} className="text-gray-400" />
              <select
                value={auditCategoryFilter}
                onChange={(e) => setAuditCategoryFilter(e.target.value)}
                className="bg-transparent text-gray-300 text-xs focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Categories</option>
                <option value="SYSTEMIC_BREACH">Systemic Breaches</option>
                <option value="POLICY_CHANGE">Policy Changes</option>
                <option value="INVARIANT_TRIP">Invariant Trips</option>
                <option value="TEE_ALARM">TEE Alarms</option>
                <option value="ZKML_VERIFY">zkML Proofs</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-black border border-gray-800 rounded-lg px-2.5 py-1">
              <select
                value={auditSeverityFilter}
                onChange={(e) => setAuditSeverityFilter(e.target.value)}
                className="bg-transparent text-gray-300 text-xs focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Severities</option>
                <option value="CRITICAL">Critical</option>
                <option value="ELEVATED">Elevated</option>
                <option value="NOMINAL">Nominal</option>
              </select>
            </div>

            <button
              onClick={handleExportSignedCsv}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all shadow-sm shadow-emerald-600/20"
              title="Export complete audit trail as RFC-4180 CSV with PQC signature headers"
            >
              <FileSpreadsheet size={14} />
              <span>{csvExportSuccess ? 'Signed CSV Exported ✓' : 'Export Signed CSV'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1 border-t border-gray-800/80">
          <span className="flex items-center gap-2">
            <span>Showing <strong>{filteredAuditLogs.length}</strong> of {auditLogs.length} verified records</span>
            <span className="text-gray-600">•</span>
            <span>Storage: SEC Rule 17a-4(f) WORM Certified</span>
          </span>
          <span className="text-emerald-400 flex items-center gap-1">
            <CheckCircle2 size={12} />
            ML-DSA-65 Signatures Chained
          </span>
        </div>
      </div>

      {/* Audit Records Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-black/60 border-b border-gray-800 text-gray-400 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Event ID & Timestamp</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Sector / Agent</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Invariant / Statutory Ref</th>
                <th className="py-3 px-4">Description / Finding</th>
                <th className="py-3 px-4">Merkle Leaf (ML-DSA-65)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 text-gray-300">
              {filteredAuditLogs.map(log => (
                <tr 
                  key={log.id} 
                  onClick={() => setSelectedAuditLog(log)}
                  className="hover:bg-gray-850/60 transition-colors cursor-pointer group"
                >
                  <td className="py-3.5 px-4 font-bold text-white whitespace-nowrap">
                    <div className="text-indigo-400">{log.id}</div>
                    <div className="text-[10px] text-gray-500 font-sans">{log.timestampUtc}</div>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      log.category === 'SYSTEMIC_BREACH' 
                        ? 'bg-red-500/15 text-red-300 border-red-500/30'
                        : log.category === 'POLICY_CHANGE'
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                        : log.category === 'INVARIANT_TRIP'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : log.category === 'TEE_ALARM'
                        ? 'bg-orange-500/15 text-orange-300 border-orange-500/30'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    }`}>
                      {log.category.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-gray-200 whitespace-nowrap">
                    {log.sectorOrAgent}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <StatusBadge status={log.severity} size="xs" />
                  </td>
                  <td className="py-3.5 px-4 text-indigo-300 font-sans text-xs whitespace-nowrap">
                    {log.invariantRef}
                  </td>
                  <td className="py-3.5 px-4 max-w-md text-gray-400 font-sans text-xs leading-relaxed">
                    {log.description}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap font-mono text-[10px] text-gray-500 group-hover:text-emerald-400 transition-colors">
                    <div className="truncate w-28" title={log.merkleLeafHash}>
                      {log.merkleLeafHash.slice(0, 10)}...{log.merkleLeafHash.slice(-8)}
                    </div>
                    <div className="text-[9px] text-emerald-500/70">
                      {log.signatoryEnclave}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cryptographic Proof & WORM Manifest Card */}
      <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between text-indigo-400 font-bold border-b border-gray-800 pb-2">
          <span className="flex items-center gap-2">
            <Lock size={15} />
            SEC Rule 17a-4 & DORA Art. 17 Cryptographic WORM Manifest
          </span>
          <span className="text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
            NON-REWRITABLE & NON-ERASABLE
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] text-gray-400">
          <div className="space-y-1">
            <div>Root Merkle DAG: <span className="text-white">0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a</span></div>
            <div>Post-Quantum Algorithm: <span className="text-indigo-300">ML-DSA-65 (NIST FIPS 204)</span></div>
            <div>Chained Audit Blocks: <span className="text-white">86,400 daily epochs</span></div>
          </div>
          <div className="space-y-1">
            <div>Primary Supervisory Ref: <span className="text-white">{filingRef}</span></div>
            <div>Supervisory Enclave: <span className="text-white">RTEE-Silicon-Fabric-SGX3-SEV</span></div>
            <div>Export Formats: <span className="text-emerald-400">RFC-4180 Cryptographically Signed CSV</span></div>
          </div>
        </div>
      </div>
    </div>
  )}

  {/* ========================================================================= */}
  {/* COLD STORAGE 90-DAY ARCHIVE VIEW                                          */}
  {/* ========================================================================= */}
  {activeTab === 'COLD_STORAGE' && (
    <div className="space-y-6">
      {/* Statutory Mandate & Archival Policy Header */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-gray-900 via-gray-900 to-cyan-950/40 border border-cyan-500/30 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shrink-0">
              <Archive size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  Long-Horizon Cold Storage & 90-Day Auto-Archival Vault
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  SEC RULE 17a-4 / DORA ART. 17
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono mt-1 leading-relaxed">
                Supervisory dossiers and systemic risk logs older than 90 days are automatically migrated to optical WORM tape and cryptographic deep freeze. 
                Guarantees sub-second dashboard performance while retaining 10-year immutable audit readiness.
              </p>
            </div>
          </div>

          {/* Sweep & Settings Action Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleRunColdStorageSweep}
              disabled={isSweeping}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-800 text-white font-mono text-xs font-bold transition-all shadow-lg shadow-cyan-600/20"
              title="Execute immediate archival retention sweep for all filings older than 90 days"
            >
              <HardDrive size={15} className={isSweeping ? 'animate-spin' : ''} />
              <span>{isSweeping ? 'Verifying Bit Integrity...' : 'Run Archival Sweep (90+ Days)'}</span>
            </button>
          </div>
        </div>

        {/* Sweep Success Notification */}
        {sweepSuccessMessage && (
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 font-mono text-xs flex items-center gap-2 animate-in fade-in duration-200">
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            <span>{sweepSuccessMessage}</span>
          </div>
        )}

        {/* Policy Configuration Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-gray-800/80 font-mono text-xs">
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800 flex items-center justify-between">
            <div>
              <span className="text-gray-400 block text-[11px]">Auto-Archive Policy:</span>
              <span className="text-white font-bold">{autoArchiveEnabled ? 'Active (Continuous)' : 'Paused'}</span>
            </div>
            <button
              onClick={() => setAutoArchiveEnabled(!autoArchiveEnabled)}
              className={`px-2.5 py-1 rounded text-[11px] font-bold border transition-colors ${
                autoArchiveEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-gray-800 text-gray-400 border-gray-700'
              }`}
            >
              {autoArchiveEnabled ? 'ENABLED' : 'DISABLED'}
            </button>
          </div>

          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800 flex items-center justify-between">
            <div>
              <span className="text-gray-400 block text-[11px]">Retention Threshold:</span>
              <span className="text-cyan-400 font-bold">&gt; {autoArchiveDays} Days Age</span>
            </div>
            <span className="text-[10px] text-gray-500 font-mono">FINRA 4511 Mandate</span>
          </div>

          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800 flex items-center justify-between">
            <div>
              <span className="text-gray-400 block text-[11px]">Storage Media Format:</span>
              <span className="text-indigo-400 font-bold">Optical WORM + ML-DSA-65</span>
            </div>
            <span className="text-emerald-400 text-[10px] flex items-center gap-1">
              <ShieldCheck size={12} /> Sealed
            </span>
          </div>
        </div>
      </div>

      {/* Storage Vault Breakdown KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono text-xs">
        <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-1">
          <span className="text-gray-400 text-[11px] block">Archived Dossiers</span>
          <div className="text-xl font-bold text-white">{coldStorageBundles.length} Volumes</div>
          <div className="text-[10px] text-cyan-400">Total Size: 405.4 MB</div>
        </div>

        <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-1">
          <span className="text-gray-400 text-[11px] block">Oldest Sealed Bundle</span>
          <div className="text-xl font-bold text-amber-300">218 Days</div>
          <div className="text-[10px] text-gray-500">Q1-2026 Filings</div>
        </div>

        <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-1">
          <span className="text-gray-400 text-[11px] block">Bit-Rot Coherence</span>
          <div className="text-xl font-bold text-emerald-400">100.00%</div>
          <div className="text-[10px] text-emerald-500">Zero cryptographic drift</div>
        </div>

        <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-1">
          <span className="text-gray-400 text-[11px] block">PQC Digital Signatures</span>
          <div className="text-xl font-bold text-indigo-400">ML-DSA-65</div>
          <div className="text-[10px] text-gray-500">NIST FIPS 204 Validated</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-gray-900 rounded-xl border border-gray-800 font-mono text-xs">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <Search size={14} className="text-gray-500" />
          <input
            type="text"
            value={coldSearchQuery}
            onChange={(e) => setColdSearchQuery(e.target.value)}
            placeholder="Search by filing ref, media ID, mandate, or Merkle hash..."
            className="w-full bg-black border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter size={14} className="text-gray-500" />
          <select
            value={coldFilterTier}
            onChange={(e) => setColdFilterTier(e.target.value)}
            className="bg-black border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Storage Tiers</option>
            <option value="OPTICAL_WORM_TAPE">Optical WORM Tape</option>
            <option value="GLACIER_DEEP_FREEZE">Glacier Deep Freeze</option>
            <option value="LATTICE_ENCRYPTED_COLD">Lattice-Encrypted Cold</option>
          </select>
        </div>
      </div>

      {/* Archived Bundles Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden font-mono text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-950/80 text-[11px] text-gray-400 uppercase tracking-wider">
                <th className="py-3 px-4">Archive Bundle & Ref</th>
                <th className="py-3 px-4">Age / Sealed Date</th>
                <th className="py-3 px-4">Storage Tier & Media ID</th>
                <th className="py-3 px-4">Size</th>
                <th className="py-3 px-4">Statutory Mandate & Expiry</th>
                <th className="py-3 px-4">Merkle Root & PQC Signature</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {filteredColdBundles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-500 font-sans">
                    No cold storage bundles match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredColdBundles.map(bundle => (
                  <tr key={bundle.id} className="hover:bg-gray-850/50 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-white font-bold">{bundle.id}</div>
                      <div className="text-[11px] text-cyan-400">{bundle.filingRef}</div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                        <Clock size={12} />
                        <span>{bundle.ageDays} Days Old</span>
                      </div>
                      <div className="text-[10px] text-gray-500">{bundle.sealedDateUtc}</div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-gray-950 border border-gray-700 text-gray-300 text-[10px] block w-fit mb-0.5">
                        {bundle.archiveTier.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[10px] text-indigo-400 font-mono">
                        {bundle.storageMediaId}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap text-gray-300">
                      {bundle.sizeMb} MB
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-emerald-400 font-semibold">{bundle.statutoryMandate}</div>
                      <div className="text-[10px] text-gray-500">Exp: {bundle.retentionExpiresUtc}</div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap text-[10px] text-gray-400">
                      <div className="truncate w-36 text-gray-300 font-mono" title={bundle.merkleRootHash}>
                        {bundle.merkleRootHash.slice(0, 12)}...{bundle.merkleRootHash.slice(-8)}
                      </div>
                      <div className="text-cyan-400 flex items-center gap-1">
                        <ShieldCheck size={11} /> {bundle.pqcSignature.slice(0, 24)}...
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleDownloadColdStorageManifest(bundle)}
                        className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-cyan-600 hover:text-white text-gray-300 border border-gray-700 text-[11px] font-bold transition-all inline-flex items-center gap-1.5 shadow"
                        title="Download cryptographically verifiable WORM cold storage attestation manifest"
                      >
                        <Download size={12} />
                        <span>Manifest</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cold Storage Regulatory Attestation Manifest Card */}
      <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between text-cyan-400 font-bold border-b border-gray-800 pb-2">
          <span className="flex items-center gap-2">
            <Lock size={15} />
            SEC Rule 17a-4(f) & DORA Article 17 Cold Storage Compliance Certificate
          </span>
          <span className="text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
            IMMUTABLE ARCHIVAL COLD VAULT
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] text-gray-400">
          <div className="space-y-1">
            <div>Archival Retention Standard: <span className="text-white">Minimum 7–10 Years (Mandatory statutory hold)</span></div>
            <div>Post-Quantum Lattice Signature: <span className="text-cyan-300">ML-DSA-65 (NIST FIPS 204)</span></div>
            <div>Automated Archival Sweep Frequency: <span className="text-white">Daily at 00:00 UTC (90-day horizon)</span></div>
          </div>
          <div className="space-y-1">
            <div>Physical WORM Media: <span className="text-white">High-density optical tape library (Tier-4 Vault)</span></div>
            <div>Zero Bit-Rot Validation: <span className="text-emerald-400">Monthly cryptographic hash tree reconciliation</span></div>
            <div>Jurisdictional Verification: <span className="text-white">SEC, FINRA, BaFin, ECB, PRA, HKMA accredited</span></div>
          </div>
        </div>
      </div>
    </div>
  )}

  {/* WEBHOOK INTEGRATIONS MANAGEMENT TAB */}
  {activeTab === 'WEBHOOKS' && (
    <div className="no-print">
      <WebhookIntegrationTab />
    </div>
  )}

  {/* Selected Audit Log Record Detail Modal */}
  {selectedAuditLog && (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm no-print">
      <div className="bg-gray-900 border border-indigo-500/40 rounded-2xl p-6 max-w-lg w-full space-y-4 font-mono text-xs shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <div className="flex items-center gap-2">
            <Fingerprint size={18} className="text-indigo-400" />
            <span className="text-white font-bold text-sm">WORM Record Detail: {selectedAuditLog.id}</span>
          </div>
          <button 
            onClick={() => setSelectedAuditLog(null)}
            className="text-gray-400 hover:text-white p-1 rounded"
          >
            ✕
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Timestamp:</span>
            <span className="text-white font-semibold">{selectedAuditLog.timestampUtc}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Category:</span>
            <span className="text-indigo-300 font-bold">{selectedAuditLog.category}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Sector / Agent:</span>
            <span className="text-cyan-300 font-bold">{selectedAuditLog.sectorOrAgent}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Severity Level:</span>
            <StatusBadge status={selectedAuditLog.severity} size="xs" />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Invariant Ref:</span>
            <span className="text-emerald-300 font-bold">{selectedAuditLog.invariantRef}</span>
          </div>
          <div className="space-y-1 pt-1 border-t border-gray-800">
            <span className="text-gray-400">Forensic Description:</span>
            <p className="p-2.5 rounded bg-black/60 border border-gray-800 text-gray-200 text-xs font-sans leading-relaxed">
              {selectedAuditLog.description}
            </p>
          </div>
          <div className="space-y-1">
            <span className="text-gray-400">Merkle Leaf Hash (ML-DSA-65):</span>
            <div className="p-2 rounded bg-black border border-gray-800 text-[10px] text-emerald-400 break-all select-all font-mono">
              {selectedAuditLog.merkleLeafHash}
            </div>
          </div>
          <div className="flex justify-between items-center text-[10px] text-gray-500 pt-1">
            <span>Signatory: {selectedAuditLog.signatoryEnclave}</span>
            <span className="text-emerald-400 font-bold">✓ Signed & Sealed</span>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-gray-800">
          <button
            onClick={() => setSelectedAuditLog(null)}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-sans font-bold"
          >
            Close Record
          </button>
        </div>
      </div>
    </div>
  )}

  {/* Transmission Confirmation Modal */}
      {transmissionSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm no-print">
          <div className="bg-gray-900 border border-emerald-500/50 rounded-xl p-6 max-w-md w-full space-y-4 font-mono text-xs shadow-2xl">
            <div className="flex items-center gap-3 text-emerald-400">
              <CheckCircle2 size={24} />
              <h3 className="text-base font-bold text-white font-sans">PQC Bundled Dispatch Confirmed</h3>
            </div>
            <p className="text-gray-300 font-sans leading-relaxed">
              XML bundle <strong className="text-indigo-400">{dispatchReceipt?.packageId || filingRef}</strong> ({dispatchReceipt?.documentCount ?? selectedDocumentIds.length} governance documents) has been transmitted to all {dispatchReceipt?.collegeNodesReached ?? 194} accredited supervisory authorities.
              Merkle receipt root <span className="text-emerald-400">{(dispatchReceipt?.merkleRootSha3 || liveXmlPackage.merkleRootSha3).slice(0, 14)}…</span> was acknowledged.
            </p>
            <div className="p-3 bg-black rounded border border-gray-800 space-y-1 text-[11px] text-gray-400">
              <div>Dispatch ID: <span className="text-white">{dispatchReceipt?.dispatchId || 'TX-SGR028'}</span></div>
              <div>KEM Encapsulation: <span className="text-cyan-300">{dispatchReceipt?.kemAlgorithm || 'ML-KEM-768'} (NIST FIPS 203)</span></div>
              <div>Signature Algorithm: <span className="text-indigo-300">{dispatchReceipt?.signingStandard || pqcAlgorithm}</span></div>
              <div>Receipt Signature: <span className="text-emerald-400 font-bold">VALIDATED</span></div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setTransmissionSuccess(false)}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-bold"
              >
                Acknowledge Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
