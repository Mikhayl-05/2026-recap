import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

const MONTHS_2026 = [
  { num: 1, name: 'Januari', q: 'Q1' },
  { num: 2, name: 'Februari', q: 'Q1' },
  { num: 3, name: 'Maret', q: 'Q1' },
  { num: 4, name: 'April', q: 'Q2' },
  { num: 5, name: 'Mei', q: 'Q2' },
  { num: 6, name: 'Juni', q: 'Q2' },
  { num: 7, name: 'Juli', q: 'Q3' },
  { num: 8, name: 'Agustus', q: 'Q3' },
  { num: 9, name: 'September', q: 'Q3' },
  { num: 10, name: 'Oktober', q: 'Q4' },
  { num: 11, name: 'November', q: 'Q4' },
  { num: 12, name: 'Desember', q: 'Q4' },
];

export default async function NextJsHomePage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let publishedCount = 0;
  if (url && anonKey) {
    const supabase = createClient(url, anonKey);
    const { count } = await supabase
      .from('stories')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'PUBLISHED')
      .eq('visibility', 'PUBLIC');
    publishedCount = count ?? 0;
  }

  return (
    <div className="min-h-screen bg-[#F4F0E7] text-[#171916]">
      <header className="border-b border-[#171916]/12 bg-[#F4F0E7]/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="font-serif text-lg font-semibold tracking-wider">
            THE YEAR I LIVED
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm text-[#4A4A43]">
            <Link href="/intro">Pembuka</Link>
            <Link href="/">Beranda</Link>
            <Link href="/calendar">Kalender 2026</Link>
            <Link href="/reflections/1">Refleksi Bulanan</Link>
            <Link href="/the-year">The Year</Link>
            <Link href="/admin">Creator Studio</Link>
          </nav>
          <Link
            href="/calendar"
            className="bg-[#171916] px-4 py-2 text-xs font-medium uppercase tracking-widest text-[#F4F0E7]"
          >
            Buka Kalender
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-14 space-y-14">
        <section className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#9A7C4B]">
            2026 ARCHIVE · NEXT.JS APP ROUTER
          </p>
          <h1 className="font-serif text-5xl md:text-6xl font-semibold tracking-tight">
            THE YEAR I LIVED
          </h1>
          <p className="font-serif italic text-xl text-[#4A4A43]">
            A year of becoming. · 365 days. Countless moments. One story.
          </p>
          <p className="text-sm text-[#4A4A43]">
            Cerita publik terindeks di Supabase: <strong className="font-mono">{publishedCount}</strong>
          </p>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MONTHS_2026.map((m) => (
            <Link
              key={m.num}
              href={`/calendar?month=${m.num}`}
              className="border border-[#171916]/12 bg-[#FAF7F1] p-5 hover:border-[#9A7C4B] transition-colors"
            >
              <div className="flex items-center justify-between font-mono text-xs text-[#76746B]">
                <span>{String(m.num).padStart(2, '0')} · 2026</span>
                <span>{m.q}</span>
              </div>
              <h2 className="mt-2 font-serif text-2xl font-semibold">{m.name}</h2>
            </Link>
          ))}
        </section>
      </main>
    </div>
  );
}
