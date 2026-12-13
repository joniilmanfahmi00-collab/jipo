import type {
  CategoryRecord,
  DiscussionRecord,
  MemberRecord,
  ReplyRecord,
  TagRecord,
} from './records';

/**
 * Seed data lokal untuk pengembangan (tanpa Supabase).
 *
 * Data ini meniru isi database Supabase PostgreSQL setelah M2.
 * Saat Supabase tersedia, repository akan diganti implementasi SQL dan file
 * ini hanya dipakai untuk demo/test.
 *
 * Catatan:
 * - `email` adalah data privat; tidak pernah diekspos endpoint publik.
 * - Ada konten draft dan hidden untuk menguji filter status.
 * - Tanggal sengaja statis agar test deterministik.
 *
 * Seed data TIDAK di-import ke bundle web.
 */

export const members: MemberRecord[] = [
  {
    id: 'a0000000-0000-4000-8000-000000000001',
    username: 'ayu',
    displayName: 'Ayu Lestari',
    email: 'ayu@example.com',
    bio: 'Engineering manager yang suka membahas karier, proses tim, dan maintainership open source.',
    websiteUrl: null,
    githubUrl: 'https://github.com/ayulestari',
    avatarPath: null,
    role: 'admin',
    joinedAt: '2026-08-02T04:00:00.000Z',
  },
  {
    id: 'a0000000-0000-4000-8000-000000000002',
    username: 'maya',
    displayName: 'Maya Kusuma',
    email: 'maya@example.com',
    bio: 'Security engineer. Fokus pada AppSec, RLS, dan keamanan web.',
    websiteUrl: null,
    githubUrl: 'https://github.com/mayakusuma',
    avatarPath: null,
    role: 'moderator',
    joinedAt: '2026-08-05T04:00:00.000Z',
  },
  {
    id: 'a0000000-0000-4000-8000-000000000003',
    username: 'raka',
    displayName: 'Raka Pratama',
    email: 'raka@example.com',
    bio: 'Backend engineer. PostgreSQL, TypeScript, dan arsitektur yang sederhana.',
    websiteUrl: 'https://raka.dev',
    githubUrl: 'https://github.com/rakapratama',
    avatarPath: null,
    role: 'member',
    joinedAt: '2026-08-10T04:00:00.000Z',
  },
  {
    id: 'a0000000-0000-4000-8000-000000000004',
    username: 'sinta',
    displayName: 'Sinta Maharani',
    email: 'sinta@example.com',
    bio: 'Frontend engineer. Svelte, aksesibilitas, dan performa web.',
    websiteUrl: null,
    githubUrl: 'https://github.com/sintamaharani',
    avatarPath: null,
    role: 'member',
    joinedAt: '2026-08-14T04:00:00.000Z',
  },
  {
    id: 'a0000000-0000-4000-8000-000000000005',
    username: 'budi',
    displayName: 'Budi Santoso',
    email: 'budi@example.com',
    bio: 'Platform engineer. Docker, Kubernetes, dan otomasi deployment.',
    websiteUrl: null,
    githubUrl: null,
    avatarPath: null,
    role: 'member',
    joinedAt: '2026-09-01T04:00:00.000Z',
  },
  {
    id: 'a0000000-0000-4000-8000-000000000006',
    username: 'dimas',
    displayName: 'Dimas Anggara',
    email: 'dimas@example.com',
    bio: 'Data dan AI engineer. Suka eksperimen kecil yang bisa diukur.',
    websiteUrl: null,
    githubUrl: null,
    avatarPath: null,
    role: 'member',
    joinedAt: '2026-09-12T04:00:00.000Z',
  },
];

export const categories: CategoryRecord[] = [
  {
    slug: 'backend-engineering',
    name: 'Backend Engineering',
    description: 'API, service, bahasa pemrograman, dan rekayasa sisi server.',
    position: 1,
    isActive: true,
  },
  {
    slug: 'frontend-engineering',
    name: 'Frontend Engineering',
    description: 'UI, browser, framework, aksesibilitas, dan performa web.',
    position: 2,
    isActive: true,
  },
  {
    slug: 'mobile-engineering',
    name: 'Mobile Engineering',
    description: 'Android, iOS, dan cross-platform mobile development.',
    position: 3,
    isActive: true,
  },
  {
    slug: 'devops-platform-engineering',
    name: 'DevOps & Platform Engineering',
    description: 'CI/CD, container, observability, dan platform internal.',
    position: 4,
    isActive: true,
  },
  {
    slug: 'cloud-infrastructure',
    name: 'Cloud & Infrastructure',
    description: 'Cloud provider, jaringan, Kubernetes, dan arsitektur infrastruktur.',
    position: 5,
    isActive: true,
  },
  {
    slug: 'software-architecture',
    name: 'Software Architecture',
    description: 'Desain sistem, boundary modul, dan keputusan teknis jangka panjang.',
    position: 6,
    isActive: true,
  },
  {
    slug: 'database-engineering',
    name: 'Database Engineering',
    description: 'PostgreSQL, desain skema, indexing, dan performa query.',
    position: 7,
    isActive: true,
  },
  {
    slug: 'security-engineering',
    name: 'Security Engineering',
    description: 'AppSec, autentikasi, otorisasi, dan threat modeling.',
    position: 8,
    isActive: true,
  },
  {
    slug: 'ai-engineering',
    name: 'AI Engineering',
    description: 'LLM, RAG, evaluasi model, dan integrasi AI yang bertanggung jawab.',
    position: 9,
    isActive: true,
  },
  {
    slug: 'data-engineering',
    name: 'Data Engineering',
    description: 'Pipeline data, warehouse, kualitas data, dan analitik.',
    position: 10,
    isActive: true,
  },
  {
    slug: 'quality-engineering-testing',
    name: 'Quality Engineering & Testing',
    description: 'Test automation, strategi pengujian, dan kualitas perangkat lunak.',
    position: 11,
    isActive: true,
  },
  {
    slug: 'open-source',
    name: 'Open Source',
    description: 'Kontribusi, maintainership, lisensi, dan komunitas.',
    position: 12,
    isActive: true,
  },
  {
    slug: 'career-industry',
    name: 'Career & Industry',
    description: 'Karier, wawancara, kompensasi, dan tren industri.',
    position: 13,
    isActive: true,
  },
];

export const tags: TagRecord[] = [
  { slug: 'typescript', name: 'TypeScript', description: 'JavaScript dengan tipe statis.' },
  { slug: 'svelte', name: 'Svelte', description: 'Framework UI Svelte dan SvelteKit.' },
  { slug: 'hono', name: 'Hono', description: 'Framework HTTP ringan untuk multi-runtime.' },
  { slug: 'postgresql', name: 'PostgreSQL', description: 'Database relasional open source.' },
  { slug: 'supabase', name: 'Supabase', description: 'Platform Postgres, Auth, dan Storage.' },
  { slug: 'docker', name: 'Docker', description: 'Container dan packaging aplikasi.' },
  { slug: 'kubernetes', name: 'Kubernetes', description: 'Orkestrasi container.' },
  { slug: 'cloudflare', name: 'Cloudflare', description: 'Workers, CDN, dan layanan edge.' },
  { slug: 'security', name: 'Security', description: 'Keamanan aplikasi dan infrastruktur.' },
  { slug: 'testing', name: 'Testing', description: 'Strategi dan otomasi pengujian.' },
  { slug: 'ai', name: 'AI', description: 'Machine learning dan LLM.' },
  { slug: 'data', name: 'Data', description: 'Rekayasa dan analisis data.' },
  { slug: 'open-source', name: 'Open Source', description: 'Proyek dan komunitas open source.' },
  { slug: 'career', name: 'Career', description: 'Pengembangan karier teknologi.' },
];

export const discussions: DiscussionRecord[] = [
  {
    id: 'd0000000-0000-4000-8000-000000000001',
    slug: 'menyimpan-token-sesi-aman-di-sveltekit',
    title: 'Cara aman menyimpan token sesi di SvelteKit?',
    categorySlug: 'frontend-engineering',
    tagSlugs: ['svelte', 'security', 'typescript'],
    authorUsername: 'sinta',
    status: 'published',
    viewCount: 812,
    acceptedReplyId: null,
    publishedAt: '2026-12-11T02:30:00.000Z',
    createdAt: '2026-12-11T02:10:00.000Z',
    updatedAt: '2026-12-11T02:30:00.000Z',
    body: `Kami sedang memindahkan autentikasi dari \`localStorage\` ke cookie server-side. Beberapa hal masih saya bingungkan:

- Apakah access token Supabase sebaiknya disimpan di cookie \`HttpOnly\`?
- Bagaimana pola refresh token yang aman di SvelteKit?
- Apakah \`hooks.server.ts\` tempat yang tepat untuk memverifikasi sesi?

\`\`\`ts
// hooks.server.ts (ringkas)
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
  const session = event.cookies.get('session');
  if (session) {
    event.locals.session = await verifySession(session);
  }
  return resolve(event);
};
\`\`\`

Konteks: SvelteKit 2, adapter Netlify, Supabase Auth. Tujuan utamanya agar XSS tidak bisa mencuri token.`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000002',
    slug: 'kapan-pakai-gin-index-postgresql-full-text-search',
    title: 'PostgreSQL: kapan pakai GIN index untuk full-text search?',
    categorySlug: 'database-engineering',
    tagSlugs: ['postgresql', 'data'],
    authorUsername: 'raka',
    status: 'published',
    viewCount: 534,
    acceptedReplyId: null,
    publishedAt: '2026-12-10T07:45:00.000Z',
    createdAt: '2026-12-10T07:20:00.000Z',
    updatedAt: '2026-12-10T07:45:00.000Z',
    body: `Saya punya tabel \`discussions\` dengan judul dan isi Markdown. Rencananya search memakai full-text search bawaan PostgreSQL.

Pertanyaan:

1. Apakah GIN selalu lebih baik dari GiST untuk kasus ini?
2. Perlu kolom \`tsvector\` tersimpan (\`generated always as\`) atau cukup index ekspresi?
3. Bagaimana mengukur bahwa index benar-benar dipakai?

\`\`\`sql
ALTER TABLE discussions
  ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(body, '')), 'B')
  ) STORED;

CREATE INDEX discussions_search_idx ON discussions USING GIN (search_vector);
\`\`\`

Saya pakai konfigurasi \`simple\` dulu karena belum yakin dengan dukungan bahasa Indonesia di PostgreSQL.`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000003',
    slug: 'deploy-hono-cloudflare-workers-catatan',
    title: 'Deploy Hono ke Cloudflare Workers: catatan quota dan cold start',
    categorySlug: 'devops-platform-engineering',
    tagSlugs: ['hono', 'cloudflare', 'typescript'],
    authorUsername: 'budi',
    status: 'published',
    viewCount: 967,
    acceptedReplyId: null,
    publishedAt: '2026-12-09T03:15:00.000Z',
    createdAt: '2026-12-09T02:50:00.000Z',
    updatedAt: '2026-12-09T03:15:00.000Z',
    body: `Kami memindahkan API Hono dari VPS kecil ke Cloudflare Workers. Ringkasan pengalaman:

- Cold start hampir tidak terasa untuk worker kecil (< 1 MB bundle).
- Kuota CPU adalah batas yang paling sering mendekat, bukan jumlah request.
- \`wrangler tail\` sangat membantu saat debugging production.
- Jangan menaruh koneksi database berat di module scope.

\`\`\`toml
# wrangler.toml (ringkas)
name = "jipo-api"
main = "src/index.ts"
compatibility_date = "2026-11-01"
observability = { enabled = true }
\`\`\`

Ada yang sudah membandingkan dengan Deno Deploy atau Fly.io untuk beban serupa?`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000004',
    slug: 'supabase-rls-policy-public-read-member-write',
    title: 'Supabase RLS: policy untuk pola public read, member write',
    categorySlug: 'security-engineering',
    tagSlugs: ['supabase', 'postgresql', 'security'],
    authorUsername: 'maya',
    status: 'published',
    viewCount: 1284,
    acceptedReplyId: null,
    publishedAt: '2026-12-08T05:00:00.000Z',
    createdAt: '2026-12-08T04:35:00.000Z',
    updatedAt: '2026-12-08T05:00:00.000Z',
    body: `Pola yang kami pakai: pengunjung anonim hanya boleh membaca konten \`published\`, anggota hanya boleh menulis atas nama dirinya sendiri.

\`\`\`sql
alter table discussions enable row level security;

create policy "public read published"
  on discussions for select
  using (status = 'published' or author_id = auth.uid());

create policy "member insert own"
  on discussions for insert
  with check (auth.uid() = author_id);
\`\`\`

Beberapa jebakan yang saya temui:

- Policy \`select\` untuk author harus tetap dibatasi field: jangan sampai draft orang lain terbaca lewat join.
- \`for update\` butuh \`using\` **dan** \`with check\`.
- Service role melewati RLS. Jangan menganggap RLS melindungi query service role.
- Uji policy dengan JWT anon, member, dan moderator - bukan hanya dari SQL editor.`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000005',
    slug: 'struktur-monorepo-pnpm-web-api-typescript',
    title: 'Struktur monorepo pnpm untuk web + API TypeScript',
    categorySlug: 'software-architecture',
    tagSlugs: ['typescript'],
    authorUsername: 'raka',
    status: 'published',
    viewCount: 442,
    acceptedReplyId: null,
    publishedAt: '2026-12-06T06:20:00.000Z',
    createdAt: '2026-12-06T06:00:00.000Z',
    updatedAt: '2026-12-06T06:20:00.000Z',
    body: `Kami mulai dengan:

\`\`\`
apps/
  web/   -> SvelteKit
  api/   -> Hono
packages/
  contracts/ -> tipe request/response
\`\`\`

Prinsip yang saya pegang: jangan membuat \`packages/ui\`, \`packages/database\`, dan \`packages/config\` sebelum ada dua pemakai nyata. Shared package yang terlalu awal justru menambah biaya koordinasi.

Pertanyaan untuk yang sudah berpengalaman: bagaimana strategi kalian untuk typecheck seluruh workspace tanpa lambat?`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000006',
    slug: 'svelte-5-runes-pengalaman-migrasi',
    title: 'Svelte 5 runes: pengalaman migrasi dari stores',
    categorySlug: 'frontend-engineering',
    tagSlugs: ['svelte', 'typescript'],
    authorUsername: 'sinta',
    status: 'published',
    viewCount: 623,
    acceptedReplyId: null,
    publishedAt: '2026-12-05T08:10:00.000Z',
    createdAt: '2026-12-05T07:45:00.000Z',
    updatedAt: '2026-12-05T08:10:00.000Z',
    body: `Setelah migrasi satu dashboard kecil dari \`writable\` store ke runes, ini yang saya pelajari:

- \`$state\` untuk state lokal komponen; \`$derived\` untuk nilai turunan.
- Hindari \`$effect\` untuk sinkronisasi data yang sebenarnya bisa diturunkan.
- Store tetap berguna untuk state global lintas komponen yang tidak punya parent yang jelas.
- \`$props()\` membuat kontrak komponen lebih eksplisit.

Satu jebakan: mengubah objek besar di dalam \`$state\` tetap butuh immutability di batas modul agar mudah dilacak. Ada pengalaman lain?`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000007',
    slug: 'testing-api-hono-vitest-tanpa-server',
    title: 'Testing API Hono dengan Vitest tanpa menjalankan server',
    categorySlug: 'quality-engineering-testing',
    tagSlugs: ['testing', 'hono', 'typescript'],
    authorUsername: 'dimas',
    status: 'published',
    viewCount: 389,
    acceptedReplyId: null,
    publishedAt: '2026-12-03T04:40:00.000Z',
    createdAt: '2026-12-03T04:15:00.000Z',
    updatedAt: '2026-12-03T04:40:00.000Z',
    body: `Hono punya \`app.request()\`, jadi test tidak perlu membuka port:

\`\`\`ts
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';

describe('GET /v1/discussions', () => {
  it('membatasi limit maksimum', async () => {
    const res = await app.request('/v1/discussions?limit=999');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.length).toBeLessThanOrEqual(50);
  });
});
\`\`\`

Keuntungannya: cepat, deterministik, dan bisa jalan di CI tanpa port. Untuk auth, mock header JWT atau inject dependency verifikasi.`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000008',
    slug: 'docker-multistage-nodejs-image-lebih-kecil',
    title: 'Docker multi-stage build untuk Node.js: image turun 70%',
    categorySlug: 'devops-platform-engineering',
    tagSlugs: ['docker'],
    authorUsername: 'budi',
    status: 'published',
    viewCount: 756,
    acceptedReplyId: null,
    publishedAt: '2026-12-01T09:30:00.000Z',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:30:00.000Z',
    body: `Dari image 1.2 GB menjadi sekitar 340 MB dengan pola:

\`\`\`dockerfile
FROM node:24-alpine AS base
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml package.json pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter @jipo/api...

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm --filter @jipo/api build

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app/apps/api/dist ./dist
COPY --from=deps /app/node_modules ./node_modules
USER node
CMD ["node", "dist/index.js"]
\`\`\`

Pelajaran: urutkan layer dari yang paling jarang berubah, dan jangan pernah copy \`.env\` ke image.`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000009',
    slug: 'prompt-engineering-asisten-coding-yang-benar-benar-bekerja',
    title: 'Prompt engineering untuk asisten coding: apa yang benar-benar bekerja?',
    categorySlug: 'ai-engineering',
    tagSlugs: ['ai'],
    authorUsername: 'dimas',
    status: 'published',
    viewCount: 1042,
    acceptedReplyId: null,
    publishedAt: '2026-11-28T03:05:00.000Z',
    createdAt: '2026-11-28T02:40:00.000Z',
    updatedAt: '2026-11-28T03:05:00.000Z',
    body: `Setelah beberapa bulan memakai asisten coding setiap hari, ini yang paling berdampak:

1. **Konteks yang relevan** - sertakan file, error asli, dan constraint, bukan deskripsi panjang.
2. **Batasan eksplisit** - "jangan ubah API publik", "harus lolos test ini".
3. **Verifikasi** - minta agent menjalankan test dan melaporkan bukti, bukan klaim.
4. **Potongan kecil** - satu perubahan terfokus lebih mudah direview daripada refactor besar.

Prompt "ajaib" panjang biasanya kalah dengan konteks bersih dan acceptance criteria yang jelas. Setuju?`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000010',
    slug: 'karier-dari-qa-manual-ke-automation',
    title: 'Karier: pindah dari QA manual ke automation, mulai dari mana?',
    categorySlug: 'career-industry',
    tagSlugs: ['career', 'testing'],
    authorUsername: 'ayu',
    status: 'published',
    viewCount: 1478,
    acceptedReplyId: null,
    publishedAt: '2026-11-25T05:50:00.000Z',
    createdAt: '2026-11-25T05:30:00.000Z',
    updatedAt: '2026-11-25T05:50:00.000Z',
    body: `Ada anggota komunitas yang ingin pindah dari QA manual ke automation. Ringkasan rekomendasi saya:

- Mulai dari bahasa yang dipakai tim: JavaScript/TypeScript atau Python.
- Kuasai satu framework dulu (Playwright atau Vitest untuk API).
- Pelajari dasar CI: menjalankan test otomatis di setiap PR.
- Biasakan menulis bug report yang reproducible - ini skill yang jarang dimiliki engineer.

Jangan kejar banyak tool. Satu portofolio kecil yang berjalan di CI lebih meyakinkan daripada sertifikat.`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000011',
    slug: 'open-source-indonesia-mencari-maintainer-pertama',
    title: 'Open source Indonesia: cara mencari maintainer pertama?',
    categorySlug: 'open-source',
    tagSlugs: ['open-source', 'career'],
    authorUsername: 'maya',
    status: 'published',
    viewCount: 318,
    acceptedReplyId: null,
    publishedAt: '2026-11-20T02:25:00.000Z',
    createdAt: '2026-11-20T02:00:00.000Z',
    updatedAt: '2026-11-20T02:25:00.000Z',
    body: `Proyek kecil saya mulai ramai issue tetapi saya sendirian. Bagaimana pengalaman teman-teman:

- Kapan mulai merekrut co-maintainer?
- Apakah \`CONTRIBUTING.md\` yang jelas benar-benar menambah kontributor?
- Bagaimana menyaring kontributor yang hanya mengejar Hacktoberfest?

Saya ingin menulis governance sederhana sebelum burnout, bukan sesudahnya.`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000012',
    slug: 'kubernetes-untuk-tim-kecil-overkill',
    title: 'Kubernetes untuk tim kecil: overkill atau tidak?',
    categorySlug: 'cloud-infrastructure',
    tagSlugs: ['kubernetes', 'docker'],
    authorUsername: 'budi',
    status: 'locked',
    viewCount: 892,
    acceptedReplyId: null,
    publishedAt: '2026-11-18T07:15:00.000Z',
    createdAt: '2026-11-18T06:50:00.000Z',
    updatedAt: '2026-11-19T01:00:00.000Z',
    body: `Konteks: tim 5 orang, 3 service, traffic moderat. Saat ini Docker Compose di satu VPS.

Pendapat saya: k8s baru masuk akal jika butuh autoscaling, multi-tenant, atau sudah punya platform team. Untuk tim kecil, Compose + backup yang benar sering lebih hemat.

Diskusi ditutup oleh moderator karena sudah cukup panjang - silakan lanjutkan di topik baru jika ada aspek yang belum dibahas.`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000013',
    slug: 'draft-benchmark-jsonb-postgresql',
    title: 'Draft: benchmark JSONB di PostgreSQL',
    categorySlug: 'database-engineering',
    tagSlugs: ['postgresql', 'data'],
    authorUsername: 'raka',
    status: 'draft',
    viewCount: 0,
    acceptedReplyId: null,
    publishedAt: null,
    createdAt: '2026-12-12T03:00:00.000Z',
    updatedAt: '2026-12-12T03:00:00.000Z',
    body: `Draft pribadi - belum siap publikasi. Catatan benchmark JSONB vs kolom relasional untuk metadata diskusi.`,
  },
  {
    id: 'd0000000-0000-4000-8000-000000000014',
    slug: 'konten-uji-moderasi-hidden',
    title: 'Konten uji moderasi (hidden)',
    categorySlug: 'career-industry',
    tagSlugs: [],
    authorUsername: 'maya',
    status: 'hidden',
    viewCount: 12,
    acceptedReplyId: null,
    publishedAt: '2026-12-02T02:00:00.000Z',
    createdAt: '2026-12-02T01:45:00.000Z',
    updatedAt: '2026-12-02T02:00:00.000Z',
    body: `Konten ini sengaja disembunyikan untuk menguji bahwa endpoint publik tidak membocorkannya.`,
  },
];

export const replies: ReplyRecord[] = [
  {
    id: 'c0000000-0000-4000-8000-000000000001',
    discussionId: 'd0000000-0000-4000-8000-000000000001',
    authorUsername: 'maya',
    status: 'visible',
    createdAt: '2026-12-11T03:10:00.000Z',
    body: `Prinsip dasarnya: token yang tidak perlu dibaca JavaScript sebaiknya \`HttpOnly\`.

- \`HttpOnly\` mencegah pencurian lewat XSS, tetapi cookie tetap dikirim otomatis - jadi CSRF tetap perlu ditangani.
- \`Secure\` wajib, \`SameSite=Lax\` minimal untuk alur navigasi biasa.
- Endpoint mutasi sebaiknya memeriksa \`Origin\` header.
- Jangan pernah mencatat cookie atau token ke log.

Untuk Supabase, verifikasi JWT harus memeriksa signature, issuer, audience, dan expiry - bukan sekadar decode.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000002',
    discussionId: 'd0000000-0000-4000-8000-000000000001',
    authorUsername: 'raka',
    status: 'visible',
    createdAt: '2026-12-11T05:40:00.000Z',
    body: `Tambahan: pisahkan cookie sesi aplikasi dan token Supabase. Cookie sesi bisa berisi ID sesi opaque yang dipetakan di server, sehingga refresh token tidak pernah menyentuh browser.

\`\`\`ts
event.cookies.set('session', sessionId, {
  path: '/',
  httpOnly: true,
  secure: !dev,
  sameSite: 'lax'
});
\`\`\`

Ini menambah satu tabel sesi, tetapi mempermudah revoke dan rotasi.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000003',
    discussionId: 'd0000000-0000-4000-8000-000000000001',
    authorUsername: 'sinta',
    status: 'visible',
    createdAt: '2026-12-11T08:05:00.000Z',
    body: `Hatur nuhun duanana. Jadi kesimpulannya: cookie \`HttpOnly\` + pemeriksaan Origin + verifikasi JWT di server. Saya akan coba pola ID sesi opaque dulu karena lebih mudah di-revoke.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000004',
    discussionId: 'd0000000-0000-4000-8000-000000000002',
    authorUsername: 'dimas',
    status: 'visible',
    createdAt: '2026-12-10T09:00:00.000Z',
    body: `GIN adalah pilihan default untuk full-text search karena lebih cepat untuk pencarian \`@@\`. GiST berguna jika butuh ranking/nearest-neighbor atau ukuran index yang lebih kecil dengan update sangat sering.

Untuk konfigurasi bahasa: PostgreSQL tidak punya stemmer Indonesia bawaan yang bagus. \`simple\` adalah awal yang jujur; pertimbangkan normalisasi manual atau ekstensi seperti pg_trgm untuk typo tolerance.

Ukur dengan:

\`\`\`sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title
FROM discussions
WHERE search_vector @@ plainto_tsquery('simple', 'postgres')
ORDER BY published_at DESC
LIMIT 20;
\`\`\`

Pastikan tidak muncul \`Seq Scan\` untuk tabel yang sudah besar.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000005',
    discussionId: 'd0000000-0000-4000-8000-000000000002',
    authorUsername: 'budi',
    status: 'visible',
    createdAt: '2026-12-10T11:30:00.000Z',
    body: `Kolom \`tsvector\` tersimpan biasanya lebih mudah di-maintain daripada index ekspresi, dengan biaya storage. Karena body-nya Markdown, pertimbangkan menyimpan versi plain text untuk search agar tag HTML/Markdown tidak ikut ter-index.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000006',
    discussionId: 'd0000000-0000-4000-8000-000000000003',
    authorUsername: 'raka',
    status: 'visible',
    createdAt: '2026-12-09T04:20:00.000Z',
    body: `Untuk koneksi database dari Workers, kami memakai Supabase pooler mode transaction. Jangan buka koneksi di top-level module - buat per request atau pakai client yang di-reuse dengan hati-hati.

CPU limit memang lebih relevant daripada request count. Query N+1 akan cepat mendekatkan ke batas.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000007',
    discussionId: 'd0000000-0000-4000-8000-000000000003',
    authorUsername: 'maya',
    status: 'visible',
    createdAt: '2026-12-09T06:00:00.000Z',
    body: `Jangan lupa CORS: origin harus dibatasi ke domain web, bukan wildcard, apalagi jika memakai cookie. \`wrangler tail\` bagus, tapi pastikan tidak mencatat header authorization.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000008',
    discussionId: 'd0000000-0000-4000-8000-000000000004',
    authorUsername: 'raka',
    status: 'visible',
    createdAt: '2026-12-08T06:15:00.000Z',
    body: `Poin uji dengan tiga JWT berbeda itu penting banget. Saya pernah menemukan policy yang lolos di SQL editor hanya karena dipanggil sebagai \`postgres\` (bypass RLS).

Tool yang membantu: \`supabase db lint\` dan test integrasi yang membuat user sementara.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000009',
    discussionId: 'd0000000-0000-4000-8000-000000000004',
    authorUsername: 'budi',
    status: 'visible',
    createdAt: '2026-12-08T08:45:00.000Z',
    body: `Untuk endpoint yang melewati backend privileged, tetap jalankan authorization eksplisit di Hono. RLS hanya lapisan tambahan. Kami simpan service role hanya di Worker secret.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000010',
    discussionId: 'd0000000-0000-4000-8000-000000000005',
    authorUsername: 'sinta',
    status: 'visible',
    createdAt: '2026-12-06T07:10:00.000Z',
    body: `Kami memakai \`tsc --noEmit\` per package dengan \`references\` dan \`composite\`. Untuk web, \`svelte-check\` menangani file \`.svelte\`.

Saran: mulai tanpa project references. Monorepo kecil lebih cepat dengan typecheck paralel per package.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000011',
    discussionId: 'd0000000-0000-4000-8000-000000000006',
    authorUsername: 'raka',
    status: 'visible',
    createdAt: '2026-12-05T09:00:00.000Z',
    body: `Setuju soal \`$effect\`. Aturan pribadi saya: \`$effect\` hanya untuk sinkronisasi dengan dunia luar (DOM, analytics, localStorage). Jika nilainya bisa dihitung dari state lain, gunakan \`$derived\`.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000012',
    discussionId: 'd0000000-0000-4000-8000-000000000006',
    authorUsername: 'dimas',
    status: 'visible',
    createdAt: '2026-12-05T10:30:00.000Z',
    body: `Untuk state global, saya masih memakai store di luar komponen. Runes bagus di dalam komponen, tetapi store tetap ergonomis untuk modul yang di-import banyak tempat.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000013',
    discussionId: 'd0000000-0000-4000-8000-000000000007',
    authorUsername: 'budi',
    status: 'visible',
    createdAt: '2026-12-03T05:20:00.000Z',
    body: `Ini juga memudahkan snapshot testing respons error. Pastikan test menutup kasus 404 untuk draft/hidden - itu regression yang paling berbahaya.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000014',
    discussionId: 'd0000000-0000-4000-8000-000000000008',
    authorUsername: 'raka',
    status: 'visible',
    createdAt: '2026-12-01T10:15:00.000Z',
    body: `Tambahan: jalankan sebagai user non-root (\`USER node\`) dan set \`--prod\` deploy hanya untuk dependency production. \`pnpm deploy --prod\` membantu memisahkan node_modules runtime.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000015',
    discussionId: 'd0000000-0000-4000-8000-000000000008',
    authorUsername: 'sinta',
    status: 'visible',
    createdAt: '2026-12-01T12:00:00.000Z',
    body: `Untuk frontend SvelteKit di Netlify, adapter menghasilkan function - image Node tetap relevan. Pola multi-stage yang sama berlaku.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000016',
    discussionId: 'd0000000-0000-4000-8000-000000000009',
    authorUsername: 'maya',
    status: 'visible',
    createdAt: '2026-11-28T04:10:00.000Z',
    body: `Poin verifikasi paling penting untuk saya. Asisten yang mengklaim "sudah dites" tanpa output test harus selalu ditantang. Minta bukti command dan hasilnya.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000017',
    discussionId: 'd0000000-0000-4000-8000-000000000009',
    authorUsername: 'raka',
    status: 'visible',
    createdAt: '2026-11-28T05:30:00.000Z',
    body: `Saya menambahkan satu hal: minta agent menulis rencana singkat sebelum mengubah file. Review rencana jauh lebih murah daripada review diff besar.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000018',
    discussionId: 'd0000000-0000-4000-8000-000000000009',
    authorUsername: 'sinta',
    status: 'visible',
    createdAt: '2026-11-28T07:00:00.000Z',
    body: `Untuk UI, screenshot sebelum/sesudah sangat membantu. Agent yang bisa melihat hasil render biasanya menghasilkan perubahan visual yang lebih tepat.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000019',
    discussionId: 'd0000000-0000-4000-8000-000000000010',
    authorUsername: 'dimas',
    status: 'visible',
    createdAt: '2026-11-25T07:20:00.000Z',
    body: `Saya dari QA manual pindah ke automation. Yang paling membantu: mengambil satu suite regresi yang paling menyakitkan, lalu mengotomasinya end-to-end. Portofolio kecil tapi nyata.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000020',
    discussionId: 'd0000000-0000-4000-8000-000000000010',
    authorUsername: 'maya',
    status: 'visible',
    createdAt: '2026-11-25T08:45:00.000Z',
    body: `Tambahan: pelajari dasar keamanan testing - SQL injection, XSS, dan auth bypass. QA yang bisa menulis security test sangat dicari.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000021',
    discussionId: 'd0000000-0000-4000-8000-000000000011',
    authorUsername: 'ayu',
    status: 'visible',
    createdAt: '2026-11-20T03:15:00.000Z',
    body: `Dari pengalaman menjaga komunitas: GOVERNANCE.md singkat lebih berguna daripada dokumen besar. Tentukan siapa yang memutuskan konflik, bagaimana maintainer baru diangkat, dan kapan proyek diarsipkan.

Untuk menyaring kontributor: issue dengan acceptance criteria jelas + review yang ramah biasanya menyaring sendiri.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000022',
    discussionId: 'd0000000-0000-4000-8000-000000000012',
    authorUsername: 'raka',
    status: 'visible',
    createdAt: '2026-11-18T08:00:00.000Z',
    body: `Untuk 5 orang dan 3 service: Compose + monitoring + backup terjadwal. Kubernetes menambah cognitive load yang besar sebelum ada kebutuhan autoscaling nyata.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000023',
    discussionId: 'd0000000-0000-4000-8000-000000000012',
    authorUsername: 'maya',
    status: 'visible',
    createdAt: '2026-11-18T09:30:00.000Z',
    body: `Setuju, dengan catatan: pastikan patching host, firewall, dan backup diuji. Banyak tim kecil pindah ke k8s justru karena satu VPS tanpa proses operasi yang jelas.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000024',
    discussionId: 'd0000000-0000-4000-8000-000000000012',
    authorUsername: 'dimas',
    status: 'visible',
    createdAt: '2026-11-18T11:00:00.000Z',
    body: `Alternatif tengah: satu VPS + Docker Compose + Watchtower/Coolify. Naik ke k8s hanya jika sudah butuh multi-node atau tim platform.`,
  },
  {
    id: 'c0000000-0000-4000-8000-000000000025',
    discussionId: 'd0000000-0000-4000-8000-000000000004',
    authorUsername: 'maya',
    status: 'hidden',
    createdAt: '2026-12-08T09:00:00.000Z',
    body: `Balasan ini disembunyikan moderator untuk menguji filter status balasan.`,
  },
];
