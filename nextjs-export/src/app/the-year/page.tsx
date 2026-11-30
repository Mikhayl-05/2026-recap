import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function NextJsYearlyReflectionPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let yearly: { title: string; subtitle: string | null; manifesto_quote: string | null } | null = null;
  if (url && anonKey) {
    const supabase = createClient(url, anonKey);
    const { data } = await supabase
      .from('yearly_reflections')
      .select('title, subtitle, manifesto_quote')
      .eq('year', 2026)
      .eq('status', 'PUBLISHED')
      .eq('visibility', 'PUBLIC')
      .maybeSingle();
    yearly = data;
  }

  return (
    <main className="min-h-screen bg-[#171916] text-[#F4F0E7] px-6 py-16 max-w-4xl mx-auto space-y-8">
      <Link href="/" className="text-sm text-[#B99B69] underline">
        ← Kembali ke Beranda
      </Link>
      <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#B99B69]">REFLEKSI AKHIR TAHUN · 2026</p>
      <h1 className="font-serif text-5xl font-semibold">{yearly?.title || 'THE YEAR I LIVED'}</h1>
      {yearly?.subtitle && <p className="text-lg text-[#D4CFC3]">{yearly.subtitle}</p>}
      {yearly?.manifesto_quote && (
        <blockquote className="border-y border-[#F4F0E7]/15 py-6 font-serif italic text-2xl text-[#B99B69]">
          “{yearly.manifesto_quote}”
        </blockquote>
      )}
    </main>
  );
}
