import React, { useRef, useState } from 'react';
import { motion, useInView, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import { useMotionSettings } from './MotionProvider';
import { cn } from '../../lib/utils/cn';

interface MagneticWrapperProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  sheen?: boolean;
}

export function MagneticWrapper({
  children,
  className,
  strength = 6,
  sheen = false,
}: MagneticWrapperProps) {
  const { prefersReducedMotion, isFinePointer } = useMotionSettings();
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 24, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 320, damping: 24, mass: 0.4 });
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !isFinePointer || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    x.set(relX * strength * 2);
    y.set(relY * strength * 2);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    x.set(0);
    y.set(0);
  };

  if (prefersReducedMotion) {
    return <div className={cn('inline-block', className)}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      style={{ x: springX, y: springY }}
      whileTap={{ scale: 0.97 }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn('relative inline-block overflow-hidden', className)}
    >
      {children}
      {sheen && isFinePointer && (
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[#F4F0E7]/25 to-transparent transition-transform duration-700 ease-out',
            hovered && 'translate-x-full'
          )}
        />
      )}
    </motion.div>
  );
}

interface TiltSpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  cursorLabel?: string;
  spotlightColor?: string;
  maxTilt?: number;
  borderGlow?: boolean;
}

export function TiltSpotlightCard({
  children,
  className,
  cursorLabel,
  spotlightColor = 'rgba(185, 155, 105, 0.14)',
  maxTilt = 3.5,
  borderGlow = true,
}: TiltSpotlightCardProps) {
  const { prefersReducedMotion, isFinePointer } = useMotionSettings();
  const cardRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const springRx = useSpring(rx, { stiffness: 260, damping: 24 });
  const springRy = useSpring(ry, { stiffness: 260, damping: 24 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !isFinePointer || !cardRef.current) return;
    const el = cardRef.current;
    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      const px = ((clientX - rect.left) / rect.width) * 100;
      const py = ((clientY - rect.top) / rect.height) * 100;
      el.style.setProperty('--mx', `${px.toFixed(1)}%`);
      el.style.setProperty('--my', `${py.toFixed(1)}%`);
      el.style.setProperty('--spotlight-opacity', '1');

      const normX = (clientX - rect.left) / rect.width - 0.5;
      const normY = (clientY - rect.top) / rect.height - 0.5;
      rx.set(-normY * maxTilt * 2);
      ry.set(normX * maxTilt * 2);
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (cardRef.current) {
      cardRef.current.style.setProperty('--spotlight-opacity', '0');
    }
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      data-cursor={cursorLabel}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
      style={
        prefersReducedMotion || !isFinePointer
          ? undefined
          : {
              rotateX: springRx,
              rotateY: springRy,
              transformPerspective: 900,
              ['--mx' as string]: '50%',
              ['--my' as string]: '50%',
              ['--spotlight-opacity' as string]: '0',
            }
      }
      className={cn('relative will-change-transform', className)}
    >
      {children}
      {!prefersReducedMotion && isFinePointer && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: 'var(--spotlight-opacity, 0)',
              background: `radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), ${spotlightColor}, transparent 65%)`,
            }}
          />
          {borderGlow && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
              style={{
                opacity: 'var(--spotlight-opacity, 0)',
                padding: '1px',
                background:
                  'radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(185, 155, 105, 0.55), transparent 70%)',
                WebkitMask:
                  'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
              }}
            />
          )}
        </>
      )}
    </motion.div>
  );
}

interface ParallaxFrameProps {
  children: React.ReactNode;
  className?: string;
  offsetY?: number;
  scaleRange?: [number, number];
}

function ParallaxFrameMotion({
  children,
  className,
  offsetY = 26,
  scaleRange,
}: ParallaxFrameProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offsetY, offsetY]);
  const scale = useTransform(
    scrollYProgress,
    [0, 1],
    scaleRange ? scaleRange : [1.06, 1.06]
  );

  return (
    <div ref={ref} className={cn('overflow-hidden', className)}>
      <motion.div style={{ y, scale }} className="h-full w-full will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

export function ParallaxFrame({
  children,
  className,
  offsetY = 26,
  scaleRange,
}: ParallaxFrameProps) {
  const { prefersReducedMotion } = useMotionSettings();

  if (prefersReducedMotion) {
    return <div className={cn('overflow-hidden', className)}>{children}</div>;
  }

  return (
    <ParallaxFrameMotion className={className} offsetY={offsetY} scaleRange={scaleRange}>
      {children}
    </ParallaxFrameMotion>
  );
}

interface ClipRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
  direction?: 'center' | 'bottom' | 'left' | 'right';
}

const CLIP_INITIAL_MAP = {
  center: 'inset(6% 0% 6% 0%)',
  bottom: 'inset(100% 0% 0% 0%)',
  left: 'inset(0% 100% 0% 0%)',
  right: 'inset(0% 0% 0% 100%)',
};

export function ClipReveal({
  children,
  className,
  delay = 0,
  immediate = false,
  direction = 'center',
}: ClipRevealProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const active = immediate || inView;

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const initialClip = CLIP_INITIAL_MAP[direction];

  return (
    <motion.div
      ref={ref}
      initial={{ clipPath: initialClip, opacity: 0.4, scale: 1.03 }}
      animate={
        active
          ? { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, scale: 1 }
          : { clipPath: initialClip, opacity: 0.4, scale: 1.03 }
      }
      transition={{ duration: 0.85, delay, ease: [0.16, 1, 0.3, 1] }}
      className={cn('overflow-hidden', className)}
    >
      {children}
    </motion.div>
  );
}

interface ChronicleDividerProps {
  label?: string;
  gold?: boolean;
  className?: string;
}

export function ChronicleDivider({ label, gold = false, className }: ChronicleDividerProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-30px' });
  const lineColor = gold ? 'rgba(185, 155, 105, 0.5)' : 'var(--border-hairline)';

  return (
    <div ref={ref} className={cn('flex items-center gap-4 py-3', className)}>
      <div className="flex-1 h-px overflow-hidden">
        <motion.div
          initial={prefersReducedMotion ? false : { scaleX: 0 }}
          animate={prefersReducedMotion || inView ? { scaleX: 1 } : { scaleX: 0 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          style={{ originX: 1, backgroundColor: lineColor }}
          className="h-full w-full"
        />
      </div>

      {label ? (
        <span className="font-mono-meta text-[11px] tracking-widest text-[var(--text-muted)] shrink-0">
          {label}
        </span>
      ) : (
        <motion.svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          aria-hidden="true"
          initial={prefersReducedMotion ? false : { rotate: -45, scale: 0.5, opacity: 0 }}
          animate={
            prefersReducedMotion || inView
              ? { rotate: 0, scale: 1, opacity: 1 }
              : { rotate: -45, scale: 0.5, opacity: 0 }
          }
          transition={{ duration: 0.5, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="shrink-0 text-[#B99B69]"
        >
          <polygon points="5,0 10,5 5,10 0,5" fill="currentColor" opacity="0.85" />
        </motion.svg>
      )}

      <div className="flex-1 h-px overflow-hidden">
        <motion.div
          initial={prefersReducedMotion ? false : { scaleX: 0 }}
          animate={prefersReducedMotion || inView ? { scaleX: 1 } : { scaleX: 0 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          style={{ originX: 0, backgroundColor: lineColor }}
          className="h-full w-full"
        />
      </div>
    </div>
  );
}

interface ScrollTimelineSpineProps {
  children: React.ReactNode;
  className?: string;
}

export function ScrollTimelineSpine({ children, className }: ScrollTimelineSpineProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 80%', 'end 40%'],
  });
  const scaleY = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });

  return (
    <div ref={containerRef} className={cn('relative pl-6 md:pl-8', className)}>
      <div
        aria-hidden="true"
        className="absolute left-1.5 top-2 bottom-2 w-px bg-[var(--border-hairline)]"
      />
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          style={{ scaleY, transformOrigin: 'top' }}
          className="absolute left-1.5 top-2 bottom-2 w-px bg-gradient-to-b from-[#B99B69] via-[#d8bc88] to-[#B99B69]/40"
        />
      )}
      {children}
    </div>
  );
}
