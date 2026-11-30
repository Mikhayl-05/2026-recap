import { useEffect, useState } from 'react';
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
    { label: 'Total Cerita', value: stats.total_stories },
    { label: 'Dipublikasikan', value: stats.published_stories },
    { label: 'Draf', value: stats.draft_stories },
    { label: 'Diarsipkan', value: stats.archived_stories },
    { label: 'Tanggal Terisi', value: stats.covered_dates },
    { label: 'Refleksi Bulanan', value: `${stats.monthly_reflections}/12` },
    { label: 'Total Media', value: stats.total_media },
  ];

  return (
    <div className="space-y-8">
      {/* Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div className="space-y-1">
          <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">IKHTISAR ARSIP 2026</p>
          <h1 className="font-editorial text-3xl md:text-4xl font-medium">Dasbor Studio Kreator</h1>
        </div>
        <Button variant="gold" onClick={() => onNavigate('/admin/stories/new')}>
          <FilePlus2 className="h-4 w-4" />
          <span>Buat Cerita Baru</span>
        </Button>
      </div>

      {/* Real Database Statistics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {statItems.map((item) => (
          <Card key={item.label} className="p-4 space-y-1">
            <p className="font-editorial text-2xl md:text-3xl font-medium tabular-nums">{item.value}</p>
            <p className="text-[11px] text-[var(--text-muted)]">{item.label}</p>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('/admin/stories/new')}
          className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 rounded-sm hover:border-[#B99B69] text-left space-y-1.5 transition-colors cursor-pointer"
        >
          <FilePlus2 className="h-4 w-4 text-[#B99B69]" />
          <p className="text-xs font-semibold">Buat Cerita</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/admin/calendar')}
          className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 rounded-sm hover:border-[#B99B69] text-left space-y-1.5 transition-colors cursor-pointer"
        >
          <CalendarPlus className="h-4 w-4 text-[#B99B69]" />
          <p className="text-xs font-semibold">Tambah Kalender Entry</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/admin/reflections')}
          className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 rounded-sm hover:border-[#B99B69] text-left space-y-1.5 transition-colors cursor-pointer"
        >
          <BookOpen className="h-4 w-4 text-[#B99B69]" />
          <p className="text-xs font-semibold">Tulis Refleksi Bulanan</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/admin/reflections?tab=yearly')}
          className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 rounded-sm hover:border-[#B99B69] text-left space-y-1.5 transition-colors cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-[#B99B69]" />
          <p className="text-xs font-semibold">Edit Refleksi Tahunan</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/admin/media')}
          className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 rounded-sm hover:border-[#B99B69] text-left space-y-1.5 transition-colors cursor-pointer"
        >
          <ImagePlus className="h-4 w-4 text-[#B99B69]" />
          <p className="text-xs font-semibold">Unggah Media</p>
        </button>
      </div>

      {/* Stories List + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-editorial text-2xl font-medium">Daftar Cerita 2026</h2>
            <Select
              aria-label="Filter status cerita"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-40"
            >
              <option value="ALL">Semua Status</option>
              <option value="PUBLISHED">Dipublikasikan</option>
              <option value="DRAFT">Draf</option>
              <option value="ARCHIVED">Diarsipkan</option>
            </Select>
          </div>

          <Card className="divide-y divide-[var(--border-hairline)]">
            {filteredStories.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Archive className="h-6 w-6 mx-auto text-[#B99B69]" />
                <p className="font-editorial text-xl">Belum ada cerita pada filter ini</p>
              </div>
            ) : (
              filteredStories.map((st) => (
                <div
                  key={st.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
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
                    <p className="font-editorial text-xl font-medium truncate">{st.title}</p>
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
                </div>
              ))
            )}
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <h2 className="font-editorial text-2xl font-medium">Aktivitas Terbaru</h2>
          <Card className="divide-y divide-[var(--border-hairline)]">
            {stats.recent_activities.length === 0 ? (
              <p className="p-6 text-xs text-[var(--text-muted)]">Belum ada log aktivitas.</p>
            ) : (
              stats.recent_activities.map((log) => (
                <div key={log.id} className="p-3.5 space-y-1">
                  <p className="text-xs text-[var(--text-primary)] leading-snug">{log.summary}</p>
                  <p className="font-mono-meta text-[10px] text-[var(--text-muted)]">
                    {log.action} · {new Date(log.created_at).toLocaleString('id-ID')}
                  </p>
                </div>
              ))
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
