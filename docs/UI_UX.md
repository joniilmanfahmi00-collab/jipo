# UI/UX Guidelines

## 1. Arah visual

Karakter: - profesional; - teknis; - tenang; - ringan; - berorientasi
membaca; - tidak terasa seperti dashboard enterprise.

Gunakan desain yang memprioritaskan tipografi dan hierarki informasi.
Hindari dekorasi berlebihan, gradient di setiap komponen, dan animasi
yang tidak memberi manfaat.

## 2. Navigasi utama

- Beranda
- Diskusi
- Kategori
- Tag
- Anggota
- Tentang

Aksi anggota: - Buat diskusi - Login / Daftar - Profil dan menu akun

## 3. Halaman

### Beranda

- pengantar singkat komunitas;
- diskusi terbaru;
- diskusi populer;
- kategori utama;
- ajakan kontribusi;
- slot iklan opsional yang diberi label.

### Daftar diskusi

- judul;
- kategori;
- tag;
- nama penulis;
- waktu publikasi;
- jumlah balasan;
- status solved jika tersedia;
- pagination.

### Detail diskusi

- breadcrumb;
- judul dan metadata;
- isi diskusi;
- tag;
- aksi report;
- balasan;
- accepted answer jika tersedia;
- form balasan untuk anggota;
- CTA login untuk pengunjung anonim.

### Profil anggota

- display name dan username;
- bio;
- tautan publik opsional;
- kontribusi publik;
- reputasi hanya jika sistem reputasi sudah stabil.

### Admin/moderator

Pisahkan dari navigasi publik. Gunakan akses role-based dan audit trail.

## 4. Public read experience

Pengunjung anonim tidak boleh terus-menerus dipaksa login. Jangan
menutup isi diskusi dengan modal login. CTA login muncul ketika
pengunjung ingin melakukan aksi yang memerlukan akun.

## 5. Form diskusi

Field minimum: - judul; - kategori; - tag; - isi.

Tampilkan panduan menulis pertanyaan yang baik. Berikan preview Markdown
bila Markdown dipilih.

## 6. Accessibility

- Kontras warna sesuai WCAG AA sebagai target.
- Semua input memiliki label.
- Navigasi dapat menggunakan keyboard.
- Focus state terlihat.
- Tombol memiliki nama yang jelas.
- Jangan mengandalkan warna saja untuk status.
- Hormati `prefers-reduced-motion`.
- Gambar memiliki alt text yang relevan.

## 7. Responsive

Mulai dari mobile-friendly: - daftar diskusi satu kolom di layar
kecil; - sidebar menjadi panel atau section di bawah; - area klik cukup
besar; - iklan tidak menggeser konten secara mengejutkan; - editor tetap
nyaman di layar kecil.

## 8. Ads

- Labeli iklan secara jelas.
- Pisahkan visual iklan dari konten editorial.
- Jangan meniru tombol navigasi atau tombol aksi.
- Jangan menutupi isi, balasan, atau kontrol.
- Sediakan layout space agar tidak terjadi layout shift.
