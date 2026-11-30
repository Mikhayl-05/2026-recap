import type { CalendarEntry, Story } from '../../types/archive';

export const ARCHIVE_YEAR = 2026;
export const YEAR_START = '2026-01-01';
export const YEAR_END = '2026-12-31';

export const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export const WEEKDAY_NAMES_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;
export const WEEKDAY_FULL_ID = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] as const;

export function isLeapYear2026(): boolean {
  // 2026 is not divisible by 4 -> always false (365 days, Feb has 28 days)
  return (ARCHIVE_YEAR % 4 === 0 && ARCHIVE_YEAR % 100 !== 0) || ARCHIVE_YEAR % 400 === 0;
}

export function getDaysInMonth2026(month: number): number {
  if (month < 1 || month > 12) throw new Error(`Bulan tidak valid: ${month}`);
  return new Date(Date.UTC(ARCHIVE_YEAR, month, 0)).getUTCDate();
}

export function formatDate2026(month: number, day: number): string {
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${ARCHIVE_YEAR}-${m}-${d}`;
}

export function parseDate2026(dateStr: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateStr.split('-').map(Number);
  return { year: y, month: m, day: d };
}

export function clampDateTo2026(dateStr: string): string {
  if (dateStr < YEAR_START) return YEAR_START;
  if (dateStr > YEAR_END) return YEAR_END;
  return dateStr;
}

/**
 * Returns 0 for Monday, 1 for Tuesday, ..., 6 for Sunday
 */
export function getMondayFirstWeekday(dateStr: string): number {
  const { year, month, day } = parseDate2026(dateStr);
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0=Sun..6=Sat
  return (utcDay + 6) % 7;
}

/**
 * Given any 2026 date, returns Monday..Sunday bounds clamped strictly inside 2026-01-01..2026-12-31.
 */
export function getClampedWeekRange2026(dateStr: string): { start_date: string; end_date: string } {
  const clamped = clampDateTo2026(dateStr);
  const { year, month, day } = parseDate2026(clamped);
  const dt = new Date(Date.UTC(year, month - 1, day));
  const monOffset = getMondayFirstWeekday(clamped);

  const monday = new Date(dt);
  monday.setUTCDate(dt.getUTCDate() - monOffset);

  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);

  const toIso = (d: Date) =>
    `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;

  return {
    start_date: clampDateTo2026(toIso(monday)),
    end_date: clampDateTo2026(toIso(sunday)),
  };
}

export function navigateMonth2026(currentMonth: number, delta: number): number {
  const next = currentMonth + delta;
  if (next < 1) return 1;
  if (next > 12) return 12;
  return next;
}

export interface CalendarDayCell {
  date: string | null; // null for leading/trailing blank cells outside month
  dayNumber: number | null;
  month: number;
  weekdayIndex: number; // 0=Mon..6=Sun
  isCurrentMonth: boolean;
}

/**
 * Generates a Monday-to-Sunday 6x7 (or 5x7) grid for a given month in 2026.
 * Never produces dates outside 2026 or belonging to adjacent years.
 */
export function buildMonthGrid2026(month: number): CalendarDayCell[] {
  const totalDays = getDaysInMonth2026(month);
  const firstDayStr = formatDate2026(month, 1);
  const leadingBlanks = getMondayFirstWeekday(firstDayStr);

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < leadingBlanks; i++) {
    cells.push({
      date: null,
      dayNumber: null,
      month,
      weekdayIndex: i,
      isCurrentMonth: false,
    });
  }

  for (let day = 1; day <= totalDays; day++) {
    const date = formatDate2026(month, day);
    cells.push({
      date,
      dayNumber: day,
      month,
      weekdayIndex: (leadingBlanks + day - 1) % 7,
      isCurrentMonth: true,
    });
  }

  while (cells.length % 7 !== 0) {
    const idx = cells.length % 7;
    cells.push({
      date: null,
      dayNumber: null,
      month,
      weekdayIndex: idx,
      isCurrentMonth: false,
    });
  }

  return cells;
}

export function getWeeksOfMonth2026(month: number): CalendarDayCell[][] {
  const flat = buildMonthGrid2026(month);
  const weeks: CalendarDayCell[][] = [];
  for (let i = 0; i < flat.length; i += 7) {
    weeks.push(flat.slice(i, i + 7));
  }
  return weeks;
}

export function isDateInRange(dateStr: string, startDate: string, endDate: string): boolean {
  return dateStr >= startDate && dateStr <= endDate;
}

export function getEntriesForDate(dateStr: string, entries: CalendarEntry[]): CalendarEntry[] {
  return entries.filter((entry) => isDateInRange(dateStr, entry.start_date, entry.end_date));
}

export function getStoriesForDate(
  dateStr: string,
  stories: Story[],
  entries: CalendarEntry[]
): Story[] {
  const matchingEntries = getEntriesForDate(dateStr, entries);
  const entryStoryIds = new Set(matchingEntries.map((e) => e.story_id).filter(Boolean));
  const resultMap = new Map<string, Story>();

  for (const story of stories) {
    if (story.story_date === dateStr || entryStoryIds.has(story.id)) {
      resultMap.set(story.id, story);
    }
  }

  return Array.from(resultMap.values()).sort((a, b) => a.story_date.localeCompare(b.story_date));
}

export function formatIndonesianDate(dateStr: string): string {
  const { month, day } = parseDate2026(dateStr);
  const weekday = WEEKDAY_FULL_ID[getMondayFirstWeekday(dateStr)];
  return `${weekday}, ${day} ${MONTH_NAMES_ID[month - 1]} 2026`;
}

export function enumerateDatesInRange2026(startDate: string, endDate: string): string[] {
  const s = clampDateTo2026(startDate);
  const e = clampDateTo2026(endDate);
  if (s > e) return [];
  const dates: string[] = [];
  const { year: sy, month: sm, day: sd } = parseDate2026(s);
  const cur = new Date(Date.UTC(sy, sm - 1, sd));
  while (true) {
    const iso = `${cur.getUTCFullYear()}-${String(cur.getUTCMonth() + 1).padStart(2, '0')}-${String(
      cur.getUTCDate()
    ).padStart(2, '0')}`;
    if (iso > e || cur.getUTCFullYear() !== 2026) break;
    dates.push(iso);
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
}

export function countMarkedDaysInMonth2026(month: number, entries: CalendarEntry[], stories: Story[]): number {
  const totalDays = getDaysInMonth2026(month);
  const monthStart = formatDate2026(month, 1);
  const monthEnd = formatDate2026(month, totalDays);
  const marked = new Set<string>();

  for (const story of stories) {
    if (story.story_date >= monthStart && story.story_date <= monthEnd) {
      marked.add(story.story_date);
    }
  }

  for (const entry of entries) {
    const overlapStart = entry.start_date > monthStart ? entry.start_date : monthStart;
    const overlapEnd = entry.end_date < monthEnd ? entry.end_date : monthEnd;
    if (overlapStart <= overlapEnd) {
      for (const d of enumerateDatesInRange2026(overlapStart, overlapEnd)) {
        marked.add(d);
      }
    }
  }

  return marked.size;
}
