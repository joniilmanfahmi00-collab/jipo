# Operations & Reliability

## 1. Tujuan

Menjaga forum tetap tersedia, data aman, dan masalah dapat dideteksi
sebelum berdampak luas.

## 2. Monitoring

Pantau: - API request count; - error rate 4xx/5xx; - p50/p95 latency; -
Worker exceptions; - Netlify build/deploy status; - database CPU,
storage, connection, dan query latency; - auth failures; - rate-limit
events; - backup status; - kuota provider.

Jangan mengumpulkan telemetry personal yang tidak diperlukan.

## 3. Logging

Log terstruktur dengan: - timestamp; - severity; - request/correlation
ID; - route; - status; - latency; - error code.

Hindari: - access token; - password; - secret; - email jika tidak
diperlukan; - isi draft atau pesan privat.

## 4. Backup

- Tentukan frekuensi backup berdasarkan toleransi kehilangan data.
- Verifikasi apakah provider Free menyediakan backup otomatis; jangan
  berasumsi.
- Siapkan export/backup terjadwal bila perlu.
- Simpan backup terpisah dari database utama.
- Uji restore secara berkala.
- Dokumentasikan RPO dan RTO yang realistis.

### Hasil drill M3 (Des 2026)

- Store lokal (dev): data in-memory, hilang saat proses API restart.
  Drill restore = `resetStore()` mengembalikan seed deterministik; skenario
  "kehilangan data" disimulasikan dengan restart proses dan verifikasi 17
  test M1 tetap hijau memakai data seed.
- Supabase (belum tersambung): sebelum beta, verifikasi PITR/backup
  otomatis project, uji restore ke project staging, lalu catat RPO/RTO
  aktual di sini. Migration di `supabase/migrations/` siap dijalankan.

## 5. Incident response

1.  Identifikasi dampak dan layanan terdampak.
2.  Hentikan penyebaran dampak bila perlu.
3.  Lindungi data dan bukti log.
4.  Pulihkan layanan dengan perubahan terkecil.
5.  Komunikasikan status secara jujur.
6.  Lakukan post-incident review.
7.  Tambahkan regression test dan tindakan pencegahan.

## 6. Quota management

Buat dashboard atau checklist bulanan untuk: - Netlify credits/usage; -
Cloudflare Workers requests dan resource limits; - Supabase database
size, egress, storage, dan active users; - email provider usage; -
analytics usage.

Beri peringatan sebelum mendekati limit. Upgrade berdasarkan tren
penggunaan dan kebutuhan reliability, bukan sekadar jumlah akun.

## 7. Performance

Target awal yang perlu diuji: - halaman diskusi ringan pada koneksi
mobile; - HTML utama tersedia dari SSR; - query daftar memakai index; -
pagination membatasi hasil; - gambar dioptimalkan; - iklan tidak
menyebabkan layout shift besar.

Jangan menetapkan angka SLA publik sebelum ada pengukuran dan kapasitas
operasional.
