# Architecture

## 1. Ringkasan arsitektur

Gunakan monorepo TypeScript dengan dua aplikasi yang dipisahkan
berdasarkan tanggung jawab:

- `apps/web`: SvelteKit untuk UI, SSR, routing, dan SEO.
- `apps/api`: Hono untuk REST API, business logic, validasi, dan
  authorization.

Layanan eksternal: - Supabase PostgreSQL untuk penyimpanan utama. -
Supabase Auth sebagai identity provider. - Supabase Storage hanya jika
kebutuhan lampiran benar-benar muncul. - Netlify untuk web. - Cloudflare
Workers untuk API. - Cloudflare Turnstile untuk proteksi formulir
publik. - Umami untuk analytics yang privacy-conscious.

## 2. Diagram sistem

```mermaid
flowchart TD
    U[Visitor / Member] --> W[SvelteKit on Netlify]
    W -->|SSR read / API requests| H[Hono API on Cloudflare Workers]
    H --> A[Supabase Auth]
    H --> DB[(Supabase PostgreSQL)]
    W -->|Public page rendering| H
    U -->|Bot challenge| T[Cloudflare Turnstile]
    W --> AN[Umami Analytics]
```

## 3. Batas tanggung jawab

### SvelteKit

- Render halaman publik melalui SSR.
- Menghasilkan metadata SEO.
- Menangani routing dan UI state.
- Mengirim request ke Hono API.
- Menyimpan token sesi secara aman sesuai rancangan auth.
- Tidak menjadi sumber kebenaran authorization.

### Hono

- Menyediakan API versioned, misalnya `/v1`.
- Memvalidasi payload dengan Zod.
- Memverifikasi token Supabase.
- Menjalankan authorization.
- Menjalankan aturan bisnis diskusi, balasan, voting, dan moderasi.
- Menerapkan rate limit dan proteksi spam.
- Mengembalikan error dengan format konsisten.

### Supabase

- Menjadi sumber data utama.
- Menyediakan Auth.
- Menegakkan RLS sebagai defense-in-depth.
- Menyimpan data relasional.
- Menyediakan full-text search PostgreSQL saat dibutuhkan.

## 4. SSR dan public read

Halaman publik sebaiknya mengambil data melalui server-side load
function SvelteKit. Hindari mengirim secret ke browser.

Untuk halaman publik: - hanya ambil field yang diperlukan; - filter
status `published`; - gunakan pagination; - cache hanya data publik; -
jangan cache respons personal atau respons yang mengandung data privat.

Untuk halaman anggota: - jangan gunakan shared cache untuk halaman
personal; - pastikan sesi diperiksa di server; - lakukan authorization
ulang di API.

## 5. API contract dan Hono RPC

Hono RPC dapat digunakan untuk menjaga tipe request/response antara
aplikasi web dan API. Namun: - jangan mengimpor kode runtime server ke
bundle browser; - ekspor tipe `AppType` dari entrypoint API; - gunakan
client RPC di server SvelteKit bila memungkinkan; - untuk kontrak
eksternal atau integrasi pihak ketiga, pertimbangkan OpenAPI.

## 6. Database access

Pilih satu pola akses database yang konsisten: - Supabase JS/PostgREST
dengan user JWT dan RLS; atau - koneksi PostgreSQL langsung dari Worker
melalui driver yang kompatibel dan connection strategy yang sesuai.

Untuk MVP, Supabase client dengan RLS biasanya lebih sederhana. Jangan
menggabungkan beberapa pola tanpa alasan.

Jika memakai service role atau kredensial privileged: - hanya di
server; - tidak pernah di environment variable publik; - batasi
penggunaannya; - tetap jalankan authorization eksplisit di Hono.

## 7. Cache

Cache hanya konten publik: - daftar kategori; - daftar diskusi
published; - detail diskusi published; - halaman profil publik yang
tidak sensitif.

Gunakan cache key yang mempertimbangkan path, query, pagination, dan
versi konten. Purge atau revalidate ketika konten berubah.

Jangan cache: - profil privat; - dashboard; - token; - draft; - antrean
moderasi; - hasil yang dipersonalisasi.

## 8. Monorepo

```text
engineer-community/
├── apps/
│   ├── web/
│   └── api/
├── packages/
│   ├── contracts/
│   ├── validators/
│   ├── database/
│   ├── config/
│   └── ui/
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── docs/
├── pnpm-workspace.yaml
├── package.json
└── AGENT.md
```

Jangan membuat shared package hanya untuk abstraksi yang belum memiliki
dua pemakai nyata. Mulai dengan batas package yang sederhana dan ekstrak
saat diperlukan.

## 9. Reliability

- API stateless.
- Semua operasi write idempotent jika memungkinkan.
- Gunakan pagination berbasis cursor untuk daftar besar.
- Hindari N+1 query.
- Batasi ukuran request dan panjang konten.
- Terapkan timeout untuk operasi eksternal.
- Sediakan health endpoint tanpa membocorkan konfigurasi.
- Pantau error rate, latency, database utilization, dan kuota
  platform.

## 10. Keputusan yang belum final

- SSR API read lewat Hono atau query Supabase langsung dari SvelteKit
  server.
- Driver PostgreSQL yang dipakai pada Cloudflare Workers.
- Rich text editor atau Markdown.
- Email provider.
- Search engine tambahan jika PostgreSQL FTS tidak mencukupi.
- Domain dan nama brand.
