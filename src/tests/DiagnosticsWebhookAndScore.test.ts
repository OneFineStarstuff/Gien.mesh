import { describe, expect, it } from 'vitest';
import { EventEmitter } from 'node:events';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  buildSignedDiagnosticsEvidenceBundle,
  deriveOverallHealthVerdict,
} from '../utils/diagnosticsEvidenceExporter.ts';
import {
  buildCanonicalSignedMessage,
  buildWebhookTestPayload,
  computeHmacSha256Hex,
  timingSafeHexEqual,
  verifyWebhookHmacSignature,
} from '../utils/webhookHmacVerifier.ts';
import {
  applyGovernanceActivityScore,
  computeScoreBreakdown,
  createInitialGameState,
} from '../utils/governanceGameEngine.ts';
import { createSharedApiRouter } from '../server/apiRouter.ts';
import { RISK_INDICES_DATA, AUTONOMOUS_AGENTS } from '../data/mockData.ts';
import { INITIAL_PQC_LEDGER_TELEMETRY } from '../utils/telemetrySimulationEngine.ts';

describe('Diagnostics Signed JSON Evidence Bundle', () => {
  it('computes deterministic SHA-256 digest, Merkle anchor, and verdict', async () => {
    const input = {
      meshStatus: 'CONNECTED',
      isOnline: true,
      isStreaming: true,
      streamingSpeedMs: 5000,
      streamTransportMode: 'SSE_LIVE',
      isPollingEnabled: true,
      pollCount: 4,
      currentLatencyMs: 18,
      p95LatencyMs: 34,
      eventsPerSec: 42.5,
      throughputKbps: 78.2,
      txProofRate: 42.6,
      lastTickTimestamp: '12:00:00 UTC',
      lastPollTimestamp: '12:00:00 UTC',
      pqcLedgerTelemetry: INITIAL_PQC_LEDGER_TELEMETRY,
      riskIndices: RISK_INDICES_DATA,
      agents: AUTONOMOUS_AGENTS,
      deepChecks: [
        {
          id: 'api-telemetry',
          label: 'Telemetry Snapshot API',
          target: 'GET /api/telemetry-snapshot',
          state: 'ONLINE' as const,
          latencyMs: 12,
          detail: 'HTTP 200 OK',
          checkedAtUtc: '12:00:00 UTC',
        },
      ],
      crashLogs: [],
      auditorRole: 'REGULATOR',
      governancePhase: 'Phase VI-δ',
      generatedAtIso: '2026-12-23T12:00:00.000Z',
    };

    const a = await buildSignedDiagnosticsEvidenceBundle(input);
    const b = await buildSignedDiagnosticsEvidenceBundle(input);

    expect(a.schemaVersion).toBe('GIEN-HEALTH-EVIDENCE-v1.0');
    expect(a.overallHealthVerdict).toBe('HEALTHY');
    expect(a.cryptographicProof.payloadSha256Hex).toMatch(/^[0-9a-f]{64}$/);
    expect(a.cryptographicProof.payloadSha256Hex).toBe(b.cryptographicProof.payloadSha256Hex);
    expect(a.cryptographicProof.signatureTag).toBe(b.cryptographicProof.signatureTag);
    expect(a.cryptographicProof.merkleAnchorRoot).toMatch(/^0x[0-9a-f]{64}$/);

    expect(deriveOverallHealthVerdict(false, input.deepChecks)).toBe('OFFLINE');
    expect(
      deriveOverallHealthVerdict(true, [{ ...input.deepChecks[0], state: 'DEGRADED' }])
    ).toBe('DEGRADED');
  });
});

describe('Webhook HMAC-SHA256 Signer & Verifier (RFC 4231)', () => {
  it('matches official RFC 4231 Test Case #2 vector', () => {
    const mac = computeHmacSha256Hex('Jefe', 'what do ya want for nothing?');
    expect(mac).toBe('5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843');
    expect(timingSafeHexEqual(mac, mac.toUpperCase())).toBe(true);
    expect(timingSafeHexEqual(mac, '0'.repeat(64))).toBe(false);
  });

  it('verifies crafted JSON webhook payloads and rejects tampering', () => {
    const timestampUtc = '2026-12-23T12:00:00.000Z';
    const secret = 'sandbox-test-key-01';
    const rawJsonBody = JSON.stringify(
      buildWebhookTestPayload({
        eventType: 'SYSTEMIC_RISK_THRESHOLD_BREACH',
        provider: 'SLACK',
        endpointName: 'SecOps Watchdesk',
        severity: 'CRITICAL',
        riskId: 'S_sys',
        measuredValue: '0.382',
        thresholdLimit: '0.350',
        summaryMessage: 'Breach test',
        signingKeyId: 'ML-DSA-65-KEY-01',
        timestampUtc,
      }),
      null,
      2
    );
    const sigHex = computeHmacSha256Hex(secret, buildCanonicalSignedMessage(timestampUtc, rawJsonBody));

    const validRes = verifyWebhookHmacSignature({
      secret,
      timestampUtc,
      rawJsonBody,
      providedHeaderOrHex: `sha256=${sigHex}`,
    });
    expect(validRes.valid).toBe(true);

    const tamperedBodyRes = verifyWebhookHmacSignature({
      secret,
      timestampUtc,
      rawJsonBody: rawJsonBody.replace('0.382', '0.381'),
      providedHeaderOrHex: `sha256=${sigHex}`,
    });
    expect(tamperedBodyRes.valid).toBe(false);

    const wrongSecretRes = verifyWebhookHmacSignature({
      secret: 'different-secret',
      timestampUtc,
      rawJsonBody,
      providedHeaderOrHex: `sha256=${sigHex}`,
    });
    expect(wrongSecretRes.valid).toBe(false);
  });
});

describe('Application-Wide Governance Activity Score Tracking', () => {
  it('starts at 0 and awards points idempotently across reviews, compliance, and simulations', () => {
    let state = createInitialGameState();
    expect(state.score).toBe(0);

    const r1 = applyGovernanceActivityScore(state, {
      id: 'ACT_DIAGNOSTICS_EVIDENCE_EXPORT',
      category: 'GOVERNANCE_REVIEW',
      label: 'Diagnostics evidence export',
      points: 50,
    });
    expect(r1.newlyAwarded).toBe(true);
    expect(r1.pointsAwarded).toBe(50);
    state = r1.nextState;

    // Duplicate award is blocked idempotently
    const r1Dup = applyGovernanceActivityScore(state, {
      id: 'ACT_DIAGNOSTICS_EVIDENCE_EXPORT',
      category: 'GOVERNANCE_REVIEW',
      label: 'Diagnostics evidence export',
      points: 50,
    });
    expect(r1Dup.newlyAwarded).toBe(false);
    expect(r1Dup.pointsAwarded).toBe(0);

    const r2 = applyGovernanceActivityScore(state, {
      id: 'ACT_COMPLIANCE_MATRIX_VERIFY',
      category: 'COMPLIANCE_VERIFIED',
      label: 'Matrix verified',
      points: 100,
    });
    state = r2.nextState;

    const r3 = applyGovernanceActivityScore(state, {
      id: 'ACT_SCENARIO_SIMULATION_RUN',
      category: 'SIMULATION_COMPLETED',
      label: 'Scenario simulation',
      points: 100,
    });
    state = r3.nextState;

    expect(state.score).toBe(250);
    const breakdown = computeScoreBreakdown(state);
    expect(breakdown.governanceReviewPoints).toBe(50);
    expect(breakdown.complianceVerifiedPoints).toBe(100);
    expect(breakdown.simulationPoints).toBe(100);
    expect(breakdown.completedActivitiesCount).toBe(3);
  });
});

describe('SSE /api/telemetry-stream endpoint', () => {
  it('streams initial telemetry frame and cleans up on close', async () => {
    const router = createSharedApiRouter({});
    const req = new EventEmitter() as IncomingMessage;
    req.url = '/api/telemetry-stream';
    req.method = 'GET';
    req.headers = {};
    req.socket = { remoteAddress: '127.0.0.1' } as IncomingMessage['socket'];

    const chunks: string[] = [];
    const headers: Record<string, string> = {};
    const res = new EventEmitter() as ServerResponse & { statusCode: number; writableEnded: boolean; destroyed: boolean };
    res.statusCode = 0;
    res.writableEnded = false;
    res.destroyed = false;
    res.setHeader = ((k: string, v: string) => {
      headers[k.toLowerCase()] = String(v);
      return res;
    }) as ServerResponse['setHeader'];
    res.write = ((chunk: string | Buffer) => {
      chunks.push(String(chunk));
      return true;
    }) as ServerResponse['write'];
    res.end = ((chunk?: string | Buffer) => {
      if (chunk) chunks.push(String(chunk));
      res.writableEnded = true;
      return res;
    }) as ServerResponse['end'];

    const handled = await router.handleApiRequest(req, res);
    expect(handled).toBe(true);
    expect(res.statusCode).toBe(200);
    expect(headers['content-type']).toContain('text/event-stream');
    expect(chunks.join('')).toContain('event: telemetry');
    expect(chunks.join('')).toContain('SSE_LIVE_STREAM');

    // Close immediately so no interval leaks
    req.emit('close');
    res.emit('close');
  });
});
