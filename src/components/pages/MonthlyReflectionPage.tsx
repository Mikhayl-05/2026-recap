import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import type { MonthlyReflection, Story } from '../../types/archive';
import { formatIndonesianDate, MONTH_NAMES_ID } from '../../lib/calendar/calendar2026';
import { EditorialImage } from '../ui/EditorialImage';
import { StoryBlockRenderer } from '../stories/StoryBlockRenderer';
import { Button } from '../ui/primitives';
import { BlurFadeReveal, SplitTextReveal } from '../motion/TextChoreography';
import { ChronicleDivider, ClipReveal, TiltSpotlightCard } from '../motion/InteractivePrimitives';
import { useMotionSettings } from '../motion/MotionProvider';

interface MonthlyReflectionPageProps {
  month: number;
  onNavigate: (path: string) => void;
}

export function MonthlyReflectionPage({ month, onNavigate }: MonthlyReflectionPageProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const safeMonth = Math.min(12, Math.max(1, month));
  const [reflection, setReflection] = useState<MonthlyReflection | null>(null);
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/public/reflections/${safeMonth}`)
      .then((r) => r.json())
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

  return (
    <div className="mx-auto max-w-4xl px-6 py-12 space-y-12">
      {/* Month Navigator */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <button
          type="button"
          onClick={() => onNavigate(`/calendar?month=${safeMonth}`)}
          className="group inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          <span>Kembali ke Kalender {MONTH_NAMES_ID[safeMonth - 1]}</span>
        </button>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={safeMonth <= 1}
            onClick={() => onNavigate(`/reflections/${safeMonth - 1}`)}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Bulan Lalu</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={safeMonth >= 12}
            onClick={() => onNavigate(`/reflections/${safeMonth + 1}`)}
          >
            <span>Bulan Berikut</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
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
                REFLEKSI BULANAN · {MONTH_NAMES_ID[safeMonth - 1].toUpperCase()} 2026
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
            <ClipReveal immediate delay={0.14} className="rounded-sm border border-[var(--border-hairline)]">
              <EditorialImage
                src={reflection.cover_image_url}
                alt={reflection.title}
                title={reflection.title}
                aspectClass="aspect-[16/9]"
              />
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
              .map((sec) => (
                <section
                  key={sec.id}
                  className="pt-8 border-t border-[var(--border-hairline)] space-y-5 max-w-prose mx-auto"
                >
                  <BlurFadeReveal>
                    <h2 className="font-editorial text-2xl md:text-3xl font-medium">{sec.title}</h2>
                  </BlurFadeReveal>
                  <StoryBlockRenderer blocks={sec.blocks} />
                </section>
              ))}
          </div>
        </article>
      ) : (
        /* Graceful Empty State when a month has no reflection yet */
        <BlurFadeReveal immediate>
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-12 md:p-16 text-center space-y-5 rounded-sm">
            <BookOpen className="h-9 w-9 mx-auto text-[#B99B69]" strokeWidth={1.25} />
            <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">
              {MONTH_NAMES_ID[safeMonth - 1].toUpperCase()} 2026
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
          </div>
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
                  className="h-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] rounded-sm hover:border-[#B99B69] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(`/calendar?month=${safeMonth}&date=${st.story_date}&story=${st.slug}`)}
                    className="w-full h-full p-4 text-left space-y-1 cursor-pointer"
                  >
                    <p className="font-mono-meta text-xs text-[#B99B69]">
                      {formatIndonesianDate(st.story_date)}
                    </p>
                    <p className="font-editorial text-xl font-medium">{st.title}</p>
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
