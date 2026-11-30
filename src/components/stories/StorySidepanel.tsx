import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from 'motion/react';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Moon, Sun, X } from 'lucide-react';
import type { Story } from '../../types/archive';
import { formatIndonesianDate } from '../../lib/calendar/calendar2026';
import { EditorialImage } from '../ui/EditorialImage';
import { StoryBlockRenderer } from './StoryBlockRenderer';
import { cn } from '../../lib/utils/cn';
import { useMotionSettings } from '../motion/MotionProvider';
import { ClipReveal, TiltSpotlightCard } from '../motion/InteractivePrimitives';
import { ScrambleText, SplitTextReveal } from '../motion/TextChoreography';

interface StorySidepanelProps {
  open: boolean;
  selectedDate: string | null;
  storiesForDate: Story[];
  activeStory: Story | null;
  allPublicStories: Story[];
  onSelectStory: (story: Story) => void;
  onClose: () => void;
}

export function StorySidepanel(props: StorySidepanelProps) {
  return (
    <AnimatePresence>
      {props.open && <StorySidepanelDialog {...props} />}
    </AnimatePresence>
  );
}

function StorySidepanelDialog({
  selectedDate,
  storiesForDate,
  activeStory,
  allPublicStories,
  onSelectStory,
  onClose,
}: StorySidepanelProps) {
  const { prefersReducedMotion, setScrollLocked } = useMotionSettings();
  const [darkReading, setDarkReading] = useState(true);
  const [readPct, setReadPct] = useState(0);
  const asideRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    container: asideRef,
  });
  const readingScaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    setReadPct(Math.round(v * 100));
  });

  useEffect(() => {
    if (asideRef.current) {
      asideRef.current.scrollTop = 0;
    }
    setReadPct(0);
  }, [activeStory?.id, selectedDate]);

  useEffect(() => {
    setScrollLocked(true);
    return () => setScrollLocked(false);
  }, [setScrollLocked]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeIdx = activeStory ? allPublicStories.findIndex((s) => s.id === activeStory.id) : -1;
  const prevStory = activeIdx > 0 ? allPublicStories[activeIdx - 1] : null;
  const nextStory = activeIdx >= 0 && activeIdx < allPublicStories.length - 1 ? allPublicStories[activeIdx + 1] : null;
  const relatedStories = activeStory
    ? allPublicStories
        .filter(
          (s) =>
            s.id !== activeStory.id &&
            (s.category_id === activeStory.category_id || s.story_date.slice(0, 7) === activeStory.story_date.slice(0, 7))
        )
        .slice(0, 3)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Panel cerita dokumenter">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#171916]/65 backdrop-blur-[2px]"
      />

      {/* Slide-in Panel */}
      <motion.aside
        ref={asideRef}
        initial={prefersReducedMotion ? { opacity: 0 } : { x: '100%', opacity: 0.7 }}
        animate={{ x: 0, opacity: 1 }}
        exit={prefersReducedMotion ? { opacity: 0 } : { x: '100%', opacity: 0.7 }}
        transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          'relative z-10 w-full md:w-[54vw] lg:w-[48vw] max-w-3xl h-[100dvh] overflow-y-auto shadow-2xl border-l transition-colors duration-300',
          darkReading
            ? 'dark bg-[#171916] text-[#F4F0E7] border-[#F4F0E7]/12'
            : 'bg-[#F4F0E7] text-[#171916] border-[#171916]/12'
        )}
      >
        {/* Top sticky control bar + drawer reading progress */}
        <div
          className={cn(
            'sticky top-0 z-20 border-b backdrop-blur-md transition-colors duration-300',
            darkReading
              ? 'bg-[#171916]/90 border-[#F4F0E7]/12'
              : 'bg-[#F4F0E7]/90 border-[#171916]/12'
          )}
        >
              <div className="flex items-center justify-between gap-2 sm:gap-4 px-4 sm:px-6 py-3 sm:py-4">
                <div className="flex items-center gap-2 text-xs font-mono-meta text-[#B99B69] min-w-0 truncate">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{selectedDate ? formatIndonesianDate(selectedDate) : 'Arsip 2026'}</span>
                  {activeStory && !prefersReducedMotion && (
                    <span className="text-[10px] text-[var(--text-muted)] tabular-nums ml-1">
                      · {readPct}%
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDarkReading((d) => !d)}
                    aria-label={darkReading ? 'Baca dalam mode terang' : 'Baca dalam mode gelap'}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-sm hover:bg-[var(--bg-surface)]/50 transition-colors cursor-pointer"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {darkReading ? (
                        <motion.span
                          key="sun"
                          initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
                          animate={{ opacity: 1, rotate: 0, scale: 1 }}
                          exit={{ opacity: 0, rotate: 45, scale: 0.8 }}
                          transition={{ duration: 0.18 }}
                          className="inline-flex"
                        >
                          <Sun className="h-4 w-4 text-[#B99B69]" />
                        </motion.span>
                      ) : (
                        <motion.span
                          key="moon"
                          initial={{ opacity: 0, rotate: 45, scale: 0.8 }}
                          animate={{ opacity: 1, rotate: 0, scale: 1 }}
                          exit={{ opacity: 0, rotate: -45, scale: 0.8 }}
                          transition={{ duration: 0.18 }}
                          className="inline-flex"
                        >
                          <Moon className="h-4 w-4" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup panel cerita"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-medium border border-[var(--border-hairline)] rounded-sm hover:bg-[var(--bg-surface)]/40 transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Tutup</span>
                  </button>
                </div>
              </div>

              {!prefersReducedMotion && (
                <motion.div
                  aria-hidden="true"
                  style={{ scaleX: readingScaleX, transformOrigin: '0% 50%' }}
                  className="h-[2px] w-full bg-[#B99B69]"
                />
              )}
            </div>

            <div className="p-4 sm:p-6 md:p-10 space-y-6 sm:space-y-8">
              {/* Multi-story selector */}
              {storiesForDate.length > 1 && (
                <div className="space-y-2 pb-5 border-b border-[var(--border-hairline)]">
                  <p className="font-mono-meta text-[11px] tracking-wider text-[var(--text-muted)]">
                    {storiesForDate.length} CERITA PADA TANGGAL INI
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {storiesForDate.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onSelectStory(st)}
                        className={cn(
                          'min-h-[44px] px-3.5 py-2 text-xs font-medium rounded-sm border transition-colors text-left cursor-pointer',
                          activeStory?.id === st.id
                            ? 'border-[#B99B69] bg-[#B99B69]/15 text-[#B99B69]'
                            : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        {st.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <AnimatePresence mode="wait">
                {activeStory ? (
                  <motion.article
                    key={activeStory.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-8"
                  >
                    <header className="space-y-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] font-mono-meta">
                        <ScrambleText text={formatIndonesianDate(activeStory.story_date)} immediate />
                        {activeStory.category_name && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#B99B69]">{activeStory.category_name}</span>
                          </>
                        )}
                        {activeStory.is_demo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>DEMO</span>
                          </>
                        )}
                      </div>

                      <motion.div
                        layoutId={!prefersReducedMotion ? `cal-story-title-${activeStory.id}` : undefined}
                        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <SplitTextReveal
                          as="h2"
                          text={activeStory.title}
                          immediate
                          className="font-editorial text-3xl md:text-4xl font-medium leading-tight text-balance"
                        />
                      </motion.div>

                      {activeStory.subtitle && (
                        <p className="text-base text-[var(--text-secondary)] leading-relaxed">
                          {activeStory.subtitle}
                        </p>
                      )}
                    </header>

                    {activeStory.cover_image_url && (
                      <motion.div
                        layoutId={!prefersReducedMotion ? `cal-story-cover-${activeStory.id}` : undefined}
                        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <ClipReveal immediate direction="bottom" className="rounded-sm border border-[var(--border-hairline)]">
                          <EditorialImage
                            src={activeStory.cover_image_url}
                            alt={activeStory.title}
                            title={activeStory.title}
                            priority
                            revealStyle="curtain"
                            aspectClass="aspect-[16/10]"
                          />
                        </ClipReveal>
                      </motion.div>
                    )}

                    <StoryBlockRenderer blocks={activeStory.blocks} />

                    {activeStory.closing_note && (
                      <div className="pt-6 border-t border-[var(--border-hairline)]">
                        <p className="font-editorial text-lg italic text-[var(--text-secondary)]">
                          {activeStory.closing_note}
                        </p>
                      </div>
                    )}

                    {relatedStories.length > 0 && (
                      <section className="pt-8 border-t border-[var(--border-hairline)] space-y-4">
                        <h3 className="font-mono-meta text-xs tracking-wider text-[var(--text-muted)]">
                          CERITA TERKAIT
                        </h3>
                        <div className="grid gap-3">
                          {relatedStories.map((rel) => (
                            <TiltSpotlightCard
                              key={rel.id}
                              cursorLabel="Baca"
                              maxTilt={2}
                              className="border border-[var(--border-hairline)] rounded-sm hover:border-[#B99B69] transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => onSelectStory(rel)}
                                className="group w-full flex items-center justify-between gap-4 p-3.5 text-left cursor-pointer"
                              >
                                <div className="min-w-0 space-y-0.5">
                                  <p className="text-sm font-medium truncate group-hover:text-[#B99B69] transition-colors">
                                    {rel.title}
                                  </p>
                                  <p className="font-mono-meta text-xs text-[var(--text-muted)]">
                                    {formatIndonesianDate(rel.story_date)}
                                  </p>
                                </div>
                                <ArrowRight className="h-4 w-4 shrink-0 text-[#B99B69] transition-transform group-hover:translate-x-1" />
                              </button>
                            </TiltSpotlightCard>
                          ))}
                        </div>
                      </section>
                    )}

                    <nav
                      aria-label="Navigasi antar cerita"
                      className="pt-6 border-t border-[var(--border-hairline)] grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
                    >
                      {prevStory ? (
                        <button
                          type="button"
                          onClick={() => onSelectStory(prevStory)}
                          className="group min-h-[52px] flex flex-col items-start gap-1 p-3.5 border border-[var(--border-hairline)] rounded-sm hover:border-[#B99B69] transition-colors text-left cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1 font-mono-meta text-[11px] text-[var(--text-muted)]">
                            <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" /> Sebelumnya
                          </span>
                          <span className="text-xs font-medium line-clamp-1">{prevStory.title}</span>
                        </button>
                      ) : (
                        <div />
                      )}

                      {nextStory ? (
                        <button
                          type="button"
                          onClick={() => onSelectStory(nextStory)}
                          className="group min-h-[52px] flex flex-col items-end gap-1 p-3.5 border border-[var(--border-hairline)] rounded-sm hover:border-[#B99B69] transition-colors text-right cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1 font-mono-meta text-[11px] text-[var(--text-muted)]">
                            Berikutnya <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                          </span>
                          <span className="text-xs font-medium line-clamp-1">{nextStory.title}</span>
                        </button>
                      ) : (
                        <div />
                      )}
                    </nav>
                  </motion.article>
                ) : (
                  <motion.div
                    key="empty-date"
                    initial={prefersReducedMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="py-16 text-center space-y-4"
                  >
                    <BookOpen className="h-8 w-8 mx-auto text-[#B99B69]/70" strokeWidth={1.25} />
                    <h3 className="font-editorial text-2xl font-medium">Belum ada cerita pada tanggal ini</h3>
                    <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
                      Tanggal {selectedDate ? formatIndonesianDate(selectedDate) : ''} belum memiliki catatan publik. Pemilik dapat menambahkan cerita melalui Studio Kreator.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
      </motion.aside>
    </div>
  );
}
