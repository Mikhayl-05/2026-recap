# THE YEAR I LIVED · 2026

> *A year of becoming. 365 days. Countless moments. One story.*

Personal digital archive, kalender interaktif tahun 2026, jurnal dokumenter, refleksi bulanan & tahunan, serta Creator Studio privat lengkap dengan sistem privasi, tautan berbagi terenkripsi, pustaka media, dan backup/restore ZIP terverifikasi checksum.

---

## 1. Project Overview

**THE YEAR I LIVED · 2026** dirancang sebagai arsip dokumenter personal berdesain editorial (*Midnight Charcoal* `#171916`, *Warm Ivory* `#F4F0E7`, *Soft Sand* `#E7DFD0`, *Antique Gold* `#B99B69`, *Muted Stone* `#A6A49B`) dengan pengalaman cahaya-gelap campuran (*mixed light-dark theme*) serta tombol pergantian tema manual.

---

## 2. Features

- **Cinematic Intro (`/intro`)**: Urutan animasi bertahap dengan `sessionStorage` agar tidak berulang pada sesi yang sama, plus tombol *Lewati Intro*.
- **Year Overview (`/`)**: Hero 2026, statistik tahunan, grid 12 bulan (Januari–Desember 2026), *Sorotan Momen*, dan pratinjau refleksi tahunan.
- **Calendar Explorer (`/calendar`)**: Kalender Senin–Minggu khusus 2026 (non-kabisat, 365 hari) dengan tampilan Bulanan, Mingguan, dan Agenda; penanda *Single Day*, *Date Range* menyambung, dan *Weekly Entry*; multi-cerita per tanggal; pencarian & filter kategori.
- **Cinematic Story Sidepanel**: Panel baca geser dari kanan (45–55% layar desktop, layar penuh di seluler) dengan *independent scroll*, pemilih multi-cerita, cerita terkait, navigasi sebelumnya/berikutnya, tombol `Escape`, dan *deep linking*.
- **Story Content Engine (14 Blok)**: `heading`, `rich_text` (Tiptap), `image`, `gallery` (dengan *lightbox*), `video`, `quote`, `timeline`, `divider`, `highlight`, `statistics`, `audio`, `location`, `mood`, dan `spacer`.
- **Monthly & Yearly Reflections (`/reflections/[month]`, `/the-year`)**: Halaman refleksi bulanan fleksibel dengan *empty state* elegan serta penutup dokumenter 9 babak untuk akhir tahun 2026.
- **Creator Studio (`/admin`)**: Dasbor statistik riil, Hybrid Story Editor (5 template + Tiptap + drag-and-drop `dnd-kit` + undo/redo + debounced autosave + optimistic concurrency `updated_at`), Calendar Manager, Reflections Editor, Media Library dengan pelacakan referensi & *safe delete*, serta Settings.
- **Visibility & Secure Share Tokens (`/s/[token]`)**: Status `PUBLIC`, `UNLISTED`, dan `PRIVATE` (bawaan untuk cerita baru). Token dibuat secara kriptografis, disimpan hanya sebagai hash SHA-256, mendukung kedaluwarsa, pencabutan, dan `noindex`.
- **Full ZIP Backup & Restore**: Ekspor dan pemulihan `THE_YEAR_I_LIVED_BACKUP_2026.zip` lengkap dengan `manifest.json` dan `checksums.json` (SHA-256) serta proteksi *ZIP slip* dan *path traversal*.

---

## 3. Technology Stack

- **Runtime Preview**: React 19, TypeScript, Tailwind CSS v4, Express (`server.ts`), Vite, SQLite (`node:sqlite`) sebagai fallback lokal terenkripsi saat kredensial Supabase belum diisi.
- **Target Produksi & Ekspor**: Next.js App Router (`nextjs-export/`), Supabase PostgreSQL, Supabase Auth, Supabase Storage, Vercel.
- **UI & Editor**: shadcn/ui (Radix primitives), Framer Motion (`motion/react`), Lucide React, Tiptap Rich Text Editor, `dnd-kit`, Zod, JSZip, Vitest.

---

## 4. Installation

```bash
npm install
```

---

## 5. Local Development

```bash
cp .env.example .env
npm run dev
```

Aplikasi berjalan pada `http://localhost:3000`.

Jika environment Supabase (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) belum diisi, server otomatis menggunakan database SQLite persisten (`data/archive.db`) dan brankas media lokal (`data/media/`) yang berisi data `[DEMO]` agar seluruh fitur dapat diuji langsung.

---

## 6. Environment Variables

Lihat `.env.example`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ADMIN_USER_ID=
ADMIN_PASSCODE=
APP_URL=
```

> Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` pada kode sisi klien atau melakukan commit `.env*` ke GitHub.

---

## 7. Supabase Project Setup

1. Buat proyek baru di [Supabase](https://supabase.com).
2. Salin `Project URL`, `anon public key`, dan `service_role key` ke environment variables.

---

## 8. Database Migrations

Jalankan berkas SQL berikut melalui **Supabase SQL Editor** secara berurutan:

1. `supabase/migrations/001_schema.sql` — membuat seluruh 13 tabel (`profiles`, `stories`, `story_blocks`, `calendar_entries`, `story_categories`, `monthly_reflections`, `yearly_reflections`, `media_assets`, `story_media`, `story_templates`, `site_settings`, `share_tokens`, `activity_logs`), indeks, *check constraints*, dan trigger `updated_at`.
2. `supabase/seed.sql` — mengisi kategori awal, 5 template cerita, dan pengaturan situs.

---

## 9. RLS Configuration

Jalankan `supabase/policies/002_rls.sql` pada **Supabase SQL Editor**. Kebijakan memastikan:
- Publik hanya dapat membaca cerita `PUBLISHED` dengan `visibility = 'PUBLIC'`.
- Cerita `UNLISTED` hanya dapat dibuka via endpoint server `/s/[token]` dengan validasi hash token.
- Cerita `PRIVATE`, draf, `share_tokens`, dan `activity_logs` hanya dapat diakses oleh akun `OWNER`.

---

## 10. Owner Account Setup

1. Pada **Supabase Auth Dashboard**, nonaktifkan *Allow new users to sign up* (tidak ada registrasi publik).
2. Buat 1 pengguna pemilik pada **Authentication -> Users -> Add User**.
3. Daftarkan UUID pengguna tersebut ke tabel `public.profiles`:

```sql
INSERT INTO public.profiles (id, email, display_name, role)
VALUES ('<UUID_PENGGUNA_AUTH>', '<EMAIL_PEMILIK>', 'Pemilik Arsip', 'OWNER')
ON CONFLICT (id) DO NOTHING;
```

4. Masukkan `<UUID_PENGGUNA_AUTH>` ke variabel `ADMIN_USER_ID`.

---

## 11. Storage Configuration

Berkas `supabase/policies/002_rls.sql` membuat bucket privat `archive-media` (`public = false`). Akses media untuk publik atau tamu token privat diberikan secara terkontrol melalui server menggunakan *Signed URLs* berdurasi singkat.

---

## 12. GitHub Integration

```bash
git init
git add .
git commit -m "feat: inisialisasi THE YEAR I LIVED 2026"
git remote add origin https://github.com/<username>/the-year-i-lived-2026.git
git push -u origin main
```

---

## 13. Vercel Deployment

1. Import repository `the-year-i-lived-2026` ke Vercel (arahkan Root Directory ke `nextjs-export/` apabila ingin menggunakan struktur Next.js App Router murni, atau konfigurasikan build sesuai target).
2. Tambahkan seluruh variabel pada `.env.example` ke **Vercel Environment Variables**.
3. Pada Supabase **Authentication -> URL Configuration**, daftarkan domain Vercel Anda sebagai *Site URL* dan *Redirect URL*.

---

## 14. Backup and Restore

### Struktur `THE_YEAR_I_LIVED_BACKUP_2026.zip`
- `manifest.json`: versi backup, versi skema, waktu pembuatan, jumlah setiap tabel dan media.
- `checksums.json`: digest SHA-256 untuk setiap file dalam arsip.
- `database/`: seluruh tabel konten dalam format JSON (`stories`, `calendar_entries`, `monthly_reflections`, `yearly_reflections`, `categories`, `templates`, `media_assets`, `story_media`, `site_settings`).
- `stories/`, `calendar/`, `reflections/`, `settings/`, `media/`: berkas terorganisasi beserta file media asli.

> Backup tidak pernah menyertakan kata sandi, sesi otentikasi, service role key, maupun raw share token. Proses restore memvalidasi skema, seluruh checksum SHA-256, ukuran file, dan menolak segala pola *path traversal* / *ZIP slip* sebelum meminta konfirmasi pemulihan.

---

## 15. Troubleshooting

- **Cerita baru tidak muncul di kalender publik**: Pastikan status cerita adalah `PUBLISHED` dan visibilitas diubah dari bawaan `PRIVATE` ke `PUBLIC`.
- **Tautan `/s/[token]` ditolak**: Periksa apakah token sudah dicabut, kedaluwarsa, atau cerita masih berstatus `PRIVATE`/`DRAFT`.
- **Media tidak bisa dihapus**: Sistem menolak penghapusan media yang masih direferensikan oleh cerita agar tidak memunculkan gambar rusak. Gunakan konfirmasi penghapusan paksa jika ingin melepas referensi sekaligus.

---

## Dokumentasi Singkat Blok Konten (14 Tipe)

Setiap blok disimpan sebagai objek JSONB tervalidasi Zod dengan field `id`, `block_type`, `order_index`, `content`, dan `config`:
1. `heading` (`text`, `level`, `kicker`)
2. `rich_text` (`html`, `drop_cap`)
3. `image` (`media_id`, `url`, `alt`, `caption`)
4. `gallery` (`items[]`, `caption`, layout `grid-2` / `grid-3` / `editorial`)
5. `video` (`media_id`, `url`, `caption`, `poster`)
6. `quote` (`text`, `attribution`)
7. `timeline` (`title`, `items[{id, time, title, description}]`)
8. `divider` (`label`, style `hairline` / `gold`)
9. `highlight` (`title`, `description`, `accent_style`)
10. `statistics` (`title`, `items[{id, label, value, unit}]`)
11. `audio` (`url`, `title`, `artist`, `duration`)
12. `location` (`place_name`, `region`, `coordinates`, `note`)
13. `mood` (`mood`, `energy`, `weather`, `note`)
14. `spacer` (`size`: `sm` / `md` / `lg`)
