import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { ImageIcon } from 'lucide-react';
import { cn } from '../../lib/utils/cn';
import { useMotionSettings } from '../motion/MotionProvider';

export type EditorialRevealStyle = 'fade' | 'aperture' | 'curtain';

interface EditorialImageProps {
  src?: string | null;
  alt: string;
  title?: string;
  className?: string;
  imgClassName?: string;
  aspectClass?: string;
  priority?: boolean;
  revealStyle?: EditorialRevealStyle;
}

export function EditorialImage({
  src,
  alt,
  title,
  className,
  imgClassName,
  aspectClass,
  priority = false,
  revealStyle = 'fade',
}: EditorialImageProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.12 });

  useEffect(() => {
    setFailed(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#292B26] via-[#1f211d] to-[#171916] text-[#F4F0E7] p-6 text-center',
          aspectClass,
          className
        )}
      >
        <ImageIcon className="h-6 w-6 text-[#B99B69]/70 mb-2" strokeWidth={1.25} />
        <span className="font-editorial text-base italic text-[#E7DFD0]/90 max-w-xs">
          {title || alt || 'Arsip Visual 2026'}
        </span>
      </div>
    );
  }

  const shouldReveal = loaded && (priority || isInView);

  return (
    <div ref={containerRef} className={cn('relative overflow-hidden bg-[#292B26]', aspectClass, className)}>
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        style={
          !prefersReducedMotion && revealStyle === 'aperture'
            ? {
                clipPath: shouldReveal ? 'circle(100% at 50% 50%)' : 'circle(6% at 50% 50%)',
                transition:
                  'clip-path 780ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms ease, transform 820ms cubic-bezier(0.16, 1, 0.3, 1)',
              }
            : undefined
        }
        className={cn(
          'h-full w-full object-cover will-change-transform',
          revealStyle !== 'aperture' &&
            'transition-[opacity,transform,filter] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]',
          shouldReveal || (loaded && revealStyle === 'fade')
            ? 'opacity-100 scale-100 blur-0'
            : prefersReducedMotion
            ? 'opacity-0'
            : 'opacity-0 scale-[1.04] blur-[6px]',
          imgClassName
        )}
      />

      {/* Split-Curtain Brass & Charcoal Shutter Overlay */}
      {!prefersReducedMotion && revealStyle === 'curtain' && (
        <>
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 1 }}
            animate={shouldReveal ? { scaleX: 0 } : { scaleX: 1 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'left center' }}
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-[#171916] border-r border-[#B99B69]/75 z-10"
          />
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 1 }}
            animate={shouldReveal ? { scaleX: 0 } : { scaleX: 1 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'right center' }}
            className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-[#171916] border-l border-[#B99B69]/75 z-10"
          />
        </>
      )}

      {/* Subtle Aperture Iris Gold Ring Flash */}
      {!prefersReducedMotion && revealStyle === 'aperture' && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0.65, scale: 0.3 }}
          animate={shouldReveal ? { opacity: 0, scale: 1.45 } : { opacity: 0.65, scale: 0.3 }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-0 rounded-full border border-[#B99B69]/70 z-10"
        />
      )}
    </div>
  );
}
