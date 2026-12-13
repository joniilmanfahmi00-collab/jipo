import { Hono } from 'hono';
import type { AuthUser } from '@jipo/contracts';
import { checkReportTarget, createReport, hasOpenReport } from '../database/provider';
import { checkRateLimit } from '../lib/rate-limit';
import { verifyTurnstile } from '../lib/turnstile';
import { createReportSchema } from '../lib/validation';
import { clientIp, getBearerToken, requireAuth } from '../middleware/auth';
import { conflict, notFound, rateLimited, validationError } from '../lib/http';

export const reportRoutes = new Hono();

/**
 * Anggota melaporkan diskusi/balasan yang melanggar aturan.
 * Cooldown: satu laporan terbuka per pelapor per target (409 bila duplikat),
 * ditambah rate limit 10/jam.
 */
reportRoutes.post('/reports', requireAuth, async (c) => {
  const user = c.get('user') as AuthUser;

  const gate = checkRateLimit(`report:user:${user.id}`, { limit: 10, windowMs: 60 * 60 * 1000 });
  if (!gate.allowed) {
    const retryAfter = Math.max(1, Math.ceil((gate.resetAt - Date.now()) / 1000));
    return rateLimited(c, retryAfter);
  }

  const parsed = createReportSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return validationError(c, 'Laporan tidak valid', parsed.error.issues);
  }
  const input = parsed.data;

  const target = await checkReportTarget(input.targetType, input.targetId, user);
  if (!target.ok || !target.snapshot) {
    // 404 agar tidak membocorkan keberadaan konten tersembunyi/draft.
    return notFound(c, 'Konten tidak ditemukan');
  }

  if (await hasOpenReport(user.id, input.targetType, input.targetId)) {
    return conflict(c, 'Laporan untuk konten ini sudah ada dan sedang ditinjau');
  }

  const turnstile = await verifyTurnstile(input.turnstileToken, clientIp(c));
  if (!turnstile.ok) {
    return validationError(c, 'Verifikasi anti-bot gagal. Coba lagi');
  }

  const record = await createReport({
    reporterUserId: user.id,
    targetType: input.targetType,
    targetId: input.targetId,
    targetSnapshot: target.snapshot,
    reasonCode: input.reasonCode,
    details: input.details ?? null,
    token: getBearerToken(c) ?? undefined,
  });

  return c.json(
    {
      data: {
        id: record.id,
        status: record.status,
        createdAt: record.createdAt,
      },
    },
    201,
  );
});
