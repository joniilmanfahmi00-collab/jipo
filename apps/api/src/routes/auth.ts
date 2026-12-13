import { Hono } from 'hono';
import type { AuthUser } from '@jipo/contracts';
import {
  authUserFromMember,
  createMember,
  findMemberByEmailOrUsername,
  getPasswordHash,
  isEmailTaken,
  isUsernameTaken,
  setPasswordHash,
} from '../database/repository';
import {
  getSelfProfile,
  listBookmarks,
  listOwnDiscussions,
  setAvatarPath,
  updateMemberProfile,
} from '../database/provider';
import { hashPassword, verifyPassword } from '../lib/password';
import { signRecoveryToken, signSessionToken, verifySessionToken } from '../lib/tokens';
import {
  avatarExtension,
  avatarUrlFor,
  isR2Configured,
  MAX_AVATAR_BYTES,
  uploadAvatar,
} from '../lib/avatars';
import {
  getAnonClient,
  siteUrlForEmail,
  updateUserPassword,
  useSupabase,
  verifySupabaseToken,
} from '../lib/supabase';
import { checkRateLimit } from '../lib/rate-limit';
import { verifyTurnstile } from '../lib/turnstile';
import {
  changePasswordSchema,
  loginSchema,
  recoveryConfirmSchema,
  recoveryRequestSchema,
  signupSchema,
  updateProfileSchema,
} from '../lib/validation';
import { clientIp, getBearerToken, requireAuth } from '../middleware/auth';
import {
  conflict,
  internalError,
  rateLimited,
  serviceUnavailable,
  unauthorized,
  validationError,
} from '../lib/http';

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

function toAuthUser(profile: {
  id: string;
  username: string;
  displayName: string;
  role: AuthUser['role'];
}): AuthUser {
  return {
    id: profile.id,
    username: profile.username,
    displayName: profile.displayName,
    role: profile.role,
  };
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

  if (await isUsernameTaken(input.username)) {
    return conflict(c, 'Username sudah dipakai. Pilih username lain');
  }

  if (useSupabase()) {
    const { data, error } = await getAnonClient().auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: { username: input.username, display_name: input.displayName },
      },
    });
    if (error) {
      if (error.message.toLowerCase().includes('already registered')) {
        return conflict(c, 'Email sudah terdaftar. Silakan masuk');
      }
      return validationError(c, `Pendaftaran gagal: ${error.message}`);
    }
    if (!data.session || !data.user) {
      // Verifikasi email aktif: user harus klik tautan dulu.
      return c.json(
        {
          data: {
            message: 'Pendaftaran diterima. Cek email untuk verifikasi sebelum masuk.',
          },
        },
        202,
      );
    }
    const profile = await getSelfProfile(data.user.id, data.user.email ?? input.email);
    if (!profile) return internalError(c);
    return c.json(
      {
        data: {
          user: toAuthUser(profile),
          token: data.session.access_token,
          expiresAt: new Date((data.session.expires_at ?? 0) * 1000).toISOString(),
        },
      },
      201,
    );
  }

  if (await isEmailTaken(input.email)) {
    return conflict(c, 'Email sudah terdaftar. Silakan masuk');
  }

  const member = await createMember({
    username: input.username,
    displayName: input.displayName,
    email: input.email,
    passwordHash: hashPassword(input.password),
  });

  const user = await authUserFromMember(member);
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

  if (useSupabase()) {
    const identifier = parsed.data.identifier.trim();
    if (!identifier.includes('@')) {
      return validationError(
        c,
        'Masuk dengan email pada mode Supabase (username hanya untuk tampilan)',
      );
    }
    const { data, error } = await getAnonClient().auth.signInWithPassword({
      email: identifier.toLowerCase(),
      password: parsed.data.password,
    });
    if (error || !data.session || !data.user) {
      const message = (error?.message ?? '').toLowerCase();
      if (message.includes('email not confirmed')) {
        return unauthorized(c, 'Email belum diverifikasi. Cek kotak masuk email kamu');
      }
      return unauthorized(c, 'Email atau password salah');
    }
    const profile = await getSelfProfile(data.user.id, data.user.email ?? identifier);
    if (!profile) return unauthorized(c, 'Sesi tidak valid. Silakan login ulang');
    return c.json({
      data: {
        user: toAuthUser(profile),
        token: data.session.access_token,
        expiresAt: new Date((data.session.expires_at ?? 0) * 1000).toISOString(),
      },
    });
  }

  const member = await findMemberByEmailOrUsername(parsed.data.identifier);
  if (!member) {
    return unauthorized(c, 'Email/username atau password salah');
  }
  const passwordHash = await getPasswordHash(member.id);
  if (!passwordHash || !verifyPassword(parsed.data.password, passwordHash)) {
    return unauthorized(c, 'Email/username atau password salah');
  }

  const user: AuthUser = await authUserFromMember(member);
  const { token, expiresAt } = await signSessionToken({
    sub: member.id,
    username: member.username,
    displayName: member.displayName,
    role: member.role,
  });

  return c.json({ data: { user, token, expiresAt } });
});

authRoutes.post('/auth/logout', (c) => c.body(null, 204));

authRoutes.get('/me', requireAuth, async (c) => {
  const user = c.get('user') as AuthUser;
  let email: string | null = null;
  if (useSupabase()) {
    const session = await verifySupabaseToken(getBearerToken(c) ?? '');
    email = session?.email ?? null;
  }
  const profile = await getSelfProfile(user.id, email);
  if (!profile) return unauthorized(c, 'Sesi tidak valid. Silakan login ulang');
  return c.json({ data: profile });
});

authRoutes.patch('/me', requireAuth, async (c) => {
  const user = c.get('user') as AuthUser;
  const parsed = updateProfileSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Data profil tidak valid', parsed.error.issues);
  }
  const token = getBearerToken(c) ?? undefined;
  const updated = await updateMemberProfile(user.id, parsed.data, token);
  if (!updated) return unauthorized(c, 'Sesi tidak valid. Silakan login ulang');
  let email: string | null = null;
  if (useSupabase()) {
    const session = await verifySupabaseToken(getBearerToken(c) ?? '');
    email = session?.email ?? null;
  }
  return c.json({ data: await getSelfProfile(user.id, email) });
});

authRoutes.get('/me/discussions', requireAuth, async (c) => {
  const user = c.get('user') as AuthUser;
  const member = await findMemberByEmailOrUsername(user.username);
  const username = member?.username ?? user.username;
  const token = getBearerToken(c) ?? undefined;
  return c.json({ data: await listOwnDiscussions(username, token) });
});

authRoutes.get('/me/bookmarks', requireAuth, async (c) => {
  const user = c.get('user') as AuthUser;
  const member = await findMemberByEmailOrUsername(user.username);
  const username = member?.username ?? user.username;
  const token = getBearerToken(c) ?? undefined;
  return c.json({ data: await listBookmarks(username, token) });
});

authRoutes.post('/me/avatar', requireAuth, async (c) => {
  const user = c.get('user') as AuthUser;
  const token = getBearerToken(c);

  if (!isR2Configured()) {
    return serviceUnavailable(c, 'Upload avatar belum dikonfigurasi (R2 belum disetel)');
  }
  if (!token) return unauthorized(c, 'Sesi tidak valid');

  const form = await c.req.parseBody().catch(() => null);
  const file = form?.['avatar'] as unknown;
  if (!(file instanceof File) || file.size === 0) {
    return validationError(c, 'Pilih file gambar terlebih dahulu');
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return validationError(c, 'Ukuran gambar maksimal 2MB');
  }
  const ext = avatarExtension(file.type);
  if (!ext) {
    return validationError(c, 'Format gambar tidak didukung (jpeg/png/webp/gif)');
  }

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return validationError(c, 'Gagal membaca file');
  }

  let key: string;
  try {
    ({ key } = await uploadAvatar(user.id, bytes, file.type));
  } catch {
    return internalError(c);
  }

  const updated = await setAvatarPath(user.id, key, token);
  if (!updated) return internalError(c);
  return c.json({ data: { avatarUrl: avatarUrlFor(key), path: key } });
});

// ---------------------------------------------------------------------------
// Password reset (M5)
// ---------------------------------------------------------------------------

authRoutes.post('/auth/recovery', async (c) => {
  const ip = clientIp(c);
  const gate = rateLimitOrReject(`recovery:${ip}`, 5, 60 * 60 * 1000);
  if (!gate.allowed) return rateLimited(c, gate.retryAfter);

  const parsed = recoveryRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Email tidak valid', parsed.error.issues);
  }

  if (useSupabase()) {
    // Supabase tidak membocorkan apakah email terdaftar — selalu 200.
    await getAnonClient().auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${siteUrlForEmail()}/reset-password`,
    });
    return c.json({
      data: { message: 'Jika email terdaftar, tautan reset sudah dikirim. Cek kotak masuk kamu.' },
    });
  }

  // Mode lokal dev-only: tanpa email provider. Token dicetak ke log server
  // agar alur tetap bisa diuji; JANGAN lakukan ini di production.
  const member = await findMemberByEmailOrUsername(parsed.data.email);
  if (!member) {
    return c.json({
      data: { message: 'Jika email terdaftar, tautan reset sudah dikirim. Cek kotak masuk kamu.' },
    });
  }
  const { token } = await signRecoveryToken({
    sub: member.id,
    username: member.username,
    displayName: member.displayName,
    role: member.role,
  });
  console.log(`[dev-only] recovery link untuk ${member.email}: /reset-password?code=${token}`);
  return c.json({
    data: {
      message: 'Mode lokal: token reset dicetak di log server (dev-only).',
      code: token,
    },
  });
});

authRoutes.post('/auth/recovery/confirm', async (c) => {
  const parsed = recoveryConfirmSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Data reset tidak valid', parsed.error.issues);
  }

  if (useSupabase()) {
    const { data, error } = await getAnonClient().auth.exchangeCodeForSession(parsed.data.code);
    if (error || !data.session) {
      return validationError(c, 'Tautan reset tidak valid atau kedaluwarsa. Minta tautan baru.');
    }
    const updateError = await updateUserPassword(data.session.access_token, parsed.data.password);
    if (updateError) {
      return validationError(c, `Gagal mengatur password: ${updateError}`);
    }
    const profile = await getSelfProfile(data.user.id, data.user.email ?? null);
    if (!profile) return internalError(c);
    return c.json({
      data: {
        user: toAuthUser(profile),
        token: data.session.access_token,
        expiresAt: new Date((data.session.expires_at ?? 0) * 1000).toISOString(),
      },
    });
  }

  const payload = await verifySessionToken(parsed.data.code);
  if (!payload) {
    return validationError(c, 'Tautan reset tidak valid atau kedaluwarsa. Minta tautan baru.');
  }
  const member = await findMemberByEmailOrUsername(payload.username);
  if (!member || member.id !== payload.sub) {
    return unauthorized(c, 'Sesi reset tidak valid');
  }
  const ok = setPasswordHash(member.id, hashPassword(parsed.data.password));
  if (!ok) return internalError(c);
  const { token, expiresAt } = await signSessionToken({
    sub: member.id,
    username: member.username,
    displayName: member.displayName,
    role: member.role,
  });
  return c.json({ data: { user: await authUserFromMember(member), token, expiresAt } });
});

authRoutes.patch('/me/password', requireAuth, async (c) => {
  const user = c.get('user') as AuthUser;
  const token = getBearerToken(c);
  if (!token) return unauthorized(c, 'Sesi tidak valid');
  const parsed = changePasswordSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Password tidak valid', parsed.error.issues);
  }

  if (useSupabase()) {
    const updateError = await updateUserPassword(token, parsed.data.password);
    if (updateError) return validationError(c, `Gagal mengganti password: ${updateError}`);
    return c.json({ data: { changed: true } });
  }

  const ok = setPasswordHash(user.id, hashPassword(parsed.data.password));
  if (!ok) return unauthorized(c, 'Sesi tidak valid');
  return c.json({ data: { changed: true } });
});
