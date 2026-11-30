import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../../lib/utils/cn';
import { MagneticWrapper } from '../motion/InteractivePrimitives';
import { useMotionSettings } from '../motion/MotionProvider';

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
  const { prefersReducedMotion } = useMotionSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    if (path.startsWith('/reflections')) return currentPath.startsWith('/reflections');
    if (path === '/admin') return currentPath.startsWith('/admin');
    return currentPath === path;
  };

  return (
    <motion.header
      initial={prefersReducedMotion ? false : { y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        'sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-md transition-all duration-300',
        scrolled && 'shadow-[0_6px_28px_-14px_rgba(23,25,22,0.22)]'
      )}
    >
      <div
        className={cn(
          'mx-auto flex max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 transition-all duration-300',
          scrolled ? 'py-2.5 sm:py-3' : 'py-3 sm:py-4'
        )}
      >
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="font-editorial text-lg sm:text-xl font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap min-w-0 truncate transition-opacity hover:opacity-80"
        >
          {siteTitle}
        </a>

        {/* Zone 2: 5 concise single-line text nav links with magnetic response & shared layoutId indicators */}
        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            const hovered = hoveredPath === item.path;
            return (
              <MagneticWrapper key={item.path} strength={3} className="rounded-sm">
                <a
                  href={item.path}
                  onMouseEnter={() => setHoveredPath(item.path)}
                  onMouseLeave={() => setHoveredPath(null)}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.path);
                  }}
                  className={cn(
                    'relative inline-block px-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors',
                    active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {hovered && !prefersReducedMotion && (
                    <motion.span
                      layoutId="nav-hover-bg"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 bg-[var(--bg-surface)]/70 rounded-sm -z-10"
                    />
                  )}
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute bottom-0 left-2 right-2 h-[1.5px] bg-[#B99B69]"
                    />
                  )}
                </a>
              </MagneticWrapper>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA + animated SVG hamburger toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <MagneticWrapper strength={4} sheen className="hidden sm:inline-block rounded-sm">
            <button
              type="button"
              data-cursor="Buka"
              onClick={() => onNavigate('/calendar')}
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium bg-[#171916] text-[#F4F0E7] dark:bg-[#F4F0E7] dark:text-[#171916] hover:opacity-90 transition-opacity rounded-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              Buka Kalender
            </button>
          </MagneticWrapper>

          <button
            type="button"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -mr-2 text-[var(--text-primary)] cursor-pointer transition-transform active:scale-95 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99B69]"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="overflow-visible">
              <motion.line
                x1="3"
                x2="17"
                y1="10"
                y2="10"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                initial={false}
                animate={mobileOpen ? { y: 0, rotate: 45 } : { y: -4, rotate: 0 }}
                style={{ transformOrigin: '10px 10px' }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              />
              <motion.line
                x1="3"
                x2="17"
                y1="10"
                y2="10"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                initial={false}
                animate={mobileOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
                style={{ transformOrigin: '10px 10px' }}
                transition={{ duration: 0.16 }}
              />
              <motion.line
                x1="3"
                x2="17"
                y1="10"
                y2="10"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                initial={false}
                animate={mobileOpen ? { y: 0, rotate: -45 } : { y: 4, rotate: 0 }}
                style={{ transformOrigin: '10px 10px' }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Navigasi seluler"
            className="md:hidden overflow-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 sm:px-6"
          >
            <div className="py-3 flex flex-col gap-1">
              {NAV_ITEMS.map((item, idx) => (
                <motion.a
                  key={item.path}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.045, duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigate(item.path);
                  }}
                  className={cn(
                    'min-h-[44px] py-2.5 text-sm font-medium border-b border-[var(--border-hairline)]/50 flex items-center justify-between',
                    isActive(item.path) ? 'text-[#B99B69]' : 'text-[var(--text-primary)]'
                  )}
                >
                  <span>{item.label}</span>
                  <span className="font-mono-meta text-[10px] text-[var(--text-muted)]">
                    0{idx + 1}
                  </span>
                </motion.a>
              ))}
              <div className="pt-3 pb-1 sm:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate('/calendar');
                  }}
                  className="w-full min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold bg-[#171916] text-[#F4F0E7] dark:bg-[#F4F0E7] dark:text-[#171916] rounded-sm cursor-pointer"
                >
                  Buka Kalender 2026
                </button>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
