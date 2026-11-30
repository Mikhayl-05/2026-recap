import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);
import type { Story, YearlyReflection } from '../../types/archive';
import { DEMO_IMAGES } from '../../lib/seed/demoData';
import { EditorialImage } from '../ui/EditorialImage';
import { StoryBlockRenderer } from '../stories/StoryBlockRenderer';
import { formatIndonesianDate } from '../../lib/calendar/calendar2026';
import { useMotionSettings } from '../motion/MotionProvider';
import { ChronicleOrb3D } from '../motion/ChronicleOrb3D';
import { AmbientParticlesCanvas } from '../motion/AmbientParticlesCanvas';
import {
  BlurFadeReveal,
  ScrambleText,
  ScrollKineticText,
  SplitTextReveal,
} from '../motion/TextChoreography';
import {
  ChronicleDivider,
  MagneticWrapper,
  ParallaxFrame,
  ScrollTimelineSpine,
  TiltSpotlightCard,
} from '../motion/InteractivePrimitives';
import { cn } from '../../lib/utils/cn';
import { syncClientRouteMeta } from '../../lib/seo/ogManager';
import { fetchApiJsonWithFallback, getFallbackTheYear } from '../../lib/api/publicFallback';

interface TheYearPayload {
  yearly: YearlyReflection | null;
  months: Array<{
    month: number;
    name: string;
    story_count: number;
    marked_days: number;
    summary: string;
    cover_image_url: string;
  }>;
  featured_stories: Story[];
  total_stories: number;
}

interface YearlyReflectionPageProps {
  onNavigate: (path: string) => void;
}

function getChapterAtmosphereRgba(month: number): string {
  if (month <= 3) return 'rgba(138, 162, 178, 0.14)'; // Q1: early frost mist
  if (month <= 6) return 'rgba(185, 155, 105, 0.16)'; // Q2: warm spring brass
  if (month <= 9) return 'rgba(176, 128, 79, 0.15)';  // Q3: terracotta summer
  return 'rgba(201, 168, 109, 0.19)';                // Q4: luminous finale gold
}

export function YearlyReflectionPage({ onNavigate }: YearlyReflectionPageProps) {
  const { prefersReducedMotion, scrollToElement } = useMotionSettings();
  const [data, setData] = useState<TheYearPayload | null>(null);
  const [activeChapterMonth, setActiveChapterMonth] = useState<number>(1);
  const pageRef = useRef<HTMLDivElement>(null);
  const heroScrollProgressRef = useRef<number>(0);

  useEffect(() => {
    fetchApiJsonWithFallback<TheYearPayload>('/api/public/the-year', getFallbackTheYear)
      .then((json) => {
        setData(json);
        syncClientRouteMeta({
          pathname: '/the-year',
          publicYearly: json.yearly,
        });
      })
      .catch(() => {
        const fallback = getFallbackTheYear();
        setData(fallback);
      });
  }, []);

  useEffect(() => {
    if (!data?.months?.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const match = entry.target.id.match(/^chapter-month-(\d+)$/);
            if (match) {
              setActiveChapterMonth(Number(match[1]));
            }
          }
        }
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );

    data.months.forEach((m) => {
      const el = document.getElementById(`chapter-month-${m.month}`);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [data]);

  useEffect(() => {
    if (!data || prefersReducedMotion || !pageRef.current) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: '.yearly-hero-section',
        start: 'top top',
        end: 'bottom top',
        scrub: 0.4,
        onUpdate: (self) => {
          heroScrollProgressRef.current = self.progress;
        },
      });

      gsap.to('.yearly-hero-content', {
        y: 38,
        opacity: 0.3,
        ease: 'none',
        scrollTrigger: {
          trigger: '.yearly-hero-section',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      ScrollTrigger.create({
        trigger: '.yearly-chapters-section',
        start: 'top 75%',
        end: 'bottom 25%',
        scrub: 0.6,
        onUpdate: (self) => {
          const section = pageRef.current?.querySelector<HTMLElement>('.yearly-chapters-section');
          if (section) {
            section.style.setProperty('--chapter-aura-y', `${Math.round(18 + self.progress * 64)}%`);
          }
        },
      });
    }, pageRef);

    return () => ctx.revert();
  }, [data, prefersReducedMotion]);

  if (!data) {
    return (
      <div className="bg-[#171916] min-h-screen px-6 py-24 text-[#F4F0E7]">
        <div className="mx-auto max-w-4xl space-y-6 animate-pulse">
          <div className="h-16 w-1/2 bg-[#292B26] rounded-sm" />
          <div className="h-80 bg-[#292B26] rounded-sm" />
        </div>
      </div>
    );
  }

  const yr = data.yearly;
  const chapters = yr?.chapters ?? [];
  const memorableChapter = chapters.find((c) => c.key === 'memorable');
  const achievementsChapter = chapters.find((c) => c.key === 'achievements');
  const challengesChapter = chapters.find((c) => c.key === 'challenges');
  const chapterAuraColor = getChapterAtmosphereRgba(activeChapterMonth);

  return (
    <div ref={pageRef} className="dark bg-[#171916] text-[#F4F0E7] min-h-screen">
      {/* 1. Opening: 2026 with subtle parallax + GSAP ScrollTrigger-synced 3D Brass Astrolabe */}
      <section className="yearly-hero-section relative min-h-[68dvh] sm:min-h-[78vh] flex items-center justify-center px-4 sm:px-6 py-14 sm:py-20 overflow-hidden">
        <ParallaxFrame offsetY={36} scaleRange={[1.05, 1.0]} className="absolute inset-0 opacity-32 pointer-events-none">
          <img
            src={yr?.cover_image_url || DEMO_IMAGES.finale}
            alt="Penutup 2026"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#171916]/80 via-[#171916]/55 to-[#171916]" />
        </ParallaxFrame>

        <AmbientParticlesCanvas
          density={36}
          color="185, 155, 105"
          connectLines
          className="z-[1]"
        />

        <ChronicleOrb3D
          className="absolute inset-0 z-[2] flex items-center justify-center"
          interactive
          opacity={0.5}
          scrollProgressRef={heroScrollProgressRef}
        />

        <div className="yearly-hero-content relative z-10 max-w-3xl text-center space-y-5 sm:space-y-6">
          <BlurFadeReveal immediate>
            <ScrambleText
              text="01 · PEMBUKAAN 2026"
              immediate
              durationMs={600}
              className="font-mono-meta text-xs tracking-[0.28em] text-[#B99B69]"
            />
          </BlurFadeReveal>

          <SplitTextReveal
            as="h1"
            text={yr?.title || 'THE YEAR I LIVED · 2026'}
            immediate
            delay={0.08}
            className="font-editorial text-4xl sm:text-6xl md:text-7xl font-normal text-balance"
          />

          <BlurFadeReveal immediate delay={0.22}>
            <p className="font-editorial text-xl sm:text-2xl italic text-[#E7DFD0]">
              {yr?.subtitle || 'A year of becoming.'}
            </p>
          </BlurFadeReveal>

          <BlurFadeReveal immediate delay={0.3}>
            <p className="text-sm sm:text-base text-[#A6A49B] leading-relaxed max-w-2xl mx-auto">
              {yr?.opening_note ||
                'Sebuah rangkuman utuh tentang dua belas bulan yang telah dijalani, dicatat, dan dimaknai.'}
            </p>
          </BlurFadeReveal>
        </div>
      </section>

      {/* Jump Navigation Bar: static on mobile to respect sticky height cap, sticky under header on md+ */}
      <nav
        aria-label="Lompat ke bulan 2026"
        className="md:sticky md:top-[57px] z-30 border-t border-b border-[#F4F0E7]/12 bg-[#171916]/94 backdrop-blur-md px-4 sm:px-6 py-2 sm:py-3 overflow-x-auto no-scrollbar"
      >
        <div className="mx-auto max-w-7xl flex items-center gap-3 sm:gap-4 text-xs font-mono-meta">
          <span className="text-[#B99B69] shrink-0">LOMPAT KE BABAK:</span>
          {data.months.map((m) => {
            const active = activeChapterMonth === m.month;
            return (
              <a
                key={m.month}
                href={`#chapter-month-${m.month}`}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveChapterMonth(m.month);
                  scrollToElement(`#chapter-month-${m.month}`);
                }}
                className={cn(
                  'relative min-h-[44px] md:min-h-0 inline-flex items-center pb-1 whitespace-nowrap shrink-0 transition-colors',
                  active ? 'text-[#F4F0E7]' : 'text-[#A6A49B] hover:text-[#F4F0E7]'
                )}
              >
                {String(m.month).padStart(2, '0')}. {m.name}
                {active && (
                  <motion.span
                    layoutId="yearly-jump-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute bottom-1 md:bottom-0 left-0 right-0 h-[1.5px] bg-[#B99B69]"
                  />
                )}
              </a>
            );
          })}
        </div>
      </nav>

      {/* 2. Twelve Chapters with Scroll-Driven Atmospheric Crossfade */}
      <section className="yearly-chapters-section relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-1000 ease-out"
          style={{
            background: `radial-gradient(720px circle at 50% var(--chapter-aura-y, 30%), ${chapterAuraColor}, transparent 70%)`,
          }}
        />
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-20 space-y-8 sm:space-y-12">
          <BlurFadeReveal className="space-y-2 border-b border-[#F4F0E7]/12 pb-6">
            <ScrambleText
              text="02 · DUA BELAS BABAK"
              durationMs={550}
              className="font-mono-meta text-xs tracking-widest text-[#B99B69]"
            />
            <ScrollKineticText shiftX={20}>
              <h2 className="font-editorial text-3xl md:text-5xl font-medium">Perjalanan Bulan demi Bulan</h2>
            </ScrollKineticText>
          </BlurFadeReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.months.map((m, idx) => (
              <motion.div
                id={`chapter-month-${m.month}`}
                key={m.month}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: (idx % 3) * 0.06, ease: [0.16, 1, 0.3, 1] }}
              >
                <TiltSpotlightCard
                  cursorLabel="Buka"
                  maxTilt={3.2}
                  spotlightColor="rgba(185, 155, 105, 0.16)"
                  className={cn(
                    'group h-full border bg-[#292B26]/45 rounded-sm overflow-hidden flex flex-col justify-between transition-all duration-500 hover:border-[#B99B69]/55',
                    activeChapterMonth === m.month
                      ? 'border-[#B99B69]/55 shadow-[0_12px_36px_-18px_rgba(185,155,105,0.4)]'
                      : 'border-[#F4F0E7]/12'
                  )}
                >
                <div>
                  <EditorialImage
                    src={m.cover_image_url}
                    alt={m.name}
                    title={m.name}
                    aspectClass="aspect-[16/10]"
                    imgClassName="transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between font-mono-meta text-xs text-[#B99B69]">
                      <span>BAB {String(m.month).padStart(2, '0')}</span>
                      <span className="tabular-nums">{m.story_count} cerita</span>
                    </div>
                    <h3 className="font-editorial text-2xl font-medium">{m.name}</h3>
                    <p className="text-xs text-[#A6A49B] leading-relaxed">{m.summary}</p>
                  </div>
                </div>

                <div className="px-5 py-1 border-t border-[#F4F0E7]/10 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/calendar?month=${m.month}`)}
                    className="min-h-[44px] inline-flex items-center text-[#E7DFD0] hover:text-[#B99B69] transition-colors cursor-pointer"
                  >
                    Kalender
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/reflections/${m.month}`)}
                    className="group/btn min-h-[44px] inline-flex items-center gap-1 text-[#B99B69] hover:underline cursor-pointer"
                  >
                    <span>Refleksi</span>
                    <ArrowRight className="h-3 w-3 transition-transform group-hover/btn:translate-x-0.5" />
                  </button>
                </div>
              </TiltSpotlightCard>
            </motion.div>
          ))}
        </div>
        </div>
      </section>

      {/* 3. Timeline of the Year with ScrollTimelineSpine */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16 space-y-8 border-t border-[#F4F0E7]/12">
        <BlurFadeReveal className="space-y-2">
          <ScrambleText
            text="03 · LINIMASA TAHUN"
            durationMs={550}
            className="font-mono-meta text-xs tracking-widest text-[#B99B69]"
          />
          <ScrollKineticText shiftX={16}>
            <h2 className="font-editorial text-3xl md:text-4xl font-medium">Jejak Cerita Terpilih</h2>
          </ScrollKineticText>
        </BlurFadeReveal>

        <ScrollTimelineSpine>
          <ol className="space-y-6 divide-y divide-[#F4F0E7]/12">
            {data.featured_stories.map((st, idx) => (
              <motion.li
                key={st.id}
                initial={prefersReducedMotion ? false : { opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-20px' }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
                className="relative pt-6 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute -left-[21.5px] md:-left-[29.5px] h-2 w-2 rotate-45 bg-[#171916] border border-[#B99B69]',
                    idx === 0 ? 'top-2' : 'top-8'
                  )}
                />
                <div className="space-y-1">
                  <p className="font-mono-meta text-xs text-[#B99B69]">{formatIndonesianDate(st.story_date)}</p>
                  <h3 className="font-editorial text-2xl">{st.title}</h3>
                  {st.subtitle && <p className="text-sm text-[#A6A49B]">{st.subtitle}</p>}
                </div>
                <button
                  type="button"
                  data-cursor="Baca"
                  onClick={() => onNavigate(`/calendar?date=${st.story_date}&story=${st.slug}`)}
                  className="group min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 text-xs text-[#E7DFD0] hover:text-[#B99B69] shrink-0 transition-colors cursor-pointer"
                >
                  <span>Buka</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </button>
              </motion.li>
            ))}
          </ol>
        </ScrollTimelineSpine>
      </section>

      {/* 4. Most Memorable Moments */}
      {memorableChapter && (
        <section className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16 space-y-6 border-t border-[#F4F0E7]/12">
          <BlurFadeReveal>
            <ScrambleText
              text="04 · MOMEN PALING BERKESAN"
              durationMs={550}
              className="font-mono-meta text-xs tracking-widest text-[#B99B69]"
            />
            <h2 className="font-editorial text-3xl md:text-4xl font-medium mt-2">{memorableChapter.title}</h2>
          </BlurFadeReveal>
          <StoryBlockRenderer blocks={memorableChapter.blocks} />
        </section>
      )}

      {/* 5. Achievements */}
      {achievementsChapter && (
        <section className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16 space-y-6 border-t border-[#F4F0E7]/12">
          <BlurFadeReveal>
            <ScrambleText
              text="05 · PENCAPAIAN"
              durationMs={550}
              className="font-mono-meta text-xs tracking-widest text-[#B99B69]"
            />
            <h2 className="font-editorial text-3xl md:text-4xl font-medium mt-2">{achievementsChapter.title}</h2>
          </BlurFadeReveal>
          <StoryBlockRenderer blocks={achievementsChapter.blocks} />
        </section>
      )}

      {/* 6. Challenges and Lessons */}
      {challengesChapter && (
        <section className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16 space-y-6 border-t border-[#F4F0E7]/12">
          <BlurFadeReveal>
            <ScrambleText
              text="06 · TANTANGAN & PELAJARAN"
              durationMs={550}
              className="font-mono-meta text-xs tracking-widest text-[#B99B69]"
            />
            <h2 className="font-editorial text-3xl md:text-4xl font-medium mt-2">{challengesChapter.title}</h2>
          </BlurFadeReveal>
          <StoryBlockRenderer blocks={challengesChapter.blocks} />
        </section>
      )}

      {/* 7. Personal Letter with animated architectural quill stroke */}
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-14 sm:py-20 space-y-6 border-t border-[#F4F0E7]/12">
        <BlurFadeReveal className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <ScrambleText
              text="07 · SURAT PRIBADI"
              durationMs={550}
              className="font-mono-meta text-xs tracking-widest text-[#B99B69]"
            />
            <svg
              aria-hidden="true"
              width="68"
              height="18"
              viewBox="0 0 68 18"
              fill="none"
              className="text-[#B99B69]/70"
            >
              <motion.path
                d="M2 14 C 16 2, 28 16, 42 7 C 52 1, 60 11, 66 5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0 }}
                whileInView={{ pathLength: 1, opacity: 1 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
          </div>
          <ScrollKineticText shiftX={14}>
            <h2 className="font-editorial text-3xl md:text-5xl font-medium">Untuk Diri Sendiri</h2>
          </ScrollKineticText>
        </BlurFadeReveal>
        <BlurFadeReveal delay={0.1}>
          <TiltSpotlightCard
            maxTilt={1.5}
            spotlightColor="rgba(185, 155, 105, 0.1)"
            className="border border-[#F4F0E7]/12 bg-[#292B26]/35 p-5 sm:p-8 md:p-12 rounded-sm"
          >
            <p className="font-editorial text-lg sm:text-xl md:text-2xl leading-relaxed text-[#E7DFD0] whitespace-pre-line">
              {yr?.personal_letter}
            </p>
          </TiltSpotlightCard>
        </BlurFadeReveal>
      </section>

      {/* 8. Closing Chapter & 9. Welcome 2027 */}
      <section className="relative overflow-hidden mx-auto max-w-4xl px-4 sm:px-6 py-16 sm:py-24 text-center space-y-8 border-t border-[#F4F0E7]/12">
        <AmbientParticlesCanvas
          density={26}
          color="185, 155, 105"
          connectLines
          className="opacity-75"
        />

        <div className="relative z-10 max-w-3xl mx-auto space-y-8">
          <ChronicleDivider gold />
          <BlurFadeReveal className="space-y-3">
            <ScrambleText
              text="08 · BABAK PENUTUP"
              durationMs={550}
              className="font-mono-meta text-xs tracking-widest text-[#B99B69]"
            />
            <p className="font-editorial text-xl sm:text-2xl md:text-3xl italic text-[#E7DFD0]">{yr?.closing_note}</p>
          </BlurFadeReveal>

          <div className="pt-6 sm:pt-8 space-y-4">
            <BlurFadeReveal>
              <ScrambleText
                text="09 · MENYAMBUT 2027"
                durationMs={550}
                className="font-mono-meta text-xs tracking-[0.25em] text-[#B99B69]"
              />
            </BlurFadeReveal>
            <SplitTextReveal
              as="h2"
              mode="char"
              stagger={0.024}
              text={yr?.welcome_next_year || 'Selamat datang, 2027.'}
              className="font-editorial text-3xl sm:text-4xl md:text-6xl font-medium text-balance text-gold-shimmer"
            />
            <div className="pt-4">
              <MagneticWrapper strength={5} sheen className="rounded-sm w-full sm:w-auto">
                <button
                  type="button"
                  data-cursor="Kembali"
                  onClick={() => onNavigate('/')}
                  className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center border border-[#B99B69] text-[#B99B69] px-7 py-3 text-xs tracking-widest hover:bg-[#B99B69] hover:text-[#171916] transition-colors rounded-sm cursor-pointer"
                >
                  KEMBALI KE RINGKASAN 2026
                </button>
              </MagneticWrapper>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
