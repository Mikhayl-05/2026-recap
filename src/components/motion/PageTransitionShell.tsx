import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionSettings } from './MotionProvider';

interface PageTransitionShellProps {
  routeKey: string;
  children: React.ReactNode;
}

export function PageTransitionShell({ routeKey, children }: PageTransitionShellProps) {
  const { prefersReducedMotion } = useMotionSettings();

  if (prefersReducedMotion) {
    return <div key={routeKey}>{children}</div>;
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={routeKey}
        initial={{ opacity: 0, y: 12, scale: 0.994 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.996 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="relative"
      >
        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 0.9 }}
          animate={{ scaleX: 1, opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          style={{ originX: 0 }}
          className="pointer-events-none fixed top-0 left-0 right-0 z-50 h-[2px] bg-[#B99B69]"
        />
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
