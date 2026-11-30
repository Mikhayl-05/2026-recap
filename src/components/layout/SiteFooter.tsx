import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Moon, Sun } from 'lucide-react';
import { useArchiveSession } from '../../hooks/useArchiveSession';
import { ChronicleDivider, MagneticWrapper } from '../motion/InteractivePrimitives';

interface SiteFooterProps {
  onNavigate: (path: string) => void;
  footerNote?: string;
}

const MARQUEE_PHRASE =
  'THE YEAR I LIVED · 2026 · A YEAR OF BECOMING · 365 HARI · DUA BELAS BABAK · SATU KISAH · ';

const CHAPTER_RIBBON =
  '01 JANUARI · 02 FEBRUARI · 03 MARET · 04 APRIL · 05 MEI · 06 JUNI · 07 JULI · 08 AGUSTUS · 09 SEPTEMBER · 10 OKTOBER · 11 NOVEMBER · 12 DESEMBER · ';

export function SiteFooter({ onNavigate, footerNote }: SiteFooterProps) {
  const { theme, toggleTheme } = useArchiveSession();

  const footerLinks = [
    { label: 'Putar Intro', path: '/intro' },
    { label: 'Kalender 2026', path: '/calendar' },
    { label: 'Refleksi Tahunan', path: '/the-year' },
    { label: 'Studio Kreator', path: '/admin' },
  ];

  return (
    <footer className="bg-[var(--bg-canvas)]">
      {/* Dual-track editorial marquee ribbons */}
      <div className="border-t border-[var(--border-hairline)] overflow-hidden py-2.5 select-none space-y-1">
        <div className="animate-marquee-editorial font-mono-meta text-[11px] tracking-[0.26em] text-[var(--text-muted)] whitespace-nowrap">
          <span>{MARQUEE_PHRASE.repeat(3)}</span>
          <span aria-hidden="true">{MARQUEE_PHRASE.repeat(3)}</span>
        </div>
        <div className="animate-marquee-reverse font-mono-meta text-[10px] tracking-[0.22em] text-[#B99B69]/75 whitespace-nowrap">
          <span>{CHAPTER_RIBBON.repeat(3)}</span>
          <span aria-hidden="true">{CHAPTER_RIBBON.repeat(3)}</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 pb-10 sm:pb-12 pt-4 space-y-6 sm:space-y-8">
        <ChronicleDivider gold />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 sm:gap-8">
          <div className="space-y-1.5">
            <p className="font-editorial text-xl font-medium text-[var(--text-primary)]">
              THE YEAR I LIVED · 2026
            </p>
            <p className="text-xs text-[var(--text-muted)] max-w-md">
              {footerNote || 'A year of becoming. 365 days. Countless moments. One story.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)] w-full md:w-auto">
            {footerLinks.map((lnk) => (
              <MagneticWrapper key={lnk.path} strength={3} className="rounded-sm">
                <button
                  type="button"
                  onClick={() => onNavigate(lnk.path)}
                  className="group inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 py-1.5 sm:py-1 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <span className="relative">
                    {lnk.label}
                    <span className="absolute left-0 right-0 bottom-0 h-px bg-[#B99B69] scale-x-0 origin-left transition-transform duration-300 group-hover:scale-x-100" />
                  </span>
                  <ArrowUpRight className="h-3 w-3 opacity-0 -translate-x-1 translate-y-0.5 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 text-[#B99B69]" />
                </button>
              </MagneticWrapper>
            ))}

            <MagneticWrapper strength={3} className="rounded-sm">
              <button
                type="button"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = e.clientX > 0 ? e.clientX : rect.left + rect.width / 2;
                  const y = e.clientY > 0 ? e.clientY : rect.top + rect.height / 2;
                  toggleTheme({ x, y });
                }}
                aria-label={theme === 'dark' ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
                className="inline-flex items-center gap-2 border border-[var(--border-hairline)] min-h-[44px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 rounded-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface)] hover:border-[#B99B69]/50 active:scale-95 transition-all cursor-pointer"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {theme === 'dark' ? (
                    <motion.span
                      key="sun"
                      initial={{ opacity: 0, rotate: -65, scale: 0.7 }}
                      animate={{ opacity: 1, rotate: 0, scale: 1 }}
                      exit={{ opacity: 0, rotate: 65, scale: 0.7 }}
                      transition={{ duration: 0.2 }}
                      className="inline-flex"
                    >
                      <Sun className="h-3.5 w-3.5 text-[#B99B69]" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="moon"
                      initial={{ opacity: 0, rotate: 65, scale: 0.7 }}
                      animate={{ opacity: 1, rotate: 0, scale: 1 }}
                      exit={{ opacity: 0, rotate: -65, scale: 0.7 }}
                      transition={{ duration: 0.2 }}
                      className="inline-flex"
                    >
                      <Moon className="h-3.5 w-3.5" />
                    </motion.span>
                  )}
                </AnimatePresence>
                <span>{theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}</span>
              </button>
            </MagneticWrapper>
          </div>
        </div>
      </div>
    </footer>
  );
}
