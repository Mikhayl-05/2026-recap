import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import { useMotionSettings } from './MotionProvider';

interface ClickPulse {
  id: number;
  x: number;
  y: number;
}

export function EditorialCursor() {
  const { prefersReducedMotion, isFinePointer } = useMotionSettings();
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [interactiveKind, setInteractiveKind] = useState<'default' | 'pointer' | 'text' | 'zoom'>('default');
  const [label, setLabel] = useState<string | null>(null);
  const [pulses, setPulses] = useState<ClickPulse[]>([]);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // 3-tier physics for trailing depth: crisp dot -> primary ring -> soft echo halo
  const dotX = useSpring(mouseX, { stiffness: 950, damping: 42, mass: 0.18 });
  const dotY = useSpring(mouseY, { stiffness: 950, damping: 42, mass: 0.18 });

  const ringX = useSpring(mouseX, { stiffness: 360, damping: 28, mass: 0.48 });
  const ringY = useSpring(mouseY, { stiffness: 360, damping: 28, mass: 0.48 });

  const echoX = useSpring(mouseX, { stiffness: 150, damping: 22, mass: 0.85 });
  const echoY = useSpring(mouseY, { stiffness: 150, damping: 22, mass: 0.85 });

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
        const cursorText = cursorEl.getAttribute('data-cursor');
        setInteractiveKind(cursorText === 'Perbesar' ? 'zoom' : 'pointer');
        setLabel(cursorText);
        return;
      }

      const clickable = target.closest('a, button, [role="button"], label[for], input[type="checkbox"]');
      if (clickable) {
        setInteractiveKind('pointer');
        setLabel(null);
        return;
      }

      setInteractiveKind('default');
      setLabel(null);
    };

    const handleDown = (e: MouseEvent) => {
      setPressed(true);
      const id = Date.now() + Math.random();
      setPulses((prev) => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setPulses((prev) => prev.filter((p) => p.id !== id));
      }, 480);
    };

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

  const ringSize = label ? 68 : interactiveKind === 'pointer' ? 44 : 28;
  const ringOpacity = interactiveKind === 'text' ? 0.16 : 0.78;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90] overflow-hidden">
      {/* Ambient cursor spotlight glow */}
      <motion.div
        style={{
          x: echoX,
          y: echoY,
          translateX: '-50%',
          translateY: '-50%',
          background:
            'radial-gradient(circle, rgba(185, 155, 105, 0.085) 0%, rgba(185, 155, 105, 0.025) 45%, transparent 72%)',
        }}
        className="fixed top-0 left-0 h-[340px] w-[340px] rounded-full"
      />

      {/* Trailing subtle echo ring */}
      <motion.div
        style={{
          x: echoX,
          y: echoY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          width: label ? 82 : interactiveKind === 'pointer' ? 54 : 38,
          height: label ? 82 : interactiveKind === 'pointer' ? 54 : 38,
          opacity: interactiveKind === 'text' ? 0.06 : 0.24,
        }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-0 left-0 rounded-full border border-[#B99B69]/50"
      />

      {/* Primary smooth spring follower ring + contextual label */}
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
          scale: pressed ? 0.84 : 1,
          opacity: ringOpacity,
          backgroundColor: label ? 'rgba(23, 25, 22, 0.78)' : 'rgba(185, 155, 105, 0.06)',
        }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-0 left-0 rounded-full border border-[#B99B69] flex items-center justify-center shadow-[0_0_24px_rgba(185,155,105,0.18)]"
      >
        <AnimatePresence>
          {label && (
            <motion.span
              key={label}
              initial={{ opacity: 0, scale: 0.75 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.75 }}
              transition={{ duration: 0.14 }}
              className="font-mono-meta text-[9px] font-semibold uppercase tracking-[0.16em] text-[#F4F0E7]"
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
            scale: pressed ? 1.7 : interactiveKind === 'pointer' ? 0.55 : 1,
          }}
          transition={{ duration: 0.12 }}
          className="fixed top-0 left-0 h-1.5 w-1.5 rounded-full bg-[#B99B69]"
        />
      )}

      {/* Click ripple rings */}
      <AnimatePresence>
        {pulses.map((p) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0.65, scale: 0.25 }}
            animate={{ opacity: 0, scale: 1.85 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            style={{
              left: p.x,
              top: p.y,
              translateX: '-50%',
              translateY: '-50%',
            }}
            className="fixed h-10 w-10 rounded-full border border-[#B99B69]"
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
