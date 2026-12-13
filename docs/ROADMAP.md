# Product & Engineering Roadmap

Roadmap berbasis milestone. Estimasi waktu bersifat indikatif dan harus
disesuaikan dengan kapasitas pengerjaan.

## M0 --- Product foundation

Tujuan: keputusan dasar jelas sebelum coding besar.

- [x] Tentukan nama brand sementara (JIPO Forum, ADR-007). Domain masih pending.
- [x] Finalisasi kategori awal (13 kategori, `supabase/seed.sql`).
- [x] Finalisasi kebijakan komunitas (`/guidelines`, `/privacy`, `/terms`).
- [x] Pilih Markdown atau rich text (Markdown, ADR-008).
- [x] Pilih strategi auth dan session (lokal dev-only + Supabase Auth produksi, ADR-012).
- [x] Buat repository monorepo (pnpm workspaces, git init).
- [x] Setup lint, format, typecheck, test (ESLint, Prettier, svelte-check/tsc, Vitest, CI workflow).
- [x] Buat environment local, preview, production (template + matriks di `docs/DEPLOYMENT.md`).
- [x] Buat Supabase development project (migrations 0001–0003 + seed jalan; 13 kategori & 14 tag terverifikasi via PostgREST).
- [x] Buat Cloudflare Worker development (konfig `wrangler.jsonc` + entrypoint; deploy menunggu migrasi Supabase Auth, ADR-015).

Exit criteria: - Dokumen keputusan disetujui. - Aplikasi web dan API
dapat dijalankan lokal. - CI dasar hijau.

## M1 --- Core platform

Tujuan: pengunjung dapat membaca diskusi publik.

- [x] Setup SvelteKit.
- [x] Setup Hono.
- [x] Setup shared contracts.
- [x] Setup database migration.
- [x] Seed kategori dan tag dasar.
- [x] Implementasi public discussion list.
- [x] Implementasi detail diskusi.
- [x] Implementasi kategori dan tag.
- [x] Implementasi pagination.
- [x] Implementasi SSR dan metadata.
- [x] Implementasi sitemap dan robots.
- [x] Implementasi responsive UI.

Exit criteria: - Anonymous read bekerja. - Draft/hidden content tidak
terlihat publik. - Halaman diskusi memiliki metadata unik. - Tidak ada
secret pada client bundle.

## M2 --- Membership & contribution

Tujuan: anggota dapat berkontribusi.

- [x] Auth lokal dev-only signup/login/logout (pengganti sementara Supabase Auth, lihat ADR-012).
- [x] Supabase Auth signup/login/logout (provider switch `AUTH_PROVIDER`, kode + live test siap, ADR-017).
- [ ] Email verification/reset password (matikan "Confirm email" untuk dev; alur 202 + info verifikasi sudah ditangani web).
- [x] Username dan profil.
- [x] Create discussion.
- [x] Edit/delete own discussion.
- [x] Create reply.
- [x] Edit/delete own reply.
- [x] Return URL setelah login.
- [x] Validasi server-side.
- [x] Rate limiting.
- [x] Turnstile pada titik rawan abuse (infrastruktur verify siap; dilewati saat secret belum diset di dev).

Exit criteria: - Semua write membutuhkan autentikasi. - Ownership check
diuji. - Form error dan loading state jelas.

## M3 --- Trust & moderation

Tujuan: komunitas aman untuk dibuka ke publik.

- [x] Report discussion/reply.
- [x] Moderation queue.
- [x] Moderator role.
- [x] Hide/lock/restore.
- [x] Audit log.
- [x] Community guidelines.
- [x] Privacy policy dan terms.
- [x] Abuse tests.
- [x] Backup/restore drill.

Exit criteria: - Moderator dapat menangani laporan. - Tindakan sensitif
tercatat. - Jalur kontak dan banding tersedia.

## M4 --- Engagement

Tujuan: meningkatkan kualitas kontribusi.

- [x] Upvote.
- [x] Bookmark.
- [x] Accepted answer.
- [x] Reputation events.
- [x] Badges sederhana.
- [x] Search PostgreSQL FTS (indeks GIN di migration; lokal memakai pencocokan multi-istilah AND).
- [x] Member directory.
- [ ] In-app notifications bila dibutuhkan (sengaja ditunda — lihat ADR-014).

Jangan menambah semua fitur jika belum ada kebutuhan nyata.

## M5 --- Public launch

Acuan operasional: `docs/LAUNCH.md` (beta tertutup, seed transparan, incident).

- [x] Closed beta dengan kontributor awal (panduan di LAUNCH §1).
- [x] Perbaiki onboarding (return URL, halaman login/signup/forgot, empty state, CTA).
- [x] Seed diskusi berkualitas secara transparan (paket 10 topik di LAUNCH §2).
- [x] Uji performa dan aksesibilitas (skip link, label form, semantic HTML; bundle ringan tanpa JS wajib).
- [x] Uji SEO (metadata unik, canonical, OG/Twitter card, JSON-LD, sitemap, robots).
- [x] Uji keamanan (checklist `AUTHORIZATION_SECURITY.md` §9; XSS unit test; `pnpm audit` bersih level high+).
- [x] Pasang analytics privacy-conscious (Umami, env-gated, mati di dev; diungkap di /privacy).
- [x] Siapkan prosedur incident response (`docs/LAUNCH.md` §4 + `docs/OPERATIONS.md` §5).
- [x] Launch bertahap (tahapan di LAUNCH §5; domain + email produksi menunggu keputusan).

## M6 --- Monetization & scaling

Acuan: `docs/PLANNING.md` (deferred; ikuti decision gates G0–G5, jangan implementasi dulu).

- [ ] Evaluasi traffic dan biaya aktual.
- [ ] Evaluasi Adsterra dan format iklannya.
- [ ] Uji satu slot iklan non-intrusif.
- [ ] Pantau Core Web Vitals.
- [ ] Sediakan kill-switch iklan.
- [ ] Evaluasi kuota Netlify, Workers, dan Supabase.
- [ ] Upgrade hanya jika metrik menunjukkan kebutuhan.
- [ ] Evaluasi sponsor komunitas yang relevan.

## Prioritas non-fungsional

- [ ] Accessibility.
- [ ] Mobile usability.
- [ ] Security.
- [ ] Reliability.
- [ ] Observability.
- [ ] Database backup.
- [ ] Performance budgets.
- [ ] Documentation.
