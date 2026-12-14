# Deployment Guide

## 1. Environments

Gunakan tiga lingkungan: - local development; - preview/staging; -
production.

Pisahkan project Supabase dan credentials bila memungkinkan. Jangan
gunakan database produksi untuk eksperimen migration.

### Matriks environment (M0)

| Kebutuhan   | Local                           | Preview                       | Production                       |
| ----------- | ------------------------------- | ----------------------------- | -------------------------------- |
| Web hosting | `pnpm dev` (:5173)              | `cf deploy` (preview)         | Cloudflare Workers (`cf deploy`) |
| API hosting | `pnpm dev` (:8787)              | `wrangler deploy` staging     | Cloudflare Workers               |
| Database    | Seed in-memory                  | Supabase project staging      | Supabase project production      |
| Env web     | `.env` (contoh: `.env.example`) | `cloudflare.config.ts` (mode) | `cloudflare.config.ts`           |
| Env API     | `.env`                          | `wrangler secret` staging     | `wrangler secret` production     |
| Auth        | Lokal dev-only                  | Supabase Auth (staging)       | Supabase Auth                    |
| Turnstile   | Dilewati                        | Test keys Cloudflare          | Production keys                  |

File `.env` tidak pernah di-commit (lihat `.gitignore`). Nilai secret
diatur lewat dashboard provider masing-masing environment.

## 2. Prasyarat

- Node.js versi LTS yang didukung toolchain.
- pnpm.
- Akun Cloudflare (Workers, Turnstile, R2, domain).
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

## 4. Cloudflare Workers (web + API)

Web SvelteKit dideploy sebagai Worker dengan `@sveltejs/adapter-cloudflare`
(static assets + SSR) memakai CLI `cf`:

- Konfigurasi: `apps/web/cloudflare.config.ts` (nama worker, vars, service
  binding `API`).
- Build + deploy: `pnpm --filter @jipo/web build` lalu `npx cf deploy` dari
  `apps/web` (atau `cf deploy` setelah `cf auth login`).
- API Hono tetap memakai `wrangler.jsonc` + `npx wrangler deploy`.
- Secret API disimpan via `wrangler secret`, bukan file repository.
- Service binding wajib: Worker tidak boleh fetch Worker lain via URL
  publik pada zone yang sama (error 1042); `handleFetch` di
  `hooks.server.ts` mengarahkan panggilan API lewat binding `API`.
- Jangan mengasumsikan kuota Free selalu sama; periksa dashboard Cloudflare.

### Status deploy (Des 2026)

- API: `jipo-api` di `https://jipo-api.nazilahsyifahikmatun.workers.dev`
  (secret: `SUPABASE_URL`, `SUPABASE_ANON_KEY`; vars: `AUTH_PROVIDER=supabase`,
  `ALLOWED_ORIGINS=https://forum.joniilmanpahmi.online,https://jipo-web.nazilahsyifahikmatun.workers.dev,http://localhost:5173`,
  `SITE_URL=https://forum.joniilmanpahmi.online`).
- Web: `jipo-web` di `https://forum.joniilmanpahmi.online` (domain custom;
  juga `https://jipo-web.nazilahsyifahikmatun.workers.dev`). Vars publik di
  `cloudflare.config.ts`: `PUBLIC_API_BASE_URL`, `PUBLIC_SITE_URL`,
  `PUBLIC_UMAMI_URL=https://cloud.umami.is`,
  `PUBLIC_UMAMI_WEBSITE_ID=63b2c70f-428e-4032-9341-a511871b35ea`,
  service binding `API`.
- Analytics: Umami (script dimuat hanya bila kedua var diisi; mati di dev).
- Turnstile: widget aktif di form signup/tulis/balas/lapor
  (`PUBLIC_TURNSTILE_SITE_KEY`), secret terpasang di Worker API.
- R2 avatar: bucket `jipo-avatars`, public URL `r2.dev`; 5 secret
  (`R2_*`) terpasang di Worker API dan diverifikasi (upload 1x1 PNG →
  objek publik 200 → `avatarUrl` tersimpan di profil).
- Verifikasi: beranda, /discussions, /categories, /tags, /members, /login,
  /about, /sitemap.xml, /robots.txt → 200; kategori dirender dari Supabase.
- Netlify sudah dihapus (situs lama 404).
- Catatan teknis: `sanitize-html` wajib dibundel (`ssr.noExternal`) karena
  `htmlparser2` ESM-only; Worker tidak boleh fetch Worker lain via URL publik
  di zone yang sama (error 1042) - wajib service binding.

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
