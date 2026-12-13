import { Hono, type Context } from 'hono';
import type { AuthUser } from '@jipo/contracts';
import {
  canAcceptAnswer,
  canEditDiscussion,
  canEditReply,
  categoryExists,
  createDiscussion,
  createReply,
  deleteDiscussion,
  deleteReply,
  getDiscussionById,
  getReplyById,
  getVisibleDiscussion,
  hasBookmark,
  removeBookmark,
  setAcceptedReply,
  setBookmark,
  tagsExist,
  toDiscussionDetailOwned,
  updateDiscussion,
  updateReply,
} from '../database/repository';
import { checkRateLimit } from '../lib/rate-limit';
import { verifyTurnstile } from '../lib/turnstile';
import {
  createDiscussionSchema,
  createReplySchema,
  updateDiscussionSchema,
  updateReplySchema,
} from '../lib/validation';
import { clientIp, requireAuth } from '../middleware/auth';
import { forbidden, notFound, rateLimited, unauthorized, validationError } from '../lib/http';

export const writeRoutes = new Hono();

function writeGate(c: Context, scope: string): Response | null {
  const user = c.get('user') as AuthUser | null;
  const key = user ? `write:user:${user.id}:${scope}` : `write:ip:${clientIp(c)}:${scope}`;
  const result = checkRateLimit(key, { limit: 30, windowMs: 60 * 1000 });
  if (!result.allowed) {
    const retryAfter = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
    return rateLimited(c, retryAfter) as unknown as Response;
  }
  return null;
}

function paramId(c: Context, name: string): string | null {
  const value = c.req.param(name);
  return value && value.length > 0 ? value : null;
}

// ---------------------------------------------------------------------------
// Discussions
// ---------------------------------------------------------------------------

writeRoutes.post('/discussions', requireAuth, async (c) => {
  const gated = writeGate(c, 'discussions');
  if (gated) return gated;

  const user = c.get('user') as AuthUser;
  const parsed = createDiscussionSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Data diskusi tidak valid', parsed.error.issues);
  }
  const input = parsed.data;

  if (!categoryExists(input.category)) {
    return validationError(c, 'Kategori tidak dikenal');
  }
  const unknownTag = tagsExist(input.tags);
  if (unknownTag) {
    return validationError(c, `Tag tidak dikenal: ${unknownTag}`);
  }

  const turnstile = await verifyTurnstile(input.turnstileToken, clientIp(c));
  if (!turnstile.ok) {
    return validationError(c, 'Verifikasi anti-bot gagal. Coba lagi');
  }

  const record = createDiscussion({
    authorUsername: user.username,
    title: input.title,
    categorySlug: input.category,
    tagSlugs: input.tags,
    body: input.body,
    status: input.status,
  });

  return c.json({ data: toDiscussionDetailOwned(record) }, 201);
});

writeRoutes.get('/discussions/id/:id', requireAuth, (c) => {
  const user = c.get('user') as AuthUser;
  const id = paramId(c, 'id');
  if (!id) return notFound(c, 'Diskusi tidak ditemukan');
  const discussion = getVisibleDiscussion(id, user);
  if (!discussion) return notFound(c, 'Diskusi tidak ditemukan');
  return c.json({ data: toDiscussionDetailOwned(discussion) });
});

writeRoutes.patch('/discussions/:id', requireAuth, async (c) => {
  const gated = writeGate(c, 'discussions-edit');
  if (gated) return gated;

  const user = c.get('user') as AuthUser;
  const id = paramId(c, 'id');
  if (!id) return notFound(c, 'Diskusi tidak ditemukan');
  const discussion = getDiscussionById(id);
  if (!discussion) return notFound(c, 'Diskusi tidak ditemukan');

  const check = canEditDiscussion(discussion, user);
  if (!check.ok) return forbidden(c, check.reason ?? 'Tidak punya izin');

  const parsed = updateDiscussionSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Perubahan tidak valid', parsed.error.issues);
  }
  const input = parsed.data;

  if (input.category !== undefined && !categoryExists(input.category)) {
    return validationError(c, 'Kategori tidak dikenal');
  }
  if (input.tags !== undefined) {
    const unknownTag = tagsExist(input.tags);
    if (unknownTag) return validationError(c, `Tag tidak dikenal: ${unknownTag}`);
  }

  // Penulis tidak boleh mengubah status locked/hidden; hanya moderator.
  if (
    input.status !== undefined &&
    (discussion.status === 'locked' || discussion.status === 'hidden') &&
    user.role !== 'moderator' &&
    user.role !== 'admin'
  ) {
    return forbidden(c, 'Status diskusi hanya dapat diubah moderator');
  }

  const updated = updateDiscussion(discussion.id, {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.body !== undefined ? { body: input.body } : {}),
    ...(input.category !== undefined ? { categorySlug: input.category } : {}),
    ...(input.tags !== undefined ? { tagSlugs: input.tags } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
  });
  if (!updated) return notFound(c, 'Diskusi tidak ditemukan');
  return c.json({ data: toDiscussionDetailOwned(updated) });
});

writeRoutes.delete('/discussions/:id', requireAuth, (c) => {
  const user = c.get('user') as AuthUser;
  const id = paramId(c, 'id');
  if (!id) return notFound(c, 'Diskusi tidak ditemukan');
  const discussion = getDiscussionById(id);
  if (!discussion) return notFound(c, 'Diskusi tidak ditemukan');

  const check = canEditDiscussion(discussion, user);
  if (!check.ok) return forbidden(c, check.reason ?? 'Tidak punya izin');

  deleteDiscussion(discussion.id);
  return c.body(null, 204);
});

// ---------------------------------------------------------------------------
// Replies
// ---------------------------------------------------------------------------

writeRoutes.post('/discussions/:id/replies', requireAuth, async (c) => {
  const gated = writeGate(c, 'replies');
  if (gated) return gated;

  const user = c.get('user') as AuthUser;
  const id = paramId(c, 'id');
  if (!id) return notFound(c, 'Diskusi tidak ditemukan');
  const discussion = getDiscussionById(id);
  if (!discussion || discussion.status === 'draft' || discussion.status === 'hidden') {
    return notFound(c, 'Diskusi tidak ditemukan');
  }
  if (discussion.status === 'locked') {
    return forbidden(c, 'Diskusi dikunci. Balasan baru ditutup');
  }

  const parsed = createReplySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Balasan tidak valid', parsed.error.issues);
  }

  const turnstile = await verifyTurnstile(parsed.data.turnstileToken, clientIp(c));
  if (!turnstile.ok) {
    return validationError(c, 'Verifikasi anti-bot gagal. Coba lagi');
  }

  const reply = createReply(discussion.id, user.username, parsed.data.body);
  return c.json(
    {
      data: {
        id: reply.id,
        author: {
          username: user.username,
          displayName: user.displayName,
          role: user.role,
        },
        body: reply.body,
        createdAt: reply.createdAt,
      },
    },
    201,
  );
});

writeRoutes.patch('/replies/:id', requireAuth, async (c) => {
  const gated = writeGate(c, 'replies-edit');
  if (gated) return gated;

  const user = c.get('user') as AuthUser;
  const id = paramId(c, 'id');
  if (!id) return notFound(c, 'Balasan tidak ditemukan');
  const reply = getReplyById(id);
  if (!reply) return notFound(c, 'Balasan tidak ditemukan');
  if (!canEditReply(reply, user))
    return forbidden(c, 'Hanya pemilik yang dapat mengubah balasan ini');

  const parsed = updateReplySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Balasan tidak valid', parsed.error.issues);
  }

  const updated = updateReply(reply.id, parsed.data.body);
  if (!updated) return notFound(c, 'Balasan tidak ditemukan');
  return c.json({
    data: {
      id: updated.id,
      author: { username: user.username, displayName: user.displayName, role: user.role },
      body: updated.body,
      createdAt: updated.createdAt,
    },
  });
});

writeRoutes.delete('/replies/:id', requireAuth, (c) => {
  const user = c.get('user') as AuthUser;
  const id = paramId(c, 'id');
  if (!id) return notFound(c, 'Balasan tidak ditemukan');
  const reply = getReplyById(id);
  if (!reply) return notFound(c, 'Balasan tidak ditemukan');
  if (!canEditReply(reply, user)) {
    return reply.authorUsername === user.username
      ? unauthorized(c, 'Sesi tidak valid')
      : forbidden(c, 'Hanya pemilik yang dapat menghapus balasan ini');
  }
  deleteReply(reply.id);
  return c.body(null, 204);
});

// ---------------------------------------------------------------------------
// Accepted answer (M4)
// ---------------------------------------------------------------------------

writeRoutes.patch('/discussions/:id/accepted', requireAuth, async (c) => {
  const user = c.get('user') as AuthUser;
  const id = paramId(c, 'id');
  if (!id) return notFound(c, 'Diskusi tidak ditemukan');
  const discussion = getDiscussionById(id);
  if (!discussion || discussion.status === 'draft' || discussion.status === 'hidden') {
    return notFound(c, 'Diskusi tidak ditemukan');
  }
  if (!canAcceptAnswer(discussion, user)) {
    return forbidden(c, 'Hanya pemilik diskusi atau moderator yang dapat menandai jawaban');
  }

  const parsed = (await c.req.json().catch(() => null)) as { replyId?: unknown } | null;
  const replyId = typeof parsed?.replyId === 'string' ? parsed.replyId : null;
  const updated = setAcceptedReply(discussion.id, replyId === '' ? null : replyId, user.id);
  if (replyId && !updated) {
    return validationError(
      c,
      'Balasan tidak valid: harus berasal dari diskusi ini dan masih terlihat',
    );
  }
  if (!updated) return notFound(c, 'Diskusi tidak ditemukan');
  return c.json({ data: toDiscussionDetailOwned(updated) });
});

// ---------------------------------------------------------------------------
// Bookmarks (M4)
// ---------------------------------------------------------------------------

writeRoutes.put('/discussions/:id/bookmark', requireAuth, (c) => {
  const user = c.get('user') as AuthUser;
  const id = paramId(c, 'id');
  if (!id) return notFound(c, 'Diskusi tidak ditemukan');
  const discussion = getVisibleDiscussion(id, user);
  if (!discussion) return notFound(c, 'Diskusi tidak ditemukan');
  setBookmark(user.id, discussion.id);
  return c.json({ data: { bookmarked: true } });
});

writeRoutes.delete('/discussions/:id/bookmark', requireAuth, (c) => {
  const user = c.get('user') as AuthUser;
  const id = paramId(c, 'id');
  if (!id) return notFound(c, 'Diskusi tidak ditemukan');
  const discussion = getVisibleDiscussion(id, user);
  if (!discussion) return notFound(c, 'Diskusi tidak ditemukan');
  removeBookmark(user.id, discussion.id);
  return c.json({ data: { bookmarked: false } });
});

writeRoutes.get('/discussions/:id/bookmark', requireAuth, (c) => {
  const user = c.get('user') as AuthUser;
  const id = paramId(c, 'id');
  if (!id) return notFound(c, 'Diskusi tidak ditemukan');
  const discussion = getVisibleDiscussion(id, user);
  if (!discussion) return notFound(c, 'Diskusi tidak ditemukan');
  return c.json({ data: { bookmarked: hasBookmark(user.id, discussion.id) } });
});
