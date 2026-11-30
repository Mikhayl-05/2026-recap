import { describe, expect, it } from 'vitest';
import type { SiteSettings, Story } from '../src/types/archive';
import {
  CANONICAL_SITE_URL,
  injectHeadMeta,
  resolveRouteMeta,
  toPublicOgImageUrl,
} from '../src/lib/seo/serverMeta';

const BASE_SETTINGS: SiteSettings = {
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
  footer_note: 'A year of becoming.',
  updated_at: '2026-01-01T00:00:00.000Z',
};

const SAMPLE_PUBLIC_STORY: Story = {
  id: 'st-1',
  title: 'Halaman Pertama Januari',
  subtitle: 'Pagi yang sunyi di meja kerja.',
  slug: 'halaman-pertama-januari',
  description: 'Memulai tahun 2026 dengan komitmen baru.',
  cover_image_id: null,
  cover_image_url: '/src/assets/images/season_q1_winter_1796040529258.jpg',
  story_date: '2026-01-05',
  category_id: 'cat-refleksi',
  category_name: 'Refleksi',
  category_color: '#B99B69',
  tags: ['januari', 'awal-tahun'],
  template_key: 'minimal_journal',
  status: 'PUBLISHED',
  visibility: 'PUBLIC',
  is_featured: true,
  is_demo: false,
  closing_note: null,
  blocks: [],
  created_at: '2026-01-05T08:00:00.000Z',
  updated_at: '2026-01-06T08:00:00.000Z',
  published_at: '2026-01-05T08:00:00.000Z',
};

describe('Open Graph, Twitter Card & Schema.org Meta Resolver', () => {
  it('resolves canonical home metadata with https://recap.mikhayl.my.id and /og-preview.png', () => {
    const meta = resolveRouteMeta({
      pathname: '/',
      settings: BASE_SETTINGS,
    });
    expect(meta.canonicalUrl).toBe(`${CANONICAL_SITE_URL}/`);
    expect(meta.imageUrl).toBe(`${CANONICAL_SITE_URL}/og-preview.png`);
    expect(meta.imageWidth).toBe(1200);
    expect(meta.imageHeight).toBe(630);
    expect(meta.ogType).toBe('website');
    expect(meta.robots).toContain('index');
  });

  it('resolves article OG tags for public published stories on /calendar', () => {
    const meta = resolveRouteMeta({
      pathname: '/calendar',
      searchParams: new URLSearchParams('month=1&story=halaman-pertama-januari'),
      settings: BASE_SETTINGS,
      publicStory: SAMPLE_PUBLIC_STORY,
    });
    expect(meta.ogType).toBe('article');
    expect(meta.ogTitle).toBe('Halaman Pertama Januari');
    expect(meta.imageUrl).toBe(
      `${CANONICAL_SITE_URL}/src/assets/images/season_q1_winter_1796040529258.jpg`
    );
    expect(meta.canonicalUrl).toBe(
      `${CANONICAL_SITE_URL}/calendar?month=1&date=2026-01-05&story=halaman-pertama-januari`
    );
    expect(meta.tags).toEqual(['januari', 'awal-tahun']);
  });

  it('never leaks PRIVATE or DRAFT stories or controlled /api/media/serve URLs into public OG tags', () => {
    const privateStory: Story = {
      ...SAMPLE_PUBLIC_STORY,
      title: 'Rahasia Pribadi',
      visibility: 'PRIVATE',
    };
    const meta = resolveRouteMeta({
      pathname: '/calendar',
      searchParams: new URLSearchParams('month=1&story=halaman-pertama-januari'),
      settings: BASE_SETTINGS,
      publicStory: privateStory,
    });
    expect(meta.title).not.toContain('Rahasia Pribadi');
    expect(meta.imageUrl).toBe(`${CANONICAL_SITE_URL}/og-preview.png`);

    const blockedImg = toPublicOgImageUrl('/api/media/serve/secret-asset-id', CANONICAL_SITE_URL);
    expect(blockedImg.url).toBe(`${CANONICAL_SITE_URL}/og-preview.png`);
    expect(blockedImg.isDefaultPreview).toBe(true);
  });

  it('marks /admin and /s/:token as noindex, nofollow, noarchive', () => {
    const adminMeta = resolveRouteMeta({ pathname: '/admin/settings', settings: BASE_SETTINGS });
    const shareMeta = resolveRouteMeta({ pathname: '/s/secret-token-123', settings: BASE_SETTINGS });
    expect(adminMeta.robots).toBe('noindex, nofollow, noarchive');
    expect(shareMeta.robots).toBe('noindex, nofollow, noarchive');
  });

  it('safely injects escaped HTML attributes and JSON-LD between OG_META markers', () => {
    const template = `<!doctype html><html><head><!-- OG_META_START --><title>Old</title><!-- OG_META_END --></head><body></body></html>`;
    const meta = resolveRouteMeta({
      pathname: '/calendar',
      searchParams: new URLSearchParams('month=1&story=halaman-pertama-januari'),
      settings: BASE_SETTINGS,
      publicStory: {
        ...SAMPLE_PUBLIC_STORY,
        title: 'Uji "Quote" & <Script>',
      },
    });
    const output = injectHeadMeta(template, meta);
    expect(output).toContain('property="og:image" content="https://recap.mikhayl.my.id/src/assets/images/season_q1_winter_1796040529258.jpg"');
    expect(output).toContain('name="twitter:card" content="summary_large_image"');
    expect(output).toContain('&lt;Script&gt;');
    expect(output).toContain('\\u003cScript\\u003e');
    expect(output).not.toContain('<Script>');
  });
});
