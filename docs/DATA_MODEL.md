# Data Model

Rancangan awal relasional PostgreSQL. Nama kolom dapat disesuaikan saat
migration dibuat.

## 1. Entitas

### profiles

- `id`: UUID, primary key, sama dengan `auth.users.id`.
- `username`: unique, lowercase, URL-safe.
- `display_name`: nama publik.
- `bio`: nullable, panjang dibatasi.
- `avatar_path`: nullable.
- `website_url`: nullable.
- `github_url`: nullable.
- `role`: member, moderator, admin.
- `created_at`, `updated_at`.

Jangan menyimpan email publik di profil. Email dikelola Supabase Auth.

### categories

- `id`: UUID.
- `slug`: unique.
- `name`.
- `description`.
- `position`.
- `is_active`.
- `created_at`, `updated_at`.

### tags

- `id`: UUID.
- `slug`: unique.
- `name`.
- `description`: nullable.
- `created_at`.

### discussions

- `id`: UUID.
- `author_id`: FK profiles.
- `category_id`: FK categories.
- `title`: batas panjang, misalnya 12-180 karakter.
- `slug`: URL-safe.
- `body`: Markdown atau format terstruktur yang dipilih.
- `status`: draft, published, locked, hidden.
- `view_count`: counter terkontrol.
- `accepted_reply_id`: nullable.
- `published_at`: nullable.
- `created_at`, `updated_at`.

Pertimbangkan unique constraint untuk slug dalam scope yang dipilih.
Untuk URL yang stabil, gunakan ID atau slug unik global.

### discussion_tags

- `discussion_id`: FK discussions.
- `tag_id`: FK tags.
- composite primary key.

### replies

- `id`: UUID.
- `discussion_id`: FK discussions.
- `author_id`: FK profiles.
- `parent_reply_id`: nullable, self-reference jika nested reply
  dibutuhkan.
- `body`.
- `status`: visible, hidden.
- `created_at`, `updated_at`.

Batasi kedalaman nesting. Untuk MVP, flat replies dengan quote/reference
sering lebih mudah dibaca dan dimoderasi.

### votes

- `id`: UUID.
- `user_id`: FK profiles.
- `target_type`: discussion atau reply.
- `target_id`: UUID.
- `value`: 1 untuk upvote.
- `created_at`, `updated_at`.

Untuk integritas referensial yang kuat, alternatifnya pisahkan tabel
`discussion_votes` dan `reply_votes`, karena polymorphic FK tidak dapat
ditegakkan langsung oleh PostgreSQL.

### bookmarks

- `user_id`.
- `discussion_id`.
- `created_at`.
- composite primary key.

### reports

- `id`.
- `reporter_id`.
- `target_type`.
- `target_id`.
- `reason_code`.
- `details`: nullable, batas panjang.
- `status`: open, reviewing, resolved, rejected.
- `reviewed_by`: nullable.
- `reviewed_at`: nullable.
- `created_at`.

Untuk target polymorphic, validasi keberadaan target di backend atau
gunakan tabel report terpisah.

### moderation_actions

- `id`.
- `moderator_id`.
- `target_type`.
- `target_id`.
- `action_type`.
- `reason`.
- `created_at`.

### reputation_events

- `id`.
- `user_id`.
- `event_type`.
- `points_delta`.
- `source_type`.
- `source_id`.
- `created_at`.

Reputasi harus berasal dari event yang tervalidasi, bukan angka yang
dapat diubah anggota.

## 2. Relasi utama

```mermaid
erDiagram
    PROFILES ||--o{ DISCUSSIONS : authors
    PROFILES ||--o{ REPLIES : writes
    CATEGORIES ||--o{ DISCUSSIONS : contains
    DISCUSSIONS ||--o{ REPLIES : has
    DISCUSSIONS ||--o{ DISCUSSION_TAGS : tagged
    TAGS ||--o{ DISCUSSION_TAGS : assigned
    PROFILES ||--o{ BOOKMARKS : saves
    DISCUSSIONS ||--o{ BOOKMARKS : saved_by
```

## 3. Indeks yang disarankan

- `profiles(username)` unique.
- `discussions(status, published_at DESC)`.
- `discussions(category_id, status, published_at DESC)`.
- `discussions(author_id, created_at DESC)`.
- `replies(discussion_id, created_at ASC)`.
- `discussion_tags(tag_id, discussion_id)`.
- `reports(status, created_at ASC)`.
- GIN full-text index untuk judul dan isi diskusi setelah konfigurasi
  bahasa diuji.

## 4. Constraints dan validasi

- Username lowercase dan hanya karakter yang diizinkan.
- Title tidak kosong.
- Body memiliki batas minimum/maksimum.
- Tag dibatasi jumlahnya per diskusi.
- Satu anggota hanya punya satu vote per target.
- Satu anggota hanya punya satu bookmark per diskusi.
- Accepted reply harus berasal dari diskusi yang sama.
- Status dan role menggunakan enum atau check constraint.
- Timestamp menggunakan `timestamptz`.

## 5. Soft delete dan audit

Jangan langsung menghapus konten yang sedang dilaporkan. Gunakan status
hidden atau deleted sesuai kebijakan retensi. Simpan audit action untuk
tindakan moderator/admin.

## 6. Catatan migration

- Semua perubahan skema melalui migration yang direview.
- Jangan mengubah database produksi secara manual.
- Seed data kategori dibuat idempotent.
- Uji migration pada database development sebelum deploy.
- Siapkan backup sebelum migration berisiko.
