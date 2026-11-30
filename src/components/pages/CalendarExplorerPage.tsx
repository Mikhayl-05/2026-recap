import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import type { CalendarEntry, Story, StoryCategory } from '../../types/archive';
import {
  formatDate2026,
  formatIndonesianDate,
  getEntriesForDate,
  getStoriesForDate,
  getWeeksOfMonth2026,
  MONTH_NAMES_ID,
  navigateMonth2026,
  WEEKDAY_NAMES_ID,
} from '../../lib/calendar/calendar2026';
import { StorySidepanel } from '../stories/StorySidepanel';
import { Button, Input, Select } from '../ui/primitives';
import { cn } from '../../lib/utils/cn';
import { useMotionSettings } from '../motion/MotionProvider';
import { BlurFadeReveal, ScrambleText } from '../motion/TextChoreography';
import { TiltSpotlightCard } from '../motion/InteractivePrimitives';
import { EditorialImage } from '../ui/EditorialImage';

type CalendarViewMode = 'month' | 'week' | 'agenda';

interface CalendarExplorerPageProps {
  initialMonth?: number;
  initialDate?: string | null;
  initialStorySlug?: string | null;
  onNavigate: (path: string) => void;
}

const MONTH_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function CalendarExplorerPage({
  initialMonth = 1,
  initialDate = null,
  initialStorySlug = null,
  onNavigate,
}: CalendarExplorerPageProps) {
  const { prefersReducedMotion, isFinePointer } = useMotionSettings();
  const [month, setMonth] = useState<number>(() => {
    if (initialDate && initialDate.startsWith('2026-')) {
      return Number(initialDate.slice(5, 7));
    }
    return Math.min(12, Math.max(1, initialMonth));
  });
  const [monthDirection, setMonthDirection] = useState<1 | -1>(1);
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState<string | null>(initialDate);
  const [activeStory, setActiveStory] = useState<Story | null>(null);
  const [panelOpen, setPanelOpen] = useState<boolean>(Boolean(initialDate || initialStorySlug));
  const [activeWeekIdx, setActiveWeekIdx] = useState(0);
  const [agendaHoverPreview, setAgendaHoverPreview] = useState<{
    story: Story;
    y: number;
  } | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);

  const [stories, setStories] = useState<Story[]>([]);
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [categories, setCategories] = useState<StoryCategory[]>([]);
  const [reflections, setReflections] = useState<Array<{ month: number; title: string }>>([]);
  const [loading, setLoading] = useState(true);

  const changeMonth = (targetMonth: number) => {
    setMonthDirection(targetMonth >= month ? 1 : -1);
    setMonth(targetMonth);
  };

  useEffect(() => {
    let active = true;
    fetch('/api/public/calendar')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const loadedStories: Story[] = data.stories || [];
        setStories(loadedStories);
        setEntries(data.entries || []);
        setCategories(data.categories || []);
        setReflections(data.reflections || []);
        setLoading(false);

        if (initialStorySlug) {
          const match = loadedStories.find((s) => s.slug === initialStorySlug);
          if (match) {
            setSelectedDate(match.story_date);
            setMonth(Number(match.story_date.slice(5, 7)));
            setActiveStory(match);
            setPanelOpen(true);
          }
        } else if (initialDate) {
          const dayStories = getStoriesForDate(initialDate, loadedStories, data.entries || []);
          setActiveStory(dayStories[0] || null);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialDate, initialStorySlug]);

  useEffect(() => {
    const onPop = () => {
      const params = new URLSearchParams(window.location.search);
      const m = Number(params.get('month'));
      if (m >= 1 && m <= 12) setMonth(m);
      const d = params.get('date');
      const sl = params.get('story');
      if (!d && !sl) {
        setPanelOpen(false);
        setActiveStory(null);
      } else {
        setSelectedDate(d);
        if (sl) {
          const found = stories.find((s) => s.slug === sl);
          if (found) setActiveStory(found);
        }
        setPanelOpen(true);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [stories]);

  const filteredStories = useMemo(() => {
    return stories.filter((s) => {
      if (selectedCategory !== 'all' && s.category_id !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${s.title} ${s.subtitle || ''} ${s.description || ''} ${s.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [stories, selectedCategory, searchQuery]);

  const filteredEntries = useMemo(() => {
    const allowedStoryIds = new Set(filteredStories.map((s) => s.id));
    return entries.filter((e) => {
      if (selectedCategory !== 'all' && e.category_id !== selectedCategory) {
        if (!e.story_id || !allowedStoryIds.has(e.story_id)) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const labelMatch = e.label.toLowerCase().includes(q);
        const storyMatch = e.story_id && allowedStoryIds.has(e.story_id);
        if (!labelMatch && !storyMatch) return false;
      }
      return true;
    });
  }, [entries, filteredStories, selectedCategory, searchQuery]);

  const monthStoryCounts = useMemo(() => {
    const map = new Map<number, number>();
    for (const s of filteredStories) {
      const m = Number(s.story_date.slice(5, 7));
      map.set(m, (map.get(m) || 0) + 1);
    }
    return map;
  }, [filteredStories]);

  const weeks = useMemo(() => getWeeksOfMonth2026(month), [month]);

  useEffect(() => {
    setActiveWeekIdx(0);
  }, [month]);

  const openDatePanel = (dateStr: string) => {
    const dayStories = getStoriesForDate(dateStr, filteredStories, filteredEntries);
    const nextStory = dayStories[0] || null;
    setSelectedDate(dateStr);
    setActiveStory(nextStory);
    setPanelOpen(true);
    const url = nextStory
      ? `/calendar?month=${month}&date=${dateStr}&story=${nextStory.slug}`
      : `/calendar?month=${month}&date=${dateStr}`;
    window.history.pushState({}, '', url);
  };

  const handleSelectStory = (story: Story) => {
    setActiveStory(story);
    setSelectedDate(story.story_date);
    changeMonth(Number(story.story_date.slice(5, 7)));
    window.history.pushState(
      {},
      '',
      `/calendar?month=${Number(story.story_date.slice(5, 7))}&date=${story.story_date}&story=${story.slug}`
    );
  };

  const handleClosePanel = () => {
    setPanelOpen(false);
    window.history.pushState({}, '', `/calendar?month=${month}`);
  };

  const jumpToday2026 = () => {
    const now = new Date();
    if (now.getFullYear() === 2026) {
      const m = now.getMonth() + 1;
      const d = formatDate2026(m, now.getDate());
      changeMonth(m);
      openDatePanel(d);
    } else {
      changeMonth(11);
    }
  };

  const handleGridPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !isFinePointer || !gridRef.current) return;
    const rect = gridRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    gridRef.current.style.setProperty('--grid-mx', `${px.toFixed(1)}%`);
    gridRef.current.style.setProperty('--grid-my', `${py.toFixed(1)}%`);
    gridRef.current.style.setProperty('--grid-spot', '1');
  };

  const handleGridPointerLeave = () => {
    if (gridRef.current) {
      gridRef.current.style.setProperty('--grid-spot', '0');
    }
  };

  const monthPrefix = `2026-${String(month).padStart(2, '0')}`;
  const agendaStories = filteredStories.filter((s) => s.story_date.startsWith(monthPrefix));
  const hasMonthlyReflection = reflections.some((r) => r.month === month);
  const storiesForSelectedDate = selectedDate
    ? getStoriesForDate(selectedDate, filteredStories, filteredEntries)
    : [];

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-6">
      {/* Header & Month Controls */}
      <BlurFadeReveal immediate>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[var(--border-hairline)] pb-6">
          <div className="space-y-2">
            <p className="font-mono-meta text-xs tracking-widest text-[#B99B69]">
              <ScrambleText text="PENJELAJAH KALENDER · SENIN – MINGGU · 2026" immediate />
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <AnimatePresence mode="wait" initial={false}>
                <motion.h1
                  key={`title-${month}`}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: monthDirection * 10, filter: 'blur(3px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -monthDirection * 10, filter: 'blur(3px)' }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="font-editorial text-4xl md:text-5xl font-medium"
                >
                  {MONTH_NAMES_ID[month - 1]} 2026
                </motion.h1>
              </AnimatePresence>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Bulan sebelumnya"
                  disabled={month <= 1}
                  onClick={() => changeMonth(navigateMonth2026(month, -1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Bulan berikutnya"
                  disabled={month >= 12}
                  onClick={() => changeMonth(navigateMonth2026(month, 1))}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Select
              aria-label="Lompat ke bulan 2026"
              value={String(month)}
              onChange={(e) => changeMonth(Number(e.target.value))}
              className="w-40"
            >
              {MONTH_NAMES_ID.map((name, i) => (
                <option key={name} value={i + 1}>
                  {String(i + 1).padStart(2, '0')} · {name}
                </option>
              ))}
            </Select>

            <Button variant="outline" size="default" onClick={jumpToday2026}>
              Hari Ini
            </Button>

            <Button variant="gold" size="default" onClick={() => onNavigate(`/reflections/${month}`)}>
              <BookOpen className="h-4 w-4" />
              <span>{hasMonthlyReflection ? 'Refleksi Bulan Ini' : 'Ruang Refleksi'}</span>
            </Button>
          </div>
        </div>
      </BlurFadeReveal>

      {/* Interactive 12-Month Quick-Jump Timeline Ribbon */}
      <nav
        aria-label="Navigasi cepat 12 bulan 2026"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[var(--border-hairline)]"
      >
        {MONTH_SHORT_ID.map((label, idx) => {
          const mNum = idx + 1;
          const active = month === mNum;
          const count = monthStoryCounts.get(mNum) || 0;
          return (
            <button
              key={label}
              type="button"
              onClick={() => changeMonth(mNum)}
              className={cn(
                'relative px-3 py-2 text-xs font-mono-meta whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5',
                active ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )}
            >
              <span>{label}</span>
              {count > 0 && (
                <span className={cn('text-[10px] tabular-nums', active ? 'text-[#B99B69]' : 'opacity-70')}>
                  ({count})
                </span>
              )}
              {active && (
                <motion.span
                  layoutId="cal-month-ribbon-active"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute bottom-0 left-1 right-1 h-[2px] bg-[#B99B69]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Filter & View Switcher Toolbar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <Input
              aria-label="Cari cerita atau penanda"
              placeholder="Cari judul cerita, tag, atau momen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            aria-label="Filter kategori"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-48"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </Select>
        </div>

        {/* View Mode Segmented Buttons with shared layoutId indicator */}
        <div className="inline-flex items-center gap-1 p-1 border border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 rounded-sm self-start">
          {(
            [
              { id: 'month', label: 'Bulanan' },
              { id: 'week', label: 'Mingguan' },
              { id: 'agenda', label: 'Agenda' },
            ] as const
          ).map((mode) => {
            const active = viewMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={cn(
                  'relative px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer',
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="calendar-view-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-[var(--bg-canvas)] rounded-sm shadow-xs"
                  />
                )}
                <span className="relative z-10">{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="h-[520px] bg-[var(--bg-surface)] animate-pulse rounded-sm" />
      ) : (
        <AnimatePresence mode="wait">
          {/* MONTH VIEW (Monday - Sunday) with Pointer Spotlight Grid */}
          {viewMode === 'month' && (
            <motion.div
              ref={gridRef}
              key={`month-grid-${month}`}
              onMouseMove={handleGridPointerMove}
              onMouseLeave={handleGridPointerLeave}
              initial={prefersReducedMotion ? false : { opacity: 0, x: monthDirection * 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, x: -monthDirection * 20 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative border border-[var(--border-hairline)] bg-[var(--bg-elevated)] rounded-sm overflow-hidden"
            >
              {!prefersReducedMotion && isFinePointer && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                  style={{
                    opacity: 'var(--grid-spot, 0)',
                    background:
                      'radial-gradient(360px circle at var(--grid-mx, 50%) var(--grid-my, 50%), rgba(185, 155, 105, 0.085), transparent 65%)',
                  }}
                />
              )}

              <div className="relative z-10 grid grid-cols-7 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/50">
                {WEEKDAY_NAMES_ID.map((dayName) => (
                  <div
                    key={dayName}
                    className="py-3 px-2 text-center font-mono-meta text-xs tracking-wider text-[var(--text-muted)]"
                  >
                    {dayName}
                  </div>
                ))}
              </div>

              <div className="relative z-10 divide-y divide-[var(--border-hairline)]">
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-cols-7 divide-x divide-[var(--border-hairline)]">
                    {week.map((cell, cIdx) => {
                      if (!cell.date || !cell.dayNumber) {
                        return (
                          <div
                            key={`empty-${wIdx}-${cIdx}`}
                            className="min-h-[96px] md:min-h-[124px] bg-[var(--bg-surface)]/25"
                          />
                        );
                      }

                      const dayEntries = getEntriesForDate(cell.date, filteredEntries);
                      const dayStories = getStoriesForDate(cell.date, filteredStories, filteredEntries);
                      const isSelected = selectedDate === cell.date;
                      const hasSpan = dayEntries.some((e) => e.entry_type !== 'SINGLE_DAY');
                      const hasContent = dayEntries.length > 0 || dayStories.length > 0;

                      return (
                        <motion.button
                          key={cell.date}
                          type="button"
                          data-cursor={hasContent ? 'Baca' : undefined}
                          whileHover={prefersReducedMotion ? undefined : { backgroundColor: 'rgba(185, 155, 105, 0.09)' }}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                          onClick={() => openDatePanel(cell.date!)}
                          aria-label={formatIndonesianDate(cell.date)}
                          className={cn(
                            'group min-h-[96px] md:min-h-[124px] p-2 md:p-2.5 text-left flex flex-col justify-between transition-colors duration-150 cursor-pointer relative',
                            isSelected && 'bg-[#B99B69]/12 ring-1 ring-inset ring-[#B99B69]',
                            hasSpan && !isSelected && 'bg-[#B99B69]/6'
                          )}
                        >
                          <div className="flex items-center justify-between gap-1 w-full">
                            <span
                              className={cn(
                                'font-mono-meta text-xs md:text-sm tabular-nums transition-all duration-200',
                                dayStories.length > 0
                                  ? 'font-semibold text-[var(--text-primary)] group-hover:text-[#B99B69] group-hover:translate-x-0.5'
                                  : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                              )}
                            >
                              {cell.dayNumber}
                            </span>
                            {dayStories.length > 1 && (
                              <span className="font-mono-meta text-[10px] text-[#B99B69] tabular-nums">
                                {dayStories.length} cerita
                              </span>
                            )}
                          </div>

                          <div className="space-y-1 w-full mt-1">
                            {dayEntries.slice(0, 2).map((entry) => {
                              const isStart = entry.start_date === cell.date;
                              const isEnd = entry.end_date === cell.date;
                              const isRange = entry.entry_type !== 'SINGLE_DAY';
                              return (
                                <div
                                  key={entry.id}
                                  style={{ backgroundColor: `${entry.indicator_color}24`, borderColor: entry.indicator_color }}
                                  className={cn(
                                    'text-[10px] md:text-[11px] leading-tight px-1.5 py-0.5 truncate border-t border-b transition-transform duration-200 group-hover:translate-x-0.5',
                                    isRange && !isStart && '-ml-2.5 pl-2.5',
                                    isRange && !isEnd && '-mr-2.5 pr-2.5',
                                    (!isRange || isStart) && 'rounded-l-xs',
                                    (!isRange || isEnd) && 'rounded-r-xs'
                                  )}
                                >
                                  {isStart || !isRange || cell.weekdayIndex === 0 ? entry.label : '···'}
                                </div>
                              );
                            })}

                            {dayEntries.length === 0 && dayStories.length > 0 && (
                              <div className="text-[11px] text-[var(--text-primary)] font-medium line-clamp-2 leading-snug group-hover:text-[#B99B69] transition-colors">
                                {dayStories[0].title}
                              </div>
                            )}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* WEEK VIEW */}
          {viewMode === 'week' && (
            <motion.div
              key={`week-grid-${month}-${activeWeekIdx}`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <p className="font-mono-meta text-xs text-[var(--text-muted)]">
                  Pekan {activeWeekIdx + 1} dari {weeks.length} · {MONTH_NAMES_ID[month - 1]} 2026
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={activeWeekIdx <= 0}
                    onClick={() => setActiveWeekIdx((i) => Math.max(0, i - 1))}
                  >
                    Pekan Sebelumnya
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={activeWeekIdx >= weeks.length - 1}
                    onClick={() => setActiveWeekIdx((i) => Math.min(weeks.length - 1, i + 1))}
                  >
                    Pekan Berikutnya
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
                {weeks[activeWeekIdx]?.map((cell, idx) => {
                  const dayStories = cell.date
                    ? getStoriesForDate(cell.date, filteredStories, filteredEntries)
                    : [];
                  const dayEntries = cell.date ? getEntriesForDate(cell.date, filteredEntries) : [];
                  return (
                    <motion.div
                      key={`wk-${idx}`}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, delay: idx * 0.035 }}
                    >
                      <TiltSpotlightCard
                        maxTilt={3}
                        borderGlow
                        className="h-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 rounded-sm min-h-[220px] flex flex-col justify-between space-y-4 hover:border-[#B99B69]/50 transition-colors"
                      >
                        <div className="space-y-1">
                          <p className="font-mono-meta text-xs text-[var(--text-muted)]">
                            {WEEKDAY_NAMES_ID[idx]}
                          </p>
                          <p className="font-editorial text-2xl font-medium tabular-nums">
                            {cell.dayNumber ?? '—'}
                          </p>
                        </div>

                        {cell.date ? (
                          <div className="space-y-2 flex-1">
                            {dayEntries.map((e) => (
                              <p
                                key={e.id}
                                style={{ color: e.indicator_color }}
                                className="text-xs font-medium"
                              >
                                {e.label}
                              </p>
                            ))}
                            {dayStories.map((st) => (
                              <button
                                key={st.id}
                                type="button"
                                data-cursor="Baca"
                                onClick={() => {
                                  setSelectedDate(cell.date);
                                  setActiveStory(st);
                                  setPanelOpen(true);
                                }}
                                className="block w-full text-left text-xs p-2 border border-[var(--border-hairline)] rounded-sm hover:border-[#B99B69] hover:bg-[#B99B69]/8 transition-colors cursor-pointer"
                              >
                                {st.title}
                              </button>
                            ))}
                            {dayStories.length === 0 && dayEntries.length === 0 && (
                              <button
                                type="button"
                                onClick={() => openDatePanel(cell.date!)}
                                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                              >
                                Buka tanggal
                              </button>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-[var(--text-muted)]">Di luar bulan ini</p>
                        )}
                      </TiltSpotlightCard>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* AGENDA VIEW with Floating Cover Image Preview on Desktop */}
          {viewMode === 'agenda' && (
            <motion.div
              key={`agenda-${month}`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onMouseLeave={() => setAgendaHoverPreview(null)}
              className="relative border border-[var(--border-hairline)] bg-[var(--bg-elevated)] rounded-sm divide-y divide-[var(--border-hairline)]"
            >
              {agendaStories.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <CalendarIcon className="h-7 w-7 mx-auto text-[#B99B69]" strokeWidth={1.25} />
                  <p className="font-editorial text-2xl">Belum ada agenda cerita pada {MONTH_NAMES_ID[month - 1]} 2026</p>
                  <p className="text-sm text-[var(--text-muted)]">
                    Coba pilih bulan lain atau sesuaikan filter pencarian Anda.
                  </p>
                </div>
              ) : (
                agendaStories.map((st, idx) => (
                  <motion.button
                    key={st.id}
                    type="button"
                    data-cursor="Baca"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.045 }}
                    onMouseEnter={(e) => {
                      if (!isFinePointer || prefersReducedMotion || !st.cover_image_url) {
                        setAgendaHoverPreview(null);
                        return;
                      }
                      const parentRect = e.currentTarget.parentElement?.getBoundingClientRect();
                      const rowRect = e.currentTarget.getBoundingClientRect();
                      const offsetY = parentRect ? rowRect.top - parentRect.top : 0;
                      setAgendaHoverPreview({ story: st, y: offsetY });
                    }}
                    onClick={() => {
                      setSelectedDate(st.story_date);
                      setActiveStory(st);
                      setPanelOpen(true);
                    }}
                    className="group w-full p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 text-left hover:bg-[var(--bg-surface)]/55 transition-colors cursor-pointer"
                  >
                    <div className="space-y-1 transition-transform duration-200 group-hover:translate-x-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono-meta text-xs text-[var(--text-muted)]">
                        <span>{formatIndonesianDate(st.story_date)}</span>
                        {st.category_name && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#B99B69]">{st.category_name}</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-editorial text-2xl font-medium group-hover:text-[#B99B69] transition-colors">
                        {st.title}
                      </h3>
                      {st.subtitle && <p className="text-sm text-[var(--text-secondary)]">{st.subtitle}</p>}
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B99B69] shrink-0 transition-transform group-hover:translate-x-1.5">
                      <span>Baca Cerita</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </motion.button>
                ))
              )}

              {/* Floating desktop thumbnail preview */}
              <AnimatePresence>
                {agendaHoverPreview && agendaHoverPreview.story.cover_image_url && isFinePointer && !prefersReducedMotion && (
                  <motion.div
                    key={agendaHoverPreview.story.id}
                    aria-hidden="true"
                    initial={{ opacity: 0, scale: 0.92, y: agendaHoverPreview.y - 12 }}
                    animate={{ opacity: 1, scale: 1, y: agendaHoverPreview.y - 20 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="hidden lg:block pointer-events-none absolute right-28 top-0 z-20 w-56 border border-[#B99B69]/50 bg-[#171916] p-1.5 rounded-sm shadow-2xl"
                  >
                    <EditorialImage
                      src={agendaHoverPreview.story.cover_image_url}
                      alt={agendaHoverPreview.story.title}
                      aspectClass="aspect-[16/10]"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Cinematic Story Sidepanel */}
      <StorySidepanel
        open={panelOpen}
        selectedDate={selectedDate}
        storiesForDate={storiesForSelectedDate}
        activeStory={activeStory}
        allPublicStories={stories}
        onSelectStory={handleSelectStory}
        onClose={handleClosePanel}
      />
    </div>
  );
}
