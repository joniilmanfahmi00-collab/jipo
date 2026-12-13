-- ---------------------------------------------------------------------------
-- JIPO Forum - Row Level Security & policies
-- Prinsip: public read untuk konten published, member write untuk konten
-- sendiri, moderasi oleh role. RLS adalah defense-in-depth, BUKAN pengganti
-- authorization eksplisit di API (lihat docs/AUTHORIZATION_SECURITY.md).
-- ---------------------------------------------------------------------------

-- Helper role (security definer agar tidak rekursif terhadap RLS profiles).
create or replace function public.current_member_role()
returns public.member_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_member_role() in ('moderator', 'admin'), false);
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_member_role() = 'admin', false);
$$;

revoke execute on function public.current_member_role() from anon;
revoke execute on function public.is_moderator() from anon;
revoke execute on function public.is_admin() from anon;

-- Aktifkan RLS di semua tabel ------------------------------------------------

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.discussions enable row level security;
alter table public.discussion_tags enable row level security;
alter table public.replies enable row level security;
alter table public.discussion_votes enable row level security;
alter table public.reply_votes enable row level security;
alter table public.bookmarks enable row level security;
alter table public.reports enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.reputation_events enable row level security;

-- profiles -------------------------------------------------------------------

create policy "profiles public read"
  on public.profiles for select
  using (true);

create policy "profiles insert own"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "profiles update own"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.current_member_role());

create policy "profiles admin update"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- categories -----------------------------------------------------------------

create policy "categories public read active"
  on public.categories for select
  using (is_active or public.is_moderator());

create policy "categories admin write"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- tags ------------------------------------------------------------------------

create policy "tags public read"
  on public.tags for select
  using (true);

create policy "tags admin write"
  on public.tags for all
  using (public.is_admin())
  with check (public.is_admin());

-- discussions -----------------------------------------------------------------

create policy "discussions public read published"
  on public.discussions for select
  using (
    status in ('published', 'locked')
    or author_id = auth.uid()
    or public.is_moderator()
  );

create policy "discussions member insert own"
  on public.discussions for insert
  with check (
    author_id = auth.uid()
    and status in ('draft', 'published')
  );

create policy "discussions author update own"
  on public.discussions for update
  using (author_id = auth.uid() and status in ('draft', 'published'))
  with check (author_id = auth.uid() and status in ('draft', 'published'));

create policy "discussions moderator update"
  on public.discussions for update
  using (public.is_moderator())
  with check (public.is_moderator());

create policy "discussions author delete draft"
  on public.discussions for delete
  using ((author_id = auth.uid() and status = 'draft') or public.is_admin());

-- discussion_tags --------------------------------------------------------------

create policy "discussion_tags read visible discussion"
  on public.discussion_tags for select
  using (exists (select 1 from public.discussions d where d.id = discussion_id));

create policy "discussion_tags author write"
  on public.discussion_tags for insert
  with check (
    exists (
      select 1 from public.discussions d
      where d.id = discussion_id and d.author_id = auth.uid()
    )
    or public.is_moderator()
  );

create policy "discussion_tags author delete"
  on public.discussion_tags for delete
  using (
    exists (
      select 1 from public.discussions d
      where d.id = discussion_id and d.author_id = auth.uid()
    )
    or public.is_moderator()
  );

-- replies ---------------------------------------------------------------------

create policy "replies read visible"
  on public.replies for select
  using (
    (status = 'visible' and exists (select 1 from public.discussions d where d.id = discussion_id))
    or author_id = auth.uid()
    or public.is_moderator()
  );

create policy "replies member insert own"
  on public.replies for insert
  with check (
    author_id = auth.uid()
    and status = 'visible'
    and exists (
      select 1 from public.discussions d
      where d.id = discussion_id and d.status = 'published'
    )
  );

create policy "replies author update own"
  on public.replies for update
  using (author_id = auth.uid() or public.is_moderator())
  with check (author_id = auth.uid() or public.is_moderator());

create policy "replies author delete own"
  on public.replies for delete
  using (author_id = auth.uid() or public.is_admin());

-- votes & bookmarks -----------------------------------------------------------

create policy "discussion_votes own"
  on public.discussion_votes for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "reply_votes own"
  on public.reply_votes for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "bookmarks own"
  on public.bookmarks for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- reports ---------------------------------------------------------------------

create policy "reports member insert"
  on public.reports for insert
  with check (reporter_id = auth.uid());

create policy "reports read own or moderator"
  on public.reports for select
  using (reporter_id = auth.uid() or public.is_moderator());

create policy "reports moderator update"
  on public.reports for update
  using (public.is_moderator())
  with check (public.is_moderator());

-- moderation_actions ----------------------------------------------------------

create policy "moderation_actions moderator read"
  on public.moderation_actions for select
  using (public.is_moderator());

create policy "moderation_actions moderator insert"
  on public.moderation_actions for insert
  with check (public.is_moderator() and moderator_id = auth.uid());

-- reputation_events -----------------------------------------------------------
-- Insert hanya lewat backend/service role (tidak ada policy insert).

create policy "reputation_events read own or moderator"
  on public.reputation_events for select
  using (user_id = auth.uid() or public.is_moderator());

-- Profil otomatis saat user auth dibuat ----------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    lower(coalesce(new.raw_user_meta_data ->> 'username', 'user-' || substr(new.id::text, 1, 8))),
    coalesce(new.raw_user_meta_data ->> 'display_name', 'Anggota Baru')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
