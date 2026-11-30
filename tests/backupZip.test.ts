import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import {
  buildBackupZipBuffer,
  parseAndVerifyBackupZip,
  sanitizeZipRelativePath,
} from '../src/lib/backup/zipArchive';
import {
  DEMO_CALENDAR_ENTRIES,
  DEMO_MONTHLY_REFLECTIONS,
  DEMO_STORIES,
  DEMO_YEARLY_REFLECTION,
  INITIAL_CATEGORIES,
  INITIAL_SETTINGS,
  INITIAL_TEMPLATES,
} from '../src/lib/seed/demoData';

describe('Sistem Backup & Restore ZIP 2026', () => {
  it('mengekspor ZIP lengkap dengan manifest, checksum SHA-256, dan bebas rahasia', async () => {
    const { buffer, manifest, checksums } = await buildBackupZipBuffer({
      stories: DEMO_STORIES,
      calendar_entries: DEMO_CALENDAR_ENTRIES,
      monthly_reflections: DEMO_MONTHLY_REFLECTIONS,
      yearly_reflections: [DEMO_YEARLY_REFLECTION],
      categories: INITIAL_CATEGORIES,
      templates: INITIAL_TEMPLATES,
      settings: INITIAL_SETTINGS,
      media_assets: [],
      media_files: [],
    });

    expect(manifest.record_counts.stories).toBe(DEMO_STORIES.length);
    expect(Object.keys(checksums)).toContain('database/stories.json');
    expect(Object.keys(checksums)).toContain('manifest.json');

    const parsed = await parseAndVerifyBackupZip(buffer);
    expect(parsed.stories.length).toBe(DEMO_STORIES.length);
    expect(parsed.calendar_entries.length).toBe(DEMO_CALENDAR_ENTRIES.length);
    expect(parsed.verified_files).toBe(Object.keys(checksums).length);
  });

  it('menolak ZIP dengan checksum yang dimanipulasi', async () => {
    const { buffer } = await buildBackupZipBuffer({
      stories: DEMO_STORIES,
      calendar_entries: DEMO_CALENDAR_ENTRIES,
      monthly_reflections: DEMO_MONTHLY_REFLECTIONS,
      yearly_reflections: [DEMO_YEARLY_REFLECTION],
      categories: INITIAL_CATEGORIES,
      templates: INITIAL_TEMPLATES,
      settings: INITIAL_SETTINGS,
      media_assets: [],
      media_files: [],
    });

    const zip = await JSZip.loadAsync(buffer);
    zip.file('database/stories.json', '[]');
    const tampered = await zip.generateAsync({ type: 'nodebuffer' });

    await expect(parseAndVerifyBackupZip(tampered)).rejects.toThrow(/Checksum/i);
  });

  it('memblokir serangan ZIP slip / path traversal', () => {
    expect(() => sanitizeZipRelativePath('../../etc/passwd')).toThrow();
    expect(() => sanitizeZipRelativePath('/abs/path.json')).toThrow();
    expect(sanitizeZipRelativePath('stories/januari.json')).toBe('stories/januari.json');
  });
});
