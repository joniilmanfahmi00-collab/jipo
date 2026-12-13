-- ---------------------------------------------------------------------------
-- JIPO Forum - initial schema
-- Sumber kebenaran desain: docs/DATA_MODEL.md
-- Catatan: migration ini BELUM dijalankan ke database mana pun.
-- ---------------------------------------------------------------------------

create extension if not exists pg_trgm;

-- Enums ----------------------------------------------------------------------

create type public.member_role as enum ('member', 'moderator', 'admin');
create type public.discussion_status as enum ('draft', 'published', 'locked', 'hidden');
create type public.reply_status as enum ('visible', 'hidden');
create type public.report_status as enum ('open', 'reviewing', 'resolved', 'rejected');

-- updated_at helper ----------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- profiles -------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  display_name text not null,
  bio text,
  avatar_path text,
  website_url text,
  github_url text,
  role public.member_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9](?:[a-z0-9_-]{1,28}[a-z0-9])?$'),
  constraint profiles_display_name_length check (char_length(display_name) between 1 and 60),
  constraint profiles_bio_length check (bio is null or char_length(bio) <= 500),
  constraint profiles_website_url_length check (website_url is null or char_length(website_url) <= 300),
  constraint profiles_github_url_length check (github_url is null or char_length(github_url) <= 300)
);

comment on table public.profiles is
  'Profil publik anggota. Email TIDAK disimpan di sini - dikelola Supabase Auth (auth.users).';

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- categories -----------------------------------------------------------------

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create trigger categories_set_updated_at
before update on public.categories
for each row execute function public.set_updated_at();

-- tags -----------------------------------------------------------------------

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  constraint tags_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

-- discussions ----------------------------------------------------------------

create table public.discussions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid not null references public.categories (id),
  title text not null,
  slug text not null unique,
  body text not null,
  status public.discussion_status not null default 'draft',
  view_count integer not null default 0,
  accepted_reply_id uuid,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint discussions_title_length check (char_length(title) between 12 and 180),
  constraint discussions_body_length check (char_length(body) between 20 and 60000),
  constraint discussions_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint discussions_view_count_nonnegative check (view_count >= 0),
  constraint discussions_published_at_required check (
    status = 'draft' or published_at is not null
  )
);

create index discussions_status_published_idx
  on public.discussions (status, published_at desc);
create index discussions_category_status_idx
  on public.discussions (category_id, status, published_at desc);
create index discussions_author_created_idx
  on public.discussions (author_id, created_at desc);

create trigger discussions_set_updated_at
before update on public.discussions
for each row execute function public.set_updated_at();

-- discussion_tags ------------------------------------------------------------

create table public.discussion_tags (
  discussion_id uuid not null references public.discussions (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (discussion_id, tag_id)
);

create index discussion_tags_tag_idx on public.discussion_tags (tag_id, discussion_id);

-- replies --------------------------------------------------------------------

create table public.replies (
  id uuid primary key default gen_random_uuid(),
  discussion_id uuid not null references public.discussions (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  parent_reply_id uuid references public.replies (id) on delete set null,
  body text not null,
  status public.reply_status not null default 'visible',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint replies_body_length check (char_length(body) between 2 and 30000)
);

create index replies_discussion_created_idx on public.replies (discussion_id, created_at asc);

create trigger replies_set_updated_at
before update on public.replies
for each row execute function public.set_updated_at();

alter table public.discussions
  add constraint discussions_accepted_reply_fk
  foreign key (accepted_reply_id) references public.replies (id) on delete set null;

-- Accepted reply harus milik diskusi yang sama.
create or replace function public.validate_accepted_reply()
returns trigger
language plpgsql
as $$
declare
  reply_discussion_id uuid;
begin
  if new.accepted_reply_id is null then
    return new;
  end if;

  select discussion_id into reply_discussion_id
  from public.replies
  where id = new.accepted_reply_id;

  if reply_discussion_id is distinct from new.id then
    raise exception 'accepted_reply_id harus berasal dari diskusi yang sama';
  end if;

  return new;
end;
$$;

create trigger discussions_validate_accepted_reply
before update of accepted_reply_id on public.discussions
for each row execute function public.validate_accepted_reply();

-- votes ----------------------------------------------------------------------
-- Dipisah per target agar foreign key dapat ditegakkan (lihat DATA_MODEL §1).

create table public.discussion_votes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  discussion_id uuid not null references public.discussions (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, discussion_id)
);

create table public.reply_votes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  reply_id uuid not null references public.replies (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, reply_id)
);

-- bookmarks ------------------------------------------------------------------

create table public.bookmarks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  discussion_id uuid not null references public.discussions (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, discussion_id)
);

-- reports --------------------------------------------------------------------

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null,
  target_id uuid not null,
  reason_code text not null,
  details text,
  status public.report_status not null default 'open',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint reports_target_type_check check (target_type in ('discussion', 'reply')),
  constraint reports_reason_code_check check (
    reason_code in ('spam', 'harassment', 'personal_info', 'harmful', 'copyright', 'misleading', 'other')
  ),
  constraint reports_details_length check (details is null or char_length(details) <= 1000)
);

create index reports_status_created_idx on public.reports (status, created_at asc);
create index reports_reporter_created_idx on public.reports (reporter_id, created_at desc);

-- moderation_actions ---------------------------------------------------------

create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  moderator_id uuid not null references public.profiles (id) on delete set null,
  target_type text not null,
  target_id uuid not null,
  action_type text not null,
  reason text not null,
  created_at timestamptz not null default now(),
  constraint moderation_actions_target_type_check check (target_type in ('discussion', 'reply', 'profile', 'report')),
  constraint moderation_actions_reason_length check (char_length(reason) between 3 and 1000)
);

create index moderation_actions_target_idx on public.moderation_actions (target_type, target_id);
create index moderation_actions_created_idx on public.moderation_actions (created_at desc);

-- reputation_events ----------------------------------------------------------

create table public.reputation_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_type text not null,
  points_delta integer not null,
  source_type text,
  source_id uuid,
  created_at timestamptz not null default now()
);

create index reputation_events_user_idx on public.reputation_events (user_id, created_at desc);

-- Full-text search -----------------------------------------------------------
-- Konfigurasi 'simple' dipilih dulu; evaluasi bahasa Indonesia sebelum produksi.

alter table public.discussions
  add column search_vector tsvector
  generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(body, '')), 'B')
  ) stored;

create index discussions_search_idx on public.discussions using gin (search_vector);
