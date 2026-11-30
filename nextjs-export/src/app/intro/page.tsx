import Link from 'next/link';

export default function NextJsIntroPage() {
  return (
    <main className="min-h-screen bg-[#171916] text-[#F4F0E7] flex flex-col items-center justify-center px-6 text-center space-y-6">
      <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#B99B69]">2026 · PEMBUKA</p>
      <h1 className="font-serif text-5xl md:text-7xl font-semibold">THE YEAR I LIVED</h1>
      <p className="font-serif italic text-xl text-[#A6A49B]">
        A year of becoming. · 365 days. Countless moments. One story.
      </p>
      <div className="pt-4 flex gap-4">
        <Link href="/" className="bg-[#B99B69] text-[#171916] px-6 py-3 text-xs font-semibold uppercase tracking-widest">
          Masuk ke Tahun 2026
        </Link>
        <Link href="/calendar" className="border border-[#F4F0E7]/20 px-6 py-3 text-xs uppercase tracking-widest">
          Buka Kalender
        </Link>
      </div>
    </main>
  );
}
