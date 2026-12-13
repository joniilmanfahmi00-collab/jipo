import { PUBLIC_API_BASE_URL, PUBLIC_SITE_URL } from '$app/env/public';
import { error } from '@sveltejs/kit';
import type { ApiErrorBody, ApiMeta } from '@jipo/contracts';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

export function apiBaseUrl(): string {
  return PUBLIC_API_BASE_URL;
}

export function siteUrl(): string {
  return PUBLIC_SITE_URL;
}

export type QueryParams = Record<string, string | number | undefined | null>;

interface Envelope<T> {
  data: T;
  meta?: ApiMeta;
}

async function apiRequest<T>(
  fetchImpl: typeof fetch,
  path: string,
  params?: QueryParams,
): Promise<Envelope<T>> {
  const url = new URL(path, apiBaseUrl());
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }

  let response: Response;
  try {
    response = await fetchImpl(url);
  } catch {
    throw error(503, 'API tidak dapat dihubungi. Coba lagi beberapa saat lagi.');
  }

  const body = (await response.json().catch(() => null)) as {
    data?: T;
    meta?: ApiMeta;
    error?: ApiErrorBody['error'];
  } | null;

  if (!response.ok) {
    const cause = new ApiClientError(
      body?.error?.message ?? `Permintaan gagal (${response.status})`,
      response.status,
      body?.error?.code,
    );
    throw error(cause.status === 404 ? 404 : 502, cause.message);
  }

  return { data: body?.data as T, meta: body?.meta };
}

/** Ambil `data` saja dari respons API. */
export async function loadApi<T>(
  fetchImpl: typeof fetch,
  path: string,
  params?: QueryParams,
): Promise<T> {
  const envelope = await apiRequest<T>(fetchImpl, path, params);
  return envelope.data;
}

/** Ambil `data` beserta `nextCursor` untuk halaman berpaginated. */
export async function loadApiPage<T>(
  fetchImpl: typeof fetch,
  path: string,
  params?: QueryParams,
): Promise<{ items: T; nextCursor: string | null }> {
  const envelope = await apiRequest<T>(fetchImpl, path, params);
  return { items: envelope.data, nextCursor: envelope.meta?.nextCursor ?? null };
}
