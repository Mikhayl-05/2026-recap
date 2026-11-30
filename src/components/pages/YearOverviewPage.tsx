import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, Calendar, Sparkles } from 'lucide-react';
import type { MonthOverviewCard, SiteSettings, Story } from '../../types/archive';
import { DEMO_IMAGES } from '../../lib/seed/demoData';
import { formatIndonesianDate } from '../../lib/calendar/calendar2026';
import { EditorialImage } from '../ui/EditorialImage';

interface OverviewPayload {
  settings: SiteSettings;
  months: MonthOverviewCard[];
  featured_stories: Story[];
  recent_stories: Story[];
  yearly_preview: {
    title: string;
    subtitle: string;
    opening_note: string;
    cover_image_url: string | null;
  } | null;
  stats: {
    total_stories: number;
    total_reflections: number;
    covered_days: number;
    total_days: number;
  };
}

interface YearOverviewPageProps {
  onNavigate: (path: string) => void;
}

export function YearOverviewPage({ onNavigate }: YearOverviewPageProps) {
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/public/overview')
      .then((r) => r.json())
      .then((json: OverviewPayload) => {
        if (active) {
          setData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-16 space-y-10 animate-pulse">
        <div className="h-[420px] bg-[var(--bg-surface)] rounded-sm" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-64 bg-[var(--bg-surface)] rounded-sm" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-20 pb-16">
      {/* HERO 2026 — Split Editorial Layout */}
      <section className="mx-auto max-w-7xl px-6 pt-10 md:pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8 py-4">
            <div className="space-y-5">
              <p className="font-mono-meta text-xs tracking-[0.2em] text-[#B99B69]">
                ARSIP PERJALANAN · 2026
              </p>
              <h1 className="font-editorial text-5xl sm:text-6xl md:text-7xl font-medium leading-[1.02] tracking-tight text-balance text-[var(--text-primary)]">
                {data.settings.site_title}
              </h1>
              <p className="font-editorial text-2xl md:text-3xl italic text-[var(--text-secondary)]">
                {data.settings.tagline}
              </p>
              <p className="text-base text-[var(--text-secondary)] max-w-xl leading-relaxed">
                {data.settings.meta_description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/calendar')}
                className="inline-flex items-center gap-2.5 bg-[#171916] text-[#F4F0E7] dark:bg-[#F4F0E7] dark:text-[#171916] px-6 py-3.5 text-sm font-medium rounded-sm hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Calendar className="h-4 w-4" />
                <span>Jelajahi Kalender 2026</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/the-year')}
                className="inline-flex items-center gap-2 border border-[var(--border-hairline)] px-6 py-3.5 text-sm font-medium rounded-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
              >
                <span>Baca Rangkuman Tahun</span>
                <ArrowRight className="h-4 w-4 text-[#B99B69]" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <EditorialImage
              src={DEMO_IMAGES.hero}
              alt="Meja kerja jurnal dan arsip 2026"
              title="THE YEAR I LIVED · 2026"
              className="h-full min-h-[340px] lg:min-h-[460px] rounded-sm border border-[var(--border-hairline)]"
            />
          </div>
        </div>

        {/* Full-width Year Statistics Strip below split hero */}
        <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-6 border-t border-b border-[var(--border-hairline)] py-6">
          <div className="space-y-1">
            <p className="font-editorial text-3xl md:text-4xl font-medium tabular-nums">
              {data.stats.total_days}
            </p>
            <p className="text-xs text-[var(--text-muted)]">Hari dalam Tahun 2026</p>
          </div>
          <div className="space-y-1">
            <p className="font-editorial text-3xl md:text-4xl font-medium tabular-nums">
              {data.stats.total_stories}
            </p>
            <p className="text-xs text-[var(--text-muted)]">Cerita Terarsipkan</p>
          </div>
          <div className="space-y-1">
            <p className="font-editorial text-3xl md:text-4xl font-medium tabular-nums">
              {data.stats.covered_days}
            </p>
            <p className="text-xs text-[var(--text-muted)]">Tanggal Bermomen</p>
          </div>
          <div className="space-y-1">
            <p className="font-editorial text-3xl md:text-4xl font-medium tabular-nums">
              {data.stats.total_reflections} / 12
            </p>
            <p className="text-xs text-[var(--text-muted)]">Refleksi Bulanan</p>
          </div>
        </div>
      </section>

      {/* 12 MONTHS GRID — JANUARI SAMPAI DESEMBER 2026 */}
      <section className="mx-auto max-w-7xl px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
          <div className="space-y-1.5">
            <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">DUA BELAS BABAK</p>
            <h2 className="font-editorial text-3xl md:text-4xl font-medium text-balance">
              Kalender Babak Januari – Desember 2026
            </h2>
          </div>
          <p className="text-sm text-[var(--text-secondary)] max-w-md">
            Pilih bulan untuk membuka catatan hari demi hari, penanda peristiwa, serta refleksi bulan tersebut.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {data.months.map((m) => {
            const isHovered = hoveredMonth === m.month;
            return (
              <motion.article
                key={m.month}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onMouseEnter={() => setHoveredMonth(m.month)}
                onMouseLeave={() => setHoveredMonth(null)}
                className="group border border-[var(--border-hairline)] bg-[var(--bg-elevated)] rounded-sm overflow-hidden flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => onNavigate(`/calendar?month=${m.month}`)}
                  className="text-left flex-1 flex flex-col cursor-pointer"
                >
                  <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#292B26]">
                    <EditorialImage
                      src={m.cover_image_url}
                      alt={`Sampul bulan ${m.name} 2026`}
                      title={`${m.name} 2026`}
                      className="h-full w-full"
                      imgClassName="transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#171916]/85 via-[#171916]/25 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-[#F4F0E7]">
                      <div>
                        <span className="font-mono-meta text-[11px] tracking-widest text-[#B99B69] block">
                          {String(m.month).padStart(2, '0')} · 2026
                        </span>
                        <h3 className="font-editorial text-2xl font-medium leading-tight">{m.name}</h3>
                      </div>
                      <ArrowRight
                        className={`h-4 w-4 text-[#B99B69] transition-transform duration-200 ${
                          isHovered ? 'translate-x-1' : ''
                        }`}
                      />
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                      {m.description}
                    </p>
                    <div className="flex items-center gap-2 font-mono-meta text-[11px] text-[var(--text-muted)] tabular-nums">
                      <span>{m.story_count} cerita</span>
                      <span aria-hidden="true">·</span>
                      <span>{m.marked_days_count} tanggal bermomen</span>
                    </div>
                  </div>
                </button>

                <div className="px-4 py-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/reflections/${m.month}`)}
                    className="text-[var(--text-secondary)] hover:text-[#B99B69] transition-colors cursor-pointer"
                  >
                    {m.has_reflection ? 'Baca Refleksi' : 'Lihat Ruang Refleksi'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/calendar?month=${m.month}`)}
                    className="font-medium text-[var(--text-primary)] hover:text-[#B99B69] transition-colors cursor-pointer"
                  >
                    Buka Bulan
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* FEATURED MEMORIES — ATMOSPHERIC DARK SECTION */}
      <section className="bg-[#171916] text-[#F4F0E7] py-16 md:py-24 px-6">
        <div className="mx-auto max-w-7xl space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#F4F0E7]/12 pb-6">
            <div className="space-y-1.5">
              <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">KENANGAN PILIHAN</p>
              <h2 className="font-editorial text-3xl md:text-5xl font-medium">
                Sorotan Momen 2026
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/calendar')}
              className="inline-flex items-center gap-2 text-sm text-[#E7DFD0] hover:text-[#B99B69] transition-colors cursor-pointer"
            >
              <span>Lihat Semua di Kalender</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {data.featured_stories.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {data.featured_stories.map((story) => (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => onNavigate(`/calendar?date=${story.story_date}&story=${story.slug}`)}
                  className="group text-left border border-[#F4F0E7]/12 bg-[#292B26]/55 rounded-sm overflow-hidden hover:border-[#B99B69]/60 transition-colors cursor-pointer"
                >
                  <EditorialImage
                    src={story.cover_image_url}
                    alt={story.title}
                    title={story.title}
                    aspectClass="aspect-[16/9]"
                    imgClassName="transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="p-6 space-y-3">
                    <div className="flex items-center gap-2 font-mono-meta text-xs text-[#A6A49B]">
                      <span>{formatIndonesianDate(story.story_date)}</span>
                      {story.category_name && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#B99B69]">{story.category_name}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-editorial text-2xl md:text-3xl font-medium text-[#F4F0E7] group-hover:text-[#B99B69] transition-colors">
                      {story.title}
                    </h3>
                    {story.subtitle && (
                      <p className="text-sm text-[#A6A49B] line-clamp-2 leading-relaxed">
                        {story.subtitle}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="border border-[#F4F0E7]/12 p-12 text-center space-y-3 rounded-sm">
              <BookOpen className="h-7 w-7 mx-auto text-[#B99B69]" strokeWidth={1.25} />
              <p className="font-editorial text-2xl">Belum ada cerita pilihan yang dipublikasikan.</p>
              <p className="text-sm text-[#A6A49B]">
                Tandai cerita sebagai unggulan di Studio Kreator agar tampil di bagian ini.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* YEARLY REFLECTION PREVIEW */}
      <section className="mx-auto max-w-7xl px-6">
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] rounded-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5">
            <EditorialImage
              src={data.yearly_preview?.cover_image_url || DEMO_IMAGES.finale}
              alt="Penutup perjalanan 2026"
              title="THE YEAR I LIVED · 2026"
              className="h-full min-h-[280px]"
            />
          </div>
          <div className="lg:col-span-7 p-8 md:p-12 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 font-mono-meta text-xs tracking-widest text-[#B99B69]">
                <Sparkles className="h-3.5 w-3.5" />
                BABAK PENUTUP
              </span>
              <h2 className="font-editorial text-3xl md:text-4xl font-medium text-balance">
                {data.yearly_preview?.title || 'Refleksi Akhir Tahun 2026'}
              </h2>
              <p className="text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-2xl">
                {data.yearly_preview?.opening_note ||
                  'Saksikan rangkuman dua belas bulan, pencapaian, tantangan, dan surat pribadi untuk menutup perjalanan sepanjang 2026.'}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('/the-year')}
                className="inline-flex items-center gap-2 bg-[#B99B69] text-[#171916] px-6 py-3 text-sm font-semibold rounded-sm hover:bg-[#cbb081] transition-colors cursor-pointer"
              >
                <span>Buka Refleksi Tahunan</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
