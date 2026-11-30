-- THE YEAR I LIVED · 2026
-- Row Level Security (RLS) Policies & Private Storage Setup
--
-- PENTING (Bootstrap Akun Pemilik):
-- 1. Matikan "Allow new users to sign up" pada Supabase Auth Dashboard setelah membuat akun pemilik pertama.
-- 2. Buat satu user pemilik melalui Supabase Auth Dashboard (Authentication -> Users -> Add user).
-- 3. Jalankan SQL berikut di SQL Editor dengan UUID user pemilik tersebut:
--    INSERT INTO public.profiles (id, email, display_name, role)
--    VALUES ('<OWNER_AUTH_USER_UUID>', '<OWNER_EMAIL>', 'Pemilik Arsip', 'OWNER')
--    ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_archive_owner()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'OWNER'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Enable RLS on all 13 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.yearly_reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- profiles: Owner only
CREATE POLICY "Owner reads own profile" ON public.profiles
  FOR SELECT USING (public.is_archive_owner());
CREATE POLICY "Owner updates own profile" ON public.profiles
  FOR UPDATE USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());

-- story_categories: Public read, Owner full CRUD
CREATE POLICY "Public reads categories" ON public.story_categories
  FOR SELECT USING (true);
CREATE POLICY "Owner manages categories" ON public.story_categories
  FOR ALL USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());

-- story_templates: Owner full CRUD (not sensitive)
CREATE POLICY "Owner manages templates" ON public.story_templates
  FOR ALL USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());

-- stories: Public reads ONLY PUBLISHED + PUBLIC; Owner has full access
CREATE POLICY "Public reads published public stories" ON public.stories
  FOR SELECT USING (status = 'PUBLISHED' AND visibility = 'PUBLIC');
CREATE POLICY "Owner manages all stories" ON public.stories
  FOR ALL USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());

-- story_blocks: Public reads blocks ONLY for PUBLISHED + PUBLIC stories
CREATE POLICY "Public reads public story blocks" ON public.story_blocks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.stories s
      WHERE s.id = story_blocks.story_id
        AND s.status = 'PUBLISHED'
        AND s.visibility = 'PUBLIC'
    )
  );
CREATE POLICY "Owner manages all story blocks" ON public.story_blocks
  FOR ALL USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());

-- calendar_entries: Public reads ONLY PUBLIC entries (and if linked to story, story must be PUBLISHED + PUBLIC)
CREATE POLICY "Public reads public calendar entries" ON public.calendar_entries
  FOR SELECT USING (
    visibility = 'PUBLIC'
    AND (
      story_id IS NULL OR EXISTS (
        SELECT 1 FROM public.stories s
        WHERE s.id = calendar_entries.story_id
          AND s.status = 'PUBLISHED'
          AND s.visibility = 'PUBLIC'
      )
    )
  );
CREATE POLICY "Owner manages calendar entries" ON public.calendar_entries
  FOR ALL USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());

-- monthly_reflections & yearly_reflections
CREATE POLICY "Public reads published public monthly reflections" ON public.monthly_reflections
  FOR SELECT USING (status = 'PUBLISHED' AND visibility = 'PUBLIC');
CREATE POLICY "Owner manages monthly reflections" ON public.monthly_reflections
  FOR ALL USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());

CREATE POLICY "Public reads published public yearly reflection" ON public.yearly_reflections
  FOR SELECT USING (status = 'PUBLISHED' AND visibility = 'PUBLIC');
CREATE POLICY "Owner manages yearly reflection" ON public.yearly_reflections
  FOR ALL USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());

-- site_settings: Public read, Owner manage
CREATE POLICY "Public reads site settings" ON public.site_settings
  FOR SELECT USING (true);
CREATE POLICY "Owner manages site settings" ON public.site_settings
  FOR ALL USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());

-- media_assets & story_media: Owner only direct access; public access goes through server signed URLs
CREATE POLICY "Owner manages media assets" ON public.media_assets
  FOR ALL USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());
CREATE POLICY "Owner manages story media" ON public.story_media
  FOR ALL USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());

-- share_tokens & activity_logs: Strictly Owner only (server uses service_role to validate token hash)
CREATE POLICY "Owner manages share tokens" ON public.share_tokens
  FOR ALL USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());
CREATE POLICY "Owner reads activity logs" ON public.activity_logs
  FOR ALL USING (public.is_archive_owner()) WITH CHECK (public.is_archive_owner());

-- Private Storage Bucket setup (run once)
INSERT INTO storage.buckets (id, name, public)
VALUES ('archive-media', 'archive-media', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Owner uploads and manages archive media"
ON storage.objects FOR ALL
USING (bucket_id = 'archive-media' AND public.is_archive_owner())
WITH CHECK (bucket_id = 'archive-media' AND public.is_archive_owner());
