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
    const turnstileToken = String(form.get('turnstileToken') ?? '') || undefined;
    const values = {
      email: String(form.get('email') ?? '').trim(),
      username: String(form.get('username') ?? '').trim(),
      displayName: String(form.get('displayName') ?? '').trim(),
      password: String(form.get('password') ?? ''),
    };

    if (!values.email || !values.username || !values.displayName || !values.password) {
      return fail(400, {
        message: 'Semua field wajib diisi.',
        values,
        fieldErrors: {} as Record<string, string>,
        verifyEmail: false,
      });
    }

    const result = await callApi<AuthSession>(fetch, PUBLIC_API_BASE_URL, '/v1/auth/signup', {
      method: 'POST',
      body: { ...values, turnstileToken },
    });

    if (!result.ok || !result.data) {
      const status =
        result.status === 409 || result.status === 400 || result.status === 429
          ? result.status
          : 400;
      return fail(status, {
        message: result.message ?? 'Pendaftaran gagal.',
        values: { ...values, password: '' },
        fieldErrors: result.fieldErrors,
        verifyEmail: false,
      });
    }

    // Mode Supabase dengan verifikasi email aktif: belum ada sesi, minta cek email.
    if (!result.data.token) {
      return fail(400, {
        message:
          (result.data as { message?: string }).message ??
          'Pendaftaran diterima. Cek email untuk verifikasi sebelum masuk.',
        values: { ...values, password: '' },
        fieldErrors: {} as Record<string, string>,
        verifyEmail: true,
      });
    }

    setSessionCookie(cookies, result.data.token);
    throw redirect(303, next);
  },
};
