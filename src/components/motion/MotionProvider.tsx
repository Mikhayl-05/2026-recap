import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, MotionConfig, useScroll, useSpring } from 'motion/react';

gsap.registerPlugin(ScrollTrigger);

interface MotionContextValue {
  prefersReducedMotion: boolean;
  isFinePointer: boolean;
  cursorLabel: string | null;
  setCursorLabel: (label: string | null) => void;
  setScrollLocked: (locked: boolean) => void;
  scrollToTop: () => void;
  scrollToElement: (selector: string) => void;
}

const MotionContext = createContext<MotionContextValue>({
  prefersReducedMotion: false,
  isFinePointer: false,
  cursorLabel: null,
  setCursorLabel: () => {},
  setScrollLocked: () => {},
  scrollToTop: () => {},
  scrollToElement: () => {},
});

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isFinePointer, setIsFinePointer] = useState(false);
  const [cursorLabel, setCursorLabel] = useState<string | null>(null);
  const [scrollLocked, setScrollLocked] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerMq = window.matchMedia('(pointer: fine) and (hover: hover)');
    const updateMedia = () => {
      setPrefersReducedMotion(motionMq.matches);
      setIsFinePointer(pointerMq.matches);
    };
    updateMedia();
    motionMq.addEventListener('change', updateMedia);
    pointerMq.addEventListener('change', updateMedia);
    return () => {
      motionMq.removeEventListener('change', updateMedia);
      pointerMq.removeEventListener('change', updateMedia);
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!lenisRef.current) return;
    if (scrollLocked) {
      lenisRef.current.stop();
    } else {
      lenisRef.current.start();
    }
  }, [scrollLocked]);

  const scrollToTop = useCallback(() => {
    if (lenisRef.current && !prefersReducedMotion) {
      lenisRef.current.scrollTo(0, { duration: 0.7 });
    } else {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  }, [prefersReducedMotion]);

  const scrollToElement = useCallback(
    (selector: string) => {
      const el = document.querySelector(selector);
      if (!el) return;
      if (lenisRef.current && !prefersReducedMotion) {
        lenisRef.current.scrollTo(el as HTMLElement, { offset: -120, duration: 0.9 });
      } else {
        el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    },
    [prefersReducedMotion]
  );

  return (
    <MotionConfig reducedMotion="user">
      <MotionContext.Provider
        value={{
          prefersReducedMotion,
          isFinePointer,
          cursorLabel,
          setCursorLabel,
          setScrollLocked,
          scrollToTop,
          scrollToElement,
        }}
      >
        {children}
      </MotionContext.Provider>
    </MotionConfig>
  );
}

export function useMotionSettings() {
  return useContext(MotionContext);
}

export function ScrollProgressHairline() {
  const { prefersReducedMotion } = useMotionSettings();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 h-[2px] z-50 bg-gradient-to-r from-[#9A7C4B] via-[#B99B69] to-[#E7DFD0] pointer-events-none"
    />
  );
}
