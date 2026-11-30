import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedBrowserClient: SupabaseClient | null = null;

export function getSupabaseConfig() {
  const viteEnv =
    typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: Record<string, string> }).env
      : undefined;
  const nodeEnv = typeof process !== 'undefined' ? process.env : undefined;
  const url =
    viteEnv?.VITE_SUPABASE_URL ||
    nodeEnv?.NEXT_PUBLIC_SUPABASE_URL ||
    nodeEnv?.SUPABASE_URL ||
    '';
  const anonKey =
    viteEnv?.VITE_SUPABASE_ANON_KEY ||
    nodeEnv?.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    nodeEnv?.SUPABASE_ANON_KEY ||
    '';
  return { url, anonKey, configured: Boolean(url && anonKey) };
}

export function getSupabaseBrowserClient(): SupabaseClient | null {
  const { url, anonKey, configured } = getSupabaseConfig();
  if (!configured) return null;
  if (!cachedBrowserClient) {
    cachedBrowserClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return cachedBrowserClient;
}
