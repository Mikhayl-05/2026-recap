import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  extractMediaIdsFromStory,
  getLocalMediaDir,
  getMediaFilePath,
  getSqliteDb,
  mapStoryRow,
} from './sqliteStore';
import {
  generateSecureShareToken,
  hashPassword,
  hashShareToken,
  isShareTokenActive,
  verifyPassword,
} from '../auth/crypto';
import { getSupabaseAdminClient, isSupabaseServerConfigured } from '../supabase/server';
import type {
  ActivityLog,
  CalendarEntry,
  MediaAsset,
  MonthlyReflection,
  Profile,
  ShareTokenRecord,
  SiteSettings,
  Story,
  StoryBlock,
  StoryCategory,
  StoryTemplate,
  YearlyReflection,
} from '../../types/archive';
import type { ParsedBackupArchive } from '../backup/zipArchive';

export class ConflictError extends Error {
  status = 409;
  constructor(message: string) {
    super(message);
  }
}

export class NotFoundError extends Error {
  status = 404;
  constructor(message: string) {
    super(message);
  }
}

export class ForbiddenError extends Error {
  status = 403;
  constructor(message: string) {
    super(message);
  }
}

function logActivity(action: string, entityType: string, entityId: string | null, summary: string) {
  const db = getSqliteDb();
  db.prepare(
    'INSERT INTO activity_logs (id, action, entity_type, entity_id, summary, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(crypto.randomUUID(), action, entityType, entityId, summary, new Date().toISOString());
}

export function getBackendMode(): 'supabase' | 'local-sqlite' {
  return isSupabaseServerConfigured() ? 'supabase' : 'local-sqlite';
}

// ============================================================================
// OWNER AUTH & PROFILE
// ============================================================================
export function hasOwnerProfile(): boolean {
  const db = getSqliteDb();
  const row = db.prepare('SELECT COUNT(*) as c FROM profiles').get() as { c: number };
  return row.c > 0;
}

export function getOwnerProfile(): Profile | null {
  const db = getSqliteDb();
  const row = db
    .prepare('SELECT id, email, display_name, bio, avatar_url, role, created_at, updated_at FROM profiles LIMIT 1')
    .get() as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    email: String(row.email),
    display_name: String(row.display_name),
    bio: String(row.bio || ''),
    avatar_url: row.avatar_url ? String(row.avatar_url) : null,
    role: 'OWNER',
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export function claimOwnerAccount(email: string, password: string, displayName: string): Profile {
  const db = getSqliteDb();
  if (hasOwnerProfile()) {
    throw new ForbiddenError('Akun pemilik arsip sudah terdaftar. Pendaftaran publik dinonaktifkan.');
  }
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const passwordHash = hashPassword(password);
  db.prepare(
    `INSERT INTO profiles (id, email, password_hash, display_name, bio, avatar_url, role, created_at, updated_at)
     VALUES (?, ?, ?, ?, '', NULL, 'OWNER', ?, ?)`
  ).run(id, email.toLowerCase().trim(), passwordHash, displayName.trim() || 'Pemilik Arsip', now, now);
  logActivity('AUTH_CLAIM', 'profile', id, `Akun pemilik (${email}) diaktifkan.`);
  return getOwnerProfile()!;
}

export function verifyOwnerCredentials(email: string, password: string): Profile | null {
  const envPasscode = process.env.ADMIN_PASSCODE;
  const db = getSqliteDb();
  const row = db.prepare('SELECT * FROM profiles LIMIT 1').get() as Record<string, unknown> | undefined;

  if (envPasscode && envPasscode.length > 0) {
    if (password !== envPasscode) return null;
    if (row) {
      return getOwnerProfile();
    }
    return {
      id: process.env.ADMIN_USER_ID || 'env-owner',
      email: email || 'owner@archive.local',
      display_name: 'Pemilik Arsip',
      bio: '',
      avatar_url: null,
      role: 'OWNER',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  if (!row) return null;
  if (email.toLowerCase().trim() !== String(row.email).toLowerCase()) return null;
  if (!verifyPassword(password, String(row.password_hash))) return null;
  return getOwnerProfile();
}

export function updateOwnerProfile(input: { display_name: string; bio: string; email?: string }): Profile {
  const db = getSqliteDb();
  const owner = getOwnerProfile();
  if (!owner) throw new NotFoundError('Profil pemilik belum tersedia');
  const now = new Date().toISOString();
  db.prepare('UPDATE profiles SET display_name = ?, bio = ?, updated_at = ? WHERE id = ?').run(
    input.display_name,
    input.bio,
    now,
    owner.id
  );
  logActivity('UPDATE', 'profile', owner.id, 'Memperbarui profil pemilik arsip.');
  return getOwnerProfile()!;
}

// ============================================================================
// SITE SETTINGS & CATEGORIES & TEMPLATES
// ============================================================================
export function getSiteSettings(): SiteSettings {
  const db = getSqliteDb();
  const row = db.prepare('SELECT * FROM site_settings LIMIT 1').get() as Record<string, unknown>;
  return {
    id: String(row.id),
    site_title: String(row.site_title),
    year_label: String(row.year_label),
    tagline: String(row.tagline),
    intro_enabled: Boolean(row.intro_enabled),
    intro_eyebrow: String(row.intro_eyebrow),
    intro_headline: String(row.intro_headline),
    intro_subcopy: String(row.intro_subcopy),
    default_theme: row.default_theme as SiteSettings['default_theme'],
    default_story_visibility: row.default_story_visibility as SiteSettings['default_story_visibility'],
    meta_description: String(row.meta_description || ''),
    owner_display_name: String(row.owner_display_name || 'Pemilik Arsip'),
    footer_note: String(row.footer_note || ''),
    updated_at: String(row.updated_at),
  };
}

export function updateSiteSettings(input: Omit<SiteSettings, 'id' | 'updated_at'>): SiteSettings {
  const db = getSqliteDb();
  const current = getSiteSettings();
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE site_settings SET
      site_title = ?, year_label = ?, tagline = ?, intro_enabled = ?,
      intro_eyebrow = ?, intro_headline = ?, intro_subcopy = ?,
      default_theme = ?, default_story_visibility = ?, meta_description = ?,
      owner_display_name = ?, footer_note = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    input.site_title,
    input.year_label,
    input.tagline,
    input.intro_enabled ? 1 : 0,
    input.intro_eyebrow,
    input.intro_headline,
    input.intro_subcopy,
    input.default_theme,
    input.default_story_visibility,
    input.meta_description,
    input.owner_display_name,
    input.footer_note,
    now,
    current.id
  );
  logActivity('UPDATE', 'site_settings', current.id, 'Memperbarui pengaturan website.');
  return getSiteSettings();
}

export function listCategories(): StoryCategory[] {
  const db = getSqliteDb();
  const rows = db.prepare('SELECT * FROM story_categories ORDER BY name ASC').all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    color: String(r.color),
    description: r.description ? String(r.description) : null,
    created_at: String(r.created_at),
  }));
}

export function listTemplates(): StoryTemplate[] {
  const db = getSqliteDb();
  const rows = db.prepare('SELECT * FROM story_templates').all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    key: String(r.key),
    name: String(r.name),
    description: String(r.description || ''),
    default_blocks: JSON.parse(String(r.default_blocks || '[]')) as StoryBlock[],
  }));
}

// ============================================================================
// STORIES & STORY BLOCKS
// ============================================================================
function getBlocksForStory(storyId: string): StoryBlock[] {
  const db = getSqliteDb();
  const rows = db
    .prepare('SELECT * FROM story_blocks WHERE story_id = ? ORDER BY order_index ASC')
    .all(storyId) as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    story_id: String(r.story_id),
    block_type: String(r.block_type) as StoryBlock['block_type'],
    content: JSON.parse(String(r.content || '{}')),
    config: JSON.parse(String(r.config || '{}')),
    order_index: Number(r.order_index),
  })) as StoryBlock[];
}

export function listPublicStories(): Story[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT s.*, c.name as category_name, c.color as category_color
       FROM stories s
       LEFT JOIN story_categories c ON s.category_id = c.id
       WHERE s.status = 'PUBLISHED' AND s.visibility = 'PUBLIC'
       ORDER BY s.story_date ASC, s.created_at ASC`
    )
    .all() as Record<string, unknown>[];
  return rows.map((r) => mapStoryRow(r, getBlocksForStory(String(r.id))));
}

export function getPublicStoryBySlug(slug: string): Story | null {
  const db = getSqliteDb();
  const row = db
    .prepare(
      `SELECT s.*, c.name as category_name, c.color as category_color
       FROM stories s
       LEFT JOIN story_categories c ON s.category_id = c.id
       WHERE s.slug = ? AND s.status = 'PUBLISHED' AND s.visibility = 'PUBLIC'
       LIMIT 1`
    )
    .get(slug) as Record<string, unknown> | undefined;
  if (!row) return null;
  return mapStoryRow(row, getBlocksForStory(String(row.id)));
}

export function listAllStoriesAdmin(): Story[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT s.*, c.name as category_name, c.color as category_color
       FROM stories s
       LEFT JOIN story_categories c ON s.category_id = c.id
       ORDER BY s.story_date DESC, s.updated_at DESC`
    )
    .all() as Record<string, unknown>[];
  return rows.map((r) => mapStoryRow(r, getBlocksForStory(String(r.id))));
}

export function getStoryByIdAdmin(id: string): Story | null {
  const db = getSqliteDb();
  const row = db
    .prepare(
      `SELECT s.*, c.name as category_name, c.color as category_color
       FROM stories s
       LEFT JOIN story_categories c ON s.category_id = c.id
       WHERE s.id = ? LIMIT 1`
    )
    .get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  return mapStoryRow(row, getBlocksForStory(id));
}

function syncStoryMediaLinks(storyId: string, mediaIds: string[]) {
  const db = getSqliteDb();
  db.prepare('DELETE FROM story_media WHERE story_id = ?').run(storyId);
  const insert = db.prepare('INSERT OR IGNORE INTO story_media (story_id, media_id) VALUES (?, ?)');
  for (const mid of mediaIds) {
    const exists = db.prepare('SELECT 1 FROM media_assets WHERE id = ?').get(mid);
    if (exists) insert.run(storyId, mid);
  }
}

export function createStory(input: Omit<Story, 'id' | 'created_at' | 'updated_at' | 'published_at' | 'is_demo' | 'category_name' | 'category_color'>): Story {
  const db = getSqliteDb();
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const publishedAt = input.status === 'PUBLISHED' ? now : null;

  // Ensure unique slug
  let slug = input.slug;
  const dup = db.prepare('SELECT 1 FROM stories WHERE slug = ?').get(slug);
  if (dup) slug = `${slug}-${id.slice(0, 6)}`;

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO stories (
        id, title, subtitle, slug, description, cover_image_id, cover_image_url,
        story_date, category_id, tags, template_key, status, visibility,
        is_featured, is_demo, closing_note, created_at, updated_at, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`
    ).run(
      id,
      input.title,
      input.subtitle ?? null,
      slug,
      input.description ?? null,
      input.cover_image_id ?? null,
      input.cover_image_url ?? null,
      input.story_date,
      input.category_id ?? null,
      JSON.stringify(input.tags ?? []),
      input.template_key || 'minimal_journal',
      input.status,
      input.visibility,
      input.is_featured ? 1 : 0,
      input.closing_note ?? null,
      now,
      now,
      publishedAt
    );

    const insertBlock = db.prepare(
      'INSERT INTO story_blocks (id, story_id, block_type, content, config, order_index) VALUES (?, ?, ?, ?, ?, ?)'
    );
    input.blocks.forEach((b, idx) => {
      insertBlock.run(
        crypto.randomUUID(),
        id,
        b.block_type,
        JSON.stringify(b.content),
        JSON.stringify(b.config ?? {}),
        idx
      );
    });

    syncStoryMediaLinks(id, extractMediaIdsFromStory(input));
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  logActivity('CREATE', 'story', id, `Membuat cerita "${input.title}" (${input.visibility}).`);
  return getStoryByIdAdmin(id)!;
}

export function updateStory(
  id: string,
  input: Omit<Story, 'id' | 'created_at' | 'updated_at' | 'published_at' | 'is_demo' | 'category_name' | 'category_color'> & {
    expected_updated_at?: string;
  }
): Story {
  const db = getSqliteDb();
  const existing = getStoryByIdAdmin(id);
  if (!existing) throw new NotFoundError('Cerita tidak ditemukan');

  if (input.expected_updated_at && input.expected_updated_at !== existing.updated_at) {
    throw new ConflictError(
      'Cerita telah diubah oleh sesi lain. Muat ulang versi terbaru sebelum menyimpan.'
    );
  }

  const now = new Date().toISOString();
  const publishedAt =
    input.status === 'PUBLISHED' ? existing.published_at || now : existing.published_at;

  let slug = input.slug;
  const dup = db.prepare('SELECT 1 FROM stories WHERE slug = ? AND id != ?').get(slug, id);
  if (dup) slug = `${slug}-${id.slice(0, 6)}`;

  db.exec('BEGIN');
  try {
    db.prepare(
      `UPDATE stories SET
        title = ?, subtitle = ?, slug = ?, description = ?, cover_image_id = ?, cover_image_url = ?,
        story_date = ?, category_id = ?, tags = ?, template_key = ?, status = ?, visibility = ?,
        is_featured = ?, closing_note = ?, updated_at = ?, published_at = ?
       WHERE id = ?`
    ).run(
      input.title,
      input.subtitle ?? null,
      slug,
      input.description ?? null,
      input.cover_image_id ?? null,
      input.cover_image_url ?? null,
      input.story_date,
      input.category_id ?? null,
      JSON.stringify(input.tags ?? []),
      input.template_key || existing.template_key,
      input.status,
      input.visibility,
      input.is_featured ? 1 : 0,
      input.closing_note ?? null,
      now,
      publishedAt,
      id
    );

    db.prepare('DELETE FROM story_blocks WHERE story_id = ?').run(id);
    const insertBlock = db.prepare(
      'INSERT INTO story_blocks (id, story_id, block_type, content, config, order_index) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const seenBlockIds = new Set<string>();
    input.blocks.forEach((b, idx) => {
      let blockId = b.id && !seenBlockIds.has(b.id) ? b.id : crypto.randomUUID();
      if (blockId) {
        const foreign = db
          .prepare('SELECT 1 FROM story_blocks WHERE id = ? AND story_id != ? LIMIT 1')
          .get(blockId, id);
        if (foreign) blockId = crypto.randomUUID();
      }
      seenBlockIds.add(blockId);
      insertBlock.run(
        blockId,
        id,
        b.block_type,
        JSON.stringify(b.content),
        JSON.stringify(b.config ?? {}),
        idx
      );
    });

    syncStoryMediaLinks(id, extractMediaIdsFromStory(input));
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  logActivity('UPDATE', 'story', id, `Memperbarui cerita "${input.title}" (${input.status} · ${input.visibility}).`);
  return getStoryByIdAdmin(id)!;
}

export function deleteStory(id: string): void {
  const db = getSqliteDb();
  const existing = getStoryByIdAdmin(id);
  if (!existing) throw new NotFoundError('Cerita tidak ditemukan');
  db.prepare('DELETE FROM stories WHERE id = ?').run(id);
  logActivity('DELETE', 'story', id, `Menghapus cerita "${existing.title}".`);
}

// ============================================================================
// CALENDAR ENTRIES
// ============================================================================
export function listPublicCalendarEntries(): CalendarEntry[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT ce.*, c.name as category_name, s.slug as story_slug, s.title as story_title,
              s.visibility as story_visibility, s.status as story_status
       FROM calendar_entries ce
       LEFT JOIN story_categories c ON ce.category_id = c.id
       LEFT JOIN stories s ON ce.story_id = s.id
       WHERE ce.visibility = 'PUBLIC'
         AND (ce.story_id IS NULL OR (s.status = 'PUBLISHED' AND s.visibility = 'PUBLIC'))
       ORDER BY ce.start_date ASC`
    )
    .all() as Record<string, unknown>[];
  return rows.map(mapCalendarRow);
}

export function listAllCalendarEntriesAdmin(): CalendarEntry[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT ce.*, c.name as category_name, s.slug as story_slug, s.title as story_title,
              s.visibility as story_visibility, s.status as story_status
       FROM calendar_entries ce
       LEFT JOIN story_categories c ON ce.category_id = c.id
       LEFT JOIN stories s ON ce.story_id = s.id
       ORDER BY ce.start_date ASC, ce.created_at DESC`
    )
    .all() as Record<string, unknown>[];
  return rows.map(mapCalendarRow);
}

function mapCalendarRow(r: Record<string, unknown>): CalendarEntry {
  return {
    id: String(r.id),
    story_id: r.story_id ? String(r.story_id) : null,
    story_slug: r.story_slug ? String(r.story_slug) : null,
    story_title: r.story_title ? String(r.story_title) : null,
    story_visibility: (r.story_visibility as CalendarEntry['story_visibility']) ?? null,
    story_status: (r.story_status as CalendarEntry['story_status']) ?? null,
    entry_type: r.entry_type as CalendarEntry['entry_type'],
    label: String(r.label),
    category_id: r.category_id ? String(r.category_id) : null,
    category_name: r.category_name ? String(r.category_name) : null,
    indicator_color: String(r.indicator_color),
    visibility: r.visibility as CalendarEntry['visibility'],
    start_date: String(r.start_date),
    end_date: String(r.end_date),
    is_demo: Boolean(r.is_demo),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  };
}

export function createCalendarEntry(input: {
  story_id?: string | null;
  entry_type: CalendarEntry['entry_type'];
  label: string;
  category_id?: string | null;
  indicator_color: string;
  visibility: CalendarEntry['visibility'];
  start_date: string;
  end_date: string;
}): CalendarEntry {
  const db = getSqliteDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO calendar_entries (
      id, story_id, entry_type, label, category_id, indicator_color,
      visibility, start_date, end_date, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
  ).run(
    id,
    input.story_id ?? null,
    input.entry_type,
    input.label,
    input.category_id ?? null,
    input.indicator_color,
    input.visibility,
    input.start_date,
    input.end_date,
    now,
    now
  );
  logActivity('CREATE', 'calendar_entry', id, `Menambah penanda kalender "${input.label}" (${input.start_date}).`);
  return listAllCalendarEntriesAdmin().find((e) => e.id === id)!;
}

export function updateCalendarEntry(
  id: string,
  input: {
    story_id?: string | null;
    entry_type: CalendarEntry['entry_type'];
    label: string;
    category_id?: string | null;
    indicator_color: string;
    visibility: CalendarEntry['visibility'];
    start_date: string;
    end_date: string;
  }
): CalendarEntry {
  const db = getSqliteDb();
  const existing = db.prepare('SELECT id FROM calendar_entries WHERE id = ?').get(id);
  if (!existing) throw new NotFoundError('Penanda kalender tidak ditemukan');
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE calendar_entries SET
      story_id = ?, entry_type = ?, label = ?, category_id = ?, indicator_color = ?,
      visibility = ?, start_date = ?, end_date = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    input.story_id ?? null,
    input.entry_type,
    input.label,
    input.category_id ?? null,
    input.indicator_color,
    input.visibility,
    input.start_date,
    input.end_date,
    now,
    id
  );
  logActivity('UPDATE', 'calendar_entry', id, `Memperbarui penanda kalender "${input.label}".`);
  return listAllCalendarEntriesAdmin().find((e) => e.id === id)!;
}

export function deleteCalendarEntry(id: string): void {
  const db = getSqliteDb();
  const res = db.prepare('DELETE FROM calendar_entries WHERE id = ?').run(id);
  if (res.changes === 0) throw new NotFoundError('Penanda kalender tidak ditemukan');
  logActivity('DELETE', 'calendar_entry', id, 'Menghapus penanda kalender.');
}

// ============================================================================
// MONTHLY & YEARLY REFLECTIONS
// ============================================================================
function mapMonthlyRow(r: Record<string, unknown>): MonthlyReflection {
  return {
    id: String(r.id),
    month: Number(r.month),
    year: 2026,
    title: String(r.title),
    subtitle: r.subtitle ? String(r.subtitle) : null,
    cover_image_url: r.cover_image_url ? String(r.cover_image_url) : null,
    opening_quote: r.opening_quote ? String(r.opening_quote) : null,
    quote_attribution: r.quote_attribution ? String(r.quote_attribution) : null,
    summary: r.summary ? String(r.summary) : null,
    sections: JSON.parse(String(r.sections || '[]')),
    status: r.status as MonthlyReflection['status'],
    visibility: r.visibility as MonthlyReflection['visibility'],
    is_demo: Boolean(r.is_demo),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  };
}

export function listPublicMonthlyReflections(): MonthlyReflection[] {
  const db = getSqliteDb();
  const rows = db
    .prepare("SELECT * FROM monthly_reflections WHERE status = 'PUBLISHED' AND visibility = 'PUBLIC' ORDER BY month ASC")
    .all() as Record<string, unknown>[];
  return rows.map(mapMonthlyRow);
}

export function getPublicMonthlyReflection(month: number): MonthlyReflection | null {
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT * FROM monthly_reflections WHERE month = ? AND status = 'PUBLISHED' AND visibility = 'PUBLIC'")
    .get(month) as Record<string, unknown> | undefined;
  return row ? mapMonthlyRow(row) : null;
}

export function listAllMonthlyReflectionsAdmin(): MonthlyReflection[] {
  const db = getSqliteDb();
  const rows = db.prepare('SELECT * FROM monthly_reflections ORDER BY month ASC').all() as Record<string, unknown>[];
  return rows.map(mapMonthlyRow);
}

export function upsertMonthlyReflection(input: Omit<MonthlyReflection, 'id' | 'year' | 'is_demo' | 'created_at' | 'updated_at'>): MonthlyReflection {
  const db = getSqliteDb();
  const existing = db.prepare('SELECT id, created_at FROM monthly_reflections WHERE month = ?').get(input.month) as
    | { id: string; created_at: string }
    | undefined;
  const now = new Date().toISOString();
  if (existing) {
    db.prepare(
      `UPDATE monthly_reflections SET
        title = ?, subtitle = ?, cover_image_url = ?, opening_quote = ?, quote_attribution = ?,
        summary = ?, sections = ?, status = ?, visibility = ?, is_demo = 0, updated_at = ?
       WHERE month = ?`
    ).run(
      input.title,
      input.subtitle ?? null,
      input.cover_image_url ?? null,
      input.opening_quote ?? null,
      input.quote_attribution ?? null,
      input.summary ?? null,
      JSON.stringify(input.sections),
      input.status,
      input.visibility,
      now,
      input.month
    );
  } else {
    db.prepare(
      `INSERT INTO monthly_reflections (
        id, month, year, title, subtitle, cover_image_url, opening_quote, quote_attribution,
        summary, sections, status, visibility, is_demo, created_at, updated_at
      ) VALUES (?, ?, 2026, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
    ).run(
      crypto.randomUUID(),
      input.month,
      input.title,
      input.subtitle ?? null,
      input.cover_image_url ?? null,
      input.opening_quote ?? null,
      input.quote_attribution ?? null,
      input.summary ?? null,
      JSON.stringify(input.sections),
      input.status,
      input.visibility,
      now,
      now
    );
  }
  logActivity('UPSERT', 'monthly_reflection', String(input.month), `Menyimpan refleksi bulan ${input.month}.`);
  return listAllMonthlyReflectionsAdmin().find((r) => r.month === input.month)!;
}

function mapYearlyRow(r: Record<string, unknown>): YearlyReflection {
  return {
    id: String(r.id),
    year: 2026,
    title: String(r.title),
    subtitle: String(r.subtitle || ''),
    cover_image_url: r.cover_image_url ? String(r.cover_image_url) : null,
    opening_note: String(r.opening_note || ''),
    personal_letter: String(r.personal_letter || ''),
    closing_note: String(r.closing_note || ''),
    welcome_next_year: String(r.welcome_next_year || ''),
    chapters: JSON.parse(String(r.chapters || '[]')),
    status: r.status as YearlyReflection['status'],
    visibility: r.visibility as YearlyReflection['visibility'],
    is_demo: Boolean(r.is_demo),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  };
}

export function getPublicYearlyReflection(): YearlyReflection | null {
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT * FROM yearly_reflections WHERE year = 2026 AND status = 'PUBLISHED' AND visibility = 'PUBLIC' LIMIT 1")
    .get() as Record<string, unknown> | undefined;
  return row ? mapYearlyRow(row) : null;
}

export function getYearlyReflectionAdmin(): YearlyReflection | null {
  const db = getSqliteDb();
  const row = db.prepare('SELECT * FROM yearly_reflections WHERE year = 2026 LIMIT 1').get() as Record<string, unknown> | undefined;
  return row ? mapYearlyRow(row) : null;
}

export function upsertYearlyReflection(
  input: Omit<YearlyReflection, 'id' | 'year' | 'is_demo' | 'created_at' | 'updated_at'>
): YearlyReflection {
  const db = getSqliteDb();
  const existing = getYearlyReflectionAdmin();
  const now = new Date().toISOString();
  if (existing) {
    db.prepare(
      `UPDATE yearly_reflections SET
        title = ?, subtitle = ?, cover_image_url = ?, opening_note = ?, personal_letter = ?,
        closing_note = ?, welcome_next_year = ?, chapters = ?, status = ?, visibility = ?, is_demo = 0, updated_at = ?
       WHERE id = ?`
    ).run(
      input.title,
      input.subtitle,
      input.cover_image_url ?? null,
      input.opening_note,
      input.personal_letter,
      input.closing_note,
      input.welcome_next_year,
      JSON.stringify(input.chapters),
      input.status,
      input.visibility,
      now,
      existing.id
    );
  } else {
    db.prepare(
      `INSERT INTO yearly_reflections (
        id, year, title, subtitle, cover_image_url, opening_note, personal_letter,
        closing_note, welcome_next_year, chapters, status, visibility, is_demo, created_at, updated_at
      ) VALUES (?, 2026, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
    ).run(
      crypto.randomUUID(),
      input.title,
      input.subtitle,
      input.cover_image_url ?? null,
      input.opening_note,
      input.personal_letter,
      input.closing_note,
      input.welcome_next_year,
      JSON.stringify(input.chapters),
      input.status,
      input.visibility,
      now,
      now
    );
  }
  logActivity('UPSERT', 'yearly_reflection', '2026', 'Memperbarui refleksi akhir tahun 2026.');
  return getYearlyReflectionAdmin()!;
}

// ============================================================================
// MEDIA LIBRARY (PRIVATE STORAGE + REFERENCE TRACKING)
// ============================================================================
export function listMediaAssets(): MediaAsset[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT m.*,
        (SELECT COUNT(*) FROM story_media sm WHERE sm.media_id = m.id) +
        (SELECT COUNT(*) FROM stories s WHERE s.cover_image_id = m.id) AS ref_count
       FROM media_assets m
       ORDER BY m.created_at DESC`
    )
    .all() as Record<string, unknown>[];

  return rows.map((r) => ({
    id: String(r.id),
    filename: String(r.filename),
    original_name: String(r.original_name),
    storage_path: String(r.storage_path),
    mime_type: String(r.mime_type),
    media_kind: r.media_kind as MediaAsset['media_kind'],
    size_bytes: Number(r.size_bytes),
    alt_text: String(r.alt_text || ''),
    caption: String(r.caption || ''),
    is_demo: Boolean(r.is_demo),
    reference_count: Number(r.ref_count || 0),
    url: `/api/media/serve/${String(r.id)}`,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }));
}

export function getMediaAssetById(id: string): MediaAsset | null {
  return listMediaAssets().find((m) => m.id === id) || null;
}

export async function createMediaAsset(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  mediaKind: 'image' | 'video';
  altText?: string;
  caption?: string;
}): Promise<MediaAsset> {
  const db = getSqliteDb();
  const id = crypto.randomUUID();
  const ext = path.extname(params.originalName).toLowerCase().replace(/[^a-z0-9.]/g, '') || '.bin';
  const safeFilename = `${id}${ext}`;
  const now = new Date().toISOString();

  const supa = getSupabaseAdminClient();
  let storagePath = safeFilename;
  if (supa) {
    storagePath = `2026/${safeFilename}`;
    const { error } = await supa.storage.from('archive-media').upload(storagePath, params.buffer, {
      contentType: params.mimeType,
      upsert: false,
    });
    if (error) {
      throw new Error(`Gagal mengunggah ke Supabase Storage: ${error.message}`);
    }
  } else {
    const dest = getMediaFilePath(safeFilename);
    fs.writeFileSync(dest, params.buffer);
  }

  db.prepare(
    `INSERT INTO media_assets (
      id, filename, original_name, storage_path, mime_type, media_kind,
      size_bytes, alt_text, caption, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
  ).run(
    id,
    safeFilename,
    params.originalName,
    storagePath,
    params.mimeType,
    params.mediaKind,
    params.buffer.byteLength,
    params.altText || params.originalName,
    params.caption || '',
    now,
    now
  );

  logActivity('UPLOAD', 'media_asset', id, `Mengunggah media "${params.originalName}".`);
  return getMediaAssetById(id)!;
}

export function updateMediaAsset(
  id: string,
  input: { original_name?: string; alt_text?: string; caption?: string }
): MediaAsset {
  const db = getSqliteDb();
  const existing = getMediaAssetById(id);
  if (!existing) throw new NotFoundError('Media tidak ditemukan');
  const now = new Date().toISOString();
  db.prepare(
    'UPDATE media_assets SET original_name = ?, alt_text = ?, caption = ?, updated_at = ? WHERE id = ?'
  ).run(
    input.original_name ?? existing.original_name,
    input.alt_text ?? existing.alt_text,
    input.caption ?? existing.caption,
    now,
    id
  );
  logActivity('UPDATE', 'media_asset', id, `Memperbarui metadata media "${input.original_name ?? existing.original_name}".`);
  return getMediaAssetById(id)!;
}

export async function deleteMediaAsset(id: string, force = false): Promise<void> {
  const db = getSqliteDb();
  const asset = getMediaAssetById(id);
  if (!asset) throw new NotFoundError('Media tidak ditemukan');

  const refs = db
    .prepare(
      `SELECT DISTINCT s.id, s.title FROM stories s
       LEFT JOIN story_media sm ON sm.story_id = s.id
       WHERE s.cover_image_id = ? OR sm.media_id = ?`
    )
    .all(id, id) as Array<{ id: string; title: string }>;

  if (refs.length > 0 && !force) {
    throw new ConflictError(
      `Media masih digunakan pada ${refs.length} cerita (${refs.map((r) => r.title).join(', ')}). Konfirmasi penghapusan paksa jika ingin melepas referensi.`
    );
  }

  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM story_media WHERE media_id = ?').run(id);
    db.prepare('UPDATE stories SET cover_image_id = NULL WHERE cover_image_id = ?').run(id);
    db.prepare('DELETE FROM media_assets WHERE id = ?').run(id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const supa = getSupabaseAdminClient();
  if (supa) {
    await supa.storage.from('archive-media').remove([asset.storage_path]);
  } else {
    const filePath = getMediaFilePath(asset.storage_path);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }

  logActivity('DELETE', 'media_asset', id, `Menghapus media "${asset.original_name}".`);
}

export function canVisitorAccessMedia(mediaId: string, opts: { isOwner: boolean; shareToken?: string }): boolean {
  if (opts.isOwner) return true;
  const db = getSqliteDb();

  // Used in any PUBLISHED + PUBLIC story?
  const publicRef = db
    .prepare(
      `SELECT 1 FROM stories s
       LEFT JOIN story_media sm ON sm.story_id = s.id
       WHERE s.status = 'PUBLISHED' AND s.visibility = 'PUBLIC'
         AND (s.cover_image_id = ? OR sm.media_id = ?)
       LIMIT 1`
    )
    .get(mediaId, mediaId);
  if (publicRef) return true;

  // Or used in the specific UNLISTED story unlocked by shareToken?
  if (opts.shareToken) {
    const story = getStoryByShareToken(opts.shareToken);
    if (story) {
      if (story.cover_image_id === mediaId) return true;
      if (extractMediaIdsFromStory(story).includes(mediaId)) return true;
    }
  }
  return false;
}

// ============================================================================
// SECURE SHARE TOKENS
// ============================================================================
export function listShareTokensForStory(storyId: string): ShareTokenRecord[] {
  const db = getSqliteDb();
  const rows = db
    .prepare('SELECT id, story_id, token_hash, label, created_at, expires_at, revoked_at FROM share_tokens WHERE story_id = ? ORDER BY created_at DESC')
    .all(storyId) as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    story_id: String(r.story_id),
    token_hash: String(r.token_hash),
    label: r.label ? String(r.label) : null,
    created_at: String(r.created_at),
    expires_at: r.expires_at ? String(r.expires_at) : null,
    revoked_at: r.revoked_at ? String(r.revoked_at) : null,
  }));
}

export function createShareToken(
  storyId: string,
  opts: { label?: string; expiresInDays?: number | null }
): { record: ShareTokenRecord; rawToken: string } {
  const db = getSqliteDb();
  const story = getStoryByIdAdmin(storyId);
  if (!story) throw new NotFoundError('Cerita tidak ditemukan');
  if (story.visibility === 'PRIVATE') {
    throw new ForbiddenError('Cerita berstatus PRIVATE tidak dapat dibagikan. Ubah ke UNLISTED terlebih dahulu.');
  }

  const { rawToken, tokenHash } = generateSecureShareToken();
  const id = crypto.randomUUID();
  const now = new Date();
  const expiresAt =
    opts.expiresInDays && opts.expiresInDays > 0
      ? new Date(now.getTime() + opts.expiresInDays * 86400_000).toISOString()
      : null;

  db.prepare(
    'INSERT INTO share_tokens (id, story_id, token_hash, label, created_at, expires_at, revoked_at) VALUES (?, ?, ?, ?, ?, ?, NULL)'
  ).run(id, storyId, tokenHash, opts.label || null, now.toISOString(), expiresAt);

  logActivity('SHARE_TOKEN', 'share_token', id, `Membuat tautan privat untuk cerita "${story.title}".`);
  const record = listShareTokensForStory(storyId).find((t) => t.id === id)!;
  return { record, rawToken };
}

export function revokeShareToken(tokenId: string): void {
  const db = getSqliteDb();
  const now = new Date().toISOString();
  const res = db.prepare('UPDATE share_tokens SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL').run(now, tokenId);
  if (res.changes === 0) throw new NotFoundError('Token tidak ditemukan atau sudah dicabut');
  logActivity('REVOKE_TOKEN', 'share_token', tokenId, 'Mencabut tautan privat.');
}

export function getStoryByShareToken(rawToken: string): Story | null {
  if (!rawToken || rawToken.length < 16) return null;
  const db = getSqliteDb();
  const tokenHash = hashShareToken(rawToken);
  const tokenRow = db
    .prepare('SELECT id, story_id, expires_at, revoked_at FROM share_tokens WHERE token_hash = ? LIMIT 1')
    .get(tokenHash) as { id: string; story_id: string; expires_at: string | null; revoked_at: string | null } | undefined;

  if (!tokenRow) return null;
  if (!isShareTokenActive(tokenRow)) return null;

  const story = getStoryByIdAdmin(tokenRow.story_id);
  if (!story) return null;
  // Security rule: PRIVATE stories stay strictly owner-only even if a token existed before!
  if (story.visibility === 'PRIVATE' || story.status !== 'PUBLISHED') {
    return null;
  }
  return story;
}

// ============================================================================
// ADMIN DASHBOARD STATS & ACTIVITY LOGS
// ============================================================================
export function getAdminDashboardStats() {
  const db = getSqliteDb();
  const stories = listAllStoriesAdmin();
  const calendar = listAllCalendarEntriesAdmin();
  const monthly = listAllMonthlyReflectionsAdmin();
  const media = listMediaAssets();
  const logs = db
    .prepare('SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 12')
    .all() as Record<string, unknown>[];

  const coveredDates = new Set<string>();
  for (const s of stories) coveredDates.add(s.story_date);
  for (const c of calendar) coveredDates.add(c.start_date);

  return {
    total_stories: stories.length,
    published_stories: stories.filter((s) => s.status === 'PUBLISHED').length,
    draft_stories: stories.filter((s) => s.status === 'DRAFT').length,
    archived_stories: stories.filter((s) => s.status === 'ARCHIVED').length,
    covered_dates: coveredDates.size,
    monthly_reflections: monthly.length,
    total_media: media.length,
    recent_activities: logs.map((l) => ({
      id: String(l.id),
      action: String(l.action),
      entity_type: String(l.entity_type),
      entity_id: l.entity_id ? String(l.entity_id) : null,
      summary: String(l.summary),
      created_at: String(l.created_at),
    })) as ActivityLog[],
  };
}

// ============================================================================
// BACKUP EXPORT & RESTORE
// ============================================================================
export function collectBackupPayload() {
  const stories = listAllStoriesAdmin();
  const calendar_entries = listAllCalendarEntriesAdmin();
  const monthly_reflections = listAllMonthlyReflectionsAdmin();
  const yr = getYearlyReflectionAdmin();
  const yearly_reflections = yr ? [yr] : [];
  const categories = listCategories();
  const templates = listTemplates();
  const settings = getSiteSettings();
  const media_assets = listMediaAssets();

  const media_files: Array<{ media_id: string; archive_path: string; buffer: Buffer }> = [];
  for (const asset of media_assets) {
    const filePath = getMediaFilePath(asset.storage_path);
    if (!fs.existsSync(filePath)) {
      throw new Error(`File media "${asset.original_name}" tidak ditemukan di storage; backup dibatalkan agar tidak tidak lengkap.`);
    }
    media_files.push({
      media_id: asset.id,
      archive_path: path.basename(asset.storage_path),
      buffer: fs.readFileSync(filePath),
    });
  }

  return {
    stories,
    calendar_entries,
    monthly_reflections,
    yearly_reflections,
    categories,
    templates,
    settings,
    media_assets,
    media_files,
  };
}

export function restoreFromParsedBackup(parsed: ParsedBackupArchive): {
  restored: {
    stories: number;
    calendar_entries: number;
    monthly_reflections: number;
    yearly_reflections: number;
    media_assets: number;
  };
} {
  const db = getSqliteDb();
  fs.mkdirSync(getLocalMediaDir(), { recursive: true });

  // Write media files first before DB transaction
  for (const asset of parsed.media_assets) {
    const buf = parsed.media_buffers.get(asset.id);
    if (!buf) {
      throw new Error(`File biner media untuk "${asset.original_name}" tidak ditemukan dalam ZIP.`);
    }
    const dest = getMediaFilePath(asset.storage_path);
    fs.writeFileSync(dest, buf);
  }

  db.exec('BEGIN');
  try {
    // Clear existing content tables cleanly (never touch profiles/auth!)
    db.prepare('DELETE FROM share_tokens').run();
    db.prepare('DELETE FROM story_media').run();
    db.prepare('DELETE FROM story_blocks').run();
    db.prepare('DELETE FROM calendar_entries').run();
    db.prepare('DELETE FROM stories').run();
    db.prepare('DELETE FROM monthly_reflections').run();
    db.prepare('DELETE FROM yearly_reflections').run();
    db.prepare('DELETE FROM media_assets').run();
    db.prepare('DELETE FROM story_categories').run();
    db.prepare('DELETE FROM story_templates').run();

    const insCat = db.prepare(
      'INSERT INTO story_categories (id, name, slug, color, description, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const c of parsed.categories) {
      insCat.run(c.id, c.name, c.slug, c.color, c.description ?? null, c.created_at);
    }

    const insTpl = db.prepare(
      'INSERT INTO story_templates (id, key, name, description, default_blocks) VALUES (?, ?, ?, ?, ?)'
    );
    for (const t of parsed.templates) {
      insTpl.run(t.id, t.key, t.name, t.description, JSON.stringify(t.default_blocks));
    }

    const insMedia = db.prepare(
      `INSERT INTO media_assets (
        id, filename, original_name, storage_path, mime_type, media_kind,
        size_bytes, alt_text, caption, is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const m of parsed.media_assets) {
      insMedia.run(
        m.id,
        m.filename,
        m.original_name,
        m.storage_path,
        m.mime_type,
        m.media_kind,
        m.size_bytes,
        m.alt_text,
        m.caption,
        m.is_demo ? 1 : 0,
        m.created_at,
        m.updated_at
      );
    }

    const insStory = db.prepare(
      `INSERT INTO stories (
        id, title, subtitle, slug, description, cover_image_id, cover_image_url,
        story_date, category_id, tags, template_key, status, visibility,
        is_featured, is_demo, closing_note, created_at, updated_at, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insBlk = db.prepare(
      'INSERT INTO story_blocks (id, story_id, block_type, content, config, order_index) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const s of parsed.stories) {
      insStory.run(
        s.id,
        s.title,
        s.subtitle ?? null,
        s.slug,
        s.description ?? null,
        s.cover_image_id ?? null,
        s.cover_image_url ?? null,
        s.story_date,
        s.category_id ?? null,
        JSON.stringify(s.tags ?? []),
        s.template_key || 'minimal_journal',
        s.status,
        s.visibility,
        s.is_featured ? 1 : 0,
        s.is_demo ? 1 : 0,
        s.closing_note ?? null,
        s.created_at,
        s.updated_at,
        s.published_at ?? null
      );
      s.blocks.forEach((b, idx) => {
        insBlk.run(
          b.id,
          s.id,
          b.block_type,
          JSON.stringify(b.content),
          JSON.stringify(b.config ?? {}),
          idx
        );
      });
      syncStoryMediaLinks(s.id, extractMediaIdsFromStory(s));
    }

    const insCal = db.prepare(
      `INSERT INTO calendar_entries (
        id, story_id, entry_type, label, category_id, indicator_color,
        visibility, start_date, end_date, is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const ce of parsed.calendar_entries) {
      insCal.run(
        ce.id,
        ce.story_id ?? null,
        ce.entry_type,
        ce.label,
        ce.category_id ?? null,
        ce.indicator_color,
        ce.visibility,
        ce.start_date,
        ce.end_date,
        ce.is_demo ? 1 : 0,
        ce.created_at,
        ce.updated_at
      );
    }

    const insMr = db.prepare(
      `INSERT INTO monthly_reflections (
        id, month, year, title, subtitle, cover_image_url, opening_quote,
        quote_attribution, summary, sections, status, visibility, is_demo, created_at, updated_at
      ) VALUES (?, ?, 2026, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const mr of parsed.monthly_reflections) {
      insMr.run(
        mr.id,
        mr.month,
        mr.title,
        mr.subtitle ?? null,
        mr.cover_image_url ?? null,
        mr.opening_quote ?? null,
        mr.quote_attribution ?? null,
        mr.summary ?? null,
        JSON.stringify(mr.sections),
        mr.status,
        mr.visibility,
        mr.is_demo ? 1 : 0,
        mr.created_at,
        mr.updated_at
      );
    }

    const insYr = db.prepare(
      `INSERT INTO yearly_reflections (
        id, year, title, subtitle, cover_image_url, opening_note,
        personal_letter, closing_note, welcome_next_year, chapters,
        status, visibility, is_demo, created_at, updated_at
      ) VALUES (?, 2026, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const yr of parsed.yearly_reflections) {
      insYr.run(
        yr.id,
        yr.title,
        yr.subtitle,
        yr.cover_image_url ?? null,
        yr.opening_note,
        yr.personal_letter,
        yr.closing_note,
        yr.welcome_next_year,
        JSON.stringify(yr.chapters),
        yr.status,
        yr.visibility,
        yr.is_demo ? 1 : 0,
        yr.created_at,
        yr.updated_at
      );
    }

    const st = parsed.settings;
    db.prepare('DELETE FROM site_settings').run();
    db.prepare(
      `INSERT INTO site_settings (
        id, site_title, year_label, tagline, intro_enabled,
        intro_eyebrow, intro_headline, intro_subcopy, default_theme,
        default_story_visibility, meta_description, owner_display_name, footer_note, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      st.id,
      st.site_title,
      st.year_label,
      st.tagline,
      st.intro_enabled ? 1 : 0,
      st.intro_eyebrow,
      st.intro_headline,
      st.intro_subcopy,
      st.default_theme,
      st.default_story_visibility,
      st.meta_description,
      st.owner_display_name,
      st.footer_note,
      new Date().toISOString()
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  logActivity(
    'RESTORE',
    'backup',
    null,
    `Memulihkan arsip dari ZIP (${parsed.stories.length} cerita, ${parsed.media_assets.length} media).`
  );

  return {
    restored: {
      stories: parsed.stories.length,
      calendar_entries: parsed.calendar_entries.length,
      monthly_reflections: parsed.monthly_reflections.length,
      yearly_reflections: parsed.yearly_reflections.length,
      media_assets: parsed.media_assets.length,
    },
  };
}
