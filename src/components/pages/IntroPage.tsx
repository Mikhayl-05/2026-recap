import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { DEMO_IMAGES } from '../../lib/seed/demoData';
import { useMotionSettings } from '../motion/MotionProvider';
import { ChronicleOrb3D } from '../motion/ChronicleOrb3D';
import { AmbientParticlesCanvas } from '../motion/AmbientParticlesCanvas';
import { MagneticWrapper } from '../motion/InteractivePrimitives';
import { ScrambleText, SplitTextReveal } from '../motion/TextChoreography';

interface IntroPageProps {
  onEnterArchive: () => void;
}

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];

export function IntroPage({ onEnterArchive }: IntroPageProps) {
  const { prefersReducedMotion, isFinePointer } = useMotionSettings();
  const [step, setStep] = useState(() => (prefersReducedMotion ? 5 : 0));
  const [exiting, setExiting] = useState(false);
  const enteredRef = useRef(false);
  const touchStartYRef = useRef<number | null>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const bgX = useSpring(mouseX, { stiffness: 90, damping: 24 });
  const bgY = useSpring(mouseY, { stiffness: 90, damping: 24 });

  useEffect(() => {
    if (prefersReducedMotion) {
      setStep(5);
      return;
    }
    const timers = [
      window.setTimeout(() => setStep(1), 140),
      window.setTimeout(() => setStep(2), 480),
      window.setTimeout(() => setStep(3), 900),
      window.setTimeout(() => setStep(4), 1300),
      window.setTimeout(() => setStep(5), 1680),
    ];
    return () => timers.forEach(clearTimeout);
  }, [prefersReducedMotion]);

  const handleEnter = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    try {
      sessionStorage.setItem('tyil_intro_seen_2026', '1');
    } catch {
      // ignore storage errors
    }
    if (prefersReducedMotion) {
      onEnterArchive();
      return;
    }
    setExiting(true);
    window.setTimeout(() => {
      onEnterArchive();
    }, 340);
  }, [onEnterArchive, prefersReducedMotion]);

  // Allow gentle scroll-down or wheel gesture after intro settles to enter archive naturally
  useEffect(() => {
    if (step < 5) return;
    let wheelAccum = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 0) {
        wheelAccum += e.deltaY;
        if (wheelAccum > 160) {
          handleEnter();
        }
      }
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [step, handleEnter]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !isFinePointer) return;
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    mouseX.set(-nx * 18);
    mouseY.set(-ny * 14);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (step < 5 || touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    if (touchStartYRef.current - endY > 56) {
      handleEnter();
    }
    touchStartYRef.current = null;
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      animate={exiting ? { opacity: 0, scale: 1.02, filter: 'blur(6px)' } : { opacity: 1, scale: 1, filter: 'blur(0px)' }}
      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
      className="dark relative min-h-[100dvh] w-full overflow-hidden bg-[#171916] text-[#F4F0E7] flex flex-col justify-between"
    >
      {/* 1. Multi-layer Parallax Atmospheric Background */}
      <motion.div
        style={prefersReducedMotion ? undefined : { x: bgX, y: bgY }}
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 1.08 }}
        animate={{ opacity: 0.34, scale: 1.04 }}
        transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-[-24px] pointer-events-none"
      >
        <img
          src={DEMO_IMAGES.finale}
          alt="Atmosfer senja pembuka arsip 2026"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#171916]/85 via-[#171916]/55 to-[#171916]" />
      </motion.div>

      {/* Interactive Ambient Golden Dust & Constellations */}
      <AmbientParticlesCanvas density={44} connectLines interactive className="z-[1]" />

      {/* Selective 3D WebGL Brass Chronometer / Astrolabe */}
      <ChronicleOrb3D
        className="absolute inset-0 z-[2] flex items-center justify-center"
        interactive
        opacity={0.78}
      />

      {/* Architectural Crosshair Lines */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] opacity-20">
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-[#B99B69] to-transparent" />
        <div className="absolute top-1/2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#B99B69] to-transparent" />
      </div>

      {/* Soft center vignette scrim for crisp text legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3]"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(23, 25, 22, 0.74) 0%, rgba(23, 25, 22, 0.25) 38%, transparent 66%)',
        }}
      />

      {/* Top Skip Action */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-6 md:px-12 py-4 sm:py-6">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: step >= 1 ? 1 : 0 }}
          transition={{ duration: 0.7 }}
          className="font-mono-meta text-[11px] sm:text-xs tracking-[0.2em] sm:tracking-[0.22em] text-[#B99B69]"
        >
          {step >= 1 && <ScrambleText text="EDISI ARSIP 2026" immediate />}
        </motion.div>

        <MagneticWrapper strength={3}>
          <button
            type="button"
            onClick={handleEnter}
            className="min-h-[44px] inline-flex items-center text-xs font-medium tracking-wider text-[#A6A49B] hover:text-[#F4F0E7] transition-colors cursor-pointer px-3 py-2 -mr-2"
          >
            Lewati Intro
          </button>
        </MagneticWrapper>
      </header>

      {/* Center Sequential Reveal */}
      <main className="relative z-10 mx-auto w-full max-w-4xl px-4 sm:px-6 text-center space-y-5 sm:space-y-7 py-6 sm:py-10">
        {/* 2. Logo muncul dengan scramble archival */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: step >= 1 ? 1 : 0, y: step >= 1 ? 0 : 10 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="font-mono-meta text-[11px] sm:text-xs md:text-sm tracking-[0.26em] sm:tracking-[0.34em] text-[#E7DFD0]"
        >
          {step >= 1 && <ScrambleText text="THE YEAR I LIVED" immediate durationMs={720} />}
        </motion.div>

        {/* 3. Angka 2026 tampil dengan character reveal + metallic gold shimmer */}
        <div className="min-h-[4.25rem] sm:min-h-[7rem] md:min-h-[10rem] flex items-center justify-center">
          {step >= 2 && (
            <SplitTextReveal
              as="h1"
              mode="char"
              text="2026."
              immediate
              stagger={0.055}
              className="font-editorial text-[clamp(3.75rem,17vw,10.5rem)] font-normal leading-none tracking-tight tabular-nums text-gold-shimmer"
            />
          )}
        </div>

        {/* 4. Tagline muncul */}
        <div className="min-h-[2.25rem]">
          {step >= 3 && (
            <SplitTextReveal
              as="p"
              text="A year of becoming."
              immediate
              className="font-editorial text-2xl sm:text-3xl md:text-4xl italic text-[#B99B69]"
            />
          )}
        </div>

        {/* 5. Intro text muncul */}
        <motion.p
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12, filter: 'blur(4px)' }}
          animate={{
            opacity: step >= 4 ? 1 : 0,
            y: step >= 4 ? 0 : 12,
            filter: step >= 4 ? 'blur(0px)' : 'blur(4px)',
          }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="px-2 text-sm sm:text-base tracking-wide text-[#A6A49B] max-w-md mx-auto"
        >
          365 days. Countless moments. One story.
        </motion.p>

        {/* 6. Tombol masuk muncul terakhir */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: step >= 5 ? 1 : 0, y: step >= 5 ? 0 : 16 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="pt-2 sm:pt-4"
        >
          <MagneticWrapper strength={6} sheen className="rounded-sm">
            <button
              type="button"
              data-cursor="Masuk"
              onClick={handleEnter}
              className="group inline-flex items-center justify-center gap-3 min-h-[48px] border border-[#B99B69] bg-[#B99B69] text-[#171916] px-7 sm:px-8 py-3.5 sm:py-4 text-xs sm:text-sm font-semibold tracking-[0.16em] hover:bg-[#cbb081] transition-colors rounded-sm cursor-pointer"
            >
              <span>MASUK KE ARSIP</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </MagneticWrapper>
        </motion.div>
      </main>

      {/* Interactive 12-Month Horizon Strip & Scroll Indicator Footer */}
      <footer className="relative z-10 flex flex-col items-center gap-4 sm:gap-5 pb-5 sm:pb-7 px-4 sm:px-6 text-[#A6A49B]">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: step >= 5 ? 1 : 0 }}
          transition={{ duration: 0.8 }}
          className="hidden sm:flex items-center gap-3 font-mono-meta text-[10px] tracking-[0.2em]"
        >
          {MONTHS_SHORT.map((m, i) => (
            <button
              key={m}
              type="button"
              onClick={handleEnter}
              className="px-1.5 py-0.5 text-[#A6A49B]/70 hover:text-[#B99B69] hover:-translate-y-0.5 transition-all cursor-pointer"
              aria-label={`Masuk ke arsip ${m} 2026`}
            >
              {String(i + 1).padStart(2, '0')}·{m}
            </button>
          ))}
        </motion.div>

        <button
          type="button"
          onClick={handleEnter}
          className="inline-flex flex-col items-center justify-center gap-1.5 min-h-[44px] px-4 py-1.5 text-xs tracking-widest hover:text-[#F4F0E7] transition-colors cursor-pointer"
        >
          <span>GULIR ATAU MASUK</span>
          <motion.span
            animate={prefersReducedMotion ? undefined : { y: [0, 5, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
          >
            <ArrowDown className="h-4 w-4 text-[#B99B69]" />
          </motion.span>
        </button>
      </footer>
    </motion.div>
  );
}
