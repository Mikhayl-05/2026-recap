import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  BookOpen,
  CalendarPlus,
  Edit3,
  FilePlus2,
  ImagePlus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useArchiveSession } from '../../hooks/useArchiveSession';
import type { ActivityLog, Story } from '../../types/archive';
import { formatIndonesianDate } from '../../lib/calendar/calendar2026';
import { Button, Card, Select } from '../ui/primitives';
import { AnimatedCounter, BlurFadeReveal, ScrambleText } from '../motion/TextChoreography';
import { TiltSpotlightCard } from '../motion/InteractivePrimitives';
import { useMotionSettings } from '../motion/MotionProvider';

interface DashboardStats {
  total_stories: number;
  published_stories: number;
  draft_stories: number;
  archived_stories: number;
  covered_dates: number;
  monthly_reflections: number;
  total_media: number;
  recent_activities: ActivityLog[];
}

interface AdminDashboardPageProps {
  onNavigate: (path: string) => void;
}

export function AdminDashboardPage({ onNavigate }: AdminDashboardPageProps) {
  const { apiFetch } = useArchiveSession();
  const { prefersReducedMotion } = useMotionSettings();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [stories, setStories] = useState<Story[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dashRes, storiesRes] = await Promise.all([
        apiFetch('/api/admin/dashboard'),
        apiFetch('/api/admin/stories'),
      ]);
      const dashJson = await dashRes.json();
      const storiesJson = await storiesRes.json();
      if (!dashRes.ok || !storiesRes.ok) throw new Error(dashJson.error || 'Gagal memuat dasbor');
      setStats(dashJson.stats);
      setStories(storiesJson.stories || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleDeleteStory = async (story: Story) => {
    const res = await apiFetch(`/api/admin/stories/${story.id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadData();
    }
  };

  const filteredStories = stories.filter((s) =>
    statusFilter === 'ALL' ? true : s.status === statusFilter
  );

  if (loading) {
    return <div className="h-64 bg-[var(--bg-surface)] animate-pulse rounded-sm" />;
  }

  if (error || !stats) {
    return (
      <Card className="p-6 text-sm text-[#8B2E2E] dark:text-red-400">
        {error || 'Data dasbor tidak tersedia.'}
      </Card>
    );
  }

  const statItems = [
    { label: 'Total Cerita', num: stats.total_stories, suffix: '' },
    { label: 'Dipublikasikan', num: stats.published_stories, suffix: '' },
    { label: 'Draf', num: stats.draft_stories, suffix: '' },
    { label: 'Diarsipkan', num: stats.archived_stories, suffix: '' },
    { label: 'Tanggal Terisi', num: stats.covered_dates, suffix: '' },
    { label: 'Refleksi Bulanan', num: stats.monthly_reflections, suffix: '/12' },
    { label: 'Total Media', num: stats.total_media, suffix: '' },
  ];

  const quickActions = [
    { label: 'Buat Cerita', path: '/admin/stories/new', icon: FilePlus2 },
    { label: 'Tambah Kalender Entry', path: '/admin/calendar', icon: CalendarPlus },
    { label: 'Tulis Refleksi Bulanan', path: '/admin/reflections', icon: BookOpen },
    { label: 'Edit Refleksi Tahunan', path: '/admin/reflections?tab=yearly', icon: Sparkles },
    { label: 'Unggah Media', path: '/admin/media', icon: ImagePlus },
  ];

  return (
    <div className="space-y-8">
      {/* Header & Quick Actions */}
      <BlurFadeReveal immediate>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
          <div className="space-y-1">
            <ScrambleText
              text="IKHTISAR ARSIP 2026"
              immediate
              durationMs={500}
              className="font-mono-meta text-xs tracking-widest text-[#B99B69]"
            />
            <h1 className="font-editorial text-3xl md:text-4xl font-medium">Dasbor Studio Kreator</h1>
          </div>
          <Button variant="gold" className="w-full sm:w-auto" onClick={() => onNavigate('/admin/stories/new')}>
            <FilePlus2 className="h-4 w-4" />
            <span>Buat Cerita Baru</span>
          </Button>
        </div>
      </BlurFadeReveal>

      {/* Real Database Statistics Grid with TiltSpotlightCard */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {statItems.map((item, idx) => (
          <motion.div
            key={item.label}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.04 }}
            className={idx === statItems.length - 1 ? 'col-span-2 sm:col-span-4 lg:col-span-1' : undefined}
          >
            <TiltSpotlightCard maxTilt={3} spotlightColor="rgba(185, 155, 105, 0.14)" className="h-full">
              <Card className="h-full p-4 space-y-1 hover:border-[#B99B69]/45 transition-colors">
                <p className="font-editorial text-2xl md:text-3xl font-medium tabular-nums">
                  <AnimatedCounter value={item.num} suffix={item.suffix} durationMs={750} />
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">{item.label}</p>
              </Card>
            </TiltSpotlightCard>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {quickActions.map((act, idx) => {
          const Icon = act.icon;
          return (
            <motion.button
              key={act.path}
              type="button"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={prefersReducedMotion ? undefined : { y: -2 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
              transition={{ duration: 0.25, delay: 0.1 + idx * 0.04 }}
              onClick={() => onNavigate(act.path)}
              className="group border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 rounded-sm hover:border-[#B99B69] text-left space-y-1.5 transition-colors cursor-pointer"
            >
              <Icon className="h-4 w-4 text-[#B99B69] transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" />
              <p className="text-xs font-semibold">{act.label}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Stories List + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <h2 className="font-editorial text-2xl font-medium">Daftar Cerita 2026</h2>
            <Select
              aria-label="Filter status cerita"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-44"
            >
              <option value="ALL">Semua Status</option>
              <option value="PUBLISHED">Dipublikasikan</option>
              <option value="DRAFT">Draf</option>
              <option value="ARCHIVED">Diarsipkan</option>
            </Select>
          </div>

          <Card className="divide-y divide-[var(--border-hairline)]">
            <AnimatePresence mode="popLayout">
              {filteredStories.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-10 text-center space-y-2"
                >
                  <Archive className="h-6 w-6 mx-auto text-[#B99B69]" />
                  <p className="font-editorial text-xl">Belum ada cerita pada filter ini</p>
                </motion.div>
              ) : (
                filteredStories.map((st) => (
                  <motion.div
                    layout={!prefersReducedMotion}
                    key={st.id}
                    initial={prefersReducedMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="group p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--bg-surface)]/30 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-mono-meta text-[11px] text-[var(--text-muted)]">
                        <span>{formatIndonesianDate(st.story_date)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{st.status}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#B99B69]">{st.visibility}</span>
                        {st.is_demo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>DEMO</span>
                          </>
                        )}
                      </div>
                      <p className="font-editorial text-xl font-medium truncate group-hover:text-[#B99B69] transition-colors">
                        {st.title}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onNavigate(`/admin/stories/${st.id}`)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus cerita ${st.title}`}
                        onClick={() => handleDeleteStory(st)}
                      >
                        <Trash2 className="h-4 w-4 text-[#8B2E2E]" />
                      </Button>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <h2 className="font-editorial text-2xl font-medium">Aktivitas Terbaru</h2>
          <Card className="divide-y divide-[var(--border-hairline)]">
            {stats.recent_activities.length === 0 ? (
              <p className="p-6 text-xs text-[var(--text-muted)]">Belum ada log aktivitas.</p>
            ) : (
              stats.recent_activities.map((log, idx) => (
                <motion.div
                  key={log.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
                  className="relative pl-6 pr-3.5 py-3.5 space-y-1"
                >
                  <span
                    aria-hidden="true"
                    className="absolute left-3 top-5 h-1.5 w-1.5 rotate-45 bg-[#B99B69]"
                  />
                  <p className="text-xs text-[var(--text-primary)] leading-snug">{log.summary}</p>
                  <p className="font-mono-meta text-[10px] text-[var(--text-muted)]">
                    {log.action} · {new Date(log.created_at).toLocaleString('id-ID')}
                  </p>
                </motion.div>
              ))
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
