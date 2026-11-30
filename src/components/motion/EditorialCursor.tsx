import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import { useMotionSettings } from './MotionProvider';

export function EditorialCursor() {
  const { prefersReducedMotion, isFinePointer } = useMotionSettings();
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [interactiveKind, setInteractiveKind] = useState<'default' | 'pointer' | 'text'>('default');
  const [label, setLabel] = useState<string | null>(null);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const ringX = useSpring(mouseX, { stiffness: 360, damping: 28, mass: 0.5 });
  const ringY = useSpring(mouseY, { stiffness: 360, damping: 28, mass: 0.5 });

  const dotX = useSpring(mouseX, { stiffness: 900, damping: 40, mass: 0.2 });
  const dotY = useSpring(mouseY, { stiffness: 900, damping: 40, mass: 0.2 });

  useEffect(() => {
    if (prefersReducedMotion || !isFinePointer) return;

    const handleMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      if (!visible) setVisible(true);

      const target = e.target as HTMLElement | null;
      if (!target) return;

      // Never interfere with rich-text editors or form text inputs
      if (target.closest('input, textarea, select, [contenteditable="true"], .ProseMirror')) {
        setInteractiveKind('text');
        setLabel(null);
        return;
      }

      const cursorEl = target.closest('[data-cursor]') as HTMLElement | null;
      if (cursorEl) {
        setInteractiveKind('pointer');
        setLabel(cursorEl.getAttribute('data-cursor'));
        return;
      }

      const clickable = target.closest('a, button, [role="button"]');
      if (clickable) {
        setInteractiveKind('pointer');
        setLabel(null);
        return;
      }

      setInteractiveKind('default');
      setLabel(null);
    };

    const handleDown = () => setPressed(true);
    const handleUp = () => setPressed(false);
    const handleLeave = () => setVisible(false);

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mousedown', handleDown, { passive: true });
    window.addEventListener('mouseup', handleUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mouseup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [prefersReducedMotion, isFinePointer, mouseX, mouseY, visible]);

  if (prefersReducedMotion || !isFinePointer || !visible) {
    return null;
  }

  const ringSize = label ? 64 : interactiveKind === 'pointer' ? 42 : 28;
  const ringOpacity = interactiveKind === 'text' ? 0.18 : 0.72;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90] overflow-hidden">
      {/* Smooth spring follower ring + optional contextual label */}
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          width: ringSize,
          height: ringSize,
          scale: pressed ? 0.85 : 1,
          opacity: ringOpacity,
        }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-0 left-0 rounded-full border border-[#B99B69] bg-[#B99B69]/5 flex items-center justify-center"
      >
        <AnimatePresence>
          {label && (
            <motion.span
              key={label}
              initial={{ opacity: 0, scale: 0.75 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.75 }}
              transition={{ duration: 0.15 }}
              className="font-mono-meta text-[9px] font-semibold uppercase tracking-[0.16em] text-[#B99B69]"
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Crisp center reticle */}
      {interactiveKind !== 'text' && !label && (
        <motion.div
          style={{
            x: dotX,
            y: dotY,
            translateX: '-50%',
            translateY: '-50%',
          }}
          animate={{
            scale: pressed ? 1.5 : interactiveKind === 'pointer' ? 0.5 : 1,
          }}
          transition={{ duration: 0.12 }}
          className="fixed top-0 left-0 h-1.5 w-1.5 rounded-full bg-[#B99B69]"
        />
      )}
    </div>
  );
}
