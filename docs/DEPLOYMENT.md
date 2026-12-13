# Deployment Guide

## 1. Environments

Gunakan tiga lingkungan: - local development; - preview/staging; -
production.

Pisahkan project Supabase dan credentials bila memungkinkan. Jangan
gunakan database produksi untuk eksperimen migration.

### Matriks environment (M0)

| Kebutuhan   | Local                           | Preview                         | Production                   |
| ----------- | ------------------------------- | ------------------------------- | ---------------------------- |
| Web hosting | `pnpm dev` (:5173)              | Netlify Deploy Preview          | Netlify (branch main)        |
| API hosting | `pnpm dev` (:8787)              | `wrangler dev` / worker staging | Cloudflare Workers           |
| Database    | Seed in-memory                  | Supabase project staging        | Supabase project production  |
| Env web     | `.env` (contoh: `.env.example`) | Netlify Deploy Preview context  | Netlify Production context   |
| Env API     | `.env`                          | `wrangler secret` staging       | `wrangler secret` production |
| Auth        | Lokal dev-only                  | Supabase Auth (staging)         | Supabase Auth                |
| Turnstile   | Dilewati                        | Test keys Cloudflare            | Production keys              |

File `.env` tidak pernah di-commit (lihat `.gitignore`). Nilai secret
diatur lewat dashboard provider masing-masing environment.

## 2. Prasyarat

- Node.js versi LTS yang didukung toolchain.
- pnpm.
- Akun Netlify.
- Akun Cloudflare.
- Project Supabase.
- Repository Git.

Versi runtime dan package harus dipin melalui `package.json`, lockfile,
dan konfigurasi CI.

## 3. Environment variables

### Web (server-side)

- `PUBLIC_API_BASE_URL`
- `PUBLIC_SITE_URL` (URL kanonis untuk metadata, sitemap, dan robots)
- `PUBLIC_SUPABASE_URL` jika memang diperlukan di browser.
- `PUBLIC_SUPABASE_ANON_KEY` jika Supabase client browser digunakan.

Variabel web dideklarasikan dan divalidasi di `apps/web/src/env.ts`.

### API

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` hanya bila dibutuhkan (runtime normal TIDAK perlu — pakai user JWT + RLS).
- `TURNSTILE_SECRET_KEY`
- `ALLOWED_ORIGINS`
- `AUTH_PROVIDER` (`local` default | `supabase`)
- `AUTH_JWT_SECRET` (hanya mode `local`; minimal 16 karakter; jangan commit nilai produksi)
- `SITE_URL` (URL kanonis untuk tautan email Auth, tanpa trailing slash)
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_BASE_URL` (opsional; avatar 503 bila kosong)
- `PORT` (default 8787, dev lokal).

### Catatan Supabase Auth (dev)

- Migration yang wajib sudah di-Run berurutan: `0001` → `0002` → `0003` → `0004`.
- Matikan **Confirm email** (Auth → Sign In/Up) untuk pengembangan lokal.
  Bila aktif, signup mengembalikan 202 dan web menampilkan instruksi cek email.
- Rate limit Auth bawaan bisa memblokir pengujian signup beruntun; naikkan
  bila perlu di Auth → Rate Limits, atau beri jeda antar pengujian.
- Hapus user-user test (`jipo.live.*@gmail.com`) via dashboard (Authentication → Users).

Jangan menambahkan secret ke variabel dengan prefix `PUBLIC_` atau
`VITE_`.

## 4. Netlify

- Hubungkan repository.
- Atur base directory/build command sesuai monorepo.
- Gunakan adapter Netlify SvelteKit.
- Atur environment variables per context.
- Aktifkan deploy preview.
- Pasang custom domain dan HTTPS.
- Periksa build output dan function logs.

Jangan mengasumsikan semua kuota Free akan selalu sama. Periksa pricing
dan usage dashboard sebelum launch.

## 5. Cloudflare Workers

- Deploy Hono dengan adapter/entrypoint Workers.
- Konfigurasi `wrangler.toml` atau `wrangler.jsonc`.
- Simpan secret melalui mekanisme secret provider, bukan file
  repository.
- Atur route atau subdomain API, misalnya `api.example.com`.
- Batasi CORS ke domain web yang sah.
- Uji worker lokal sebelum deploy.

### Status deploy (Des 2026)

- Worker dev/produksi awal: `jipo-api` di
  `https://jipo-api.nazilahsyifahikmatun.workers.dev`.
- Secret yang sudah dipasang via `wrangler secret`: `SUPABASE_URL`,
  `SUPABASE_ANON_KEY`.
- Vars di `wrangler.jsonc`: `AUTH_PROVIDER=supabase`,
  `ALLOWED_ORIGINS=https://jipo-forum.netlify.app,http://localhost:5173`,
  `SITE_URL=https://jipo-forum.netlify.app`.
- Verifikasi API: `GET /v1/health` → `200 ok`; `GET /v1/categories` → 13;
  `GET /v1/tags` → 14; tulis anonim → 401.
- Web: `https://jipo-forum.netlify.app` (site ID
  `c00cee60-17f1-4769-a3f3-16ecc84d8668`, config di `apps/web/netlify.toml`).
  Deploy sukses dan **publik** (SSO tim Netlify dimatikan via dashboard).
  Catatan: `sanitize-html` wajib dibundel (`ssr.noExternal` di
  `vite.config.ts`) karena `htmlparser2` ESM-only; tanpa itu fungsi
  Netlify gagal `ERR_REQUIRE_ESM` (502).
- Env web di Netlify (production): `PUBLIC_API_BASE_URL`,
  `PUBLIC_SITE_URL`.
- Uji produksi: beranda, /discussions, /categories, /tags, /members,
  /login, /about, /sitemap.xml, /robots.txt → 200; kategori dirender dari
  Supabase.

## 6. Supabase

- Buat project sesuai environment.
- Terapkan migration dari repository.
- Jalankan seed untuk kategori awal.
- Aktifkan RLS dan policy.
- Konfigurasikan Auth redirect URL.
- Konfigurasikan email template dan SMTP/provider jika diperlukan.
- Uji backup dan restore.

## 7. CORS

Izinkan hanya origin yang dibutuhkan. Jangan gunakan wildcard untuk API
yang memakai credential. CORS bukan pengganti autentikasi atau
authorization.

## 8. CI/CD minimum

Pipeline: 1. install dari lockfile; 2. lint; 3. typecheck; 4. unit
tests; 5. build; 6. migration check; 7. deploy preview; 8. smoke test; 9. production deploy setelah approval.

Migration produksi harus memiliki prosedur rollback atau forward-fix
yang jelas.

## 9. Domain

Pisahkan: - `www.example.com` atau root domain untuk web; -
`api.example.com` untuk API.

Gunakan HTTPS untuk seluruh komunikasi. Atur redirect canonical domain.

## 10. Launch checklist

- [ ] Production env vars benar.
- [ ] Supabase RLS diuji.
- [ ] Auth redirect URL benar.
- [ ] CORS benar.
- [ ] Turnstile berjalan.
- [ ] Sitemap dan robots benar.
- [ ] Email flows diuji.
- [ ] Custom domain dan TLS aktif.
- [ ] Error monitoring aktif.
- [ ] Backup terjadwal dan restore diuji.
- [ ] Terms, privacy, dan community rules tersedia.
- [ ] Kill-switch iklan tersedia.
