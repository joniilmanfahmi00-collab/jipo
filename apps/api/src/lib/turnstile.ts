/**
 * Verifikasi Cloudflare Turnstile.
 *
 * Jika `TURNSTILE_SECRET_KEY` tidak disetel (dev lokal), verifikasi dilewati
 * agar alur M2 tetap bisa diuji. Di production dengan secret terpasang,
 * token wajib ada dan harus valid.
 */
export async function verifyTurnstile(
  token: string | undefined,
  remoteIp?: string,
): Promise<{ ok: boolean; skipped: boolean }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return { ok: true, skipped: true };

  if (!token) return { ok: false, skipped: false };

  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret,
        response: token,
        ...(remoteIp ? { remoteip: remoteIp } : {}),
      }).toString(),
    });
    const result = (await response.json()) as { success?: boolean };
    return { ok: result.success === true, skipped: false };
  } catch {
    return { ok: false, skipped: false };
  }
}
