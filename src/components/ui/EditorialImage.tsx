import { useEffect, useRef, useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { cn } from '../../lib/utils/cn';
import { useMotionSettings } from '../motion/MotionProvider';

interface EditorialImageProps {
  src?: string | null;
  alt: string;
  title?: string;
  className?: string;
  imgClassName?: string;
  aspectClass?: string;
  priority?: boolean;
}

export function EditorialImage({
  src,
  alt,
  title,
  className,
  imgClassName,
  aspectClass,
  priority = false,
}: EditorialImageProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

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

  return (
    <div className={cn('relative overflow-hidden bg-[#292B26]', aspectClass, className)}>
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
        className={cn(
          'h-full w-full object-cover transition-[opacity,transform,filter] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform',
          loaded
            ? 'opacity-100 scale-100 blur-0'
            : prefersReducedMotion
            ? 'opacity-0'
            : 'opacity-0 scale-[1.03] blur-[6px]',
          imgClassName
        )}
      />
    </div>
  );
}
