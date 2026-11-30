import { Moon, Sun } from 'lucide-react';
import { useArchiveSession } from '../../hooks/useArchiveSession';

interface SiteFooterProps {
  onNavigate: (path: string) => void;
  footerNote?: string;
}

export function SiteFooter({ onNavigate, footerNote }: SiteFooterProps) {
  const { theme, toggleTheme } = useArchiveSession();

  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-12 px-6">
      <div className="mx-auto max-w-7xl flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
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
            className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Putar Intro
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/calendar')}
            className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Kalender 2026
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/the-year')}
            className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Refleksi Tahunan
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Studio Kreator
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
            className="inline-flex items-center gap-2 border border-[var(--border-hairline)] px-3 py-1.5 rounded-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-[#B99B69]" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
