export interface TelemetrySnapshotApiPayload {
  timestampUtc: string;
  source: string;
  sampleMetrics: {
    s_sys: number;
    p_doom: number;
    delta_drift: number;
  };
}

export interface SystemHealthScoreBreakdown {
  scorePct: number;
  status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
  sSys: number;
  pDoom: number;
  deltaDrift: number;
  pqcIntegrityPct: number;
  sSysPenalty: number;
  pDoomPenalty: number;
  driftPenalty: number;
  integrityPenalty: number;
}

export interface SystemStatusSnapshot {
  health: SystemHealthScoreBreakdown;
  timestampUtc: string;
  endpointSource: 'API_ENDPOINT' | 'SIMULATED_FALLBACK';
}

export function computeSystemHealthScore(params: {
  sSys: number;
  pDoom: number;
  deltaDrift: number;
  pqcIntegrityPct?: number;
}): SystemHealthScoreBreakdown {
  const sSys = Number.isFinite(params.sSys) ? Math.max(0, params.sSys) : 0.242;
  const pDoom = Number.isFinite(params.pDoom) ? Math.max(0, params.pDoom) : 0.000042;
  const deltaDrift = Number.isFinite(params.deltaDrift) ? Math.max(0, params.deltaDrift) : 0.018;
  const pqcIntegrityPct =
    params.pqcIntegrityPct !== undefined && Number.isFinite(params.pqcIntegrityPct)
      ? Math.max(0, Math.min(100, params.pqcIntegrityPct))
      : 100;

  // Transparent deterministic penalty formula anchored to statutory ceilings:
  // S_sys ceiling 0.350 -> up to ~18 pts penalty at ceiling;
  // p(doom) ceiling 0.001 -> up to ~20 pts penalty at ceiling;
  // delta_drift ceiling 0.045 -> up to ~12 pts penalty at ceiling;
  // PQC integrity shortfall -> 2 pts per missing %
  const sSysPenalty = Number(Math.min(45, (sSys / 0.35) * 10).toFixed(2));
  const pDoomPenalty = Number(Math.min(35, (pDoom / 0.001) * 18).toFixed(2));
  const driftPenalty = Number(Math.min(20, (deltaDrift / 0.045) * 4.5).toFixed(2));
  const integrityPenalty = Number(((100 - pqcIntegrityPct) * 2).toFixed(2));

  const rawScore = 100 - (sSysPenalty + pDoomPenalty + driftPenalty + integrityPenalty);
  const scorePct = Number(Math.max(0, Math.min(100, rawScore)).toFixed(1));

  let status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL' = 'NOMINAL';
  if (scorePct < 70 || sSys >= 0.35 || pDoom >= 0.001 || pqcIntegrityPct < 99) {
    status = 'CRITICAL';
  } else if (scorePct < 88 || sSys >= 0.28 || deltaDrift >= 0.04) {
    status = 'ELEVATED';
  }

  return {
    scorePct,
    status,
    sSys,
    pDoom,
    deltaDrift,
    pqcIntegrityPct,
    sSysPenalty,
    pDoomPenalty,
    driftPenalty,
    integrityPenalty,
  };
}

export async function fetchSystemStatusSnapshot(fallback: {
  sSys: number;
  pDoom: number;
  deltaDrift: number;
  pqcIntegrityPct: number;
}): Promise<SystemStatusSnapshot> {
  try {
    if (typeof fetch === 'function') {
      const response = await fetch('/api/telemetry-snapshot', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        const data = (await response.json()) as Partial<TelemetrySnapshotApiPayload>;
        const metrics = data?.sampleMetrics;
        if (
          metrics &&
          typeof metrics.s_sys === 'number' &&
          typeof metrics.p_doom === 'number' &&
          typeof metrics.delta_drift === 'number'
        ) {
          return {
            health: computeSystemHealthScore({
              sSys: metrics.s_sys,
              pDoom: metrics.p_doom,
              deltaDrift: metrics.delta_drift,
              pqcIntegrityPct: fallback.pqcIntegrityPct,
            }),
            timestampUtc:
              data.timestampUtc || new Date().toISOString().slice(11, 19) + ' UTC',
            endpointSource: 'API_ENDPOINT',
          };
        }
      }
    }
  } catch {
    // Graceful fallback when running offline or in static test environment
  }

  return {
    health: computeSystemHealthScore(fallback),
    timestampUtc: new Date().toISOString().slice(11, 19) + ' UTC',
    endpointSource: 'SIMULATED_FALLBACK',
  };
}
