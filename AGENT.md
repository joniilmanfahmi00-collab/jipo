# AGENT Instructions

Dokumen ini menjadi pedoman bagi AI coding agent dan kontributor
otomatis.

## 1. Product context

Proyek ini adalah forum komunitas software engineering Indonesia dengan
model **public read, member write**.

- Pengunjung anonim boleh membaca konten berstatus published.
- Hanya anggota terautentikasi yang boleh membuat atau mengubah
  konten.
- Moderator/admin memiliki kemampuan khusus berdasarkan role.
- SEO, keamanan, aksesibilitas, dan reliability merupakan kebutuhan
  inti.

## 2. Stack

- SvelteKit + TypeScript untuk web.
- Hono + TypeScript untuk API.
- Supabase PostgreSQL dan Supabase Auth.
- Zod untuk validasi.
- Hono RPC untuk type-safe API client bila sesuai.
- Netlify untuk web.
- Cloudflare Workers untuk API.
- pnpm workspaces untuk monorepo.

Jangan mengganti stack atau menambah layanan berbayar tanpa menjelaskan
alasan dan meminta persetujuan maintainer.

## 3. Aturan kerja

1.  Baca `README.md`, `PRODUCT_REQUIREMENTS.md`, `ARCHITECTURE.md`, dan
    dokumen terkait sebelum mengubah area tersebut.
2.  Periksa struktur repository yang benar sebelum membuat file.
3.  Jangan mengasumsikan file, package, command, atau environment
    variable sudah tersedia.
4.  Buat perubahan kecil dan terfokus.
5.  Jangan melakukan refactor luas tanpa kebutuhan.
6.  Jangan menghapus fitur atau mengubah kontrak API secara diam-diam.
7.  Jangan menjalankan deploy, publish, push, atau operasi destruktif
    tanpa persetujuan eksplisit.
8.  Jangan menambahkan dependency tanpa alasan dan evaluasi
    maintenance/security.
9.  Perbarui dokumentasi ketika keputusan atau perilaku berubah.
10. Laporkan apa yang benar-benar diuji dan apa yang belum diuji.

## 4. Security rules

- Jangan pernah mengekspos service role key atau secret ke browser.
- Jangan mengandalkan frontend untuk authorization.
- Semua payload write divalidasi di server.
- Semua endpoint write memeriksa sesi dan permission.
- Periksa ownership sebelum update/delete.
- Jangan merender HTML user tanpa sanitasi.
- Jangan membuat endpoint publik yang mengembalikan draft/hidden
  content.
- Gunakan parameterized queries.
- Jangan mencatat token, password, atau secret.
- Jangan menonaktifkan RLS untuk mengatasi bug tanpa analisis dan
  persetujuan.

## 5. Database rules

- Semua schema changes melalui migration.
- Migration harus dapat direview.
- Tambahkan constraint dan index sesuai pola query.
- Hindari N+1 query.
- Gunakan transaksi untuk operasi multi-step yang harus atomik.
- Jangan menjalankan migration produksi.
- Jangan menghapus data produksi.
- Seed harus idempotent.

## 6. Frontend rules

- Utamakan SSR untuk halaman publik.
- Pastikan metadata dan konten utama tersedia pada HTML awal.
- Jangan membuat halaman publik bergantung pada JavaScript untuk
  menampilkan isi utama.
- Gunakan semantic HTML.
- Pastikan keyboard navigation dan focus state.
- Sediakan loading, empty, error, dan success state.
- Hindari layout shift.
- Jangan menampilkan CTA login yang menghalangi pembacaan.

## 7. API rules

- Gunakan prefix `/v1`.
- Gunakan format error konsisten.
- Batasi pagination dan ukuran payload.
- Terapkan rate limit pada endpoint rawan abuse.
- Jangan membocorkan stack trace.
- Pertahankan kompatibilitas kontrak atau dokumentasikan breaking
  change.

## 8. Testing expectations

Untuk setiap perubahan: - lint; - typecheck; - unit test yang relevan; -
integration test untuk auth/RLS/API bila menyentuh akses data; - build
aplikasi terkait.

Tambahkan regression test untuk bug yang diperbaiki.

Jangan mengklaim test lulus jika command tidak dijalankan. Jika test
tidak dapat dijalankan, jelaskan alasannya.

## 9. Definition of Done

Sebuah task selesai jika: - acceptance criteria terpenuhi; - security
dan authorization diperiksa; - test relevan lulus; - tidak ada secret
atau data sensitif di diff; - dokumentasi diperbarui; - perubahan dapat
direview; - keterbatasan yang diketahui dilaporkan.

## 10. Output laporan agent

Setelah mengerjakan task, laporkan: 1. Ringkasan perubahan. 2. File yang
diubah. 3. Keputusan teknis. 4. Test yang dijalankan dan hasilnya. 5.
Risiko atau pekerjaan tersisa. 6. Langkah manual yang diperlukan.

## 11. Hindari overengineering

Jangan membangun abstraction, queue, cache, microservice, event bus,
atau realtime system sebelum ada kebutuhan yang terukur. Pilih solusi
paling sederhana yang memenuhi kebutuhan dan dapat diuji.
