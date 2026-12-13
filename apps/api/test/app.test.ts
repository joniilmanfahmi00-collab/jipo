import { describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { allSeedEmails } from '../src/database/repository';

async function getJson(path: string) {
  const response = await app.request(path);
  return { response, body: (await response.json()) as Record<string, unknown> };
}

interface SummaryItem {
  slug: string;
  title: string;
  publishedAt: string;
}

describe('GET /v1/health', () => {
  it('mengembalikan teks ok', async () => {
    const response = await app.request('/v1/health');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('ok');
  });
});

describe('GET /v1/categories', () => {
  it('mengembalikan kategori aktif berurutan', async () => {
    const { response, body } = await getJson('/v1/categories');
    expect(response.status).toBe(200);
    const data = body.data as Array<{ slug: string; position: number }>;
    expect(data.length).toBe(13);
    expect(data[0]?.slug).toBe('backend-engineering');
    expect(data.map((item) => item.position)).toEqual(
      [...data.map((item) => item.position)].sort((a, b) => a - b),
    );
  });
});

describe('GET /v1/discussions', () => {
  it('default limit 20 dan maksimum 50', async () => {
    const { body } = await getJson('/v1/discussions?limit=999');
    const data = body.data as SummaryItem[];
    expect(data.length).toBeLessThanOrEqual(50);
    expect(data.length).toBe(12);
  });

  it('tidak membocorkan draft atau hidden', async () => {
    const { body } = await getJson('/v1/discussions?limit=50');
    const data = body.data as SummaryItem[];
    const slugs = data.map((item) => item.slug);
    expect(slugs).not.toContain('draft-benchmark-jsonb-postgresql');
    expect(slugs).not.toContain('konten-uji-moderasi-hidden');
  });

  it('mendukung pagination cursor tanpa duplikasi', async () => {
    const first = await getJson('/v1/discussions?limit=5');
    const firstData = first.body.data as SummaryItem[];
    const meta = first.body.meta as { nextCursor: string | null };
    expect(firstData).toHaveLength(5);
    expect(meta.nextCursor).toBeTruthy();

    const second = await getJson(`/v1/discussions?limit=5&cursor=${meta.nextCursor}`);
    const secondData = second.body.data as SummaryItem[];
    const firstSlugs = new Set(firstData.map((item) => item.slug));
    expect(secondData.every((item) => !firstSlugs.has(item.slug))).toBe(true);
    expect(
      secondData[0]?.publishedAt.localeCompare(firstData.at(-1)?.publishedAt ?? ''),
    ).toBeLessThanOrEqual(0);
  });

  it('menolak cursor tidak valid', async () => {
    const { response, body } = await getJson('/v1/discussions?cursor=not-a-cursor');
    expect(response.status).toBe(400);
    expect((body.error as { code: string }).code).toBe('VALIDATION_ERROR');
  });

  it('memfilter berdasarkan kategori dan tag', async () => {
    const byCategory = await getJson('/v1/discussions?category=frontend-engineering&limit=50');
    const categoryData = byCategory.body.data as Array<{ category: { slug: string } }>;
    expect(categoryData.length).toBeGreaterThan(0);
    expect(categoryData.every((item) => item.category.slug === 'frontend-engineering')).toBe(true);

    const byTag = await getJson('/v1/discussions?tag=postgresql&limit=50');
    const tagData = byTag.body.data as Array<{ tags: Array<{ slug: string }> }>;
    expect(tagData.length).toBeGreaterThan(0);
    expect(tagData.every((item) => item.tags.some((tag) => tag.slug === 'postgresql'))).toBe(true);
  });
});

describe('GET /v1/discussions/:slug', () => {
  it('mengembalikan diskusi published', async () => {
    const { response, body } = await getJson(
      '/v1/discussions/menyimpan-token-sesi-aman-di-sveltekit',
    );
    expect(response.status).toBe(200);
    const data = body.data as { title: string; body: string; status: string };
    expect(data.title).toContain('token sesi');
    expect(data.body.length).toBeGreaterThan(0);
    expect(data.status).toBe('published');
  });

  it('mengembalikan 404 untuk draft dan hidden', async () => {
    for (const slug of ['draft-benchmark-jsonb-postgresql', 'konten-uji-moderasi-hidden']) {
      const { response, body } = await getJson(`/v1/discussions/${slug}`);
      expect(response.status).toBe(404);
      expect((body.error as { code: string }).code).toBe('NOT_FOUND');
    }
  });
});

describe('GET /v1/discussions/:slug/replies', () => {
  it('hanya mengembalikan balasan visible', async () => {
    const { response, body } = await getJson(
      '/v1/discussions/supabase-rls-policy-public-read-member-write/replies',
    );
    expect(response.status).toBe(200);
    const data = body.data as Array<{ body: string }>;
    expect(data).toHaveLength(2);
    expect(data.some((reply) => reply.body.includes('disembunyikan moderator'))).toBe(false);
  });

  it('404 jika diskusi tidak publik', async () => {
    const { response } = await getJson('/v1/discussions/draft-benchmark-jsonb-postgresql/replies');
    expect(response.status).toBe(404);
  });
});

describe('GET /v1/members/:username', () => {
  it('mengembalikan profil publik tanpa email', async () => {
    const { response, body } = await getJson('/v1/members/raka');
    expect(response.status).toBe(200);
    const serialized = JSON.stringify(body);
    for (const email of allSeedEmails()) {
      expect(serialized).not.toContain(email);
    }
    expect((body.data as { username: string }).username).toBe('raka');
  });

  it('404 untuk username tidak dikenal', async () => {
    const { response } = await getJson('/v1/members/tidak-ada');
    expect(response.status).toBe(404);
  });
});

describe('GET /v1/search', () => {
  it('mencari konten publik', async () => {
    const { response, body } = await getJson('/v1/search?q=postgres');
    expect(response.status).toBe(200);
    const data = body.data as SummaryItem[];
    expect(data.length).toBeGreaterThan(0);
  });

  it('menolak query terlalu pendek', async () => {
    const { response, body } = await getJson('/v1/search?q=a');
    expect(response.status).toBe(400);
    expect((body.error as { code: string }).code).toBe('VALIDATION_ERROR');
  });

  it('tidak mengembalikan konten hidden', async () => {
    const { body } = await getJson('/v1/search?q=moderasi');
    const data = body.data as SummaryItem[];
    expect(data.map((item) => item.slug)).not.toContain('konten-uji-moderasi-hidden');
  });
});

describe('not found handler', () => {
  it('mengembalikan format error konsisten', async () => {
    const { response, body } = await getJson('/v1/tidak-ada');
    expect(response.status).toBe(404);
    expect((body.error as { code: string; message: string }).code).toBe('NOT_FOUND');
    expect((body.error as { message: string }).message).toBeTruthy();
    expect(JSON.stringify(body)).not.toContain('stack');
  });
});
