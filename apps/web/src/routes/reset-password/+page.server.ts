import { fail, redirect } from '@sveltejs/kit';
import { PUBLIC_API_BASE_URL } from '$app/env/public';
import { callApi, safeNext } from '#lib/server/api';
import { setSessionCookie } from '#lib/server/session';
import type { Actions, PageServerLoad } from './$types';
import type { AuthSession } from '@jipo/contracts';

export const load: PageServerLoad = async ({ locals, url }) => {
  if (locals.user) throw redirect(303, '/me');
  return { code: url.searchParams.get('code') ?? '', next: safeNext(url.searchParams.get('next')) };
};

export const actions: Actions = {
  default: async ({ fetch, request, cookies, url }) => {
    const next = safeNext(url.searchParams.get('next'));
    const form = await request.formData();
    const code = String(form.get('code') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const passwordConfirm = String(form.get('passwordConfirm') ?? '');

    if (!code) return fail(400, { message: 'Tautan reset tidak valid.', code });
    if (password.length < 8) {
      return fail(400, { message: 'Password minimal 8 karakter.', code });
    }
    if (password !== passwordConfirm) {
      return fail(400, { message: 'Konfirmasi password tidak sama.', code });
    }

    const result = await callApi<AuthSession>(
      fetch,
      PUBLIC_API_BASE_URL,
      '/v1/auth/recovery/confirm',
      {
        method: 'POST',
        body: { code, password },
      },
    );

    if (!result.ok || !result.data?.token) {
      return fail(400, { message: result.message ?? 'Reset gagal. Minta tautan baru.', code });
    }

    setSessionCookie(cookies, result.data.token);
    throw redirect(303, next === '/' ? '/me' : next);
  },
};
