import { fail, redirect } from '@sveltejs/kit';
import type { DiscussionDetail, Reply, VoteState } from '@jipo/contracts';
import { loadApi, siteUrl } from '#lib/api';
import { PUBLIC_API_BASE_URL } from '$app/env/public';
import { callApi } from '#lib/server/api';
import { renderMarkdown } from '#lib/markdown';
import { serializeJsonLd, truncate } from '#lib/seo';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params, locals }) => {
  const discussion = await loadApi<DiscussionDetail>(fetch, `/v1/discussions/${params.slug}`);
  const replies = await loadApi<Reply[]>(fetch, `/v1/discussions/${params.slug}/replies`);

  const bodyHtml = renderMarkdown(discussion.body);
  const repliesWithHtml = replies.map((reply) => ({
    ...reply,
    bodyHtml: renderMarkdown(reply.body),
    canEdit:
      !!locals.user &&
      (reply.author.username === locals.user.username ||
        locals.user.role === 'moderator' ||
        locals.user.role === 'admin'),
  }));

  // Jawaban diterima tampil paling atas.
  if (discussion.acceptedReplyId) {
    repliesWithHtml.sort((a, b) => {
      if (a.id === discussion.acceptedReplyId) return -1;
      if (b.id === discussion.acceptedReplyId) return 1;
      return 0;
    });
  }

  const jsonLd = serializeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'DiscussionForumPosting',
    headline: discussion.title,
    // Google mewajibkan salah satu dari text/image/video untuk
    // DiscussionForumPosting. `text` = ringkasan teks polos dari isi.
    text: discussion.excerpt,
    datePublished: discussion.publishedAt,
    author: {
      '@type': 'Person',
      name: discussion.author.displayName,
      url: `${siteUrl()}/members/${discussion.author.username}`,
    },
    url: `${siteUrl()}/discussions/${discussion.slug}`,
    interactionStatistic: {
      '@type': 'InteractionCounter',
      interactionType: 'https://schema.org/CommentAction',
      userInteractionCount: replies.length,
    },
  });

  const user = locals.user;
  const isOwner = !!user && discussion.author.username === user.username;
  const canEditDiscussion = isOwner || user?.role === 'moderator' || user?.role === 'admin';
  const canAccept =
    !!user &&
    (isOwner || user.role === 'moderator' || user.role === 'admin') &&
    discussion.status !== 'locked';

  const voteMap: Record<string, { voted: boolean; voteCount: number }> = {};
  let bookmarked = false;
  if (locals.token) {
    const lookup = await callApi<VoteState[]>(fetch, PUBLIC_API_BASE_URL, '/v1/votes/lookup', {
      method: 'POST',
      token: locals.token,
      body: {
        items: [
          { targetType: 'discussion', targetId: discussion.id },
          ...replies.map((reply) => ({ targetType: 'reply' as const, targetId: reply.id })),
        ],
      },
    });
    for (const state of lookup.data ?? []) {
      voteMap[state.targetId] = { voted: state.voted, voteCount: state.voteCount };
    }
    const bookmark = await callApi<{ bookmarked: boolean }>(
      fetch,
      PUBLIC_API_BASE_URL,
      `/v1/discussions/${discussion.id}/bookmark`,
      { token: locals.token },
    );
    bookmarked = bookmark.data?.bookmarked ?? false;
  }

  return {
    discussion,
    bodyHtml,
    replies: repliesWithHtml,
    jsonLd,
    path: `/discussions/${discussion.slug}`,
    description: truncate(discussion.excerpt, 155),
    user,
    isOwner,
    canEditDiscussion: canEditDiscussion && discussion.status !== 'locked',
    canDeleteDiscussion: isOwner || user?.role === 'admin',
    canAccept,
    voteMap,
    bookmarked,
  };
};

export const actions: Actions = {
  reply: async ({ fetch, request, locals, params }) => {
    if (!locals.token)
      throw redirect(303, `/login?next=${encodeURIComponent(`/discussions/${params.slug}`)}`);
    const form = await request.formData();
    const discussionId = String(form.get('discussionId') ?? '');
    const body = String(form.get('body') ?? '');
    if (!discussionId) return fail(400, { replyError: 'Diskusi tidak dikenal.' });
    if (body.trim().length < 2)
      return fail(400, { replyError: 'Balasan minimal 2 karakter.', replyBody: body });

    const result = await callApi(
      fetch,
      PUBLIC_API_BASE_URL,
      `/v1/discussions/${discussionId}/replies`,
      {
        method: 'POST',
        token: locals.token,
        body: {
          body,
          turnstileToken: String(form.get('turnstileToken') ?? '') || undefined,
        },
      },
    );
    if (!result.ok) {
      return fail(result.status === 503 ? 503 : 400, {
        replyError: result.message ?? 'Gagal mengirim balasan.',
        replyBody: body,
      });
    }
    return { replied: true };
  },

  editReply: async ({ fetch, request, locals }) => {
    if (!locals.token) return fail(401, { replyError: 'Login diperlukan.' });
    const form = await request.formData();
    const replyId = String(form.get('replyId') ?? '');
    const body = String(form.get('body') ?? '');
    if (!replyId || body.trim().length < 2) {
      return fail(400, { replyError: 'Balasan minimal 2 karakter.', editReplyId: replyId });
    }
    const result = await callApi(fetch, PUBLIC_API_BASE_URL, `/v1/replies/${replyId}`, {
      method: 'PATCH',
      token: locals.token,
      body: { body },
    });
    if (!result.ok) {
      return fail(400, {
        replyError: result.message ?? 'Gagal mengubah balasan.',
        editReplyId: replyId,
      });
    }
    return { editedReply: replyId };
  },

  deleteReply: async ({ fetch, request, locals }) => {
    if (!locals.token) return fail(401, { replyError: 'Login diperlukan.' });
    const form = await request.formData();
    const replyId = String(form.get('replyId') ?? '');
    if (!replyId) return fail(400, { replyError: 'Balasan tidak dikenal.' });
    const result = await callApi(fetch, PUBLIC_API_BASE_URL, `/v1/replies/${replyId}`, {
      method: 'DELETE',
      token: locals.token,
    });
    if (!result.ok) return fail(400, { replyError: result.message ?? 'Gagal menghapus balasan.' });
    return { deletedReply: replyId };
  },

  deleteDiscussion: async ({ fetch, request, locals }) => {
    if (!locals.token) throw redirect(303, '/login');
    const form = await request.formData();
    const discussionId = String(form.get('discussionId') ?? '');
    if (!discussionId) return fail(400, { discussionError: 'Diskusi tidak dikenal.' });
    const result = await callApi(fetch, PUBLIC_API_BASE_URL, `/v1/discussions/${discussionId}`, {
      method: 'DELETE',
      token: locals.token,
    });
    if (!result.ok)
      return fail(400, { discussionError: result.message ?? 'Gagal menghapus diskusi.' });
    throw redirect(303, '/discussions');
  },

  reportDiscussion: async ({ fetch, request, locals }) => {
    if (!locals.token) return fail(401, { reportError: 'Login diperlukan untuk melaporkan.' });
    const form = await request.formData();
    const discussionId = String(form.get('discussionId') ?? '');
    const reasonCode = String(form.get('reasonCode') ?? '');
    const details = String(form.get('details') ?? '');
    if (!discussionId || !reasonCode) {
      return fail(400, { reportError: 'Pilih alasan laporan.' });
    }
    const result = await callApi(fetch, PUBLIC_API_BASE_URL, '/v1/reports', {
      method: 'POST',
      token: locals.token,
      body: {
        targetType: 'discussion',
        targetId: discussionId,
        reasonCode,
        details: details || undefined,
        turnstileToken: String(form.get('turnstileToken') ?? '') || undefined,
      },
    });
    if (!result.ok) {
      return fail(400, { reportError: result.message ?? 'Gagal mengirim laporan.' });
    }
    return { reported: true };
  },

  reportReply: async ({ fetch, request, locals }) => {
    if (!locals.token) return fail(401, { reportError: 'Login diperlukan untuk melaporkan.' });
    const form = await request.formData();
    const replyId = String(form.get('replyId') ?? '');
    const reasonCode = String(form.get('reasonCode') ?? '');
    const details = String(form.get('details') ?? '');
    if (!replyId || !reasonCode) {
      return fail(400, { reportError: 'Pilih alasan laporan.', reportReplyId: replyId });
    }
    const result = await callApi(fetch, PUBLIC_API_BASE_URL, '/v1/reports', {
      method: 'POST',
      token: locals.token,
      body: {
        targetType: 'reply',
        targetId: replyId,
        reasonCode,
        details: details || undefined,
        turnstileToken: String(form.get('turnstileToken') ?? '') || undefined,
      },
    });
    if (!result.ok) {
      return fail(400, {
        reportError: result.message ?? 'Gagal mengirim laporan.',
        reportReplyId: replyId,
      });
    }
    return { reportedReply: replyId };
  },

  toggleVote: async ({ fetch, request, locals }) => {
    if (!locals.token) return fail(401, { voteError: 'Login diperlukan untuk vote.' });
    const form = await request.formData();
    const targetType = String(form.get('targetType') ?? '');
    const targetId = String(form.get('targetId') ?? '');
    if ((targetType !== 'discussion' && targetType !== 'reply') || !targetId) {
      return fail(400, { voteError: 'Target vote tidak valid.' });
    }
    const lookup = await callApi<{ voted: boolean; voteCount: number }[]>(
      fetch,
      PUBLIC_API_BASE_URL,
      '/v1/votes/lookup',
      { method: 'POST', token: locals.token, body: { items: [{ targetType, targetId }] } },
    );
    const current = lookup.data?.[0];
    if (!current) return fail(400, { voteError: 'Tidak dapat memeriksa status vote.' });
    const path =
      targetType === 'discussion'
        ? `/v1/discussions/${targetId}/vote`
        : `/v1/replies/${targetId}/vote`;
    const result = await callApi(fetch, PUBLIC_API_BASE_URL, path, {
      method: current.voted ? 'DELETE' : 'PUT',
      token: locals.token,
    });
    if (!result.ok) return fail(400, { voteError: result.message ?? 'Gagal vote.' });
    return { votedToggle: targetId };
  },

  toggleBookmark: async ({ fetch, request, locals }) => {
    if (!locals.token) return fail(401, { voteError: 'Login diperlukan.' });
    const form = await request.formData();
    const discussionId = String(form.get('discussionId') ?? '');
    if (!discussionId) return fail(400, { voteError: 'Diskusi tidak dikenal.' });
    const current = await callApi<{ bookmarked: boolean }>(
      fetch,
      PUBLIC_API_BASE_URL,
      `/v1/discussions/${discussionId}/bookmark`,
      { token: locals.token },
    );
    const result = await callApi(
      fetch,
      PUBLIC_API_BASE_URL,
      `/v1/discussions/${discussionId}/bookmark`,
      {
        method: current.data?.bookmarked ? 'DELETE' : 'PUT',
        token: locals.token,
      },
    );
    if (!result.ok) return fail(400, { voteError: result.message ?? 'Gagal menyimpan bookmark.' });
    return { bookmarkToggled: true };
  },

  acceptAnswer: async ({ fetch, request, locals }) => {
    if (!locals.token) return fail(401, { voteError: 'Login diperlukan.' });
    const form = await request.formData();
    const discussionId = String(form.get('discussionId') ?? '');
    const replyId = String(form.get('replyId') ?? '');
    if (!discussionId) return fail(400, { voteError: 'Diskusi tidak dikenal.' });
    const result = await callApi(
      fetch,
      PUBLIC_API_BASE_URL,
      `/v1/discussions/${discussionId}/accepted`,
      {
        method: 'PATCH',
        token: locals.token,
        body: { replyId: replyId === '' ? null : replyId },
      },
    );
    if (!result.ok) return fail(400, { voteError: result.message ?? 'Gagal menandai jawaban.' });
    return { acceptedToggled: replyId };
  },
};
