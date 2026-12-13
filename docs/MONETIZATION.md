# Monetization & Advertising Policy

## 1. Prinsip

Monetisasi harus menjaga pengalaman membaca. Forum tidak boleh
mengorbankan kepercayaan anggota demi impression iklan.

## 2. Tahap monetisasi

### Tahap awal

- Tidak memasang iklan sampai pengalaman dasar stabil.
- Validasi apakah traffic dan audiens cukup relevan.
- Pastikan halaman memiliki konten asli dan kebijakan privasi.

### Tahap berikutnya

- Uji satu jaringan iklan, misalnya Adsterra, setelah meninjau syarat,
  format, reputasi, dan kebijakan kontennya.
- Mulai dengan slot banner statis atau native placement yang jelas
  berlabel.
- Evaluasi dampak terhadap Core Web Vitals, UX, dan feedback anggota.

### Tahap matang

- Pertimbangkan sponsor komunitas yang relevan.
- Newsletter sponsorship.
- Event atau webinar sponsor.
- Job posting berbayar hanya jika komunitas menginginkannya dan ada
  kebijakan transparansi.

## 3. Format yang diperbolehkan sebagai preferensi produk

- Banner statis/responsif dengan label "Iklan".
- Slot native yang jelas dibedakan dari diskusi.
- Sidebar desktop jika tidak mengganggu layout.
- Satu slot setelah daftar konten atau di bagian bawah diskusi.

## 4. Format yang dihindari

- Popunder.
- Forced redirect.
- Auto-download.
- Interstitial yang menutup konten.
- Push notification yang tidak diminta.
- Fake system alert.
- Iklan yang menyamar sebagai tombol login, download, atau navigasi.
- Iklan yang menutupi konten atau menghalangi interaksi.

## 5. Ad slot abstraction

Buat komponen UI seperti `AdSlot` agar vendor tidak tersebar di seluruh
aplikasi.

Contoh konsep: - `home-feed-inline` - `discussion-bottom` -
`category-sidebar`

Komponen harus: - menerima placement yang telah diizinkan; - menampilkan
label iklan; - menjaga ukuran ruang untuk mengurangi layout shift; -
tidak merender apa pun jika iklan tidak tersedia; - tidak menerima
arbitrary script dari database; - mendukung feature flag untuk mematikan
iklan.

## 6. Vendor review

Sebelum integrasi: - baca ketentuan dan kebijakan publisher; - cek jenis
iklan dan perilaku redirect; - uji pada browser desktop dan mobile; -
pastikan tidak melanggar kebijakan privasi; - tinjau mekanisme
consent/cookie yang berlaku; - periksa dampak performa; - siapkan tombol
kill-switch.

Jangan mengasumsikan semua format yang ditawarkan vendor sesuai dengan
prinsip komunitas.

## 7. Privasi dan transparansi

- Jelaskan penggunaan pihak ketiga di kebijakan privasi.
- Jangan menjual data anggota.
- Jangan mengirim informasi akun atau isi draft kepada vendor iklan.
- Tinjau kebutuhan consent berdasarkan teknologi tracking dan hukum
  yang berlaku.
- Hindari personalisasi iklan berbasis data sensitif.

## 8. Metrik

Pantau: - revenue per thousand pageviews; - ad fill rate; - layout
shift; - page performance; - bounce/return behavior; - keluhan
pengguna; - proporsi halaman yang menampilkan iklan.

Pendapatan iklan tidak boleh menjadi satu-satunya metrik keberhasilan.
