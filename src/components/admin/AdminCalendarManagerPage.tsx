import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarPlus, Trash2 } from 'lucide-react';
import { useArchiveSession } from '../../hooks/useArchiveSession';
import type { CalendarEntry, CalendarEntryType, StoryCategory, Visibility } from '../../types/archive';
import { formatIndonesianDate, getClampedWeekRange2026 } from '../../lib/calendar/calendar2026';
import { Button, Card, Input, Select } from '../ui/primitives';
import { BlurFadeReveal, ScrambleText } from '../motion/TextChoreography';
import { useMotionSettings } from '../motion/MotionProvider';

export function AdminCalendarManagerPage() {
  const { apiFetch } = useArchiveSession();
  const { prefersReducedMotion } = useMotionSettings();
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [stories, setStories] = useState<Array<{ id: string; title: string; story_date: string }>>([]);
  const [categories, setCategories] = useState<StoryCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [entryType, setEntryType] = useState<CalendarEntryType>('SINGLE_DAY');
  const [label, setLabel] = useState('');
  const [storyId, setStoryId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [color, setColor] = useState('#B99B69');
  const [visibility, setVisibility] = useState<Visibility>('PRIVATE');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-01-01');
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const res = await apiFetch('/api/admin/calendar');
    if (res.ok) {
      const json = await res.json();
      setEntries(json.entries || []);
      setStories(json.stories || []);
      setCategories(json.categories || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setEntryType('SINGLE_DAY');
    setLabel('');
    setStoryId('');
    setCategoryId('');
    setColor('#B99B69');
    setVisibility('PRIVATE');
    setStartDate('2026-01-01');
    setEndDate('2026-01-01');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    let finalStart = startDate;
    let finalEnd = endDate;
    if (entryType === 'SINGLE_DAY') finalEnd = finalStart;
    if (entryType === 'WEEKLY_ENTRY') {
      const wk = getClampedWeekRange2026(finalStart);
      finalStart = wk.start_date;
      finalEnd = wk.end_date;
    }

    const res = await apiFetch(editingId ? `/api/admin/calendar/${editingId}` : '/api/admin/calendar', {
      method: editingId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        story_id: storyId || null,
        entry_type: entryType,
        label,
        category_id: categoryId || null,
        indicator_color: color,
        visibility,
        start_date: finalStart,
        end_date: finalEnd,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback(json.error || 'Gagal menyimpan penanda kalender');
      return;
    }
    setFeedback('Penanda kalender berhasil disimpan ke database.');
    resetForm();
    await load();
  };

  const handleEdit = (entry: CalendarEntry) => {
    setEditingId(entry.id);
    setEntryType(entry.entry_type);
    setLabel(entry.label);
    setStoryId(entry.story_id || '');
    setCategoryId(entry.category_id || '');
    setColor(entry.indicator_color);
    setVisibility(entry.visibility);
    setStartDate(entry.start_date);
    setEndDate(entry.end_date);
  };

  const handleDelete = async (id: string) => {
    const res = await apiFetch(`/api/admin/calendar/${id}`, { method: 'DELETE' });
    if (res.ok) await load();
  };

  return (
    <div className="space-y-8">
      <BlurFadeReveal immediate>
        <div className="border-b border-[var(--border-hairline)] pb-5 space-y-1">
          <ScrambleText
            text="PENGELOLA KALENDER 2026"
            immediate
            durationMs={500}
            className="font-mono-meta text-xs tracking-widest text-[#B99B69]"
          />
          <h1 className="font-editorial text-3xl md:text-4xl font-medium">Calendar Manager</h1>
        </div>
      </BlurFadeReveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <Card className="lg:col-span-5 p-4 sm:p-6 space-y-4 self-start">
          <div className="flex items-center gap-2 font-mono-meta text-xs text-[#B99B69]">
            <CalendarPlus className="h-4 w-4" />
            <span>{editingId ? 'UBAH PENANDA KALENDER' : 'TAMBAH PENANDA BARU'}</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="ce-label" className="text-xs font-medium">Label Penanda *</label>
              <Input
                id="ce-label"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Contoh: Pekan Riset, Perjalanan ke Utara..."
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ce-type" className="text-xs font-medium">Tipe Penanda</label>
              <Select
                id="ce-type"
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as CalendarEntryType)}
              >
                <option value="SINGLE_DAY">Single Day (1 Tanggal)</option>
                <option value="DATE_RANGE">Date Range (Rentang Tanggal)</option>
                <option value="WEEKLY_ENTRY">Weekly Entry (Senin–Minggu)</option>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="ce-start" className="text-xs font-medium">Tanggal Mulai</label>
                <Input
                  id="ce-start"
                  type="date"
                  min="2026-01-01"
                  max="2026-12-31"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              {entryType === 'DATE_RANGE' && (
                <div className="space-y-1">
                  <label htmlFor="ce-end" className="text-xs font-medium">Tanggal Selesai</label>
                  <Input
                    id="ce-end"
                    type="date"
                    min="2026-01-01"
                    max="2026-12-31"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="ce-story" className="text-xs font-medium">Hubungkan ke Cerita</label>
              <Select id="ce-story" value={storyId} onChange={(e) => setStoryId(e.target.value)}>
                <option value="">Tanpa tautan cerita</option>
                {stories.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.story_date} — {s.title}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="ce-cat" className="text-xs font-medium">Kategori</label>
                <Select id="ce-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">Tanpa kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label htmlFor="ce-vis" className="text-xs font-medium">Visibilitas</label>
                <Select id="ce-vis" value={visibility} onChange={(e) => setVisibility(e.target.value as Visibility)}>
                  <option value="PRIVATE">PRIVATE</option>
                  <option value="UNLISTED">UNLISTED</option>
                  <option value="PUBLIC">PUBLIC</option>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="ce-color" className="text-xs font-medium">Warna Indikator:</label>
              <input id="ce-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-12" />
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

            <div className="flex items-center gap-2 pt-2">
              <Button type="submit" variant="gold" className="flex-1">
                {editingId ? 'Simpan Perubahan' : 'Tambahkan ke Kalender'}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={resetForm}>
                  Batal
                </Button>
              )}
            </div>
          </form>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-editorial text-2xl font-medium">Daftar Penanda 2026 ({entries.length})</h2>
          {loading ? (
            <div className="h-48 bg-[var(--bg-surface)] animate-pulse rounded-sm" />
          ) : (
            <Card className="divide-y divide-[var(--border-hairline)]">
              <AnimatePresence mode="popLayout">
                {entries.map((entry, idx) => (
                  <motion.div
                    layout={!prefersReducedMotion}
                    key={entry.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 hover:bg-[var(--bg-surface)]/30 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-mono-meta text-[11px] text-[var(--text-muted)]">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-xs ring-2 ring-offset-1 ring-offset-transparent"
                          style={{ backgroundColor: entry.indicator_color }}
                        />
                        <span>{entry.entry_type}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {entry.start_date === entry.end_date
                            ? formatIndonesianDate(entry.start_date)
                            : `${entry.start_date} s/d ${entry.end_date}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#B99B69]">{entry.visibility}</span>
                      </div>
                      <p className="font-editorial text-lg font-medium truncate">{entry.label}</p>
                      {entry.story_title && (
                        <p className="text-xs text-[var(--text-secondary)] truncate">
                          Cerita: {entry.story_title}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(entry)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus penanda ${entry.label}`}
                        onClick={() => handleDelete(entry.id)}
                      >
                        <Trash2 className="h-4 w-4 text-[#8B2E2E]" />
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
