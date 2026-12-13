import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { ApiErrorBody, ApiErrorCode } from '@jipo/contracts';

/**
 * Format error konsisten sesuai docs/API_SPEC.md.
 * Jangan pernah mengirim stack trace atau detail internal ke client.
 */
export function apiError(
  c: Context,
  status: ContentfulStatusCode,
  code: ApiErrorCode,
  message: string,
  details?: unknown[],
) {
  const body: ApiErrorBody = {
    error: {
      code,
      message,
      ...(details && details.length > 0 ? { details } : {}),
    },
  };
  return c.json(body, status);
}

export function notFound(c: Context, message = 'Resource tidak ditemukan') {
  return apiError(c, 404, 'NOT_FOUND', message);
}

export function unauthorized(c: Context, message = 'Login diperlukan untuk aksi ini') {
  return apiError(c, 401, 'UNAUTHORIZED', message);
}

export function forbidden(c: Context, message = 'Tidak punya izin untuk aksi ini') {
  return apiError(c, 403, 'FORBIDDEN', message);
}

export function conflict(c: Context, message: string, details?: unknown[]) {
  return apiError(c, 409, 'CONFLICT', message, details);
}

export function rateLimited(c: Context, retryAfterSeconds: number) {
  c.header('Retry-After', String(retryAfterSeconds));
  return apiError(
    c,
    429,
    'RATE_LIMITED',
    'Terlalu banyak permintaan. Coba lagi beberapa saat lagi',
  );
}

export function validationError(c: Context, message: string, details?: unknown[]) {
  return apiError(c, 400, 'VALIDATION_ERROR', message, details);
}

export function internalError(c: Context) {
  return apiError(c, 500, 'INTERNAL_ERROR', 'Terjadi kesalahan internal');
}

export function serviceUnavailable(c: Context, message = 'Layanan belum tersedia') {
  return apiError(c, 503, 'SERVICE_UNAVAILABLE', message);
}
