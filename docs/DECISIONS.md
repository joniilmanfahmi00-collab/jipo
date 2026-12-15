# Architecture Decision Records

Catatan ini menyimpan keputusan penting dan alasan di baliknya. Ubah
status jika keputusan dievaluasi ulang.

## ADR-001: SvelteKit untuk web

- Status: Accepted
- Konteks: forum membutuhkan SSR, SEO, routing, dan pengalaman
  interaktif.
- Keputusan: gunakan SvelteKit + TypeScript.
- Konsekuensi: deployment mengikuti adapter dan runtime yang didukung
  Netlify.

## ADR-002: Hono untuk backend API

- Status: Accepted
- Konteks: backend dipisah dari UI agar business logic dan
  authorization memiliki batas jelas.
- Keputusan: gunakan Hono + TypeScript di Cloudflare Workers.
- Konsekuensi: perlu mengelola CORS, API deployment, token
  verification, dan observability terpisah.

## ADR-003: Supabase PostgreSQL dan Auth

- Status: Accepted
- Konteks: proyek belum memiliki anggaran hosting dan membutuhkan
  database relasional serta auth.
- Keputusan: mulai dengan Supabase.
- Konsekuensi: perhatikan kuota, pause policy, backup, egress, dan
  vendor dependency. Verifikasi ketentuan terbaru.

## ADR-004: Public read, member write

- Status: Accepted
- Konteks: diskusi perlu ditemukan melalui search engine tanpa
  mengharuskan akun.
- Keputusan: konten published dapat dibaca anonim; kontribusi
  memerlukan autentikasi.
- Konsekuensi: SSR, SEO, RLS, dan filter status publik wajib dirancang
  sejak awal.

## ADR-005: Non-intrusive advertising

- Status: Accepted as product principle
- Konteks: monetisasi iklan tidak boleh merusak pengalaman komunitas.
- Keputusan: hindari popunder, redirect paksa, interstitial, dan iklan
  yang menyamar sebagai UI.
- Konsekuensi: revenue mungkin lebih rendah daripada format agresif;
  kepercayaan pengguna menjadi prioritas.

## ADR-006: Upgrade infrastructure by evidence

- Status: Accepted
- Konteks: tidak ada anggaran hosting di awal.
- Keputusan: mulai pada free tiers dan upgrade ketika metrik
  pemakaian, reliability, atau batas layanan menuntutnya.
- Konsekuensi: wajib memantau kuota, backup, dan risiko free-tier.

## ADR-007: Nama brand JIPO Forum

- Status: Accepted (domain belum ditetapkan)
- Konteks: dokumen menyebut nama proyek, domain, dan identitas visual masih sementara.
- Keputusan: gunakan "JIPO Forum" sebagai nama kerja.
- Konsekuensi: nama muncul di beberapa komponen UI; ganti sebelum launch jika brand berubah.

## ADR-008: Markdown untuk konten diskusi MVP

- Status: Accepted
- Konteks: butuh format yang aman, mudah disanitasi, dan nyaman untuk konten teknis.
- Keputusan: simpan body sebagai Markdown; render di server dengan parser aman lalu sanitasi HTML.
- Konsekuensi: tidak ada HTML arbitrer dari anggota; editor dapat ditingkatkan nanti tanpa mengubah penyimpanan.

## ADR-009: Seed data lokal sebelum Supabase

- Status: Accepted (sementara)
- Konteks: project Supabase belum dibuat; milestone M1 tetap harus berjalan dan teruji.
- Keputusan: repository API berbasis seed data TypeScript dengan bentuk record mirip baris database.
- Konsekuensi: filter status publik dapat diuji sekarang; saat Supabase siap, implementasi repository diganti SQL tanpa mengubah kontrak API. Migration SQL sudah disiapkan di `supabase/migrations`.

## ADR-010: Hono via @hono/node-server untuk dev lokal

- Status: Accepted
- Konteks: runtime Cloudflare Workers tidak tersedia sebagai target dev sehari-hari.
- Keputusan: jalankan Hono dengan `@hono/node-server` saat lokal; jaga kode app bebas API Node agar tetap kompatibel Workers.
- Konsekuensi: deployment Workers tetap perlu wrangler dan secret provider sendiri.

## ADR-011: Vote dipisah per tabel target

- Status: Accepted
- Konteks: `votes` polymorphic tidak dapat ditegakkan foreign key-nya oleh PostgreSQL.
- Keputusan: gunakan `discussion_votes` dan `reply_votes` dengan composite primary key.
- Konsekuensi: integritas referensial terjaga; query agregat perlu union atau view saat fitur vote diaktifkan.

## ADR-012: Auth lokal dev-only sebelum Supabase Auth

- Status: Superseded sebagian oleh ADR-017 (provider switch; lokal tetap untuk dev/test)
- Konteks: milestone M2 butuh signup/login/session, tetapi project Supabase belum dibuat.
- Keputusan awal: provider auth lokal di API (scrypt + JWT HS256 via `hono/jwt`, cookie sesi `HttpOnly` di web).
- Konsekuensi: kredensial demo seed (`password123`) hanya untuk dev; migrasi ke Supabase Auth hanya mengganti verifikasi token tanpa mengubah kontrak web.

## ADR-017: Migrasi Supabase Auth via provider switch (tanpa service role)

- Status: Accepted (implementasi selesai, verifikasi live menunggu dashboard)
- Konteks: project Supabase dev sudah ada dengan tabel + RLS.
- Keputusan:
  - `AUTH_PROVIDER=local|supabase` (`apps/api/.env`); default `local` agar dev & CI deterministik.
  - Mode supabase: signup/login via Supabase Auth API, verifikasi token via `auth.getUser` (mendukung HS256 legacy maupun JWT signing keys baru), data via PostgREST dengan JWT milik user — RLS menegakkan akses, TANPA service role key.
  - Gap RLS ditutup migration `0004_auth_gaps.sql` (GRANT author-delete, dedupe reputasi, fungsi `award_reputation` / `member_directory_stats` / `vote_counts` / `reputation_of`).
  - Login mode supabase memakai email (Supabase butuh email untuk sign-in; username tetap untuk tampilan).
  - "Confirm email" dimatikan untuk dev; bila aktif, signup mengembalikan 202 + halaman web menampilkan instruksi cek email.
- Konsekuensi: tidak ada secret tambahan di backend; verifikasi per-request via Auth API (bisa dioptimasi cache/JWKS nanti); test live di-gate env agar CI tetap hijau tanpa kredensial.

## ADR-013: Snapshot laporan & audit moderasi di sisi API

- Status: Accepted
- Konteks: konten yang dilaporkan bisa dihapus pemiliknya sebelum moderator meninjau; tindakan moderasi harus dapat diaudit.
- Keputusan: setiap laporan menyimpan snapshot (judul/kutipan) saat dibuat; setiap aksi hide/lock/restore/status/role mencatat `moderation_actions` dengan alasan wajib.
- Konsekuensi: antrean tetap bermakna walau konten hilang; alasan wajib (min. 3 karakter) memaksa akuntabilitas; store lokal M3 diganti tabel SQL tanpa mengubah kontrak.

## ADR-014: Engagement M4 — reputasi, badge, tanpa notifikasi

- Status: Accepted
- Konteks: milestone M4 meminta engagement; notifikasi in-app berisiko menjadi beban tanpa kebutuhan terukur.
- Keputusan:
  - Reputasi = jumlah event tervalidasi: diskusi terbit +5, balasan +3, jawaban diterima +15 (penulis), menandai jawaban +2. Tanpa pengurangan poin agar sederhana.
  - Badge turunan (tanpa tabel): penanya, penjawab, kontributor (≥5 balasan), solusi-diterima, diskusi-populer (diskusi sendiri ≥5 balasan).
  - Voting hanya pada konten published (locked/draft/hidden ditolak); idempoten via unique constraint.
  - Search lokal memakai pencocokan AND multi-istilah; di Supabase dilayani indeks GIN `discussions_search_idx`.
  - In-app notifications sengaja DITUNDA sampai ada kebutuhan nyata (sesuai catatan roadmap).
- Konsekuensi: tidak ada leaderboard; reputasi tampil di profil dan direktori sebagai konteks, bukan kompetisi.

## ADR-015: Cloudflare Workers menunggu migrasi Supabase Auth

- Status: Accepted
- Konteks: M0 meminta worker development; auth lokal memakai `node:crypto` (scrypt) yang tidak ada di runtime Workers.
- Keputusan: sediakan `wrangler.jsonc` + `src/worker.ts` (re-export app) sebagai fondasi; `pnpm dev` lokal tetap via `@hono/node-server`; deploy Workers dilakukan SETELAH migrasi ke Supabase Auth.
- Konsekuensi: `wrangler dev` akan gagal pada route auth lokal — itu eksplisit, bukan bug; tidak ada kode khusus Workers sebelum migrasi.

## ADR-016: PLANNING.md sebagai acuan monetisasi (deferred)

- Status: Accepted
- Konteks: ada dokumen `docs/PLANNING.md` (membership + advertising platform) berstatus Proposed/Deferred.
- Keputusan: PLANNING.md menjadi satu-satunya acuan monetisasi; JANGAN implementasikan subscription/ads di MVP; M6 hanya berisi evaluasi + pilot manual sesuai decision gates G0–G5.
- Konsekuensi: web tetap tanpa slot iklan sampai gate terpenuhi; `AdSlot`/kill-switch (MONETIZATION.md §5) dibangun saat pilot, bukan sekarang.

## ADR-018: Mobile-first header + inline search

- Status: Accepted
- Konteks: navigasi desktop-only; pencarian butuh 2 klik via halaman /search.
- Keputusan: form cari inline di header (desktop), sidebar drawer via checkbox CSS-only (jalan tanpa JS) di mobile; aksi Tulis/Moderasi/Profil tetap kanan.
- Konsekuensi: satu pola navigasi untuk semua ukuran layar; tidak ada dependensi JS tambahan.

## ADR-019: Web hosting pindah ka Cloudflare Workers

- Status: Accepted
- Konteks: Netlify Free (akun énggal) ukur 300 kredit/bulan (±15 GB bandwidth atanapi ±20 deploy); Cloudflare langkung berehan pikeun bandwidth (unlimited) sareng builds (500/bulan), sareng akun Cloudflare tos dipaké pikeun API.
- Keputusan: web SvelteKit dideploy ka Cloudflare Workers (`adapter-cloudflare` + CLI `cf`), nganggo service binding ka Worker API.
- Konsekuensi: Netlify henteu dianggo deui (situs lami tiasa dipupus); Workers Free ngawatesan 10 ms CPU/invocation kanggo SSR (upgrade $5/bulan lamun perlu); Worker teu tiasa fetch Worker séjén via URL publik dina zone anu sami (error 1042) - wajib service binding.

## ADR-020: Tag koma + preview Markdown client-side + avatar R2

- Status: Accepted
- Konteks: checkbox tag tidak scalable; editor tanpa pratinjau; profil tanpa foto.
- Keputusan: input tag koma + chip pratinjau + datalist saran (validasi tetap server-side, maks 5); editor Markdown dengan tab Tulis/Pratinjau (render marked + sanitize-html, gaya .prose-jipo); avatar JPG/PNG/WebP/GIF maks 2MB ke R2 (vatars/{userId}.{ext}), URL publik via R2_PUBLIC_BASE_URL, env-gated (503 bila tak dikonfigurasi).
- Konsekuensi: UX menulis membaik; upload butuh kredensial R2 di server (tidak pernah ke browser); tanpa R2, avatar nonaktif dengan pesan jelas.

## ADR-021: Tag bebas dibuat anggota (maks 5)

- Status: Accepted
- Konteks: tag hanya dari daftar database membuat anggota tidak bisa memberi topik baru; policy RLS tags hanya mengizinkan admin menulis langsung.
- Keputusan: input tag berupa teks bebas; server menormalisasi (lowercase, spasi -> dash, hapus karakter tak valid, maks 40 karakter) dan membuat tag baru lewat RPC SECURITY DEFINER nsure_tag (migration 0005). Nama tampilan dipertahankan dari input pertama. Maksimal 5 tag per diskusi.
- Konsekuensi: anggota bebas membuat topik; potensi tag duplikat/berantakan perlu moderasi (admin tetap dapat membersihkan). RPC gagal = request gagal eksplisit (bukan tag hilang diam-diam).
