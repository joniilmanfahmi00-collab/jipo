# Paket Seed 10 Diskusi Awal (transparan)

Dasar: `docs/LAUNCH.md` §2. Aturan: diposting ku akun maintainer (Aa), judul
jelas, konteks nyata, blok kode bisa dijalankan. Henteu nyamar janten anggota
biasa - akun Aa memang maintainer.

Cara masang: buka https://forum.joniilmanpahmi.online/discussions/new, copy
judul, kategori, tag (pisahkeun koma), jeung isi (Markdown) ti bagian
"ISINA" unggal entri.

---

## 1. Kapan memakai GIN index untuk PostgreSQL full-text search?

- **Kategori**: Database Engineering
- **Tag**: postgresql, data

**ISINA**

````markdown
Saya sedang menambahkan pencarian ke forum kecil dengan PostgreSQL. Sebelum
membuat index, saya ingin memastikan kapan GIN benar-benar dibutuhkan.

Ringkasan yang saya pahami: GIN cocok untuk full-text search karena lebih
cepat untuk operator `@@`, sedangkan GiST lebih kecil dan lebih cepat saat
update. Tapi ukuran data kami kecil, jadi saya ingin ukur dulu, bukan menebak.

```sql
-- Kolom turunan agar konsisten dengan query
alter table discussions
  add column search_vector tsvector
  generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(body, '')), 'B')
  ) stored;

-- Index GIN: dipakai untuk @@ pada search_vector
create index discussions_search_idx
  on discussions using gin (search_vector);

-- Ukur pemakaian index (bukan estimasi)
explain (analyze, buffers)
select id, title
from discussions
where search_vector @@ plainto_tsquery('simple', 'postgres')
order by published_at desc
limit 20;
```
````

Pengalaman orang lain: kapan kalian memilih GiST? Dan bagaimana kalian
menangani bahasa Indonesia - `simple` atau ada ekstensi lain?

````

---

## 2. Supabase RLS: pola public read, member write

- **Kategori**: Security Engineering
- **Tag**: supabase, postgresql, security

**ISINA**

```markdown
Pola yang kami pakai untuk forum: pengunjung anonim hanya membaca konten
berstatus `published`, anggota hanya menulis atas nama dirinya sendiri.
Ini kerangka policy yang sudah kami uji dengan tiga jenis JWT (anon, member,
moderator).

```sql
alter table discussions enable row level security;

-- Publik: hanya konten tayang
create policy "public read published"
  on discussions for select
  using (status = 'published' or author_id = auth.uid());

-- Anggota: insert hanya milik sendiri
create policy "member insert own"
  on discussions for insert
  with check (auth.uid() = author_id);

-- Update: butuh using DAN with check
create policy "author update own"
  on discussions for update
  using (author_id = auth.uid() and status in ('draft', 'published'))
  with check (author_id = auth.uid() and status in ('draft', 'published'));
````

Jebakan yang saya temui:

- RLS tidak otomatis aktif pada tabel baru - harus `enable row level security`.
- Policy `select` yang salah bisa membocorkan draft lewat join.
- Service role **melewati** RLS; jangan menganggap policy melindungi query
  service role.
- Uji dengan JWT anon/member/moderator, bukan hanya dari SQL editor (di sana
  Anda berjalan sebagai `postgres` dan bypass RLS).

Ada praktik lain yang kalian pakai untuk menguji policy?

````

---

## 3. Cara aman menyimpan token sesi di SvelteKit?

- **Kategori**: Frontend Engineering
- **Tag**: svelte, security, typescript

**ISINA**

```markdown
Kami memindahkan autentikasi dari `localStorage` ke cookie server-side di
SvelteKit. Beberapa hal yang masih saya timbang:

- Apakah access token sebaiknya disimpan di cookie `HttpOnly`?
- Bagaimana pola refresh yang aman di `hooks.server.ts`?
- Bagaimana mencegah CSRF karena cookie dikirim otomatis?

```ts
// hooks.server.ts (ringkas)
import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
  const session = event.cookies.get('session');
  if (session) {
    event.locals.user = await verifySession(session);
  }
  return resolve(event);
};
````

```ts
// Set cookie dengan atribut yang benar
event.cookies.set('session', token, {
  path: '/',
  httpOnly: true,
  secure: true, // wajib di HTTPS
  sameSite: 'lax', // Lax cukup untuk alur navigasi biasa
  maxAge: 60 * 60 * 24 * 7,
});
```

Konteks: SvelteKit + Supabase Auth. Tujuan utamanya: XSS tidak bisa mencuri
token. Pengalaman orang lain dengan refresh token rotation?

````

---

## 4. Svelte 5 runes: pengalaman migrasi dari stores

- **Kategori**: Frontend Engineering
- **Tag**: svelte, typescript

**ISINA**

```markdown
Setelah memigrasikan satu dashboard kecil dari `writable` store ke runes,
ini yang saya pelajari:

```svelte
<script lang="ts">
  let count = $state(0);
  let double = $derived(count * 2);
</script>

<button onclick={() => count++}>Tambah</button>
<p>{count} x 2 = {double}</p>
````

- `$state` untuk state lokal komponen; `$derived` untuk nilai turunan.
- Hindari `$effect` untuk sinkronisasi yang sebenarnya bisa diturunkan.
- Store tetap berguna untuk state global lintas komponen tanpa parent jelas.
- `$props()` membuat kontrak komponen lebih eksplisit.

Jebakan: objek besar di dalam `$state` tetap perlu diperlakukan hati-hati di
batas modul agar mudah dilacak. Ada pengalaman lain?

````

---

## 5. Deploy Hono ke Cloudflare Workers: catatan quota dan cold start

- **Kategori**: DevOps & Platform Engineering
- **Tag**: hono, cloudflare, typescript

**ISINA**

```markdown
Kami memindahkan API Hono dari VPS kecil ke Cloudflare Workers. Ringkasan:

```toml
# wrangler.jsonc (ringkas)
{
  "name": "contoh-api",
  "main": "src/worker.ts",
  "compatibility_date": "2026-11-01",
  "compatibility_flags": ["nodejs_compat"],
  "observability": { "enabled": true }
}
````

```ts
// src/worker.ts
import { app } from './app';
export default app;
```

```bash
npx wrangler deploy
npx wrangler tail contoh-api   # log realtime, tanpa secret di output
```

- Cold start hampir tidak terasa untuk worker kecil (< 1 MB bundle).
- Batas CPU lebih sering mendekat daripada jumlah request - query N+1 cepat
  menghabiskannya.
- Jangan membuka koneksi database di module scope.
- Worker tidak boleh fetch Worker lain via URL publik pada zone yang sama
  (error 1042) - gunakan service binding.

Ada yang sudah membandingkan dengan Deno Deploy atau Fly.io untuk beban
serupa?

````

---

## 6. Docker multi-stage build untuk Node.js: image turun 70%

- **Kategori**: DevOps & Platform Engineering
- **Tag**: docker

**ISINA**

```markdown
Dari image 1.2 GB menjadi sekitar 340 MB dengan pola multi-stage:

```dockerfile
FROM node:24-alpine AS base
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml package.json pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter @contoh/api...

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm --filter @contoh/api build

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app/apps/api/dist ./dist
COPY --from=deps /app/node_modules ./node_modules
USER node
CMD ["node", "dist/index.js"]
````

Pelajaran:

- Urutkan layer dari yang paling jarang berubah (cache lebih baik).
- Jangan pernah COPY `.env` ke image.
- Jalankan sebagai user non-root (`USER node`).

Apa tips lain yang kalian pakai untuk memangkas ukuran image?

````

---

## 7. Testing API Hono dengan Vitest tanpa menjalankan server

- **Kategori**: Quality Engineering & Testing
- **Tag**: testing, hono, typescript

**ISINA**

```markdown
Hono punya `app.request()`, jadi test tidak perlu membuka port:

```ts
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
````

```bash
pnpm --filter @contoh/api exec vitest run
```

Keuntungan: cepat, deterministik, jalan di CI tanpa port. Untuk auth, inject
header JWT atau mock dependency verifikasi. Untuk state, reset store di
`beforeEach` agar test tidak saling mempengaruhi.

Bagaimana kalian menangani test yang butuh database?

````

---

## 8. Struktur monorepo pnpm untuk web + API TypeScript

- **Kategori**: Software Architecture
- **Tag**: typescript

**ISINA**

```markdown
Kami mulai sederhana:

```text
apps/
  web/     -> SvelteKit
  api/     -> Hono
packages/
  contracts/ -> tipe request/response bersama
````

```yaml
# pnpm-workspace.yaml
packages:
  - apps/*
  - packages/*
```

```json
// packages/contracts/package.json (bagian penting)
{
  "name": "@contoh/contracts",
  "type": "module",
  "exports": { ".": "./src/index.ts" }
}
```

Prinsip: jangan membuat `packages/ui`, `packages/database`, `packages/config`
sebelum ada dua pemakai nyata. Shared package yang terlalu awal menambah
biaya koordinasi.

Pertanyaan: bagaimana strategi kalian menjalankan typecheck seluruh
workspace tanpa lambat?

````

---

## 9. Prompt engineering untuk asisten coding: apa yang benar-benar bekerja?

- **Kategori**: AI Engineering
- **Tag**: ai

**ISINA**

```markdown
Setelah beberapa bulan memakai asisten coding setiap hari, ini yang paling
berdampak:

1. **Konteks relevan** - sertakan file, error asli, dan constraint, bukan
   deskripsi panjang.
2. **Batasan eksplisit** - "jangan ubah API publik", "harus lolos test ini".
3. **Verifikasi** - minta agent menjalankan test dan melaporkan bukti, bukan
   klaim.
4. **Potongan kecil** - satu perubahan fokus lebih mudah direview daripada
   refactor besar.

```text
Tugas: perbaiki bug X.
Batasan: jangan ubah signature publik, jangan tambah dependency.
Bukti: jalankan `pnpm test` dan tempelkan hasilnya.
````

Prompt "ajaib" panjang biasanya kalah dengan konteks bersih dan acceptance
criteria jelas. Setuju, atau ada teknik lain yang lebih berdampak?

````

---

## 10. Karier: pindah dari QA manual ke automation, mulai dari mana?

- **Kategori**: Career & Industry
- **Tag**: career, testing

**ISINA**

```markdown
Ada anggota komunitas yang ingin pindah dari QA manual ke automation.
Ringkasan rekomendasi saya:

- Mulai dari bahasa yang dipakai tim: JavaScript/TypeScript atau Python.
- Kuasai satu framework dulu (Playwright untuk UI, Vitest untuk API).
- Pelajari dasar CI: jalankan test otomatis di setiap PR.
- Biasakan menulis bug report yang reproducible - skill yang jarang dimiliki.

```ts
// Contoh test API sederhana dengan Vitest
import { expect, test } from 'vitest';

test('health endpoint merespons ok', async () => {
  const res = await fetch('http://localhost:8787/v1/health');
  expect(res.status).toBe(200);
});
````

```yaml
# .github/workflows/test.yml (ringkas)
on: [pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm test
```

Jangan mengejar banyak tool. Satu portofolio kecil yang berjalan di CI lebih
meyakinkan daripada sertifikat. Pengalaman orang lain yang pernah pindah?

```

```
