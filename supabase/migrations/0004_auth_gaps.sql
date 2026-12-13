-- ---------------------------------------------------------------------------
-- JIPO Forum - RLS gap fixes untuk migrasi Supabase Auth (M2-penuh).
--
-- 1. Author boleh menghapus diskusi miliknya (draft maupun published).
--    Hono tetap memeriksa ownership; penghapusan konten berstatus dilaporkan
--    sebaiknya lewat moderasi (hide) agar audit trail utuh.
-- 2. Dedupe reputation events per (user, event, source).
-- 3. SECURITY DEFINER helpers agar backend (pakai user JWT) bisa:
--    - award_reputation: mencatat poin tanpa perlu service role key.
--    - member_directory_stats: agregat publik untuk direktori anggota.
-- ---------------------------------------------------------------------------

drop policy if exists "discussions author delete draft" on public.discussions;
drop policy if exists "discussions author delete own" on public.discussions;

create policy "discussions author delete own"
  on public.discussions for delete
  using (author_id = auth.uid() or public.is_admin());

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'reputation_events_dedupe') then
    alter table public.reputation_events
      add constraint reputation_events_dedupe unique (user_id, event_type, source_id);
  end if;
end
$$;

create or replace function public.award_reputation(
  p_user_id uuid,
  p_event_type text,
  p_points integer,
  p_source_type text,
  p_source_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.reputation_events (user_id, event_type, points_delta, source_type, source_id)
  values (p_user_id, p_event_type, p_points, p_source_type, p_source_id)
  on conflict on constraint reputation_events_dedupe do nothing;
end;
$$;

grant execute on function public.award_reputation(uuid, text, integer, text, uuid)
  to authenticated;

-- Agregat publik untuk vote & reputasi (anon tidak boleh membaca baris
-- vote/reputasi milik orang lain; fungsi SECURITY DEFINER ini hanya
-- mengembalikan angka agregat).
create or replace function public.vote_counts(p_discussion_ids uuid[], p_reply_ids uuid[])
returns table (target_id uuid, vote_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select d.id as target_id, count(v.discussion_id)::bigint as vote_count
    from unnest(p_discussion_ids) as d(id)
    left join public.discussion_votes v on v.discussion_id = d.id
    group by d.id
  union all
  select r.id as target_id, count(v.reply_id)::bigint as vote_count
    from unnest(p_reply_ids) as r(id)
    left join public.reply_votes v on v.reply_id = r.id
    group by r.id;
$$;

grant execute on function public.vote_counts(uuid[], uuid[]) to anon, authenticated;

create or replace function public.reputation_of(p_user_id uuid)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(points_delta), 0)::bigint
  from public.reputation_events
  where user_id = p_user_id;
$$;

grant execute on function public.reputation_of(uuid) to anon, authenticated;

create or replace function public.member_directory_stats()
returns table (
  username text,
  display_name text,
  role public.member_role,
  reputation bigint,
  discussion_count bigint,
  reply_count bigint,
  joined_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.username,
    p.display_name,
    p.role,
    coalesce(
      (select sum(e.points_delta) from public.reputation_events e where e.user_id = p.id),
      0
    ),
    (select count(*)
      from public.discussions d
      where d.author_id = p.id and d.status <> 'draft'),
    (select count(*)
      from public.replies r
      where r.author_id = p.id and r.status = 'visible'),
    p.created_at
  from public.profiles p
  order by 4 desc, p.username asc;
$$;

grant execute on function public.member_directory_stats() to anon, authenticated;
