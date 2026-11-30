import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { cn } from '../../lib/utils/cn';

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

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    if (path.startsWith('/reflections')) return currentPath.startsWith('/reflections');
    if (path === '/admin') return currentPath.startsWith('/admin');
    return currentPath === path;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="font-editorial text-xl font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
        >
          {siteTitle}
        </a>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.path}
              href={item.path}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.path);
              }}
              className={cn(
                'text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b',
                isActive(item.path)
                  ? 'text-[var(--text-primary)] border-[#B99B69]'
                  : 'text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)]'
              )}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 Primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/calendar')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-medium bg-[#171916] text-[#F4F0E7] dark:bg-[#F4F0E7] dark:text-[#171916] hover:opacity-90 transition-opacity rounded-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            Buka Kalender
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden p-2 text-[var(--text-primary)] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Navigasi seluler"
          className="md:hidden border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-6 py-4 flex flex-col gap-3"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.path}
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
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
