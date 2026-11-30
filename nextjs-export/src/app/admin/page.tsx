import Link from 'next/link';

export default function NextJsAdminEntryPage() {
  return (
    <main className="min-h-screen bg-[#171916] text-[#F4F0E7] flex items-center justify-center p-6">
      <div className="max-w-lg border border-[#F4F0E7]/15 bg-[#20221E] p-8 space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-[#B99B69]">CREATOR STUDIO</p>
        <h1 className="font-serif text-3xl font-semibold">Studio Kurator Arsip 2026</h1>
        <p className="text-sm text-[#D4CFC3]">
          Hubungkan Supabase Auth (Single-Owner Policy) melalui variabel lingkungan Vercel dan jalankan migrasi SQL
          di folder <code>supabase/</code> untuk mengaktifkan Creator Studio penuh.
        </p>
        <Link href="/" className="inline-block border border-[#B99B69] px-4 py-2 text-xs uppercase tracking-widest text-[#B99B69]">
          Kembali ke Beranda
        </Link>
      </div>
    </main>
  );
}
