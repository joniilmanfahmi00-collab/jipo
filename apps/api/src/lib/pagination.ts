import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '@jipo/contracts';

export interface CursorPayload {
  publishedAt: string;
  id: string;
}

/** Batasi limit agar sesuai kontrak: default 20, maksimum 50. */
export function parseLimit(raw: string | undefined, fallback = DEFAULT_PAGE_SIZE): number {
  if (!raw) return fallback;
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value) || value < 1) return fallback;
  return Math.min(value, MAX_PAGE_SIZE);
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): string | null {
  try {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

/** Cursor opaque: client tidak boleh mengandalkan isinya. */
export function encodeCursor(payload: CursorPayload): string {
  return toBase64Url(JSON.stringify(payload));
}

export function decodeCursor(raw: string): CursorPayload | null {
  const decoded = fromBase64Url(raw);
  if (!decoded) return null;
  try {
    const parsed = JSON.parse(decoded) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const { publishedAt, id } = parsed as Record<string, unknown>;
    if (typeof publishedAt !== 'string' || Number.isNaN(Date.parse(publishedAt))) return null;
    if (typeof id !== 'string' || id.length === 0 || id.length > 64) return null;
    return { publishedAt, id };
  } catch {
    return null;
  }
}

/** Urutan stabil: published_at DESC lalu id DESC. */
export function compareCursorOrder(
  a: { publishedAt: string; id: string },
  b: CursorPayload,
): number {
  if (a.publishedAt !== b.publishedAt) return a.publishedAt < b.publishedAt ? 1 : -1;
  if (a.id === b.id) return 0;
  return a.id < b.id ? 1 : -1;
}
