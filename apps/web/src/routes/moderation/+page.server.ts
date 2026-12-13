import { error, fail } from '@sveltejs/kit';
import { PUBLIC_API_BASE_URL } from '$app/env/public';
import type { ModerationAction, Report } from '@jipo/contracts';
import { callApi } from '#lib/server/api';
import type { Actions, PageServerLoad } from './$types';

const TABS = ['reports', 'audit', 'roles'] as const;
const STATUSES = ['open', 'reviewing', 'resolved', 'rejected'] as const;

export const load: PageServerLoad = async ({ fetch, locals, url }) => {
  if (!locals.user) throw error(401, 'Login sebagai moderator diperlukan');
  if (locals.user.role !== 'moderator' && locals.user.role !== 'admin') {
    throw error(403, 'Hanya moderator yang dapat mengakses halaman ini');
  }

  const tab = TABS.includes(url.searchParams.get('tab') as (typeof TABS)[number])
    ? (url.searchParams.get('tab') as (typeof TABS)[number])
    : 'reports';
  const status = STATUSES.includes(url.searchParams.get('status') as (typeof STATUSES)[number])
    ? url.searchParams.get('status')
    : 'open';

  const [reports, actions] = await Promise.all([
    callApi<{ items: Report[]; nextCursor?: string | null } | Report[]>(
      fetch,
      PUBLIC_API_BASE_URL,
      '/v1/moderation/reports',
      { token: locals.token, params: tab === 'reports' ? { status } : {} },
    ),
    callApi<ModerationAction[]>(fetch, PUBLIC_API_BASE_URL, '/v1/moderation/actions', {
      token: locals.token,
      params: { limit: 30 },
    }),
  ]);

  const items = Array.isArray(reports.data)
    ? reports.data
    : ((reports.data as { items?: Report[] })?.items ?? []);

  return { tab, status, reports: items, actions: actions.data ?? [], user: locals.user };
};

async function forward(
  fetchImpl: typeof fetch,
  token: string | null,
  path: string,
  method: string,
  body: unknown,
) {
  if (!token) return { ok: false as const, message: 'Login diperlukan.' };
  const result = await callApi(fetchImpl, PUBLIC_API_BASE_URL, path, {
    method,
    token,
    body,
  });
  if (!result.ok) return { ok: false as const, message: result.message ?? 'Gagal.' };
  return { ok: true as const };
}

export const actions: Actions = {
  reviewReport: async ({ fetch, request, locals }) => {
    const form = await request.formData();
    const reportId = String(form.get('reportId') ?? '');
    const status = String(form.get('status') ?? '');
    if (!reportId || !status) return fail(400, { message: 'Data tidak lengkap.' });
    const result = await forward(
      fetch,
      locals.token,
      `/v1/moderation/reports/${reportId}`,
      'PATCH',
      {
        status,
      },
    );
    if (!result.ok) return fail(400, { message: result.message });
    return { reviewed: true };
  },

  moderateDiscussion: async ({ fetch, request, locals }) => {
    const form = await request.formData();
    const discussionId = String(form.get('discussionId') ?? '');
    const status = String(form.get('status') ?? '');
    const reason = String(form.get('reason') ?? '').trim();
    if (!discussionId || !status || reason.length < 3) {
      return fail(400, { message: 'Status dan alasan (min. 3 karakter) wajib diisi.' });
    }
    const result = await forward(
      fetch,
      locals.token,
      `/v1/moderation/discussions/${discussionId}`,
      'PATCH',
      { status, reason },
    );
    if (!result.ok) return fail(400, { message: result.message });
    return { moderated: true };
  },

  moderateReply: async ({ fetch, request, locals }) => {
    const form = await request.formData();
    const replyId = String(form.get('replyId') ?? '');
    const status = String(form.get('status') ?? '');
    const reason = String(form.get('reason') ?? '').trim();
    if (!replyId || !status || reason.length < 3) {
      return fail(400, { message: 'Status dan alasan (min. 3 karakter) wajib diisi.' });
    }
    const result = await forward(
      fetch,
      locals.token,
      `/v1/moderation/replies/${replyId}`,
      'PATCH',
      {
        status,
        reason,
      },
    );
    if (!result.ok) return fail(400, { message: result.message });
    return { moderated: true };
  },

  changeRole: async ({ fetch, request, locals }) => {
    const form = await request.formData();
    const username = String(form.get('username') ?? '').trim();
    const role = String(form.get('role') ?? '');
    if (!username || !role) return fail(400, { message: 'Username dan role wajib diisi.' });
    const result = await forward(
      fetch,
      locals.token,
      `/v1/moderation/members/${username}`,
      'PATCH',
      {
        role,
      },
    );
    if (!result.ok) return fail(400, { message: result.message });
    return { roleChanged: true };
  },
};
