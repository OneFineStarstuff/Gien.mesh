import { defineConfig, Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import {
  analyzeRegulatoryFriction,
  analyzeSearchGrounding,
  generateScenarioRecommendation,
} from './src/server/geminiInsightService.ts';
import { computeScenarioSimulation } from './src/utils/scenarioPlannerEngine.ts';
import { createSeededRng } from './src/utils/prng.ts';

const telemetryEndpointRng = createSeededRng(0x20261124);

function regulatoryInsightApiPlugin(): Plugin {
  return {
    name: 'regulatory-insight-api',
    configureServer(server) {
      server.middlewares.use('/api/search-grounding', async (req, res) => {
        if (req.method === 'GET') {
          const url = new URL(req.url || '', 'http://localhost:3000');
          const query = url.searchParams.get('q') || 'global DevSecOps standards AI governance 2026';
          const result = await analyzeSearchGrounding(query);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result));
          return;
        }

        if (req.method === 'POST') {
          let body = '';
          req.setEncoding('utf8');
          req.on('data', chunk => { body += chunk; });
          req.on('end', async () => {
            try {
              const payload = body ? JSON.parse(body) : {};
              const result = await analyzeSearchGrounding(payload.query);
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
            } catch (err: any) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: err.message || 'Search grounding failed' }));
            }
          });
          return;
        }

        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Method not allowed' }));
      });

      server.middlewares.use('/api/regulatory-insight', async (req, res) => {
        if (req.method === 'GET') {
          const result = await analyzeRegulatoryFriction({ activePersona: 'REGULATOR' });
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result));
          return;
        }

        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let body = '';
        req.setEncoding('utf8');
        req.on('data', chunk => {
          body += chunk;
        });

        req.on('end', async () => {
          try {
            const payload = body ? JSON.parse(body) : {};
            const result = await analyzeRegulatoryFriction(payload);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(result));
          } catch (error: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: error.message || 'Regulatory friction analysis failed' }));
          }
        });
      });
      server.middlewares.use('/api/telemetry-snapshot', async (req, res) => {
        const nowUtc = new Date().toISOString().slice(11, 19) + ' UTC';
        if (req.method === 'GET') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              timestampUtc: nowUtc,
              source: 'MOCK_API_ENDPOINT',
              sampleMetrics: {
                s_sys: Number((0.236 + telemetryEndpointRng() * 0.018).toFixed(3)),
                p_doom: Number((0.000038 + telemetryEndpointRng() * 0.000008).toFixed(6)),
                delta_drift: Number((0.016 + telemetryEndpointRng() * 0.008).toFixed(3)),
              },
            })
          );
          return;
        }

        if (req.method === 'POST') {
          let body = '';
          req.setEncoding('utf8');
          req.on('data', chunk => { body += chunk; });
          req.on('end', async () => {
            try {
              const payload = body ? JSON.parse(body) : {};
              const inputIndices = Array.isArray(payload.riskIndices) ? payload.riskIndices : [];
              const { stepRiskIndices } = await import('./src/utils/telemetrySimulationEngine.ts');
              const updatedIndices = inputIndices.length > 0 ? stepRiskIndices(inputIndices) : [];
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  timestampUtc: nowUtc,
                  source: 'MOCK_API_ENDPOINT',
                  riskIndices: updatedIndices,
                })
              );
            } catch (err: any) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: err.message || 'Telemetry snapshot failed' }));
            }
          });
          return;
        }

        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Method not allowed' }));
      });

      server.middlewares.use('/api/scenario-recommendation', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let body = '';
        req.setEncoding('utf8');
        req.on('data', chunk => { body += chunk; });
        req.on('end', async () => {
          try {
            const payload = body ? JSON.parse(body) : {};
            const config = payload.config;
            if (!config || typeof config !== 'object') {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Missing simulation config payload' }));
              return;
            }
            const outcome = payload.outcome || computeScenarioSimulation(config);
            const recommendation = await generateScenarioRecommendation(config, outcome);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(recommendation));
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message || 'Scenario recommendation failed' }));
          }
        });
      });
    }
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
