import { ControlDomain, RiskIndexItem, Role, ThresholdSensitivity } from '../types/index.ts';

export interface StakeholderRoleProfile {
  role: Role;
  shortLabel: string;
  organizationScope: string;
  baseToleranceCeiling: number; // 0-100 risk tolerance score
}

export const STAKEHOLDER_ROLE_PROFILES: StakeholderRoleProfile[] = [
  {
    role: 'REGULATOR',
    shortLabel: 'Regulator',
    organizationScope: 'Supervisory College / AI Office',
    baseToleranceCeiling: 24,
  },
  {
    role: 'FINANCIAL_INSTITUTION',
    shortLabel: 'Financial Inst.',
    organizationScope: 'G-SIFI Clearing & Treasury',
    baseToleranceCeiling: 32,
  },
  {
    role: 'ENGINEER',
    shortLabel: 'DevSecOps Eng.',
    organizationScope: 'Sentinel Mesh SRE / Enclaves',
    baseToleranceCeiling: 38,
  },
  {
    role: 'EXECUTIVE',
    shortLabel: 'Board / Exec',
    organizationScope: 'Fiduciary Risk Committee',
    baseToleranceCeiling: 35,
  },
  {
    role: 'RESEARCHER',
    shortLabel: 'Researcher',
    organizationScope: 'Formal TLA+ & zkML Lab',
    baseToleranceCeiling: 44,
  },
];

export type ToleranceImpactStatus = 'WITHIN_TOLERANCE' | 'APPROACHING_LIMIT' | 'EXCEEDS_TOLERANCE';

export interface StakeholderImpactCell {
  domainId: string;
  domainCode: string;
  domainName: string;
  role: Role;
  roleLabel: string;
  domainRiskPressure: number; // 0-100
  toleranceCeiling: number; // 0-100
  utilizationPct: number; // 0-200
  headroomPoints: number; // ceiling - riskPressure
  impactStatus: ToleranceImpactStatus;
  telemetryDriverLabel: string;
}

const DOMAIN_SENSITIVITY_OFFSETS: Record<string, Partial<Record<Role, number>>> = {
  'CD-01': { REGULATOR: -4, FINANCIAL_INSTITUTION: -6, EXECUTIVE: -3 },
  'CD-02': { REGULATOR: -5, ENGINEER: -2, RESEARCHER: +4 },
  'CD-03': { ENGINEER: -6, FINANCIAL_INSTITUTION: -4 },
  'CD-04': { ENGINEER: -5, REGULATOR: -2 },
  'CD-05': { REGULATOR: -4, FINANCIAL_INSTITUTION: -5 },
  'CD-06': { REGULATOR: -6, EXECUTIVE: -4 },
  'CD-07': { ENGINEER: -4, REGULATOR: -5 },
  'CD-08': { RESEARCHER: +6, FINANCIAL_INSTITUTION: -3 },
  'CD-09': { ENGINEER: -5, EXECUTIVE: -4 },
  'CD-10': { REGULATOR: -3, RESEARCHER: +5 },
};

function getThresholdMultiplier(sensitivity: ThresholdSensitivity): number {
  switch (sensitivity) {
    case 'STRICT_0_25':
      return 0.82;
    case 'RELAXED_0_45':
      return 1.18;
    case 'STATUTORY_0_35':
    default:
      return 1.0;
  }
}

export function computeStakeholderImpactMatrix(params: {
  controlDomains: ControlDomain[];
  riskIndices: RiskIndexItem[];
  thresholdSensitivity: ThresholdSensitivity;
}): StakeholderImpactCell[] {
  const sSys = params.riskIndices.find(r => r.id === 'S_sys' || r.symbol === 'S_sys')?.value ?? 0.242;
  const gSri = params.riskIndices.find(r => r.id === 'G_SRI' || r.symbol === 'G-SRI')?.value ?? 0.214;
  const deltaDrift = params.riskIndices.find(r => r.id === 'delta_drift')?.value ?? 0.032;

  const thresholdMult = getThresholdMultiplier(params.thresholdSensitivity);
  const cells: StakeholderImpactCell[] = [];

  for (const domain of params.controlDomains) {
    const baseGapRisk = Math.max(4, 100 - domain.score);
    const telemetryBoost =
      domain.id === 'CD-02' || domain.id === 'CD-07'
        ? (deltaDrift / 0.04) * 18
        : domain.id === 'CD-05' || domain.id === 'CD-08'
        ? (gSri / 0.35) * 16
        : (sSys / 0.35) * 14;

    const domainRiskPressure = Math.min(
      98,
      Math.max(6, Math.round(baseGapRisk * 0.65 + domain.openFindings * 5 + telemetryBoost))
    );

    const driverLabel =
      domain.id === 'CD-02' || domain.id === 'CD-07'
        ? `Δ_drift=${deltaDrift.toFixed(3)}`
        : domain.id === 'CD-05' || domain.id === 'CD-08'
        ? `G-SRI=${gSri.toFixed(3)}`
        : `S_sys=${sSys.toFixed(3)}`;

    for (const profile of STAKEHOLDER_ROLE_PROFILES) {
      const offset = DOMAIN_SENSITIVITY_OFFSETS[domain.id]?.[profile.role] ?? 0;
      const toleranceCeiling = Math.max(
        14,
        Math.min(75, Math.round((profile.baseToleranceCeiling + offset) * thresholdMult))
      );
      const utilizationPct = Math.round((domainRiskPressure / toleranceCeiling) * 100);
      const headroomPoints = toleranceCeiling - domainRiskPressure;

      let impactStatus: ToleranceImpactStatus = 'WITHIN_TOLERANCE';
      if (utilizationPct >= 100) impactStatus = 'EXCEEDS_TOLERANCE';
      else if (utilizationPct >= 75) impactStatus = 'APPROACHING_LIMIT';

      cells.push({
        domainId: domain.id,
        domainCode: domain.code,
        domainName: domain.name,
        role: profile.role,
        roleLabel: profile.shortLabel,
        domainRiskPressure,
        toleranceCeiling,
        utilizationPct,
        headroomPoints,
        impactStatus,
        telemetryDriverLabel: driverLabel,
      });
    }
  }

  return cells;
}

export function summarizeStakeholderImpact(cells: StakeholderImpactCell[]): {
  totalCells: number;
  exceedsCount: number;
  approachingCount: number;
  withinCount: number;
  avgUtilizationPct: number;
} {
  if (cells.length === 0) {
    return {
      totalCells: 0,
      exceedsCount: 0,
      approachingCount: 0,
      withinCount: 0,
      avgUtilizationPct: 0,
    };
  }
  const exceedsCount = cells.filter(c => c.impactStatus === 'EXCEEDS_TOLERANCE').length;
  const approachingCount = cells.filter(c => c.impactStatus === 'APPROACHING_LIMIT').length;
  const withinCount = cells.filter(c => c.impactStatus === 'WITHIN_TOLERANCE').length;
  const avgUtilizationPct = Math.round(
    cells.reduce((acc, c) => acc + c.utilizationPct, 0) / cells.length
  );
  return {
    totalCells: cells.length,
    exceedsCount,
    approachingCount,
    withinCount,
    avgUtilizationPct,
  };
}
