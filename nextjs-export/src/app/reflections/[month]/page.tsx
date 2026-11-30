import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function NextJsMonthlyReflectionPage({
  params,
}: {
  params: Promise<{ month: string }>;
}) {
  const { month } = await params;
  const monthNum = Math.min(12, Math.max(1, Number(month) || 1));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let reflection: { title: string; summary: string | null; mood_label: string | null } | null = null;
  if (url && anonKey) {
    const supabase = createClient(url, anonKey);
    const { data } = await supabase
      .from('monthly_reflections')
      .select('title, summary, mood_label')
      .eq('month_number', monthNum)
      .eq('status', 'PUBLISHED')
      .eq('visibility', 'PUBLIC')
      .maybeSingle();
    reflection = data;
  }

  return (
    <main className="min-h-screen bg-[#F4F0E7] text-[#171916] px-6 py-12 max-w-4xl mx-auto space-y-6">
      <Link href="/" className="text-sm underline">
        ← Kembali ke Beranda
      </Link>
      <p className="font-mono text-xs uppercase tracking-widest text-[#9A7C4B]">
        REFLEKSI BULAN {String(monthNum).padStart(2, '0')} · 2026
      </p>
      {reflection ? (
        <>
          <h1 className="font-serif text-4xl font-semibold">{reflection.title}</h1>
          {reflection.mood_label && <p className="font-mono text-xs text-[#76746B]">{reflection.mood_label}</p>}
          {reflection.summary && <p className="text-base leading-relaxed text-[#4A4A43]">{reflection.summary}</p>}
        </>
      ) : (
        <p className="text-sm text-[#4A4A43]">Belum ada refleksi publik untuk bulan ini.</p>
      )}
    </main>
  );
}
