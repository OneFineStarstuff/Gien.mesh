import { computeSimulatedMerkleRoot } from './cryptoSim.ts';
import { seededHex } from './prng.ts';
import type { AutonomousAgent, RiskIndexItem } from '../types/index.ts';
import type { CapturedErrorLogEntry } from './errorLogger.ts';
import type { PqcLedgerTelemetry } from './telemetrySimulationEngine.ts';

export type DiagnosticsCheckState = 'UNCHECKED' | 'CHECKING' | 'ONLINE' | 'DEGRADED' | 'OFFLINE';

export interface DiagnosticsServiceEvidenceItem {
  id: string;
  label: string;
  target: string;
  state: DiagnosticsCheckState;
  latencyMs: number | null;
  detail: string;
  checkedAtUtc: string | null;
}

export interface DiagnosticsEvidenceInput {
  meshStatus: string;
  isOnline: boolean;
  isStreaming: boolean;
  streamingSpeedMs: number;
  streamTransportMode?: string;
  isPollingEnabled: boolean;
  pollCount: number;
  currentLatencyMs: number;
  p95LatencyMs: number;
  eventsPerSec: number;
  throughputKbps: number;
  txProofRate: number;
  lastTickTimestamp: string;
  lastPollTimestamp: string;
  pqcLedgerTelemetry: PqcLedgerTelemetry;
  riskIndices: RiskIndexItem[];
  agents: AutonomousAgent[];
  deepChecks: DiagnosticsServiceEvidenceItem[];
  crashLogs: CapturedErrorLogEntry[];
  auditorRole?: string;
  governancePhase?: string;
  generatedAtIso?: string;
}

export interface SignedDiagnosticsEvidenceBundle {
  schemaVersion: 'GIEN-HEALTH-EVIDENCE-v1.0';
  bundleId: string;
  generatedAtUtc: string;
  auditorContext: {
    role: string;
    governancePhase: string;
    classification: 'SUPERVISORY_COMPLIANCE_EVIDENCE';
  };
  overallHealthVerdict: 'HEALTHY' | 'DEGRADED' | 'OFFLINE';
  telemetryHealth: {
    meshStatus: string;
    browserOnline: boolean;
    streamingActive: boolean;
    streamingCadenceMs: number;
    streamTransportMode: string;
    pollingEnabled: boolean;
    pollCount: number;
    enclaveLatencyMs: number;
    p95LatencyCeilingMs: number;
    eventsPerSec: number;
    throughputKbps: number;
    zkmlProofRatePerSec: number;
    lastTickTimestamp: string;
    lastPollTimestamp: string;
  };
  pqcIntegritySnapshot: {
    blockHeight: number;
    integrityPct: number;
    txCountLastBlock: number;
    merkleRoot: string;
    pqcSignatureValid: boolean;
    lastSealUtc: string;
  };
  riskIndicatorSummary: {
    trackedIndicesCount: number;
    criticalCount: number;
    elevatedCount: number;
    sSys: number | null;
    gSri: number | null;
    pDoom: number | null;
    deltaDrift: number | null;
    quarantinedAgentsCount: number;
    totalAgentsCount: number;
  };
  serviceConnectivityMatrix: DiagnosticsServiceEvidenceItem[];
  trappedCrashSummary: {
    totalCount: number;
    recentEntries: Array<{
      id: string;
      timestampUtc: string;
      route: string;
      source: string;
      name: string;
      message: string;
    }>;
  };
  cryptographicProof: {
    hashAlgorithm: 'SHA-256';
    signatureAlgorithm: 'ML-DSA-65-ATTESTATION-TAG';
    payloadSha256Hex: string;
    merkleAnchorRoot: string;
    signatureTag: string;
    verificationNote: string;
  };
}

function stableCanonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableCanonicalStringify).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map(k => `${JSON.stringify(k)}:${stableCanonicalStringify(obj[k])}`).join(',')}}`;
}

async function computeSha256Hex(input: string): Promise<string> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    try {
      const encoded = new TextEncoder().encode(input);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fallback below when subtle crypto is unavailable in restricted contexts
    }
  }
  return seededHex(64, `sha256-fallback:${input}`);
}

/**
 * Pure verdict evaluator across browser connectivity and deep service probes.
 */
export function deriveOverallHealthVerdict(
  isOnline: boolean,
  deepChecks: DiagnosticsServiceEvidenceItem[]
): 'HEALTHY' | 'DEGRADED' | 'OFFLINE' {
  if (!isOnline) return 'OFFLINE';
  const checked = deepChecks.filter(c => c.state !== 'UNCHECKED' && c.state !== 'CHECKING');
  if (checked.some(c => c.state === 'OFFLINE')) return 'DEGRADED';
  if (checked.some(c => c.state === 'DEGRADED')) return 'DEGRADED';
  return 'HEALTHY';
}

/**
 * Builds and signs a canonical JSON evidence bundle for compliance auditors.
 */
export async function buildSignedDiagnosticsEvidenceBundle(
  input: DiagnosticsEvidenceInput
): Promise<SignedDiagnosticsEvidenceBundle> {
  const generatedAtUtc = input.generatedAtIso ?? new Date().toISOString();
  const findRisk = (id: string): number | null => {
    const match = input.riskIndices.find(r => r.id === id);
    return match ? match.value : null;
  };

  const unsignedBody = {
    schemaVersion: 'GIEN-HEALTH-EVIDENCE-v1.0' as const,
    bundleId: `HEV-${generatedAtUtc.slice(0, 10).replace(/-/g, '')}-${seededHex(8, `${generatedAtUtc}|${input.pollCount}|${input.currentLatencyMs}`).toUpperCase()}`,
    generatedAtUtc,
    auditorContext: {
      role: input.auditorRole || 'REGULATOR',
      governancePhase: input.governancePhase || 'Phase VI-δ',
      classification: 'SUPERVISORY_COMPLIANCE_EVIDENCE' as const,
    },
    overallHealthVerdict: deriveOverallHealthVerdict(input.isOnline, input.deepChecks),
    telemetryHealth: {
      meshStatus: input.meshStatus,
      browserOnline: input.isOnline,
      streamingActive: input.isStreaming,
      streamingCadenceMs: input.streamingSpeedMs,
      streamTransportMode: input.streamTransportMode || 'LOCAL_SIMULATION',
      pollingEnabled: input.isPollingEnabled,
      pollCount: input.pollCount,
      enclaveLatencyMs: input.currentLatencyMs,
      p95LatencyCeilingMs: input.p95LatencyMs,
      eventsPerSec: input.eventsPerSec,
      throughputKbps: input.throughputKbps,
      zkmlProofRatePerSec: input.txProofRate,
      lastTickTimestamp: input.lastTickTimestamp,
      lastPollTimestamp: input.lastPollTimestamp,
    },
    pqcIntegritySnapshot: {
      blockHeight: input.pqcLedgerTelemetry.blockHeight,
      integrityPct: input.pqcLedgerTelemetry.integrityPct,
      txCountLastBlock: input.pqcLedgerTelemetry.txCountLastBlock,
      merkleRoot: input.pqcLedgerTelemetry.merkleRoot,
      pqcSignatureValid: input.pqcLedgerTelemetry.pqcSignatureValid,
      lastSealUtc: input.pqcLedgerTelemetry.lastSealUtc,
    },
    riskIndicatorSummary: {
      trackedIndicesCount: input.riskIndices.length,
      criticalCount: input.riskIndices.filter(r => r.status === 'CRITICAL').length,
      elevatedCount: input.riskIndices.filter(r => r.status === 'ELEVATED').length,
      sSys: findRisk('s_sys'),
      gSri: findRisk('g_sri'),
      pDoom: findRisk('p_doom'),
      deltaDrift: findRisk('delta_drift'),
      quarantinedAgentsCount: input.agents.filter(a => a.containmentStatus !== 'NOMINAL').length,
      totalAgentsCount: input.agents.length,
    },
    serviceConnectivityMatrix: input.deepChecks.map(c => ({
      id: c.id,
      label: c.label,
      target: c.target,
      state: c.state,
      latencyMs: c.latencyMs,
      detail: c.detail.slice(0, 280),
      checkedAtUtc: c.checkedAtUtc,
    })),
    trappedCrashSummary: {
      totalCount: input.crashLogs.length,
      recentEntries: input.crashLogs.slice(0, 25).map(e => ({
        id: e.id,
        timestampUtc: e.timestampUtc,
        route: e.route,
        source: e.source,
        name: e.name.slice(0, 80),
        message: e.message.slice(0, 240),
      })),
    },
  };

  const canonical = stableCanonicalStringify(unsignedBody);
  const payloadSha256Hex = await computeSha256Hex(canonical);
  const leafHashes = [
    payloadSha256Hex,
    seededHex(64, `${input.pqcLedgerTelemetry.merkleRoot}|${unsignedBody.bundleId}`),
    ...input.deepChecks.map(c => seededHex(64, `${c.id}|${c.state}|${c.checkedAtUtc || 'none'}`)),
  ];
  const merkleAnchorRoot = computeSimulatedMerkleRoot(leafHashes);
  const signatureTag = `ML-DSA-65:${seededHex(32, `${payloadSha256Hex}|${merkleAnchorRoot}`)}`;

  return {
    ...unsignedBody,
    cryptographicProof: {
      hashAlgorithm: 'SHA-256',
      signatureAlgorithm: 'ML-DSA-65-ATTESTATION-TAG',
      payloadSha256Hex,
      merkleAnchorRoot,
      signatureTag,
      verificationNote:
        'Canonical JSON digest computed with SHA-256 and anchored to a deterministic Merkle root with simulated ML-DSA-65 supervisory attestation tag.',
    },
  };
}

/**
 * Triggers a browser file download of the signed diagnostics JSON evidence bundle.
 */
export async function exportDiagnosticsEvidenceJson(
  input: DiagnosticsEvidenceInput
): Promise<{ filename: string; bundle: SignedDiagnosticsEvidenceBundle }> {
  const bundle = await buildSignedDiagnosticsEvidenceBundle(input);
  const dateStamp = bundle.generatedAtUtc.slice(0, 10);
  const filename = `GIEN-Diagnostics-Evidence-${dateStamp}-${bundle.bundleId.slice(-8)}.json`;

  if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(href);
  }

  return { filename, bundle };
}
