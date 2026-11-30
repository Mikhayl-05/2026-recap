import { useState } from 'react';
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

interface StoryBlockRendererProps {
  blocks: StoryBlock[];
  shareToken?: string;
}

export function StoryBlockRenderer({ blocks, shareToken }: StoryBlockRendererProps) {
  const [lightbox, setLightbox] = useState<{ items: GalleryItem[]; index: number } | null>(null);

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
        .map((block) => {
          switch (block.block_type) {
            case 'heading': {
              const alignClass = block.config?.align === 'center' ? 'text-center' : 'text-left';
              const HeadingTag = block.content.level === 1 ? 'h2' : block.content.level === 3 ? 'h4' : 'h3';
              return (
                <div key={block.id} className={cn('space-y-1.5 pt-2', alignClass)}>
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
                </div>
              );
            }

            case 'rich_text': {
              const clean = sanitizeEditorialHtml(block.content.html);
              return (
                <div
                  key={block.id}
                  className={cn(
                    'editorial-prose text-[15px] md:text-base text-[var(--text-secondary)] leading-relaxed',
                    block.config?.measure === 'wide' ? 'max-w-3xl' : 'max-w-prose',
                    block.content.drop_cap &&
                      '[&>p:first-of-type]:first-letter:font-editorial [&>p:first-of-type]:first-letter:text-5xl [&>p:first-of-type]:first-letter:font-semibold [&>p:first-of-type]:first-letter:float-left [&>p:first-of-type]:first-letter:mr-3 [&>p:first-of-type]:first-letter:leading-[0.9] [&>p:first-of-type]:first-letter:text-[#B99B69]'
                  )}
                  dangerouslySetInnerHTML={{ __html: clean }}
                />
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
                  <button
                    type="button"
                    onClick={() =>
                      src &&
                      setLightbox({
                        items: [{ url: src, caption: block.content.caption, alt: block.content.alt }],
                        index: 0,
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
                      className="rounded-sm border border-[var(--border-hairline)]"
                      imgClassName="transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  </button>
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
                <figure key={block.id} className="space-y-2.5">
                  <div className={cn('grid gap-3', cols)}>
                    {items.map((item, idx) => (
                      <button
                        key={`${block.id}-img-${idx}`}
                        type="button"
                        onClick={() => setLightbox({ items, index: idx })}
                        className="group text-left cursor-zoom-in space-y-1.5"
                      >
                        <EditorialImage
                          src={item.url}
                          alt={item.alt || item.caption || `Foto galeri ${idx + 1}`}
                          title={item.caption}
                          aspectClass="aspect-[4/3]"
                          className="rounded-sm border border-[var(--border-hairline)]"
                          imgClassName="transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        {item.caption && (
                          <span className="block text-xs text-[var(--text-muted)]">{item.caption}</span>
                        )}
                      </button>
                    ))}
                  </div>
                  {block.content.caption && (
                    <figcaption className="font-editorial text-xs italic text-[var(--text-muted)]">
                      {block.content.caption}
                    </figcaption>
                  )}
                </figure>
              );
            }

            case 'video': {
              const src = appendToken(block.content.url);
              return (
                <figure key={block.id} className="space-y-2">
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
              );
            }

            case 'quote': {
              return (
                <blockquote
                  key={block.id}
                  className="py-6 px-4 md:px-8 border-t border-b border-[var(--border-hairline)] text-center space-y-3"
                >
                  <p className="font-editorial text-2xl md:text-3xl italic leading-snug text-[var(--text-primary)] text-balance">
                    “{block.content.text}”
                  </p>
                  {block.content.attribution && (
                    <footer className="font-mono-meta text-xs tracking-wider text-[#B99B69]">
                      — {block.content.attribution}
                    </footer>
                  )}
                </blockquote>
              );
            }

            case 'timeline': {
              return (
                <div
                  key={block.id}
                  className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 md:p-6 rounded-sm space-y-4"
                >
                  {block.content.title && (
                    <h4 className="font-editorial text-xl font-medium text-[var(--text-primary)]">
                      {block.content.title}
                    </h4>
                  )}
                  <ol className="space-y-4 divide-y divide-[var(--border-hairline)]">
                    {block.content.items.map((item) => (
                      <li key={item.id} className="pt-4 first:pt-0 grid grid-cols-[72px_1fr] gap-4 items-baseline">
                        <span className="font-mono-meta text-xs text-[#B99B69] tabular-nums">{item.time}</span>
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</p>
                          {item.description && (
                            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.description}</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            }

            case 'divider': {
              return (
                <div key={block.id} className="py-3 flex items-center gap-4">
                  <div
                    className={cn(
                      'flex-1 h-px',
                      block.config?.style === 'gold' ? 'bg-[#B99B69]/50' : 'bg-[var(--border-hairline)]'
                    )}
                  />
                  {block.content.label && (
                    <span className="font-mono-meta text-[11px] tracking-widest text-[var(--text-muted)]">
                      {block.content.label}
                    </span>
                  )}
                  <div
                    className={cn(
                      'flex-1 h-px',
                      block.config?.style === 'gold' ? 'bg-[#B99B69]/50' : 'bg-[var(--border-hairline)]'
                    )}
                  />
                </div>
              );
            }

            case 'highlight': {
              const styleMap = {
                gold: 'border-[#B99B69]/40 bg-[#B99B69]/10 text-[var(--text-primary)]',
                ivory: 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 text-[var(--text-primary)]',
                charcoal: 'border-[#292B26] bg-[#171916] text-[#F4F0E7]',
              };
              return (
                <div
                  key={block.id}
                  className={cn('border p-5 md:p-6 rounded-sm space-y-2', styleMap[block.content.accent_style || 'gold'])}
                >
                  <h4 className="font-editorial text-xl font-semibold">{block.content.title}</h4>
                  <p className="text-sm opacity-90 leading-relaxed">{block.content.description}</p>
                </div>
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
                <div key={block.id} className="space-y-3">
                  {block.content.title && (
                    <p className="font-mono-meta text-xs tracking-wider text-[var(--text-muted)]">
                      {block.content.title}
                    </p>
                  )}
                  <div className={cn('grid gap-4 border-t border-b border-[var(--border-hairline)] py-5', cols)}>
                    {block.content.items.map((stat) => (
                      <div key={stat.id} className="space-y-1">
                        <p className="font-editorial text-3xl font-medium tabular-nums text-[var(--text-primary)]">
                          {stat.value}
                          {stat.unit && (
                            <span className="ml-1.5 font-sans text-xs font-normal text-[var(--text-muted)]">
                              {stat.unit}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">{stat.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }

            case 'audio': {
              return (
                <div
                  key={block.id}
                  className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 rounded-sm space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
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
                  <audio controls src={appendToken(block.content.url)} className="w-full h-9" />
                </div>
              );
            }

            case 'location': {
              return (
                <div
                  key={block.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 border-t border-b border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]"
                >
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                    <MapPin className="h-3.5 w-3.5 text-[#B99B69]" />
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
                        <Compass className="h-3 w-3" />
                        {block.content.coordinates}
                      </span>
                    </>
                  )}
                  {block.content.note && <span className="w-full text-[var(--text-muted)] mt-1">{block.content.note}</span>}
                </div>
              );
            }

            case 'mood': {
              return (
                <div
                  key={block.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-xs text-[var(--text-secondary)]"
                >
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                    <SunMedium className="h-3.5 w-3.5 text-[#B99B69]" />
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

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Penampil gambar penuh"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171916]/95 p-4 md:p-8"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            aria-label="Tutup lightbox"
            onClick={() => setLightbox(null)}
            className="absolute top-5 right-5 p-2.5 text-[#F4F0E7] hover:text-[#B99B69] cursor-pointer"
          >
            <X className="h-6 w-6" />
          </button>

          {lightbox.items.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Gambar sebelumnya"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightbox((prev) =>
                    prev ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length } : null
                  );
                }}
                className="absolute left-4 p-3 text-[#F4F0E7] hover:text-[#B99B69] cursor-pointer"
              >
                <ChevronLeft className="h-7 w-7" />
              </button>
              <button
                type="button"
                aria-label="Gambar berikutnya"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightbox((prev) =>
                    prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null
                  );
                }}
                className="absolute right-4 p-3 text-[#F4F0E7] hover:text-[#B99B69] cursor-pointer"
              >
                <ChevronRight className="h-7 w-7" />
              </button>
            </>
          )}

          <div className="max-w-5xl max-h-[85vh] flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <img
              src={lightbox.items[lightbox.index]?.url}
              alt={lightbox.items[lightbox.index]?.alt || 'Foto arsip'}
              referrerPolicy="no-referrer"
              className="max-h-[75vh] w-auto object-contain rounded-sm"
            />
            {lightbox.items[lightbox.index]?.caption && (
              <p className="font-editorial text-base italic text-[#E7DFD0] text-center">
                {lightbox.items[lightbox.index]?.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
