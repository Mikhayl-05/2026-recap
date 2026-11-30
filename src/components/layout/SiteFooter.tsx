import { AnimatePresence, motion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { useArchiveSession } from '../../hooks/useArchiveSession';
import { ChronicleDivider } from '../motion/InteractivePrimitives';

interface SiteFooterProps {
  onNavigate: (path: string) => void;
  footerNote?: string;
}

const MARQUEE_PHRASE =
  'THE YEAR I LIVED · 2026 · A YEAR OF BECOMING · 365 HARI · DUA BELAS BABAK · SATU KISAH · ';

export function SiteFooter({ onNavigate, footerNote }: SiteFooterProps) {
  const { theme, toggleTheme } = useArchiveSession();

  return (
    <footer className="bg-[var(--bg-canvas)]">
      {/* Subtle archival ticker strip */}
      <div className="border-t border-[var(--border-hairline)] overflow-hidden py-3 select-none">
        <div className="animate-marquee-editorial font-mono-meta text-[11px] tracking-[0.26em] text-[var(--text-muted)] whitespace-nowrap">
          <span>{MARQUEE_PHRASE.repeat(3)}</span>
          <span aria-hidden="true">{MARQUEE_PHRASE.repeat(3)}</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 pb-12 pt-4 space-y-8">
        <ChronicleDivider gold />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-1.5">
            <p className="font-editorial text-xl font-medium text-[var(--text-primary)]">
              THE YEAR I LIVED · 2026
            </p>
            <p className="text-xs text-[var(--text-muted)] max-w-md">
              {footerNote || 'A year of becoming. 365 days. Countless moments. One story.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[var(--text-secondary)]">
            <button
              type="button"
              onClick={() => onNavigate('/intro')}
              className="hover:text-[var(--text-primary)] hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              Putar Intro
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/calendar')}
              className="hover:text-[var(--text-primary)] hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              Kalender 2026
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/the-year')}
              className="hover:text-[var(--text-primary)] hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              Refleksi Tahunan
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="hover:text-[var(--text-primary)] hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              Studio Kreator
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
              className="inline-flex items-center gap-2 border border-[var(--border-hairline)] px-3 py-1.5 rounded-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface)] active:scale-95 transition-all cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                {theme === 'dark' ? (
                  <motion.span
                    key="sun"
                    initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 45, scale: 0.8 }}
                    transition={{ duration: 0.18 }}
                    className="inline-flex"
                  >
                    <Sun className="h-3.5 w-3.5 text-[#B99B69]" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="moon"
                    initial={{ opacity: 0, rotate: 45, scale: 0.8 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: -45, scale: 0.8 }}
                    transition={{ duration: 0.18 }}
                    className="inline-flex"
                  >
                    <Moon className="h-3.5 w-3.5" />
                  </motion.span>
                )}
              </AnimatePresence>
              <span>{theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
