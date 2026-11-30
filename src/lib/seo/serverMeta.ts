import type { MonthlyReflection, SiteSettings, Story, YearlyReflection } from '../../types/archive';
import { formatIndonesianDate, MONTH_NAMES_ID } from '../calendar/calendar2026';
import { MONTH_COVER_MAP } from '../seed/demoData';

export const CANONICAL_SITE_URL = 'https://recap.mikhayl.my.id';
export const DEFAULT_OG_IMAGE_PATH = '/og-preview.png';
export const DEFAULT_OG_IMAGE_WIDTH = 1200;
export const DEFAULT_OG_IMAGE_HEIGHT = 630;

export interface ResolvedPageMeta {
  title: string;
  ogTitle: string;
  description: string;
  canonicalUrl: string;
  ogType: 'website' | 'article';
  imageUrl: string;
  imageAlt: string;
  imageWidth?: number;
  imageHeight?: number;
  siteName: string;
  robots: string;
  locale: string;
  publishedTime?: string;
  modifiedTime?: string;
  authorName?: string;
  section?: string;
  tags?: string[];
  jsonLd: Record<string, unknown> | Array<Record<string, unknown>>;
}

export interface RouteMetaContext {
  pathname: string;
  searchParams?: URLSearchParams;
  siteOrigin?: string;
  settings: SiteSettings;
  publicStory?: Story | null;
  publicReflection?: MonthlyReflection | null;
  publicYearly?: YearlyReflection | null;
}

export function normalizeSiteOrigin(rawOrigin?: string | null): string {
  const value = (rawOrigin || CANONICAL_SITE_URL).trim();
  if (!value) return CANONICAL_SITE_URL;
  return value.replace(/\/+$/, '');
}

export function toPublicOgImageUrl(rawUrl: string | null | undefined, siteOrigin: string): {
  url: string;
  isDefaultPreview: boolean;
} {
  const origin = normalizeSiteOrigin(siteOrigin);
  if (!rawUrl || !rawUrl.trim()) {
    return { url: `${origin}${DEFAULT_OG_IMAGE_PATH}`, isDefaultPreview: true };
  }
  const trimmed = rawUrl.trim();
  // Never expose controlled private media API routes to external crawlers
  if (trimmed.startsWith('/api/media/serve/') || trimmed.includes('/api/media/serve/')) {
    return { url: `${origin}${DEFAULT_OG_IMAGE_PATH}`, isDefaultPreview: true };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return { url: trimmed, isDefaultPreview: false };
  }
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return {
    url: `${origin}${normalizedPath}`,
    isDefaultPreview: normalizedPath === DEFAULT_OG_IMAGE_PATH,
  };
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function safeJsonLdSerialize(payload: unknown): string {
  return JSON.stringify(payload).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

export function resolveRouteMeta(ctx: RouteMetaContext): ResolvedPageMeta {
  const siteOrigin = normalizeSiteOrigin(ctx.siteOrigin);
  const { pathname, searchParams, settings } = ctx;
  const siteTitle = settings.site_title || 'THE YEAR I LIVED · 2026';
  const defaultDesc =
    settings.meta_description ||
    'Arsip digital personal, kalender naratif 365 hari, dan jurnal dokumenter perjalanan hidup tahun 2026.';
  const ownerName = settings.owner_display_name || 'Mikhayl';
  const defaultOgImage = `${siteOrigin}${DEFAULT_OG_IMAGE_PATH}`;

  // Private / Admin / Share routes must never be indexed and never leak private metadata
  if (pathname.startsWith('/admin')) {
    return {
      title: `Studio Kurasi · ${siteTitle}`,
      ogTitle: `Studio Kurasi · ${siteTitle}`,
      description: 'Ruang kurasi privat untuk mengelola cerita, kalender 2026, refleksi bulanan, dan media arsip.',
      canonicalUrl: `${siteOrigin}/admin`,
      ogType: 'website',
      imageUrl: defaultOgImage,
      imageAlt: `${siteTitle} — ${settings.tagline || 'A year of becoming.'}`,
      imageWidth: DEFAULT_OG_IMAGE_WIDTH,
      imageHeight: DEFAULT_OG_IMAGE_HEIGHT,
      siteName: siteTitle,
      robots: 'noindex, nofollow, noarchive',
      locale: 'id_ID',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: `Studio Kurasi · ${siteTitle}`,
        url: `${siteOrigin}/admin`,
      },
    };
  }

  if (pathname.startsWith('/s/')) {
    return {
      title: `Cerita Privat · ${siteTitle}`,
      ogTitle: `Sebuah Catatan dari ${siteTitle}`,
      description: `Tautan berbagi terbatas untuk membaca sebuah cerita personal dari arsip ${siteTitle}.`,
      canonicalUrl: `${siteOrigin}/`,
      ogType: 'website',
      imageUrl: defaultOgImage,
      imageAlt: `${siteTitle} — Tautan Berbagi Terbatas`,
      imageWidth: DEFAULT_OG_IMAGE_WIDTH,
      imageHeight: DEFAULT_OG_IMAGE_HEIGHT,
      siteName: siteTitle,
      robots: 'noindex, nofollow, noarchive',
      locale: 'id_ID',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: `Cerita Privat · ${siteTitle}`,
      },
    };
  }

  // /calendar (may highlight a specific PUBLIC + PUBLISHED story or month)
  if (pathname === '/calendar') {
    const storySlug = searchParams?.get('story');
    const monthNum = Number(searchParams?.get('month'));
    const validMonth = Number.isInteger(monthNum) && monthNum >= 1 && monthNum <= 12 ? monthNum : null;
    const pubStory =
      ctx.publicStory &&
      ctx.publicStory.status === 'PUBLISHED' &&
      ctx.publicStory.visibility === 'PUBLIC'
        ? ctx.publicStory
        : null;

    if (storySlug && pubStory) {
      const storyMonth = Number(pubStory.story_date.slice(5, 7)) || validMonth || 1;
      const monthName = MONTH_NAMES_ID[storyMonth - 1] || '2026';
      const formattedDate = formatIndonesianDate(pubStory.story_date);
      const storyDesc =
        pubStory.description ||
        pubStory.subtitle ||
        `Catatan ${formattedDate} dalam arsip dokumenter ${siteTitle}.`;
      const img = toPublicOgImageUrl(pubStory.cover_image_url, siteOrigin);
      const canonicalUrl = `${siteOrigin}/calendar?month=${storyMonth}&date=${encodeURIComponent(
        pubStory.story_date
      )}&story=${encodeURIComponent(pubStory.slug)}`;

      return {
        title: `${pubStory.title} · ${siteTitle}`,
        ogTitle: pubStory.title,
        description: storyDesc,
        canonicalUrl,
        ogType: 'article',
        imageUrl: img.url,
        imageAlt: `${pubStory.title} — ${formattedDate}`,
        imageWidth: img.isDefaultPreview ? DEFAULT_OG_IMAGE_WIDTH : undefined,
        imageHeight: img.isDefaultPreview ? DEFAULT_OG_IMAGE_HEIGHT : undefined,
        siteName: siteTitle,
        robots: 'index, follow, max-image-preview:large',
        locale: 'id_ID',
        publishedTime: pubStory.published_at || pubStory.created_at,
        modifiedTime: pubStory.updated_at,
        authorName: ownerName,
        section: pubStory.category_name || monthName,
        tags: pubStory.tags,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: pubStory.title,
          alternativeHeadline: pubStory.subtitle || undefined,
          description: storyDesc,
          image: [img.url],
          datePublished: pubStory.published_at || pubStory.created_at,
          dateModified: pubStory.updated_at,
          inLanguage: 'id-ID',
          articleSection: pubStory.category_name || monthName,
          keywords: pubStory.tags.length > 0 ? pubStory.tags.join(', ') : undefined,
          author: {
            '@type': 'Person',
            name: ownerName,
          },
          publisher: {
            '@type': 'Person',
            name: ownerName,
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': canonicalUrl,
          },
        },
      };
    }

    if (validMonth) {
      const monthName = MONTH_NAMES_ID[validMonth - 1];
      const fallbackInfo = MONTH_COVER_MAP[validMonth];
      const canonicalUrl = `${siteOrigin}/calendar?month=${validMonth}`;
      return {
        title: `Kalender ${monthName} 2026 · ${siteTitle}`,
        ogTitle: `Kalender ${monthName} 2026 · ${siteTitle}`,
        description: `${fallbackInfo?.description || ''} Jelajahi momen dan cerita publik bulan ${monthName} 2026.`.trim(),
        canonicalUrl,
        ogType: 'website',
        imageUrl: defaultOgImage,
        imageAlt: `Kalender ${monthName} 2026 — ${siteTitle}`,
        imageWidth: DEFAULT_OG_IMAGE_WIDTH,
        imageHeight: DEFAULT_OG_IMAGE_HEIGHT,
        siteName: siteTitle,
        robots: 'index, follow, max-image-preview:large',
        locale: 'id_ID',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `Kalender ${monthName} 2026 · ${siteTitle}`,
          description: fallbackInfo?.description || defaultDesc,
          url: canonicalUrl,
          inLanguage: 'id-ID',
        },
      };
    }

    return {
      title: `Kalender Naratif 2026 · ${siteTitle}`,
      ogTitle: `Kalender Naratif 365 Hari · ${siteTitle}`,
      description: 'Eksplorasi kalender interaktif 365 hari tahun 2026 lengkap dengan cerita harian, kategori tematik, dan penanda momen.',
      canonicalUrl: `${siteOrigin}/calendar`,
      ogType: 'website',
      imageUrl: defaultOgImage,
      imageAlt: `Kalender Naratif 2026 — ${siteTitle}`,
      imageWidth: DEFAULT_OG_IMAGE_WIDTH,
      imageHeight: DEFAULT_OG_IMAGE_HEIGHT,
      siteName: siteTitle,
      robots: 'index, follow, max-image-preview:large',
      locale: 'id_ID',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: `Kalender Naratif 2026 · ${siteTitle}`,
        description: defaultDesc,
        url: `${siteOrigin}/calendar`,
        inLanguage: 'id-ID',
      },
    };
  }

  // /reflections/:month
  if (pathname.startsWith('/reflections/')) {
    const rawMonth = Number(pathname.slice('/reflections/'.length));
    const safeMonth = Number.isInteger(rawMonth) && rawMonth >= 1 && rawMonth <= 12 ? rawMonth : 1;
    const monthName = MONTH_NAMES_ID[safeMonth - 1];
    const pubRef =
      ctx.publicReflection &&
      ctx.publicReflection.status === 'PUBLISHED' &&
      ctx.publicReflection.visibility === 'PUBLIC'
        ? ctx.publicReflection
        : null;
    const fallbackInfo = MONTH_COVER_MAP[safeMonth];
    const title = pubRef
      ? `${pubRef.title} · Refleksi ${monthName} 2026`
      : `Refleksi ${monthName} 2026 · ${siteTitle}`;
    const description =
      pubRef?.summary ||
      pubRef?.subtitle ||
      fallbackInfo?.description ||
      `Rangkuman dan refleksi perjalanan bulan ${monthName} 2026 dalam arsip ${siteTitle}.`;
    const img = pubRef?.cover_image_url
      ? toPublicOgImageUrl(pubRef.cover_image_url, siteOrigin)
      : { url: defaultOgImage, isDefaultPreview: true };
    const canonicalUrl = `${siteOrigin}/reflections/${safeMonth}`;

    return {
      title,
      ogTitle: pubRef?.title || `Refleksi ${monthName} 2026`,
      description,
      canonicalUrl,
      ogType: 'article',
      imageUrl: img.url,
      imageAlt: `${pubRef?.title || `Refleksi ${monthName} 2026`} — ${siteTitle}`,
      imageWidth: img.isDefaultPreview ? DEFAULT_OG_IMAGE_WIDTH : undefined,
      imageHeight: img.isDefaultPreview ? DEFAULT_OG_IMAGE_HEIGHT : undefined,
      siteName: siteTitle,
      robots: 'index, follow, max-image-preview:large',
      locale: 'id_ID',
      modifiedTime: pubRef?.updated_at,
      authorName: ownerName,
      section: `Refleksi ${monthName} 2026`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: pubRef?.title || `Refleksi ${monthName} 2026`,
        description,
        image: [img.url],
        inLanguage: 'id-ID',
        articleSection: `Refleksi ${monthName} 2026`,
        author: {
          '@type': 'Person',
          name: ownerName,
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonicalUrl,
        },
      },
    };
  }

  // /the-year
  if (pathname === '/the-year') {
    const pubYearly =
      ctx.publicYearly &&
      ctx.publicYearly.status === 'PUBLISHED' &&
      ctx.publicYearly.visibility === 'PUBLIC'
        ? ctx.publicYearly
        : null;
    const title = `${pubYearly?.title || siteTitle} — Refleksi Akhir Tahun 2026`;
    const description =
      pubYearly?.opening_note ||
      'Sebuah rangkuman utuh tentang dua belas bulan yang telah dijalani, dicatat, dan dimaknai sepanjang 2026.';
    const img = pubYearly?.cover_image_url
      ? toPublicOgImageUrl(pubYearly.cover_image_url, siteOrigin)
      : { url: defaultOgImage, isDefaultPreview: true };
    const canonicalUrl = `${siteOrigin}/the-year`;

    return {
      title,
      ogTitle: `${pubYearly?.title || siteTitle} — Akhir Tahun`,
      description,
      canonicalUrl,
      ogType: 'article',
      imageUrl: img.url,
      imageAlt: `Refleksi Akhir Tahun 2026 — ${siteTitle}`,
      imageWidth: img.isDefaultPreview ? DEFAULT_OG_IMAGE_WIDTH : undefined,
      imageHeight: img.isDefaultPreview ? DEFAULT_OG_IMAGE_HEIGHT : undefined,
      siteName: siteTitle,
      robots: 'index, follow, max-image-preview:large',
      locale: 'id_ID',
      modifiedTime: pubYearly?.updated_at,
      authorName: ownerName,
      section: 'Refleksi Tahunan 2026',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: pubYearly?.title || siteTitle,
        description,
        image: [img.url],
        inLanguage: 'id-ID',
        author: {
          '@type': 'Person',
          name: ownerName,
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonicalUrl,
        },
      },
    };
  }

  // Default: '/' or '/intro'
  const canonicalUrl = pathname === '/intro' ? `${siteOrigin}/intro` : `${siteOrigin}/`;
  const homeTitle = `${siteTitle} — ${settings.tagline || 'A year of becoming.'}`;

  return {
    title: homeTitle,
    ogTitle: `${siteTitle} — ${settings.tagline || 'A year of becoming.'}`,
    description: defaultDesc,
    canonicalUrl,
    ogType: 'website',
    imageUrl: defaultOgImage,
    imageAlt: `${siteTitle} — ${settings.tagline || 'A year of becoming.'} (${siteOrigin.replace(/^https?:\/\//, '')})`,
    imageWidth: DEFAULT_OG_IMAGE_WIDTH,
    imageHeight: DEFAULT_OG_IMAGE_HEIGHT,
    siteName: siteTitle,
    robots: 'index, follow, max-image-preview:large',
    locale: 'id_ID',
    authorName: ownerName,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: siteTitle,
        alternateName: settings.tagline || 'A year of becoming.',
        url: `${siteOrigin}/`,
        description: defaultDesc,
        inLanguage: 'id-ID',
        author: {
          '@type': 'Person',
          name: ownerName,
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: siteTitle,
        url: `${siteOrigin}/`,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'All',
        description: defaultDesc,
        image: defaultOgImage,
        inLanguage: 'id-ID',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'IDR',
        },
      },
    ],
  };
}

export function buildHeadMetaBlock(meta: ResolvedPageMeta): string {
  const domainHost = (() => {
    try {
      return new URL(meta.canonicalUrl).hostname;
    } catch {
      return 'recap.mikhayl.my.id';
    }
  })();

  const lines: string[] = [
    `<title>${escapeHtmlAttr(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="robots" content="${escapeHtmlAttr(meta.robots)}" />`,
    ...(meta.authorName ? [`<meta name="author" content="${escapeHtmlAttr(meta.authorName)}" />`] : []),
    `<link rel="canonical" href="${escapeHtmlAttr(meta.canonicalUrl)}" />`,
    `<meta property="og:type" content="${escapeHtmlAttr(meta.ogType)}" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(meta.siteName)}" />`,
    `<meta property="og:locale" content="${escapeHtmlAttr(meta.locale)}" />`,
    `<meta property="og:locale:alternate" content="en_US" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(meta.canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(meta.imageUrl)}" />`,
    ...(meta.imageUrl.startsWith('https://')
      ? [`<meta property="og:image:secure_url" content="${escapeHtmlAttr(meta.imageUrl)}" />`]
      : []),
    ...(meta.imageWidth && meta.imageHeight
      ? [
          `<meta property="og:image:type" content="image/png" />`,
          `<meta property="og:image:width" content="${meta.imageWidth}" />`,
          `<meta property="og:image:height" content="${meta.imageHeight}" />`,
        ]
      : []),
    `<meta property="og:image:alt" content="${escapeHtmlAttr(meta.imageAlt)}" />`,
  ];

  if (meta.ogType === 'article') {
    if (meta.publishedTime) {
      lines.push(`<meta property="article:published_time" content="${escapeHtmlAttr(meta.publishedTime)}" />`);
    }
    if (meta.modifiedTime) {
      lines.push(`<meta property="article:modified_time" content="${escapeHtmlAttr(meta.modifiedTime)}" />`);
    }
    if (meta.authorName) {
      lines.push(`<meta property="article:author" content="${escapeHtmlAttr(meta.authorName)}" />`);
    }
    if (meta.section) {
      lines.push(`<meta property="article:section" content="${escapeHtmlAttr(meta.section)}" />`);
    }
    if (meta.tags) {
      for (const tag of meta.tags.slice(0, 6)) {
        lines.push(`<meta property="article:tag" content="${escapeHtmlAttr(tag)}" />`);
      }
    }
  }

  lines.push(
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:domain" content="${escapeHtmlAttr(domainHost)}" />`,
    `<meta name="twitter:url" content="${escapeHtmlAttr(meta.canonicalUrl)}" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(meta.imageUrl)}" />`,
    `<meta name="twitter:image:alt" content="${escapeHtmlAttr(meta.imageAlt)}" />`,
    `<script type="application/ld+json">${safeJsonLdSerialize(meta.jsonLd)}</script>`
  );

  return lines.join('\n    ');
}

export function injectHeadMeta(html: string, meta: ResolvedPageMeta): string {
  const block = `<!-- OG_META_START -->\n    ${buildHeadMetaBlock(meta)}\n    <!-- OG_META_END -->`;
  const markerRegex = /<!--\s*OG_META_START\s*-->[\s\S]*?<!--\s*OG_META_END\s*-->/;
  if (markerRegex.test(html)) {
    return html.replace(markerRegex, block);
  }
  const stripped = html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta[^>]+(?:property=["']og:|name=["'](?:twitter:|description|robots|author))[^>]*>/gi, '')
    .replace(/<link[^>]+rel=["']canonical["'][^>]*>/gi, '')
    .replace(/<script[^>]+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '');
  return stripped.replace('</head>', `    ${block}\n  </head>`);
}
