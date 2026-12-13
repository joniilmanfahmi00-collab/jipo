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
