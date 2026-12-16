import { AutonomousAgent, RiskIndexItem } from '../types/index.ts';
import { defaultDeterministicRng } from '../utils/prng.ts';
import {
  CrossSectorRiskSnapshot,
  PqcLedgerTelemetry,
  stepRiskIndices,
  stepAutonomousAgents,
  stepCrossSectorRisks,
  stepPqcLedgerTelemetry,
} from '../utils/telemetrySimulationEngine.ts';

export interface TelemetrySnapshot {
  riskIndices: RiskIndexItem[];
  agents: AutonomousAgent[];
  crossSectorRisks: CrossSectorRiskSnapshot[];
  pqcLedger: PqcLedgerTelemetry;
  timestampUtc: string;
}

export type TelemetryTickHandler = (timestampUtc: string) => void;

/**
 * Periodic real-time telemetry simulation service for the GIEN governance platform.
 * Uses setInterval (default 5,000 ms) to drive realistic fluctuations across
 * S_sys, p(doom), Δ_drift, autonomous agent metrics, and PQC WORM ledger blocks.
 */
export class TelemetryService {
  private timerId: ReturnType<typeof setInterval> | null = null;
  private intervalMs: number;
  private onTickCallback: TelemetryTickHandler | null = null;
  private rng: () => number;

  constructor(defaultIntervalMs = 5000, rng: () => number = defaultDeterministicRng) {
    this.intervalMs = defaultIntervalMs;
    this.rng = rng;
  }

  public start(callback: TelemetryTickHandler, intervalMs: number = this.intervalMs): void {
    this.stop();
    this.intervalMs = intervalMs;
    this.onTickCallback = callback;

    this.timerId = setInterval(() => {
      const nowUtc = new Date().toISOString().slice(11, 19) + ' UTC';
      this.onTickCallback?.(nowUtc);
    }, this.intervalMs);
  }

  public stop(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public isRunning(): boolean {
    return this.timerId !== null;
  }

  public getIntervalMs(): number {
    return this.intervalMs;
  }

  public setIntervalMs(nextMs: number): void {
    this.intervalMs = nextMs;
    if (this.timerId !== null && this.onTickCallback) {
      this.start(this.onTickCallback, nextMs);
    }
  }

  public computeNextSnapshot(current: TelemetrySnapshot): TelemetrySnapshot {
    return {
      riskIndices: stepRiskIndices(current.riskIndices, this.rng),
      agents: stepAutonomousAgents(current.agents, this.rng),
      crossSectorRisks: stepCrossSectorRisks(current.crossSectorRisks, this.rng),
      pqcLedger: stepPqcLedgerTelemetry(current.pqcLedger, this.rng),
      timestampUtc: new Date().toISOString().slice(11, 19) + ' UTC',
    };
  }
}

export interface RemoteTelemetryPollResult {
  riskIndices: RiskIndexItem[];
  timestampUtc: string;
  source: 'MOCK_API_ENDPOINT' | 'LOCAL_SIMULATION_FALLBACK';
  endpointLatencyMs: number;
}

/**
 * Fetches updated systemic risk telemetry from the mock /api/telemetry-snapshot
 * endpoint every 60 seconds, with graceful local deterministic fallback when
 * running outside the dev middleware (e.g., static build or unit test).
 */
export async function fetchSystemicRiskTelemetrySnapshot(
  currentIndices: RiskIndexItem[],
  rng: () => number = defaultDeterministicRng
): Promise<RemoteTelemetryPollResult> {
  const startedAt = Date.now();
  try {
    if (typeof fetch === 'function') {
      const response = await fetch('/api/telemetry-snapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ riskIndices: currentIndices }),
      });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data?.riskIndices) && data.riskIndices.length > 0) {
          return {
            riskIndices: data.riskIndices,
            timestampUtc: data.timestampUtc || new Date().toISOString().slice(11, 19) + ' UTC',
            source: 'MOCK_API_ENDPOINT',
            endpointLatencyMs: Math.max(1, Date.now() - startedAt),
          };
        }
      }
    }
  } catch {
    // Fall back cleanly to local telemetry stepping
  }

  return {
    riskIndices: stepRiskIndices(currentIndices, rng),
    timestampUtc: new Date().toISOString().slice(11, 19) + ' UTC',
    source: 'LOCAL_SIMULATION_FALLBACK',
    endpointLatencyMs: Math.max(1, Date.now() - startedAt),
  };
}

export const telemetryService = new TelemetryService(5000);
