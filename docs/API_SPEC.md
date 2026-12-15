# API Specification

API awal menggunakan prefix `/v1`. Semua respons JSON kecuali endpoint
health.

## 1. Format respons

Sukses:

```json
{
  "data": {},
  "meta": {}
}
```

Error:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request tidak valid",
    "details": []
  }
}
```

Jangan mengirim stack trace, SQL error, secret, atau detail internal
kepada client.

## 2. Public endpoints

| Method | Endpoint                        | Keterangan                   |
| ------ | ------------------------------- | ---------------------------- |
| GET    | `/v1/health`                    | Health check minimal         |
| GET    | `/v1/categories`                | Kategori aktif               |
| GET    | `/v1/tags`                      | Daftar tag                   |
| GET    | `/v1/discussions`               | Diskusi published, paginated |
| GET    | `/v1/discussions/:slug`         | Detail diskusi published     |
| GET    | `/v1/discussions/:slug/replies` | Balasan visible              |
| GET    | `/v1/members/:username`         | Profil publik                |
| GET    | `/v1/search`                    | Search diskusi dan tag       |

`GET /v1/discussions` menerima query opsional `limit`, `cursor`,
`category`, `tag`, dan `author`.

Field `tags` pada payload tulis menerima **teks bebas** (maks 40 karakter per
tag, maks 5): tag dinormalisasi server menjadi slug dan tag baru otomatis
dibuat (nama tampilan dari input pertama). Tag yang sudah ada dipakai ulang.

Public endpoints tidak boleh mengembalikan draft, hidden content, email,
token, atau data moderasi.

### Auth (member)

| Method | Endpoint                    | Keterangan                                     |
| ------ | --------------------------- | ---------------------------------------------- |
| POST   | `/v1/auth/signup`           | Daftar anggota baru, mengembalikan token       |
| POST   | `/v1/auth/login`            | Masuk dengan email/username + password         |
| POST   | `/v1/auth/logout`           | Keluar (stateless, 204)                        |
| GET    | `/v1/me`                    | Profil sendiri termasuk email                  |
| PATCH  | `/v1/me`                    | Perbarui profil sendiri                        |
| GET    | `/v1/me/discussions`        | Diskusi sendiri semua status                   |
| GET    | `/v1/me/bookmarks`          | Diskusi yang dibookmark                        |
| PATCH  | `/v1/me/password`           | Ganti password (sesi aktif)                    |
| POST   | `/v1/me/avatar`             | Unggah avatar (multipart, maks 2MB, butuh R2)  |
| POST   | `/v1/auth/recovery`         | Minta tautan reset password (rate limit ketat) |
| POST   | `/v1/auth/recovery/confirm` | Verifikasi kode + set password baru            |

Semua endpoint `/v1/me*` membutuhkan header `Authorization: Bearer <token>`.
Signup/login dibatasi rate limit per IP; signup dan tulis konten melewati
verifikasi Turnstile bila `TURNSTILE_SECRET_KEY` disetel.

### Engagement (member)

| Method | Endpoint                       | Keterangan                           |
| ------ | ------------------------------ | ------------------------------------ |
| PUT    | `/v1/discussions/:id/vote`     | Upvote (idempoten)                   |
| DELETE | `/v1/discussions/:id/vote`     | Batalkan upvote                      |
| PUT    | `/v1/replies/:id/vote`         | Upvote balasan (idempoten)           |
| DELETE | `/v1/replies/:id/vote`         | Batalkan upvote balasan              |
| POST   | `/v1/votes/lookup`             | Status vote milik sendiri (maks 50)  |
| PUT    | `/v1/discussions/:id/bookmark` | Simpan bookmark                      |
| DELETE | `/v1/discussions/:id/bookmark` | Hapus bookmark                       |
| GET    | `/v1/discussions/:id/bookmark` | Status bookmark sendiri              |
| PATCH  | `/v1/discussions/:id/accepted` | Tandai jawaban (`{replyId \| null}`) |
| GET    | `/v1/members`                  | Direktori anggota (publik, reputasi) |

Semua endpoint `/v1/me*` membutuhkan header `Authorization: Bearer <token>`.
Signup/login dibatasi rate limit per IP; signup dan tulis konten melewati
verifikasi Turnstile bila `TURNSTILE_SECRET_KEY` disetel.

## 3. Authenticated endpoints (write)

| Method | Endpoint                       | Keterangan                                                |
| ------ | ------------------------------ | --------------------------------------------------------- |
| POST   | `/v1/discussions`              | Membuat diskusi                                           |
| PATCH  | `/v1/discussions/:id`          | Mengubah diskusi sendiri                                  |
| DELETE | `/v1/discussions/:id`          | Menghapus/menyembunyikan diskusi sendiri sesuai kebijakan |
| POST   | `/v1/discussions/:id/replies`  | Membuat balasan                                           |
| PATCH  | `/v1/replies/:id`              | Mengubah balasan sendiri                                  |
| DELETE | `/v1/replies/:id`              | Menghapus balasan sendiri                                 |
| PUT    | `/v1/discussions/:id/vote`     | Set upvote                                                |
| DELETE | `/v1/discussions/:id/vote`     | Hapus upvote                                              |
| PUT    | `/v1/replies/:id/vote`         | Set upvote                                                |
| DELETE | `/v1/replies/:id/vote`         | Hapus upvote                                              |
| PUT    | `/v1/discussions/:id/bookmark` | Simpan bookmark                                           |
| DELETE | `/v1/discussions/:id/bookmark` | Hapus bookmark                                            |
| POST   | `/v1/reports`                  | Laporkan konten                                           |
| GET    | `/v1/me`                       | Profil anggota sendiri                                    |
| PATCH  | `/v1/me`                       | Perbarui profil sendiri                                   |

## 4. Moderator endpoints

| Method | Endpoint                         | Keterangan              |
| ------ | -------------------------------- | ----------------------- |
| GET    | `/v1/moderation/reports`         | Antrean laporan         |
| PATCH  | `/v1/moderation/reports/:id`     | Update status laporan   |
| POST   | `/v1/moderation/actions`         | Catat tindakan moderasi |
| PATCH  | `/v1/moderation/discussions/:id` | Lock/hide/restore       |
| PATCH  | `/v1/moderation/replies/:id`     | Hide/restore            |

Semua endpoint moderator wajib memeriksa role di server. Jangan percaya
role yang dikirim browser.

## 5. Pagination

Gunakan cursor pagination untuk daftar yang dapat berkembang:

`GET /v1/discussions?limit=20&cursor=...`

Aturan: - Default limit 20. - Maksimum limit 50. - Cursor opaque dan
tervalidasi. - Urutan stabil menggunakan `published_at` dan `id`. -
Kembalikan `nextCursor` jika ada halaman berikutnya.

## 6. Search

`GET /v1/search?q=postgres&category=backend&tag=database&limit=20`

Aturan: - Panjang query minimum dan maksimum. - Escape atau
parameterisasi query. - Rate limit pencarian. - Search hanya konten
published. - Jangan membocorkan draft melalui autocomplete.

## 7. Authentication

Gunakan access token Supabase. Hono memvalidasi token menggunakan
mekanisme verifikasi yang didukung Supabase. Periksa issuer, audience,
expiry, dan signature sesuai konfigurasi.

Jangan hanya decode JWT tanpa verifikasi signature.

## 8. Idempotency dan konflik

- Vote memakai upsert/unique constraint agar request berulang tidak
  menggandakan vote.
- Bookmark memakai unique constraint.
- Update konten dapat menggunakan `updated_at` atau version untuk
  mendeteksi konflik.
- Buat request write aman terhadap retry bila memungkinkan.

## 9. HTTP status

- `200`: sukses.
- `201`: resource dibuat.
- `204`: sukses tanpa body.
- `400`: request malformed.
- `401`: belum terautentikasi.
- `403`: tidak punya izin.
- `404`: resource tidak ditemukan atau tidak boleh diungkap.
- `409`: konflik.
- `422`: validasi semantik gagal.
- `429`: rate limit.
- `500`: kesalahan internal.

## 10. API versioning

Pertahankan prefix `/v1`. Perubahan breaking memerlukan versi baru atau
strategi deprecation yang jelas.
