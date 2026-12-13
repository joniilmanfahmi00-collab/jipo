import { Hono } from 'hono';
import type { AuthUser } from '@jipo/contracts';
import {
  findMemberByUsernameStrict,
  getDiscussionById,
  getReplyById,
  getReportView,
  listActions,
  listReports,
  moderateDiscussionStatus,
  moderateReplyStatus,
  recordAction,
  setMemberRole,
  updateReportStatus,
} from '../database/provider';
import { decodeCursor, parseLimit, type CursorPayload } from '../lib/pagination';
import {
  changeRoleSchema,
  moderateDiscussionSchema,
  moderateReplySchema,
  moderationNoteSchema,
  updateReportStatusSchema,
} from '../lib/validation';
import { getBearerToken, requireAdmin, requireModerator } from '../middleware/auth';
import { forbidden, internalError, notFound, validationError } from '../lib/http';

export const moderationRoutes = new Hono();

// Semua route moderasi butuh role moderator minimum.
moderationRoutes.use('/moderation/*', requireModerator);

moderationRoutes.get('/moderation/reports', async (c) => {
  const token = getBearerToken(c) ?? undefined;
  const limit = parseLimit(c.req.query('limit'), 20);
  const statusRaw = c.req.query('status');
  const validStatuses = ['open', 'reviewing', 'resolved', 'rejected'] as const;
  const status = validStatuses.includes(statusRaw as (typeof validStatuses)[number])
    ? (statusRaw as (typeof validStatuses)[number])
    : undefined;
  const cursorRaw = c.req.query('cursor');

  let cursor: CursorPayload | null = null;
  if (cursorRaw) {
    cursor = decodeCursor(cursorRaw);
    if (!cursor) return validationError(c, 'Cursor tidak valid');
  }

  const { items, nextCursor } = await listReports({ limit, status, cursor, token });
  return c.json({ data: items, meta: { nextCursor } });
});

moderationRoutes.patch('/moderation/reports/:id', async (c) => {
  const user = c.get('user') as AuthUser;
  const token = getBearerToken(c) ?? undefined;
  const id = c.req.param('id');
  if (!id) return notFound(c, 'Laporan tidak ditemukan');

  const parsed = updateReportStatusSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Status tidak valid', parsed.error.issues);
  }

  const updated = await updateReportStatus(id, parsed.data.status, user.id, token);
  if (!updated) return notFound(c, 'Laporan tidak ditemukan');

  await recordAction({
    moderatorUserId: user.id,
    targetType: 'report',
    targetId: id,
    actionType: 'report_status',
    reason: `Status laporan diubah menjadi ${parsed.data.status}`,
    token,
  });

  return c.json({ data: await getReportView(id, token) });
});

moderationRoutes.patch('/moderation/discussions/:id', async (c) => {
  const user = c.get('user') as AuthUser;
  const token = getBearerToken(c) ?? undefined;
  const id = c.req.param('id');
  if (!id) return notFound(c, 'Diskusi tidak ditemukan');

  const parsed = moderateDiscussionSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Tindakan tidak valid', parsed.error.issues);
  }

  const discussion = await getDiscussionById(id, token);
  if (!discussion) return notFound(c, 'Diskusi tidak ditemukan');
  if (discussion.status === 'draft') {
    return validationError(c, 'Draft tidak dapat dimoderasi statusnya');
  }

  await moderateDiscussionStatus(id, parsed.data.status, token);
  const actionType =
    parsed.data.status === 'locked' ? 'lock' : parsed.data.status === 'hidden' ? 'hide' : 'restore';
  await recordAction({
    moderatorUserId: user.id,
    targetType: 'discussion',
    targetId: id,
    actionType,
    reason: parsed.data.reason,
    token,
  });

  return c.json({ data: { id, status: parsed.data.status } });
});

moderationRoutes.patch('/moderation/replies/:id', async (c) => {
  const user = c.get('user') as AuthUser;
  const token = getBearerToken(c) ?? undefined;
  const id = c.req.param('id');
  if (!id) return notFound(c, 'Balasan tidak ditemukan');

  const parsed = moderateReplySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Tindakan tidak valid', parsed.error.issues);
  }

  const reply = await getReplyById(id, token);
  if (!reply) return notFound(c, 'Balasan tidak ditemukan');

  await moderateReplyStatus(id, parsed.data.status, token);
  await recordAction({
    moderatorUserId: user.id,
    targetType: 'reply',
    targetId: id,
    actionType: parsed.data.status === 'hidden' ? 'hide_reply' : 'restore_reply',
    reason: parsed.data.reason,
    token,
  });

  return c.json({ data: { id, status: parsed.data.status } });
});

moderationRoutes.post('/moderation/actions', async (c) => {
  const user = c.get('user') as AuthUser;
  const token = getBearerToken(c) ?? undefined;
  const parsed = moderationNoteSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Catatan tidak valid', parsed.error.issues);
  }

  const record = await recordAction({
    moderatorUserId: user.id,
    targetType: parsed.data.targetType,
    targetId: parsed.data.targetId,
    actionType: 'note',
    reason: parsed.data.reason,
    token,
  });
  if (!record) return internalError(c);

  return c.json({ data: { id: record.id, createdAt: record.createdAt } }, 201);
});

moderationRoutes.get('/moderation/actions', async (c) => {
  const limit = parseLimit(c.req.query('limit'), 20);
  return c.json({ data: await listActions(limit, getBearerToken(c) ?? undefined) });
});

moderationRoutes.patch('/moderation/members/:username', requireAdmin, async (c) => {
  const user = c.get('user') as AuthUser;
  const token = getBearerToken(c) ?? undefined;
  const username = c.req.param('username');
  if (!username) return notFound(c, 'Anggota tidak ditemukan');

  const parsed = changeRoleSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Role tidak valid', parsed.error.issues);
  }

  const member = await findMemberByUsernameStrict(username);
  if (!member) return notFound(c, 'Anggota tidak ditemukan');
  if (member.id === user.id) {
    return forbidden(c, 'Tidak dapat mengubah role sendiri');
  }

  const updated = await setMemberRole(member.id, parsed.data.role, token);
  if (!updated) return internalError(c);
  await recordAction({
    moderatorUserId: user.id,
    targetType: 'profile',
    targetId: member.id,
    actionType: 'role_change',
    reason: `Role ${username} diubah menjadi ${parsed.data.role}`,
    token,
  });

  return c.json({ data: { username: updated.username, role: updated.role } });
});
