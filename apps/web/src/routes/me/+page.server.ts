import { fail, redirect } from '@sveltejs/kit';
import { PUBLIC_API_BASE_URL } from '$app/env/public';
import type { DiscussionSummary, OwnDiscussionSummary, SelfProfile } from '@jipo/contracts';
import { callApi } from '#lib/server/api';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, locals }) => {
  if (!locals.user || !locals.token) {
    throw redirect(303, '/login?next=%2Fme');
  }
  const [profile, discussions, bookmarks] = await Promise.all([
    callApi<SelfProfile>(fetch, PUBLIC_API_BASE_URL, '/v1/me', { token: locals.token }),
    callApi<OwnDiscussionSummary[]>(fetch, PUBLIC_API_BASE_URL, '/v1/me/discussions', {
      token: locals.token,
    }),
    callApi<DiscussionSummary[]>(fetch, PUBLIC_API_BASE_URL, '/v1/me/bookmarks', {
      token: locals.token,
    }),
  ]);
  if (!profile.ok || !profile.data) throw redirect(303, '/login?next=%2Fme');
  return {
    profile: profile.data,
    discussions: discussions.data ?? [],
    bookmarks: bookmarks.data ?? [],
    user: locals.user,
  };
};

export const actions: Actions = {
  updateProfile: async ({ fetch, request, locals }) => {
    if (!locals.token) throw redirect(303, '/login?next=%2Fme');
    const form = await request.formData();
    const toNull = (value: string) => {
      const trimmed = value.trim();
      return trimmed === '' ? null : trimmed;
    };
    const body = {
      displayName: String(form.get('displayName') ?? '').trim() || undefined,
      bio: toNull(String(form.get('bio') ?? '')),
      websiteUrl: toNull(String(form.get('websiteUrl') ?? '')),
      githubUrl: toNull(String(form.get('githubUrl') ?? '')),
    };

    const result = await callApi<SelfProfile>(fetch, PUBLIC_API_BASE_URL, '/v1/me', {
      method: 'PATCH',
      token: locals.token,
      body,
    });
    if (!result.ok) {
      return fail(400, { message: result.message ?? 'Gagal memperbarui profil.' });
    }
    return { saved: true };
  },
};
