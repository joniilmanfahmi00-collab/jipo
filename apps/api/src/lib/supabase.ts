import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Akses Supabase untuk migrasi Auth + data (M2-penuh).
 *
 * Prinsip: backend TIDAK memakai service role key. Semua query memakai
 * anon key + JWT milik user (`userClient(token)`) sehingga RLS PostgreSQL
 * yang menegakkan otorisasi baris. Hono tetap memeriksa ownership eksplisit
 * sebagai defense-in-depth (lihat docs/AUTHORIZATION_SECURITY.md).
 */

export type AuthProvider = 'local' | 'supabase';

export function authProvider(): AuthProvider {
  if (process.env.AUTH_PROVIDER === 'supabase') return 'supabase';
  return 'local';
}

export function supabaseUrl(): string | null {
  return process.env.SUPABASE_URL ?? null;
}

export function supabaseAnonKey(): string | null {
  return process.env.SUPABASE_ANON_KEY ?? null;
}

export function isSupabaseConfigured(): boolean {
  return supabaseUrl() !== null && supabaseAnonKey() !== null;
}

export function useSupabase(): boolean {
  return authProvider() === 'supabase' && isSupabaseConfigured();
}

let anonClient: SupabaseClient | null = null;

/** Client anon (tanpa user) — untuk signup/login/getUser. */
export function getAnonClient(): SupabaseClient {
  if (anonClient) return anonClient;
  const url = supabaseUrl();
  const key = supabaseAnonKey();
  if (!url || !key) {
    throw new Error('SUPABASE_URL dan SUPABASE_ANON_KEY wajib disetel untuk provider supabase');
  }
  anonClient = createClient(url, key);
  return anonClient;
}

/** Client yang bertindak sebagai user (RLS berlaku). */
export function getUserClient(token: string): SupabaseClient {
  const url = supabaseUrl();
  const key = supabaseAnonKey();
  if (!url || !key) {
    throw new Error('SUPABASE_URL dan SUPABASE_ANON_KEY wajib disetel untuk provider supabase');
  }
  return createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

export interface SupabaseSessionUser {
  id: string;
  email: string | null;
  username: string | null;
  displayName: string | null;
}

/** URL kanonis situs untuk tautan email Auth (reset password). */
export function siteUrlForEmail(): string {
  const raw = process.env.SITE_URL ?? 'http://localhost:5173';
  return raw.replace(/\/$/, '');
}

/**
 * Ganti password user yang sedang login (Supabase Auth).
 * Memakai fetch langsung ke PUT /auth/v1/user dengan JWT milik user —
 * `supabase.auth.updateUser` butuh session object, sedangkan endpoint ini
 * cukup dengan Bearer token.
 */
export async function updateUserPassword(
  token: string,
  newPassword: string,
): Promise<string | null> {
  const url = supabaseUrl();
  const key = supabaseAnonKey();
  if (!url || !key) return 'Konfigurasi Supabase belum lengkap';
  try {
    const response = await fetch(`${url}/auth/v1/user`, {
      method: 'PUT',
      headers: {
        apikey: key,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password: newPassword }),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { msg?: string } | null;
      return body?.msg ?? `Gagal mengganti password (${response.status})`;
    }
    return null;
  } catch {
    return 'Tidak dapat menghubungi layanan autentikasi';
  }
}

/**
 * Verifikasi token Supabase via Auth API (mendukung HS256 legacy maupun
 * JWT signing keys baru — tanpa perlu secret di backend).
 */
export async function verifySupabaseToken(token: string): Promise<SupabaseSessionUser | null> {
  try {
    const { data, error } = await getAnonClient().auth.getUser(token);
    if (error || !data.user) return null;
    const metadata = (data.user.user_metadata ?? {}) as Record<string, unknown>;
    const username = typeof metadata.username === 'string' ? metadata.username : null;
    const displayName =
      typeof metadata.display_name === 'string'
        ? metadata.display_name
        : typeof metadata.displayName === 'string'
          ? metadata.displayName
          : null;
    return {
      id: data.user.id,
      email: data.user.email ?? null,
      username,
      displayName,
    };
  } catch {
    return null;
  }
}
