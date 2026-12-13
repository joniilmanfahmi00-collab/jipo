import { fail } from '@sveltejs/kit';
import { PUBLIC_API_BASE_URL } from '$app/env/public';
import { callApi } from '#lib/server/api';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  if (locals.user) {
    const { redirect } = await import('@sveltejs/kit');
    throw redirect(303, '/me');
  }
  return { next: url.searchParams.get('next') ?? '/' };
};

export const actions: Actions = {
  default: async ({ fetch, request }) => {
    const form = await request.formData();
    const email = String(form.get('email') ?? '').trim();
    if (!email) {
      return fail(400, { message: 'Email wajib diisi.', email });
    }
    const result = await callApi<{ message: string }>(
      fetch,
      PUBLIC_API_BASE_URL,
      '/v1/auth/recovery',
      {
        method: 'POST',
        body: { email },
      },
    );
    return {
      sent: result.ok,
      message:
        result.message ?? 'Jika email terdaftar, tautan reset sudah dikirim. Cek kotak masuk kamu.',
      email,
    };
  },
};
