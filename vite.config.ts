import { defineConfig, Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import {
  analyzeRegulatoryFriction,
  analyzeSearchGrounding,
  generateScenarioRecommendation,
} from './src/server/geminiInsightService.ts';
import {
  ApiRateLimitQuotaStore,
  enforceRateLimitAndQuota,
  extractClientKey,
  readBoundedJsonBody,
  resolveRateLimitConfigFromEnv,
} from './src/server/rateLimitMiddleware.ts';
import { computeScenarioSimulation } from './src/utils/scenarioPlannerEngine.ts';
import { createSeededRng } from './src/utils/prng.ts';

const telemetryEndpointRng = createSeededRng(0x20261124);

function sendJson(res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (s: string) => void }, statusCode: number, body: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

function regulatoryInsightApiPlugin(): Plugin {
  const rateLimitConfig = resolveRateLimitConfigFromEnv(process.env);
  const quotaStore = new ApiRateLimitQuotaStore(rateLimitConfig);

  return {
    name: 'regulatory-insight-api',
    configureServer(server) {
      server.middlewares.use('/api/rate-limit-status', (req, res) => {
        if (req.method !== 'GET') {
          sendJson(res, 405, { error: 'Method not allowed' });
          return;
        }
        const clientKey = extractClientKey(req);
        sendJson(res, 200, quotaStore.getClientStatus(clientKey));
      });

      server.middlewares.use('/api/search-grounding', async (req, res) => {
        if (!enforceRateLimitAndQuota(quotaStore, '/api/search-grounding', req, res)) {
          return;
        }

        if (req.method === 'GET') {
          try {
            const url = new URL(req.url || '', 'http://localhost:3000');
            const query = (url.searchParams.get('q') || 'global DevSecOps standards AI governance 2026').slice(0, 300);
            const result = await analyzeSearchGrounding(query);
            sendJson(res, 200, result);
          } catch {
            sendJson(res, 500, { error: 'Search grounding failed' });
          }
          return;
        }

        if (req.method === 'POST') {
          const parsedBody = await readBoundedJsonBody(req, rateLimitConfig.maxBodyBytes);
          if (!parsedBody.ok) {
            sendJson(res, parsedBody.statusCode, { error: parsedBody.error });
            return;
          }
          try {
            const rawQuery = typeof parsedBody.data.query === 'string' ? parsedBody.data.query.slice(0, 300) : undefined;
            const result = await analyzeSearchGrounding(rawQuery);
            sendJson(res, 200, result);
          } catch {
            sendJson(res, 500, { error: 'Search grounding failed' });
          }
          return;
        }

        sendJson(res, 405, { error: 'Method not allowed' });
      });

      server.middlewares.use('/api/regulatory-insight', async (req, res) => {
        if (!enforceRateLimitAndQuota(quotaStore, '/api/regulatory-insight', req, res)) {
          return;
        }

        if (req.method === 'GET') {
          try {
            const result = await analyzeRegulatoryFriction({ activePersona: 'REGULATOR' });
            sendJson(res, 200, result);
          } catch {
            sendJson(res, 500, { error: 'Regulatory friction analysis failed' });
          }
          return;
        }

        if (req.method !== 'POST') {
          sendJson(res, 405, { error: 'Method not allowed' });
          return;
        }

        const parsedBody = await readBoundedJsonBody(req, rateLimitConfig.maxBodyBytes);
        if (!parsedBody.ok) {
          sendJson(res, parsedBody.statusCode, { error: parsedBody.error });
          return;
        }

        try {
          const result = await analyzeRegulatoryFriction(parsedBody.data);
          sendJson(res, 200, result);
        } catch {
          sendJson(res, 500, { error: 'Regulatory friction analysis failed' });
        }
      });

      server.middlewares.use('/api/telemetry-snapshot', async (req, res) => {
        if (!enforceRateLimitAndQuota(quotaStore, '/api/telemetry-snapshot', req, res)) {
          return;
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
          return;
        }

        if (req.method === 'POST') {
          const parsedBody = await readBoundedJsonBody(req, rateLimitConfig.maxBodyBytes);
          if (!parsedBody.ok) {
            sendJson(res, parsedBody.statusCode, { error: parsedBody.error });
            return;
          }
          try {
            const inputIndices = Array.isArray(parsedBody.data.riskIndices)
              ? parsedBody.data.riskIndices
              : [];
            const { stepRiskIndices } = await import('./src/utils/telemetrySimulationEngine.ts');
            const updatedIndices = inputIndices.length > 0 ? stepRiskIndices(inputIndices) : [];
            sendJson(res, 200, {
              timestampUtc: nowUtc,
              source: 'MOCK_API_ENDPOINT',
              riskIndices: updatedIndices,
            });
          } catch {
            sendJson(res, 500, { error: 'Telemetry snapshot failed' });
          }
          return;
        }

        sendJson(res, 405, { error: 'Method not allowed' });
      });

      server.middlewares.use('/api/scenario-recommendation', async (req, res) => {
        if (!enforceRateLimitAndQuota(quotaStore, '/api/scenario-recommendation', req, res)) {
          return;
        }

        if (req.method !== 'POST') {
          sendJson(res, 405, { error: 'Method not allowed' });
          return;
        }

        const parsedBody = await readBoundedJsonBody(req, rateLimitConfig.maxBodyBytes);
        if (!parsedBody.ok) {
          sendJson(res, parsedBody.statusCode, { error: parsedBody.error });
          return;
        }

        try {
          const config = parsedBody.data.config as Parameters<typeof computeScenarioSimulation>[0] | undefined;
          if (!config || typeof config !== 'object') {
            sendJson(res, 400, { error: 'Missing simulation config payload' });
            return;
          }
          const outcome = (parsedBody.data.outcome || computeScenarioSimulation(config)) as Parameters<typeof generateScenarioRecommendation>[1];
          const recommendation = await generateScenarioRecommendation(config, outcome);
          sendJson(res, 200, recommendation);
        } catch {
          sendJson(res, 500, { error: 'Scenario recommendation failed' });
        }
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [
    tailwindcss(),
    regulatoryInsightApiPlugin(),
  ],
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
});
