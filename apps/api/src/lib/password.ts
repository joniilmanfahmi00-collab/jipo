/**
 * Password hashing lokal untuk pengembangan (dev/test saja).
 *
 * PENTING: file ini memakai `node:crypto` (scrypt) dan HANYA untuk provider
 * auth lokal sementara sebelum Supabase Auth tersedia (lihat ADR-009).
 * Di produksi (Cloudflare Workers + Supabase Auth), file ini TIDAK dipakai:
 * verifikasi password dan penerbitan JWT ditangani Supabase Auth.
 */
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const KEY_LENGTH = 32;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, KEY_LENGTH).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt' || !parts[1] || !parts[2]) return false;
  const salt = parts[1];
  const expected = Buffer.from(parts[2], 'hex');
  let actual: Buffer;
  try {
    actual = scryptSync(password, salt, expected.length);
  } catch {
    return false;
  }
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}
