import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, ArrowUp, Save } from 'lucide-react';
import { useArchiveSession } from '../../hooks/useArchiveSession';
import type {
  MediaAsset,
  MonthlyReflection,
  PublishStatus,
  ReflectionSection,
  Visibility,
  YearlyReflection,
} from '../../types/archive';
import { MONTH_NAMES_ID } from '../../lib/calendar/calendar2026';
import { BlockEditorList } from '../editor/BlockEditorList';
import { Button, Card, Input, Select, Tabs, TabsContent, TabsList, TabsTrigger, Textarea } from '../ui/primitives';
import { BlurFadeReveal, ScrambleText } from '../motion/TextChoreography';
import { useMotionSettings } from '../motion/MotionProvider';

const DEFAULT_MONTHLY_SECTIONS: ReflectionSection[] = [
  { id: 'sec-memorable', key: 'memorable_moments', title: 'Momen Paling Berkesan', enabled: true, order_index: 0, blocks: [] },
  { id: 'sec-proud', key: 'proud_moments', title: 'Hal yang Membanggakan', enabled: true, order_index: 1, blocks: [] },
  { id: 'sec-difficult', key: 'difficult_moments', title: 'Momen yang Menantang', enabled: true, order_index: 2, blocks: [] },
  { id: 'sec-lessons', key: 'lessons_learned', title: 'Pelajaran Bulan Ini', enabled: true, order_index: 3, blocks: [] },
  { id: 'sec-gratitude', key: 'gratitude', title: 'Rasa Syukur', enabled: true, order_index: 4, blocks: [] },
  { id: 'sec-hopes', key: 'hopes_next_month', title: 'Harapan Bulan Berikutnya', enabled: true, order_index: 5, blocks: [] },
  { id: 'sec-photos', key: 'photo_collection', title: 'Koleksi Foto', enabled: true, order_index: 6, blocks: [] },
];

export function AdminReflectionsEditorPage({ initialTab = 'monthly' }: { initialTab?: 'monthly' | 'yearly' }) {
  const { apiFetch } = useArchiveSession();
  const { prefersReducedMotion } = useMotionSettings();
  const [tab, setTab] = useState<'monthly' | 'yearly'>(initialTab);
  const [selectedMonth, setSelectedMonth] = useState(1);
  const [monthlyList, setMonthlyList] = useState<MonthlyReflection[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);

  // Monthly form state
  const [mTitle, setMTitle] = useState('');
  const [mSubtitle, setMSubtitle] = useState('');
  const [mCover, setMCover] = useState('');
  const [mQuote, setMQuote] = useState('');
  const [mQuoteAttr, setMQuoteAttr] = useState('');
  const [mSummary, setMSummary] = useState('');
  const [mSections, setMSections] = useState<ReflectionSection[]>(DEFAULT_MONTHLY_SECTIONS);
  const [mStatus, setMStatus] = useState<PublishStatus>('DRAFT');
  const [mVisibility, setMVisibility] = useState<Visibility>('PUBLIC');

  // Yearly form state
  const [yTitle, setYTitle] = useState('THE YEAR I LIVED · 2026');
  const [ySubtitle, setYSubtitle] = useState('A year of becoming.');
  const [yCover, setYCover] = useState('');
  const [yOpening, setYOpening] = useState('');
  const [yLetter, setYLetter] = useState('');
  const [yClosing, setYClosing] = useState('');
  const [yWelcome, setYWelcome] = useState('');
  const [yChapters, setYChapters] = useState<YearlyReflection['chapters']>([]);
  const [yStatus, setYStatus] = useState<PublishStatus>('DRAFT');
  const [yVisibility, setYVisibility] = useState<Visibility>('PUBLIC');

  const [feedback, setFeedback] = useState<string | null>(null);

  const hydrateMonth = (monthNum: number, list: MonthlyReflection[]) => {
    const existing = list.find((r) => r.month === monthNum);
    if (existing) {
      setMTitle(existing.title);
      setMSubtitle(existing.subtitle || '');
      setMCover(existing.cover_image_url || '');
      setMQuote(existing.opening_quote || '');
      setMQuoteAttr(existing.quote_attribution || '');
      setMSummary(existing.summary || '');
      setMSections(existing.sections.length ? existing.sections : DEFAULT_MONTHLY_SECTIONS);
      setMStatus(existing.status);
      setMVisibility(existing.visibility);
    } else {
      setMTitle(`Refleksi ${MONTH_NAMES_ID[monthNum - 1]} 2026`);
      setMSubtitle('');
      setMCover('');
      setMQuote('');
      setMQuoteAttr('');
      setMSummary('');
      setMSections(JSON.parse(JSON.stringify(DEFAULT_MONTHLY_SECTIONS)));
      setMStatus('DRAFT');
      setMVisibility('PUBLIC');
    }
  };

  useEffect(() => {
    Promise.all([apiFetch('/api/admin/reflections'), apiFetch('/api/admin/media')])
      .then(async ([refRes, medRes]) => {
        if (refRes.ok) {
          const json = await refRes.json();
          const mList: MonthlyReflection[] = json.monthly || [];
          setMonthlyList(mList);
          hydrateMonth(1, mList);
          if (json.yearly) {
            const yr: YearlyReflection = json.yearly;
            setYTitle(yr.title);
            setYSubtitle(yr.subtitle);
            setYCover(yr.cover_image_url || '');
            setYOpening(yr.opening_note);
            setYLetter(yr.personal_letter);
            setYClosing(yr.closing_note);
            setYWelcome(yr.welcome_next_year);
            setYChapters(yr.chapters || []);
            setYStatus(yr.status);
            setYVisibility(yr.visibility);
          }
        }
        if (medRes.ok) {
          const mJson = await medRes.json();
          setMediaAssets(mJson.media || []);
        }
      })
      .catch(() => {});
  }, []);

  const handleSelectMonth = (m: number) => {
    setSelectedMonth(m);
    hydrateMonth(m, monthlyList);
    setFeedback(null);
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= mSections.length) return;
    const next = mSections.slice();
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setMSections(next.map((s, idx) => ({ ...s, order_index: idx })));
  };

  const saveMonthly = async (nextStatus?: PublishStatus) => {
    setFeedback(null);
    const statusToSave = nextStatus ?? mStatus;
    const res = await apiFetch(`/api/admin/reflections/monthly/${selectedMonth}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        month: selectedMonth,
        title: mTitle,
        subtitle: mSubtitle || null,
        cover_image_url: mCover || null,
        opening_quote: mQuote || null,
        quote_attribution: mQuoteAttr || null,
        summary: mSummary || null,
        sections: mSections,
        status: statusToSave,
        visibility: mVisibility,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback(json.error || 'Gagal menyimpan refleksi bulanan');
      return;
    }
    const saved: MonthlyReflection = json.reflection;
    setMStatus(saved.status);
    setMonthlyList((prev) => [...prev.filter((r) => r.month !== saved.month), saved]);
    setFeedback(`Refleksi ${MONTH_NAMES_ID[selectedMonth - 1]} tersimpan (${saved.status}).`);
  };

  const saveYearly = async (nextStatus?: PublishStatus) => {
    setFeedback(null);
    const statusToSave = nextStatus ?? yStatus;
    const res = await apiFetch('/api/admin/reflections/yearly', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: yTitle,
        subtitle: ySubtitle,
        cover_image_url: yCover || null,
        opening_note: yOpening,
        personal_letter: yLetter,
        closing_note: yClosing,
        welcome_next_year: yWelcome,
        chapters: yChapters,
        status: statusToSave,
        visibility: yVisibility,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback(json.error || 'Gagal menyimpan refleksi tahunan');
      return;
    }
    setYStatus(json.yearly.status);
    setFeedback(`Refleksi Akhir Tahun 2026 tersimpan (${json.yearly.status}).`);
  };

  return (
    <div className="space-y-8 pb-16">
      <BlurFadeReveal immediate>
        <div className="border-b border-[var(--border-hairline)] pb-5 space-y-1">
          <ScrambleText
            text="EDITOR REFLEKSI"
            immediate
            durationMs={500}
            className="font-mono-meta text-xs tracking-widest text-[#B99B69]"
          />
          <h1 className="font-editorial text-3xl md:text-4xl font-medium">Refleksi Bulanan &amp; Tahunan</h1>
        </div>
      </BlurFadeReveal>

      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="border border-[#B99B69] bg-[#B99B69]/10 px-4 py-3 text-xs font-medium rounded-sm"
          >
            {feedback}
          </motion.div>
        )}
      </AnimatePresence>

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'monthly' | 'yearly')}>
        <TabsList>
          <TabsTrigger value="monthly">Refleksi Bulanan (1–12)</TabsTrigger>
          <TabsTrigger value="yearly">Refleksi Tahunan (/the-year)</TabsTrigger>
        </TabsList>

        <TabsContent value="monthly" className="pt-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <Select
              aria-label="Pilih bulan refleksi"
              value={String(selectedMonth)}
              onChange={(e) => handleSelectMonth(Number(e.target.value))}
              className="w-full sm:w-56"
            >
              {MONTH_NAMES_ID.map((name, i) => (
                <option key={name} value={i + 1}>
                  {String(i + 1).padStart(2, '0')} · {name} 2026
                </option>
              ))}
            </Select>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" className="flex-1 sm:flex-initial" onClick={() => saveMonthly('DRAFT')}>
                <Save className="h-4 w-4" />
                <span>Simpan Draf</span>
              </Button>
              <Button variant="gold" className="flex-1 sm:flex-initial" onClick={() => saveMonthly('PUBLISHED')}>
                <span>Publikasikan</span>
              </Button>
            </div>
          </div>

          <Card className="p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="mr-title" className="text-xs font-medium">Judul Refleksi</label>
                <Input id="mr-title" value={mTitle} onChange={(e) => setMTitle(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label htmlFor="mr-sub" className="text-xs font-medium">Subjudul</label>
                <Input id="mr-sub" value={mSubtitle} onChange={(e) => setMSubtitle(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label htmlFor="mr-cover" className="text-xs font-medium">URL Cover</label>
                <Input id="mr-cover" value={mCover} onChange={(e) => setMCover(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label htmlFor="mr-vis" className="text-xs font-medium">Visibilitas</label>
                <Select id="mr-vis" value={mVisibility} onChange={(e) => setMVisibility(e.target.value as Visibility)}>
                  <option value="PUBLIC">PUBLIC</option>
                  <option value="PRIVATE">PRIVATE</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input placeholder="Kutipan pembuka..." value={mQuote} onChange={(e) => setMQuote(e.target.value)} />
              <Input placeholder="Atribusi kutipan..." value={mQuoteAttr} onChange={(e) => setMQuoteAttr(e.target.value)} />
            </div>

            <Textarea
              placeholder="Ringkasan perjalanan bulan ini..."
              value={mSummary}
              onChange={(e) => setMSummary(e.target.value)}
            />
          </Card>

          <div className="space-y-4">
            <p className="font-mono-meta text-xs tracking-wider text-[var(--text-muted)]">
              BAGIAN OPSIONAL REFLEKSI (URUTKAN &amp; AKTIFKAN SESUAI KEBUTUHAN)
            </p>
            {mSections.map((sec, idx) => (
              <motion.div
                key={sec.id}
                layout={!prefersReducedMotion}
                transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              >
                <Card className="p-4 sm:p-5 space-y-4 hover:border-[#B99B69]/40 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <label className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 -ml-2 sm:ml-0 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        aria-label={`Aktifkan bagian ${sec.title}`}
                        checked={sec.enabled}
                        onChange={(e) => {
                          const next = mSections.slice();
                          next[idx] = { ...sec, enabled: e.target.checked };
                          setMSections(next);
                        }}
                        className="h-4 w-4 accent-[#B99B69]"
                      />
                    </label>
                    <Input
                      value={sec.title}
                      onChange={(e) => {
                        const next = mSections.slice();
                        next[idx] = { ...sec, title: e.target.value };
                        setMSections(next);
                      }}
                      className="flex-1 min-w-0 sm:max-w-xs h-10 sm:h-9 text-xs font-semibold"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" aria-label="Naikkan urutan" onClick={() => moveSection(idx, -1)}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Turunkan urutan" onClick={() => moveSection(idx, 1)}>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {sec.enabled && (
                  <BlockEditorList
                    blocks={sec.blocks}
                    onChange={(nextBlocks) => {
                      const next = mSections.slice();
                      next[idx] = { ...sec, blocks: nextBlocks };
                      setMSections(next);
                    }}
                    mediaAssets={mediaAssets}
                  />
                )}
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="yearly" className="pt-6 space-y-6">
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" className="flex-1 sm:flex-initial" onClick={() => saveYearly('DRAFT')}>
              <Save className="h-4 w-4" />
              <span>Simpan Draf</span>
            </Button>
            <Button variant="gold" className="flex-1 sm:flex-initial" onClick={() => saveYearly('PUBLISHED')}>
              <span>Publikasikan Finale 2026</span>
            </Button>
          </div>

          <Card className="p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input placeholder="Judul Utama" value={yTitle} onChange={(e) => setYTitle(e.target.value)} />
              <Input placeholder="Subjudul" value={ySubtitle} onChange={(e) => setYSubtitle(e.target.value)} />
              <Input placeholder="URL Cover Finale" value={yCover} onChange={(e) => setYCover(e.target.value)} />
              <Select aria-label="Visibilitas tahunan" value={yVisibility} onChange={(e) => setYVisibility(e.target.value as Visibility)}>
                <option value="PUBLIC">PUBLIC</option>
                <option value="PRIVATE">PRIVATE</option>
              </Select>
            </div>
            <Textarea placeholder="Catatan pembuka 2026..." value={yOpening} onChange={(e) => setYOpening(e.target.value)} />
            <Textarea
              placeholder="Surat pribadi untuk diri sendiri..."
              value={yLetter}
              onChange={(e) => setYLetter(e.target.value)}
              className="min-h-[180px]"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Textarea placeholder="Catatan penutup..." value={yClosing} onChange={(e) => setYClosing(e.target.value)} />
              <Textarea placeholder="Menyambut 2027..." value={yWelcome} onChange={(e) => setYWelcome(e.target.value)} />
            </div>
          </Card>

          {yChapters.map((ch, idx) => (
            <Card key={ch.id} className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                  value={ch.title}
                  onChange={(e) => {
                    const next = yChapters.slice();
                    next[idx] = { ...ch, title: e.target.value };
                    setYChapters(next);
                  }}
                />
                <Input
                  value={ch.subtitle}
                  onChange={(e) => {
                    const next = yChapters.slice();
                    next[idx] = { ...ch, subtitle: e.target.value };
                    setYChapters(next);
                  }}
                />
              </div>
              <BlockEditorList
                blocks={ch.blocks}
                onChange={(nextBlocks) => {
                  const next = yChapters.slice();
                  next[idx] = { ...ch, blocks: nextBlocks };
                  setYChapters(next);
                }}
                mediaAssets={mediaAssets}
              />
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
