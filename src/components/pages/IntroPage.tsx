import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { DEMO_IMAGES } from '../../lib/seed/demoData';

interface IntroPageProps {
  onEnterArchive: () => void;
}

export function IntroPage({ onEnterArchive }: IntroPageProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setStep(1), 150),
      window.setTimeout(() => setStep(2), 550),
      window.setTimeout(() => setStep(3), 1000),
      window.setTimeout(() => setStep(4), 1450),
      window.setTimeout(() => setStep(5), 1900),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  const handleEnter = () => {
    try {
      sessionStorage.setItem('tyil_intro_seen_2026', '1');
    } catch {
      // ignore storage errors
    }
    onEnterArchive();
  };

  return (
    <div className="dark relative min-h-screen w-full overflow-hidden bg-[#171916] text-[#F4F0E7] flex flex-col justify-between">
      {/* 1. Atmospheric Background */}
      <motion.div
        initial={{ opacity: 0, scale: 1.05 }}
        animate={{ opacity: 0.42, scale: 1 }}
        transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0 pointer-events-none"
      >
        <img
          src={DEMO_IMAGES.finale}
          alt="Atmosfer senja pembuka arsip 2026"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#171916]/80 via-[#171916]/55 to-[#171916]" />
      </motion.div>

      {/* Top Skip Action */}
      <header className="relative z-10 flex items-center justify-between px-6 md:px-12 py-6">
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: step >= 1 ? 1 : 0 }}
          transition={{ duration: 0.8 }}
          className="font-mono-meta text-xs tracking-[0.22em] text-[#B99B69]"
        >
          EDISI ARSIP 2026
        </motion.span>
        <button
          type="button"
          onClick={handleEnter}
          className="text-xs font-medium tracking-wider text-[#A6A49B] hover:text-[#F4F0E7] transition-colors cursor-pointer"
        >
          Lewati Intro
        </button>
      </header>

      {/* Center Sequential Reveal */}
      <main className="relative z-10 mx-auto max-w-4xl px-6 text-center space-y-7 py-12">
        {/* 2. Logo muncul halus */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: step >= 1 ? 1 : 0, y: step >= 1 ? 0 : 10 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="font-mono-meta text-xs md:text-sm tracking-[0.32em] text-[#E7DFD0]"
        >
          THE YEAR I LIVED
        </motion.p>

        {/* 3. Angka 2026 tampil dengan text reveal */}
        <motion.h1
          initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
          animate={{
            opacity: step >= 2 ? 1 : 0,
            y: step >= 2 ? 0 : 24,
            filter: step >= 2 ? 'blur(0px)' : 'blur(6px)',
          }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="font-editorial text-7xl sm:text-8xl md:text-[10rem] font-normal leading-none tracking-tight text-[#F4F0E7] tabular-nums"
        >
          2026.
        </motion.h1>

        {/* 4. Tagline muncul */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: step >= 3 ? 1 : 0, y: step >= 3 ? 0 : 14 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="font-editorial text-2xl sm:text-3xl md:text-4xl italic text-[#B99B69]"
        >
          A year of becoming.
        </motion.p>

        {/* 5. Intro text muncul */}
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: step >= 4 ? 1 : 0, y: step >= 4 ? 0 : 12 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-sm sm:text-base tracking-wide text-[#A6A49B] max-w-md mx-auto"
        >
          365 days. Countless moments. One story.
        </motion.p>

        {/* 6. Tombol masuk muncul terakhir */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: step >= 5 ? 1 : 0, y: step >= 5 ? 0 : 16 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="pt-4"
        >
          <button
            type="button"
            onClick={handleEnter}
            className="inline-flex items-center gap-3 border border-[#B99B69] bg-[#B99B69] text-[#171916] px-8 py-4 text-xs sm:text-sm font-semibold tracking-[0.16em] hover:bg-[#cbb081] transition-colors rounded-sm cursor-pointer"
          >
            <span>MASUK KE ARSIP</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </motion.div>
      </main>

      {/* Scroll Indicator Footer */}
      <footer className="relative z-10 flex flex-col items-center gap-2 pb-8 text-[#A6A49B]">
        <button
          type="button"
          onClick={handleEnter}
          className="inline-flex flex-col items-center gap-2 text-xs tracking-widest hover:text-[#F4F0E7] transition-colors cursor-pointer"
        >
          <span>GULIR ATAU MASUK</span>
          <motion.span
            animate={{ y: [0, 5, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
          >
            <ArrowDown className="h-4 w-4 text-[#B99B69]" />
          </motion.span>
        </button>
      </footer>
    </div>
  );
}
