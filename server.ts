import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  AllowedImageMimes,
  AllowedVideoMimes,
  CalendarEntryInputSchema,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  MonthlyReflectionInputSchema,
  ShareTokenCreateSchema,
  SiteSettingsInputSchema,
  StoryInputSchema,
  YearlyReflectionInputSchema,
} from './src/lib/validations/archive';
import {
  BACKUP_FILENAME,
  buildBackupZipBuffer,
  MAX_RESTORE_ZIP_BYTES,
  parseAndVerifyBackupZip,
} from './src/lib/backup/zipArchive';
import { signSessionToken, verifySessionToken, type SessionPayload } from './src/lib/auth/crypto';
import {
  canVisitorAccessMedia,
  claimOwnerAccount,
  collectBackupPayload,
  ConflictError,
  createCalendarEntry,
  createMediaAsset,
  createShareToken,
  createStory,
  deleteCalendarEntry,
  deleteMediaAsset,
  deleteStory,
  ForbiddenError,
  getAdminDashboardStats,
  getBackendMode,
  getMediaAssetById,
  getOwnerProfile,
  getPublicMonthlyReflection,
  getPublicStoryBySlug,
  getPublicYearlyReflection,
  getSiteSettings,
  getStoryByIdAdmin,
  getStoryByShareToken,
  getYearlyReflectionAdmin,
  hasOwnerProfile,
  listAllCalendarEntriesAdmin,
  listAllMonthlyReflectionsAdmin,
  listAllStoriesAdmin,
  listCategories,
  listMediaAssets,
  listPublicCalendarEntries,
  listPublicMonthlyReflections,
  listPublicStories,
  listShareTokensForStory,
  listTemplates,
  NotFoundError,
  restoreFromParsedBackup,
  revokeShareToken,
  updateCalendarEntry,
  updateMediaAsset,
  updateOwnerProfile,
  updateSiteSettings,
  updateStory,
  upsertMonthlyReflection,
  upsertYearlyReflection,
  verifyOwnerCredentials,
} from './src/lib/db/repository';
import { getMediaFilePath } from './src/lib/db/sqliteStore';
import {
  countMarkedDaysInMonth2026,
  getClampedWeekRange2026,
  MONTH_NAMES_ID,
  MONTH_SHORT_ID,
} from './src/lib/calendar/calendar2026';
import { MONTH_COVER_MAP } from './src/lib/seed/demoData';
import { getSupabaseAdminClient } from './src/lib/supabase/server';
import {
  CANONICAL_SITE_URL,
  escapeXml,
  injectHeadMeta,
  normalizeSiteOrigin,
  resolveRouteMeta,
  type ResolvedPageMeta,
} from './src/lib/seo/serverMeta';

const PORT = Number(process.env.PORT || 3000);

function getConfiguredSiteOrigin(): string {
  const custom = process.env.PUBLIC_SITE_URL?.trim();
  if (custom) return normalizeSiteOrigin(custom);
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && !appUrl.includes('.run.app')) {
    return normalizeSiteOrigin(appUrl);
  }
  return CANONICAL_SITE_URL;
}

function resolveRequestPageMeta(req: Request): ResolvedPageMeta {
  const siteOrigin = getConfiguredSiteOrigin();
  const parsed = new URL(req.originalUrl || '/', siteOrigin);
  const pathname = parsed.pathname;
  const searchParams = parsed.searchParams;
  const settings = getSiteSettings();

  let publicStory = null;
  let publicReflection = null;
  let publicYearly = null;

  if (pathname === '/calendar') {
    const storySlug = searchParams.get('story');
    if (storySlug) {
      publicStory = getPublicStoryBySlug(storySlug);
    }
  } else if (pathname.startsWith('/reflections/')) {
    const monthNum = Number(pathname.slice('/reflections/'.length));
    if (Number.isInteger(monthNum) && monthNum >= 1 && monthNum <= 12) {
      publicReflection = getPublicMonthlyReflection(monthNum);
    }
  } else if (pathname === '/the-year') {
    publicYearly = getPublicYearlyReflection();
  }

  return resolveRouteMeta({
    pathname,
    searchParams,
    siteOrigin,
    settings,
    publicStory,
    publicReflection,
    publicYearly,
  });
}

interface AuthedRequest extends Request {
  owner?: SessionPayload;
}

// Simple in-memory sliding-window rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({ error: 'Terlalu banyak permintaan. Coba beberapa saat lagi.' });
    }
    bucket.count += 1;
    return next();
  };
}

function extractBearerOwner(req: Request): SessionPayload | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice('Bearer '.length).trim();
  return verifySessionToken(token);
}

function requireOwner(req: AuthedRequest, res: Response, next: NextFunction) {
  const owner = extractBearerOwner(req);
  if (!owner) {
    return res.status(401).json({ error: 'Akses ditolak. Silakan masuk sebagai pemilik arsip.' });
  }
  req.owner = owner;
  return next();
}

function handleRouteError(err: unknown, res: Response) {
  if (err instanceof ConflictError) {
    return res.status(409).json({ error: err.message });
  }
  if (err instanceof NotFoundError) {
    return res.status(404).json({ error: err.message });
  }
  if (err instanceof ForbiddenError) {
    return res.status(403).json({ error: err.message });
  }
  if (err && typeof err === 'object' && 'issues' in err) {
    return res.status(400).json({ error: 'Validasi data gagal', details: (err as { issues: unknown }).issues });
  }
  const message = err instanceof Error ? err.message : 'Terjadi kesalahan pada server';
  return res.status(500).json({ error: message });
}

async function createAppServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers (iframe-compatible)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '5mb' }));

  const uploadMedia = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_VIDEO_BYTES },
  });

  const uploadBackup = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_RESTORE_ZIP_BYTES },
  });

  // --------------------------------------------------------------------------
  // HEALTH & SEO DISCOVERY (robots.txt / sitemap.xml)
  // --------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      mode: getBackendMode(),
      year: 2026,
    });
  });

  app.get('/robots.txt', (_req, res) => {
    const siteOrigin = getConfiguredSiteOrigin();
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Allow: /calendar',
        'Allow: /reflections/',
        'Allow: /the-year',
        'Disallow: /admin',
        'Disallow: /api/',
        'Disallow: /s/',
        '',
        `Sitemap: ${siteOrigin}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (_req, res) => {
    try {
      const siteOrigin = getConfiguredSiteOrigin();
      const stories = listPublicStories();
      const reflections = listPublicMonthlyReflections();
      const yearly = getPublicYearlyReflection();
      const reflectionMap = new Map(reflections.map((r) => [r.month, r]));

      const urls: Array<{ loc: string; lastmod?: string; priority: string; changefreq: string }> = [
        { loc: `${siteOrigin}/`, priority: '1.0', changefreq: 'weekly' },
        { loc: `${siteOrigin}/calendar`, priority: '0.9', changefreq: 'daily' },
        {
          loc: `${siteOrigin}/the-year`,
          lastmod: yearly?.updated_at?.slice(0, 10),
          priority: '0.9',
          changefreq: 'weekly',
        },
      ];

      for (let m = 1; m <= 12; m += 1) {
        const ref = reflectionMap.get(m);
        urls.push({
          loc: `${siteOrigin}/reflections/${m}`,
          lastmod: ref?.updated_at?.slice(0, 10),
          priority: '0.8',
          changefreq: 'monthly',
        });
      }

      for (const s of stories) {
        const m = Number(s.story_date.slice(5, 7)) || 1;
        urls.push({
          loc: `${siteOrigin}/calendar?month=${m}&date=${encodeURIComponent(s.story_date)}&story=${encodeURIComponent(s.slug)}`,
          lastmod: s.updated_at?.slice(0, 10),
          priority: '0.7',
          changefreq: 'monthly',
        });
      }

      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls.map((u) =>
          [
            '  <url>',
            `    <loc>${escapeXml(u.loc)}</loc>`,
            ...(u.lastmod ? [`    <lastmod>${escapeXml(u.lastmod)}</lastmod>`] : []),
            `    <changefreq>${u.changefreq}</changefreq>`,
            `    <priority>${u.priority}</priority>`,
            '  </url>',
          ].join('\n')
        ),
        '</urlset>',
      ].join('\n');

      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.send(xml);
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // --------------------------------------------------------------------------
  // PUBLIC API (Strictly PUBLISHED + PUBLIC only)
  // --------------------------------------------------------------------------
  app.get('/api/public/overview', (_req, res) => {
    try {
      const settings = getSiteSettings();
      const stories = listPublicStories();
      const entries = listPublicCalendarEntries();
      const reflections = listPublicMonthlyReflections();
      const yearly = getPublicYearlyReflection();
      const categories = listCategories();

      const reflectionMonths = new Set(reflections.map((r) => r.month));
      const months = Array.from({ length: 12 }, (_, i) => {
        const month = i + 1;
        const prefix = `2026-${String(month).padStart(2, '0')}`;
        const monthStories = stories.filter((s) => s.story_date.startsWith(prefix));
        const markedDays = countMarkedDaysInMonth2026(month, entries, stories);
        const ref = reflections.find((r) => r.month === month);
        const fallback = MONTH_COVER_MAP[month];

        return {
          month,
          name: MONTH_NAMES_ID[i],
          short_name: MONTH_SHORT_ID[i],
          cover_image_url: ref?.cover_image_url || monthStories[0]?.cover_image_url || fallback.cover,
          description: ref?.subtitle || fallback.description,
          story_count: monthStories.length,
          marked_days_count: markedDays,
          has_reflection: reflectionMonths.has(month),
        };
      });

      const coveredDays = new Set<string>();
      for (const s of stories) coveredDays.add(s.story_date);

      res.json({
        settings,
        months,
        featured_stories: stories.filter((s) => s.is_featured).slice(0, 4),
        recent_stories: stories.slice(0, 6),
        categories,
        yearly_preview: yearly
          ? {
              title: yearly.title,
              subtitle: yearly.subtitle,
              opening_note: yearly.opening_note,
              cover_image_url: yearly.cover_image_url,
            }
          : null,
        stats: {
          total_stories: stories.length,
          total_reflections: reflections.length,
          covered_days: coveredDays.size,
          total_days: 365,
        },
      });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.get('/api/public/calendar', (_req, res) => {
    try {
      const stories = listPublicStories();
      const entries = listPublicCalendarEntries();
      const categories = listCategories();
      const reflections = listPublicMonthlyReflections().map((r) => ({ month: r.month, title: r.title }));
      res.json({ stories, entries, categories, reflections });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.get('/api/public/stories/:slug', (req, res) => {
    try {
      const story = getPublicStoryBySlug(req.params.slug);
      if (!story) {
        return res.status(404).json({ error: 'Cerita tidak ditemukan atau bersifat privat.' });
      }
      const allPublic = listPublicStories();
      const idx = allPublic.findIndex((s) => s.id === story.id);
      const prevStory = idx > 0 ? allPublic[idx - 1] : null;
      const nextStory = idx >= 0 && idx < allPublic.length - 1 ? allPublic[idx + 1] : null;
      const related = allPublic
        .filter((s) => s.id !== story.id && (s.category_id === story.category_id || s.story_date.slice(0, 7) === story.story_date.slice(0, 7)))
        .slice(0, 3);

      res.json({
        story,
        prev_story: prevStory ? { slug: prevStory.slug, title: prevStory.title, story_date: prevStory.story_date } : null,
        next_story: nextStory ? { slug: nextStory.slug, title: nextStory.title, story_date: nextStory.story_date } : null,
        related_stories: related.map((r) => ({
          id: r.id,
          slug: r.slug,
          title: r.title,
          story_date: r.story_date,
          cover_image_url: r.cover_image_url,
          category_name: r.category_name,
        })),
      });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.get('/api/public/reflections/:month', (req, res) => {
    try {
      const month = Number(req.params.month);
      if (!Number.isInteger(month) || month < 1 || month > 12) {
        return res.status(400).json({ error: 'Bulan harus antara 1 sampai 12' });
      }
      const reflection = getPublicMonthlyReflection(month);
      const monthPrefix = `2026-${String(month).padStart(2, '0')}`;
      const stories = listPublicStories().filter((s) => s.story_date.startsWith(monthPrefix));
      res.json({ month, reflection, stories });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.get('/api/public/the-year', (_req, res) => {
    try {
      const yearly = getPublicYearlyReflection();
      const stories = listPublicStories();
      const reflections = listPublicMonthlyReflections();
      const entries = listPublicCalendarEntries();
      const months = Array.from({ length: 12 }, (_, i) => {
        const month = i + 1;
        const prefix = `2026-${String(month).padStart(2, '0')}`;
        const ms = stories.filter((s) => s.story_date.startsWith(prefix));
        const ref = reflections.find((r) => r.month === month);
        return {
          month,
          name: MONTH_NAMES_ID[i],
          story_count: ms.length,
          marked_days: countMarkedDaysInMonth2026(month, entries, stories),
          summary: ref?.summary || MONTH_COVER_MAP[month].description,
          cover_image_url: ref?.cover_image_url || ms[0]?.cover_image_url || MONTH_COVER_MAP[month].cover,
        };
      });
      res.json({
        yearly,
        months,
        featured_stories: stories.filter((s) => s.is_featured).slice(0, 6),
        total_stories: stories.length,
      });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // --------------------------------------------------------------------------
  // PRIVATE SHARE TOKEN VIEWER (Server-side hash check)
  // --------------------------------------------------------------------------
  app.get('/api/share/:token', rateLimit(40, 60_000), (req, res) => {
    try {
      const story = getStoryByShareToken(req.params.token);
      if (!story) {
        return res.status(404).json({
          error: 'Tautan privat tidak valid, sudah dicabut, atau telah kedaluwarsa.',
        });
      }
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      return res.json({ story });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // --------------------------------------------------------------------------
  // CONTROLLED PRIVATE MEDIA SERVING
  // --------------------------------------------------------------------------
  app.get('/api/media/serve/:id', async (req, res) => {
    try {
      const asset = getMediaAssetById(req.params.id);
      if (!asset) return res.status(404).json({ error: 'Media tidak ditemukan' });

      const owner = extractBearerOwner(req);
      const tokenQuery = typeof req.query.token === 'string' ? req.query.token : undefined;
      const allowed = canVisitorAccessMedia(asset.id, {
        isOwner: Boolean(owner),
        shareToken: tokenQuery,
      });
      if (!allowed) {
        return res.status(403).json({ error: 'Akses media ditolak' });
      }

      const supa = getSupabaseAdminClient();
      if (supa) {
        const { data, error } = await supa.storage.from('archive-media').createSignedUrl(asset.storage_path, 300);
        if (error || !data?.signedUrl) {
          return res.status(500).json({ error: 'Gagal membuat signed URL media' });
        }
        return res.redirect(data.signedUrl);
      }

      const filePath = getMediaFilePath(asset.storage_path);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'Berkas media tidak ditemukan' });
      }
      res.setHeader('Content-Type', asset.mime_type);
      res.setHeader('Cache-Control', 'private, max-age=300');
      return fs.createReadStream(filePath).pipe(res);
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // --------------------------------------------------------------------------
  // AUTHENTICATION (Owner only, no public registration)
  // --------------------------------------------------------------------------
  app.get('/api/auth/status', (req, res) => {
    const owner = extractBearerOwner(req);
    const hasPasscodeEnv = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length > 0);
    const claimed = hasOwnerProfile();
    const profile = owner ? getOwnerProfile() : null;
    res.json({
      authenticated: Boolean(owner),
      needs_claim: !claimed && !hasPasscodeEnv,
      uses_env_passcode: hasPasscodeEnv,
      backend_mode: getBackendMode(),
      profile,
    });
  });

  app.post('/api/auth/claim', rateLimit(10, 60_000), (req, res) => {
    try {
      const hasPasscodeEnv = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length > 0);
      if (hasPasscodeEnv) {
        return res.status(403).json({ error: 'Mode passcode environment aktif; gunakan kata sandi admin dari environment.' });
      }
      const { email, password, display_name } = req.body || {};
      if (!email || typeof email !== 'string' || !email.includes('@')) {
        return res.status(400).json({ error: 'Email pemilik yang valid wajib diisi' });
      }
      if (!password || typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({ error: 'Kata sandi minimal 8 karakter' });
      }
      const profile = claimOwnerAccount(email, password, String(display_name || 'Pemilik Arsip'));
      const token = signSessionToken({ sub: profile.id, email: profile.email, role: 'OWNER' });
      return res.status(201).json({ token, profile });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.post('/api/auth/login', rateLimit(15, 60_000), (req, res) => {
    try {
      const { email, password } = req.body || {};
      if (!password || typeof password !== 'string') {
        return res.status(400).json({ error: 'Kata sandi wajib diisi' });
      }
      const profile = verifyOwnerCredentials(String(email || ''), password);
      if (!profile) {
        return res.status(401).json({ error: 'Email atau kata sandi pemilik tidak sesuai.' });
      }
      const token = signSessionToken({ sub: profile.id, email: profile.email, role: 'OWNER' });
      return res.json({ token, profile });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  // --------------------------------------------------------------------------
  // PROTECTED ADMIN ROUTES (Owner session required on every endpoint)
  // --------------------------------------------------------------------------
  app.get('/api/admin/dashboard', requireOwner, (_req, res) => {
    try {
      const stats = getAdminDashboardStats();
      const settings = getSiteSettings();
      const categories = listCategories();
      const templates = listTemplates();
      res.json({ stats, settings, categories, templates, backend_mode: getBackendMode() });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.get('/api/admin/stories', requireOwner, (_req, res) => {
    try {
      res.json({
        stories: listAllStoriesAdmin(),
        categories: listCategories(),
        templates: listTemplates(),
      });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.get('/api/admin/stories/:id', requireOwner, (req, res) => {
    try {
      const story = getStoryByIdAdmin(req.params.id);
      if (!story) return res.status(404).json({ error: 'Cerita tidak ditemukan' });
      const tokens = listShareTokensForStory(story.id);
      res.json({ story, tokens });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.post('/api/admin/stories', requireOwner, (req, res) => {
    try {
      const parsed = StoryInputSchema.parse(req.body);
      const story = createStory({
        title: parsed.title,
        subtitle: parsed.subtitle ?? null,
        slug: parsed.slug,
        description: parsed.description ?? null,
        cover_image_id: parsed.cover_image_id ?? null,
        cover_image_url: parsed.cover_image_url ?? null,
        story_date: parsed.story_date,
        category_id: parsed.category_id ?? null,
        tags: parsed.tags,
        template_key: parsed.template_key,
        status: parsed.status,
        visibility: parsed.visibility,
        is_featured: parsed.is_featured,
        closing_note: parsed.closing_note ?? null,
        blocks: parsed.blocks,
      });
      res.status(201).json({ story });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.patch('/api/admin/stories/:id', requireOwner, (req, res) => {
    try {
      const parsed = StoryInputSchema.parse(req.body);
      const story = updateStory(req.params.id, {
        title: parsed.title,
        subtitle: parsed.subtitle ?? null,
        slug: parsed.slug,
        description: parsed.description ?? null,
        cover_image_id: parsed.cover_image_id ?? null,
        cover_image_url: parsed.cover_image_url ?? null,
        story_date: parsed.story_date,
        category_id: parsed.category_id ?? null,
        tags: parsed.tags,
        template_key: parsed.template_key,
        status: parsed.status,
        visibility: parsed.visibility,
        is_featured: parsed.is_featured,
        closing_note: parsed.closing_note ?? null,
        blocks: parsed.blocks,
        expected_updated_at: parsed.expected_updated_at,
      });
      res.json({ story });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.delete('/api/admin/stories/:id', requireOwner, (req, res) => {
    try {
      deleteStory(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // Calendar Manager
  app.get('/api/admin/calendar', requireOwner, (_req, res) => {
    try {
      res.json({
        entries: listAllCalendarEntriesAdmin(),
        stories: listAllStoriesAdmin().map((s) => ({
          id: s.id,
          title: s.title,
          slug: s.slug,
          story_date: s.story_date,
          visibility: s.visibility,
          status: s.status,
        })),
        categories: listCategories(),
      });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.post('/api/admin/calendar', requireOwner, (req, res) => {
    try {
      const parsed = CalendarEntryInputSchema.parse(req.body);
      let start = parsed.start_date;
      let end = parsed.end_date;
      if (parsed.entry_type === 'SINGLE_DAY') {
        end = start;
      } else if (parsed.entry_type === 'WEEKLY_ENTRY') {
        const week = getClampedWeekRange2026(start);
        start = week.start_date;
        end = week.end_date;
      }
      const entry = createCalendarEntry({
        ...parsed,
        start_date: start,
        end_date: end,
      });
      res.status(201).json({ entry });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.patch('/api/admin/calendar/:id', requireOwner, (req, res) => {
    try {
      const parsed = CalendarEntryInputSchema.parse(req.body);
      let start = parsed.start_date;
      let end = parsed.end_date;
      if (parsed.entry_type === 'SINGLE_DAY') {
        end = start;
      } else if (parsed.entry_type === 'WEEKLY_ENTRY') {
        const week = getClampedWeekRange2026(start);
        start = week.start_date;
        end = week.end_date;
      }
      const entry = updateCalendarEntry(req.params.id, {
        ...parsed,
        start_date: start,
        end_date: end,
      });
      res.json({ entry });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.delete('/api/admin/calendar/:id', requireOwner, (req, res) => {
    try {
      deleteCalendarEntry(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // Reflections Manager
  app.get('/api/admin/reflections', requireOwner, (_req, res) => {
    try {
      res.json({
        monthly: listAllMonthlyReflectionsAdmin(),
        yearly: getYearlyReflectionAdmin(),
      });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.put('/api/admin/reflections/monthly/:month', requireOwner, (req, res) => {
    try {
      const month = Number(req.params.month);
      const parsed = MonthlyReflectionInputSchema.parse({ ...req.body, month });
      const saved = upsertMonthlyReflection({
        month: parsed.month,
        title: parsed.title,
        subtitle: parsed.subtitle ?? null,
        cover_image_url: parsed.cover_image_url ?? null,
        opening_quote: parsed.opening_quote ?? null,
        quote_attribution: parsed.quote_attribution ?? null,
        summary: parsed.summary ?? null,
        sections: parsed.sections,
        status: parsed.status,
        visibility: parsed.visibility,
      });
      res.json({ reflection: saved });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.put('/api/admin/reflections/yearly', requireOwner, (req, res) => {
    try {
      const parsed = YearlyReflectionInputSchema.parse(req.body);
      const saved = upsertYearlyReflection({
        title: parsed.title,
        subtitle: parsed.subtitle,
        cover_image_url: parsed.cover_image_url ?? null,
        opening_note: parsed.opening_note,
        personal_letter: parsed.personal_letter,
        closing_note: parsed.closing_note,
        welcome_next_year: parsed.welcome_next_year,
        chapters: parsed.chapters,
        status: parsed.status,
        visibility: parsed.visibility,
      });
      res.json({ yearly: saved });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // Media Library
  app.get('/api/admin/media', requireOwner, (_req, res) => {
    try {
      res.json({ media: listMediaAssets() });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.post('/api/admin/media', requireOwner, uploadMedia.single('file'), async (req, res) => {
    try {
      const file = req.file;
      if (!file) return res.status(400).json({ error: 'Berkas media wajib dipilih' });
      const isImage = (AllowedImageMimes as readonly string[]).includes(file.mimetype);
      const isVideo = (AllowedVideoMimes as readonly string[]).includes(file.mimetype);
      if (!isImage && !isVideo) {
        return res.status(400).json({ error: `Tipe file tidak didukung (${file.mimetype}). Gunakan JPG/PNG/WebP/GIF atau MP4/WebM.` });
      }
      if (isImage && file.size > MAX_IMAGE_BYTES) {
        return res.status(400).json({ error: 'Ukuran gambar maksimal 25MB' });
      }
      if (isVideo && file.size > MAX_VIDEO_BYTES) {
        return res.status(400).json({ error: 'Ukuran video maksimal 100MB' });
      }

      const asset = await createMediaAsset({
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        mediaKind: isImage ? 'image' : 'video',
        altText: typeof req.body?.alt_text === 'string' ? req.body.alt_text : '',
        caption: typeof req.body?.caption === 'string' ? req.body.caption : '',
      });
      res.status(201).json({ media: asset });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.patch('/api/admin/media/:id', requireOwner, (req, res) => {
    try {
      const { original_name, alt_text, caption } = req.body || {};
      const updated = updateMediaAsset(req.params.id, {
        original_name: typeof original_name === 'string' ? original_name : undefined,
        alt_text: typeof alt_text === 'string' ? alt_text : undefined,
        caption: typeof caption === 'string' ? caption : undefined,
      });
      res.json({ media: updated });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.delete('/api/admin/media/:id', requireOwner, async (req, res) => {
    try {
      const force = req.query.force === 'true';
      await deleteMediaAsset(req.params.id, force);
      res.json({ ok: true });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // Share Token Management
  app.get('/api/admin/share-tokens/:storyId', requireOwner, (req, res) => {
    try {
      res.json({ tokens: listShareTokensForStory(req.params.storyId) });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.post('/api/admin/share-tokens', requireOwner, (req, res) => {
    try {
      const parsed = ShareTokenCreateSchema.parse(req.body);
      const result = createShareToken(parsed.story_id, {
        label: parsed.label,
        expiresInDays: parsed.expires_in_days ?? null,
      });
      res.status(201).json(result);
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.delete('/api/admin/share-tokens/:tokenId', requireOwner, (req, res) => {
    try {
      revokeShareToken(req.params.tokenId);
      res.json({ ok: true });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // Settings & Owner Profile
  app.get('/api/admin/settings', requireOwner, (_req, res) => {
    try {
      res.json({
        settings: getSiteSettings(),
        profile: getOwnerProfile(),
      });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.patch('/api/admin/settings', requireOwner, (req, res) => {
    try {
      const parsed = SiteSettingsInputSchema.parse(req.body);
      const settings = updateSiteSettings(parsed);
      let profile = getOwnerProfile();
      if (profile && typeof req.body?.owner_bio === 'string') {
        profile = updateOwnerProfile({
          display_name: parsed.owner_display_name,
          bio: req.body.owner_bio,
        });
      }
      res.json({ settings, profile });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // Full Backup Export & Restore
  app.get('/api/admin/backup/export', requireOwner, async (_req, res) => {
    try {
      const payload = collectBackupPayload();
      const { buffer, manifest, checksums } = await buildBackupZipBuffer(payload);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${BACKUP_FILENAME}"`);
      res.setHeader('X-Backup-Files', String(Object.keys(checksums).length));
      res.setHeader('X-Backup-Stories', String(manifest.record_counts.stories));
      res.send(buffer);
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.post('/api/admin/backup/preview', requireOwner, uploadBackup.single('backup'), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: 'File ZIP backup wajib diunggah' });
      const parsed = await parseAndVerifyBackupZip(req.file.buffer);
      res.json({
        valid: true,
        manifest: parsed.manifest,
        verified_files: parsed.verified_files,
      });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  app.post('/api/admin/backup/restore', requireOwner, uploadBackup.single('backup'), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: 'File ZIP backup wajib diunggah' });
      if (req.body?.confirm !== 'RESTORE_2026') {
        return res.status(400).json({ error: 'Konfirmasi pemulihan diperlukan sebelum menimpa arsip saat ini.' });
      }
      const parsed = await parseAndVerifyBackupZip(req.file.buffer);
      const result = restoreFromParsedBackup(parsed);
      res.json({
        ok: true,
        verified_files: parsed.verified_files,
        ...result,
      });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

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
