import React from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Calendar,
  FilePlus2,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Settings,
} from 'lucide-react';
import { useArchiveSession } from '../../hooks/useArchiveSession';
import { useMotionSettings } from '../motion/MotionProvider';
import { ScrambleText } from '../motion/TextChoreography';
import { cn } from '../../lib/utils/cn';

interface AdminShellProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}

const ADMIN_LINKS = [
  { label: 'Dasbor', path: '/admin', icon: LayoutDashboard },
  { label: 'Buat Cerita', path: '/admin/stories/new', icon: FilePlus2 },
  { label: 'Kalender', path: '/admin/calendar', icon: Calendar },
  { label: 'Refleksi', path: '/admin/reflections', icon: BookOpen },
  { label: 'Pustaka Media', path: '/admin/media', icon: ImageIcon },
  { label: 'Pengaturan & Backup', path: '/admin/settings', icon: Settings },
];

export function AdminShell({ currentPath, onNavigate, children }: AdminShellProps) {
  const { authStatus, logout } = useArchiveSession();
  const { prefersReducedMotion } = useMotionSettings();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
        <aside className="lg:w-60 shrink-0 space-y-5 lg:space-y-6">
          <div className="border-b border-[var(--border-hairline)] pb-4 space-y-1">
            <ScrambleText
              text="CREATOR STUDIO"
              immediate
              durationMs={450}
              className="font-mono-meta text-[11px] tracking-widest text-[#B99B69]"
            />
            <p className="font-editorial text-2xl font-medium">Ruang Pemilik</p>
            {authStatus?.profile?.email && (
              <p className="text-xs text-[var(--text-muted)] truncate">{authStatus.profile.email}</p>
            )}
          </div>

          <nav aria-label="Menu Studio Kreator" className="flex lg:flex-col gap-1 overflow-x-auto no-scrollbar pb-2 lg:pb-0">
            {ADMIN_LINKS.map((item, idx) => {
              const Icon = item.icon;
              const active =
                item.path === '/admin'
                  ? currentPath === '/admin'
                  : currentPath.startsWith(item.path);
              return (
                <motion.button
                  key={item.path}
                  type="button"
                  initial={prefersReducedMotion ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.28, delay: idx * 0.035 }}
                  onClick={() => onNavigate(item.path)}
                  className={cn(
                    'group relative flex items-center gap-2.5 min-h-[44px] lg:min-h-0 px-3 py-2 text-xs font-medium rounded-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer text-left',
                    active
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/70'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-nav-active"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-[#B99B69]/15 border border-[#B99B69]/40 rounded-sm"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4 text-[#B99B69] transition-transform duration-200 group-hover:scale-110" />
                  <span className="relative z-10 transition-transform duration-200 group-hover:translate-x-0.5">
                    {item.label}
                  </span>
                </motion.button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={async () => {
                await logout();
                onNavigate('/');
              }}
              className="group flex items-center gap-2 min-h-[44px] lg:min-h-0 text-xs text-[var(--text-muted)] hover:text-[#8B2E2E] transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
              <span>Keluar dari Studio</span>
            </button>
          </div>
        </aside>

        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
