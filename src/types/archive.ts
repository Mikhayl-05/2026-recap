export type Visibility = 'PUBLIC' | 'UNLISTED' | 'PRIVATE';
export type PublishStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type CalendarEntryType = 'SINGLE_DAY' | 'DATE_RANGE' | 'WEEKLY_ENTRY';
export type ThemePreference = 'light' | 'dark' | 'mixed';
export type MediaKind = 'image' | 'video';

export type StoryBlockType =
  | 'heading'
  | 'rich_text'
  | 'image'
  | 'gallery'
  | 'video'
  | 'quote'
  | 'timeline'
  | 'divider'
  | 'highlight'
  | 'statistics'
  | 'audio'
  | 'location'
  | 'mood'
  | 'spacer';

export interface StoryBlockBase<T extends StoryBlockType, C, Cfg = Record<string, unknown>> {
  id: string;
  story_id?: string;
  block_type: T;
  content: C;
  config: Cfg;
  order_index: number;
}

export interface TimelineItem {
  id: string;
  time: string;
  title: string;
  description: string;
  icon?: string;
}

export interface StatItem {
  id: string;
  label: string;
  value: string;
  unit?: string;
}

export interface GalleryItem {
  media_id?: string;
  url: string;
  caption?: string;
  alt?: string;
}

export type StoryBlock =
  | StoryBlockBase<'heading', { text: string; level: 1 | 2 | 3; kicker?: string }, { align?: 'left' | 'center' }>
  | StoryBlockBase<'rich_text', { html: string; drop_cap?: boolean }, { measure?: 'prose' | 'wide' }>
  | StoryBlockBase<'image', { media_id?: string; url: string; caption?: string; alt: string }, { aspect?: '16:9' | '4:3' | '3:4' | 'auto'; full_bleed?: boolean }>
  | StoryBlockBase<'gallery', { items: GalleryItem[]; caption?: string }, { layout: 'grid-2' | 'grid-3' | 'editorial' }>
  | StoryBlockBase<'video', { media_id?: string; url: string; caption?: string; poster?: string }, { autoplay?: boolean; controls?: boolean }>
  | StoryBlockBase<'quote', { text: string; attribution?: string }, { variant?: 'editorial' | 'minimal' }>
  | StoryBlockBase<'timeline', { title?: string; items: TimelineItem[] }, { compact?: boolean }>
  | StoryBlockBase<'divider', { label?: string }, { style: 'hairline' | 'ornament' | 'gold' }>
  | StoryBlockBase<'highlight', { title: string; description: string; accent_style: 'gold' | 'ivory' | 'charcoal' }, Record<string, unknown>>
  | StoryBlockBase<'statistics', { title?: string; items: StatItem[] }, { columns?: 2 | 3 | 4 }>
  | StoryBlockBase<'audio', { url: string; title: string; artist?: string; duration?: string }, Record<string, unknown>>
  | StoryBlockBase<'location', { place_name: string; region?: string; coordinates?: string; note?: string }, Record<string, unknown>>
  | StoryBlockBase<'mood', { mood: string; energy?: string; weather?: string; note?: string }, Record<string, unknown>>
  | StoryBlockBase<'spacer', Record<string, never>, { size: 'sm' | 'md' | 'lg' }>;

export interface Profile {
  id: string;
  email: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  role: 'OWNER';
  created_at: string;
  updated_at: string;
}

export interface StoryCategory {
  id: string;
  name: string;
  slug: string;
  color: string;
  description: string | null;
  created_at: string;
}

export interface Story {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  description: string | null;
  cover_image_id: string | null;
  cover_image_url: string | null;
  story_date: string; // YYYY-MM-DD in 2026
  category_id: string | null;
  category_name?: string | null;
  category_color?: string | null;
  tags: string[];
  template_key: string;
  status: PublishStatus;
  visibility: Visibility;
  is_featured: boolean;
  is_demo: boolean;
  closing_note: string | null;
  blocks: StoryBlock[];
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface CalendarEntry {
  id: string;
  story_id: string | null;
  story_slug?: string | null;
  story_title?: string | null;
  story_visibility?: Visibility | null;
  story_status?: PublishStatus | null;
  entry_type: CalendarEntryType;
  label: string;
  category_id: string | null;
  category_name?: string | null;
  indicator_color: string;
  visibility: Visibility;
  start_date: string; // 2026-MM-DD
  end_date: string;   // 2026-MM-DD
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReflectionSection {
  id: string;
  key:
    | 'opening_quote'
    | 'monthly_summary'
    | 'memorable_moments'
    | 'proud_moments'
    | 'difficult_moments'
    | 'lessons_learned'
    | 'gratitude'
    | 'hopes_next_month'
    | 'photo_collection'
    | 'custom_block';
  title: string;
  enabled: boolean;
  order_index: number;
  blocks: StoryBlock[];
}

export interface MonthlyReflection {
  id: string;
  month: number; // 1..12
  year: 2026;
  title: string;
  subtitle: string | null;
  cover_image_url: string | null;
  opening_quote: string | null;
  quote_attribution: string | null;
  summary: string | null;
  sections: ReflectionSection[];
  status: PublishStatus;
  visibility: Visibility;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface YearlyChapterItem {
  id: string;
  key: string;
  title: string;
  subtitle: string;
  order_index: number;
  blocks: StoryBlock[];
}

export interface YearlyReflection {
  id: string;
  year: 2026;
  title: string;
  subtitle: string;
  cover_image_url: string | null;
  opening_note: string;
  personal_letter: string;
  closing_note: string;
  welcome_next_year: string;
  chapters: YearlyChapterItem[];
  status: PublishStatus;
  visibility: Visibility;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  original_name: string;
  storage_path: string;
  mime_type: string;
  media_kind: MediaKind;
  size_bytes: number;
  alt_text: string;
  caption: string;
  is_demo: boolean;
  reference_count?: number;
  url: string;
  created_at: string;
  updated_at: string;
}

export interface StoryTemplate {
  id: string;
  key: string;
  name: string;
  description: string;
  default_blocks: StoryBlock[];
}

export interface SiteSettings {
  id: string;
  site_title: string;
  year_label: string;
  tagline: string;
  intro_enabled: boolean;
  intro_eyebrow: string;
  intro_headline: string;
  intro_subcopy: string;
  default_theme: ThemePreference;
  default_story_visibility: Visibility;
  meta_description: string;
  owner_display_name: string;
  footer_note: string;
  updated_at: string;
}

export interface ShareTokenRecord {
  id: string;
  story_id: string;
  token_hash: string;
  label: string | null;
  created_at: string;
  expires_at: string | null;
  revoked_at: string | null;
}

export interface ActivityLog {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  created_at: string;
}

export interface MonthOverviewCard {
  month: number;
  name: string;
  short_name: string;
  cover_image_url: string;
  description: string;
  story_count: number;
  marked_days_count: number;
  has_reflection: boolean;
}

export interface BackupManifest {
  backup_version: string;
  schema_version: number;
  created_at: string;
  app_name: string;
  app_version: string;
  year: 2026;
  record_counts: {
    stories: number;
    story_blocks: number;
    calendar_entries: number;
    monthly_reflections: number;
    yearly_reflections: number;
    categories: number;
    templates: number;
    media_assets: number;
    story_media: number;
    site_settings: number;
  };
  media_count: number;
  notes: string;
}
