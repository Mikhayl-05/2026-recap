import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { injectHeadMeta } from '../src/lib/seo/serverMeta';
import { createApiApp, resolveRequestPageMeta } from '../src/server/createApp';

const app = createApiApp();

function resolveHtmlTemplatePath(): string {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'index.html'),
    path.resolve(process.cwd(), 'index.html'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return candidates[0];
}

app.get('*', (req: Request, res: Response) => {
  try {
    const htmlPath = resolveHtmlTemplatePath();
    const template = fs.readFileSync(htmlPath, 'utf8');
    const meta = resolveRequestPageMeta(req);
    const html = injectHeadMeta(template, meta);
    res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(html);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Halaman tidak dapat dimuat';
    res.status(500).setHeader('Content-Type', 'text/plain; charset=utf-8').send(msg);
  }
});

export default app;
