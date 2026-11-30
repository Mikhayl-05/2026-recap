import type { SiteSettings } from '../../types/archive';
import {
  CANONICAL_SITE_URL,
  resolveRouteMeta,
  type ResolvedPageMeta,
  type RouteMetaContext,
} from './serverMeta';

const DEFAULT_CLIENT_SITE_SETTINGS: SiteSettings = {
  id: 'default',
  site_title: 'THE YEAR I LIVED · 2026',
  year_label: '2026',
  tagline: 'A year of becoming.',
  intro_enabled: true,
  intro_eyebrow: 'PERSONAL ARCHIVE · 2026',
  intro_headline: 'THE YEAR I LIVED',
  intro_subcopy: '365 days. Countless moments. One story.',
  default_theme: 'mixed',
  default_story_visibility: 'PRIVATE',
  meta_description:
    'Arsip digital personal, kalender naratif 365 hari, dan jurnal dokumenter perjalanan hidup tahun 2026.',
  owner_display_name: 'Mikhayl',
  footer_note: 'A year of becoming. 365 days. Countless moments. One story.',
  updated_at: '2026-01-01T00:00:00.000Z',
};

let cachedSiteSettings: SiteSettings = DEFAULT_CLIENT_SITE_SETTINGS;

export function setCachedSiteSettings(settings: SiteSettings | null | undefined) {
  if (settings && settings.site_title) {
    cachedSiteSettings = settings;
  }
}

export function getCachedSiteSettings(): SiteSettings {
  return cachedSiteSettings;
}

export function getClientCanonicalOrigin(): string {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_APP_URL as string | undefined)
      : undefined;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  return CANONICAL_SITE_URL;
}

function upsertMetaByAttr(attr: 'name' | 'property', key: string, content: string | undefined) {
  const selector = `meta[${attr}="${key}"]`;
  const existing = document.head.querySelector<HTMLMetaElement>(selector);
  if (!content) {
    existing?.remove();
    return;
  }
  if (existing) {
    existing.content = content;
    return;
  }
  const el = document.createElement('meta');
  el.setAttribute(attr, key);
  el.content = content;
  document.head.appendChild(el);
}

function upsertCanonicalLink(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}

function upsertJsonLd(payload: ResolvedPageMeta['jsonLd']) {
  const selector = 'script[type="application/ld+json"]';
  let script = document.head.querySelector<HTMLScriptElement>(selector);
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

function clearArticleTags() {
  document.head
    .querySelectorAll('meta[property^="article:"]')
    .forEach((node) => node.remove());
}

export function applyResolvedDocumentMeta(meta: ResolvedPageMeta) {
  if (typeof document === 'undefined') return;

  document.title = meta.title;
  upsertMetaByAttr('name', 'description', meta.description);
  upsertMetaByAttr('name', 'robots', meta.robots);
  upsertMetaByAttr('name', 'author', meta.authorName);
  upsertCanonicalLink(meta.canonicalUrl);

  let domainHost = 'recap.mikhayl.my.id';
  try {
    domainHost = new URL(meta.canonicalUrl).hostname;
  } catch {
    // keep default
  }

  upsertMetaByAttr('property', 'og:type', meta.ogType);
  upsertMetaByAttr('property', 'og:site_name', meta.siteName);
  upsertMetaByAttr('property', 'og:locale', meta.locale);
  upsertMetaByAttr('property', 'og:url', meta.canonicalUrl);
  upsertMetaByAttr('property', 'og:title', meta.ogTitle);
  upsertMetaByAttr('property', 'og:description', meta.description);
  upsertMetaByAttr('property', 'og:image', meta.imageUrl);
  upsertMetaByAttr(
    'property',
    'og:image:secure_url',
    meta.imageUrl.startsWith('https://') ? meta.imageUrl : undefined
  );
  upsertMetaByAttr('property', 'og:image:type', meta.imageWidth ? 'image/png' : undefined);
  upsertMetaByAttr(
    'property',
    'og:image:width',
    meta.imageWidth ? String(meta.imageWidth) : undefined
  );
  upsertMetaByAttr(
    'property',
    'og:image:height',
    meta.imageHeight ? String(meta.imageHeight) : undefined
  );
  upsertMetaByAttr('property', 'og:image:alt', meta.imageAlt);

  clearArticleTags();
  if (meta.ogType === 'article') {
    if (meta.publishedTime) {
      upsertMetaByAttr('property', 'article:published_time', meta.publishedTime);
    }
    if (meta.modifiedTime) {
      upsertMetaByAttr('property', 'article:modified_time', meta.modifiedTime);
    }
    if (meta.authorName) {
      upsertMetaByAttr('property', 'article:author', meta.authorName);
    }
    if (meta.section) {
      upsertMetaByAttr('property', 'article:section', meta.section);
    }
    if (meta.tags) {
      for (const tag of meta.tags.slice(0, 6)) {
        const el = document.createElement('meta');
        el.setAttribute('property', 'article:tag');
        el.content = tag;
        document.head.appendChild(el);
      }
    }
  }

  upsertMetaByAttr('name', 'twitter:card', 'summary_large_image');
  upsertMetaByAttr('name', 'twitter:domain', domainHost);
  upsertMetaByAttr('name', 'twitter:url', meta.canonicalUrl);
  upsertMetaByAttr('name', 'twitter:title', meta.ogTitle);
  upsertMetaByAttr('name', 'twitter:description', meta.description);
  upsertMetaByAttr('name', 'twitter:image', meta.imageUrl);
  upsertMetaByAttr('name', 'twitter:image:alt', meta.imageAlt);

  upsertJsonLd(meta.jsonLd);
}

export function syncClientRouteMeta(
  ctx: Omit<RouteMetaContext, 'siteOrigin' | 'settings'> & { settings?: SiteSettings }
) {
  const meta = resolveRouteMeta({
    ...ctx,
    settings: ctx.settings || cachedSiteSettings,
    siteOrigin: getClientCanonicalOrigin(),
  });
  applyResolvedDocumentMeta(meta);
}
