import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { ArrowRight, BookOpen, Calendar, Sparkles } from 'lucide-react';
import type { MonthOverviewCard, SiteSettings, Story } from '../../types/archive';
import { DEMO_IMAGES } from '../../lib/seed/demoData';
import { formatIndonesianDate } from '../../lib/calendar/calendar2026';
import { EditorialImage } from '../ui/EditorialImage';
import { AmbientParticlesCanvas } from '../motion/AmbientParticlesCanvas';
import { useMotionSettings } from '../motion/MotionProvider';
import { setCachedSiteSettings, syncClientRouteMeta } from '../../lib/seo/ogManager';
import { fetchApiJsonWithFallback, getFallbackOverview } from '../../lib/api/publicFallback';
import {
  AnimatedCounter,
  BlurFadeReveal,
  ScrambleText,
  ScrollKineticText,
  SplitTextReveal,
} from '../motion/TextChoreography';
import {
  ChronicleDivider,
  ClipReveal,
  MagneticWrapper,
  ParallaxFrame,
  TiltSpotlightCard,
} from '../motion/InteractivePrimitives';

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
  const { prefersReducedMotion, isFinePointer } = useMotionSettings();
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const heroMouseX = useMotionValue(0);
  const heroMouseY = useMotionValue(0);
  const heroImgX = useSpring(heroMouseX, { stiffness: 110, damping: 24 });
  const heroImgY = useSpring(heroMouseY, { stiffness: 110, damping: 24 });

  useEffect(() => {
    let active = true;
    fetchApiJsonWithFallback<OverviewPayload>('/api/public/overview', getFallbackOverview)
      .then((json) => {
        if (active) {
          setData(json);
          setLoading(false);
          if (json.settings) {
            setCachedSiteSettings(json.settings);
            syncClientRouteMeta({ pathname: '/', settings: json.settings });
          }
        }
      })
      .catch(() => {
        if (active) {
          const fallback = getFallbackOverview();
          setData(fallback);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleHeroPointerMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion || !isFinePointer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    heroMouseX.set(-nx * 14);
    heroMouseY.set(-ny * 10);
  };

  const handleHeroPointerLeave = () => {
    heroMouseX.set(0);
    heroMouseY.set(0);
  };

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-16 space-y-8 sm:space-y-10 animate-pulse">
        <div className="h-[260px] sm:h-[420px] bg-[var(--bg-surface)] rounded-sm" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-64 bg-[var(--bg-surface)] rounded-sm" />
          ))}
        </div>
      </div>
    );
  }

  const statRows = [
    { label: 'Hari dalam Tahun 2026', value: data.stats.total_days, suffix: '', pct: 100 },
    {
      label: 'Cerita Terarsipkan',
      value: data.stats.total_stories,
      suffix: '',
      pct: Math.min(100, Math.max(18, data.stats.total_stories * 8)),
    },
    {
      label: 'Tanggal Bermomen',
      value: data.stats.covered_days,
      suffix: '',
      pct: Math.min(100, Math.max(15, Math.round((data.stats.covered_days / 365) * 100) * 3)),
    },
    {
      label: 'Refleksi Bulanan',
      value: data.stats.total_reflections,
      suffix: ' / 12',
      pct: Math.round((data.stats.total_reflections / 12) * 100),
    },
  ];

  return (
    <div className="space-y-12 md:space-y-20 pb-12 md:pb-16">
      {/* HERO 2026 — Split Editorial Layout with pointer-reactive depth */}
      <section
        onMouseMove={handleHeroPointerMove}
        onMouseLeave={handleHeroPointerLeave}
        className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 sm:pt-10 md:pt-14"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6 sm:space-y-8 py-2 sm:py-4">
            <div className="space-y-4 sm:space-y-5">
              <BlurFadeReveal immediate delay={0.02}>
                <p className="font-mono-meta text-xs tracking-[0.2em] text-[#B99B69]">
                  <ScrambleText text="ARSIP PERJALANAN · 2026" immediate />
                </p>
              </BlurFadeReveal>

              <SplitTextReveal
                as="h1"
                text={data.settings.site_title}
                immediate
                delay={0.08}
                className="font-editorial text-[clamp(2.35rem,7vw,4.5rem)] font-medium leading-[1.02] tracking-tight text-balance text-[var(--text-primary)]"
              />

              <BlurFadeReveal immediate delay={0.22}>
                <p className="font-editorial text-xl sm:text-2xl md:text-3xl italic text-[var(--text-secondary)]">
                  {data.settings.tagline}
                </p>
              </BlurFadeReveal>

              <BlurFadeReveal immediate delay={0.3}>
                <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed">
                  {data.settings.meta_description}
                </p>
              </BlurFadeReveal>
            </div>

            <BlurFadeReveal immediate delay={0.38}>
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-1 sm:pt-2">
                <MagneticWrapper strength={5} sheen className="rounded-sm w-full sm:w-auto">
                  <button
                    type="button"
                    data-cursor="Jelajah"
                    onClick={() => onNavigate('/calendar')}
                    className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 min-h-[46px] bg-[#171916] text-[#F4F0E7] dark:bg-[#F4F0E7] dark:text-[#171916] px-6 py-3.5 text-sm font-medium rounded-sm hover:opacity-92 transition-opacity cursor-pointer"
                  >
                    <Calendar className="h-4 w-4 transition-transform duration-300 group-hover:rotate-[-8deg]" />
                    <span>Jelajahi Kalender 2026</span>
                  </button>
                </MagneticWrapper>

                <MagneticWrapper strength={4} className="rounded-sm w-full sm:w-auto">
                  <button
                    type="button"
                    data-cursor="Baca"
                    onClick={() => onNavigate('/the-year')}
                    className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[46px] border border-[var(--border-hairline)] px-6 py-3.5 text-sm font-medium rounded-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface)] hover:border-[#B99B69]/55 transition-colors cursor-pointer"
                  >
                    <span>Baca Rangkuman Tahun</span>
                    <ArrowRight className="h-4 w-4 text-[#B99B69] transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                </MagneticWrapper>
              </div>
            </BlurFadeReveal>
          </div>

          <div className="lg:col-span-6">
            <ClipReveal
              immediate
              direction="bottom"
              delay={0.14}
              className="group relative h-full min-h-[240px] sm:min-h-[340px] lg:min-h-[460px] rounded-sm border border-[var(--border-hairline)]"
            >
              <ParallaxFrame offsetY={20} scaleRange={[1.05, 1.1]} className="h-full">
                <motion.div
                  style={prefersReducedMotion ? undefined : { x: heroImgX, y: heroImgY }}
                  className="h-full w-full scale-[1.04]"
                >
                  <EditorialImage
                    src={DEMO_IMAGES.hero}
                    alt="Meja kerja jurnal dan arsip 2026"
                    title="THE YEAR I LIVED · 2026"
                    priority
                    className="h-full min-h-[240px] sm:min-h-[340px] lg:min-h-[460px]"
                    imgClassName="transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </motion.div>
              </ParallaxFrame>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 border border-[#B99B69]/0 group-hover:border-[#B99B69]/35 transition-colors duration-500"
              />
            </ClipReveal>
          </div>
        </div>

        {/* Full-width Year Statistics Strip below split hero */}
        <BlurFadeReveal immediate delay={0.44}>
          <div className="mt-8 sm:mt-10 grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 border-t border-b border-[var(--border-hairline)] py-5 sm:py-6">
            {statRows.map((stat, idx) => (
              <motion.div
                key={stat.label}
                whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                transition={{ duration: 0.2 }}
                className="group space-y-1.5 sm:space-y-2"
              >
                <p className="font-editorial text-2xl sm:text-3xl md:text-4xl font-medium tabular-nums">
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} durationMs={850 + idx * 80} />
                </p>
                <p className="text-xs text-[var(--text-muted)]">{stat.label}</p>
                <div className="h-[1.5px] w-full bg-[var(--border-hairline)] overflow-hidden">
                  <motion.div
                    initial={prefersReducedMotion ? false : { scaleX: 0 }}
                    animate={{ scaleX: stat.pct / 100 }}
                    transition={{ duration: 1.0, delay: 0.55 + idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                    style={{ originX: 0 }}
                    className="h-full w-full bg-[#B99B69]/80 group-hover:bg-[#B99B69] transition-colors"
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </BlurFadeReveal>
      </section>

      {/* 12 MONTHS GRID — JANUARI SAMPAI DESEMBER 2026 */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6 sm:space-y-8">
        <BlurFadeReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
            <div className="space-y-1.5">
              <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">
                <ScrambleText text="DUA BELAS BABAK" />
              </p>
              <h2 className="font-editorial text-3xl md:text-4xl font-medium text-balance">
                Kalender Babak Januari – Desember 2026
              </h2>
            </div>
            <p className="text-sm text-[var(--text-secondary)] max-w-md">
              Pilih bulan untuk membuka catatan hari demi hari, penanda peristiwa, serta refleksi bulan tersebut.
            </p>
          </div>
        </BlurFadeReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {data.months.map((m, idx) => {
            const isHovered = hoveredMonth === m.month;
            return (
              <motion.div
                key={m.month}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.48, delay: (idx % 4) * 0.055, ease: [0.16, 1, 0.3, 1] }}
              >
                <TiltSpotlightCard
                  cursorLabel="Buka"
                  maxTilt={3.2}
                  borderGlow
                  className="h-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] rounded-sm overflow-hidden hover:border-[#B99B69]/60 transition-colors"
                >
                  <article
                    onMouseEnter={() => setHoveredMonth(m.month)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    className="group h-full flex flex-col justify-between"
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
                          imgClassName="grayscale-[18%] group-hover:grayscale-0 transition-all duration-700 group-hover:scale-106"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#171916]/88 via-[#171916]/25 to-transparent" />
                        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-[#F4F0E7]">
                          <div className="transition-transform duration-300 group-hover:-translate-y-0.5">
                            <span className="font-mono-meta text-[11px] tracking-widest text-[#B99B69] block">
                              {String(m.month).padStart(2, '0')} · 2026
                            </span>
                            <h3 className="font-editorial text-2xl font-medium leading-tight">{m.name}</h3>
                          </div>
                          <ArrowRight
                            className={`h-4 w-4 text-[#B99B69] transition-transform duration-300 ${
                              isHovered ? 'translate-x-1.5' : ''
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

                    <div className="px-4 py-1 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/reflections/${m.month}`)}
                        className="min-h-[44px] inline-flex items-center text-[var(--text-secondary)] hover:text-[#B99B69] transition-colors cursor-pointer"
                      >
                        {m.has_reflection ? 'Baca Refleksi' : 'Lihat Ruang Refleksi'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/calendar?month=${m.month}`)}
                        className="min-h-[44px] inline-flex items-center font-medium text-[var(--text-primary)] hover:text-[#B99B69] transition-colors cursor-pointer"
                      >
                        Buka Bulan
                      </button>
                    </div>
                  </article>
                </TiltSpotlightCard>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* FEATURED MEMORIES — ATMOSPHERIC DARK SECTION WITH AMBIENT PARTICLES */}
      <section className="relative overflow-hidden bg-[#171916] text-[#F4F0E7] py-12 sm:py-16 md:py-24 px-4 sm:px-6">
        <AmbientParticlesCanvas density={28} connectLines={false} interactive />

        <div className="relative z-10 mx-auto max-w-7xl space-y-8 sm:space-y-10">
          <BlurFadeReveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#F4F0E7]/12 pb-5 sm:pb-6">
              <div className="space-y-1.5">
                <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">
                  <ScrambleText text="KENANGAN PILIHAN" />
                </p>
                <ScrollKineticText shiftX={14}>
                  <h2 className="font-editorial text-3xl md:text-5xl font-medium">
                    Sorotan Momen 2026
                  </h2>
                </ScrollKineticText>
              </div>
              <MagneticWrapper strength={3}>
                <button
                  type="button"
                  onClick={() => onNavigate('/calendar')}
                  className="group inline-flex items-center gap-2 min-h-[44px] text-sm text-[#E7DFD0] hover:text-[#B99B69] transition-colors cursor-pointer"
                >
                  <span>Lihat Semua di Kalender</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
              </MagneticWrapper>
            </div>
          </BlurFadeReveal>

          {data.featured_stories.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {data.featured_stories.map((story, idx) => (
                <motion.div
                  key={story.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.52, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                >
                  <TiltSpotlightCard
                    cursorLabel="Baca"
                    maxTilt={2.8}
                    borderGlow
                    spotlightColor="rgba(185, 155, 105, 0.18)"
                    className="h-full border border-[#F4F0E7]/12 bg-[#292B26]/55 rounded-sm overflow-hidden hover:border-[#B99B69]/65 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(`/calendar?date=${story.story_date}&story=${story.slug}`)}
                      className="group w-full h-full text-left flex flex-col cursor-pointer"
                    >
                      <div className="relative overflow-hidden">
                        <EditorialImage
                          src={story.cover_image_url}
                          alt={story.title}
                          title={story.title}
                          revealStyle="aperture"
                          aspectClass="aspect-[16/9]"
                          imgClassName="grayscale-[15%] group-hover:grayscale-0 transition-all duration-700 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171916]/60 via-transparent to-transparent opacity-70 group-hover:opacity-40 transition-opacity duration-500" />
                      </div>
                      <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-3">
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
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono-meta text-[#B99B69] pt-2">
                          <span>Buka Arsip Cerita</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1.5" />
                        </span>
                      </div>
                    </button>
                  </TiltSpotlightCard>
                </motion.div>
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
      <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6 sm:space-y-8">
        <ChronicleDivider label="PENUTUP TAHUN" gold />

        <TiltSpotlightCard
          maxTilt={1.5}
          borderGlow
          className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] rounded-sm overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5">
              <ClipReveal direction="left" className="h-full min-h-[240px] sm:min-h-[280px]">
                <ParallaxFrame offsetY={16} className="h-full">
                  <EditorialImage
                    src={data.yearly_preview?.cover_image_url || DEMO_IMAGES.finale}
                    alt="Penutup perjalanan 2026"
                    title="THE YEAR I LIVED · 2026"
                    className="h-full min-h-[240px] sm:min-h-[280px]"
                  />
                </ParallaxFrame>
              </ClipReveal>
            </div>
            <div className="lg:col-span-7 p-6 sm:p-8 md:p-12 flex flex-col justify-between space-y-6">
              <BlurFadeReveal className="space-y-4">
                <span className="inline-flex items-center gap-2 font-mono-meta text-xs tracking-widest text-[#B99B69]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <ScrambleText text="BABAK PENUTUP" />
                </span>
                <h2 className="font-editorial text-3xl md:text-4xl font-medium text-balance">
                  {data.yearly_preview?.title || 'Refleksi Akhir Tahun 2026'}
                </h2>
                <p className="text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-2xl">
                  {data.yearly_preview?.opening_note ||
                    'Saksikan rangkuman dua belas bulan, pencapaian, tantangan, dan surat pribadi untuk menutup perjalanan sepanjang 2026.'}
                </p>
              </BlurFadeReveal>
              <div>
                <MagneticWrapper strength={5} sheen className="rounded-sm w-full sm:w-auto">
                  <button
                    type="button"
                    data-cursor="Buka"
                    onClick={() => onNavigate('/the-year')}
                    className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[46px] bg-[#B99B69] text-[#171916] px-6 py-3 text-sm font-semibold rounded-sm hover:bg-[#cbb081] transition-colors cursor-pointer"
                  >
                    <span>Buka Refleksi Tahunan</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                </MagneticWrapper>
              </div>
            </div>
          </div>
        </TiltSpotlightCard>
      </section>
    </div>
  );
}
