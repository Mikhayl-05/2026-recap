import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  ArrowLeft,
  Check,
  Copy,
  Eye,
  KeyRound,
  Loader2,
  Monitor,
  Redo2,
  Save,
  Smartphone,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useArchiveSession } from '../../hooks/useArchiveSession';
import type {
  MediaAsset,
  PublishStatus,
  ShareTokenRecord,
  Story,
  StoryBlock,
  StoryCategory,
  StoryTemplate,
  Visibility,
} from '../../types/archive';
import { slugify } from '../../lib/validations/archive';
import { formatIndonesianDate } from '../../lib/calendar/calendar2026';
import { BlockEditorList } from '../editor/BlockEditorList';
import { StoryBlockRenderer } from '../stories/StoryBlockRenderer';
import { EditorialImage } from '../ui/EditorialImage';
import { Button, Card, Input, Select, Textarea } from '../ui/primitives';
import { cn } from '../../lib/utils/cn';

interface HybridStoryEditorPageProps {
  storyId?: string;
  onNavigate: (path: string) => void;
}

export function HybridStoryEditorPage({ storyId, onNavigate }: HybridStoryEditorPageProps) {
  const { apiFetch } = useArchiveSession();
  const isNew = !storyId || storyId === 'new';

  const [currentId, setCurrentId] = useState<string | null>(isNew ? null : storyId);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManual, setSlugManual] = useState(false);
  const [storyDate, setStoryDate] = useState('2026-01-01');
  const [categoryId, setCategoryId] = useState<string>('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [coverImageId, setCoverImageId] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [closingNote, setClosingNote] = useState('');
  const [templateKey, setTemplateKey] = useState('minimal_journal');
  // Privacy-by-default: new stories always default to PRIVATE
  const [visibility, setVisibility] = useState<Visibility>('PRIVATE');
  const [status, setStatus] = useState<PublishStatus>('DRAFT');
  const [isFeatured, setIsFeatured] = useState(false);

  const [blocks, setBlocks] = useState<StoryBlock[]>([]);
  const [historyPast, setHistoryPast] = useState<StoryBlock[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<StoryBlock[][]>([]);

  const [updatedAt, setUpdatedAt] = useState<string | undefined>(undefined);
  const [categories, setCategories] = useState<StoryCategory[]>([]);
  const [templates, setTemplates] = useState<StoryTemplate[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [shareTokens, setShareTokens] = useState<ShareTokenRecord[]>([]);
  const [newlyGeneratedUrl, setNewlyGeneratedUrl] = useState<string | null>(null);
  const [shareLabel, setShareLabel] = useState('');
  const [shareExpiryDays, setShareExpiryDays] = useState<string>('30');

  const [alsoCreateCalendarEntry, setAlsoCreateCalendarEntry] = useState(true);
  const [calendarLabel, setCalendarLabel] = useState('');
  const [calendarColor, setCalendarColor] = useState('#B99B69');

  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveMessage, setSaveMessage] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const autosaveTimerRef = useRef<number | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const [storiesMetaRes, mediaRes] = await Promise.all([
        apiFetch('/api/admin/stories'),
        apiFetch('/api/admin/media'),
      ]);
      const metaJson = await storiesMetaRes.json();
      const mediaJson = await mediaRes.json();
      if (!active) return;
      setCategories(metaJson.categories || []);
      setTemplates(metaJson.templates || []);
      setMediaAssets(mediaJson.media || []);

      if (!isNew && storyId) {
        const res = await apiFetch(`/api/admin/stories/${storyId}`);
        if (res.ok) {
          const json = await res.json();
          const st: Story = json.story;
          setCurrentId(st.id);
          setTitle(st.title);
          setSubtitle(st.subtitle || '');
          setSlug(st.slug);
          setSlugManual(true);
          setStoryDate(st.story_date);
          setCategoryId(st.category_id || '');
          setCoverImageUrl(st.cover_image_url || '');
          setCoverImageId(st.cover_image_id);
          setDescription(st.description || '');
          setTagsText(st.tags.join(', '));
          setClosingNote(st.closing_note || '');
          setTemplateKey(st.template_key);
          setVisibility(st.visibility);
          setStatus(st.status);
          setIsFeatured(st.is_featured);
          setBlocks(st.blocks || []);
          setUpdatedAt(st.updated_at);
          setShareTokens(json.tokens || []);
          setAlsoCreateCalendarEntry(false);
        }
      } else {
        const defaultTpl = (metaJson.templates || []).find((t: StoryTemplate) => t.key === 'minimal_journal');
        if (defaultTpl) {
          setBlocks(
            defaultTpl.default_blocks.map((b: StoryBlock, idx: number) => ({
              ...JSON.parse(JSON.stringify(b)),
              id: `blk-${crypto.randomUUID().slice(0, 8)}`,
              order_index: idx,
            }))
          );
        }
      }
      initializedRef.current = true;
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [storyId, isNew]);

  const updateBlocksWithHistory = (next: StoryBlock[]) => {
    setHistoryPast((prev) => [...prev.slice(-24), blocks]);
    setHistoryFuture([]);
    setBlocks(next);
  };

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    setHistoryFuture((f) => [blocks, ...f]);
    setHistoryPast((p) => p.slice(0, -1));
    setBlocks(previous);
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryPast((p) => [...p, blocks]);
    setHistoryFuture((f) => f.slice(1));
    setBlocks(next);
  };

  const applyTemplate = (key: string) => {
    setTemplateKey(key);
    const tpl = templates.find((t) => t.key === key);
    if (tpl) {
      updateBlocksWithHistory(
        tpl.default_blocks.map((b, idx) => ({
          ...JSON.parse(JSON.stringify(b)),
          id: `blk-${crypto.randomUUID().slice(0, 8)}`,
          order_index: idx,
        }))
      );
    }
  };

  const persistStory = useCallback(
    async (overrides?: { status?: PublishStatus; visibility?: Visibility; isAutosave?: boolean }) => {
      if (!title.trim()) {
        if (!overrides?.isAutosave) {
          setSaveState('error');
          setSaveMessage('Judul cerita wajib diisi sebelum menyimpan.');
        }
        return;
      }

      setSaveState('saving');
      setSaveMessage(overrides?.isAutosave ? 'Menyimpan otomatis...' : 'Menyimpan...');

      const nextStatus = overrides?.status ?? status;
      const nextVis = overrides?.visibility ?? visibility;
      const computedSlug = (slug || slugify(title)).toLowerCase();
      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        slug: computedSlug,
        description: description.trim() || null,
        cover_image_id: coverImageId,
        cover_image_url: coverImageUrl.trim() || null,
        story_date: storyDate,
        category_id: categoryId || null,
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        template_key: templateKey,
        status: nextStatus,
        visibility: nextVis,
        is_featured: isFeatured,
        closing_note: closingNote.trim() || null,
        blocks: blocks.map((b, i) => ({ ...b, order_index: i })),
        expected_updated_at: updatedAt,
      };

      try {
        const res = await apiFetch(currentId ? `/api/admin/stories/${currentId}` : '/api/admin/stories', {
          method: currentId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Gagal menyimpan cerita ke database');
        }

        const saved: Story = json.story;
        const wasNew = !currentId;
        setCurrentId(saved.id);
        setSlug(saved.slug);
        setStatus(saved.status);
        setVisibility(saved.visibility);
        setUpdatedAt(saved.updated_at);

        if (wasNew && alsoCreateCalendarEntry) {
          await apiFetch('/api/admin/calendar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              story_id: saved.id,
              entry_type: 'SINGLE_DAY',
              label: calendarLabel.trim() || saved.title,
              category_id: saved.category_id,
              indicator_color: calendarColor,
              visibility: saved.visibility,
              start_date: saved.story_date,
              end_date: saved.story_date,
            }),
          });
          setAlsoCreateCalendarEntry(false);
        }

        setSaveState('saved');
        setSaveMessage(
          overrides?.isAutosave
            ? `Tersimpan otomatis (${new Date().toLocaleTimeString('id-ID')})`
            : `Berhasil disimpan (${saved.status} · ${saved.visibility})`
        );
      } catch (err) {
        setSaveState('error');
        setSaveMessage(err instanceof Error ? err.message : 'Gagal menyimpan perubahan');
      }
    },
    [
      title,
      subtitle,
      slug,
      description,
      coverImageId,
      coverImageUrl,
      storyDate,
      categoryId,
      tagsText,
      templateKey,
      status,
      visibility,
      isFeatured,
      closingNote,
      blocks,
      updatedAt,
      currentId,
      alsoCreateCalendarEntry,
      calendarLabel,
      calendarColor,
      apiFetch,
    ]
  );

  // Debounced autosave for existing stories
  useEffect(() => {
    if (!initializedRef.current || !currentId || !title.trim()) return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = window.setTimeout(() => {
      void persistStory({ isAutosave: true });
    }, 2400);
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [title, subtitle, storyDate, categoryId, coverImageUrl, description, tagsText, closingNote, blocks, isFeatured]);

  const handleGenerateShareToken = async () => {
    if (!currentId) {
      setSaveState('error');
      setSaveMessage('Simpan cerita terlebih dahulu sebelum membuat tautan privat.');
      return;
    }
    const res = await apiFetch('/api/admin/share-tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        story_id: currentId,
        label: shareLabel.trim() || undefined,
        expires_in_days: shareExpiryDays ? Number(shareExpiryDays) : null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setSaveState('error');
      setSaveMessage(json.error || 'Gagal membuat tautan privat');
      return;
    }
    const shareUrl = `${window.location.origin}/s/${json.rawToken}`;
    setNewlyGeneratedUrl(shareUrl);
    setShareTokens((prev) => [json.record, ...prev]);
    setShareLabel('');
  };

  const handleRevokeToken = async (tokenId: string) => {
    const res = await apiFetch(`/api/admin/share-tokens/${tokenId}`, { method: 'DELETE' });
    if (res.ok) {
      setShareTokens((prev) =>
        prev.map((t) => (t.id === tokenId ? { ...t, revoked_at: new Date().toISOString() } : t))
      );
    }
  };

  if (loading) {
    return <div className="h-96 bg-[var(--bg-surface)] animate-pulse rounded-sm" />;
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Top Action Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => onNavigate('/admin')}>
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali</span>
          </Button>
          <div>
            <h1 className="font-editorial text-2xl md:text-3xl font-medium">
              {currentId ? 'Edit Cerita' : 'Buat Cerita Baru'}
            </h1>
            <AnimatePresence mode="wait">
              {saveMessage && (
                <motion.p
                  key={`${saveState}-${saveMessage}`}
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className={cn(
                    'flex items-center gap-1.5 text-xs font-mono-meta',
                    saveState === 'error'
                      ? 'text-[#8B2E2E] dark:text-red-400'
                      : saveState === 'saved'
                      ? 'text-[#B99B69]'
                      : 'text-[var(--text-muted)]'
                  )}
                >
                  {saveState === 'saving' && <Loader2 className="h-3 w-3 animate-spin" />}
                  {saveState === 'saved' && <Check className="h-3 w-3" />}
                  <span>{saveMessage}</span>
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Urungkan" disabled={historyPast.length === 0} onClick={handleUndo}>
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" aria-label="Ulangi" disabled={historyFuture.length === 0} onClick={handleRedo}>
            <Redo2 className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveTab((t) => (t === 'edit' ? 'preview' : 'edit'))}
          >
            <Eye className="h-4 w-4" />
            <span>{activeTab === 'edit' ? 'Pratinjau' : 'Kembali Edit'}</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => persistStory()}>
            <Save className="h-4 w-4" />
            <span>{status === 'PUBLISHED' ? 'Simpan Perubahan' : 'Simpan Draf'}</span>
          </Button>
          {status === 'PUBLISHED' ? (
            <Button variant="outline" size="sm" onClick={() => persistStory({ status: 'DRAFT' })}>
              <span>Tarik Publikasi</span>
            </Button>
          ) : (
            <Button variant="gold" size="sm" onClick={() => persistStory({ status: 'PUBLISHED' })}>
              <span>Publikasikan</span>
            </Button>
          )}
          {currentId && status !== 'ARCHIVED' && (
            <Button variant="ghost" size="sm" onClick={() => persistStory({ status: 'ARCHIVED' })}>
              <Archive className="h-4 w-4" />
              <span>Arsipkan</span>
            </Button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'edit' ? (
          <motion.div
            key="editor-edit-tab"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
          {/* Main Story Flow: 1. Basic Info, 2. Template, 3. Block Builder */}
          <div className="lg:col-span-8 space-y-6">
            <Card className="p-4 sm:p-6 space-y-4">
              <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">1. INFORMASI DASAR</p>
              <div className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="story-title" className="text-xs font-medium text-[var(--text-secondary)]">
                    Judul Cerita *
                  </label>
                  <Input
                    id="story-title"
                    value={title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTitle(val);
                      if (!slugManual) setSlug(slugify(val));
                    }}
                    placeholder="Judul cerita 2026..."
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="story-subtitle" className="text-xs font-medium text-[var(--text-secondary)]">
                    Subjudul
                  </label>
                  <Input
                    id="story-subtitle"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Ringkasan singkat satu kalimat..."
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="story-date" className="text-xs font-medium text-[var(--text-secondary)]">
                      Tanggal (2026)
                    </label>
                    <Input
                      id="story-date"
                      type="date"
                      min="2026-01-01"
                      max="2026-12-31"
                      value={storyDate}
                      onChange={(e) => setStoryDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="story-category" className="text-xs font-medium text-[var(--text-secondary)]">
                      Kategori
                    </label>
                    <Select
                      id="story-category"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                    >
                      <option value="">Tanpa Kategori</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="story-slug" className="text-xs font-medium text-[var(--text-secondary)]">
                      Slug URL
                    </label>
                    <Input
                      id="story-slug"
                      value={slug}
                      onChange={(e) => {
                        setSlugManual(true);
                        setSlug(slugify(e.target.value));
                      }}
                      placeholder="slug-cerita"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="story-cover" className="text-xs font-medium text-[var(--text-secondary)]">
                      URL Cover Image
                    </label>
                    <Input
                      id="story-cover"
                      value={coverImageUrl}
                      onChange={(e) => {
                        setCoverImageUrl(e.target.value);
                        setCoverImageId(null);
                      }}
                      placeholder="/api/media/serve/... atau /src/assets/images/..."
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="story-tags" className="text-xs font-medium text-[var(--text-secondary)]">
                      Tag (pisahkan dengan koma)
                    </label>
                    <Input
                      id="story-tags"
                      value={tagsText}
                      onChange={(e) => setTagsText(e.target.value)}
                      placeholder="perjalanan, refleksi, januari"
                    />
                  </div>
                </div>

                {mediaAssets.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-xs text-[var(--text-muted)]">Pilih cepat cover dari Pustaka Media:</span>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {mediaAssets
                        .filter((m) => m.media_kind === 'image')
                        .slice(0, 6)
                        .map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setCoverImageUrl(m.url);
                              setCoverImageId(m.id);
                            }}
                            className="shrink-0 border border-[var(--border-hairline)] rounded-xs overflow-hidden hover:border-[#B99B69] cursor-pointer"
                          >
                            <img src={m.url} alt={m.original_name} className="h-12 w-16 object-cover" />
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                <Textarea
                  placeholder="Deskripsi singkat cerita..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </Card>

            {/* 2. Choose Template */}
            <Card className="p-4 sm:p-6 space-y-3">
              <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">2. PILIH TEMPLATE AWAL</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {templates.map((tpl) => {
                  const selected = templateKey === tpl.key;
                  return (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() => applyTemplate(tpl.key)}
                      className={cn(
                        'relative p-3 border rounded-sm text-left space-y-1 transition-colors cursor-pointer',
                        selected
                          ? 'border-[#B99B69]'
                          : 'border-[var(--border-hairline)] hover:border-[#B99B69]/60'
                      )}
                    >
                      {selected && (
                        <motion.span
                          layoutId="editor-template-active"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 bg-[#B99B69]/12 rounded-sm pointer-events-none"
                        />
                      )}
                      <p className="relative z-10 text-xs font-semibold">{tpl.name}</p>
                      <p className="relative z-10 text-[11px] text-[var(--text-muted)] line-clamp-2">{tpl.description}</p>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* 3. Build Story Blocks */}
            <div className="space-y-3">
              <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">
                3. SUSUN BLOK CERITA (SERET UNTUK URUTKAN)
              </p>
              <BlockEditorList
                blocks={blocks}
                onChange={updateBlocksWithHistory}
                mediaAssets={mediaAssets}
              />
            </div>

            <Card className="p-4 sm:p-6 space-y-2">
              <label htmlFor="story-closing" className="text-xs font-medium text-[var(--text-secondary)]">
                Catatan Penutup Cerita
              </label>
              <Textarea
                id="story-closing"
                value={closingNote}
                onChange={(e) => setClosingNote(e.target.value)}
                placeholder="Kalimat refleksi penutup cerita..."
              />
            </Card>
          </div>

          {/* Right Column: 4. Calendar Settings, 5. Visibility & Share Tokens */}
          <div className="lg:col-span-4 space-y-6">
            <Card className="p-5 space-y-4">
              <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">4. PENGATURAN KALENDER</p>
              {!currentId ? (
                <div className="space-y-3">
                  <label className="flex items-center gap-2.5 min-h-[40px] text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={alsoCreateCalendarEntry}
                      onChange={(e) => setAlsoCreateCalendarEntry(e.target.checked)}
                      className="h-4 w-4 accent-[#B99B69]"
                    />
                    <span>Otomatis tandai tanggal di kalender 2026</span>
                  </label>
                  {alsoCreateCalendarEntry && (
                    <div className="space-y-2">
                      <Input
                        placeholder="Label penanda (opsional)"
                        value={calendarLabel}
                        onChange={(e) => setCalendarLabel(e.target.value)}
                      />
                      <div className="flex items-center gap-2">
                        <label htmlFor="cal-color" className="text-xs text-[var(--text-muted)]">
                          Warna indikator:
                        </label>
                        <input
                          id="cal-color"
                          type="color"
                          value={calendarColor}
                          onChange={(e) => setCalendarColor(e.target.value)}
                          className="h-8 w-12 cursor-pointer"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-[var(--text-secondary)]">
                    Terhubung pada {formatIndonesianDate(storyDate)}.
                  </p>
                  <Button variant="outline" size="sm" onClick={() => onNavigate('/admin/calendar')}>
                    Kelola Rentang di Calendar Manager
                  </Button>
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-4">
              <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">5. VISIBILITAS & PRIVASI</p>
              <div className="space-y-2">
                <label htmlFor="story-visibility" className="text-xs font-medium text-[var(--text-secondary)]">
                  Status Akses (bawaan PRIVATE)
                </label>
                <Select
                  id="story-visibility"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as Visibility)}
                >
                  <option value="PRIVATE">PRIVATE — Hanya Pemilik</option>
                  <option value="UNLISTED">UNLISTED — Hanya via Tautan Privat</option>
                  <option value="PUBLIC">PUBLIC — Terbuka untuk Publik</option>
                </Select>
              </div>

              <label className="flex items-center gap-2.5 min-h-[40px] text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#B99B69]"
                />
                <span>Tampilkan di Sorotan Momen Utama (jika PUBLIC)</span>
              </label>

              {/* Share Token Section */}
              <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
                <div className="flex items-center gap-1.5 font-mono-meta text-xs text-[var(--text-primary)]">
                  <KeyRound className="h-3.5 w-3.5 text-[#B99B69]" />
                  <span>TAUTAN BERBAGI PRIVAT (/s/token)</span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  Token dibuat secara kriptografis dan disimpan sebagai hash SHA-256. Cerita harus berstatus PUBLISHED &amp; UNLISTED (atau PUBLIC) agar dapat dibuka.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    placeholder="Label penerima"
                    value={shareLabel}
                    onChange={(e) => setShareLabel(e.target.value)}
                  />
                  <Input
                    type="number"
                    min="1"
                    max="365"
                    placeholder="Hari kedaluwarsa"
                    value={shareExpiryDays}
                    onChange={(e) => setShareExpiryDays(e.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={handleGenerateShareToken}
                >
                  Buat Tautan Privat Baru
                </Button>

                {newlyGeneratedUrl && (
                  <div className="p-3 border border-[#B99B69] bg-[#B99B69]/10 rounded-sm space-y-2">
                    <p className="text-[11px] font-medium">Salin tautan ini sekarang (tidak ditampilkan ulang):</p>
                    <div className="flex items-center gap-2">
                      <Input readOnly value={newlyGeneratedUrl} className="text-xs h-8" />
                      <Button
                        type="button"
                        variant="gold"
                        size="icon"
                        aria-label="Salin tautan"
                        onClick={() => navigator.clipboard?.writeText(newlyGeneratedUrl)}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}

                {shareTokens.length > 0 && (
                  <div className="space-y-2 pt-2">
                    {shareTokens.map((tk) => (
                      <div
                        key={tk.id}
                        className="flex items-center justify-between gap-2 text-xs border border-[var(--border-hairline)] p-2 rounded-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-medium truncate">{tk.label || 'Tautan Privat'}</p>
                          <p className="font-mono-meta text-[10px] text-[var(--text-muted)]">
                            {tk.revoked_at ? 'DICABUT' : tk.expires_at ? `Exp: ${tk.expires_at.slice(0, 10)}` : 'Aktif'}
                          </p>
                        </div>
                        {!tk.revoked_at ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Cabut tautan ${tk.label || 'Privat'}`}
                            onClick={() => handleRevokeToken(tk.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[#8B2E2E]" />
                          </Button>
                        ) : (
                          <Check className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>
        </motion.div>
      ) : (
        /* 6. Live Preview (Desktop / Mobile) */
        <motion.div
          key="editor-preview-tab"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-center gap-2">
            <Button
              variant={previewDevice === 'desktop' ? 'gold' : 'outline'}
              size="sm"
              onClick={() => setPreviewDevice('desktop')}
            >
              <Monitor className="h-4 w-4" />
              <span>Desktop</span>
            </Button>
            <Button
              variant={previewDevice === 'mobile' ? 'gold' : 'outline'}
              size="sm"
              onClick={() => setPreviewDevice('mobile')}
            >
              <Smartphone className="h-4 w-4" />
              <span>Seluler</span>
            </Button>
          </div>

          <motion.div
            layout
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className={cn(
              'mx-auto border border-[var(--border-hairline)] bg-[#171916] text-[#F4F0E7] rounded-sm p-4 sm:p-6 md:p-10 space-y-8',
              previewDevice === 'mobile' ? 'max-w-[390px]' : 'max-w-3xl'
            )}
          >
            <header className="space-y-3">
              <p className="font-mono-meta text-xs text-[#B99B69]">
                {formatIndonesianDate(storyDate)} · {visibility}
              </p>
              <h2 className="font-editorial text-3xl md:text-5xl font-medium">
                {title || 'Judul Cerita'}
              </h2>
              {subtitle && <p className="text-sm text-[#A6A49B]">{subtitle}</p>}
            </header>

            {coverImageUrl && (
              <EditorialImage
                src={coverImageUrl}
                alt={title || 'Cover cerita'}
                aspectClass="aspect-[16/9]"
                className="rounded-sm"
              />
            )}

            <StoryBlockRenderer blocks={blocks} />

            {closingNote && (
              <p className="pt-6 border-t border-[#F4F0E7]/12 font-editorial text-lg italic text-[#E7DFD0]">
                {closingNote}
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
