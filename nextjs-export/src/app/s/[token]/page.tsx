import type { Metadata } from 'next';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ShareTokenServerPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return (
      <main className="min-h-screen bg-[#171916] text-[#F4F0E7] flex items-center justify-center p-6">
        <p className="text-sm">Konfigurasi Supabase belum lengkap pada server.</p>
      </main>
    );
  }

  const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
  const tokenHash = crypto.createHash('sha256').update(token, 'utf8').digest('hex');

  const { data: tokenRow } = await supabase
    .from('share_tokens')
    .select('id, story_id, expires_at, revoked_at')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  const isExpired =
    tokenRow?.expires_at ? new Date(tokenRow.expires_at).getTime() <= Date.now() : false;

  if (!tokenRow || tokenRow.revoked_at || isExpired) {
    return (
      <main className="min-h-screen bg-[#171916] text-[#F4F0E7] flex items-center justify-center p-6">
        <p className="text-sm">Tautan privat tidak valid, telah kedaluwarsa, atau sudah dicabut.</p>
      </main>
    );
  }

  const { data: story } = await supabase
    .from('stories')
    .select('id, title, subtitle, story_date, status, visibility, closing_note, story_blocks(*)')
    .eq('id', tokenRow.story_id)
    .maybeSingle();

  if (!story || story.status !== 'PUBLISHED' || story.visibility === 'PRIVATE') {
    return (
      <main className="min-h-screen bg-[#171916] text-[#F4F0E7] flex items-center justify-center p-6">
        <p className="text-sm">Cerita tidak tersedia untuk dibagikan.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#171916] text-[#F4F0E7] py-12 px-6">
      <article className="mx-auto max-w-3xl space-y-6">
        <p className="text-xs tracking-widest text-[#B99B69]">{story.story_date} · TAUTAN PRIVAT</p>
        <h1 className="text-4xl font-serif">{story.title}</h1>
        {story.subtitle && <p className="text-[#A6A49B]">{story.subtitle}</p>}
      </article>
    </main>
  );
}
