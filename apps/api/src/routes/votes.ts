import { Hono, type Context } from 'hono';
import type { AuthUser, VoteState } from '@jipo/contracts';
import {
  discussionVoteCount,
  getDiscussionById,
  getReplyById,
  hasDiscussionVoted,
  hasReplyVoted,
  removeDiscussionVote,
  removeReplyVote,
  replyVoteCount,
  setDiscussionVote,
  setReplyVote,
} from '../database/provider';
import { checkRateLimit } from '../lib/rate-limit';
import { clientIp, getBearerToken, requireAuth } from '../middleware/auth';
import { forbidden, notFound, rateLimited, validationError } from '../lib/http';

export const voteRoutes = new Hono();

function voteGate(c: Context): Response | null {
  const result = checkRateLimit(`vote:${clientIp(c)}`, { limit: 60, windowMs: 60 * 1000 });
  if (!result.allowed) {
    const retryAfter = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
    return rateLimited(c, retryAfter) as unknown as Response;
  }
  return null;
}

function tokenOf(c: Context): string | undefined {
  return getBearerToken(c) ?? undefined;
}

async function discussionVotable(
  id: string,
  token?: string,
): Promise<{ ok: true } | { ok: false; status: 403 | 404; message: string }> {
  const discussion = await getDiscussionById(id, token);
  if (!discussion || discussion.status === 'draft' || discussion.status === 'hidden') {
    return { ok: false, status: 404, message: 'Diskusi tidak ditemukan' };
  }
  if (discussion.status === 'locked') {
    return { ok: false, status: 403, message: 'Diskusi dikunci. Voting ditutup' };
  }
  return { ok: true };
}

async function replyVotable(
  id: string,
  token?: string,
): Promise<{ ok: true } | { ok: false; status: 403 | 404; message: string }> {
  const reply = await getReplyById(id, token);
  if (!reply || reply.status !== 'visible') {
    return { ok: false, status: 404, message: 'Balasan tidak ditemukan' };
  }
  const discussion = await getDiscussionById(reply.discussionId, token);
  if (!discussion || discussion.status === 'draft' || discussion.status === 'hidden') {
    return { ok: false, status: 404, message: 'Diskusi tidak ditemukan' };
  }
  if (discussion.status === 'locked') {
    return { ok: false, status: 403, message: 'Diskusi dikunci. Voting ditutup' };
  }
  return { ok: true };
}

voteRoutes.put('/discussions/:id/vote', requireAuth, async (c) => {
  const gated = voteGate(c);
  if (gated) return gated;
  const user = c.get('user') as AuthUser;
  const token = tokenOf(c);
  const id = c.req.param('id');
  if (!id) return notFound(c, 'Diskusi tidak ditemukan');
  const check = await discussionVotable(id, token);
  if (!check.ok) {
    return check.status === 404 ? notFound(c, check.message) : forbidden(c, check.message);
  }
  const voteCount = await setDiscussionVote(user.id, id, token);
  return c.json({ data: { voted: true, voteCount } });
});

voteRoutes.delete('/discussions/:id/vote', requireAuth, async (c) => {
  const user = c.get('user') as AuthUser;
  const token = tokenOf(c);
  const id = c.req.param('id');
  if (!id) return notFound(c, 'Diskusi tidak ditemukan');
  const check = await discussionVotable(id, token);
  if (!check.ok) {
    return check.status === 404 ? notFound(c, check.message) : forbidden(c, check.message);
  }
  const voteCount = await removeDiscussionVote(user.id, id, token);
  return c.json({ data: { voted: false, voteCount } });
});

voteRoutes.put('/replies/:id/vote', requireAuth, async (c) => {
  const gated = voteGate(c);
  if (gated) return gated;
  const user = c.get('user') as AuthUser;
  const token = tokenOf(c);
  const id = c.req.param('id');
  if (!id) return notFound(c, 'Balasan tidak ditemukan');
  const check = await replyVotable(id, token);
  if (!check.ok) {
    return check.status === 404 ? notFound(c, check.message) : forbidden(c, check.message);
  }
  const voteCount = await setReplyVote(user.id, id, token);
  return c.json({ data: { voted: true, voteCount } });
});

voteRoutes.delete('/replies/:id/vote', requireAuth, async (c) => {
  const user = c.get('user') as AuthUser;
  const token = tokenOf(c);
  const id = c.req.param('id');
  if (!id) return notFound(c, 'Balasan tidak ditemukan');
  const check = await replyVotable(id, token);
  if (!check.ok) {
    return check.status === 404 ? notFound(c, check.message) : forbidden(c, check.message);
  }
  const voteCount = await removeReplyVote(user.id, id, token);
  return c.json({ data: { voted: false, voteCount } });
});

/**
 * Status vote milik sendiri untuk sekumpulan target (satu request untuk
 * menghindari N+1 dari web). Maksimal 50 item.
 */
voteRoutes.post('/votes/lookup', requireAuth, async (c) => {
  const user = c.get('user') as AuthUser;
  const token = tokenOf(c);
  const parsed = (await c.req.json().catch(() => null)) as {
    items?: Array<{ targetType?: unknown; targetId?: unknown }>;
  } | null;
  const items = Array.isArray(parsed?.items) ? parsed.items.slice(0, 50) : null;
  if (!items) {
    return validationError(c, 'Format lookup tidak valid');
  }
  const data: VoteState[] = [];
  for (const item of items) {
    if (
      (item.targetType !== 'discussion' && item.targetType !== 'reply') ||
      typeof item.targetId !== 'string' ||
      item.targetId.length === 0
    ) {
      continue;
    }
    if (item.targetType === 'discussion') {
      data.push({
        targetType: 'discussion',
        targetId: item.targetId,
        voted: await hasDiscussionVoted(user.id, item.targetId, token),
        voteCount: await discussionVoteCount(item.targetId),
      });
    } else {
      data.push({
        targetType: 'reply',
        targetId: item.targetId,
        voted: await hasReplyVoted(user.id, item.targetId, token),
        voteCount: await replyVoteCount(item.targetId),
      });
    }
  }
  return c.json({ data });
});
