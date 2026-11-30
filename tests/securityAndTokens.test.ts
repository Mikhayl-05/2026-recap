import { describe, expect, it } from 'vitest';
import {
  generateSecureShareToken,
  hashPassword,
  hashShareToken,
  isShareTokenActive,
  resolveConfinedPath,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from '../src/lib/auth/crypto';

describe('Keamanan, Auth, dan Share Token', () => {
  it('menghasilkan hash password scrypt yang dapat diverifikasi dengan aman', () => {
    const hash = hashPassword('rahasia-arsip-2026');
    expect(hash).toContain(':');
    expect(verifyPassword('rahasia-arsip-2026', hash)).toBe(true);
    expect(verifyPassword('kata-sandi-salah', hash)).toBe(false);
  });

  it('membuat token berbagi kriptografis dan hanya menyimpan hash SHA-256', () => {
    const { rawToken, tokenHash } = generateSecureShareToken();
    expect(rawToken.length).toBeGreaterThanOrEqual(32);
    expect(tokenHash).toBe(hashShareToken(rawToken));
    expect(tokenHash).not.toBe(rawToken);
  });

  it('menolak token yang sudah dicabut atau kedaluwarsa', () => {
    expect(isShareTokenActive({ revoked_at: null, expires_at: null })).toBe(true);
    expect(isShareTokenActive({ revoked_at: '2026-05-01T00:00:00Z', expires_at: null })).toBe(false);
    expect(
      isShareTokenActive(
        { revoked_at: null, expires_at: '2026-01-01T00:00:00Z' },
        new Date('2026-02-01T00:00:00Z')
      )
    ).toBe(false);
  });

  it('menandatangani dan memverifikasi session token pemilik', () => {
    const token = signSessionToken({ sub: 'owner-1', email: 'owner@test.id', role: 'OWNER' });
    const payload = verifySessionToken(token);
    expect(payload?.sub).toBe('owner-1');
    expect(payload?.role).toBe('OWNER');
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
  });

  it('mencegah path traversal pada sistem berkas lokal', () => {
    expect(() => resolveConfinedPath('/tmp/media', '../../etc/passwd')).toThrow();
    expect(resolveConfinedPath('/tmp/media', 'foto-2026.jpg')).toBe('/tmp/media/foto-2026.jpg');
  });
});
