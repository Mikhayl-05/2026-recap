import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import {
  DEMO_CALENDAR_ENTRIES,
  DEMO_MONTHLY_REFLECTIONS,
  DEMO_STORIES,
  DEMO_YEARLY_REFLECTION,
  INITIAL_CATEGORIES,
  INITIAL_SETTINGS,
  INITIAL_TEMPLATES,
} from '../seed/demoData';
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
import { resolveConfinedPath } from '../auth/crypto';

const BUNDLED_DATA_DIR = path.resolve(process.cwd(), 'data');
const IS_SERVERLESS_RUNTIME = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NOW_REGION
);
const DEFAULT_RUNTIME_DATA_DIR = IS_SERVERLESS_RUNTIME
  ? path.join(os.tmpdir(), 'the-year-i-lived-2026')
  : BUNDLED_DATA_DIR;

export function getDbPath(): string {
  return process.env.ARCHIVE_DB_PATH
    ? path.resolve(process.env.ARCHIVE_DB_PATH)
    : path.join(DEFAULT_RUNTIME_DATA_DIR, 'archive.db');
}

export function getLocalMediaDir(): string {
  return process.env.ARCHIVE_MEDIA_DIR
    ? path.resolve(process.env.ARCHIVE_MEDIA_DIR)
    : path.join(DEFAULT_RUNTIME_DATA_DIR, 'media');
}

let dbInstance: DatabaseSync | null = null;

export function getSqliteDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const dbPath = getDbPath();
  const mediaDir = getLocalMediaDir();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.mkdirSync(mediaDir, { recursive: true });

  // On serverless cold starts, seed /tmp DB from bundled read-only data/archive.db if available
  if (IS_SERVERLESS_RUNTIME && !fs.existsSync(dbPath)) {
    const bundledDb = path.join(BUNDLED_DATA_DIR, 'archive.db');
    if (fs.existsSync(bundledDb)) {
      try {
        fs.copyFileSync(bundledDb, dbPath);
      } catch {
        // Fallback to creating a fresh SQLite DB and seeding demo records below
      }
    }
  }

  const db = new DatabaseSync(dbPath);
  try {
    db.exec('PRAGMA journal_mode = WAL;');
  } catch {
    // Some serverless /tmp mounts may not support WAL mode
  }
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL DEFAULT 'Pemilik Arsip',
      bio TEXT NOT NULL DEFAULT '',
      avatar_url TEXT,
      role TEXT NOT NULL DEFAULT 'OWNER' CHECK (role IN ('OWNER')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS story_categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      storage_path TEXT NOT NULL UNIQUE,
      mime_type TEXT NOT NULL,
      media_kind TEXT NOT NULL CHECK (media_kind IN ('image', 'video')),
      size_bytes INTEGER NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      caption TEXT NOT NULL DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS story_templates (
      id TEXT PRIMARY KEY,
      key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      default_blocks TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS stories (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT,
      slug TEXT NOT NULL UNIQUE,
      description TEXT,
      cover_image_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
      cover_image_url TEXT,
      story_date TEXT NOT NULL CHECK (story_date >= '2026-01-01' AND story_date <= '2026-12-31'),
      category_id TEXT REFERENCES story_categories(id) ON DELETE SET NULL,
      tags TEXT NOT NULL DEFAULT '[]',
      template_key TEXT NOT NULL DEFAULT 'minimal_journal',
      status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
      visibility TEXT NOT NULL DEFAULT 'PRIVATE' CHECK (visibility IN ('PUBLIC', 'UNLISTED', 'PRIVATE')),
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_demo INTEGER NOT NULL DEFAULT 0,
      closing_note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      published_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_stories_date ON stories(story_date);
    CREATE INDEX IF NOT EXISTS idx_stories_status_vis ON stories(status, visibility);

    CREATE TABLE IF NOT EXISTS story_blocks (
      id TEXT PRIMARY KEY,
      story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
      block_type TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '{}',
      config TEXT NOT NULL DEFAULT '{}',
      order_index INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_story_blocks_story ON story_blocks(story_id, order_index);

    CREATE TABLE IF NOT EXISTS story_media (
      story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
      media_id TEXT NOT NULL REFERENCES media_assets(id) ON DELETE RESTRICT,
      PRIMARY KEY (story_id, media_id)
    );

    CREATE TABLE IF NOT EXISTS calendar_entries (
      id TEXT PRIMARY KEY,
      story_id TEXT REFERENCES stories(id) ON DELETE CASCADE,
      entry_type TEXT NOT NULL CHECK (entry_type IN ('SINGLE_DAY', 'DATE_RANGE', 'WEEKLY_ENTRY')),
      label TEXT NOT NULL,
      category_id TEXT REFERENCES story_categories(id) ON DELETE SET NULL,
      indicator_color TEXT NOT NULL DEFAULT '#B99B69',
      visibility TEXT NOT NULL DEFAULT 'PRIVATE' CHECK (visibility IN ('PUBLIC', 'UNLISTED', 'PRIVATE')),
      start_date TEXT NOT NULL CHECK (start_date >= '2026-01-01' AND start_date <= '2026-12-31'),
      end_date TEXT NOT NULL CHECK (end_date >= '2026-01-01' AND end_date <= '2026-12-31' AND end_date >= start_date),
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_calendar_dates ON calendar_entries(start_date, end_date);

    CREATE TABLE IF NOT EXISTS monthly_reflections (
      id TEXT PRIMARY KEY,
      month INTEGER NOT NULL UNIQUE CHECK (month >= 1 AND month <= 12),
      year INTEGER NOT NULL DEFAULT 2026 CHECK (year = 2026),
      title TEXT NOT NULL,
      subtitle TEXT,
      cover_image_url TEXT,
      opening_quote TEXT,
      quote_attribution TEXT,
      summary TEXT,
      sections TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
      visibility TEXT NOT NULL DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC', 'UNLISTED', 'PRIVATE')),
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS yearly_reflections (
      id TEXT PRIMARY KEY,
      year INTEGER NOT NULL UNIQUE DEFAULT 2026 CHECK (year = 2026),
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      cover_image_url TEXT,
      opening_note TEXT NOT NULL DEFAULT '',
      personal_letter TEXT NOT NULL DEFAULT '',
      closing_note TEXT NOT NULL DEFAULT '',
      welcome_next_year TEXT NOT NULL DEFAULT '',
      chapters TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
      visibility TEXT NOT NULL DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC', 'UNLISTED', 'PRIVATE')),
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      id TEXT PRIMARY KEY,
      site_title TEXT NOT NULL,
      year_label TEXT NOT NULL,
      tagline TEXT NOT NULL,
      intro_enabled INTEGER NOT NULL DEFAULT 1,
      intro_eyebrow TEXT NOT NULL,
      intro_headline TEXT NOT NULL,
      intro_subcopy TEXT NOT NULL,
      default_theme TEXT NOT NULL DEFAULT 'mixed',
      default_story_visibility TEXT NOT NULL DEFAULT 'PRIVATE',
      meta_description TEXT NOT NULL DEFAULT '',
      owner_display_name TEXT NOT NULL DEFAULT 'Pemilik Arsip',
      footer_note TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS share_tokens (
      id TEXT PRIMARY KEY,
      story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      label TEXT,
      created_at TEXT NOT NULL,
      expires_at TEXT,
      revoked_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_share_tokens_hash ON share_tokens(token_hash);

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  seedSqliteIfEmpty(db);
  dbInstance = db;
  return db;
}

function seedSqliteIfEmpty(db: DatabaseSync) {
  const catCount = db.prepare('SELECT COUNT(*) as c FROM story_categories').get() as { c: number };
  if (catCount.c === 0) {
    const insertCat = db.prepare(
      'INSERT INTO story_categories (id, name, slug, color, description, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const c of INITIAL_CATEGORIES) {
      insertCat.run(c.id, c.name, c.slug, c.color, c.description, c.created_at);
    }
  }

  const tplCount = db.prepare('SELECT COUNT(*) as c FROM story_templates').get() as { c: number };
  if (tplCount.c === 0) {
    const insertTpl = db.prepare(
      'INSERT INTO story_templates (id, key, name, description, default_blocks) VALUES (?, ?, ?, ?, ?)'
    );
    for (const t of INITIAL_TEMPLATES) {
      insertTpl.run(t.id, t.key, t.name, t.description, JSON.stringify(t.default_blocks));
    }
  }

  const settingsCount = db.prepare('SELECT COUNT(*) as c FROM site_settings').get() as { c: number };
  if (settingsCount.c === 0) {
    const s = INITIAL_SETTINGS;
    db.prepare(
      `INSERT INTO site_settings (
        id, site_title, year_label, tagline, intro_enabled,
        intro_eyebrow, intro_headline, intro_subcopy, default_theme,
        default_story_visibility, meta_description, owner_display_name, footer_note, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      s.id,
      s.site_title,
      s.year_label,
      s.tagline,
      s.intro_enabled ? 1 : 0,
      s.intro_eyebrow,
      s.intro_headline,
      s.intro_subcopy,
      s.default_theme,
      s.default_story_visibility,
      s.meta_description,
      s.owner_display_name,
      s.footer_note,
      s.updated_at
    );
  }

  const storyCount = db.prepare('SELECT COUNT(*) as c FROM stories').get() as { c: number };
  if (storyCount.c === 0) {
    const insertStory = db.prepare(
      `INSERT INTO stories (
        id, title, subtitle, slug, description, cover_image_id, cover_image_url,
        story_date, category_id, tags, template_key, status, visibility,
        is_featured, is_demo, closing_note, created_at, updated_at, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertBlock = db.prepare(
      'INSERT INTO story_blocks (id, story_id, block_type, content, config, order_index) VALUES (?, ?, ?, ?, ?, ?)'
    );

    for (const st of DEMO_STORIES) {
      insertStory.run(
        st.id,
        st.title,
        st.subtitle,
        st.slug,
        st.description,
        st.cover_image_id,
        st.cover_image_url,
        st.story_date,
        st.category_id,
        JSON.stringify(st.tags),
        st.template_key,
        st.status,
        st.visibility,
        st.is_featured ? 1 : 0,
        st.is_demo ? 1 : 0,
        st.closing_note,
        st.created_at,
        st.updated_at,
        st.published_at
      );
      for (const blk of st.blocks) {
        insertBlock.run(
          blk.id,
          st.id,
          blk.block_type,
          JSON.stringify(blk.content),
          JSON.stringify(blk.config ?? {}),
          blk.order_index
        );
      }
    }

    const insertCal = db.prepare(
      `INSERT INTO calendar_entries (
        id, story_id, entry_type, label, category_id, indicator_color,
        visibility, start_date, end_date, is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const ce of DEMO_CALENDAR_ENTRIES) {
      insertCal.run(
        ce.id,
        ce.story_id,
        ce.entry_type,
        ce.label,
        ce.category_id,
        ce.indicator_color,
        ce.visibility,
        ce.start_date,
        ce.end_date,
        ce.is_demo ? 1 : 0,
        ce.created_at,
        ce.updated_at
      );
    }

    const insertMonthly = db.prepare(
      `INSERT INTO monthly_reflections (
        id, month, year, title, subtitle, cover_image_url, opening_quote,
        quote_attribution, summary, sections, status, visibility, is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const mr of DEMO_MONTHLY_REFLECTIONS) {
      insertMonthly.run(
        mr.id,
        mr.month,
        mr.year,
        mr.title,
        mr.subtitle,
        mr.cover_image_url,
        mr.opening_quote,
        mr.quote_attribution,
        mr.summary,
        JSON.stringify(mr.sections),
        mr.status,
        mr.visibility,
        mr.is_demo ? 1 : 0,
        mr.created_at,
        mr.updated_at
      );
    }

    const yr = DEMO_YEARLY_REFLECTION;
    db.prepare(
      `INSERT INTO yearly_reflections (
        id, year, title, subtitle, cover_image_url, opening_note,
        personal_letter, closing_note, welcome_next_year, chapters,
        status, visibility, is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      yr.id,
      yr.year,
      yr.title,
      yr.subtitle,
      yr.cover_image_url,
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

    db.prepare(
      'INSERT INTO activity_logs (id, action, entity_type, entity_id, summary, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      crypto.randomUUID(),
      'SEED',
      'system',
      null,
      'Inisialisasi arsip 2026 dengan data demonstrasi [DEMO].',
      new Date().toISOString()
    );
  }
}

export function mapStoryRow(row: Record<string, unknown>, blocks: StoryBlock[]): Story {
  return {
    id: String(row.id),
    title: String(row.title),
    subtitle: row.subtitle ? String(row.subtitle) : null,
    slug: String(row.slug),
    description: row.description ? String(row.description) : null,
    cover_image_id: row.cover_image_id ? String(row.cover_image_id) : null,
    cover_image_url: row.cover_image_url ? String(row.cover_image_url) : null,
    story_date: String(row.story_date),
    category_id: row.category_id ? String(row.category_id) : null,
    category_name: row.category_name ? String(row.category_name) : null,
    category_color: row.category_color ? String(row.category_color) : null,
    tags: JSON.parse(String(row.tags || '[]')) as string[],
    template_key: String(row.template_key || 'minimal_journal'),
    status: row.status as Story['status'],
    visibility: row.visibility as Story['visibility'],
    is_featured: Boolean(row.is_featured),
    is_demo: Boolean(row.is_demo),
    closing_note: row.closing_note ? String(row.closing_note) : null,
    blocks,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    published_at: row.published_at ? String(row.published_at) : null,
  };
}

export function extractMediaIdsFromStory(story: {
  cover_image_id?: string | null;
  blocks: StoryBlock[];
}): string[] {
  const ids = new Set<string>();
  if (story.cover_image_id) ids.add(story.cover_image_id);
  for (const b of story.blocks) {
    if (b.block_type === 'image' && b.content.media_id) ids.add(b.content.media_id);
    if (b.block_type === 'video' && b.content.media_id) ids.add(b.content.media_id);
    if (b.block_type === 'gallery') {
      for (const item of b.content.items) {
        if (item.media_id) ids.add(item.media_id);
      }
    }
  }
  return Array.from(ids);
}

export function getMediaFilePath(storagePath: string): string {
  return resolveConfinedPath(getLocalMediaDir(), path.basename(storagePath));
}
