# Authorization & Security

## 1. Model akses

Prinsip utama: public read, member write.

| Resource              | Anonymous | Member   | Moderator          | Admin |
| --------------------- | --------- | -------- | ------------------ | ----- |
| Published discussions | Read      | Read     | Read               | Read  |
| Draft sendiri         | No        | Read own | By moderation need | Yes   |
| Create discussion     | No        | Yes      | Yes                | Yes   |
| Edit own content      | No        | Yes      | Yes                | Yes   |
| Edit other content    | No        | No       | Limited moderation | Yes   |
| Review reports        | No        | No       | Yes                | Yes   |
| Manage categories     | No        | No       | No                 | Yes   |
| Manage roles          | No        | No       | No                 | Yes   |

## 2. Authentication

- Supabase Auth menjadi identity provider.
- Verifikasi email dapat diwajibkan untuk mengurangi spam.
- Token hanya dikirim melalui HTTPS.
- Jangan simpan access token di localStorage bila arsitektur cookie
  server-side yang aman dapat digunakan.
- Jika memakai cookie, gunakan `HttpOnly`, `Secure`, dan `SameSite`
  yang sesuai.
- Terapkan proteksi CSRF untuk request berbasis cookie.

## 3. Authorization

Setiap operasi write memerlukan: 1. sesi valid; 2. role/permission yang
sesuai; 3. pemeriksaan kepemilikan resource; 4. validasi status
resource; 5. validasi payload.

Authorization harus dilakukan di Hono, bukan hanya menyembunyikan tombol
di UI.

## 4. Row Level Security

Aktifkan RLS untuk tabel yang dapat diakses melalui Supabase API.
Kebijakan minimum: - Anonymous hanya membaca data publik yang memang
boleh dibuka. - Member hanya mengubah profil sendiri. - Member hanya
mengubah konten miliknya sesuai status. - Voting dan bookmark hanya
untuk `auth.uid()` sendiri. - Report hanya dapat dibuat oleh user login
dan dibaca oleh moderator/admin. - Moderation action hanya dapat dibuat
oleh role yang berwenang.

Jika seluruh akses database melewati backend privileged, RLS tetap
disarankan sebagai lapisan pertahanan tambahan. Jangan menganggap RLS
otomatis melindungi query yang menggunakan service role.

## 5. Secrets

Contoh secret server-side: - `SUPABASE_URL` - `SUPABASE_ANON_KEY` -
`SUPABASE_SERVICE_ROLE_KEY` (jika benar-benar diperlukan) -
`SUPABASE_JWT_SECRET` hanya bila skema verifikasi memang memerlukannya -
`TURNSTILE_SECRET_KEY` - `RESEND_API_KEY` jika email provider dipakai

Aturan: - Jangan commit `.env`. - Jangan gunakan prefix publik untuk
secret. - Pisahkan development, preview, dan production. - Rotasi secret
jika terpapar. - Batasi akses dashboard provider.

## 6. Input dan konten pengguna

- Validasi semua input di server.
- Batasi panjang judul, isi, bio, dan URL.
- Sanitasi output HTML.
- Jika menerima Markdown, render dengan parser aman dan sanitasi HTML
  hasil render.
- Tolak `javascript:` dan URL berbahaya.
- Validasi tipe dan ukuran file jika upload diaktifkan.
- Jangan menerima HTML arbitrer pada MVP.

## 7. Abuse prevention

- Rate limit login-sensitive actions, create discussion, reply, vote,
  report, dan search.
- Gunakan Turnstile pada titik yang menunjukkan risiko bot.
- Batasi akun baru untuk aktivitas berisiko tinggi.
- Deteksi duplikasi konten dan pola spam.
- Terapkan cooldown untuk report agar tidak disalahgunakan.
- Jangan mengandalkan IP sebagai satu-satunya identitas; pertimbangkan
  privasi dan shared networks.

## 8. Audit

Catat: - perubahan role; - tindakan moderator; - lock/hide/restore
konten; - perubahan konfigurasi sensitif; - kegagalan autentikasi yang
relevan.

Jangan mencatat password, token, secret, atau isi privat yang tidak
diperlukan.

## 9. Security checklist sebelum launch

- [ ] RLS aktif dan diuji.
- [ ] Tidak ada service key di client bundle.
- [ ] Semua endpoint write membutuhkan autentikasi.
- [ ] Ownership check diuji.
- [ ] Moderator routes diuji terhadap privilege escalation.
- [ ] XSS diuji pada Markdown dan profil.
- [ ] CSRF diperiksa jika memakai cookie.
- [ ] Rate limit aktif.
- [ ] Upload dibatasi atau dinonaktifkan.
- [ ] Error response tidak membocorkan detail internal.
- [ ] Dependency audit dijalankan.
- [ ] Backup dan pemulihan diuji.
