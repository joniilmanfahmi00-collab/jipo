import { beforeAll, describe, expect, it } from 'vitest';
import { loadApiEnv } from '../src/lib/load-env';

loadApiEnv();

/**
 * Integration test langsung ke Supabase project dev Aa.
 *
 * Jalan hanya bila env disetel:
 *   SUPABASE_URL=... SUPABASE_ANON_KEY=... AUTH_PROVIDER=supabase RUN_SUPABASE_TESTS=1
 *
 * Prasyarat di dashboard Supabase:
 * - Migration 0001-0004 + seed sudah di-Run.
 * - Auth → Sign In/Up → "Confirm email" DIMATIKAN (untuk dev).
 * - Buat satu user lalu ubah role-nya jadi moderator via Table Editor
 *   (simpan email + password-nya untuk MOD_EMAIL/MOD_PASSWORD di bawah),
 *   atau test moderasi akan di-skip otomatis.
 */

const LIVE =
  process.env.RUN_SUPABASE_TESTS === '1' &&
  !!process.env.SUPABASE_URL &&
  !!process.env.SUPABASE_ANON_KEY;

const API = 'http://localhost:8787';

async function api(method: string, path: string, options?: { body?: unknown; token?: string }) {
  const headers: Record<string, string> = {};
  if (options?.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options?.token) headers['Authorization'] = `Bearer ${options.token}`;
  const response = await fetch(`${API}${path}`, {
    method,
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  return { response, body };
}

const stamp = Date.now().toString(36);
// Catatan: Supabase Auth menolak domain contoh seperti example.com
// ("Email address is invalid"), jadi test live memakai alamat gmail yang
// jelas-jelas palsu. Hapus user-user ini via dashboard (Authentication →
// Users) setelah pengujian selesai.
const userA = {
  email: `jipo.live.a${stamp}@gmail.com`,
  username: `livea${stamp}`,
  displayName: `Live A ${stamp}`,
  password: 'password123',
};
const userB = {
  email: `jipo.live.b${stamp}@gmail.com`,
  username: `liveb${stamp}`,
  displayName: `Live B ${stamp}`,
  password: 'password123',
};

let tokenA = '';
let tokenB = '';
let discussionId = '';
let discussionSlug = '';
let replyId = '';

describe.runIf(LIVE)('supabase live: auth + member write', () => {
  beforeAll(async () => {
    const health = await fetch(`${API}/v1/health`);
    expect(await health.text()).toBe('ok');
  });

  it('signup + login menghasilkan token Supabase', async () => {
    for (const user of [userA, userB]) {
      const signup = await api('POST', '/v1/auth/signup', { body: user });
      if (signup.response.status === 202) {
        throw new Error(
          'Signup butuh verifikasi email — matikan "Confirm email" di Supabase Auth settings untuk dev',
        );
      }
      expect(signup.response.status).toBe(201);
      const data = signup.body?.data as { token: string; user: { username: string } };
      expect(data.token.length).toBeGreaterThan(20);
      expect(data.user.username).toBe(user.username);
    }

    const login = await api('POST', '/v1/auth/login', {
      body: { identifier: userA.email, password: userA.password },
    });
    expect(login.response.status).toBe(200);
    tokenA = (login.body?.data as { token: string }).token;

    const loginB = await api('POST', '/v1/auth/login', {
      body: { identifier: userB.email, password: userB.password },
    });
    tokenB = (loginB.body?.data as { token: string }).token;
    expect(tokenB.length).toBeGreaterThan(20);
  });

  it('profil sendiri memuat email + reputasi awal 0', async () => {
    const me = await api('GET', '/v1/me', { token: tokenA });
    expect(me.response.status).toBe(200);
    const profile = me.body?.data as { email: string; reputation: number; badges: string[] };
    expect(profile.email).toBe(userA.email);
    expect(profile.reputation).toBe(0);
  });

  it('membuat diskusi published (+5 reputasi)', async () => {
    const created = await api('POST', '/v1/discussions', {
      token: tokenA,
      body: {
        title: `Diskusi live Supabase ${stamp} yang cukup panjang`,
        category: 'backend-engineering',
        tags: ['typescript'],
        body: 'Isi diskusi live yang cukup panjang agar lolos validasi minimum dua puluh karakter.',
      },
    });
    expect(created.response.status).toBe(201);
    const data = created.body?.data as { id: string; slug: string };
    discussionId = data.id;
    discussionSlug = data.slug;

    const profile = await api('GET', `/v1/members/${userA.username}`, { token: tokenA });
    expect((profile.body?.data as { reputation: number }).reputation).toBe(5);
  });

  it('draft tidak terlihat publik maupun user lain', async () => {
    const draft = await api('POST', '/v1/discussions', {
      token: tokenA,
      body: {
        title: `Draft live rahasia ${stamp} yang cukup panjang`,
        category: 'backend-engineering',
        tags: [],
        body: 'Isi draft live yang cukup panjang agar lolos validasi minimum.',
        status: 'draft',
      },
    });
    const slug = (draft.body?.data as { slug: string }).slug;
    const pub = await api('GET', `/v1/discussions/${slug}`);
    expect(pub.response.status).toBe(404);
    const other = await api('GET', `/v1/discussions/${slug}`, { token: tokenB });
    expect(other.response.status).toBe(404);
    const mine = await api('GET', '/v1/me/discussions', { token: tokenA });
    expect(mine.response.status).toBe(200);
  });

  it('balasan + vote + bookmark + accepted answer', async () => {
    const replyRes = await api('POST', `/v1/discussions/${discussionId}/replies`, {
      token: tokenB,
      body: { body: 'Balasan live yang cukup panjang agar valid.' },
    });
    expect(replyRes.response.status).toBe(201);
    replyId = (replyRes.body?.data as { id: string }).id;

    const vote = await api('PUT', `/v1/discussions/${discussionId}/vote`, { token: tokenB });
    expect((vote.body?.data as { voteCount: number }).voteCount).toBe(1);

    const bm = await api('PUT', `/v1/discussions/${discussionId}/bookmark`, { token: tokenB });
    expect(bm.response.status).toBe(200);
    const list = await api('GET', '/v1/me/bookmarks', { token: tokenB });
    expect(((list.body?.data as Array<{ id: string }>) ?? []).length).toBe(1);

    const accept = await api('PATCH', `/v1/discussions/${discussionId}/accepted`, {
      token: tokenA,
      body: { replyId },
    });
    expect(accept.response.status).toBe(200);
    expect((accept.body?.data as { acceptedReplyId: string }).acceptedReplyId).toBe(replyId);

    const detail = await api('GET', `/v1/discussions/${discussionSlug}`);
    expect((detail.body?.data as { voteCount: number }).voteCount).toBe(1);
  });

  it('report masuk antrean + duplikat ditolak', async () => {
    const report = await api('POST', '/v1/reports', {
      token: tokenB,
      body: { targetType: 'discussion', targetId: discussionId, reasonCode: 'spam' },
    });
    expect(report.response.status).toBe(201);

    const dup = await api('POST', '/v1/reports', {
      token: tokenB,
      body: { targetType: 'discussion', targetId: discussionId, reasonCode: 'spam' },
    });
    expect(dup.response.status).toBe(409);
  });

  it('member biasa ditolak masuk area moderasi', async () => {
    const res = await api('GET', '/v1/moderation/reports', { token: tokenA });
    expect(res.response.status).toBe(403);
  });
});

describe.runIf(LIVE)(
  'supabase live: moderasi (butuh MOD_EMAIL/MOD_PASSWORD role moderator)',
  () => {
    const modEmail = process.env.MOD_EMAIL ?? '';
    const modPassword = process.env.MOD_PASSWORD ?? '';

    it('moderator hide + restore + audit tercatat', async () => {
      if (!modEmail || !modPassword) {
        console.warn('SKIP moderasi live: set MOD_EMAIL/MOD_PASSWORD (user dengan role moderator)');
        return;
      }
      const login = await api('POST', '/v1/auth/login', {
        body: { identifier: modEmail, password: modPassword },
      });
      expect(login.response.status).toBe(200);
      const modToken = (login.body?.data as { token: string }).token;

      const queue = await api('GET', '/v1/moderation/reports?status=open', { token: modToken });
      expect(queue.response.status).toBe(200);
      expect(((queue.body?.data as unknown[]) ?? []).length).toBeGreaterThan(0);

      const hide = await api('PATCH', `/v1/moderation/discussions/${discussionId}`, {
        token: modToken,
        body: { status: 'hidden', reason: 'Uji live moderasi' },
      });
      expect(hide.response.status).toBe(200);

      const gone = await api('GET', `/v1/discussions/${discussionSlug}`);
      expect(gone.response.status).toBe(404);

      const audit = await api('GET', '/v1/moderation/actions?limit=5', { token: modToken });
      const actions = audit.body?.data as Array<{ actionType: string }>;
      expect(actions.some((a) => a.actionType === 'hide')).toBe(true);

      const restore = await api('PATCH', `/v1/moderation/discussions/${discussionId}`, {
        token: modToken,
        body: { status: 'published', reason: 'Uji live selesai' },
      });
      expect(restore.response.status).toBe(200);
    });
  },
);
