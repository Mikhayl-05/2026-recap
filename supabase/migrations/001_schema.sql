-- THE YEAR I LIVED · 2026
-- Complete PostgreSQL Schema Migration for Supabase

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Trigger function for automatic updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. profiles (Owner profile, mapped 1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT 'Pemilik Arsip',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'OWNER' CHECK (role IN ('OWNER')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. story_categories
CREATE TABLE IF NOT EXISTS public.story_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL DEFAULT '#B99B69' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. media_assets (metadata only; original files reside in private Supabase Storage bucket)
CREATE TABLE IF NOT EXISTS public.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  media_kind TEXT NOT NULL CHECK (media_kind IN ('image', 'video')),
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
  alt_text TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_media_assets_updated_at
  BEFORE UPDATE ON public.media_assets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. story_templates
CREATE TABLE IF NOT EXISTS public.story_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  default_blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. stories (default visibility = PRIVATE)
CREATE TABLE IF NOT EXISTS public.stories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  cover_image_id UUID REFERENCES public.media_assets(id) ON DELETE SET NULL,
  cover_image_url TEXT,
  story_date DATE NOT NULL CHECK (story_date >= DATE '2026-01-01' AND story_date <= DATE '2026-12-31'),
  category_id UUID REFERENCES public.story_categories(id) ON DELETE SET NULL,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  template_key TEXT NOT NULL DEFAULT 'minimal_journal',
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  visibility TEXT NOT NULL DEFAULT 'PRIVATE' CHECK (visibility IN ('PUBLIC', 'UNLISTED', 'PRIVATE')),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  closing_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_stories_date ON public.stories(story_date);
CREATE INDEX IF NOT EXISTS idx_stories_status_visibility ON public.stories(status, visibility);
CREATE INDEX IF NOT EXISTS idx_stories_category ON public.stories(category_id);

CREATE TRIGGER trg_stories_updated_at
  BEFORE UPDATE ON public.stories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. story_blocks (validated JSONB blocks belonging to a story)
CREATE TABLE IF NOT EXISTS public.story_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id UUID NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  block_type TEXT NOT NULL CHECK (
    block_type IN (
      'heading', 'rich_text', 'image', 'gallery', 'video', 'quote',
      'timeline', 'divider', 'highlight', 'statistics', 'audio',
      'location', 'mood', 'spacer'
    )
  ),
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  order_index INTEGER NOT NULL CHECK (order_index >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_story_blocks_story_order ON public.story_blocks(story_id, order_index);

CREATE TRIGGER trg_story_blocks_updated_at
  BEFORE UPDATE ON public.story_blocks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. story_media (many-to-many reuse tracking; prevents unsafe delete)
CREATE TABLE IF NOT EXISTS public.story_media (
  story_id UUID NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  media_id UUID NOT NULL REFERENCES public.media_assets(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (story_id, media_id)
);

-- 8. calendar_entries (supports multiple stories per date & multiple entries per story)
CREATE TABLE IF NOT EXISTS public.calendar_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id UUID REFERENCES public.stories(id) ON DELETE CASCADE,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('SINGLE_DAY', 'DATE_RANGE', 'WEEKLY_ENTRY')),
  label TEXT NOT NULL,
  category_id UUID REFERENCES public.story_categories(id) ON DELETE SET NULL,
  indicator_color TEXT NOT NULL DEFAULT '#B99B69' CHECK (indicator_color ~ '^#[0-9A-Fa-f]{6}$'),
  visibility TEXT NOT NULL DEFAULT 'PRIVATE' CHECK (visibility IN ('PUBLIC', 'UNLISTED', 'PRIVATE')),
  start_date DATE NOT NULL CHECK (start_date >= DATE '2026-01-01' AND start_date <= DATE '2026-12-31'),
  end_date DATE NOT NULL CHECK (end_date >= DATE '2026-01-01' AND end_date <= DATE '2026-12-31' AND end_date >= start_date),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_calendar_entries_dates ON public.calendar_entries(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_calendar_entries_story ON public.calendar_entries(story_id);

CREATE TRIGGER trg_calendar_entries_updated_at
  BEFORE UPDATE ON public.calendar_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. monthly_reflections
CREATE TABLE IF NOT EXISTS public.monthly_reflections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  month INTEGER NOT NULL UNIQUE CHECK (month >= 1 AND month <= 12),
  year INTEGER NOT NULL DEFAULT 2026 CHECK (year = 2026),
  title TEXT NOT NULL,
  subtitle TEXT,
  cover_image_url TEXT,
  opening_quote TEXT,
  quote_attribution TEXT,
  summary TEXT,
  sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  visibility TEXT NOT NULL DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC', 'UNLISTED', 'PRIVATE')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_monthly_reflections_updated_at
  BEFORE UPDATE ON public.monthly_reflections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. yearly_reflections
CREATE TABLE IF NOT EXISTS public.yearly_reflections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  year INTEGER NOT NULL UNIQUE DEFAULT 2026 CHECK (year = 2026),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT,
  opening_note TEXT NOT NULL DEFAULT '',
  personal_letter TEXT NOT NULL DEFAULT '',
  closing_note TEXT NOT NULL DEFAULT '',
  welcome_next_year TEXT NOT NULL DEFAULT '',
  chapters JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  visibility TEXT NOT NULL DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC', 'UNLISTED', 'PRIVATE')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_yearly_reflections_updated_at
  BEFORE UPDATE ON public.yearly_reflections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. site_settings
CREATE TABLE IF NOT EXISTS public.site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_title TEXT NOT NULL DEFAULT 'THE YEAR I LIVED',
  year_label TEXT NOT NULL DEFAULT '2026',
  tagline TEXT NOT NULL DEFAULT 'A year of becoming.',
  intro_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  intro_eyebrow TEXT NOT NULL DEFAULT 'THE YEAR I LIVED',
  intro_headline TEXT NOT NULL DEFAULT '2026.',
  intro_subcopy TEXT NOT NULL DEFAULT '365 days. Countless moments. One story.',
  default_theme TEXT NOT NULL DEFAULT 'mixed' CHECK (default_theme IN ('light', 'dark', 'mixed')),
  default_story_visibility TEXT NOT NULL DEFAULT 'PRIVATE' CHECK (default_story_visibility IN ('PUBLIC', 'UNLISTED', 'PRIVATE')),
  meta_description TEXT NOT NULL DEFAULT '',
  owner_display_name TEXT NOT NULL DEFAULT 'Pemilik Arsip',
  footer_note TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 12. share_tokens (only SHA-256 token_hash stored; raw token is never saved)
CREATE TABLE IF NOT EXISTS public.share_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id UUID NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_share_tokens_story ON public.share_tokens(story_id);
CREATE INDEX IF NOT EXISTS idx_share_tokens_hash ON public.share_tokens(token_hash);

-- 13. activity_logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.activity_logs(created_at DESC);
