import { Role, ClearanceLevel } from '../types/index.ts';

export type Permission = 
  | 'VIEW_STATUTORY_COMPLIANCE'
  | 'VIEW_UNREDACTED_AUDIT_LEDGER'
  | 'EXPORT_SUPERVISORY_PACKAGES'
  | 'VIEW_HARDWARE_TEE_QUOTES'
  | 'VIEW_ZKML_CIRCUIT_PROOFS'
  | 'VIEW_RAW_MODEL_DRIFT_TELEMETRY'
  | 'RUN_OSCAL_COMPLIANCE_SCANNER'
  | 'AUTO_REMEDIATE_DEVIATIONS'
  | 'VIEW_EXECUTIVE_SYSTEMIC_RISK'
  | 'VIEW_FINANCIAL_EXPOSURE_BLN'
  | 'VIEW_CAPITAL_SOLVENCY_BUFFERS'
  | 'VIEW_CONSTITUTIONAL_TLA_PROOFS'
  | 'EXECUTE_SCENARIO_COUNTERFACTUALS'
  | 'TRIGGER_EMERGENCY_CONTAINMENT'
  | 'ARM_KILL_SWITCH';

export interface RoleConfig {
  id: Role;
  name: string;
  shortLabel: string;
  statutoryRole: string;
  description: string;
  badgeClass: string;
  avatarBg: string;
  primaryFocus: string;
  permissions: Permission[];
  allowedRoutes: string[];
}

export const ROLES_CONFIG: Record<Role, RoleConfig> = {
  REGULATOR: {
    id: 'REGULATOR',
    name: 'Supervisory Authority / Lead Regulator',
    shortLabel: 'Regulator',
    statutoryRole: 'Statutory Oversight & Treaty Enforcement',
    description: 'Full unredacted statutory compliance, legal citation verification (EU AI Act, Basel III/IV, GDPR), supervisory college packet generation, and statutory threshold oversight.',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    avatarBg: 'from-amber-600 to-yellow-500',
    primaryFocus: 'Statutory Compliance & Legal Accountability',
    allowedRoutes: [
      '/',
      '/dashboard',
      '/risk-indices',
      '/compliance',
      '/compliance-scanner',
      '/governance-stacks',
      '/cryptographic-integrity',
      '/digital-twin',
      '/scenario-planner',
      '/constitutional',
      '/submission-packages',
      '/long-horizon',
      '/audit-logs',
      '/governance-game',
    ],
    permissions: [
      'VIEW_STATUTORY_COMPLIANCE',
      'VIEW_UNREDACTED_AUDIT_LEDGER',
      'EXPORT_SUPERVISORY_PACKAGES',
      'RUN_OSCAL_COMPLIANCE_SCANNER',
      'VIEW_EXECUTIVE_SYSTEMIC_RISK',
      'VIEW_CAPITAL_SOLVENCY_BUFFERS',
      'VIEW_CONSTITUTIONAL_TLA_PROOFS',
      'EXECUTE_SCENARIO_COUNTERFACTUALS',
      'ARM_KILL_SWITCH',
      'TRIGGER_EMERGENCY_CONTAINMENT',
    ]
  },
  ENGINEER: {
    id: 'ENGINEER',
    name: 'Governance Engineer',
    shortLabel: 'Engineer',
    statutoryRole: 'Zero-Trust Enclave & Runtime Integrity',
    description: 'Hardware root of trust verification (AMD SEV-SNP, Intel TDX), zkML proof verification pipelines, OPA/Rego automated diffs, and low-level agent drift containment.',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    avatarBg: 'from-emerald-600 to-teal-500',
    primaryFocus: 'Cryptographic & Hardware Enclave Verification',
    allowedRoutes: [
      '/',
      '/dashboard',
      '/risk-indices',
      '/compliance',
      '/compliance-scanner',
      '/governance-stacks',
      '/cryptographic-integrity',
      '/digital-twin',
      '/constitutional',
      '/audit-logs',
      '/governance-game',
    ],
    permissions: [
      'VIEW_HARDWARE_TEE_QUOTES',
      'VIEW_ZKML_CIRCUIT_PROOFS',
      'VIEW_RAW_MODEL_DRIFT_TELEMETRY',
      'RUN_OSCAL_COMPLIANCE_SCANNER',
      'AUTO_REMEDIATE_DEVIATIONS',
      'VIEW_STATUTORY_COMPLIANCE',
      'VIEW_CONSTITUTIONAL_TLA_PROOFS',
      'ARM_KILL_SWITCH',
      'TRIGGER_EMERGENCY_CONTAINMENT',
    ]
  },
  EXECUTIVE: {
    id: 'EXECUTIVE',
    name: 'Executive Leadership',
    shortLabel: 'Executive',
    statutoryRole: 'Enterprise Solvency & Macro-Prudential Risk',
    description: 'Aggregated macro systemic risk indices (S_sys, G-SRI), interbank synthetic clearing exposures ($2.84T), capital add-ons, and high-level college briefing dossiers.',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
    avatarBg: 'from-indigo-600 to-purple-500',
    primaryFocus: 'Enterprise Solvency & Board Risk Governance',
    allowedRoutes: [
      '/',
      '/dashboard',
      '/risk-indices',
      '/compliance',
      '/scenario-planner',
      '/submission-packages',
      '/audit-logs',
      '/governance-game',
    ],
    permissions: [
      'VIEW_EXECUTIVE_SYSTEMIC_RISK',
      'VIEW_FINANCIAL_EXPOSURE_BLN',
      'VIEW_CAPITAL_SOLVENCY_BUFFERS',
      'EXPORT_SUPERVISORY_PACKAGES',
      'VIEW_STATUTORY_COMPLIANCE',
      'EXECUTE_SCENARIO_COUNTERFACTUALS',
      'ARM_KILL_SWITCH',
    ]
  },
  RESEARCHER: {
    id: 'RESEARCHER',
    name: 'Educational Stakeholder',
    shortLabel: 'Education / Research',
    statutoryRole: 'Educational AI Governance & Formal Invariant Research',
    description: 'Curriculum-grade architectural walkthroughs, TLA+ invariants CI-001–024, Apalache model checks, interactive scenario simulations, and public safety scrutiny.',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
    avatarBg: 'from-purple-600 to-pink-500',
    primaryFocus: 'Educational Walkthroughs & Formal Invariants',
    allowedRoutes: [
      '/',
      '/dashboard',
      '/risk-indices',
      '/compliance',
      '/scenario-planner',
      '/constitutional',
      '/long-horizon',
      '/audit-logs',
      '/governance-game',
    ],
    permissions: [
      'VIEW_CONSTITUTIONAL_TLA_PROOFS',
      'EXECUTE_SCENARIO_COUNTERFACTUALS',
      'VIEW_EXECUTIVE_SYSTEMIC_RISK',
      'VIEW_STATUTORY_COMPLIANCE',
      'VIEW_ZKML_CIRCUIT_PROOFS',
    ]
  },
  FINANCIAL_INSTITUTION: {
    id: 'FINANCIAL_INSTITUTION',
    name: 'Financial Institution Risk Lead (G-SIFI / LFI)',
    shortLabel: 'Financial Institution',
    statutoryRole: 'Model Risk Management (SR 11-7 / SR 26-2)',
    description: 'Interbank settlement telemetry, algorithmic market making, zkML weight privacy, collateral haircuts, and cross-border contagion firebreaks.',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
    avatarBg: 'from-cyan-600 to-blue-500',
    primaryFocus: 'Interbank Clearing & Model Risk Management',
    allowedRoutes: [
      '/',
      '/dashboard',
      '/risk-indices',
      '/compliance',
      '/compliance-scanner',
      '/cryptographic-integrity',
      '/digital-twin',
      '/submission-packages',
      '/audit-logs',
      '/governance-game',
    ],
    permissions: [
      'VIEW_FINANCIAL_EXPOSURE_BLN',
      'VIEW_CAPITAL_SOLVENCY_BUFFERS',
      'VIEW_ZKML_CIRCUIT_PROOFS',
      'VIEW_STATUTORY_COMPLIANCE',
      'EXPORT_SUPERVISORY_PACKAGES',
      'RUN_OSCAL_COMPLIANCE_SCANNER',
      'VIEW_EXECUTIVE_SYSTEMIC_RISK',
    ]
  }
};

export const CLEARANCE_RANK: Record<ClearanceLevel, number> = {
  PUBLIC_SCRUTINY: 1,
  TIER1_GSIFI_OFFICER: 2,
  TS_COSMIC_CLEARANCE: 3,
  UNRESTRICTED_SUPERVISORY: 4,
};

export const CLEARANCE_LABELS: Record<ClearanceLevel, string> = {
  PUBLIC_SCRUTINY: 'Level 1 — Public Scrutiny',
  TIER1_GSIFI_OFFICER: 'Level 2 — Tier-1 Risk Officer',
  TS_COSMIC_CLEARANCE: 'Level 3 — Cosmic Enclave Lead',
  UNRESTRICTED_SUPERVISORY: 'Level 4 — Unrestricted Supervisory',
};

export const ROUTE_MIN_CLEARANCE: Record<string, ClearanceLevel> = {
  '/': 'PUBLIC_SCRUTINY',
  '/dashboard': 'PUBLIC_SCRUTINY',
  '/risk-indices': 'PUBLIC_SCRUTINY',
  '/compliance': 'PUBLIC_SCRUTINY',
  '/scenario-planner': 'PUBLIC_SCRUTINY',
  '/long-horizon': 'PUBLIC_SCRUTINY',
  '/constitutional': 'PUBLIC_SCRUTINY',
  '/audit-logs': 'PUBLIC_SCRUTINY',
  '/governance-game': 'PUBLIC_SCRUTINY',
  '/submission-packages': 'TIER1_GSIFI_OFFICER',
  '/governance-stacks': 'TIER1_GSIFI_OFFICER',
  '/digital-twin': 'TIER1_GSIFI_OFFICER',
  '/compliance-scanner': 'TIER1_GSIFI_OFFICER',
  '/cryptographic-integrity': 'TS_COSMIC_CLEARANCE',
};

export interface CrossModuleValidationResult {
  allowed: boolean;
  reason: 'OK' | 'ROLE_RESTRICTED' | 'CLEARANCE_INSUFFICIENT' | 'ORGANIZATION_REQUIRED';
  requiredClearance: ClearanceLevel;
  activeClearance: ClearanceLevel;
  message: string;
}

export const hasPermission = (role: Role, permission: Permission): boolean => {
  const config = ROLES_CONFIG[role];
  if (!config) return false;
  return config.permissions.includes(permission);
};

export const canAccessRoute = (role: Role, pathname: string): boolean => {
  const config = ROLES_CONFIG[role];
  if (!config) return false;
  return config.allowedRoutes.includes(pathname);
};

export const validateCrossModuleAccess = (
  role: Role,
  pathname: string,
  clearanceLevel: ClearanceLevel = 'UNRESTRICTED_SUPERVISORY',
  organization?: string
): CrossModuleValidationResult => {
  const requiredClearance = ROUTE_MIN_CLEARANCE[pathname] || 'PUBLIC_SCRUTINY';

  if (!canAccessRoute(role, pathname)) {
    return {
      allowed: false,
      reason: 'ROLE_RESTRICTED',
      requiredClearance,
      activeClearance: clearanceLevel,
      message: `Route ${pathname} is outside the ${ROLES_CONFIG[role]?.shortLabel || role} RBAC mandate.`,
    };
  }

  const activeRank = CLEARANCE_RANK[clearanceLevel] ?? 1;
  const requiredRank = CLEARANCE_RANK[requiredClearance] ?? 1;

  if (activeRank < requiredRank) {
    return {
      allowed: false,
      reason: 'CLEARANCE_INSUFFICIENT',
      requiredClearance,
      activeClearance: clearanceLevel,
      message: `Clearance ${CLEARANCE_LABELS[requiredClearance]} required for ${pathname} (active: ${CLEARANCE_LABELS[clearanceLevel]}).`,
    };
  }

  if (requiredRank >= 2 && organization !== undefined && organization.trim().length < 2) {
    return {
      allowed: false,
      reason: 'ORGANIZATION_REQUIRED',
      requiredClearance,
      activeClearance: clearanceLevel,
      message: `A verified organizational affiliation is required to access ${pathname}.`,
    };
  }

  return {
    allowed: true,
    reason: 'OK',
    requiredClearance,
    activeClearance: clearanceLevel,
    message: 'Authorized under active RBAC role, clearance, and organizational affiliation.',
  };
};

export const getRoleConfig = (role: Role): RoleConfig => {
  return ROLES_CONFIG[role] || ROLES_CONFIG.REGULATOR;
};
