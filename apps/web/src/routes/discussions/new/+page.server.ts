import { fail, redirect } from '@sveltejs/kit';
import { PUBLIC_API_BASE_URL } from '$app/env/public';
import type { Category, DiscussionDetail, Tag } from '@jipo/contracts';
import { callApi } from '#lib/server/api';
import { parseTagsInput } from '#lib/tags';
import { loadApi } from '#lib/api';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
  if (!locals.user) {
    const next = `/discussions/new${url.search}`;
    throw redirect(303, `/login?next=${encodeURIComponent(next)}`);
  }
  const [categories, tags] = await Promise.all([
    loadApi<Category[]>(fetch, '/v1/categories'),
    loadApi<Tag[]>(fetch, '/v1/tags'),
  ]);
  return { categories, tags, user: locals.user };
};

export const actions: Actions = {
  default: async ({ fetch, request, locals }) => {
    if (!locals.token) throw redirect(303, '/login?next=%2Fdiscussions%2Fnew');
    const form = await request.formData();
    const tagsRaw = String(form.get('tags') ?? '');
    const values = {
      title: String(form.get('title') ?? '').trim(),
      category: String(form.get('category') ?? ''),
      tags: tagsRaw,
      body: String(form.get('body') ?? ''),
      status: String(form.get('status') ?? 'published') === 'draft' ? 'draft' : 'published',
    };

    const result = await callApi<DiscussionDetail>(fetch, PUBLIC_API_BASE_URL, '/v1/discussions', {
      method: 'POST',
      token: locals.token,
      body: {
        ...values,
        tags: parseTagsInput(tagsRaw),
        turnstileToken: String(form.get('turnstileToken') ?? '') || undefined,
      },
    });

    if (!result.ok || !result.data) {
      return fail(result.status === 503 ? 503 : 400, {
        message: result.message ?? 'Gagal membuat diskusi.',
        values,
        fieldErrors: result.fieldErrors,
      });
    }

    throw redirect(303, `/discussions/${result.data.slug}`);
  },
};
