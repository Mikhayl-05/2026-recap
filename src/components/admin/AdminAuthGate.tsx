import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useArchiveSession } from '../../hooks/useArchiveSession';
import { Button, Card, Input } from '../ui/primitives';
import { BlurFadeReveal } from '../motion/TextChoreography';

interface AdminAuthGateProps {
  children: React.ReactNode;
}

export function AdminAuthGate({ children }: AdminAuthGateProps) {
  const { authStatus, setSessionToken } = useArchiveSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('Pemilik Arsip');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!authStatus) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <p className="font-mono-meta text-xs tracking-widest text-[var(--text-muted)]">
          MEMERIKSA SESI PEMILIK...
        </p>
      </div>
    );
  }

  if (authStatus.authenticated) {
    return <>{children}</>;
  }

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, display_name: displayName }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal mengaktifkan akun pemilik');
      setSessionToken(json.token, json.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal masuk');
      setSessionToken(json.token, json.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-6 py-12">
      <BlurFadeReveal immediate className="w-full max-w-md">
        <Card className="w-full p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono-meta text-xs text-[#B99B69]">
              {authStatus.needs_claim ? <ShieldCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              <span>{authStatus.needs_claim ? 'INISIALISASI PEMILIK ARSIP' : 'AKSES STUDIO KREATOR'}</span>
            </div>
            <h1 className="font-editorial text-3xl font-medium">
              {authStatus.needs_claim ? 'Klaim Akun Pemilik Pertama' : 'Masuk sebagai Pemilik'}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {authStatus.needs_claim
                ? 'Pendaftaran publik dinonaktifkan. Tetapkan satu akun pemilik arsip untuk mengelola cerita, kalender, media, dan backup.'
                : 'Halaman ini dilindungi. Hanya pemilik arsip 2026 yang dapat mengakses Studio Kreator.'}
            </p>
          </div>

          <form onSubmit={authStatus.needs_claim ? handleClaim : handleLogin} className="space-y-4">
            {authStatus.needs_claim && (
              <div className="space-y-1.5">
                <label htmlFor="owner-name" className="text-xs font-medium text-[var(--text-secondary)]">
                  Nama Tampilan Pemilik
                </label>
                <Input
                  id="owner-name"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nama pemilik arsip"
                />
              </div>
            )}

            {!authStatus.uses_env_passcode && (
              <div className="space-y-1.5">
                <label htmlFor="owner-email" className="text-xs font-medium text-[var(--text-secondary)]">
                  Email Pemilik
                </label>
                <Input
                  id="owner-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pemilik@domain.com"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="owner-password" className="text-xs font-medium text-[var(--text-secondary)]">
                {authStatus.uses_env_passcode ? 'Passcode Admin (dari Environment)' : 'Kata Sandi (min. 8 karakter)'}
              </label>
              <Input
                id="owner-password"
                type="password"
                required
                minLength={authStatus.uses_env_passcode ? 1 : 8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <AnimatePresence>
              {error && (
                <motion.p
                  key={error}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="alert"
                  className="text-xs text-[#8B2E2E] dark:text-red-400 font-medium"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <Button type="submit" variant="gold" className="w-full" disabled={submitting}>
              {submitting
                ? 'Memproses...'
                : authStatus.needs_claim
                ? 'Aktifkan Akun Pemilik'
                : 'Masuk ke Studio Kreator'}
            </Button>
          </form>
        </Card>
      </BlurFadeReveal>
    </div>
  );
}
