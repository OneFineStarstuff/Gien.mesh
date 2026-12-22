import { describe, it, expect, afterEach } from 'vitest';
import { resolveRateLimitConfigFromEnv } from '../server/rateLimitMiddleware.ts';
import { verifyServerGeminiKey } from '../server/geminiInsightService.ts';
import { buildRegulatorSignoffDossierPayload } from '../utils/regulatorSignoffPdfDossier.ts';
import { PREDEFINED_INDEX_THRESHOLDS } from '../utils/riskThresholdMonitor.ts';
import { SYSTEMIC_TELEMETRY_12_INDICES } from '../data/sentinelGovernanceReportData.ts';
import { createSharedApiRouter } from '../server/apiRouter.ts';
import type { IncomingMessage, ServerResponse } from 'node:http';

describe('Server-side AI Key Verification & Regulator Sign-Off Dossier', () => {
  const originalGeminiKey = process.env.GEMINI_API_KEY;
  const originalApiKey = process.env.API_KEY;

  afterEach(() => {
    if (originalGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGeminiKey;
    if (originalApiKey === undefined) delete process.env.API_KEY;
    else process.env.API_KEY = originalApiKey;
  });

  it('registers rate-limit and quota policy for /api/verify-gemini-key', () => {
    const cfg = resolveRateLimitConfigFromEnv({});
    const policy = cfg.policies['/api/verify-gemini-key'];
    expect(policy).toBeDefined();
    expect(policy.maxRequestsPerWindow).toBe(10);
    expect(policy.dailyQuota).toBe(100);
  });

  it('reports NOT_CONFIGURED when server key is absent and never leaks key values in status mode', async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.API_KEY;

    const missing = await verifyServerGeminiKey({ runLiveTest: false });
    expect(missing.configured).toBe(false);
    expect(missing.verified).toBe(false);
    expect(missing.status).toBe('NOT_CONFIGURED');

    const fakeSecret = 'TEST_ONLY_NON_CREDENTIAL_STRING_9988';
    process.env.GEMINI_API_KEY = fakeSecret;
    const configured = await verifyServerGeminiKey({ runLiveTest: false });
    expect(configured.configured).toBe(true);
    expect(configured.status).toBe('CONFIGURED_UNCHECKED');
    expect(JSON.stringify(configured)).not.toContain(fakeSecret);
  });

  it('builds deterministic Regulator Sign-Off PDF payload with Merkle hashes and audit rows', () => {
    const payload = buildRegulatorSignoffDossierPayload({
      filingRef: 'SGR-028-TEST',
      state: {
        role: 'REGULATOR',
        phase: 'Phase VI-δ',
        evaluationWindow: '24h',
        computeMode: 'BASELINE',
        killSwitchArmed: false,
      },
      riskIndices: [
        {
          id: 's_sys',
          name: 'Systemic Risk Score',
          symbol: 'S_sys',
          value: 0.242,
          threshold: 0.35,
          status: 'NOMINAL',
          unit: 'ratio',
          trend: [0.23, 0.24, 0.242],
          description: 'Composite systemic risk',
          regulatoryMappings: ['EU AI Act Art. 9'],
          methodology: 'Weighted systemic composite',
          contributingFactors: ['Liquidity'],
          remediationTriggers: 'Throttle autonomous volume',
        },
        {
          id: 'p_doom',
          name: 'Existential Risk',
          symbol: 'p(doom)',
          value: 0.000042,
          threshold: 0.001,
          status: 'NOMINAL',
          unit: 'prob',
          trend: [0.00004, 0.000042],
          description: 'Composite risk estimate',
          regulatoryMappings: ['DORA Art. 17'],
          methodology: 'Monte Carlo upper bound',
          contributingFactors: ['Alignment drift'],
          remediationTriggers: 'Engage safeguard mode',
        },
      ],
      agents: [
        {
          id: 'ASA-01',
          role: 'Monitor',
          cluster: 'EU-CORE',
          driftDelta: 0.012,
          containmentStatus: 'NOMINAL',
          interventions24h: 0,
        } as never,
      ],
      crossSectorRisks: [
        {
          sector: 'Interbank Clearing',
          category: 'Finance',
          riskScore: 42,
          contagionVelocity: 18,
          exposureBln: 450,
          status: 'NOMINAL',
        },
      ],
      regulatoryAuditLog: [
        {
          id: 'AUD-1',
          timestamp: '2026-12-22 12:00:00 UTC',
          actorRole: 'REGULATOR',
          delegateName: 'Lead Officer',
          institutionCode: 'ECB-01',
          source: 'OSCAL_SCAN',
          action: 'VALIDATION_PASSED',
          target: 'CD-01',
          outcome: 'PASSED',
          summary: 'Verified continuous control baseline.',
          merkleDigest: '0xabc123456789abcdef',
        } as never,
      ],
      generatedAtIso: '2026-12-22T12:00:00.000Z',
    });

    expect(payload.schemaVersion).toBe('GIEN-REGULATOR-SIGNOFF-DOSSIER-v1.0');
    expect(payload.riskIndexHashes).toHaveLength(2);
    expect(payload.auditRows).toHaveLength(1);
    expect(payload.cryptographicBundle.combinedBundleMerkleRoot).toMatch(/^0x[0-9a-f]+$/i);
    expect(payload.cryptographicBundle.signatureDigest).toMatch(/^ML-DSA-65::0x/);
  });

  it('keeps SYSTEMIC_TELEMETRY_12_INDICES ceilings synchronized with PREDEFINED_INDEX_THRESHOLDS', () => {
    const symbolToId: Record<string, string> = {
      'S_sys': 's_sys',
      'G-SRI': 'g_sri',
      'C-SRI': 'c_sri',
      'CGR-I': 'cgr_i',
      'CCR-I': 'ccr_i',
      'G-SRI-VII': 'g_sri_vii',
      'A-SRI': 'a_sri',
      'P-SRI': 'p_sri',
      'p(doom)': 'p_doom',
      'p(doom)_kernel': 'p_doom_kernel',
      'Δ_drift': 'delta_drift',
      'Δ_OSCAL': 'delta_oscal',
    };

    for (const row of SYSTEMIC_TELEMETRY_12_INDICES) {
      const id = symbolToId[row.symbol];
      expect(id).toBeDefined();
      expect(Number(row.ceiling)).toBeCloseTo(PREDEFINED_INDEX_THRESHOLDS[id], 6);
    }
  });

  it('routes /api/rate-limit-status, /api/verify-gemini-key, and unknown /api/* paths via shared apiRouter', async () => {
    const router = createSharedApiRouter({});

    const invoke = async (method: string, url: string) => {
      const headers: Record<string, string> = {};
      let body = '';
      const res = {
        statusCode: 200,
        setHeader(k: string, v: string) {
          headers[k.toLowerCase()] = v;
        },
        end(s: string) {
          body = s;
        },
      } as unknown as ServerResponse;

      const req = {
        method,
        url,
        headers: {},
        socket: { remoteAddress: '127.0.0.1' },
      } as unknown as IncomingMessage;

      const handled = await router.handleApiRequest(req, res);
      return { handled, statusCode: res.statusCode, body: body ? JSON.parse(body) : null };
    };

    const nonApi = await invoke('GET', '/dashboard');
    expect(nonApi.handled).toBe(false);

    const statusRes = await invoke('GET', '/api/rate-limit-status');
    expect(statusRes.handled).toBe(true);
    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.body).toHaveProperty('endpoints');

    const keyRes = await invoke('GET', '/api/verify-gemini-key');
    expect(keyRes.handled).toBe(true);
    expect(keyRes.statusCode).toBe(200);
    expect(keyRes.body).toHaveProperty('status');

    const notFound = await invoke('GET', '/api/does-not-exist');
    expect(notFound.handled).toBe(true);
    expect(notFound.statusCode).toBe(404);
  });
});
