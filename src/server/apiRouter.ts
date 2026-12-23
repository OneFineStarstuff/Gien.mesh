import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  analyzeRegulatoryFriction,
  analyzeSearchGrounding,
  generateScenarioRecommendation,
  verifyServerGeminiKey,
} from './geminiInsightService.ts';
import {
  ApiRateLimitQuotaStore,
  enforceRateLimitAndQuota,
  extractClientKey,
  readBoundedJsonBody,
  resolveRateLimitConfigFromEnv,
} from './rateLimitMiddleware.ts';
import { computeScenarioSimulation } from '../utils/scenarioPlannerEngine.ts';
import { stepRiskIndices } from '../utils/telemetrySimulationEngine.ts';
import { createSeededRng } from '../utils/prng.ts';

const telemetryEndpointRng = createSeededRng(0x20261124);

export function sendJson(
  res: Pick<ServerResponse, 'statusCode' | 'setHeader' | 'end'>,
  statusCode: number,
  body: unknown
): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export interface SharedApiRouter {
  handleApiRequest: (req: IncomingMessage, res: ServerResponse) => Promise<boolean>;
  quotaStore: ApiRateLimitQuotaStore;
}

/**
 * Shared request handler mounted by both Vite dev middleware (vite.config.ts)
 * and the standalone production server (server.ts) so API behavior, quotas,
 * and security checks stay identical across environments.
 */
const MAX_CONCURRENT_SSE_STREAMS = 25;
const SSE_TICK_INTERVAL_MS = 3000;

export function createSharedApiRouter(
  env: Record<string, string | undefined> = process.env
): SharedApiRouter {
  const rateLimitConfig = resolveRateLimitConfigFromEnv(env);
  const quotaStore = new ApiRateLimitQuotaStore(rateLimitConfig);
  let activeSseStreams = 0;
  let sseBlockHeight = 1849204;
  let sseSeq = 0;

  const handleApiRequest = async (
    req: IncomingMessage,
    res: ServerResponse
  ): Promise<boolean> => {
    const rawUrl = req.url || '/';
    const parsedUrl = new URL(rawUrl, 'http://localhost:3000');
    const pathname = parsedUrl.pathname;

    if (!pathname.startsWith('/api/')) {
      return false;
    }

    if (pathname === '/api/rate-limit-status') {
      if (req.method !== 'GET') {
        sendJson(res, 405, { error: 'Method not allowed' });
        return true;
      }
      const clientKey = extractClientKey(req);
      sendJson(res, 200, quotaStore.getClientStatus(clientKey));
      return true;
    }

    if (pathname === '/api/verify-gemini-key') {
      if (!enforceRateLimitAndQuota(quotaStore, '/api/verify-gemini-key', req, res)) {
        return true;
      }
      if (req.method === 'GET') {
        try {
          const result = await verifyServerGeminiKey({ runLiveTest: false });
          sendJson(res, 200, result);
        } catch {
          sendJson(res, 500, { error: 'Server key status check failed' });
        }
        return true;
      }
      if (req.method === 'POST') {
        const parsedBody = await readBoundedJsonBody(req, rateLimitConfig.maxBodyBytes);
        if (!parsedBody.ok) {
          sendJson(res, parsedBody.statusCode, { error: parsedBody.error });
          return true;
        }
        try {
          const runLiveTest = parsedBody.data.runLiveTest !== false;
          const result = await verifyServerGeminiKey({ runLiveTest });
          sendJson(res, 200, result);
        } catch {
          sendJson(res, 500, { error: 'Server key verification failed' });
        }
        return true;
      }
      sendJson(res, 405, { error: 'Method not allowed' });
      return true;
    }

    if (pathname === '/api/search-grounding') {
      if (!enforceRateLimitAndQuota(quotaStore, '/api/search-grounding', req, res)) {
        return true;
      }
      if (req.method === 'GET') {
        try {
          const query = (
            parsedUrl.searchParams.get('q') || 'global DevSecOps standards AI governance 2026'
          ).slice(0, 300);
          const result = await analyzeSearchGrounding(query);
          sendJson(res, 200, result);
        } catch {
          sendJson(res, 500, { error: 'Search grounding failed' });
        }
        return true;
      }
      if (req.method === 'POST') {
        const parsedBody = await readBoundedJsonBody(req, rateLimitConfig.maxBodyBytes);
        if (!parsedBody.ok) {
          sendJson(res, parsedBody.statusCode, { error: parsedBody.error });
          return true;
        }
        try {
          const rawQuery =
            typeof parsedBody.data.query === 'string'
              ? parsedBody.data.query.slice(0, 300)
              : undefined;
          const result = await analyzeSearchGrounding(rawQuery);
          sendJson(res, 200, result);
        } catch {
          sendJson(res, 500, { error: 'Search grounding failed' });
        }
        return true;
      }
      sendJson(res, 405, { error: 'Method not allowed' });
      return true;
    }

    if (pathname === '/api/regulatory-insight') {
      if (!enforceRateLimitAndQuota(quotaStore, '/api/regulatory-insight', req, res)) {
        return true;
      }
      if (req.method === 'GET') {
        try {
          const result = await analyzeRegulatoryFriction({ activePersona: 'REGULATOR' });
          sendJson(res, 200, result);
        } catch {
          sendJson(res, 500, { error: 'Regulatory friction analysis failed' });
        }
        return true;
      }
      if (req.method !== 'POST') {
        sendJson(res, 405, { error: 'Method not allowed' });
        return true;
      }
      const parsedBody = await readBoundedJsonBody(req, rateLimitConfig.maxBodyBytes);
      if (!parsedBody.ok) {
        sendJson(res, parsedBody.statusCode, { error: parsedBody.error });
        return true;
      }
      try {
        const result = await analyzeRegulatoryFriction(parsedBody.data);
        sendJson(res, 200, result);
      } catch {
        sendJson(res, 500, { error: 'Regulatory friction analysis failed' });
      }
      return true;
    }

    if (pathname === '/api/telemetry-stream') {
      if (req.method !== 'GET') {
        sendJson(res, 405, { error: 'Method not allowed' });
        return true;
      }
      if (!enforceRateLimitAndQuota(quotaStore, '/api/telemetry-stream', req, res)) {
        return true;
      }
      if (activeSseStreams >= MAX_CONCURRENT_SSE_STREAMS) {
        sendJson(res, 503, { error: 'Telemetry stream capacity reached' });
        return true;
      }

      activeSseStreams += 1;
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      if (typeof res.flushHeaders === 'function') {
        res.flushHeaders();
      }

      const emitFrame = () => {
        if (res.writableEnded || res.destroyed) return;
        sseSeq += 1;
        sseBlockHeight += 1;
        const r = telemetryEndpointRng();
        const frame = {
          seq: sseSeq,
          timestampUtc: new Date().toISOString().slice(11, 19) + ' UTC',
          source: 'SSE_LIVE_STREAM',
          metrics: {
            s_sys: Number((0.236 + r * 0.022).toFixed(3)),
            g_sri: Number((0.262 + ((r * 1.3) % 1) * 0.024).toFixed(3)),
            c_sri: Number((0.188 + ((r * 1.7) % 1) * 0.018).toFixed(3)),
            p_doom: Number((0.000038 + r * 0.000009).toFixed(6)),
            delta_drift: Number((0.016 + ((r * 2.1) % 1) * 0.009).toFixed(3)),
          },
          integrity: {
            blockHeight: sseBlockHeight,
            integrityPct: 100.0,
            txCountLastBlock: 132 + Math.floor(r * 28),
            pqcSignatureValid: true,
          },
        };
        res.write(`event: telemetry\ndata: ${JSON.stringify(frame)}\n\n`);
      };

      emitFrame();
      const timer = setInterval(emitFrame, SSE_TICK_INTERVAL_MS);

      let cleanedUp = false;
      const cleanup = () => {
        if (cleanedUp) return;
        cleanedUp = true;
        clearInterval(timer);
        activeSseStreams = Math.max(0, activeSseStreams - 1);
      };

      req.on('close', cleanup);
      req.on('error', cleanup);
      res.on('close', cleanup);
      return true;
    }

    if (pathname === '/api/telemetry-snapshot') {
      if (!enforceRateLimitAndQuota(quotaStore, '/api/telemetry-snapshot', req, res)) {
        return true;
      }
      const nowUtc = new Date().toISOString().slice(11, 19) + ' UTC';
      if (req.method === 'GET') {
        sendJson(res, 200, {
          timestampUtc: nowUtc,
          source: 'MOCK_API_ENDPOINT',
          sampleMetrics: {
            s_sys: Number((0.236 + telemetryEndpointRng() * 0.018).toFixed(3)),
            p_doom: Number((0.000038 + telemetryEndpointRng() * 0.000008).toFixed(6)),
            delta_drift: Number((0.016 + telemetryEndpointRng() * 0.008).toFixed(3)),
          },
        });
        return true;
      }
      if (req.method === 'POST') {
        const parsedBody = await readBoundedJsonBody(req, rateLimitConfig.maxBodyBytes);
        if (!parsedBody.ok) {
          sendJson(res, parsedBody.statusCode, { error: parsedBody.error });
          return true;
        }
        try {
          const inputIndices = Array.isArray(parsedBody.data.riskIndices)
            ? parsedBody.data.riskIndices
            : [];
          const updatedIndices = inputIndices.length > 0 ? stepRiskIndices(inputIndices) : [];
          sendJson(res, 200, {
            timestampUtc: nowUtc,
            source: 'MOCK_API_ENDPOINT',
            riskIndices: updatedIndices,
          });
        } catch {
          sendJson(res, 500, { error: 'Telemetry snapshot failed' });
        }
        return true;
      }
      sendJson(res, 405, { error: 'Method not allowed' });
      return true;
    }

    if (pathname === '/api/scenario-recommendation') {
      if (!enforceRateLimitAndQuota(quotaStore, '/api/scenario-recommendation', req, res)) {
        return true;
      }
      if (req.method !== 'POST') {
        sendJson(res, 405, { error: 'Method not allowed' });
        return true;
      }
      const parsedBody = await readBoundedJsonBody(req, rateLimitConfig.maxBodyBytes);
      if (!parsedBody.ok) {
        sendJson(res, parsedBody.statusCode, { error: parsedBody.error });
        return true;
      }
      try {
        const config = parsedBody.data.config as
          | Parameters<typeof computeScenarioSimulation>[0]
          | undefined;
        if (!config || typeof config !== 'object') {
          sendJson(res, 400, { error: 'Missing simulation config payload' });
          return true;
        }
        const outcome = (parsedBody.data.outcome || computeScenarioSimulation(config)) as Parameters<
          typeof generateScenarioRecommendation
        >[1];
        const recommendation = await generateScenarioRecommendation(config, outcome);
        sendJson(res, 200, recommendation);
      } catch {
        sendJson(res, 500, { error: 'Scenario recommendation failed' });
      }
      return true;
    }

    sendJson(res, 404, { error: 'API endpoint not found' });
    return true;
  };

  return { handleApiRequest, quotaStore };
}
