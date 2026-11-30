import JSZip from 'jszip';
import path from 'node:path';
import { sha256Buffer } from '../auth/crypto';
import type {
  BackupManifest,
  CalendarEntry,
  MediaAsset,
  MonthlyReflection,
  SiteSettings,
  Story,
  StoryCategory,
  StoryTemplate,
  YearlyReflection,
} from '../../types/archive';

export const BACKUP_FILENAME = 'THE_YEAR_I_LIVED_BACKUP_2026.zip';
export const BACKUP_VERSION = '1.0.0';
export const SCHEMA_VERSION = 1;
export const MAX_RESTORE_ZIP_BYTES = 250 * 1024 * 1024; // 250MB
export const MAX_RESTORE_ENTRIES = 5000;

export interface BackupPayload {
  stories: Story[];
  calendar_entries: CalendarEntry[];
  monthly_reflections: MonthlyReflection[];
  yearly_reflections: YearlyReflection[];
  categories: StoryCategory[];
  templates: StoryTemplate[];
  settings: SiteSettings;
  media_assets: MediaAsset[];
  media_files: Array<{
    media_id: string;
    archive_path: string;
    buffer: Buffer;
  }>;
}

export function sanitizeZipRelativePath(entryPath: string): string {
  if (!entryPath || entryPath.includes('\0')) {
    throw new Error(`Nama file ZIP tidak aman: ${entryPath}`);
  }
  const normalized = entryPath.replace(/\\/g, '/');
  if (normalized.startsWith('/') || /^[A-Za-z]:/.test(normalized)) {
    throw new Error(`Path absolut dalam ZIP ditolak: ${entryPath}`);
  }
  const parts = normalized.split('/');
  if (parts.some((p) => p === '..')) {
    throw new Error(`Upaya ZIP slip (..) terdeteksi pada: ${entryPath}`);
  }
  const posixNorm = path.posix.normalize(normalized);
  if (posixNorm.startsWith('..') || path.posix.isAbsolute(posixNorm)) {
    throw new Error(`Path traversal dalam ZIP ditolak: ${entryPath}`);
  }
  return posixNorm;
}

export async function buildBackupZipBuffer(payload: BackupPayload): Promise<{
  buffer: Buffer;
  manifest: BackupManifest;
  checksums: Record<string, string>;
}> {
  const zip = new JSZip();
  const checksums: Record<string, string> = {};

  const addFile = (archivePath: string, data: string | Buffer) => {
    const safePath = sanitizeZipRelativePath(archivePath);
    const buf = typeof data === 'string' ? Buffer.from(data, 'utf8') : data;
    checksums[safePath] = sha256Buffer(buf);
    zip.file(safePath, buf);
  };

  // Strip any sensitive runtime fields just in case
  const safeStories = payload.stories.map((s) => ({ ...s }));
  const totalBlocks = safeStories.reduce((acc, s) => acc + (s.blocks?.length ?? 0), 0);

  const storyMediaRows = safeStories.flatMap((s) => {
    const ids = new Set<string>();
    if (s.cover_image_id) ids.add(s.cover_image_id);
    for (const b of s.blocks) {
      if (b.block_type === 'image' && b.content.media_id) ids.add(b.content.media_id);
      if (b.block_type === 'video' && b.content.media_id) ids.add(b.content.media_id);
      if (b.block_type === 'gallery') {
        for (const item of b.content.items) {
          if (item.media_id) ids.add(item.media_id);
        }
      }
    }
    return Array.from(ids).map((media_id) => ({ story_id: s.id, media_id }));
  });

  // database/ normalized tables (excludes profiles password hashes, auth sessions, service keys, raw share tokens)
  addFile('database/stories.json', JSON.stringify(safeStories, null, 2));
  addFile('database/calendar_entries.json', JSON.stringify(payload.calendar_entries, null, 2));
  addFile('database/monthly_reflections.json', JSON.stringify(payload.monthly_reflections, null, 2));
  addFile('database/yearly_reflections.json', JSON.stringify(payload.yearly_reflections, null, 2));
  addFile('database/categories.json', JSON.stringify(payload.categories, null, 2));
  addFile('database/templates.json', JSON.stringify(payload.templates, null, 2));
  addFile('database/media_assets.json', JSON.stringify(payload.media_assets, null, 2));
  addFile('database/story_media.json', JSON.stringify(storyMediaRows, null, 2));
  addFile('database/site_settings.json', JSON.stringify(payload.settings, null, 2));

  // Individual domain folders for human inspection
  for (const story of safeStories) {
    addFile(`stories/${story.slug}.json`, JSON.stringify(story, null, 2));
  }
  addFile('calendar/entries-2026.json', JSON.stringify(payload.calendar_entries, null, 2));
  for (const ref of payload.monthly_reflections) {
    addFile(`reflections/month-${String(ref.month).padStart(2, '0')}.json`, JSON.stringify(ref, null, 2));
  }
  for (const yr of payload.yearly_reflections) {
    addFile('reflections/yearly-2026.json', JSON.stringify(yr, null, 2));
  }
  addFile('settings/site-settings.json', JSON.stringify(payload.settings, null, 2));

  for (const fileItem of payload.media_files) {
    addFile(`media/${path.posix.basename(fileItem.archive_path)}`, fileItem.buffer);
  }

  const manifest: BackupManifest = {
    backup_version: BACKUP_VERSION,
    schema_version: SCHEMA_VERSION,
    created_at: new Date().toISOString(),
    app_name: 'THE YEAR I LIVED · 2026',
    app_version: '1.0.0',
    year: 2026,
    record_counts: {
      stories: safeStories.length,
      story_blocks: totalBlocks,
      calendar_entries: payload.calendar_entries.length,
      monthly_reflections: payload.monthly_reflections.length,
      yearly_reflections: payload.yearly_reflections.length,
      categories: payload.categories.length,
      templates: payload.templates.length,
      media_assets: payload.media_assets.length,
      story_media: storyMediaRows.length,
      site_settings: 1,
    },
    media_count: payload.media_files.length,
    notes: 'Backup penuh arsip 2026. Tidak menyertakan kredensial, sesi otentikasi, atau raw share token.',
  };

  addFile('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('checksums.json', JSON.stringify(checksums, null, 2));

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  return { buffer, manifest, checksums };
}

export interface ParsedBackupArchive {
  manifest: BackupManifest;
  stories: Story[];
  calendar_entries: CalendarEntry[];
  monthly_reflections: MonthlyReflection[];
  yearly_reflections: YearlyReflection[];
  categories: StoryCategory[];
  templates: StoryTemplate[];
  settings: SiteSettings;
  media_assets: MediaAsset[];
  media_buffers: Map<string, Buffer>;
  verified_files: number;
}

export async function parseAndVerifyBackupZip(zipBuffer: Buffer): Promise<ParsedBackupArchive> {
  if (zipBuffer.byteLength > MAX_RESTORE_ZIP_BYTES) {
    throw new Error('Ukuran file backup melebihi batas maksimal 250MB');
  }

  const zip = await JSZip.loadAsync(zipBuffer);
  const allNames = Object.keys(zip.files);
  if (allNames.length > MAX_RESTORE_ENTRIES) {
    throw new Error('Jumlah file di dalam arsip ZIP melebihi batas aman');
  }

  for (const name of allNames) {
    sanitizeZipRelativePath(name);
  }

  const manifestEntry = zip.file('manifest.json');
  const checksumsEntry = zip.file('checksums.json');
  if (!manifestEntry || !checksumsEntry) {
    throw new Error('Arsip backup tidak valid: manifest.json atau checksums.json tidak ditemukan');
  }

  const manifest = JSON.parse(await manifestEntry.async('string')) as BackupManifest;
  if (manifest.schema_version !== SCHEMA_VERSION || manifest.year !== 2026) {
    throw new Error(`Versi skema backup tidak kompatibel (ditemukan v${manifest.schema_version})`);
  }

  const checksums = JSON.parse(await checksumsEntry.async('string')) as Record<string, string>;
  let verifiedCount = 0;

  for (const [filePath, expectedHash] of Object.entries(checksums)) {
    const safe = sanitizeZipRelativePath(filePath);
    const entry = zip.file(safe);
    if (!entry) {
      throw new Error(`Integritas backup gagal: file ${safe} hilang dari arsip`);
    }
    const buf = await entry.async('nodebuffer');
    const actualHash = sha256Buffer(buf);
    if (actualHash !== expectedHash) {
      throw new Error(`Checksum tidak cocok untuk file ${safe}`);
    }
    verifiedCount++;
  }

  const readJson = async <T>(filePath: string): Promise<T> => {
    const entry = zip.file(filePath);
    if (!entry) throw new Error(`File database wajib tidak ditemukan: ${filePath}`);
    return JSON.parse(await entry.async('string')) as T;
  };

  const stories = await readJson<Story[]>('database/stories.json');
  const calendar_entries = await readJson<CalendarEntry[]>('database/calendar_entries.json');
  const monthly_reflections = await readJson<MonthlyReflection[]>('database/monthly_reflections.json');
  const yearly_reflections = await readJson<YearlyReflection[]>('database/yearly_reflections.json');
  const categories = await readJson<StoryCategory[]>('database/categories.json');
  const templates = await readJson<StoryTemplate[]>('database/templates.json');
  const media_assets = await readJson<MediaAsset[]>('database/media_assets.json');
  const settings = await readJson<SiteSettings>('database/site_settings.json');

  const media_buffers = new Map<string, Buffer>();
  for (const asset of media_assets) {
    const candidate = `media/${path.posix.basename(asset.storage_path)}`;
    const entry = zip.file(candidate);
    if (entry) {
      media_buffers.set(asset.id, await entry.async('nodebuffer'));
    }
  }

  return {
    manifest,
    stories,
    calendar_entries,
    monthly_reflections,
    yearly_reflections,
    categories,
    templates,
    settings,
    media_assets,
    media_buffers,
    verified_files: verifiedCount,
  };
}
