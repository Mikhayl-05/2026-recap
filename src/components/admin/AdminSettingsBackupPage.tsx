import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { useArchiveSession } from '../../hooks/useArchiveSession';
import type { BackupManifest, SiteSettings, ThemePreference, Visibility } from '../../types/archive';
import { Button, Card, Input, Select, Switch, Textarea } from '../ui/primitives';
import { BlurFadeReveal, ScrambleText } from '../motion/TextChoreography';
import { TiltSpotlightCard } from '../motion/InteractivePrimitives';

export function AdminSettingsBackupPage() {
  const { apiFetch, setTheme } = useArchiveSession();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [ownerBio, setOwnerBio] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportResult, setExportResult] = useState<string | null>(null);

  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restorePreview, setRestorePreview] = useState<{
    manifest: BackupManifest;
    verified_files: number;
  } | null>(null);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreResult, setRestoreResult] = useState<string | null>(null);

  useEffect(() => {
    apiFetch('/api/admin/settings')
      .then((r) => r.json())
      .then((json) => {
        if (json.settings) setSettings(json.settings);
        if (json.profile) setOwnerBio(json.profile.bio || '');
      })
      .catch(() => {});
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setFeedback(null);
    const res = await apiFetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        site_title: settings.site_title,
        year_label: settings.year_label,
        tagline: settings.tagline,
        intro_enabled: settings.intro_enabled,
        intro_eyebrow: settings.intro_eyebrow,
        intro_headline: settings.intro_headline,
        intro_subcopy: settings.intro_subcopy,
        default_theme: settings.default_theme,
        default_story_visibility: settings.default_story_visibility,
        meta_description: settings.meta_description,
        owner_display_name: settings.owner_display_name,
        footer_note: settings.footer_note,
        owner_bio: ownerBio,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback(json.error || 'Gagal menyimpan pengaturan');
      return;
    }
    setSettings(json.settings);
    if (settings.default_theme === 'dark' || settings.default_theme === 'light') {
      setTheme(settings.default_theme);
    }
    setFeedback('Pengaturan website dan profil berhasil disimpan.');
  };

  const handleExportBackup = async () => {
    setExporting(true);
    setExportResult(null);
    try {
      const res = await apiFetch('/api/admin/backup/export');
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Ekspor backup gagal');
      }
      const fileCount = res.headers.get('X-Backup-Files') || '?';
      const storyCount = res.headers.get('X-Backup-Stories') || '?';
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'THE_YEAR_I_LIVED_BACKUP_2026.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setExportResult(`Backup lengkap selesai (${storyCount} cerita, ${fileCount} file terverifikasi checksum SHA-256).`);
    } catch (err) {
      setExportResult(err instanceof Error ? err.message : 'Ekspor gagal');
    } finally {
      setExporting(false);
    }
  };

  const handlePreviewRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreFile(file);
    setRestorePreview(null);
    setRestoreResult(null);
    setRestoreBusy(true);

    const form = new FormData();
    form.append('backup', file);
    const res = await apiFetch('/api/admin/backup/preview', { method: 'POST', body: form });
    const json = await res.json();
    setRestoreBusy(false);
    if (!res.ok) {
      setRestoreResult(json.error || 'Validasi ZIP backup gagal');
      setRestoreFile(null);
      return;
    }
    setRestorePreview({ manifest: json.manifest, verified_files: json.verified_files });
  };

  const handleConfirmRestore = async () => {
    if (!restoreFile) return;
    setRestoreBusy(true);
    setRestoreResult(null);
    const form = new FormData();
    form.append('backup', restoreFile);
    form.append('confirm', 'RESTORE_2026');
    const res = await apiFetch('/api/admin/backup/restore', { method: 'POST', body: form });
    const json = await res.json();
    setRestoreBusy(false);
    if (!res.ok) {
      setRestoreResult(json.error || 'Gagal memulihkan arsip');
      return;
    }
    setRestorePreview(null);
    setRestoreFile(null);
    setRestoreResult(
      `Pemulihan berhasil: ${json.restored.stories} cerita, ${json.restored.calendar_entries} entri kalender, ${json.restored.media_assets} media (${json.verified_files} checksum terverifikasi).`
    );
  };

  if (!settings) {
    return <div className="h-64 bg-[var(--bg-surface)] animate-pulse rounded-sm" />;
  }

  return (
    <div className="space-y-8 pb-16">
      <BlurFadeReveal immediate>
        <div className="border-b border-[var(--border-hairline)] pb-5 space-y-1">
          <ScrambleText
            text="KONFIGURASI & KETAHANAN DATA"
            immediate
            durationMs={500}
            className="font-mono-meta text-xs tracking-widest text-[#B99B69]"
          />
          <h1 className="font-editorial text-3xl md:text-4xl font-medium">Pengaturan &amp; Backup ZIP</h1>
        </div>
      </BlurFadeReveal>

      {/* Site Settings Form */}
      <form onSubmit={handleSaveSettings} className="space-y-6">
        <Card className="p-4 sm:p-6 space-y-5">
          <h2 className="font-editorial text-2xl font-medium">Identitas Website &amp; Profil</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="s-title" className="text-xs font-medium">Judul Situs</label>
              <Input
                id="s-title"
                value={settings.site_title}
                onChange={(e) => setSettings({ ...settings, site_title: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="s-tagline" className="text-xs font-medium">Tagline</label>
              <Input
                id="s-tagline"
                value={settings.tagline}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="s-owner" className="text-xs font-medium">Nama Pemilik Arsip</label>
              <Input
                id="s-owner"
                value={settings.owner_display_name}
                onChange={(e) => setSettings({ ...settings, owner_display_name: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="s-theme" className="text-xs font-medium">Preferensi Tema</label>
              <Select
                id="s-theme"
                value={settings.default_theme}
                onChange={(e) => setSettings({ ...settings, default_theme: e.target.value as ThemePreference })}
              >
                <option value="mixed">Campuran (Editorial Light &amp; Story Dark)</option>
                <option value="light">Terang (Warm Ivory)</option>
                <option value="dark">Gelap (Midnight Charcoal)</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label htmlFor="s-vis" className="text-xs font-medium">Visibilitas Bawaan Cerita Baru</label>
              <Select
                id="s-vis"
                value={settings.default_story_visibility}
                onChange={(e) =>
                  setSettings({ ...settings, default_story_visibility: e.target.value as Visibility })
                }
              >
                <option value="PRIVATE">PRIVATE (Disarankan)</option>
                <option value="UNLISTED">UNLISTED</option>
                <option value="PUBLIC">PUBLIC</option>
              </Select>
            </div>
            <div className="flex items-center justify-between gap-3 min-h-[44px] border border-[var(--border-hairline)] px-3.5 py-2 rounded-sm">
              <span className="text-xs font-medium">Aktifkan Intro Sinematik (/intro)</span>
              <Switch
                checked={settings.intro_enabled}
                onCheckedChange={(checked) => setSettings({ ...settings, intro_enabled: checked })}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="s-meta" className="text-xs font-medium">Deskripsi Metadata Website</label>
            <Textarea
              id="s-meta"
              value={settings.meta_description}
              onChange={(e) => setSettings({ ...settings, meta_description: e.target.value })}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="s-bio" className="text-xs font-medium">Bio Pemilik</label>
            <Textarea id="s-bio" value={ownerBio} onChange={(e) => setOwnerBio(e.target.value)} />
          </div>

          <div className="space-y-1">
            <label htmlFor="s-footer" className="text-xs font-medium">Catatan Footer Editorial</label>
            <Input
              id="s-footer"
              value={settings.footer_note}
              onChange={(e) => setSettings({ ...settings, footer_note: e.target.value })}
            />
          </div>

          <AnimatePresence>
            {feedback && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-xs text-[#B99B69] font-medium"
              >
                {feedback}
              </motion.p>
            )}
          </AnimatePresence>

          <Button type="submit" variant="gold" className="w-full sm:w-auto">
            <Save className="h-4 w-4" />
            <span>Simpan Pengaturan</span>
          </Button>
        </Card>
      </form>

      {/* Full Backup & Restore ZIP System */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <TiltSpotlightCard maxTilt={1.5} spotlightColor="rgba(185, 155, 105, 0.12)">
          <Card className="h-full p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 font-mono-meta text-xs text-[#B99B69]">
              <Download className="h-4 w-4" />
              <span>EKSPOR BACKUP PENUH</span>
            </div>
            <h3 className="font-editorial text-2xl font-medium">THE_YEAR_I_LIVED_BACKUP_2026.zip</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Mengemas seluruh cerita, blok konten, entri kalender, refleksi bulanan &amp; tahunan, kategori, template, pengaturan, file media asli, manifest.json, dan checksums.json (SHA-256). Tidak menyertakan password, sesi, atau raw token.
            </p>
            <Button type="button" variant="default" className="w-full sm:w-auto" onClick={handleExportBackup} disabled={exporting}>
              <Download className="h-4 w-4" />
              <span>{exporting ? 'Menyiapkan Arsip ZIP...' : 'Unduh Full Backup ZIP'}</span>
            </Button>
            {exportResult && <p className="text-xs text-[#B99B69] font-medium">{exportResult}</p>}
          </Card>
        </TiltSpotlightCard>

        <TiltSpotlightCard maxTilt={1.5} spotlightColor="rgba(185, 155, 105, 0.12)">
          <Card className="h-full p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 font-mono-meta text-xs text-[#B99B69]">
            <RotateCcw className="h-4 w-4" />
            <span>PULIHKAN DARI BACKUP ZIP</span>
          </div>
          <h3 className="font-editorial text-2xl font-medium">Validasi &amp; Restore Arsip</h3>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Unggah file backup ZIP untuk memverifikasi versi skema, integritas SHA-256 setiap file, serta perlindungan ZIP-slip sebelum konfirmasi pemulihan.
          </p>

          <label className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium rounded-sm hover:bg-[var(--bg-surface)] cursor-pointer">
            <span>{restoreBusy ? 'Memvalidasi...' : 'Pilih File Backup (.zip)'}</span>
            <input type="file" accept=".zip,application/zip" onChange={handlePreviewRestore} className="hidden" />
          </label>

          <AnimatePresence>
            {restorePreview && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="border border-[#B99B69] bg-[#B99B69]/10 p-4 rounded-sm space-y-3 text-xs"
              >
                <div className="flex items-center gap-1.5 font-semibold text-[#B99B69]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Checksum Terverifikasi ({restorePreview.verified_files} file)</span>
                </div>
                <ul className="space-y-1 font-mono-meta text-[11px]">
                  <li>Cerita: {restorePreview.manifest.record_counts.stories}</li>
                  <li>Entri Kalender: {restorePreview.manifest.record_counts.calendar_entries}</li>
                  <li>Refleksi Bulanan: {restorePreview.manifest.record_counts.monthly_reflections}</li>
                  <li>Media: {restorePreview.manifest.record_counts.media_assets}</li>
                  <li>Dibuat: {new Date(restorePreview.manifest.created_at).toLocaleString('id-ID')}</li>
                </ul>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={handleConfirmRestore}
                  disabled={restoreBusy}
                >
                  Konfirmasi Pulihkan &amp; Timpa Konten Arsip
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

            {restoreResult && <p className="text-xs text-[#B99B69] font-medium">{restoreResult}</p>}
          </Card>
        </TiltSpotlightCard>
      </div>
    </div>
  );
}
