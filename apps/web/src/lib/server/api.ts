/**
 * Helper server-side untuk memanggil API Hono dari load/action SvelteKit.
 * Dipakai di `+page.server.ts` agar token tidak pernah ke browser.
 */

interface ApiEnvelope<T> {
  data: T;
  meta?: { nextCursor?: string | null; total?: number };
  error?: { code?: string; message?: string; details?: unknown[] };
}

export type QueryParams = Record<string, string | number | undefined | null>;

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  message: string | null;
  fieldErrors: Record<string, string>;
}

export async function callApi<T>(
  fetchImpl: typeof fetch,
  baseUrl: string,
  path: string,
  options?: {
    method?: string;
    body?: unknown;
    formData?: FormData;
    token?: string | null;
    params?: QueryParams;
  },
): Promise<ApiResult<T>> {
  let response: Response;
  try {
    const url = new URL(path, baseUrl);
    for (const [key, value] of Object.entries(options?.params ?? {})) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
    response = await fetchImpl(url, {
      method: options?.method ?? 'GET',
      headers: {
        ...(options?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options?.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body:
        options?.formData !== undefined
          ? options.formData
          : options?.body !== undefined
            ? JSON.stringify(options.body)
            : undefined,
    });
  } catch {
    return {
      ok: false,
      status: 503,
      data: null,
      message: 'API tidak dapat dihubungi',
      fieldErrors: {},
    };
  }

  if (response.status === 204) {
    return { ok: true, status: 204, data: null, message: null, fieldErrors: {} };
  }

  const body = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      data: null,
      message: body?.error?.message ?? `Permintaan gagal (${response.status})`,
      fieldErrors: toFieldErrors(body?.error?.details),
    };
  }
  return {
    ok: true,
    status: response.status,
    data: (body?.data ?? null) as T | null,
    message: null,
    fieldErrors: {},
  };
}

function toFieldErrors(details: unknown): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!Array.isArray(details)) return errors;
  for (const issue of details) {
    if (issue && typeof issue === 'object' && 'path' in issue && 'message' in issue) {
      const record = issue as { path: unknown; message: unknown };
      if (Array.isArray(record.path) && typeof record.message === 'string') {
        const key = String(record.path[0] ?? '');
        if (key && !errors[key]) errors[key] = record.message;
      }
    }
  }
  return errors;
}

/**
 * Redirect tujuan setelah login harus path relatif internal.
 * Mencegah open-redirect ke situs luar.
 */
export function safeNext(value: string | null | undefined, fallback = '/'): string {
  if (!value) return fallback;
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback;
  try {
    const url = new URL(value, 'http://internal');
    if (url.host !== 'internal') return fallback;
    if (url.pathname.startsWith('/login') || url.pathname.startsWith('/signup')) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
