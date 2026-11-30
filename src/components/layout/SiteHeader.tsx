import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { cn } from '../../lib/utils/cn';
import { MagneticWrapper } from '../motion/InteractivePrimitives';

interface SiteHeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  siteTitle?: string;
}

const NAV_ITEMS = [
  { label: 'Ringkasan', path: '/' },
  { label: 'Kalender', path: '/calendar' },
  { label: 'Refleksi', path: '/reflections/1' },
  { label: 'Akhir Tahun', path: '/the-year' },
  { label: 'Studio', path: '/admin' },
];

export function SiteHeader({ currentPath, onNavigate, siteTitle = 'THE YEAR I LIVED' }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    if (path.startsWith('/reflections')) return currentPath.startsWith('/reflections');
    if (path === '/admin') return currentPath.startsWith('/admin');
    return currentPath === path;
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-md transition-shadow duration-300',
        scrolled && 'shadow-[0_4px_24px_-12px_rgba(23,25,22,0.18)]'
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="font-editorial text-xl font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-opacity hover:opacity-80"
        >
          {siteTitle}
        </a>

        {/* Zone 2: 5 concise single-line text nav links with shared layoutId underline */}
        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.path);
                }}
                className={cn(
                  'relative text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-1',
                  active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#B99B69]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <MagneticWrapper strength={4} sheen className="hidden sm:inline-block rounded-sm">
            <button
              type="button"
              onClick={() => onNavigate('/calendar')}
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium bg-[#171916] text-[#F4F0E7] dark:bg-[#F4F0E7] dark:text-[#171916] hover:opacity-90 transition-opacity rounded-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              Buka Kalender
            </button>
          </MagneticWrapper>

          <button
            type="button"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden p-2 text-[var(--text-primary)] cursor-pointer transition-transform active:scale-95"
          >
            <AnimatePresence mode="wait" initial={false}>
              {mobileOpen ? (
                <motion.span
                  key="close"
                  initial={{ opacity: 0, rotate: -45 }}
                  animate={{ opacity: 1, rotate: 0 }}
                  exit={{ opacity: 0, rotate: 45 }}
                  transition={{ duration: 0.16 }}
                  className="block"
                >
                  <X className="h-5 w-5" />
                </motion.span>
              ) : (
                <motion.span
                  key="open"
                  initial={{ opacity: 0, rotate: 45 }}
                  animate={{ opacity: 1, rotate: 0 }}
                  exit={{ opacity: 0, rotate: -45 }}
                  transition={{ duration: 0.16 }}
                  className="block"
                >
                  <Menu className="h-5 w-5" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Navigasi seluler"
            className="md:hidden overflow-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-6"
          >
            <div className="py-4 flex flex-col gap-3">
              {NAV_ITEMS.map((item, idx) => (
                <motion.a
                  key={item.path}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04, duration: 0.22 }}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigate(item.path);
                  }}
                  className={cn(
                    'py-2 text-sm font-medium border-b border-[var(--border-hairline)]/50',
                    isActive(item.path) ? 'text-[#B99B69]' : 'text-[var(--text-primary)]'
                  )}
                >
                  {item.label}
                </motion.a>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
