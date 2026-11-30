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
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
