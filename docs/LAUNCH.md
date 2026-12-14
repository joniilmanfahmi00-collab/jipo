# Panduan Beta & Launch Bertahap (M5)

Dokumen operasional untuk membawa JIPO Forum dari development ke beta
publik. Checklist teknis M5 ada di `docs/ROADMAP.md`.

## 1. Closed beta

1. Bekukan scope: tanpa vote/club tambahan selain M1–M4 + reset password.
2. Undang 10–30 kontributor awal (komunitas engineer Indonesia yang sudah
   dikenal maintainer) — prioritaskan yang bersedia menulis dan memberi
   umpan balik.
3. Aktifkan registrasi, matikan confirm-email HANYA bila spam mendaftar
   menjadi masalah (default: mati untuk onboarding mulus; nyalakan saat
   abuse muncul).
4. Buka kanal umpan balik (mis. kategori khusus atau issue tracker):
   bug, kebingungan UX, dan laporan penyalahgunaan.
5. Kriteria keluar beta: 2 minggu tanpa bug kritis, ≥20 diskusi bermutu
   dengan balasan, Core Web Vitals hijau, 0 insiden keamanan.

## 2. Seed konten transparan

Prinsip: seed TERBUKA — anggota tahu konten awal ditulis tim perintis,
bukan pura-pura organik. Tandai akun penulis sebagai maintainer/admin.

### Paket seed awal (10 topik, sesuaikan sebelum posting)

Siap-pakai: `seed/10-diskusi-awal.md` (judul, kategori, tag, dan isi Markdown
lengkap untuk tiap topik).

1. **Backend** — "Kapan memakai GIN index untuk PostgreSQL full-text search?" (sertakan EXPLAIN ANALYZE).
2. **Backend** — "Supabase RLS: pola public read, member write" (sertakan policy SQL).
3. **Frontend** — "Cara aman menyimpan token sesi di SvelteKit?" (HttpOnly vs localStorage).
4. **Frontend** — "Svelte 5 runes: pengalaman migrasi dari stores."
5. **DevOps** — "Deploy Hono ke Cloudflare Workers: catatan quota dan cold start."
6. **DevOps** — "Docker multi-stage build untuk Node.js: image turun 70%."
7. **Testing** — "Testing API Hono dengan Vitest tanpa menjalankan server."
8. **Arsitektur** — "Struktur monorepo pnpm untuk web + API TypeScript."
9. **AI** — "Prompt engineering untuk asisten coding: apa yang benar-benar bekerja?"
10. **Karier** — "Karier: pindah dari QA manual ke automation, mulai dari mana?"

Aturan seed: setiap topik punya konteks nyata (masalah, versi, yang sudah
dicoba), blok kode yang bisa dijalankan, dan di-posting oleh akun bernama
jelas (bukan anonim). Jangan mengejar kuantitas — 10 diskusi hidup lebih
baik dari 100 halaman tipis.

## 3. Pemeriksaan pra-launch

- [ ] Semua halaman publik render SSR tanpa JS (curl + JS dimatikan).
- [ ] Metadata unik per diskusi; sitemap/robots valid; JSON-LD valid.
- [ ] Tidak ada secret di bundle client (`grep` build output untuk
      `SERVICE_`/`SECRET`/JWT secret).
- [ ] RLS + ownership + privilege escalation diuji (lihat `test/m3.test.ts`).
- [ ] Rate limit aktif; Turnstile terpasang bila site key tersedia.
- [ ] Backup Supabase terverifikasi + restore diuji ke project staging.
- [ ] Umami (atau setara) terpasang HANYA di production; dev tetap mati.
- [ ] Halaman /guidelines, /privacy, /terms terisi; kontak banding jelas.

## 4. Incident response (ringkas)

1. **Deteksi**: error rate / laporan anggota / alert kuota.
2. **Batasi**: matikan fitur bermasalah (kill-switch iklan bila ada; tutup
   registrasi sementara bila diserang bot).
3. **Lindungi data**: jangan hapus log; amankan bukti.
4. **Pulihkan**: perubahan terkecil dulu (rollback deploy / restore backup).
5. **Komunikasi**: umumkan status jujur di kanal komunitas.
6. **Review**: post-mortem + regression test (lihat `docs/OPERATIONS.md` §5).

Kontak insiden: maintainer on-call (isi nama + kanal sebelum beta).

## 5. Launch bertahap

1. **Tahap 0** — staging + closed beta (undangan).
2. **Tahap 1** — buka registrasi publik, umumkan di 2–3 komunitas.
3. **Tahap 2** — evaluasi 2 minggu: retensi kontributor, laporan valid,
   biaya aktual (Netlify/Workers/Supabase).
4. **Tahap 3** — putuskan M6 (monetisasi) HANYA bila gate G0–G1 di
   `docs/PLANNING.md` terpenuhi. Jangan sebelumnya.
