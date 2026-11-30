import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  Music2,
  SunMedium,
  X,
} from 'lucide-react';
import type { GalleryItem, StoryBlock } from '../../types/archive';
import { EditorialImage } from '../ui/EditorialImage';
import { cn } from '../../lib/utils/cn';
import { AnimatedCounter, BlurFadeReveal } from '../motion/TextChoreography';
import {
  ChronicleDivider,
  ClipReveal,
  ScrollTimelineSpine,
  TiltSpotlightCard,
} from '../motion/InteractivePrimitives';
import { useMotionSettings } from '../motion/MotionProvider';

/**
 * Strips dangerous tags/attributes from rich text HTML before rendering.
 */
export function sanitizeEditorialHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  return rawHtml
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
}

function AudioBlockCard({
  block,
  src,
  delay,
}: {
  block: Extract<StoryBlock, { block_type: 'audio' }>;
  src?: string;
  delay: number;
}) {
  const [playing, setPlaying] = useState(false);

  return (
    <BlurFadeReveal delay={delay}>
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 rounded-sm space-y-3 hover:border-[#B99B69]/45 transition-colors">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-end gap-[2.5px] h-4 shrink-0" aria-hidden="true">
              {[0, 1, 2, 3].map((bar) => (
                <span
                  key={bar}
                  style={{ animationDelay: `${bar * 0.14}s` }}
                  className={cn(
                    'w-[2.5px] rounded-xs bg-[#B99B69] transition-all duration-300',
                    playing ? 'h-4 animate-eq-bar' : 'h-1.5 opacity-60'
                  )}
                />
              ))}
            </div>
            <Music2 className="h-4 w-4 text-[#B99B69] shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium truncate text-[var(--text-primary)]">
                {block.content.title}
              </p>
              {block.content.artist && (
                <p className="text-xs text-[var(--text-muted)] truncate">{block.content.artist}</p>
              )}
            </div>
          </div>
          {block.content.duration && (
            <span className="font-mono-meta text-xs text-[var(--text-muted)] tabular-nums">
              {block.content.duration}
            </span>
          )}
        </div>
        <audio
          controls
          src={src}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          className="w-full h-9"
        />
      </div>
    </BlurFadeReveal>
  );
}

interface StoryBlockRendererProps {
  blocks: StoryBlock[];
  shareToken?: string;
}

export function StoryBlockRenderer({ blocks, shareToken }: StoryBlockRendererProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const [lightbox, setLightbox] = useState<{
    items: GalleryItem[];
    index: number;
    direction: 1 | -1;
  } | null>(null);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowLeft' && lightbox.items.length > 1) {
        setLightbox((prev) =>
          prev
            ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length, direction: -1 }
            : null
        );
      }
      if (e.key === 'ArrowRight' && lightbox.items.length > 1) {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.items.length, direction: 1 } : null
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const appendToken = (url?: string) => {
    if (!url) return url;
    if (shareToken && url.startsWith('/api/media/serve/')) {
      return `${url}?token=${encodeURIComponent(shareToken)}`;
    }
    return url;
  };

  return (
    <div className="space-y-7">
      {blocks
        .slice()
        .sort((a, b) => a.order_index - b.order_index)
        .map((block, blockIdx) => {
          const delay = Math.min(blockIdx * 0.04, 0.2);

          switch (block.block_type) {
            case 'heading': {
              const alignClass = block.config?.align === 'center' ? 'text-center' : 'text-left';
              const HeadingTag = block.content.level === 1 ? 'h2' : block.content.level === 3 ? 'h4' : 'h3';
              return (
                <BlurFadeReveal key={block.id} delay={delay} className={cn('space-y-1.5 pt-2', alignClass)}>
                  {block.content.kicker && (
                    <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">
                      {block.content.kicker}
                    </p>
                  )}
                  <HeadingTag
                    className={cn(
                      'font-editorial font-medium text-balance text-[var(--text-primary)]',
                      block.content.level === 1
                        ? 'text-3xl md:text-4xl'
                        : block.content.level === 3
                        ? 'text-xl md:text-2xl'
                        : 'text-2xl md:text-3xl'
                    )}
                  >
                    {block.content.text}
                  </HeadingTag>
                </BlurFadeReveal>
              );
            }

            case 'rich_text': {
              const clean = sanitizeEditorialHtml(block.content.html);
              return (
                <BlurFadeReveal key={block.id} delay={delay}>
                  <div
                    className={cn(
                      'editorial-prose text-[15px] md:text-base text-[var(--text-secondary)] leading-relaxed',
                      block.config?.measure === 'wide' ? 'max-w-3xl' : 'max-w-prose',
                      block.content.drop_cap &&
                        '[&>p:first-of-type]:first-letter:font-editorial [&>p:first-of-type]:first-letter:text-5xl [&>p:first-of-type]:first-letter:font-semibold [&>p:first-of-type]:first-letter:float-left [&>p:first-of-type]:first-letter:mr-3 [&>p:first-of-type]:first-letter:leading-[0.9] [&>p:first-of-type]:first-letter:text-[#B99B69]'
                    )}
                    dangerouslySetInnerHTML={{ __html: clean }}
                  />
                </BlurFadeReveal>
              );
            }

            case 'image': {
              const aspect =
                block.config?.aspect === '4:3'
                  ? 'aspect-[4/3]'
                  : block.config?.aspect === '3:4'
                  ? 'aspect-[3/4]'
                  : 'aspect-video';
              const src = appendToken(block.content.url);
              return (
                <figure key={block.id} className="space-y-2">
                  <ClipReveal delay={delay} direction="bottom">
                    <button
                      type="button"
                      data-cursor="Perbesar"
                      onClick={() =>
                        src &&
                        setLightbox({
                          items: [{ url: src, caption: block.content.caption, alt: block.content.alt }],
                          index: 0,
                          direction: 1,
                        })
                      }
                      className="block w-full text-left cursor-zoom-in group"
                      aria-label={block.content.alt || 'Perbesar gambar'}
                    >
                      <EditorialImage
                        src={src}
                        alt={block.content.alt || 'Gambar cerita'}
                        title={block.content.caption}
                        aspectClass={aspect}
                        revealStyle="curtain"
                        className="rounded-sm border border-[var(--border-hairline)]"
                        imgClassName="transition-transform duration-600 group-hover:scale-[1.03]"
                      />
                    </button>
                  </ClipReveal>
                  {block.content.caption && (
                    <figcaption className="font-editorial text-xs italic text-[var(--text-muted)]">
                      {block.content.caption}
                    </figcaption>
                  )}
                </figure>
              );
            }

            case 'gallery': {
              const cols =
                block.config?.layout === 'grid-3'
                  ? 'grid-cols-1 sm:grid-cols-3'
                  : 'grid-cols-1 sm:grid-cols-2';
              const items = block.content.items.map((it) => ({
                ...it,
                url: appendToken(it.url) || '',
              }));
              return (
                <BlurFadeReveal key={block.id} delay={delay}>
                  <figure className="space-y-2.5">
                    <div className={cn('grid gap-3', cols)}>
                      {items.map((item, idx) => (
                        <motion.button
                          key={`${block.id}-img-${idx}`}
                          type="button"
                          data-cursor="Perbesar"
                          whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                          onClick={() => setLightbox({ items, index: idx, direction: 1 })}
                          className="group text-left cursor-zoom-in space-y-1.5"
                        >
                          <EditorialImage
                            src={item.url}
                            alt={item.alt || item.caption || `Foto galeri ${idx + 1}`}
                            title={item.caption}
                            aspectClass="aspect-[4/3]"
                            revealStyle="aperture"
                            className="rounded-sm border border-[var(--border-hairline)] group-hover:border-[#B99B69]/55 transition-colors"
                            imgClassName="transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                          {item.caption && (
                            <span className="block text-xs text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors">
                              {item.caption}
                            </span>
                          )}
                        </motion.button>
                      ))}
                    </div>
                    {block.content.caption && (
                      <figcaption className="font-editorial text-xs italic text-[var(--text-muted)]">
                        {block.content.caption}
                      </figcaption>
                    )}
                  </figure>
                </BlurFadeReveal>
              );
            }

            case 'video': {
              const src = appendToken(block.content.url);
              return (
                <BlurFadeReveal key={block.id} delay={delay}>
                  <figure className="space-y-2">
                    <div className="overflow-hidden rounded-sm border border-[var(--border-hairline)] bg-[#171916]">
                      <video
                        src={src}
                        poster={appendToken(block.content.poster)}
                        controls={block.config?.controls !== false}
                        autoPlay={Boolean(block.config?.autoplay)}
                        muted={Boolean(block.config?.autoplay)}
                        playsInline
                        className="w-full max-h-[460px] object-contain"
                      />
                    </div>
                    {block.content.caption && (
                      <figcaption className="font-editorial text-xs italic text-[var(--text-muted)]">
                        {block.content.caption}
                      </figcaption>
                    )}
                  </figure>
                </BlurFadeReveal>
              );
            }

            case 'quote': {
              return (
                <BlurFadeReveal key={block.id} delay={delay}>
                  <blockquote className="py-4 px-4 md:px-8 text-center space-y-4">
                    <ChronicleDivider gold />
                    <p className="font-editorial text-2xl md:text-3xl italic leading-snug text-[var(--text-primary)] text-balance">
                      “{block.content.text}”
                    </p>
                    {block.content.attribution && (
                      <footer className="font-mono-meta text-xs tracking-wider text-[#B99B69]">
                        — {block.content.attribution}
                      </footer>
                    )}
                    <ChronicleDivider gold />
                  </blockquote>
                </BlurFadeReveal>
              );
            }

            case 'timeline': {
              return (
                <BlurFadeReveal key={block.id} delay={delay}>
                  <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 md:p-6 rounded-sm space-y-4">
                    {block.content.title && (
                      <h4 className="font-editorial text-xl font-medium text-[var(--text-primary)]">
                        {block.content.title}
                      </h4>
                    )}
                    <ScrollTimelineSpine>
                      <ol className="space-y-5">
                        {block.content.items.map((item, idx) => (
                          <motion.li
                            key={item.id}
                            initial={prefersReducedMotion ? false : { opacity: 0, x: -10 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true, margin: '-20px' }}
                            transition={{ duration: 0.38, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                            className="relative grid grid-cols-1 sm:grid-cols-[72px_1fr] gap-1 sm:gap-4 items-baseline"
                          >
                            <span
                              aria-hidden="true"
                              className="absolute -left-[21.5px] md:-left-[29.5px] top-1.5 h-2.5 w-2.5 rotate-45 border border-[#B99B69] bg-[var(--bg-elevated)]"
                            />
                            <span className="font-mono-meta text-xs text-[#B99B69] tabular-nums">{item.time}</span>
                            <div className="space-y-1">
                              <p className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</p>
                              {item.description && (
                                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.description}</p>
                              )}
                            </div>
                          </motion.li>
                        ))}
                      </ol>
                    </ScrollTimelineSpine>
                  </div>
                </BlurFadeReveal>
              );
            }

            case 'divider': {
              return (
                <ChronicleDivider
                  key={block.id}
                  label={block.content.label}
                  gold={block.config?.style === 'gold'}
                />
              );
            }

            case 'highlight': {
              const styleMap = {
                gold: 'border-[#B99B69]/40 bg-[#B99B69]/10 text-[var(--text-primary)]',
                ivory: 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 text-[var(--text-primary)]',
                charcoal: 'border-[#292B26] bg-[#171916] text-[#F4F0E7]',
              };
              return (
                <BlurFadeReveal key={block.id} delay={delay}>
                  <TiltSpotlightCard
                    maxTilt={2.2}
                    borderGlow
                    className={cn('border p-5 md:p-6 rounded-sm space-y-2', styleMap[block.content.accent_style || 'gold'])}
                  >
                    <h4 className="font-editorial text-xl font-semibold">{block.content.title}</h4>
                    <p className="text-sm opacity-90 leading-relaxed">{block.content.description}</p>
                  </TiltSpotlightCard>
                </BlurFadeReveal>
              );
            }

            case 'statistics': {
              const cols =
                block.config?.columns === 4
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : block.config?.columns === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-3';
              return (
                <BlurFadeReveal key={block.id} delay={delay} className="space-y-3">
                  {block.content.title && (
                    <p className="font-mono-meta text-xs tracking-wider text-[var(--text-muted)]">
                      {block.content.title}
                    </p>
                  )}
                  <div className={cn('grid gap-4 border-t border-b border-[var(--border-hairline)] py-5', cols)}>
                    {block.content.items.map((stat) => {
                      const numericVal = /^\d+$/.test(String(stat.value).trim())
                        ? Number(String(stat.value).trim())
                        : null;
                      return (
                        <div key={stat.id} className="space-y-1">
                          <p className="font-editorial text-3xl font-medium tabular-nums text-[var(--text-primary)]">
                            {numericVal !== null ? <AnimatedCounter value={numericVal} /> : stat.value}
                            {stat.unit && (
                              <span className="ml-1.5 font-sans text-xs font-normal text-[var(--text-muted)]">
                                {stat.unit}
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">{stat.label}</p>
                        </div>
                      );
                    })}
                  </div>
                </BlurFadeReveal>
              );
            }

            case 'audio': {
              return (
                <AudioBlockCard
                  key={block.id}
                  block={block}
                  src={appendToken(block.content.url)}
                  delay={delay}
                />
              );
            }

            case 'location': {
              return (
                <BlurFadeReveal key={block.id} delay={delay}>
                  <div className="group flex flex-wrap items-center gap-x-4 gap-y-1 py-3 border-t border-b border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                      <MapPin className="h-3.5 w-3.5 text-[#B99B69] transition-transform duration-300 group-hover:-translate-y-0.5" />
                      {block.content.place_name}
                    </span>
                    {block.content.region && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{block.content.region}</span>
                      </>
                    )}
                    {block.content.coordinates && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-meta inline-flex items-center gap-1 text-[var(--text-muted)]">
                          <Compass className="h-3 w-3 transition-transform duration-500 group-hover:rotate-45" />
                          {block.content.coordinates}
                        </span>
                      </>
                    )}
                    {block.content.note && <span className="w-full text-[var(--text-muted)] mt-1">{block.content.note}</span>}
                  </div>
                </BlurFadeReveal>
              );
            }

            case 'mood': {
              return (
                <BlurFadeReveal key={block.id} delay={delay}>
                  <div className="group flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                      <SunMedium className="h-3.5 w-3.5 text-[#B99B69] transition-transform duration-500 group-hover:rotate-45" />
                      Suasana: {block.content.mood}
                    </span>
                    {block.content.energy && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Energi: {block.content.energy}</span>
                      </>
                    )}
                    {block.content.weather && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Cuaca: {block.content.weather}</span>
                      </>
                    )}
                    {block.content.note && <span className="text-[var(--text-muted)]">— {block.content.note}</span>}
                  </div>
                </BlurFadeReveal>
              );
            }

            case 'spacer': {
              const h = block.config?.size === 'lg' ? 'h-12' : block.config?.size === 'sm' ? 'h-4' : 'h-8';
              return <div key={block.id} className={h} aria-hidden="true" />;
            }

            default:
              return null;
          }
        })}

      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="true"
            aria-label="Penampil gambar penuh"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#171916]/95 p-4 md:p-8"
            onClick={() => setLightbox(null)}
          >
            {lightbox.items.length > 1 && (
              <span className="absolute top-6 left-6 font-mono-meta text-xs tracking-widest text-[#B99B69] tabular-nums">
                {lightbox.index + 1} / {lightbox.items.length}
              </span>
            )}

            <button
              type="button"
              aria-label="Tutup lightbox"
              onClick={() => setLightbox(null)}
              className="absolute top-4 right-4 z-20 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-sm bg-[#171916]/75 border border-[#F4F0E7]/20 text-[#F4F0E7] hover:text-[#B99B69] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {lightbox.items.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Gambar sebelumnya"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightbox((prev) =>
                      prev
                        ? {
                            ...prev,
                            index: (prev.index - 1 + prev.items.length) % prev.items.length,
                            direction: -1,
                          }
                        : null
                    );
                  }}
                  className="absolute left-3 sm:left-4 bottom-5 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 z-20 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-sm bg-[#171916]/75 border border-[#F4F0E7]/20 text-[#F4F0E7] hover:text-[#B99B69] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  aria-label="Gambar berikutnya"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightbox((prev) =>
                      prev
                        ? { ...prev, index: (prev.index + 1) % prev.items.length, direction: 1 }
                        : null
                    );
                  }}
                  className="absolute right-3 sm:right-4 bottom-5 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 z-20 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-sm bg-[#171916]/75 border border-[#F4F0E7]/20 text-[#F4F0E7] hover:text-[#B99B69] transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}

            <AnimatePresence mode="wait" custom={lightbox.direction}>
              <motion.div
                key={lightbox.items[lightbox.index]?.url}
                custom={lightbox.direction}
                initial={
                  prefersReducedMotion
                    ? false
                    : {
                        opacity: 0,
                        x: lightbox.direction * 38,
                        scale: 0.96,
                        clipPath: 'inset(6% 6% 6% 6%)',
                      }
                }
                animate={{
                  opacity: 1,
                  x: 0,
                  scale: 1,
                  clipPath: 'inset(0% 0% 0% 0%)',
                }}
                exit={
                  prefersReducedMotion
                    ? undefined
                    : {
                        opacity: 0,
                        x: -lightbox.direction * 32,
                        scale: 0.97,
                      }
                }
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-5xl max-h-[82dvh] flex flex-col items-center gap-3 pb-12 sm:pb-0"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={lightbox.items[lightbox.index]?.url}
                  alt={lightbox.items[lightbox.index]?.alt || 'Foto arsip'}
                  referrerPolicy="no-referrer"
                  className="max-h-[70dvh] w-auto max-w-full object-contain rounded-sm border border-[#B99B69]/25 shadow-2xl"
                />
                {lightbox.items[lightbox.index]?.caption && (
                  <p className="font-editorial text-sm sm:text-base italic text-[#E7DFD0] text-center px-2">
                    {lightbox.items[lightbox.index]?.caption}
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
