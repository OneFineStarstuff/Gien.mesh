import { defineConfig, Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { createSharedApiRouter } from './src/server/apiRouter.ts';

function regulatoryInsightApiPlugin(): Plugin {
  const apiRouter = createSharedApiRouter(process.env);

  return {
    name: 'regulatory-insight-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        try {
          const handled = await apiRouter.handleApiRequest(req, res);
          if (!handled) next();
        } catch (err) {
          next(err);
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
