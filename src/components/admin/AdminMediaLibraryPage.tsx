import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Image as ImageIcon, Search, Trash2, Upload } from 'lucide-react';
import { useArchiveSession } from '../../hooks/useArchiveSession';
import type { MediaAsset } from '../../types/archive';
import { Button, Card, Dialog, DialogContent, Input, Select } from '../ui/primitives';
import { useMotionSettings } from '../motion/MotionProvider';
import { BlurFadeReveal, ScrambleText } from '../motion/TextChoreography';
import { TiltSpotlightCard } from '../motion/InteractivePrimitives';

export function AdminMediaLibraryPage() {
  const { apiFetch } = useArchiveSession();
  const { prefersReducedMotion } = useMotionSettings();
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'image' | 'video'>('all');
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [editName, setEditName] = useState('');
  const [editAlt, setEditAlt] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [conflictAsset, setConflictAsset] = useState<{ asset: MediaAsset; message: string } | null>(null);

  const load = async () => {
    const res = await apiFetch('/api/admin/media');
    if (res.ok) {
      const json = await res.json();
      setMedia(json.media || []);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    const form = new FormData();
    form.append('file', file);
    form.append('alt_text', file.name);
    const res = await apiFetch('/api/admin/media', { method: 'POST', body: form });
    const json = await res.json();
    setUploading(false);
    e.target.value = '';
    if (!res.ok) {
      setFeedback(json.error || 'Gagal mengunggah media');
      return;
    }
    setFeedback(`Berhasil mengunggah "${json.media.original_name}".`);
    await load();
  };

  const openEdit = (asset: MediaAsset) => {
    setSelected(asset);
    setEditName(asset.original_name);
    setEditAlt(asset.alt_text);
    setEditCaption(asset.caption);
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await apiFetch(`/api/admin/media/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ original_name: editName, alt_text: editAlt, caption: editCaption }),
    });
    if (res.ok) {
      setSelected(null);
      await load();
    }
  };

  const handleDelete = async (asset: MediaAsset, force = false) => {
    const res = await apiFetch(`/api/admin/media/${asset.id}${force ? '?force=true' : ''}`, {
      method: 'DELETE',
    });
    if (res.status === 409) {
      const json = await res.json();
      setConflictAsset({ asset, message: json.error });
      return;
    }
    if (res.ok) {
      setConflictAsset(null);
      await load();
    }
  };

  const filtered = media.filter((m) => {
    if (kindFilter !== 'all' && m.media_kind !== kindFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!`${m.original_name} ${m.alt_text} ${m.caption}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-8">
      <BlurFadeReveal immediate>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
          <div className="space-y-1">
            <ScrambleText
              text="PENYIMPANAN PRIVAT"
              immediate
              durationMs={500}
              className="font-mono-meta text-xs tracking-widest text-[#B99B69]"
            />
            <h1 className="font-editorial text-3xl md:text-4xl font-medium">Pustaka Media</h1>
          </div>
          <label className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] bg-[#B99B69] text-[#171916] px-5 py-2.5 text-xs font-semibold rounded-sm hover:bg-[#cbb081] active:scale-[0.98] transition-all cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>{uploading ? 'Mengunggah...' : 'Unggah Gambar / Video'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
              onChange={handleUpload}
              className="hidden"
            />
          </label>
        </div>
      </BlurFadeReveal>

      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="border border-[#B99B69] bg-[#B99B69]/10 px-4 py-3 text-xs font-medium rounded-sm"
          >
            {feedback}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative w-full sm:flex-1 sm:max-w-sm">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            placeholder="Cari nama file atau keterangan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          aria-label="Filter tipe media"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as 'all' | 'image' | 'video')}
          className="w-full sm:w-40"
        >
          <option value="all">Semua Tipe</option>
          <option value="image">Gambar</option>
          <option value="video">Video</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-12 text-center space-y-2">
          <ImageIcon className="h-8 w-8 mx-auto text-[#B99B69]" strokeWidth={1.25} />
          <p className="font-editorial text-2xl">Belum ada media pribadi</p>
          <p className="text-sm text-[var(--text-muted)]">
            Unggah foto atau video pribadi Anda di sini untuk dipakai ulang di berbagai cerita tanpa menggandakan file.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((asset, idx) => (
            <motion.div
              key={asset.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.24) }}
            >
              <TiltSpotlightCard
                maxTilt={2.5}
                cursorLabel="Edit"
                spotlightColor="rgba(185, 155, 105, 0.14)"
                className="h-full"
              >
                <Card className="group h-full overflow-hidden flex flex-col justify-between hover:border-[#B99B69]/55 transition-colors">
                  <button type="button" onClick={() => openEdit(asset)} className="text-left cursor-pointer">
                    <div className="overflow-hidden bg-[#171916]">
                      {asset.media_kind === 'image' ? (
                        <img
                          src={asset.url}
                          alt={asset.alt_text || asset.original_name}
                          className="w-full h-44 object-cover bg-[#171916] transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <video src={asset.url} className="w-full h-44 object-cover bg-[#171916]" controls />
                      )}
                    </div>
                    <div className="p-4 space-y-1">
                      <p className="text-sm font-semibold truncate">{asset.original_name}</p>
                      <p className="font-mono-meta text-[11px] text-[var(--text-muted)] tabular-nums">
                        {asset.mime_type} · {formatSize(asset.size_bytes)} · dipakai {asset.reference_count ?? 0}x
                      </p>
                    </div>
                  </button>
                  <div className="px-4 py-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(asset)}>
                      Edit Metadata
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Hapus ${asset.original_name}`}
                      onClick={() => handleDelete(asset, false)}
                    >
                      <Trash2 className="h-4 w-4 text-[#8B2E2E]" />
                    </Button>
                  </div>
                </Card>
              </TiltSpotlightCard>
            </motion.div>
          ))}
        </div>
      )}

      {/* Edit Metadata Dialog */}
      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent title="Detail & Metadata Media">
          <form onSubmit={handleSaveMeta} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="m-name" className="text-xs font-medium">Nama File</label>
              <Input id="m-name" value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label htmlFor="m-alt" className="text-xs font-medium">Alt Text</label>
              <Input id="m-alt" value={editAlt} onChange={(e) => setEditAlt(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label htmlFor="m-cap" className="text-xs font-medium">Caption</label>
              <Input id="m-cap" value={editCaption} onChange={(e) => setEditCaption(e.target.value)} />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setSelected(null)}>Batal</Button>
              <Button type="submit" variant="gold">Simpan</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Safe Delete Reference Confirmation Dialog */}
      <Dialog open={Boolean(conflictAsset)} onOpenChange={(o) => !o && setConflictAsset(null)}>
        <DialogContent title="Konfirmasi Penghapusan Media Terpakai">
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {conflictAsset?.message}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setConflictAsset(null)}>Batalkan</Button>
              <Button
                variant="destructive"
                onClick={() => conflictAsset && handleDelete(conflictAsset.asset, true)}
              >
                Lepas Referensi &amp; Hapus Permanen
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
