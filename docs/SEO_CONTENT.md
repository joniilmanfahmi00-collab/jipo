# SEO & Content Strategy

## 1. Tujuan

Membuat diskusi teknis publik mudah ditemukan, dibaca, dan dirujuk
kembali. SEO tidak boleh mengorbankan kualitas konten atau privasi
anggota.

## 2. Rendering

- Gunakan SSR untuk halaman diskusi, kategori, tag, dan profil publik.
- Gunakan static rendering untuk halaman kebijakan dan dokumentasi
  yang jarang berubah.
- Pastikan konten utama hadir di HTML awal.
- Jangan bergantung pada client-side fetch untuk isi utama diskusi.

## 3. URL

Contoh: - `/discussions/:slug` - `/categories/:slug` - `/tags/:slug` -
`/members/:username`

Slug harus stabil. Jika slug berubah, sediakan redirect 301 dari URL
lama.

## 4. Metadata

Setiap halaman diskusi memiliki: - title unik; - meta description yang
ditulis dari ringkasan konten; - canonical URL; - Open Graph
title/description/image jika tersedia; - Twitter/X card metadata.

Jangan membuat meta description dari konten mentah tanpa batas panjang
dan sanitasi.

## 5. Structured data

Gunakan schema yang sesuai, misalnya `DiscussionForumPosting` untuk
diskusi forum. Pastikan properti benar-benar merepresentasikan konten di
halaman. Jangan menambahkan rating, accepted answer, atau atribut yang
tidak benar.

Validasi structured data melalui Rich Results Test atau validator
Schema.org yang relevan.

## 6. Sitemap

Sitemap hanya memuat: - diskusi published dan indexable; - kategori
aktif; - tag yang memiliki konten bermakna; - profil publik yang memang
ingin diindeks.

Jangan masukkan: - draft; - hidden/locked jika kebijakan memutuskan
noindex; - halaman admin; - halaman akun; - hasil pencarian internal; -
URL dengan parameter tracking.

## 7. Robots dan canonical

- `robots.txt` bukan pengganti authorization.
- Private content tetap harus dilindungi server.
- Gunakan `noindex` untuk halaman yang tidak perlu masuk hasil
  pencarian.
- Hindari canonical yang menunjuk ke URL berbeda tanpa alasan.

## 8. Pagination

- Sediakan link HTML yang dapat diikuti crawler.
- Gunakan URL pagination yang konsisten.
- Jangan membuat ribuan kombinasi filter yang menghasilkan halaman
  tipis.
- Pastikan filter query tidak membuat duplikasi indeks yang tidak
  perlu.

## 9. Konten komunitas

Dorong diskusi yang punya konteks: - masalah dan lingkungan; - versi
teknologi; - contoh minimal; - hasil yang sudah dicoba; - pertanyaan
spesifik.

Hindari mendorong keyword stuffing atau konten AI massal. Kualitas
jawaban dan keterbacaan lebih penting daripada jumlah halaman.

## 10. Privacy

Anggota harus dapat memilih apakah profilnya diindeks. Jangan tampilkan
email, data autentikasi, atau informasi privat dalam HTML, metadata,
structured data, maupun sitemap.
