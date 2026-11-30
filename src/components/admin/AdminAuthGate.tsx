import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useArchiveSession } from '../../hooks/useArchiveSession';
import { Button, Card, Input } from '../ui/primitives';
import { BlurFadeReveal, ScrambleText } from '../motion/TextChoreography';
import { TiltSpotlightCard } from '../motion/InteractivePrimitives';
import { AmbientParticlesCanvas } from '../motion/AmbientParticlesCanvas';
import { useMotionSettings } from '../motion/MotionProvider';

interface AdminAuthGateProps {
  children: React.ReactNode;
}

export function AdminAuthGate({ children }: AdminAuthGateProps) {
  const { authStatus, setSessionToken } = useArchiveSession();
  const { prefersReducedMotion } = useMotionSettings();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('Pemilik Arsip');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!authStatus) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 p-6">
        <motion.svg
          aria-hidden="true"
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          className="text-[#B99B69]"
          animate={prefersReducedMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 8, ease: 'linear', repeat: Infinity }}
        >
          <circle cx="18" cy="18" r="16" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" opacity="0.55" />
          <circle cx="18" cy="18" r="9" stroke="currentColor" strokeWidth="1" opacity="0.8" />
        </motion.svg>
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
    <div className="relative overflow-hidden min-h-[78dvh] flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
      <AmbientParticlesCanvas
        density={20}
        color="185, 155, 105"
        connectLines
        className="opacity-65"
      />
      <BlurFadeReveal immediate className="relative z-10 w-full max-w-md">
        <TiltSpotlightCard maxTilt={2} spotlightColor="rgba(185, 155, 105, 0.14)">
          <Card className="w-full p-5 sm:p-8 space-y-5 sm:space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-mono-meta text-xs text-[#B99B69]">
                <motion.span
                  initial={prefersReducedMotion ? false : { scale: 0.8, rotate: -10 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                >
                  {authStatus.needs_claim ? <ShieldCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                </motion.span>
                <ScrambleText
                  text={authStatus.needs_claim ? 'INISIALISASI PEMILIK ARSIP' : 'AKSES STUDIO KREATOR'}
                  immediate
                  durationMs={550}
                />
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
        </TiltSpotlightCard>
      </BlurFadeReveal>
    </div>
  );
}
