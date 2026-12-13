import { Hono } from 'hono';
import type { AuthUser } from '@jipo/contracts';
import {
  authUserFromMember,
  createMember,
  findMemberByEmailOrUsername,
  getPasswordHash,
  getSelfProfile,
  isEmailTaken,
  isUsernameTaken,
  listBookmarks,
  listOwnDiscussions,
  updateMemberProfile,
} from '../database/repository';
import { hashPassword, verifyPassword } from '../lib/password';
import { signSessionToken } from '../lib/tokens';
import { checkRateLimit } from '../lib/rate-limit';
import { verifyTurnstile } from '../lib/turnstile';
import { loginSchema, signupSchema, updateProfileSchema } from '../lib/validation';
import { clientIp, requireAuth } from '../middleware/auth';
import { conflict, rateLimited, unauthorized, validationError } from '../lib/http';

export const authRoutes = new Hono();

function rateLimitOrReject(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: true } | { allowed: false; retryAfter: number } {
  const result = checkRateLimit(key, { limit, windowMs });
  if (!result.allowed) {
    const retryAfter = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
    return { allowed: false, retryAfter };
  }
  return { allowed: true };
}

authRoutes.post('/auth/signup', async (c) => {
  const ip = clientIp(c);
  const gate = rateLimitOrReject(`signup:${ip}`, 20, 60 * 60 * 1000);
  if (!gate.allowed) return rateLimited(c, gate.retryAfter);

  const parsed = signupSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Data pendaftaran tidak valid', parsed.error.issues);
  }
  const input = parsed.data;

  const turnstile = await verifyTurnstile(input.turnstileToken, ip);
  if (!turnstile.ok) {
    return validationError(c, 'Verifikasi anti-bot gagal. Coba lagi');
  }

  if (isEmailTaken(input.email)) {
    return conflict(c, 'Email sudah terdaftar. Silakan masuk');
  }
  if (isUsernameTaken(input.username)) {
    return conflict(c, 'Username sudah dipakai. Pilih username lain');
  }

  const member = createMember({
    username: input.username,
    displayName: input.displayName,
    email: input.email,
    passwordHash: hashPassword(input.password),
  });

  const user = authUserFromMember(member);
  const { token, expiresAt } = await signSessionToken({
    sub: member.id,
    username: member.username,
    displayName: member.displayName,
    role: member.role,
  });

  return c.json({ data: { user, token, expiresAt } }, 201);
});

authRoutes.post('/auth/login', async (c) => {
  const ip = clientIp(c);
  const gate = rateLimitOrReject(`login:${ip}`, 30, 60 * 1000);
  if (!gate.allowed) return rateLimited(c, gate.retryAfter);

  const parsed = loginSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Data login tidak valid', parsed.error.issues);
  }

  const member = findMemberByEmailOrUsername(parsed.data.identifier);
  if (!member) {
    return unauthorized(c, 'Email/username atau password salah');
  }
  const passwordHash = getPasswordHash(member.id);
  if (!passwordHash || !verifyPassword(parsed.data.password, passwordHash)) {
    return unauthorized(c, 'Email/username atau password salah');
  }

  const user: AuthUser = authUserFromMember(member);
  const { token, expiresAt } = await signSessionToken({
    sub: member.id,
    username: member.username,
    displayName: member.displayName,
    role: member.role,
  });

  return c.json({ data: { user, token, expiresAt } });
});

authRoutes.post('/auth/logout', (c) => c.body(null, 204));

authRoutes.get('/me', requireAuth, (c) => {
  const user = c.get('user') as AuthUser;
  const profile = getSelfProfile(user.id);
  if (!profile) return unauthorized(c, 'Sesi tidak valid. Silakan login ulang');
  return c.json({ data: profile });
});

authRoutes.patch('/me', requireAuth, async (c) => {
  const user = c.get('user') as AuthUser;
  const parsed = updateProfileSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Data profil tidak valid', parsed.error.issues);
  }
  const updated = updateMemberProfile(user.id, parsed.data);
  if (!updated) return unauthorized(c, 'Sesi tidak valid. Silakan login ulang');
  return c.json({ data: getSelfProfile(user.id) });
});

authRoutes.get('/me/discussions', requireAuth, (c) => {
  const user = c.get('user') as AuthUser;
  const member = findMemberByEmailOrUsername(user.username);
  const username = member?.username ?? user.username;
  return c.json({ data: listOwnDiscussions(username) });
});

authRoutes.get('/me/bookmarks', requireAuth, (c) => {
  const user = c.get('user') as AuthUser;
  const member = findMemberByEmailOrUsername(user.username);
  const username = member?.username ?? user.username;
  return c.json({ data: listBookmarks(username) });
});
