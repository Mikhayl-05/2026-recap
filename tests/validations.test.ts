import { describe, expect, it } from 'vitest';
import {
  CalendarEntryInputSchema,
  Date2026Schema,
  StoryBlockSchema,
  StoryInputSchema,
} from '../src/lib/validations/archive';

describe('Validasi Skema Cerita, 14 Blok Konten, dan Kalender 2026', () => {
  it('menjadikan PRIVATE sebagai visibility default untuk cerita baru', () => {
    const parsed = StoryInputSchema.parse({
      title: 'Catatan Baru',
      slug: 'catatan-baru',
      story_date: '2026-05-10',
    });
    expect(parsed.visibility).toBe('PRIVATE');
    expect(parsed.status).toBe('DRAFT');
  });

  it('menolak tanggal di luar 2026 atau tanggal kabisat palsu 2026-02-29', () => {
    expect(Date2026Schema.safeParse('2025-12-31').success).toBe(false);
    expect(Date2026Schema.safeParse('2027-01-01').success).toBe(false);
    expect(Date2026Schema.safeParse('2026-02-29').success).toBe(false);
    expect(Date2026Schema.safeParse('2026-02-28').success).toBe(true);
  });

  it('memvalidasi seluruh 14 tipe story block', () => {
    const blocks = [
      { id: '1', order_index: 0, block_type: 'heading', content: { text: 'Bab', level: 2 }, config: {} },
      { id: '2', order_index: 1, block_type: 'rich_text', content: { html: '<p>Isi</p>' }, config: {} },
      { id: '3', order_index: 2, block_type: 'image', content: { url: '/a.jpg', alt: 'Foto' }, config: {} },
      { id: '4', order_index: 3, block_type: 'gallery', content: { items: [{ url: '/a.jpg' }] }, config: { layout: 'grid-2' } },
      { id: '5', order_index: 4, block_type: 'video', content: { url: '/v.mp4' }, config: {} },
      { id: '6', order_index: 5, block_type: 'quote', content: { text: 'Kata' }, config: {} },
      { id: '7', order_index: 6, block_type: 'timeline', content: { items: [{ id: 't1', time: '08:00', title: 'Mulai', description: '' }] }, config: {} },
      { id: '8', order_index: 7, block_type: 'divider', content: {}, config: { style: 'hairline' } },
      { id: '9', order_index: 8, block_type: 'highlight', content: { title: 'Inti', description: 'Teks', accent_style: 'gold' }, config: {} },
      { id: '10', order_index: 9, block_type: 'statistics', content: { items: [{ id: 's1', label: 'Hari', value: '365' }] }, config: {} },
      { id: '11', order_index: 10, block_type: 'audio', content: { url: '/a.mp3', title: 'Suara' }, config: {} },
      { id: '12', order_index: 11, block_type: 'location', content: { place_name: 'Bandung' }, config: {} },
      { id: '13', order_index: 12, block_type: 'mood', content: { mood: 'Tenang' }, config: {} },
      { id: '14', order_index: 13, block_type: 'spacer', content: {}, config: { size: 'md' } },
    ];
    for (const blk of blocks) {
      expect(StoryBlockSchema.safeParse(blk).success).toBe(true);
    }
  });

  it('menolak end_date lebih awal dari start_date pada calendar entry', () => {
    const res = CalendarEntryInputSchema.safeParse({
      entry_type: 'DATE_RANGE',
      label: 'Rentang Salah',
      start_date: '2026-06-15',
      end_date: '2026-06-10',
    });
    expect(res.success).toBe(false);
  });
});
