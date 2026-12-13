interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

/**
 * Rate limiter in-memory (per proses).
 *
 * Catatan: di Cloudflare Workers setiap isolate punya memori sendiri sehingga
 * batas ini bersifat best-effort. Untuk proteksi abuse yang kuat, gunakan
 * rate limiting di edge (Cloudflare) atau store terpusat saat traffic naik.
 */
export function checkRateLimit(
  key: string,
  options: RateLimitOptions,
): {
  allowed: boolean;
  remaining: number;
  resetAt: number;
} {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    const resetAt = now + options.windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: options.limit - 1, resetAt };
  }
  if (bucket.count >= options.limit) {
    return { allowed: false, remaining: 0, resetAt: bucket.resetAt };
  }
  bucket.count += 1;
  return { allowed: true, remaining: options.limit - bucket.count, resetAt: bucket.resetAt };
}

/** Dipakai test untuk isolasi. */
export function clearRateLimits(): void {
  buckets.clear();
}
