import type { Context, Next } from 'hono';
import type { AuthUser } from '@jipo/contracts';
import { verifySessionToken } from '../lib/tokens';
import { apiError } from '../lib/http';

declare module 'hono' {
  interface ContextVariableMap {
    user: AuthUser | null;
  }
}

function bearerToken(c: Context): string | null {
  const header = c.req.header('Authorization');
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
  return token;
}

/** Mengisi `c.get('user')`; tidak menolak request anonim. */
export async function authOptional(c: Context, next: Next): Promise<Response | void> {
  const token = bearerToken(c);
  if (!token) {
    c.set('user', null);
    return next();
  }
  const payload = await verifySessionToken(token);
  if (!payload) {
    c.set('user', null);
    return next();
  }
  c.set('user', {
    id: payload.sub,
    username: payload.username,
    displayName: payload.displayName,
    role: payload.role,
  });
  return next();
}

/** Menolak request tanpa sesi valid (401). */
export async function requireAuth(c: Context, next: Next): Promise<Response | void> {
  const token = bearerToken(c);
  if (!token) {
    return apiError(c, 401, 'UNAUTHORIZED', 'Login diperlukan untuk aksi ini');
  }
  const payload = await verifySessionToken(token);
  if (!payload) {
    return apiError(
      c,
      401,
      'UNAUTHORIZED',
      'Sesi tidak valid atau kedaluwarsa. Silakan login ulang',
    );
  }
  c.set('user', {
    id: payload.sub,
    username: payload.username,
    displayName: payload.displayName,
    role: payload.role,
  });
  return next();
}

/** Menolak request yang bukan moderator/admin (403). */
export async function requireModerator(c: Context, next: Next): Promise<Response | void> {
  const user = await authenticate(c);
  if (!user) {
    return apiError(c, 401, 'UNAUTHORIZED', 'Login diperlukan untuk aksi ini');
  }
  if (user.role !== 'moderator' && user.role !== 'admin') {
    return apiError(c, 403, 'FORBIDDEN', 'Hanya moderator yang dapat mengakses area ini');
  }
  c.set('user', user);
  return next();
}

/** Menolak request yang bukan admin (403). */
export async function requireAdmin(c: Context, next: Next): Promise<Response | void> {
  const user = await authenticate(c);
  if (!user) {
    return apiError(c, 401, 'UNAUTHORIZED', 'Login diperlukan untuk aksi ini');
  }
  if (user.role !== 'admin') {
    return apiError(c, 403, 'FORBIDDEN', 'Hanya admin yang dapat melakukan aksi ini');
  }
  c.set('user', user);
  return next();
}

async function authenticate(c: Context): Promise<AuthUser | null> {
  const token = bearerToken(c);
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload) return null;
  return {
    id: payload.sub,
    username: payload.username,
    displayName: payload.displayName,
    role: payload.role,
  };
}

export function clientIp(c: Context): string {
  return (
    c.req.header('cf-connecting-ip') ??
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
}
