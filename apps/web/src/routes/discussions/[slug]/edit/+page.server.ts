import { fail, redirect } from '@sveltejs/kit';
import { PUBLIC_API_BASE_URL } from '$app/env/public';
import type { Category, DiscussionDetail, OwnDiscussionSummary, Tag } from '@jipo/contracts';
import { callApi } from '#lib/server/api';
import { parseTagsInput } from '#lib/tags';
import { loadApi } from '#lib/api';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, fetch, params }) => {
  if (!locals.user || !locals.token) {
    throw redirect(303, `/login?next=${encodeURIComponent(`/discussions/${params.slug}/edit`)}`);
  }

  // Cari id via daftar milik sendiri (mendukung draft), fallback via publik.
  const mine = await callApi<OwnDiscussionSummary[]>(
    fetch,
    PUBLIC_API_BASE_URL,
    '/v1/me/discussions',
    { token: locals.token },
  );
  const found = mine.data?.find((item) => item.slug === params.slug);
  if (found) {
    const detail = await callApi<DiscussionDetail & { id: string; status: string }>(
      fetch,
      PUBLIC_API_BASE_URL,
      `/v1/discussions/id/${found.id}`,
      { token: locals.token },
    );
    if (!detail.data) throw redirect(303, `/discussions/${params.slug}`);
    const [categories, tags] = await Promise.all([
      loadApi<Category[]>(fetch, '/v1/categories'),
      loadApi<Tag[]>(fetch, '/v1/tags'),
    ]);
    return { record: detail.data, categories, tags };
  }

  let record: DiscussionDetail & { id: string };
  try {
    record = await loadApi<DiscussionDetail & { id: string }>(
      fetch,
      `/v1/discussions/${params.slug}`,
    );
  } catch {
    throw redirect(303, `/discussions/${params.slug}`);
  }
  if (
    record.author.username !== locals.user.username &&
    locals.user.role !== 'moderator' &&
    locals.user.role !== 'admin'
  ) {
    throw redirect(303, `/discussions/${params.slug}`);
  }

  const [categories, tags] = await Promise.all([
    loadApi<Category[]>(fetch, '/v1/categories'),
    loadApi<Tag[]>(fetch, '/v1/tags'),
  ]);

  return { record, categories, tags };
};

export const actions: Actions = {
  default: async ({ fetch, request, locals }) => {
    if (!locals.token) throw redirect(303, '/login');
    const form = await request.formData();
    const discussionId = String(form.get('discussionId') ?? '');
    const tagsRaw = String(form.get('tags') ?? '');
    const values = {
      title: String(form.get('title') ?? '').trim(),
      category: String(form.get('category') ?? ''),
      tags: tagsRaw,
      body: String(form.get('body') ?? ''),
      status: String(form.get('status') ?? 'published') === 'draft' ? 'draft' : 'published',
    };
    if (!discussionId) return fail(400, { message: 'Diskusi tidak dikenal.', values });

    const result = await callApi<DiscussionDetail>(
      fetch,
      PUBLIC_API_BASE_URL,
      `/v1/discussions/${discussionId}`,
      {
        method: 'PATCH',
        token: locals.token,
        body: { ...values, tags: parseTagsInput(tagsRaw) },
      },
    );

    if (!result.ok || !result.data) {
      return fail(400, {
        message: result.message ?? 'Gagal menyimpan perubahan.',
        values,
        fieldErrors: result.fieldErrors,
      });
    }
    throw redirect(303, `/discussions/${result.data.slug}`);
  },
};
