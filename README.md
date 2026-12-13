# Engineer Community Indonesia

Dokumentasi awal untuk platform komunitas diskusi rekayasa perangkat
lunak Indonesia.

> Nama proyek, domain, identitas visual, dan keputusan produk tertentu
> masih bersifat sementara. Gunakan dokumen ini sebagai fondasi
> implementasi, bukan sebagai pengganti validasi kebutuhan komunitas.

## Ringkasan

Engineer Community Indonesia adalah forum publik untuk praktisi dan
pembelajar software engineering di Indonesia. Pengunjung dapat membaca
diskusi tanpa akun (_public read_), sedangkan aktivitas kontribusi
memerlukan akun (_member write_).

Prinsip produk: - Diskusi publik dan dapat ditemukan melalui mesin
pencari. - Pengalaman membaca bersih, cepat, dan nyaman. - Kontribusi
anggota memiliki identitas dan reputasi. - Moderasi menjaga kualitas,
keamanan, dan relevansi. - Infrastruktur dimulai dari layanan gratis,
lalu ditingkatkan berdasarkan metrik nyata. - Iklan tidak boleh
mengganggu konten atau merusak kepercayaan komunitas.

## Stack awal

| Area             | Pilihan                                      |
| ---------------- | -------------------------------------------- |
| Frontend         | SvelteKit + TypeScript                       |
| UI               | Tailwind CSS + shadcn-svelte                 |
| Backend API      | Hono + TypeScript                            |
| API typing       | Hono RPC                                     |
| Validation       | Zod                                          |
| Database         | Supabase PostgreSQL                          |
| Authentication   | Supabase Auth                                |
| File storage     | Supabase Storage (opsional pada MVP)         |
| Frontend hosting | Netlify                                      |
| API hosting      | Cloudflare Workers                           |
| Bot protection   | Cloudflare Turnstile                         |
| Analytics        | Umami atau analytics privacy-friendly setara |
| Package manager  | pnpm workspaces                              |

## Struktur dokumentasi

- `PRODUCT_REQUIREMENTS.md`: tujuan produk, persona, scope, dan
  acceptance criteria.
- `ARCHITECTURE.md`: arsitektur aplikasi dan keputusan teknis.
- `DATA_MODEL.md`: rancangan entitas, relasi, dan indeks.
- `API_SPEC.md`: kontrak endpoint awal.
- `AUTHORIZATION_SECURITY.md`: autentikasi, otorisasi, RLS, dan
  keamanan.
- `SEO_CONTENT.md`: strategi SEO dan rendering.
- `UI_UX.md`: prinsip desain dan halaman utama.
- `MODERATION.md`: kebijakan komunitas dan alur moderasi.
- `MONETIZATION.md`: kebijakan iklan yang tidak mengganggu.
- `LAUNCH.md`: panduan beta, seed transparan, dan launch bertahap.
- `DEPLOYMENT.md`: konfigurasi lingkungan dan deployment.
- `ROADMAP.md`: tahapan implementasi.
- `AGENT.md`: instruksi kerja untuk coding agent.
- `CONTRIBUTING.md`: panduan kontribusi.
- `OPERATIONS.md`: observability, backup, dan reliability.
- `DECISIONS.md`: catatan keputusan arsitektur.
- `PLANNING.md`: rencana monetisasi (membership + ads) — deferred, bukan MVP.

## Menjalankan proyek

Prasyarat: Node.js 24+ dan pnpm 11+.

```bash
pnpm install
pnpm dev
```

- Web (SvelteKit): http://localhost:5173
- API (Hono): http://localhost:8787

Perintah lain:

- `pnpm build` - build semua aplikasi.
- `pnpm typecheck` - typecheck semua paket.
- `pnpm test` - unit test (API).
- `pnpm lint` - ESLint.
- `pnpm format` - Prettier.

Catatan M1: data diskusi masih berasal dari seed lokal di
`apps/api/src/database/seed.ts` karena project Supabase belum dibuat.
Migration Supabase siap di `supabase/migrations/` tetapi belum dijalankan
ke database mana pun.

## Status

Dokumen ini menggambarkan rancangan MVP. Sebelum produksi, tinjau ulang
batas kuota, harga, dan ketentuan layanan Netlify, Cloudflare, Supabase,
serta penyedia iklan karena dapat berubah.
