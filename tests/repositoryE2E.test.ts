import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  claimOwnerAccount,
  collectBackupPayload,
  ConflictError,
  createCalendarEntry,
  createMediaAsset,
  createShareToken,
  createStory,
  deleteCalendarEntry,
  deleteMediaAsset,
  deleteStory,
  getStoryByShareToken,
  hasOwnerProfile,
  listPublicCalendarEntries,
  listPublicStories,
  restoreFromParsedBackup,
  revokeShareToken,
  updateStory,
  verifyOwnerCredentials,
} from '../src/lib/db/repository';
import { buildBackupZipBuffer, parseAndVerifyBackupZip } from '../src/lib/backup/zipArchive';

let tempDir = '';

beforeAll(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tyil-2026-test-'));
  process.env.ARCHIVE_DB_PATH = path.join(tempDir, 'test-archive.db');
  process.env.ARCHIVE_MEDIA_DIR = path.join(tempDir, 'media');
});

afterAll(() => {
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Integrasi Repository, Privasi, Share Token, Media & Restore', () => {
  it('mengamankan registrasi pemilik tunggal & autentikasi', () => {
    expect(hasOwnerProfile()).toBe(false);
    const owner = claimOwnerAccount('owner-test@year2026.id', 'KataSandi2026!', 'Pemilik Uji');
    expect(owner.role).toBe('OWNER');
    expect(hasOwnerProfile()).toBe(true);
    expect(() => claimOwnerAccount('intruder@evil.com', 'Password123', 'Penyusup')).toThrow();
    const ok = verifyOwnerCredentials('owner-test@year2026.id', 'KataSandi2026!');
    expect(ok?.role).toBe('OWNER');
    expect(verifyOwnerCredentials('owner-test@year2026.id', 'salah-total')).toBeNull();
  });

  it('membuat beberapa cerita dari template dengan ID blok identik tanpa bentrok UNIQUE constraint', () => {
    const sharedTemplateBlocks = [
      {
        id: 'tpl-blk-shared',
        story_id: '',
        block_type: 'rich_text' as const,
        content: { html: '<p>Paragraf template</p>', dropCap: true },
        config: {},
        order_index: 0,
      },
    ];
    const s1 = createStory({
      title: 'Cerita Template Satu',
      subtitle: null,
      slug: 'cerita-template-satu',
      description: null,
      cover_image_id: null,
      cover_image_url: null,
      story_date: '2026-05-01',
      category_id: null,
      tags: [],
      template_key: 'minimal_journal',
      status: 'DRAFT',
      visibility: 'PRIVATE',
      is_featured: false,
      closing_note: null,
      blocks: sharedTemplateBlocks,
    });
    const s2 = createStory({
      title: 'Cerita Template Dua',
      subtitle: null,
      slug: 'cerita-template-dua',
      description: null,
      cover_image_id: null,
      cover_image_url: null,
      story_date: '2026-05-02',
      category_id: null,
      tags: [],
      template_key: 'minimal_journal',
      status: 'DRAFT',
      visibility: 'PRIVATE',
      is_featured: false,
      closing_note: null,
      blocks: sharedTemplateBlocks,
    });
    expect(s1.blocks[0].id).not.toBe(s2.blocks[0].id);
    deleteStory(s1.id);
    deleteStory(s2.id);
  });

  it('menegakkan visibility PRIVATE/UNLISTED/PUBLIC dan share token lifecycle', () => {
    const privateStory = createStory({
      title: 'Rahasia Pribadi Uji',
      subtitle: null,
      slug: `rahasia-uji-${Date.now()}`,
      description: null,
      cover_image_id: null,
      cover_image_url: null,
      story_date: '2026-08-17',
      category_id: 'cat-refleksi',
      tags: [],
      template_key: 'minimal_journal',
      status: 'PUBLISHED',
      visibility: 'PRIVATE',
      is_featured: false,
      closing_note: null,
      blocks: [],
    });

    // Tidak boleh bocor ke daftar publik
    expect(listPublicStories().some((s) => s.id === privateStory.id)).toBe(false);
    // Tidak boleh membuat share token untuk PRIVATE
    expect(() => createShareToken(privateStory.id, {})).toThrow();

    // Ubah ke UNLISTED dan buat token
    const unlistedStory = updateStory(privateStory.id, {
      ...privateStory,
      visibility: 'UNLISTED',
      expected_updated_at: privateStory.updated_at,
    });
    expect(listPublicStories().some((s) => s.id === unlistedStory.id)).toBe(false);

    const { record, rawToken } = createShareToken(unlistedStory.id, { label: 'Teman Dekat', expiresInDays: 7 });
    const resolved = getStoryByShareToken(rawToken);
    expect(resolved?.id).toBe(unlistedStory.id);

    // Revoke token -> tidak bisa dibuka lagi
    revokeShareToken(record.id);
    expect(getStoryByShareToken(rawToken)).toBeNull();

    // Clean up
    deleteStory(unlistedStory.id);
  });

  it('menolak konflik optimistic concurrency saat updated_at tidak cocok', () => {
    const st = createStory({
      title: 'Uji Konkurensi',
      subtitle: null,
      slug: `uji-konkurensi-${Date.now()}`,
      description: null,
      cover_image_id: null,
      cover_image_url: null,
      story_date: '2026-03-15',
      category_id: null,
      tags: [],
      template_key: 'blank_canvas',
      status: 'DRAFT',
      visibility: 'PRIVATE',
      is_featured: false,
      closing_note: null,
      blocks: [],
    });

    expect(() =>
      updateStory(st.id, {
        ...st,
        title: 'Versi Lama',
        expected_updated_at: '1999-01-01T00:00:00.000Z',
      })
    ).toThrow(ConflictError);

    deleteStory(st.id);
  });

  it('mencegah penghapusan media yang masih direferensikan oleh cerita', async () => {
    const asset = await createMediaAsset({
      buffer: Buffer.from('fake-png-bytes'),
      originalName: 'uji-kenangan.png',
      mimeType: 'image/png',
      mediaKind: 'image',
      altText: 'Foto uji',
    });

    const st = createStory({
      title: 'Cerita Pakai Media',
      subtitle: null,
      slug: `cerita-media-${Date.now()}`,
      description: null,
      cover_image_id: asset.id,
      cover_image_url: asset.url,
      story_date: '2026-09-01',
      category_id: null,
      tags: [],
      template_key: 'minimal_journal',
      status: 'DRAFT',
      visibility: 'PRIVATE',
      is_featured: false,
      closing_note: null,
      blocks: [],
    });

    await expect(deleteMediaAsset(asset.id, false)).rejects.toThrow(ConflictError);
    await deleteMediaAsset(asset.id, true);
    deleteStory(st.id);
  });

  it('menjaga visibilitas kalender publik dan memulihkan arsip dari ZIP backup', async () => {
    const privEntry = createCalendarEntry({
      entry_type: 'SINGLE_DAY',
      label: 'Agenda Rahasia',
      indicator_color: '#B99B69',
      visibility: 'PRIVATE',
      start_date: '2026-11-11',
      end_date: '2026-11-11',
    });
    expect(listPublicCalendarEntries().some((e) => e.id === privEntry.id)).toBe(false);

    const payload = collectBackupPayload();
    const { buffer } = await buildBackupZipBuffer(payload);
    const parsed = await parseAndVerifyBackupZip(buffer);
    const restored = restoreFromParsedBackup(parsed);
    expect(restored.restored.stories).toBe(payload.stories.length);
    deleteCalendarEntry(privEntry.id);
  });
});
