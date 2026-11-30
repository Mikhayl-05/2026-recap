import { useEffect, useRef, useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { cn } from '../../lib/utils/cn';

interface EditorialImageProps {
  src?: string | null;
  alt: string;
  title?: string;
  className?: string;
  imgClassName?: string;
  aspectClass?: string;
}

export function EditorialImage({
  src,
  alt,
  title,
  className,
  imgClassName,
  aspectClass,
}: EditorialImageProps) {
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
        loading="eager"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={cn(
          'h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out',
          loaded ? 'opacity-100' : 'opacity-0',
          imgClassName
        )}
      />
    </div>
  );
}
