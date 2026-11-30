import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { getBackendMode } from './src/lib/db/repository';
import { injectHeadMeta } from './src/lib/seo/serverMeta';
import { createApiApp, resolveRequestPageMeta } from './src/server/createApp';

const PORT = Number(process.env.PORT || 3000);

async function createAppServer() {
  const app = createApiApp();

  // --------------------------------------------------------------------------
  // VITE / STATIC SPA FALLBACK WITH SERVER-SIDE OG META INJECTION
  // --------------------------------------------------------------------------
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    const distHtmlPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      try {
        const template = fs.readFileSync(distHtmlPath, 'utf8');
        const meta = resolveRequestPageMeta(req);
        const html = injectHeadMeta(template, meta);
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(html);
      } catch {
        res.sendFile(distHtmlPath);
      }
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.get('*', async (req, res, next) => {
      const reqPath = req.path;
      if (
        reqPath.startsWith('/api/') ||
        reqPath.startsWith('/@') ||
        reqPath.startsWith('/src/') ||
        reqPath.startsWith('/node_modules/') ||
        Boolean(path.extname(reqPath)) ||
        'import' in req.query ||
        'url' in req.query ||
        (req.headers.accept && req.headers.accept.includes('javascript'))
      ) {
        return next();
      }
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf8');
        const meta = resolveRequestPageMeta(req);
        const injected = injectHeadMeta(rawHtml, meta);
        const html = await vite.transformIndexHtml(req.originalUrl, injected);
        return res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        return next(err);
      }
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`THE YEAR I LIVED · 2026 berjalan pada http://localhost:${PORT} [mode=${getBackendMode()}]`);
  });
}

createAppServer().catch((err) => {
  console.error('Gagal memulai server:', err);
  process.exit(1);
});
