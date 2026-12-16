import { RiskIndexItem } from '../types/index.ts';

export type TrajectorySeverity = 'NOMINAL' | 'WARNING' | 'CRITICAL';

export interface RiskTrajectoryGuideline {
  indexId: string;
  riskId: string;
  name: string;
  /** Maximum permitted positive 24-hour drift (Δ24h) under safety guidelines. */
  maxDelta24h: number;
  /** Derived maximum hourly upward drift velocity (Δ24h / 24h). */
  maxVelocityPerHour: number;
  /** Maximum permitted percentage increase over 24h baseline. */
  maxPctIncrease24h: number;
  decimals: number;
  citation: string;
  mitigationAction: string;
}

export interface RiskTrajectoryEvaluation {
  indexId: string;
  riskId: string;
  name: string;
  baseline24h: number;
  currentValue: number;
  delta24h: number;
  pctChange24h: number;
  driftVelocityPerHour: number;
  maxDelta24h: number;
  maxVelocityPerHour: number;
  exceedanceRatio: number;
  exceedsSafetyGuideline: boolean;
  severity: TrajectorySeverity;
  decimals: number;
  citation: string;
  mitigationAction: string;
}

export interface TrajectoryThresholdOverride {
  maxDelta24h: number;
  maxPctIncrease24h: number;
}

export interface TrajectoryThresholdConfig {
  s_sys: TrajectoryThresholdOverride;
  p_doom: TrajectoryThresholdOverride;
}

export const TRAJECTORY_THRESHOLDS_STORAGE_KEY = 'gien_trajectory_thresholds_v1';

export const DEFAULT_TRAJECTORY_THRESHOLDS: TrajectoryThresholdConfig = {
  s_sys: {
    maxDelta24h: 0.05,
    maxPctIncrease24h: 20,
  },
  p_doom: {
    maxDelta24h: 0.0002,
    maxPctIncrease24h: 25,
  },
};

export interface TrajectoryThresholdValidation {
  valid: boolean;
  errors: Partial<Record<'s_sys_delta' | 's_sys_pct' | 'p_doom_delta' | 'p_doom_pct', string>>;
}

export function validateTrajectoryThresholds(
  config: TrajectoryThresholdConfig
): TrajectoryThresholdValidation {
  const errors: TrajectoryThresholdValidation['errors'] = {};

  if (!Number.isFinite(config.s_sys.maxDelta24h) || config.s_sys.maxDelta24h <= 0 || config.s_sys.maxDelta24h > 0.5) {
    errors.s_sys_delta = 'S_sys 24h max Δ must be between 0.001 and 0.500.';
  }
  if (!Number.isFinite(config.s_sys.maxPctIncrease24h) || config.s_sys.maxPctIncrease24h <= 0 || config.s_sys.maxPctIncrease24h > 500) {
    errors.s_sys_pct = 'S_sys max 24h % increase must be between 1% and 500%.';
  }
  if (!Number.isFinite(config.p_doom.maxDelta24h) || config.p_doom.maxDelta24h <= 0 || config.p_doom.maxDelta24h > 0.01) {
    errors.p_doom_delta = 'p(doom) 24h max Δ must be between 0.000001 and 0.010000.';
  }
  if (!Number.isFinite(config.p_doom.maxPctIncrease24h) || config.p_doom.maxPctIncrease24h <= 0 || config.p_doom.maxPctIncrease24h > 500) {
    errors.p_doom_pct = 'p(doom) max 24h % increase must be between 1% and 500%.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function loadTrajectoryThresholds(): TrajectoryThresholdConfig {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_TRAJECTORY_THRESHOLDS;
    const raw = localStorage.getItem(TRAJECTORY_THRESHOLDS_STORAGE_KEY);
    if (!raw) return DEFAULT_TRAJECTORY_THRESHOLDS;
    const parsed = JSON.parse(raw) as Partial<TrajectoryThresholdConfig>;
    const candidate: TrajectoryThresholdConfig = {
      s_sys: {
        maxDelta24h: Number(parsed.s_sys?.maxDelta24h ?? DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxDelta24h),
        maxPctIncrease24h: Number(parsed.s_sys?.maxPctIncrease24h ?? DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxPctIncrease24h),
      },
      p_doom: {
        maxDelta24h: Number(parsed.p_doom?.maxDelta24h ?? DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxDelta24h),
        maxPctIncrease24h: Number(parsed.p_doom?.maxPctIncrease24h ?? DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxPctIncrease24h),
      },
    };
    return validateTrajectoryThresholds(candidate).valid ? candidate : DEFAULT_TRAJECTORY_THRESHOLDS;
  } catch {
    return DEFAULT_TRAJECTORY_THRESHOLDS;
  }
}

export function saveTrajectoryThresholds(config: TrajectoryThresholdConfig): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TRAJECTORY_THRESHOLDS_STORAGE_KEY, JSON.stringify(config));
    }
  } catch {
    // ignore storage errors in restricted environments
  }
}

/**
 * Safety guidelines governing 24-hour upward drift velocity for core systemic indices
 * (S_sys and p(doom)). Any trajectory velocity above these ceilings raises a trajectory alert.
 */
export const TRAJECTORY_SAFETY_GUIDELINES: Record<string, RiskTrajectoryGuideline> = {
  s_sys: {
    indexId: 's_sys',
    riskId: 'S_sys',
    name: 'Systemic Risk Score',
    maxDelta24h: DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxDelta24h,
    maxVelocityPerHour: DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxDelta24h / 24,
    maxPctIncrease24h: DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxPctIncrease24h,
    decimals: 3,
    citation: 'EU AI Act Art. 9 & Protocol SGR-028 §4.3 (24h Drift Velocity)',
    mitigationAction:
      'Engage dynamic collateral buffers and throttle cross-entity agent coupling velocity.',
  },
  p_doom: {
    indexId: 'p_doom',
    riskId: 'p(doom)',
    name: 'Existential Risk Probability',
    maxDelta24h: DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxDelta24h,
    maxVelocityPerHour: DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxDelta24h / 24,
    maxPctIncrease24h: DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxPctIncrease24h,
    decimals: 6,
    citation: 'CFE-1.0 CI-001 & Interstellar Accord §7 (Tail-Risk Acceleration)',
    mitigationAction:
      'Freeze recursive weight updates and enforce immediate SAFEGUARD verification.',
  },
};

export function resolveTrajectoryGuidelines(
  customThresholds?: TrajectoryThresholdConfig
): Record<'s_sys' | 'p_doom', RiskTrajectoryGuideline> {
  const sSysOverride = customThresholds?.s_sys;
  const pDoomOverride = customThresholds?.p_doom;

  const sSysDelta =
    sSysOverride && Number.isFinite(sSysOverride.maxDelta24h) && sSysOverride.maxDelta24h > 0
      ? sSysOverride.maxDelta24h
      : TRAJECTORY_SAFETY_GUIDELINES.s_sys.maxDelta24h;
  const sSysPct =
    sSysOverride && Number.isFinite(sSysOverride.maxPctIncrease24h) && sSysOverride.maxPctIncrease24h > 0
      ? sSysOverride.maxPctIncrease24h
      : TRAJECTORY_SAFETY_GUIDELINES.s_sys.maxPctIncrease24h;

  const pDoomDelta =
    pDoomOverride && Number.isFinite(pDoomOverride.maxDelta24h) && pDoomOverride.maxDelta24h > 0
      ? pDoomOverride.maxDelta24h
      : TRAJECTORY_SAFETY_GUIDELINES.p_doom.maxDelta24h;
  const pDoomPct =
    pDoomOverride && Number.isFinite(pDoomOverride.maxPctIncrease24h) && pDoomOverride.maxPctIncrease24h > 0
      ? pDoomOverride.maxPctIncrease24h
      : TRAJECTORY_SAFETY_GUIDELINES.p_doom.maxPctIncrease24h;

  return {
    s_sys: {
      ...TRAJECTORY_SAFETY_GUIDELINES.s_sys,
      maxDelta24h: sSysDelta,
      maxVelocityPerHour: sSysDelta / 24,
      maxPctIncrease24h: sSysPct,
    },
    p_doom: {
      ...TRAJECTORY_SAFETY_GUIDELINES.p_doom,
      maxDelta24h: pDoomDelta,
      maxVelocityPerHour: pDoomDelta / 24,
      maxPctIncrease24h: pDoomPct,
    },
  };
}

export function formatTrajectorySignedDelta(delta: number, decimals: number): string {
  if (!Number.isFinite(delta)) return '+0.000';
  const sign = delta >= 0 ? '+' : '-';
  return `${sign}${Math.abs(delta).toFixed(decimals)}`;
}

export function formatTrajectoryVelocity(velocityPerHour: number, decimals: number): string {
  if (!Number.isFinite(velocityPerHour)) return '+0.0000/h';
  const precision = Math.min(7, decimals + 1);
  const sign = velocityPerHour >= 0 ? '+' : '-';
  return `${sign}${Math.abs(velocityPerHour).toFixed(precision)}/h`;
}

/**
 * Evaluates 24-hour trajectory change and hourly drift velocity for S_sys and p(doom).
 */
export function evaluateRiskTrajectories(
  indices: RiskIndexItem[],
  customThresholds?: TrajectoryThresholdConfig
): RiskTrajectoryEvaluation[] {
  const results: RiskTrajectoryEvaluation[] = [];
  const guidelines = resolveTrajectoryGuidelines(customThresholds);

  for (const key of ['s_sys', 'p_doom'] as const) {
    const guideline = guidelines[key];
    const item = indices.find((idx) => idx.id.toLowerCase() === key);
    if (!item || !Number.isFinite(item.value)) continue;

    const trend = Array.isArray(item.trend) ? item.trend.filter(Number.isFinite) : [];
    const baseline24h = trend.length > 0 ? trend[0] : item.value;
    const currentValue = item.value;
    const delta24h = currentValue - baseline24h;
    const driftVelocityPerHour = delta24h / 24;
    const pctChange24h =
      baseline24h > 0 ? (delta24h / baseline24h) * 100 : delta24h > 0 ? 100 : 0;

    const velocityRatio =
      guideline.maxVelocityPerHour > 0
        ? driftVelocityPerHour / guideline.maxVelocityPerHour
        : 0;
    const pctRatio =
      guideline.maxPctIncrease24h > 0 ? pctChange24h / guideline.maxPctIncrease24h : 0;
    const exceedanceRatio = Math.max(0, velocityRatio, pctRatio);

    const exceedsSafetyGuideline =
      delta24h > 0 &&
      (driftVelocityPerHour > guideline.maxVelocityPerHour ||
        pctChange24h > guideline.maxPctIncrease24h);

    const severity: TrajectorySeverity = !exceedsSafetyGuideline
      ? 'NOMINAL'
      : exceedanceRatio >= 1.5
      ? 'CRITICAL'
      : 'WARNING';

    results.push({
      indexId: item.id,
      riskId: item.symbol || guideline.riskId,
      name: item.name || guideline.name,
      baseline24h,
      currentValue,
      delta24h,
      pctChange24h,
      driftVelocityPerHour,
      maxDelta24h: guideline.maxDelta24h,
      maxVelocityPerHour: guideline.maxVelocityPerHour,
      exceedanceRatio,
      exceedsSafetyGuideline,
      severity,
      decimals: guideline.decimals,
      citation: guideline.citation,
      mitigationAction: guideline.mitigationAction,
    });
  }

  return results;
}

/**
 * Edge-triggered transition detector so toast notifications fire when drift velocity crosses
 * safety guidelines (or escalates from WARNING to CRITICAL), avoiding steady-state noise.
 */
export function computeTrajectoryTransitions(
  previousStates: Record<string, TrajectorySeverity>,
  evaluations: RiskTrajectoryEvaluation[]
): {
  triggered: RiskTrajectoryEvaluation[];
  nextStates: Record<string, TrajectorySeverity>;
} {
  const triggered: RiskTrajectoryEvaluation[] = [];
  const nextStates: Record<string, TrajectorySeverity> = {};

  for (const evalItem of evaluations) {
    nextStates[evalItem.indexId] = evalItem.severity;
    if (!evalItem.exceedsSafetyGuideline || evalItem.severity === 'NOMINAL') {
      continue;
    }
    const prev = previousStates[evalItem.indexId] ?? 'NOMINAL';
    if (prev === 'NOMINAL' || (prev === 'WARNING' && evalItem.severity === 'CRITICAL')) {
      triggered.push(evalItem);
    }
  }

  return { triggered, nextStates };
}

/**
 * Simulates a sharp 24-hour upward trajectory velocity surge on S_sys and p(doom)
 * while preserving deterministic bounds.
 */
export function applyTrajectoryVelocitySurge(
  indices: RiskIndexItem[]
): RiskIndexItem[] {
  return indices.map((item) => {
    const id = item.id.toLowerCase();
    if (id === 's_sys') {
      const baseline = item.trend[0] ?? item.value;
      const surged = Number(Math.min(0.49, Math.max(baseline + 0.088, item.value + 0.095)).toFixed(3));
      return {
        ...item,
        value: surged,
        trend: [...item.trend.slice(1), surged],
        status: surged >= item.threshold ? 'CRITICAL' : 'ELEVATED',
      };
    }
    if (id === 'p_doom') {
      const baseline = item.trend[0] ?? item.value;
      const surged = Number(Math.min(0.0024, Math.max(baseline + 0.00038, item.value + 0.00042)).toFixed(6));
      return {
        ...item,
        value: surged,
        trend: [...item.trend.slice(1), surged],
        status: surged >= item.threshold ? 'CRITICAL' : 'ELEVATED',
      };
    }
    return item;
  });
}
