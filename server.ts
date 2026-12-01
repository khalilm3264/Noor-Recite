import 'dotenv/config';
import { createApiApp } from './server/api.ts';
import { precompressedStatic, staticCacheHeaders } from './server/staticAssets.ts';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const parsedPort = Number(process.env.PORT);
const PORT = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 3000;
async function startServer() {
  const app = createApiApp(process.env);
  const distDir = path.resolve(__dirname, 'dist');
  const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    (process.env.NODE_ENV !== 'development' && hasDistBuild);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const disableClientWsPlugin = {
      name: 'disable-vite-client-ws',
      enforce: 'post' as const,
      transform(code: string, id: string) {
        const cleanId = id.split('?')[0].replace(/\\/g, '/');
        if (cleanId.endsWith('/vite/dist/client/client.mjs')) {
          return {
            code: code.replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* WebSocket transport disabled while HMR/WS are disabled */'
            ),
            map: null,
          };
        }
        return null;
      },
    };

    const vite = await createViteServer({
      plugins: [disableClientWsPlugin],
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(precompressedStatic(distDir));
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => staticCacheHeaders(res, filePath, distDir),
      })
    );
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Noor Recite server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
