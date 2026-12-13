-- ---------------------------------------------------------------------------
-- JIPO Forum - Table privileges (GRANT) untuk role anon & authenticated.
--
-- RLS mengatur BARIS mana yang boleh diakses, tetapi role tetap butuh hak
-- akses TINGKAT TABEL. Tanpa GRANT, PostgREST mengembalikan 42501
-- (permission denied) walau policy-nya permisif.
--
-- Prinsip: anon hanya SELECT pada tabel konten publik; authenticated
-- mendapat DML penuh tetapi TETAP dibatasi policy RLS per baris.
-- ---------------------------------------------------------------------------

-- Konten publik yang boleh dibaca anonim.
grant select on public.categories to anon;
grant select on public.tags to anon;
grant select on public.discussions to anon;
grant select on public.discussion_tags to anon;
grant select on public.replies to anon;
grant select on public.profiles to anon;

-- Anggota login: DML penuh, RLS yang membatasi per baris/role.
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.tags to authenticated;
grant select, insert, update, delete on public.discussions to authenticated;
grant select, insert, update, delete on public.discussion_tags to authenticated;
grant select, insert, update, delete on public.replies to authenticated;
grant select, insert, update, delete on public.discussion_votes to authenticated;
grant select, insert, update, delete on public.reply_votes to authenticated;
grant select, insert, update, delete on public.bookmarks to authenticated;
grant select, insert, update, delete on public.reports to authenticated;
grant select, insert, update, delete on public.moderation_actions to authenticated;
grant select, insert, update, delete on public.reputation_events to authenticated;

-- Tabel baru di masa depan otomatis mendapat hak yang sama.
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
