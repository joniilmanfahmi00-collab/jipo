import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { publicRoutes } from './routes/public';
import { authRoutes } from './routes/auth';
import { writeRoutes } from './routes/write';
import { reportRoutes } from './routes/reports';
import { moderationRoutes } from './routes/moderation';
import { voteRoutes } from './routes/votes';
import { clientIp } from './middleware/auth';
import { checkRateLimit } from './lib/rate-limit';
import { internalError, notFound, rateLimited } from './lib/http';

function allowedOrigins(): string[] {
  const raw = typeof process !== 'undefined' ? process.env.ALLOWED_ORIGINS : undefined;
  if (!raw) return ['http://localhost:5173', 'http://localhost:4173'];
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export const app = new Hono();

app.use(
  '*',
  cors({
    origin: (origin) => (allowedOrigins().includes(origin) ? origin : (allowedOrigins()[0] ?? '')),
    allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  }),
);

// Rate limit ringan untuk search publik (anti-abuse sesuai API_SPEC).
app.use('/v1/search', async (c, next) => {
  const result = checkRateLimit(`search:${clientIp(c)}`, { limit: 60, windowMs: 60 * 1000 });
  if (!result.allowed) {
    const retryAfter = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
    return rateLimited(c, retryAfter);
  }
  await next();
});

app.route('/v1', publicRoutes);
app.route('/v1', authRoutes);
app.route('/v1', writeRoutes);
app.route('/v1', reportRoutes);
app.route('/v1', moderationRoutes);
app.route('/v1', voteRoutes);

app.notFound((c) => notFound(c, 'Endpoint tidak ditemukan'));

app.onError((error, c) => {
  console.error('[api] unhandled error:', error instanceof Error ? error.message : error);
  return internalError(c);
});

/** Diekspor untuk Hono RPC client bila dibutuhkan. */
export type AppType = typeof app;
