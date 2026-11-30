import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { useMotionSettings } from './MotionProvider';
import { cn } from '../../lib/utils/cn';

interface SplitTextRevealProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
  className?: string;
  delay?: number;
  immediate?: boolean;
  stagger?: number;
}

export function SplitTextReveal({
  text,
  as: Tag = 'p',
  className,
  delay = 0,
  immediate = false,
  stagger = 0.045,
}: SplitTextRevealProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const active = immediate || inView;

  if (prefersReducedMotion) {
    return <Tag className={className}>{text}</Tag>;
  }

  const words = text.split(' ');

  return (
    <Tag ref={ref as React.RefObject<never>} className={cn('inline-block', className)}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom pb-[0.06em] -mb-[0.06em]">
          <motion.span
            className="inline-block will-change-transform"
            initial={{ y: '108%', opacity: 0, filter: 'blur(4px)' }}
            animate={
              active
                ? { y: '0%', opacity: 1, filter: 'blur(0px)' }
                : { y: '108%', opacity: 0, filter: 'blur(4px)' }
            }
            transition={{
              duration: 0.65,
              delay: delay + idx * stagger,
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
  immediate?: boolean;
}

export function BlurFadeReveal({
  children,
  className,
  delay = 0,
  yOffset = 18,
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
      initial={{ opacity: 0, y: yOffset, filter: 'blur(4px)' }}
      animate={
        active
          ? { opacity: 1, y: 0, filter: 'blur(0px)' }
          : { opacity: 0, y: yOffset, filter: 'blur(4px)' }
      }
      transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
