import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import type { MonthlyReflection, Story } from '../../types/archive';
import { formatIndonesianDate, MONTH_NAMES_ID } from '../../lib/calendar/calendar2026';
import { EditorialImage } from '../ui/EditorialImage';
import { StoryBlockRenderer } from '../stories/StoryBlockRenderer';
import { Button } from '../ui/primitives';
import { BlurFadeReveal, ScrambleText, SplitTextReveal } from '../motion/TextChoreography';
import {
  ChronicleDivider,
  ClipReveal,
  ParallaxFrame,
  TiltSpotlightCard,
} from '../motion/InteractivePrimitives';
import { useMotionSettings } from '../motion/MotionProvider';
import { cn } from '../../lib/utils/cn';
import { syncClientRouteMeta } from '../../lib/seo/ogManager';
import {
  fetchApiJsonWithFallback,
  getFallbackMonthlyReflection,
} from '../../lib/api/publicFallback';

interface MonthlyReflectionPageProps {
  month: number;
  onNavigate: (path: string) => void;
}

const MONTH_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function MonthlyReflectionPage({ month, onNavigate }: MonthlyReflectionPageProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const safeMonth = Math.min(12, Math.max(1, month));
  const [reflection, setReflection] = useState<MonthlyReflection | null>(null);
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchApiJsonWithFallback(`/api/public/reflections/${safeMonth}`, () =>
      getFallbackMonthlyReflection(safeMonth)
    )
      .then((data) => {
        if (!active) return;
        setReflection(data.reflection || null);
        setStories(data.stories || []);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [safeMonth]);

  useEffect(() => {
    syncClientRouteMeta({
      pathname: `/reflections/${safeMonth}`,
      publicReflection: reflection,
    });
  }, [safeMonth, reflection]);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 space-y-8 sm:space-y-10">
      {/* Month Navigator */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-[var(--border-hairline)] pb-4 sm:pb-5">
          <button
            type="button"
            onClick={() => onNavigate(`/calendar?month=${safeMonth}`)}
            className="group inline-flex items-center gap-2 min-h-[44px] sm:min-h-0 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
            <span>Kembali ke Kalender {MONTH_NAMES_ID[safeMonth - 1]}</span>
          </button>

          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={safeMonth <= 1}
              onClick={() => onNavigate(`/reflections/${safeMonth - 1}`)}
              className="w-full sm:w-auto"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Bulan Lalu</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={safeMonth >= 12}
              onClick={() => onNavigate(`/reflections/${safeMonth + 1}`)}
              className="w-full sm:w-auto"
            >
              <span>Bulan Berikut</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* 12-Month Quick Chapter Ribbon */}
        <nav
          aria-label="Pilih bulan refleksi"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1 border-b border-[var(--border-hairline)]"
        >
          {MONTH_SHORT_ID.map((label, idx) => {
            const mNum = idx + 1;
            const active = mNum === safeMonth;
            return (
              <button
                key={label}
                type="button"
                onClick={() => onNavigate(`/reflections/${mNum}`)}
                className={cn(
                  'relative min-h-[44px] sm:min-h-0 px-2.5 py-2 text-xs font-mono-meta whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center',
                  active ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                )}
              >
                <span>{String(mNum).padStart(2, '0')}·{label}</span>
                {active && (
                  <motion.span
                    layoutId="reflection-month-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute bottom-0 left-1 right-1 h-[2px] bg-[#B99B69]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {loading ? (
        <div className="space-y-6 animate-pulse">
          <div className="h-12 w-2/3 bg-[var(--bg-surface)] rounded-sm mx-auto" />
          <div className="h-72 bg-[var(--bg-surface)] rounded-sm" />
        </div>
      ) : reflection ? (
        <article className="space-y-12">
          <header className="space-y-5 text-center max-w-2xl mx-auto">
            <BlurFadeReveal immediate>
              <p className="font-mono-meta text-xs tracking-[0.22em] text-[#B99B69]">
                <ScrambleText
                  text={`REFLEKSI BULANAN · ${MONTH_NAMES_ID[safeMonth - 1].toUpperCase()} 2026`}
                  immediate
                />
              </p>
            </BlurFadeReveal>
            <SplitTextReveal
              as="h1"
              text={reflection.title}
              immediate
              delay={0.08}
              className="font-editorial text-4xl md:text-6xl font-medium leading-tight text-balance"
            />
            {reflection.subtitle && (
              <BlurFadeReveal immediate delay={0.2}>
                <p className="text-base text-[var(--text-secondary)] leading-relaxed">{reflection.subtitle}</p>
              </BlurFadeReveal>
            )}
          </header>

          {reflection.cover_image_url && (
            <ClipReveal immediate delay={0.14} direction="bottom" className="rounded-sm border border-[var(--border-hairline)]">
              <ParallaxFrame offsetY={20}>
                <EditorialImage
                  src={reflection.cover_image_url}
                  alt={reflection.title}
                  title={reflection.title}
                  priority
                  aspectClass="aspect-[16/9]"
                />
              </ParallaxFrame>
            </ClipReveal>
          )}

          {reflection.opening_quote && (
            <BlurFadeReveal>
              <blockquote className="py-4 px-6 text-center space-y-4">
                <ChronicleDivider gold />
                <p className="font-editorial text-2xl md:text-3xl italic text-balance">
                  “{reflection.opening_quote}”
                </p>
                {reflection.quote_attribution && (
                  <footer className="font-mono-meta text-xs text-[#B99B69]">
                    — {reflection.quote_attribution}
                  </footer>
                )}
                <ChronicleDivider gold />
              </blockquote>
            </BlurFadeReveal>
          )}

          {reflection.summary && (
            <BlurFadeReveal>
              <section className="space-y-3 max-w-prose mx-auto">
                <h2 className="font-editorial text-2xl font-medium">Ringkasan Bulan</h2>
                <p className="text-base text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                  {reflection.summary}
                </p>
              </section>
            </BlurFadeReveal>
          )}

          <div className="space-y-12">
            {reflection.sections
              .filter((s) => s.enabled)
              .sort((a, b) => a.order_index - b.order_index)
              .map((sec, idx) => (
                <section
                  key={sec.id}
                  className="pt-8 border-t border-[var(--border-hairline)] space-y-5 max-w-prose mx-auto"
                >
                  <BlurFadeReveal xOffset={idx % 2 === 0 ? -12 : 12} yOffset={12}>
                    <h2 className="font-editorial text-2xl md:text-3xl font-medium">{sec.title}</h2>
                  </BlurFadeReveal>
                  <StoryBlockRenderer blocks={sec.blocks} />
                </section>
              ))}
          </div>
        </article>
      ) : (
        <BlurFadeReveal immediate>
          <TiltSpotlightCard
            maxTilt={1.8}
            borderGlow
            className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-10 md:p-16 text-center space-y-5 rounded-sm"
          >
            <motion.div
              animate={prefersReducedMotion ? undefined : { rotate: [0, 360] }}
              transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
              className="mx-auto w-14 h-14 flex items-center justify-center"
            >
              <svg viewBox="0 0 64 64" className="h-12 w-12 text-[#B99B69]" aria-hidden="true">
                <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 4" />
                <circle cx="32" cy="32" r="20" fill="none" stroke="currentColor" strokeWidth="0.7" opacity="0.6" />
                <polygon points="32,12 36,32 32,52 28,32" fill="none" stroke="currentColor" strokeWidth="1" />
              </svg>
            </motion.div>
            <BookOpen className="h-6 w-6 mx-auto text-[#B99B69] -mt-2" strokeWidth={1.25} />
            <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">
              <ScrambleText text={`${MONTH_NAMES_ID[safeMonth - 1].toUpperCase()} 2026`} immediate />
            </p>
            <h1 className="font-editorial text-3xl md:text-4xl font-medium">
              Refleksi {MONTH_NAMES_ID[safeMonth - 1]} Belum Ditulis
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
              Halaman ini telah disiapkan untuk menampung ringkasan, pelajaran, dan rasa syukur bulan {MONTH_NAMES_ID[safeMonth - 1]}. Pemilik arsip dapat menulisnya kapan saja melalui Studio Kreator.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Button variant="outline" onClick={() => onNavigate(`/calendar?month=${safeMonth}`)}>
                Lihat Kalender {MONTH_NAMES_ID[safeMonth - 1]}
              </Button>
              <Button variant="gold" onClick={() => onNavigate('/admin/reflections')}>
                Tulis di Studio Kreator
              </Button>
            </div>
          </TiltSpotlightCard>
        </BlurFadeReveal>
      )}

      {/* Stories written in this month */}
      {stories.length > 0 && (
        <section className="pt-10 border-t border-[var(--border-hairline)] space-y-5">
          <BlurFadeReveal>
            <h2 className="font-editorial text-2xl font-medium">
              Cerita pada {MONTH_NAMES_ID[safeMonth - 1]} 2026
            </h2>
          </BlurFadeReveal>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stories.map((st, idx) => (
              <motion.div
                key={st.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-20px' }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
              >
                <TiltSpotlightCard
                  cursorLabel="Baca"
                  maxTilt={2.5}
                  borderGlow
                  className="h-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] rounded-sm hover:border-[#B99B69] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(`/calendar?month=${safeMonth}&date=${st.story_date}&story=${st.slug}`)}
                    className="group w-full h-full p-4 text-left space-y-1 cursor-pointer"
                  >
                    <p className="font-mono-meta text-xs text-[#B99B69]">
                      {formatIndonesianDate(st.story_date)}
                    </p>
                    <p className="font-editorial text-xl font-medium group-hover:text-[#B99B69] transition-colors">
                      {st.title}
                    </p>
                    {st.subtitle && <p className="text-xs text-[var(--text-muted)] line-clamp-1">{st.subtitle}</p>}
                  </button>
                </TiltSpotlightCard>
              </motion.div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
