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

async function signup(username: string, role?: 'member'): Promise<{ token: string; id: string }> {
  void role;
  const email = `${username}@example.com`;
  const res = await api('POST', '/v1/auth/signup', {
    body: { email, username, displayName: username, password: 'password123' },
  });
  expect(res.response.status).toBe(201);
  const data = res.body?.data as { token: string; user: { id: string } };
  return { token: data.token, id: data.user.id };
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
      title: 'Diskusi untuk pengujian moderasi dan pelaporan konten',
      category: 'backend-engineering',
      tags: [],
      body: 'Isi diskusi yang cukup panjang agar lolos validasi minimum dua puluh karakter.',
      ...overrides,
    },
  });
  expect(res.response.status).toBe(201);
  return res.body?.data as { id: string; slug: string };
}

describe('POST /v1/reports', () => {
  it('anonim ditolak 401', async () => {
    const { response } = await api('POST', '/v1/reports', {
      body: { targetType: 'discussion', targetId: 'x', reasonCode: 'spam' },
    });
    expect(response.status).toBe(401);
  });

  it('anggota dapat melaporkan diskusi publik', async () => {
    const pelapor = await signup('pelapor1');
    const penulis = await signup('penulis1');
    const discussion = await createDiscussion(penulis.token);

    const res = await api('POST', '/v1/reports', {
      token: pelapor.token,
      body: {
        targetType: 'discussion',
        targetId: discussion.id,
        reasonCode: 'spam',
        details: 'Promosi berulang tanpa konteks teknis.',
      },
    });
    expect(res.response.status).toBe(201);
    expect((res.body?.data as { status: string }).status).toBe('open');
  });

  it('menolak laporan duplikat yang masih terbuka (409)', async () => {
    const pelapor = await signup('pelapor2');
    const penulis = await signup('penulis2');
    const discussion = await createDiscussion(penulis.token);
    const payload = {
      targetType: 'discussion',
      targetId: discussion.id,
      reasonCode: 'spam',
    };

    const first = await api('POST', '/v1/reports', { token: pelapor.token, body: payload });
    expect(first.response.status).toBe(201);

    const second = await api('POST', '/v1/reports', { token: pelapor.token, body: payload });
    expect(second.response.status).toBe(409);
  });

  it('menolak alasan tidak valid dan target draft (404 tanpa bocor)', async () => {
    const pelapor = await signup('pelapor3');
    const penulis = await signup('penulis3');
    const draft = await createDiscussion(penulis.token, {
      title: 'Draft rahasia yang tidak boleh terlihat siapa pun juga',
      status: 'draft',
    });

    const badReason = await api('POST', '/v1/reports', {
      token: pelapor.token,
      body: { targetType: 'discussion', targetId: draft.id, reasonCode: 'tidak-ada' },
    });
    expect(badReason.response.status).toBe(400);

    const hidden = await api('POST', '/v1/reports', {
      token: pelapor.token,
      body: { targetType: 'discussion', targetId: draft.id, reasonCode: 'spam' },
    });
    // Draft milik orang lain: 404 agar tidak membocorkan keberadaannya.
    expect(hidden.response.status).toBe(404);
  });
});

describe('moderation endpoints: otorisasi', () => {
  it('member biasa ditolak 403, anonim 401', async () => {
    const member = await signup('biasa1');

    const asMember = await api('GET', '/v1/moderation/reports', { token: member.token });
    expect(asMember.response.status).toBe(403);

    const asAnon = await api('GET', '/v1/moderation/reports');
    expect(asAnon.response.status).toBe(401);
  });

  it('moderator/eskalasi: moderator tidak bisa ubah role (403), admin bisa', async () => {
    const member = await signup('korban1');
    const moderatorToken = await login('maya');
    const adminToken = await login('ayu');

    const byMod = await api(
      'PATCH',
      `/v1/moderation/members/${member.id === '' ? 'x' : 'korban1'}`,
      {
        token: moderatorToken,
        body: { role: 'moderator' },
      },
    );
    expect(byMod.response.status).toBe(403);

    const byAdmin = await api('PATCH', '/v1/moderation/members/korban1', {
      token: adminToken,
      body: { role: 'moderator' },
    });
    expect(byAdmin.response.status).toBe(200);
    expect((byAdmin.body?.data as { role: string }).role).toBe('moderator');

    const selfDemote = await api('PATCH', '/v1/moderation/members/ayu', {
      token: adminToken,
      body: { role: 'member' },
    });
    expect(selfDemote.response.status).toBe(403);
  });
});

describe('hide / lock / restore', () => {
  it('hide menyembunyikan dari publik + tercatat di audit', async () => {
    const penulis = await signup('penulis4');
    const discussion = await createDiscussion(penulis.token);
    const moderatorToken = await login('maya');

    const hide = await api('PATCH', `/v1/moderation/discussions/${discussion.id}`, {
      token: moderatorToken,
      body: { status: 'hidden', reason: 'Spam promosi berulang' },
    });
    expect(hide.response.status).toBe(200);

    const gone = await api('GET', `/v1/discussions/${discussion.slug}`);
    expect(gone.response.status).toBe(404);

    const listed = await api('GET', '/v1/discussions?limit=50');
    const slugs = ((listed.body?.data as Array<{ slug: string }>) ?? []).map((i) => i.slug);
    expect(slugs).not.toContain(discussion.slug);

    const audit = await api('GET', '/v1/moderation/actions?limit=10', { token: moderatorToken });
    expect(audit.response.status).toBe(200);
    const actions = audit.body?.data as Array<{
      actionType: string;
      reason: string;
      moderatorUsername: string;
    }>;
    expect(
      actions.some((a) => a.actionType === 'hide' && a.reason === 'Spam promosi berulang'),
    ).toBe(true);
    expect(actions.every((a) => !JSON.stringify(a).includes('@'))).toBe(true);

    // Restore mengembalikan ke publik.
    const restore = await api('PATCH', `/v1/moderation/discussions/${discussion.id}`, {
      token: moderatorToken,
      body: { status: 'published', reason: 'Banding diterima, konten sudah diperbaiki' },
    });
    expect(restore.response.status).toBe(200);
    const back = await api('GET', `/v1/discussions/${discussion.slug}`);
    expect(back.response.status).toBe(200);
  });

  it('lock menutup balasan baru tapi isi tetap terbaca', async () => {
    const penulis = await signup('penulis5');
    const discussion = await createDiscussion(penulis.token);
    const moderatorToken = await login('maya');

    const lock = await api('PATCH', `/v1/moderation/discussions/${discussion.id}`, {
      token: moderatorToken,
      body: { status: 'locked', reason: 'Diskusi sudah cukup, lanjutkan di topik baru' },
    });
    expect(lock.response.status).toBe(200);

    const detail = await api('GET', `/v1/discussions/${discussion.slug}`);
    expect(detail.response.status).toBe(200);

    const reply = await api('POST', `/v1/discussions/${discussion.id}/replies`, {
      token: penulis.token,
      body: { body: 'Balasan yang seharusnya ditolak karena terkunci.' },
    });
    expect(reply.response.status).toBe(403);
  });

  it('hide balasan menghapus dari daftar publik', async () => {
    const penulis = await signup('penulis6');
    const discussion = await createDiscussion(penulis.token);
    const replyRes = await api('POST', `/v1/discussions/${discussion.id}/replies`, {
      token: penulis.token,
      body: { body: 'Balasan bermasalah yang harus disembunyikan moderator.' },
    });
    const replyId = (replyRes.body?.data as { id: string }).id;
    const moderatorToken = await login('maya');

    const hide = await api('PATCH', `/v1/moderation/replies/${replyId}`, {
      token: moderatorToken,
      body: { status: 'hidden', reason: 'Mengandung informasi pribadi' },
    });
    expect(hide.response.status).toBe(200);

    const replies = await api('GET', `/v1/discussions/${discussion.slug}/replies`);
    const bodies = ((replies.body?.data as Array<{ body: string }>) ?? []).map((r) => r.body);
    expect(bodies.some((b) => b.includes('bermasalah'))).toBe(false);
  });

  it('alasan wajib diisi; draft tidak bisa dimoderasi', async () => {
    const penulis = await signup('penulis7');
    const discussion = await createDiscussion(penulis.token);
    const moderatorToken = await login('maya');

    const noReason = await api('PATCH', `/v1/moderation/discussions/${discussion.id}`, {
      token: moderatorToken,
      body: { status: 'hidden', reason: '' },
    });
    expect(noReason.response.status).toBe(400);

    const draft = await createDiscussion(penulis.token, {
      title: 'Draft lain yang tidak boleh disentuh moderasi status',
      status: 'draft',
    });
    const onDraft = await api('PATCH', `/v1/moderation/discussions/${draft.id}`, {
      token: moderatorToken,
      body: { status: 'hidden', reason: 'Uji draft' },
    });
    expect(onDraft.response.status).toBe(400);
  });
});

describe('antrean laporan', () => {
  it('moderator melihat laporan + ubah status tercatat', async () => {
    const pelapor = await signup('pelapor4');
    const penulis = await signup('penulis8');
    const discussion = await createDiscussion(penulis.token);
    await api('POST', '/v1/reports', {
      token: pelapor.token,
      body: { targetType: 'discussion', targetId: discussion.id, reasonCode: 'misleading' },
    });

    const moderatorToken = await login('maya');
    const queue = await api('GET', '/v1/moderation/reports?status=open', { token: moderatorToken });
    expect(queue.response.status).toBe(200);
    const items = queue.body?.data as Array<{
      id: string;
      targetSnapshot: string;
      reasonCode: string;
      reporterUsername: string;
    }>;
    expect(items.length).toBeGreaterThan(0);
    expect(items[0]?.targetSnapshot.length).toBeGreaterThan(0);
    expect(JSON.stringify(queue.body)).not.toContain('@example.com');

    const update = await api('PATCH', `/v1/moderation/reports/${items[0]?.id}`, {
      token: moderatorToken,
      body: { status: 'reviewing' },
    });
    expect(update.response.status).toBe(200);
    expect((update.body?.data as { status: string }).status).toBe('reviewing');
  });
});
