import { RiskIndexItem } from '../types/index.ts';

export type RadarBreachSeverity = 'NOMINAL' | 'ELEVATED' | 'CRITICAL';

export interface ConcentricRingStatus {
  level: number;
  label: string;
  severity: RadarBreachSeverity;
  stroke: string;
  strokeWidth: number;
  strokeOpacity: number;
  dashArray?: string;
}

export interface RadarStatusEvaluation {
  overallSeverity: RadarBreachSeverity;
  breachedCount: number;
  elevatedCount: number;
  nominalCount: number;
  breachedSymbols: string[];
  elevatedSymbols: string[];
  maxNormalized: number;
  concentricRings: ConcentricRingStatus[];
}

export function normalizeRiskValue(val: number, threshold: number): number {
  const ceiling = threshold > 0 ? threshold * 1.6 : 1.0;
  return Math.max(0, Math.min(1.0, val / ceiling));
}

export function getIndexBreachSeverity(item: RiskIndexItem): RadarBreachSeverity {
  if (item.status === 'CRITICAL' || (item.threshold > 0 && item.value >= item.threshold)) {
    return 'CRITICAL';
  }
  if (item.status === 'ELEVATED' || (item.threshold > 0 && item.value >= item.threshold * 0.8)) {
    return 'ELEVATED';
  }
  return 'NOMINAL';
}

export function getSeverityColor(severity: RadarBreachSeverity): {
  stroke: string;
  fill: string;
  pillBg: string;
  pillText: string;
} {
  if (severity === 'CRITICAL') {
    return {
      stroke: '#ef4444',
      fill: '#ef4444',
      pillBg: '#450a0a',
      pillText: '#fca5a5',
    };
  }
  if (severity === 'ELEVATED') {
    return {
      stroke: '#f59e0b',
      fill: '#f59e0b',
      pillBg: '#451a03',
      pillText: '#fcd34d',
    };
  }
  return {
    stroke: '#10b981',
    fill: '#10b981',
    pillBg: '#064e3b',
    pillText: '#6ee7b7',
  };
}

/**
 * Evaluates live threshold breaches across all plotted indices and assigns
 * color-coded concentric status rings (0.25, 0.50, 0.75, 1.00).
 * Since statutory threshold normalizes to 1 / 1.6 = 0.625, rings >= 0.75
 * represent statutory breach territories while 0.50 represents pre-breach watch.
 */
export function evaluateRadarStatusRings(
  indices: RiskIndexItem[],
  ringLevels: number[] = [0.25, 0.5, 0.75, 1.0]
): RadarStatusEvaluation {
  const breachedSymbols: string[] = [];
  const elevatedSymbols: string[] = [];
  let nominalCount = 0;
  let maxNormalized = 0;

  for (const item of indices) {
    const norm = normalizeRiskValue(item.value, item.threshold);
    if (norm > maxNormalized) maxNormalized = norm;

    const sev = getIndexBreachSeverity(item);
    if (sev === 'CRITICAL') {
      breachedSymbols.push(item.symbol);
    } else if (sev === 'ELEVATED') {
      elevatedSymbols.push(item.symbol);
    } else {
      nominalCount += 1;
    }
  }

  const breachedCount = breachedSymbols.length;
  const elevatedCount = elevatedSymbols.length;
  const overallSeverity: RadarBreachSeverity =
    breachedCount > 0 ? 'CRITICAL' : elevatedCount > 0 ? 'ELEVATED' : 'NOMINAL';

  const concentricRings: ConcentricRingStatus[] = ringLevels.map((level) => {
    // Ring 0.25: Safe baseline band (emerald)
    if (level <= 0.25) {
      return {
        level,
        label: 'Baseline Safe Zone',
        severity: 'NOMINAL',
        stroke: '#10b981',
        strokeWidth: 1,
        strokeOpacity: 0.35,
        dashArray: '3 3',
      };
    }

    // Ring 0.50: Pre-threshold watch band (amber if any index reaches elevated/watch, else cyan-emerald)
    if (level <= 0.5) {
      const watchTriggered = elevatedCount > 0 || breachedCount > 0 || maxNormalized >= 0.5;
      return {
        level,
        label: watchTriggered ? 'Elevated Watch Band' : 'Nominal Operating Band',
        severity: watchTriggered ? 'ELEVATED' : 'NOMINAL',
        stroke: watchTriggered ? '#f59e0b' : '#0ea5e9',
        strokeWidth: watchTriggered ? 1.35 : 1,
        strokeOpacity: watchTriggered ? 0.55 : 0.32,
        dashArray: '3 3',
      };
    }

    // Ring 0.75: Statutory breach territory (> 0.625 normalized threshold)
    if (level <= 0.75) {
      const severity: RadarBreachSeverity =
        breachedCount > 0 ? 'CRITICAL' : elevatedCount > 0 ? 'ELEVATED' : 'NOMINAL';
      return {
        level,
        label:
          severity === 'CRITICAL'
            ? 'Active Breach Zone'
            : severity === 'ELEVATED'
            ? 'Near-Ceiling Zone'
            : 'Guardrail Buffer',
        severity,
        stroke:
          severity === 'CRITICAL'
            ? '#ef4444'
            : severity === 'ELEVATED'
            ? '#f59e0b'
            : '#334155',
        strokeWidth: severity === 'CRITICAL' ? 1.8 : severity === 'ELEVATED' ? 1.35 : 1,
        strokeOpacity: severity === 'CRITICAL' ? 0.75 : severity === 'ELEVATED' ? 0.55 : 0.45,
        dashArray: severity === 'CRITICAL' ? undefined : '4 3',
      };
    }

    // Ring 1.00: Outer containment perimeter reflecting overall aggregate severity
    const perimeterColor =
      overallSeverity === 'CRITICAL'
        ? '#ef4444'
        : overallSeverity === 'ELEVATED'
        ? '#f59e0b'
        : '#10b981';

    return {
      level,
      label: `Outer Status Ring (${overallSeverity})`,
      severity: overallSeverity,
      stroke: perimeterColor,
      strokeWidth: overallSeverity === 'CRITICAL' ? 2.2 : overallSeverity === 'ELEVATED' ? 1.8 : 1.5,
      strokeOpacity: overallSeverity === 'NOMINAL' ? 0.45 : 0.85,
    };
  });

  return {
    overallSeverity,
    breachedCount,
    elevatedCount,
    nominalCount,
    breachedSymbols,
    elevatedSymbols,
    maxNormalized,
    concentricRings,
  };
}
