import type { Handle, HandleFetch } from '@sveltejs/kit/hooks';
import { env } from 'cloudflare:workers';
import { PUBLIC_API_BASE_URL } from '$app/env/public';
import { SESSION_COOKIE } from '#lib/server/session';

/**
 * Di Cloudflare, Worker tidak boleh fetch Worker lain via URL publik pada
 * zone yang sama (error 1042). Bila service binding `API` tersedia,
 * arahkan semua panggilan ke API base URL melalui binding tersebut.
 * Binding dibaca dari `cloudflare:workers` (cara resmi adapter).
 */
export const handleFetch: HandleFetch = async ({ request, fetch }) => {
  const binding = (
    env as unknown as {
      API?: { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> };
    }
  ).API;
  if (binding && request.url.startsWith(PUBLIC_API_BASE_URL)) {
    return binding.fetch(request);
  }
  return fetch(request);
};

/**
 * Baca sesi dari cookie httpOnly dan isi `event.locals`.
 * Verifikasi dilakukan via API `/v1/me` agar web tidak perlu tahu secret JWT.
 */
export const handle: Handle = async ({ event, resolve }) => {
  const token = event.cookies.get(SESSION_COOKIE);
  event.locals.token = token ?? null;
  event.locals.user = null;

  if (token) {
    try {
      const response = await event.fetch(`${PUBLIC_API_BASE_URL}/v1/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const body = (await response.json()) as {
          data: {
            id: string;
            username: string;
            displayName: string;
            role: string;
            avatarUrl?: string | null;
          };
        };
        const user = body.data;
        if (
          user &&
          typeof user.id === 'string' &&
          typeof user.username === 'string' &&
          typeof user.displayName === 'string' &&
          (user.role === 'member' || user.role === 'moderator' || user.role === 'admin')
        ) {
          event.locals.user = {
            id: user.id,
            username: user.username,
            displayName: user.displayName,
            role: user.role,
            avatarUrl: typeof user.avatarUrl === 'string' ? user.avatarUrl : null,
          };
        }
      } else if (response.status === 401) {
        // Token tidak valid — hapus agar tidak dikirim berulang.
        event.cookies.delete(SESSION_COOKIE, { path: '/' });
        event.locals.token = null;
      }
    } catch {
      // API tidak terjangkau: anggap anonim, jangan blokir halaman publik.
    }
  }

  return resolve(event);
};
