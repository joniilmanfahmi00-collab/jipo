# Product Requirements Document (PRD)

## 1. Visi

Membangun ruang diskusi publik yang berkualitas bagi ekosistem software
engineering Indonesia. Platform harus membantu pengetahuan teknis
bertahan, ditemukan kembali, dan berkembang melalui diskusi yang
terstruktur.

## 2. Masalah yang ingin diselesaikan

Diskusi teknis di grup chat dan media sosial sering: - cepat tenggelam
oleh percakapan baru; - sulit dicari kembali; - tidak memiliki struktur
kategori dan tag yang konsisten; - tidak mempunyai mekanisme jawaban
terbaik; - sulit membangun rekam jejak kontribusi anggota.

Platform ini memusatkan diskusi pada topik yang memiliki URL permanen,
konteks, jawaban, dan metadata yang mudah diindeks.

## 3. Target pengguna

### Persona utama

- Software engineer profesional.
- Backend, frontend, mobile, platform, DevOps, QA, security, dan data
  engineer.
- Maintainer atau kontributor open-source.
- Mahasiswa dan pembelajar serius yang sedang membangun kemampuan
  engineering.

### Persona pendukung

- Technical writer.
- Engineering manager dan software architect.
- Recruiter teknis, hanya untuk membaca konten publik; bukan fokus
  awal produk.

## 4. Prinsip produk

1.  **Public read, member write**: membaca tidak membutuhkan akun;
    menulis membutuhkan akun.
2.  **Knowledge over engagement bait**: kualitas diskusi lebih penting
    daripada jumlah reaksi.
3.  **Searchable by default**: konten publik yang layak harus dapat
    diindeks.
4.  **Respectful engineering culture**: kritik teknis boleh tajam,
    serangan personal tidak.
5.  **Privacy-conscious**: kumpulkan data seminimal mungkin.
6.  **Sustainable monetization**: iklan tidak boleh menipu, mengganggu,
    atau mengeksploitasi pengguna.

## 5. Kategori awal

- Backend Engineering
- Frontend Engineering
- Mobile Engineering
- DevOps & Platform Engineering
- Cloud & Infrastructure
- Software Architecture
- Database Engineering
- Security Engineering
- AI Engineering
- Data Engineering
- Quality Engineering & Testing
- Open Source
- Career & Industry

Kategori dapat diubah oleh admin melalui konfigurasi, bukan hard-coded
di banyak tempat.

## 6. Fitur MVP

### P0: wajib sebelum public launch

- Halaman beranda dengan daftar diskusi terbaru dan populer.
- Daftar kategori dan halaman kategori.
- Halaman detail diskusi.
- Registrasi, login, logout, reset password.
- Profil anggota dasar.
- Membuat, mengedit, dan menghapus diskusi sendiri sesuai aturan.
- Membuat dan menghapus balasan sendiri.
- Tag diskusi.
- Pagination.
- Search dasar.
- Status diskusi: draft, published, locked, hidden.
- Report konten.
- Admin moderation minimum.
- Rate limiting dan proteksi spam.
- SEO metadata, canonical, sitemap, robots.
- Halaman kebijakan privasi, aturan komunitas, dan kontak.

### P1: setelah MVP stabil

- Upvote/downvote atau satu jenis upvote.
- Accepted answer.
- Bookmark.
- Reputasi dan badge.
- Notifikasi dalam aplikasi.
- Pencarian lebih baik (PostgreSQL full-text search).
- Member directory.

### P2: berdasarkan kebutuhan

- Email digest.
- Mention anggota.
- Draft autosave.
- Rich text editor yang aman.
- Lampiran gambar.
- Moderation queue lanjutan.
- Integrasi GitHub.
- Event komunitas.

## 7. Bukan target MVP

- Real-time chat.
- Private messaging.
- Job board.
- Marketplace.
- Sistem kursus.
- Aplikasi mobile native.
- Multi-tenant komunitas.
- AI-generated answers otomatis.
- Sistem pembayaran anggota.

## 8. User journey

### Pengunjung

1.  Masuk dari Google, tautan, atau halaman kategori.
2.  Membaca diskusi tanpa login.
3.  Membuka tag, kategori, atau profil publik.
4.  Saat ingin berkontribusi, diarahkan ke login/registrasi dengan
    return URL yang aman.

### Anggota

1.  Registrasi dan verifikasi email sesuai konfigurasi.
2.  Melengkapi nama tampilan dan username.
3.  Membuat diskusi atau membalas.
4.  Mengelola konten sendiri.
5.  Menerima feedback dan membangun reputasi.

### Moderator

1.  Melihat laporan.
2.  Memeriksa konteks.
3.  Mengambil tindakan yang proporsional.
4.  Menambahkan alasan dan catatan audit.
5.  Menangani banding bila fitur banding tersedia.

## 9. Acceptance criteria MVP

- Pengunjung anonim dapat membaca diskusi berstatus `published`.
- Pengunjung anonim tidak dapat membuat atau mengubah konten.
- Endpoint write menolak request tanpa sesi valid.
- Anggota hanya dapat mengubah konten miliknya, kecuali
  moderator/admin.
- Konten `hidden`, `draft`, dan `locked` tidak bocor melalui endpoint
  publik yang tidak semestinya.
- Halaman diskusi dirender server-side dan memiliki metadata unik.
- Form memiliki validasi server-side.
- Semua operasi sensitif memiliki pemeriksaan otorisasi.
- Report dapat dibuat anggota dan masuk antrean moderasi.
- Aplikasi memiliki logging error dan prosedur backup database.

## 10. Metrik keberhasilan

Jangan mengukur keberhasilan hanya dari pageview atau jumlah akun.

Metrik awal: - Pengunjung organik yang membuka halaman diskusi. - Rasio
pengunjung menjadi pembaca berulang. - Jumlah diskusi yang menerima
minimal satu balasan bermakna. - Waktu median sampai diskusi mendapat
balasan pertama. - Persentase diskusi yang ditandai solved/accepted
(setelah fitur tersedia). - Rasio laporan valid terhadap total konten. -
Retensi kontributor 30 hari. - Core Web Vitals dan error rate.

## 11. Risiko produk

- Komunitas kosong saat peluncuran.
- Spam dan konten promosi.
- Moderasi tidak konsisten.
- SEO menghasilkan traffic tetapi tidak ada kontribusi.
- Ketergantungan pada kuota layanan gratis.
- Iklan menurunkan kepercayaan.
- Penggunaan konten atau data anggota tanpa persetujuan.

Mitigasi: mulai dengan komunitas kecil yang dikurasi, seed diskusi
berkualitas secara transparan, kebijakan moderasi jelas, dan ukur biaya
aktual.
