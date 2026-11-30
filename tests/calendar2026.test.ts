import { describe, expect, it } from 'vitest';
import {
  buildMonthGrid2026,
  enumerateDatesInRange2026,
  getClampedWeekRange2026,
  getDaysInMonth2026,
  getMondayFirstWeekday,
  getStoriesForDate,
  isLeapYear2026,
  navigateMonth2026,
} from '../src/lib/calendar/calendar2026';
import type { CalendarEntry, Story } from '../src/types/archive';

describe('Kalender 2026 (Senin-Minggu & Non-Kabisat)', () => {
  it('menangani tahun 2026 bukan tahun kabisat (365 hari, Februari 28 hari)', () => {
    expect(isLeapYear2026()).toBe(false);
    expect(getDaysInMonth2026(2)).toBe(28);
    const totalDays = Array.from({ length: 12 }, (_, i) => getDaysInMonth2026(i + 1)).reduce((a, b) => a + b, 0);
    expect(totalDays).toBe(365);
  });

  it('menghitung hari pertama setiap bulan 2026 dengan kalender Senin=0..Minggu=6', () => {
    // 2026-01-01 adalah Kamis -> index 3 (Sen=0, Sel=1, Rab=2, Kam=3)
    expect(getMondayFirstWeekday('2026-01-01')).toBe(3);
    // 2026-02-01 adalah Minggu -> index 6
    expect(getMondayFirstWeekday('2026-02-01')).toBe(6);
    // 2026-06-01 adalah Senin -> index 0
    expect(getMondayFirstWeekday('2026-06-01')).toBe(0);
    // 2026-12-31 adalah Kamis -> index 3
    expect(getMondayFirstWeekday('2026-12-31')).toBe(3);
  });

  it('tidak menghasilkan tanggal di luar tahun 2026 saat membangun grid & navigasi bulan', () => {
    expect(navigateMonth2026(1, -1)).toBe(1);
    expect(navigateMonth2026(12, 1)).toBe(12);
    for (let m = 1; m <= 12; m++) {
      const grid = buildMonthGrid2026(m);
      const validDates = grid.filter((c) => c.date !== null).map((c) => c.date!);
      expect(validDates.length).toBe(getDaysInMonth2026(m));
      for (const d of validDates) {
        expect(d.startsWith('2026-')).toBe(true);
      }
    }
  });

  it('membatasi weekly entry (Senin-Minggu) agar tidak keluar dari 2026', () => {
    // 2026-01-01 adalah Kamis -> Senin pekan tsb adalah 2025-12-29, harus di-clamp ke 2026-01-01
    const firstWeek = getClampedWeekRange2026('2026-01-01');
    expect(firstWeek.start_date).toBe('2026-01-01');
    expect(firstWeek.end_date).toBe('2026-01-04');

    // 2026-12-31 adalah Kamis -> Minggu pekan tsb adalah 2027-01-03, harus di-clamp ke 2026-12-31
    const lastWeek = getClampedWeekRange2026('2026-12-31');
    expect(lastWeek.start_date).toBe('2026-12-28');
    expect(lastWeek.end_date).toBe('2026-12-31');
  });

  it('mendukung rentang tanggal & banyak cerita dalam satu tanggal', () => {
    const range = enumerateDatesInRange2026('2026-04-12', '2026-04-15');
    expect(range).toEqual(['2026-04-12', '2026-04-13', '2026-04-14', '2026-04-15']);

    const mockStories = [
      { id: 's1', story_date: '2026-01-01', title: 'Pagi' },
      { id: 's2', story_date: '2026-01-01', title: 'Malam' },
    ] as Story[];
    const mockEntries = [
      { id: 'e1', story_id: 's1', start_date: '2026-01-01', end_date: '2026-01-03' },
    ] as CalendarEntry[];

    expect(getStoriesForDate('2026-01-01', mockStories, mockEntries).map((s) => s.id)).toEqual(['s1', 's2']);
    expect(getStoriesForDate('2026-01-02', mockStories, mockEntries).map((s) => s.id)).toEqual(['s1']);
  });
});
