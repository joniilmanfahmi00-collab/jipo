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

async function signup(username: string): Promise<{ token: string }> {
  const res = await api('POST', '/v1/auth/signup', {
    body: {
      email: `${username}@example.com`,
      username,
      displayName: username,
      password: 'password123',
    },
  });
  expect(res.response.status).toBe(201);
  return { token: (res.body?.data as { token: string }).token };
}

async function login(identifier: string): Promise<string> {
  const res = await api('POST', '/v1/auth/login', {
    body: { identifier, password: 'password123' },
  });
  expect(res.response.status).toBe(200);
  return (res.body?.data as { token: string }).token;
}

async function createDiscussion(
  token: string,
  overrides?: Record<string, unknown>,
): Promise<{ id: string; slug: string }> {
  const res = await api('POST', '/v1/discussions', {
    token,
    body: {
      title: 'Diskusi untuk pengujian engagement M4 yang cukup panjang',
      category: 'backend-engineering',
      tags: [],
      body: 'Isi diskusi yang cukup panjang agar lolos validasi minimum dua puluh karakter.',
      ...overrides,
    },
  });
  expect(res.response.status).toBe(201);
  return res.body?.data as { id: string; slug: string };
}

describe('votes', () => {
  it('PUT idempoten, DELETE menghapus, anon 401', async () => {
    const penulis = await signup('vpenulis');
    const pemilih = await signup('vpemilih');
    const discussion = await createDiscussion(penulis.token);

    const anon = await api('PUT', `/v1/discussions/${discussion.id}/vote`);
    expect(anon.response.status).toBe(401);

    const first = await api('PUT', `/v1/discussions/${discussion.id}/vote`, {
      token: pemilih.token,
    });
    expect(first.response.status).toBe(200);
    expect((first.body?.data as { voteCount: number }).voteCount).toBe(1);

    const second = await api('PUT', `/v1/discussions/${discussion.id}/vote`, {
      token: pemilih.token,
    });
    expect((second.body?.data as { voteCount: number }).voteCount).toBe(1);

    const removed = await api('DELETE', `/v1/discussions/${discussion.id}/vote`, {
      token: pemilih.token,
    });
    expect((removed.body?.data as { voted: boolean }).voted).toBe(false);
    expect((removed.body?.data as { voteCount: number }).voteCount).toBe(0);
  });

  it('vote pada draft 404, pada locked 403', async () => {
    const user = await signup('vuser');
    const draft = await createDiscussion(user.token, {
      title: 'Draft untuk uji vote yang harusnya gagal total ya',
      status: 'draft',
    });
    const onDraft = await api('PUT', `/v1/discussions/${draft.id}/vote`, { token: user.token });
    expect(onDraft.response.status).toBe(404);

    const moderatorToken = await login('maya');
    const pub = await createDiscussion(user.token);
    await api('PATCH', `/v1/moderation/discussions/${pub.id}`, {
      token: moderatorToken,
      body: { status: 'locked', reason: 'Uji kunci voting' },
    });
    const onLocked = await api('PUT', `/v1/discussions/${pub.id}/vote`, { token: user.token });
    expect(onLocked.response.status).toBe(403);
  });

  it('vote balasan + lookup status', async () => {
    const penulis = await signup('vpenulis2');
    const pemilih = await signup('vpemilih2');
    const discussion = await createDiscussion(penulis.token);
    const replyRes = await api('POST', `/v1/discussions/${discussion.id}/replies`, {
      token: penulis.token,
      body: { body: 'Balasan yang akan divote oleh anggota lain.' },
    });
    const replyId = (replyRes.body?.data as { id: string }).id;

    await api('PUT', `/v1/replies/${replyId}/vote`, { token: pemilih.token });
    const lookup = await api('POST', '/v1/votes/lookup', {
      token: pemilih.token,
      body: {
        items: [
          { targetType: 'discussion', targetId: discussion.id },
          { targetType: 'reply', targetId: replyId },
        ],
      },
    });
    expect(lookup.response.status).toBe(200);
    const states = lookup.body?.data as Array<{
      targetId: string;
      voted: boolean;
      voteCount: number;
    }>;
    expect(states.find((s) => s.targetId === discussion.id)?.voted).toBe(false);
    const replyState = states.find((s) => s.targetId === replyId);
    expect(replyState?.voted).toBe(true);
    expect(replyState?.voteCount).toBe(1);

    const detail = await api('GET', `/v1/discussions/${discussion.slug}`);
    const replies = await api('GET', `/v1/discussions/${discussion.slug}/replies`);
    expect((detail.body?.data as { voteCount: number }).voteCount).toBe(0);
    expect((replies.body?.data as Array<{ voteCount: number }>)[0]?.voteCount).toBe(1);
  });
});

describe('bookmarks', () => {
  it('PUT/DELETE idempoten + daftar bookmark', async () => {
    const user = await signup('buser');
    const discussion = await createDiscussion(user.token);

    const put = await api('PUT', `/v1/discussions/${discussion.id}/bookmark`, {
      token: user.token,
    });
    expect(put.response.status).toBe(200);

    const state = await api('GET', `/v1/discussions/${discussion.id}/bookmark`, {
      token: user.token,
    });
    expect((state.body?.data as { bookmarked: boolean }).bookmarked).toBe(true);

    const list = await api('GET', '/v1/me/bookmarks', { token: user.token });
    expect(list.response.status).toBe(200);
    expect(((list.body?.data as Array<{ slug: string }>) ?? []).map((d) => d.slug)).toContain(
      discussion.slug,
    );

    await api('DELETE', `/v1/discussions/${discussion.id}/bookmark`, { token: user.token });
    const list2 = await api('GET', '/v1/me/bookmarks', { token: user.token });
    expect(list2.body?.data as Array<unknown>).toHaveLength(0);
  });

  it('bookmark draft orang lain 404', async () => {
    const a = await signup('buser2');
    const b = await signup('buser3');
    const draft = await createDiscussion(a.token, {
      title: 'Draft rahasia untuk uji bookmark yang gagal',
      status: 'draft',
    });
    const res = await api('PUT', `/v1/discussions/${draft.id}/bookmark`, { token: b.token });
    expect(res.response.status).toBe(404);
  });
});

describe('accepted answer', () => {
  it('pemilik menandai, non-pemilik 403, tampil di detail + badge', async () => {
    const pemilik = await signup('powner');
    const penjawab = await signup('panswer');
    const orangLain = await signup('pother');
    const discussion = await createDiscussion(pemilik.token);
    const replyRes = await api('POST', `/v1/discussions/${discussion.id}/replies`, {
      token: penjawab.token,
      body: { body: 'Jawaban yang layak ditandai sebagai jawaban diterima.' },
    });
    const replyId = (replyRes.body?.data as { id: string }).id;

    const forbidden = await api('PATCH', `/v1/discussions/${discussion.id}/accepted`, {
      token: orangLain.token,
      body: { replyId },
    });
    expect(forbidden.response.status).toBe(403);

    const accept = await api('PATCH', `/v1/discussions/${discussion.id}/accepted`, {
      token: pemilik.token,
      body: { replyId },
    });
    expect(accept.response.status).toBe(200);

    const detail = await api('GET', `/v1/discussions/${discussion.slug}`);
    expect((detail.body?.data as { acceptedReplyId: string }).acceptedReplyId).toBe(replyId);

    const listed = await api('GET', '/v1/discussions?limit=50');
    const found = (
      (listed.body?.data as Array<{ slug: string; acceptedReplyId: string | null }>) ?? []
    ).find((d) => d.slug === discussion.slug);
    expect(found?.acceptedReplyId).toBe(replyId);

    // Reputasi: penjawab +15, pemilik +2 penanda.
    const answererProfile = await api('GET', '/v1/members/panswer');
    expect((answererProfile.body?.data as { reputation: number }).reputation).toBe(3 + 15);
    const ownerProfile = await api('GET', '/v1/members/powner');
    expect((ownerProfile.body?.data as { reputation: number }).reputation).toBe(5 + 2);
  });

  it('menolak balasan dari diskusi lain', async () => {
    const pemilik = await signup('powner2');
    const d1 = await createDiscussion(pemilik.token);
    const d2 = await createDiscussion(pemilik.token, {
      title: 'Diskusi kedua untuk uji accepted lintas topik ya',
    });
    const replyRes = await api('POST', `/v1/discussions/${d2.id}/replies`, {
      token: pemilik.token,
      body: { body: 'Balasan di diskusi lain yang cukup panjang.' },
    });
    const otherReplyId = (replyRes.body?.data as { id: string }).id;

    const res = await api('PATCH', `/v1/discussions/${d1.id}/accepted`, {
      token: pemilik.token,
      body: { replyId: otherReplyId },
    });
    expect(res.response.status).toBe(400);
  });

  it('batalkan tanda dengan replyId null', async () => {
    const pemilik = await signup('powner3');
    const discussion = await createDiscussion(pemilik.token);
    const replyRes = await api('POST', `/v1/discussions/${discussion.id}/replies`, {
      token: pemilik.token,
      body: { body: 'Jawaban sendiri yang cukup panjang untuk valid.' },
    });
    const replyId = (replyRes.body?.data as { id: string }).id;
    await api('PATCH', `/v1/discussions/${discussion.id}/accepted`, {
      token: pemilik.token,
      body: { replyId },
    });
    const clear = await api('PATCH', `/v1/discussions/${discussion.id}/accepted`, {
      token: pemilik.token,
      body: { replyId: null },
    });
    expect(clear.response.status).toBe(200);
    expect((clear.body?.data as { acceptedReplyId: string | null }).acceptedReplyId).toBeNull();
  });
});

describe('reputasi, badge, direktori', () => {
  it('poin terbit +5 dan balasan +3, tanpa ganda', async () => {
    const user = await signup('repuser');
    const discussion = await createDiscussion(user.token);
    const profile1 = await api('GET', '/v1/members/repuser');
    expect((profile1.body?.data as { reputation: number }).reputation).toBe(5);
    expect((profile1.body?.data as { badges: string[] }).badges).toContain('penanya');

    await api('POST', `/v1/discussions/${discussion.id}/replies`, {
      token: user.token,
      body: { body: 'Balasan pertama yang cukup panjang untuk valid.' },
    });
    const profile2 = await api('GET', '/v1/members/repuser');
    expect((profile2.body?.data as { reputation: number }).reputation).toBe(8);
    expect((profile2.body?.data as { badges: string[] }).badges).toContain('penjawab');
  });

  it('direktori terurut reputasi, tanpa email', async () => {
    await signup('dirlow');
    const high = await signup('dirhigh');
    await createDiscussion(high.token);
    await createDiscussion(high.token, {
      title: 'Diskusi kedua dirhigh yang cukup panjang judulnya',
    });

    const res = await api('GET', '/v1/members?limit=50');
    expect(res.response.status).toBe(200);
    const members = res.body?.data as Array<{
      username: string;
      reputation: number;
      email?: string;
    }>;
    expect(members.length).toBeGreaterThan(2);
    expect(JSON.stringify(res.body)).not.toContain('@example.com');
    expect(members[0]!.reputation).toBeGreaterThanOrEqual(members[1]!.reputation);
    expect(members.find((m) => m.username === 'dirhigh')?.reputation).toBe(10);
  });
});

describe('search multi-istilah', () => {
  it('semua istilah harus cocok (AND)', async () => {
    const and = await api('GET', '/v1/search?q=token+sesi');
    expect(and.response.status).toBe(200);
    const data = and.body?.data as Array<{ slug: string }>;
    expect(data.length).toBeGreaterThan(0);
    expect(data.every((d) => d.slug.includes('token-sesi'))).toBe(true);

    const none = await api('GET', '/v1/search?q=token+zxywqkaca');
    expect((none.body?.data as Array<unknown>) ?? []).toHaveLength(0);
  });
});
