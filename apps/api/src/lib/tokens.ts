import { sign as honoSign, verify as honoVerify } from 'hono/jwt';
import type { MemberRole } from '@jipo/contracts';

export interface TokenPayload {
  sub: string;
  username: string;
  displayName: string;
  role: MemberRole;
  exp?: number;
}

const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;

function jwtSecret(): string {
  const secret = process.env.AUTH_JWT_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_JWT_SECRET belum disetel (minimal 16 karakter)');
  }
  // Secret dev-only. Jangan pernah dipakai di produksi.
  return 'dev-only-insecure-secret-ganti-di-prod';
}

export async function signSessionToken(payload: Omit<TokenPayload, 'exp'>): Promise<{
  token: string;
  expiresAt: string;
}> {
  const expiresAtSeconds = Math.floor(Date.now() / 1000) + SEVEN_DAYS_SECONDS;
  const token = await honoSign({ ...payload, exp: expiresAtSeconds }, jwtSecret(), 'HS256');
  return { token, expiresAt: new Date(expiresAtSeconds * 1000).toISOString() };
}

/** Token reset password lokal (dev-only): berlaku 15 menit, sekali pakai secara logis. */
export async function signRecoveryToken(payload: Omit<TokenPayload, 'exp'>): Promise<{
  token: string;
  expiresAt: string;
}> {
  const expiresAtSeconds = Math.floor(Date.now() / 1000) + 15 * 60;
  const token = await honoSign(
    { ...payload, purpose: 'account-recovery', exp: expiresAtSeconds },
    jwtSecret(),
    'HS256',
  );
  return { token, expiresAt: new Date(expiresAtSeconds * 1000).toISOString() };
}

export async function verifySessionToken(token: string): Promise<TokenPayload | null> {
  try {
    const decoded = (await honoVerify(token, jwtSecret(), 'HS256')) as unknown;
    if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) return null;
    const { sub, username, displayName, role } = decoded as Record<string, unknown>;
    if (
      typeof sub !== 'string' ||
      typeof username !== 'string' ||
      typeof displayName !== 'string' ||
      (role !== 'member' && role !== 'moderator' && role !== 'admin')
    ) {
      return null;
    }
    return { sub, username, displayName, role };
  } catch {
    return null;
  }
}
