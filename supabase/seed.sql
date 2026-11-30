-- THE YEAR I LIVED · 2026
-- Initial Seed Data (Categories, Story Templates, Default Site Settings, Demo Notice)

INSERT INTO public.story_categories (id, name, slug, color, description)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'Refleksi', 'refleksi', '#B99B69', 'Catatan kontemplatif dan pemaknaan perjalanan diri.'),
  ('11111111-1111-4111-8111-111111111102', 'Perjalanan', 'perjalanan', '#6E7F74', 'Jejak tempat baru, lanskap, dan perpindahan ruang.'),
  ('11111111-1111-4111-8111-111111111103', 'Karya & Pencapaian', 'karya-pencapaian', '#8C6D46', 'Tonggak proyek, pekerjaan, dan proses kreatif.'),
  ('11111111-1111-4111-8111-111111111104', 'Keseharian', 'keseharian', '#7A776E', 'Momen sunyi yang membentuk hari-hari biasa.'),
  ('11111111-1111-4111-8111-111111111105', 'Manusia & Percakapan', 'manusia-percakapan', '#9A6352', 'Pertemuan, surat, dan kenangan bersama orang terdekat.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.story_templates (key, name, description, default_blocks)
VALUES
  ('minimal_journal', 'Minimal Journal', 'Struktur ringkas untuk catatan harian yang tenang dan intim.', '[]'::jsonb),
  ('cinematic_story', 'Cinematic Story', 'Penceritaan editorial berlapis dengan heading, gambar penuh, kutipan, dan lokasi.', '[]'::jsonb),
  ('photo_diary', 'Photo Diary', 'Esai visual dengan galeri foto dan keterangan singkat.', '[]'::jsonb),
  ('timeline', 'Timeline', 'Kronologi jam demi jam untuk hari yang padat peristiwa.', '[]'::jsonb),
  ('blank_canvas', 'Blank Canvas', 'Kanvas kosong untuk menyusun blok cerita sepenuhnya dari awal.', '[]'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.site_settings (
  site_title, year_label, tagline, intro_enabled,
  intro_eyebrow, intro_headline, intro_subcopy,
  default_theme, default_story_visibility, meta_description,
  owner_display_name, footer_note
)
SELECT
  'THE YEAR I LIVED',
  '2026',
  'A year of becoming.',
  TRUE,
  'THE YEAR I LIVED',
  '2026.',
  '365 days. Countless moments. One story.',
  'mixed',
  'PRIVATE',
  'Arsip digital personal yang mendokumentasikan seluruh perjalanan hidup sepanjang 2026.',
  'Pemilik Arsip',
  'Diarsipkan sebagai dokumenter personal sepanjang tahun 2026.'
WHERE NOT EXISTS (SELECT 1 FROM public.site_settings);
