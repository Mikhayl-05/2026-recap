import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function NextJsCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; date?: string }>;
}) {
  const sp = await searchParams;
  const month = Number(sp.month || 1);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let stories: Array<{ id: string; title: string; story_date: string; subtitle: string | null }> = [];
  if (url && anonKey) {
    const supabase = createClient(url, anonKey);
    const { data } = await supabase
      .from('stories')
      .select('id, title, story_date, subtitle')
      .eq('status', 'PUBLISHED')
      .eq('visibility', 'PUBLIC')
      .order('story_date', { ascending: true });
    stories = data ?? [];
  }

  return (
    <main className="min-h-screen bg-[#F4F0E7] text-[#171916] px-6 py-12 max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between border-b border-[#171916]/12 pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#9A7C4B]">KALENDER 2026 · BULAN {month}</p>
          <h1 className="font-serif text-4xl font-semibold mt-1">Penjelajah Kalender 2026</h1>
        </div>
        <Link href="/" className="text-sm underline">
          Kembali ke Beranda
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {stories.length === 0 ? (
          <p className="text-sm text-[#4A4A43]">
            Belum ada cerita publik yang terbaca dari Supabase (atau konfigurasi env belum diisi).
          </p>
        ) : (
          stories.map((st) => (
            <div key={st.id} className="border border-[#171916]/12 bg-[#FAF7F1] p-5">
              <p className="font-mono text-xs text-[#76746B]">{st.story_date}</p>
              <h2 className="font-serif text-2xl font-semibold mt-1">{st.title}</h2>
              {st.subtitle && <p className="text-sm text-[#4A4A43] mt-1">{st.subtitle}</p>}
            </div>
          ))
        )}
      </div>
    </main>
  );
}
