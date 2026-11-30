import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionSettings } from './MotionProvider';

interface PageTransitionShellProps {
  routeKey: string;
  children: React.ReactNode;
}

function getChapterDescriptor(routeKey: string): { code: string; label: string } {
  if (routeKey === '/') {
    return { code: '00 · PROLOG', label: 'RINGKASAN 2026' };
  }
  if (routeKey.startsWith('/calendar')) {
    return { code: '01 · KALENDER', label: '365 HARI · 2026' };
  }
  if (routeKey.startsWith('/reflections/')) {
    const m = Number(routeKey.slice('/reflections/'.length)) || 1;
    return { code: `BAB ${String(m).padStart(2, '0')}`, label: 'REFLEKSI BULANAN' };
  }
  if (routeKey === '/the-year') {
    return { code: '03 · EPILOG', label: 'THE YEAR I LIVED' };
  }
  if (routeKey.startsWith('/admin')) {
    return { code: 'STUDIO', label: 'RUANG KREATOR' };
  }
  if (routeKey.startsWith('/s/')) {
    return { code: 'ARSIP', label: 'CERITA TERPILIH' };
  }
  return { code: '2026', label: 'THE YEAR I LIVED' };
}

export function PageTransitionShell({ routeKey, children }: PageTransitionShellProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const initialRouteRef = useRef(routeKey);
  const [hasNavigated, setHasNavigated] = useState(false);

  useEffect(() => {
    if (routeKey !== initialRouteRef.current) {
      setHasNavigated(true);
    }
  }, [routeKey]);

  if (prefersReducedMotion) {
    return <div key={routeKey}>{children}</div>;
  }

  const shouldShowCurtain = hasNavigated || routeKey !== initialRouteRef.current;
  const chapter = getChapterDescriptor(routeKey);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={routeKey}
        initial={{ opacity: 0, y: 14, scale: 0.992 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.994 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="relative"
      >
        {/* Editorial Shutter Curtain with Gold Edge Hairline & Chapter Kicker on Route Navigation */}
        {shouldShowCurtain && (
          <motion.div
            aria-hidden="true"
            initial={{ y: '0%', opacity: 1 }}
            animate={{ y: '-104%', opacity: 1 }}
            transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1], delay: 0.04 }}
            className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#171916] text-[#F4F0E7] border-b-2 border-[#B99B69] shadow-[0_18px_48px_rgba(23,25,22,0.45)] will-change-transform"
          >
            <motion.div
              initial={{ opacity: 0.95, y: 4 }}
              animate={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="text-center space-y-1.5 px-6"
            >
              <p className="font-mono-meta text-[11px] tracking-[0.28em] text-[#B99B69]">
                {chapter.code}
              </p>
              <p className="font-editorial text-2xl sm:text-3xl tracking-wide text-[#F4F0E7]">
                {chapter.label}
              </p>
            </motion.div>
          </motion.div>
        )}

        {/* Top Brass Sweep Hairline */}
        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 0.95 }}
          animate={{ scaleX: 1, opacity: 0 }}
          transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
          style={{ originX: 0 }}
          className="pointer-events-none fixed top-0 left-0 right-0 z-50 h-[2px] bg-[#B99B69]"
        />
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
