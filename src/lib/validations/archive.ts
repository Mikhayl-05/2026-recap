import { z } from 'zod';

export const VisibilitySchema = z.enum(['PUBLIC', 'UNLISTED', 'PRIVATE']);
export const PublishStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']);
export const CalendarEntryTypeSchema = z.enum(['SINGLE_DAY', 'DATE_RANGE', 'WEEKLY_ENTRY']);
export const Date2026Schema = z
  .string()
  .regex(/^2026-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, 'Tanggal harus berada dalam tahun 2026 (YYYY-MM-DD)')
  .refine((val) => {
    const [y, m, d] = val.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === 2026 && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }, 'Tanggal kalender tidak valid pada tahun 2026');

export const SafeUrlSchema = z
  .string()
  .trim()
  .refine((val) => {
    if (!val) return true;
    if (val.startsWith('/')) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'URL harus berupa path lokal atau tautan http/https yang valid');

const BaseBlock = z.object({
  id: z.string().min(1),
  order_index: z.number().int().min(0),
});

export const StoryBlockSchema = z.discriminatedUnion('block_type', [
  BaseBlock.extend({
    block_type: z.literal('heading'),
    content: z.object({
      text: z.string().min(1, 'Judul bagian wajib diisi'),
      level: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(2),
      kicker: z.string().optional(),
    }),
    config: z.object({ align: z.enum(['left', 'center']).optional() }).default({}),
  }),
  BaseBlock.extend({
    block_type: z.literal('rich_text'),
    content: z.object({
      html: z.string(),
      drop_cap: z.boolean().optional(),
    }),
    config: z.object({ measure: z.enum(['prose', 'wide']).optional() }).default({}),
  }),
  BaseBlock.extend({
    block_type: z.literal('image'),
    content: z.object({
      media_id: z.string().optional(),
      url: SafeUrlSchema,
      caption: z.string().optional(),
      alt: z.string().default(''),
    }),
    config: z
      .object({
        aspect: z.enum(['16:9', '4:3', '3:4', 'auto']).optional(),
        full_bleed: z.boolean().optional(),
      })
      .default({}),
  }),
  BaseBlock.extend({
    block_type: z.literal('gallery'),
    content: z.object({
      items: z.array(
        z.object({
          media_id: z.string().optional(),
          url: SafeUrlSchema,
          caption: z.string().optional(),
          alt: z.string().optional(),
        })
      ),
      caption: z.string().optional(),
    }),
    config: z
      .object({
        layout: z.enum(['grid-2', 'grid-3', 'editorial']).default('grid-2'),
      })
      .default({ layout: 'grid-2' }),
  }),
  BaseBlock.extend({
    block_type: z.literal('video'),
    content: z.object({
      media_id: z.string().optional(),
      url: SafeUrlSchema,
      caption: z.string().optional(),
      poster: SafeUrlSchema.optional(),
    }),
    config: z
      .object({
        autoplay: z.boolean().optional(),
        controls: z.boolean().optional(),
      })
      .default({ controls: true }),
  }),
  BaseBlock.extend({
    block_type: z.literal('quote'),
    content: z.object({
      text: z.string().min(1, 'Teks kutipan wajib diisi'),
      attribution: z.string().optional(),
    }),
    config: z.object({ variant: z.enum(['editorial', 'minimal']).optional() }).default({}),
  }),
  BaseBlock.extend({
    block_type: z.literal('timeline'),
    content: z.object({
      title: z.string().optional(),
      items: z.array(
        z.object({
          id: z.string().min(1),
          time: z.string().min(1),
          title: z.string().min(1),
          description: z.string().default(''),
          icon: z.string().optional(),
        })
      ),
    }),
    config: z.object({ compact: z.boolean().optional() }).default({}),
  }),
  BaseBlock.extend({
    block_type: z.literal('divider'),
    content: z.object({ label: z.string().optional() }).default({}),
    config: z.object({ style: z.enum(['hairline', 'ornament', 'gold']).default('hairline') }).default({ style: 'hairline' }),
  }),
  BaseBlock.extend({
    block_type: z.literal('highlight'),
    content: z.object({
      title: z.string().min(1),
      description: z.string().default(''),
      accent_style: z.enum(['gold', 'ivory', 'charcoal']).default('gold'),
    }),
    config: z.record(z.string(), z.unknown()).default({}),
  }),
  BaseBlock.extend({
    block_type: z.literal('statistics'),
    content: z.object({
      title: z.string().optional(),
      items: z.array(
        z.object({
          id: z.string().min(1),
          label: z.string().min(1),
          value: z.string().min(1),
          unit: z.string().optional(),
        })
      ),
    }),
    config: z.object({ columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional() }).default({}),
  }),
  BaseBlock.extend({
    block_type: z.literal('audio'),
    content: z.object({
      url: SafeUrlSchema,
      title: z.string().min(1),
      artist: z.string().optional(),
      duration: z.string().optional(),
    }),
    config: z.record(z.string(), z.unknown()).default({}),
  }),
  BaseBlock.extend({
    block_type: z.literal('location'),
    content: z.object({
      place_name: z.string().min(1),
      region: z.string().optional(),
      coordinates: z.string().optional(),
      note: z.string().optional(),
    }),
    config: z.record(z.string(), z.unknown()).default({}),
  }),
  BaseBlock.extend({
    block_type: z.literal('mood'),
    content: z.object({
      mood: z.string().min(1),
      energy: z.string().optional(),
      weather: z.string().optional(),
      note: z.string().optional(),
    }),
    config: z.record(z.string(), z.unknown()).default({}),
  }),
  BaseBlock.extend({
    block_type: z.literal('spacer'),
    content: z.object({}).default({}),
    config: z.object({ size: z.enum(['sm', 'md', 'lg']).default('md') }).default({ size: 'md' }),
  }),
]);

export const StoryInputSchema = z.object({
  title: z.string().trim().min(1, 'Judul cerita wajib diisi').max(180),
  subtitle: z.string().trim().max(260).nullable().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung'),
  description: z.string().trim().max(600).nullable().optional(),
  cover_image_id: z.string().nullable().optional(),
  cover_image_url: SafeUrlSchema.nullable().optional(),
  story_date: Date2026Schema,
  category_id: z.string().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  template_key: z.string().default('minimal_journal'),
  status: PublishStatusSchema.default('DRAFT'),
  visibility: VisibilitySchema.default('PRIVATE'),
  is_featured: z.boolean().default(false),
  closing_note: z.string().trim().max(1000).nullable().optional(),
  blocks: z.array(StoryBlockSchema).default([]),
  expected_updated_at: z.string().optional(),
});

export const CalendarEntryInputSchema = z
  .object({
    story_id: z.string().nullable().optional(),
    entry_type: CalendarEntryTypeSchema,
    label: z.string().trim().min(1, 'Label kalender wajib diisi').max(120),
    category_id: z.string().nullable().optional(),
    indicator_color: z
      .string()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Warna indikator harus berformat hex 6 digit')
      .default('#B99B69'),
    visibility: VisibilitySchema.default('PRIVATE'),
    start_date: Date2026Schema,
    end_date: Date2026Schema,
  })
  .refine((data) => data.start_date <= data.end_date, {
    message: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai',
    path: ['end_date'],
  });

export const ReflectionSectionSchema = z.object({
  id: z.string().min(1),
  key: z.enum([
    'opening_quote',
    'monthly_summary',
    'memorable_moments',
    'proud_moments',
    'difficult_moments',
    'lessons_learned',
    'gratitude',
    'hopes_next_month',
    'photo_collection',
    'custom_block',
  ]),
  title: z.string().min(1),
  enabled: z.boolean(),
  order_index: z.number().int().min(0),
  blocks: z.array(StoryBlockSchema).default([]),
});

export const MonthlyReflectionInputSchema = z.object({
  month: z.number().int().min(1).max(12),
  title: z.string().trim().min(1, 'Judul refleksi wajib diisi').max(180),
  subtitle: z.string().trim().max(260).nullable().optional(),
  cover_image_url: SafeUrlSchema.nullable().optional(),
  opening_quote: z.string().trim().max(600).nullable().optional(),
  quote_attribution: z.string().trim().max(120).nullable().optional(),
  summary: z.string().trim().max(4000).nullable().optional(),
  sections: z.array(ReflectionSectionSchema).default([]),
  status: PublishStatusSchema.default('DRAFT'),
  visibility: VisibilitySchema.default('PUBLIC'),
});

export const YearlyReflectionInputSchema = z.object({
  title: z.string().trim().min(1).max(180),
  subtitle: z.string().trim().max(260),
  cover_image_url: SafeUrlSchema.nullable().optional(),
  opening_note: z.string().trim().max(3000),
  personal_letter: z.string().trim().max(12000),
  closing_note: z.string().trim().max(3000),
  welcome_next_year: z.string().trim().max(3000),
  chapters: z
    .array(
      z.object({
        id: z.string().min(1),
        key: z.string().min(1),
        title: z.string().min(1),
        subtitle: z.string().default(''),
        order_index: z.number().int().min(0),
        blocks: z.array(StoryBlockSchema).default([]),
      })
    )
    .default([]),
  status: PublishStatusSchema.default('DRAFT'),
  visibility: VisibilitySchema.default('PUBLIC'),
});

export const ShareTokenCreateSchema = z.object({
  story_id: z.string().min(1),
  label: z.string().trim().max(100).optional(),
  expires_in_days: z.number().int().min(1).max(365).nullable().optional(),
});

export const SiteSettingsInputSchema = z.object({
  site_title: z.string().trim().min(1).max(80),
  year_label: z.string().trim().min(4).max(10),
  tagline: z.string().trim().min(1).max(160),
  intro_enabled: z.boolean(),
  intro_eyebrow: z.string().trim().max(120),
  intro_headline: z.string().trim().max(120),
  intro_subcopy: z.string().trim().max(260),
  default_theme: z.enum(['light', 'dark', 'mixed']),
  default_story_visibility: VisibilitySchema,
  meta_description: z.string().trim().max(320),
  owner_display_name: z.string().trim().min(1).max(100),
  footer_note: z.string().trim().max(300),
});

export const AllowedImageMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'] as const;
export const AllowedVideoMimes = ['video/mp4', 'video/webm', 'video/quicktime'] as const;
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25MB
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100MB

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100) || 'cerita-2026';
}
