import { Hono } from 'hono';
import { MAX_SEARCH_LENGTH, MIN_SEARCH_LENGTH } from '@jipo/contracts';
import {
  getDiscussionBySlug,
  getMemberProfile,
  listCategories,
  listDiscussions,
  listMembers,
  listRepliesForSlug,
  listTags,
  searchDiscussions,
} from '../database/repository';
import { decodeCursor, parseLimit, type CursorPayload } from '../lib/pagination';
import { notFound, validationError } from '../lib/http';

export const publicRoutes = new Hono();

publicRoutes.get('/health', (c) => c.text('ok'));

publicRoutes.get('/categories', (c) => c.json({ data: listCategories() }));

publicRoutes.get('/tags', (c) => c.json({ data: listTags() }));

publicRoutes.get('/discussions', (c) => {
  const limit = parseLimit(c.req.query('limit'));
  const cursorRaw = c.req.query('cursor');

  let cursor: CursorPayload | null = null;
  if (cursorRaw) {
    cursor = decodeCursor(cursorRaw);
    if (!cursor) return validationError(c, 'Cursor tidak valid');
  }

  const { items, nextCursor } = listDiscussions({
    limit,
    cursor,
    category: c.req.query('category'),
    tag: c.req.query('tag'),
    author: c.req.query('author'),
  });

  return c.json({ data: items, meta: { nextCursor } });
});

publicRoutes.get('/discussions/:slug', (c) => {
  const discussion = getDiscussionBySlug(c.req.param('slug'));
  if (!discussion) return notFound(c, 'Diskusi tidak ditemukan');
  return c.json({ data: discussion });
});

publicRoutes.get('/discussions/:slug/replies', (c) => {
  const replies = listRepliesForSlug(c.req.param('slug'));
  if (!replies) return notFound(c, 'Diskusi tidak ditemukan');
  return c.json({ data: replies });
});

publicRoutes.get('/members', (c) => {
  const limit = parseLimit(c.req.query('limit'), 20);
  const members = listMembers(limit);
  return c.json({ data: members, meta: { total: members.length } });
});

publicRoutes.get('/members/:username', (c) => {
  const profile = getMemberProfile(c.req.param('username'));
  if (!profile) return notFound(c, 'Anggota tidak ditemukan');
  return c.json({ data: profile });
});

publicRoutes.get('/search', (c) => {
  const q = c.req.query('q')?.trim() ?? '';
  if (q.length < MIN_SEARCH_LENGTH) {
    return validationError(c, `Query pencarian minimal ${MIN_SEARCH_LENGTH} karakter`);
  }
  if (q.length > MAX_SEARCH_LENGTH) {
    return validationError(c, `Query pencarian maksimal ${MAX_SEARCH_LENGTH} karakter`);
  }

  const results = searchDiscussions({
    q,
    category: c.req.query('category'),
    tag: c.req.query('tag'),
    limit: parseLimit(c.req.query('limit')),
  });

  return c.json({ data: results, meta: { total: results.length } });
});
