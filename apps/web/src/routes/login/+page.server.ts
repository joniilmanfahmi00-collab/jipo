import { fail, redirect } from '@sveltejs/kit';
import { PUBLIC_API_BASE_URL } from '$app/env/public';
import { callApi, safeNext } from '#lib/server/api';
import { setSessionCookie } from '#lib/server/session';
import type { Actions, PageServerLoad } from './$types';
import type { AuthSession } from '@jipo/contracts';

export const load: PageServerLoad = async ({ locals, url }) => {
  const next = safeNext(url.searchParams.get('next'));
  if (locals.user) throw redirect(303, next === '/' ? '/me' : next);
  return { next };
};

export const actions: Actions = {
  default: async ({ fetch, request, cookies, url }) => {
    const next = safeNext(url.searchParams.get('next'));
    const form = await request.formData();
    const identifier = String(form.get('identifier') ?? '').trim();
    const password = String(form.get('password') ?? '');

    if (!identifier || !password) {
      return fail(400, { message: 'Email/username dan password wajib diisi.', identifier });
    }

    const result = await callApi<AuthSession>(fetch, PUBLIC_API_BASE_URL, '/v1/auth/login', {
      method: 'POST',
      body: { identifier, password },
    });

    if (!result.ok || !result.data) {
      const status = result.status === 429 ? 429 : result.status === 503 ? 503 : 401;
      return fail(status, { message: result.message ?? 'Login gagal.', identifier });
    }

    setSessionCookie(cookies, result.data.token);
    throw redirect(303, next);
  },
};
