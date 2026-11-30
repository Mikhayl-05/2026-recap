import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useScroll, useTransform } from 'motion/react';
import { useMotionSettings } from './MotionProvider';
import { cn } from '../../lib/utils/cn';

interface SplitTextRevealProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
  mode?: 'word' | 'char';
  className?: string;
  delay?: number;
  immediate?: boolean;
  stagger?: number;
}

export function SplitTextReveal({
  text,
  as: Tag = 'p',
  mode = 'word',
  className,
  delay = 0,
  immediate = false,
  stagger,
}: SplitTextRevealProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const active = immediate || inView;

  const hasGoldShimmer = Boolean(className?.includes('text-gold-shimmer'));
  const outerClassName = hasGoldShimmer
    ? className?.replace(/\btext-gold-shimmer\b/g, '').trim()
    : className;

  if (prefersReducedMotion) {
    return <Tag className={className}>{text}</Tag>;
  }

  if (mode === 'char') {
    const chars = Array.from(text);
    const charStagger = stagger ?? 0.028;
    return (
      <Tag ref={ref as React.RefObject<never>} className={cn('inline-block', outerClassName)}>
        {chars.map((char, idx) => (
          <span
            key={`${char}-${idx}`}
            className="inline-block overflow-hidden align-bottom pb-[0.06em] -mb-[0.06em]"
          >
            <motion.span
              className={cn('inline-block will-change-transform', hasGoldShimmer && 'text-gold-shimmer')}
              initial={{ y: '115%', opacity: 0, filter: 'blur(5px)' }}
              animate={
                active
                  ? { y: '0%', opacity: 1, filter: 'blur(0px)' }
                  : { y: '115%', opacity: 0, filter: 'blur(5px)' }
              }
              transition={{
                duration: 0.58,
                delay: delay + idx * charStagger,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {char === ' ' ? '\u00A0' : char}
            </motion.span>
          </span>
        ))}
      </Tag>
    );
  }

  const words = text.split(' ');
  const wordStagger = stagger ?? 0.045;

  return (
    <Tag ref={ref as React.RefObject<never>} className={cn('inline-block', outerClassName)}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom pb-[0.06em] -mb-[0.06em]">
          <motion.span
            className={cn('inline-block will-change-transform', hasGoldShimmer && 'text-gold-shimmer')}
            initial={{ y: '108%', opacity: 0, filter: 'blur(4px)' }}
            animate={
              active
                ? { y: '0%', opacity: 1, filter: 'blur(0px)' }
                : { y: '108%', opacity: 0, filter: 'blur(4px)' }
            }
            transition={{
              duration: 0.65,
              delay: delay + idx * wordStagger,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
          </motion.span>
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </Tag>
  );
}

interface ScrambleTextProps {
  text: string;
  className?: string;
  immediate?: boolean;
  scrambleOnHover?: boolean;
  durationMs?: number;
}

const SCRAMBLE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·—';

export function ScrambleText({
  text,
  className,
  immediate = false,
  scrambleOnHover = true,
  durationMs = 620,
}: ScrambleTextProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-20px' });
  const active = immediate || inView;
  const [rendered, setRendered] = useState(text);
  const [triggerNonce, setTriggerNonce] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion || !active) {
      setRendered(text);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const chars = Array.from(text);

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const lockedCount = Math.floor(progress * chars.length);

      const next = chars
        .map((ch, idx) => {
          if (ch === ' ' || ch === '·' || ch === '—') return ch;
          if (idx < lockedCount) return ch;
          const randIdx = Math.floor(Math.random() * SCRAMBLE_GLYPHS.length);
          return SCRAMBLE_GLYPHS[randIdx];
        })
        .join('');

      setRendered(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setRendered(text);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [text, active, prefersReducedMotion, durationMs, triggerNonce]);

  return (
    <span
      ref={ref}
      onMouseEnter={scrambleOnHover ? () => setTriggerNonce((n) => n + 1) : undefined}
      className={cn('inline-block', className)}
    >
      {rendered}
    </span>
  );
}

interface ScrollKineticTextProps {
  children: React.ReactNode;
  className?: string;
  shiftX?: number;
}

function ScrollKineticTextMotion({ children, className, shiftX = 24 }: ScrollKineticTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const x = useTransform(scrollYProgress, [0, 1], [-shiftX, shiftX]);

  return (
    <div ref={ref} className="overflow-hidden">
      <motion.div style={{ x }} className={cn('will-change-transform', className)}>
        {children}
      </motion.div>
    </div>
  );
}

export function ScrollKineticText({ children, className, shiftX = 24 }: ScrollKineticTextProps) {
  const { prefersReducedMotion } = useMotionSettings();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <ScrollKineticTextMotion className={className} shiftX={shiftX}>
      {children}
    </ScrollKineticTextMotion>
  );
}

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  className?: string;
  durationMs?: number;
}

export function AnimatedCounter({ value, suffix = '', className, durationMs = 900 }: AnimatedCounterProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-20px' });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (prefersReducedMotion || !inView) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, inView, prefersReducedMotion, durationMs]);

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {display}
      {suffix}
    </span>
  );
}

interface BlurFadeRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
  xOffset?: number;
  immediate?: boolean;
}

export function BlurFadeReveal({
  children,
  className,
  delay = 0,
  yOffset = 18,
  xOffset = 0,
  immediate = false,
}: BlurFadeRevealProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const active = immediate || inView;

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: yOffset, x: xOffset, filter: 'blur(4px)' }}
      animate={
        active
          ? { opacity: 1, y: 0, x: 0, filter: 'blur(0px)' }
          : { opacity: 0, y: yOffset, x: xOffset, filter: 'blur(4px)' }
      }
      transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
