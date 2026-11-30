import {
  countMarkedDaysInMonth2026,
  MONTH_NAMES_ID,
  MONTH_SHORT_ID,
} from '../calendar/calendar2026';
import {
  DEMO_CALENDAR_ENTRIES,
  DEMO_MONTHLY_REFLECTIONS,
  DEMO_STORIES,
  DEMO_YEARLY_REFLECTION,
  INITIAL_CATEGORIES,
  INITIAL_SETTINGS,
  MONTH_COVER_MAP,
} from '../seed/demoData';

export async function fetchApiJsonWithFallback<T>(url: string, buildFallback: () => T): Promise<T> {
  try {
    const res = await fetch(url);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return buildFallback();
    }
    return (await res.json()) as T;
  } catch {
    return buildFallback();
  }
}

function getPublicDemoStories() {
  return DEMO_STORIES.filter((s) => s.status === 'PUBLISHED' && s.visibility === 'PUBLIC').sort((a, b) =>
    a.story_date.localeCompare(b.story_date)
  );
}

function getPublicDemoEntries() {
  return DEMO_CALENDAR_ENTRIES.filter((e) => e.visibility === 'PUBLIC');
}

function getPublicDemoReflections() {
  return DEMO_MONTHLY_REFLECTIONS.filter((r) => r.status === 'PUBLISHED' && r.visibility === 'PUBLIC');
}

export function getFallbackOverview() {
  const settings = INITIAL_SETTINGS;
  const stories = getPublicDemoStories();
  const entries = getPublicDemoEntries();
  const reflections = getPublicDemoReflections();
  const yearly =
    DEMO_YEARLY_REFLECTION.status === 'PUBLISHED' && DEMO_YEARLY_REFLECTION.visibility === 'PUBLIC'
      ? DEMO_YEARLY_REFLECTION
      : null;

  const reflectionMonths = new Set(reflections.map((r) => r.month));
  const months = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const prefix = `2026-${String(month).padStart(2, '0')}`;
    const monthStories = stories.filter((s) => s.story_date.startsWith(prefix));
    const markedDays = countMarkedDaysInMonth2026(month, entries, stories);
    const ref = reflections.find((r) => r.month === month);
    const fallback = MONTH_COVER_MAP[month];

    return {
      month,
      name: MONTH_NAMES_ID[i],
      short_name: MONTH_SHORT_ID[i],
      cover_image_url: ref?.cover_image_url || monthStories[0]?.cover_image_url || fallback.cover,
      description: ref?.subtitle || fallback.description,
      story_count: monthStories.length,
      marked_days_count: markedDays,
      has_reflection: reflectionMonths.has(month),
    };
  });

  const coveredDays = new Set<string>();
  for (const s of stories) coveredDays.add(s.story_date);

  return {
    settings,
    months,
    featured_stories: stories.filter((s) => s.is_featured).slice(0, 4),
    recent_stories: stories.slice(0, 6),
    categories: INITIAL_CATEGORIES,
    yearly_preview: yearly
      ? {
          title: yearly.title,
          subtitle: yearly.subtitle,
          opening_note: yearly.opening_note,
          cover_image_url: yearly.cover_image_url,
        }
      : null,
    stats: {
      total_stories: stories.length,
      total_reflections: reflections.length,
      covered_days: coveredDays.size,
      total_days: 365,
    },
  };
}

export function getFallbackCalendar() {
  return {
    stories: getPublicDemoStories(),
    entries: getPublicDemoEntries(),
    categories: INITIAL_CATEGORIES,
    reflections: getPublicDemoReflections().map((r) => ({ month: r.month, title: r.title })),
  };
}

export function getFallbackMonthlyReflection(month: number) {
  const safeMonth = Math.min(12, Math.max(1, month));
  const monthPrefix = `2026-${String(safeMonth).padStart(2, '0')}`;
  const reflection = getPublicDemoReflections().find((r) => r.month === safeMonth) || null;
  const stories = getPublicDemoStories().filter((s) => s.story_date.startsWith(monthPrefix));
  return {
    month: safeMonth,
    reflection,
    stories,
  };
}

export function getFallbackTheYear() {
  const yearly =
    DEMO_YEARLY_REFLECTION.status === 'PUBLISHED' && DEMO_YEARLY_REFLECTION.visibility === 'PUBLIC'
      ? DEMO_YEARLY_REFLECTION
      : null;
  const stories = getPublicDemoStories();
  const reflections = getPublicDemoReflections();
  const entries = getPublicDemoEntries();
  const months = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const prefix = `2026-${String(month).padStart(2, '0')}`;
    const ms = stories.filter((s) => s.story_date.startsWith(prefix));
    const ref = reflections.find((r) => r.month === month);
    return {
      month,
      name: MONTH_NAMES_ID[i],
      story_count: ms.length,
      marked_days: countMarkedDaysInMonth2026(month, entries, stories),
      summary: ref?.summary || MONTH_COVER_MAP[month].description,
      cover_image_url: ref?.cover_image_url || ms[0]?.cover_image_url || MONTH_COVER_MAP[month].cover,
    };
  });

  return {
    yearly,
    months,
    featured_stories: stories.filter((s) => s.is_featured).slice(0, 6),
    total_stories: stories.length,
  };
}
