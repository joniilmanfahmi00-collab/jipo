import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { resetStore } from '../src/database/repository';
import { clearRateLimits } from '../src/lib/rate-limit';

beforeEach(() => {
  resetStore();
  clearRateLimits();
});

async function api(method: string, path: string, options?: { body?: unknown; token?: string }) {
  const headers: Record<string, string> = {};
  if (options?.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options?.token) headers['Authorization'] = `Bearer ${options.token}`;
  const response = await app.request(path, {
    method,
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  return { response, body };
}

describe('password recovery (local)', () => {
  it('email tak dikenal tetap 200 tanpa membocorkan (no enumeration)', async () => {
    const res = await api('POST', '/v1/auth/recovery', {
      body: { email: 'tidakada@example.com' },
    });
    expect(res.response.status).toBe(200);
    expect((res.body?.data as { code?: string }).code).toBeUndefined();
  });

  it('aliran penuh: request -> confirm -> login password baru', async () => {
    await api('POST', '/v1/auth/signup', {
      body: {
        email: 'lupa@example.com',
        username: 'pelupa',
        displayName: 'Pelupa',
        password: 'password123',
      },
    });

    const req = await api('POST', '/v1/auth/recovery', {
      body: { email: 'lupa@example.com' },
    });
    expect(req.response.status).toBe(200);
    const code = (req.body?.data as { code?: string }).code;
    expect(typeof code).toBe('string');

    const bad = await api('POST', '/v1/auth/recovery/confirm', {
      body: { code: 'token-salah', password: 'passwordbaru123' },
    });
    expect(bad.response.status).toBe(400);

    const confirm = await api('POST', '/v1/auth/recovery/confirm', {
      body: { code, password: 'passwordbaru123' },
    });
    expect(confirm.response.status).toBe(200);
    const session = confirm.body?.data as { token: string };
    expect(session.token.length).toBeGreaterThan(10);

    const me = await api('GET', '/v1/me', { token: session.token });
    expect(me.response.status).toBe(200);

    const loginNew = await api('POST', '/v1/auth/login', {
      body: { identifier: 'lupa@example.com', password: 'passwordbaru123' },
    });
    expect(loginNew.response.status).toBe(200);

    const loginOld = await api('POST', '/v1/auth/login', {
      body: { identifier: 'lupa@example.com', password: 'password123' },
    });
    expect(loginOld.response.status).toBe(401);
  });

  it('rate limit recovery (5/jam per IP)', async () => {
    clearRateLimits();
    for (let i = 0; i < 5; i += 1) {
      await api('POST', '/v1/auth/recovery', { body: { email: `x${i}@example.com` } });
    }
    const blocked = await api('POST', '/v1/auth/recovery', { body: { email: 'y@example.com' } });
    expect(blocked.response.status).toBe(429);
  });

  it('ganti password saat login', async () => {
    const signup = await api('POST', '/v1/auth/signup', {
      body: {
        email: 'ganti@example.com',
        username: 'pengganti',
        displayName: 'Pengganti',
        password: 'password123',
      },
    });
    const token = (signup.body?.data as { token: string }).token;

    const anon = await api('PATCH', '/v1/me/password', { body: { password: 'passwordbaru123' } });
    expect(anon.response.status).toBe(401);

    const changed = await api('PATCH', '/v1/me/password', {
      token,
      body: { password: 'passwordbaru123' },
    });
    expect(changed.response.status).toBe(200);

    const login = await api('POST', '/v1/auth/login', {
      body: { identifier: 'ganti@example.com', password: 'passwordbaru123' },
    });
    expect(login.response.status).toBe(200);
  });
});

describe('avatar (R2 belum dikonfigurasi)', () => {
  it('mengembalikan 503 dengan pesan jelas, tanpa bocor', async () => {
    const signup = await api('POST', '/v1/auth/signup', {
      body: {
        email: 'ava@example.com',
        username: 'avataruser',
        displayName: 'Avatar User',
        password: 'password123',
      },
    });
    const token = (signup.body?.data as { token: string }).token;

    const form = new FormData();
    form.set('avatar', new Blob(['palsu'], { type: 'image/png' }), 'ava.png');
    const response = await app.request('/v1/me/avatar', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    expect(response.status).toBe(503);
    const body = (await response.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe('SERVICE_UNAVAILABLE');
    expect(JSON.stringify(body)).not.toContain('R2_');
    expect(JSON.stringify(body)).not.toContain('SECRET');
  });
});
