-- 멍산책 v0.2 Supabase/PostgreSQL schema 초안
-- NOTE: 반드시 개발 DB에서 먼저 실행 및 확인. 운영 데이터 초기화 용도가 아님.
-- 권한 설계: anon/authenticated는 승인된 장소/게시글/프로필만 SELECT.
-- 쓰기는 Next.js 서버 Route Handlers에서 인증·관리자 확인 및 검증 후 서버 전용 키로 수행.
-- 서버 전용 키는 절대 client 번들/브라우저에 보내지 마세요.

create extension if not exists pgcrypto;

create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  name text not null check(char_length(name) between 1 and 120),
  address text not null default '',
  latitude double precision not null check(latitude between -90 and 90),
  longitude double precision not null check(longitude between -180 and 180),
  category text not null default 'park' check(category in ('park','trail')),
  shade text, grass text, slope text, surface text,
  facilities text[], pet_policy text,
  source_type text not null default 'manual' check(source_type in ('manual','public_api')),
  source_url text,
  source_external_id text,
  source_checked_at timestamptz,
  field_verified_at timestamptz,
  status text not null default 'pending' check(status in ('pending','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists places_source_external_unique
  on public.places(source_type,source_external_id) where source_external_id is not null;
create index if not exists places_status_idx on public.places(status,category);

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check(char_length(display_name) between 2 and 30),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.place_reports (
  id uuid primary key default gen_random_uuid(),
  type text not null check(type in ('new','correction')),
  place_id uuid references public.places(id),
  suggested_name text,
  suggested_location text,
  body text not null check(char_length(body) between 10 and 1000),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  constraint place_reports_branch_check check(
    (type='new' and place_id is null and nullif(btrim(suggested_name),'') is not null and nullif(btrim(suggested_location),'') is not null)
    or (type='correction' and place_id is not null)
  )
);
create index if not exists place_reports_status_idx on public.place_reports(status,created_at);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id),
  author_id uuid not null references auth.users(id),
  type text not null check(type in ('review','question')),
  author_name text not null default '산책친구', title text not null check(char_length(title) between 1 and 80),
  body text not null check(char_length(body) between 10 and 2000),
  status text not null default 'published' check(status in ('published','hidden','deleted')),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists posts_place_status_idx on public.posts(place_id,status,created_at desc);
create index if not exists posts_author_idx on public.posts(author_id);

create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id),
  reporter_id uuid not null references auth.users(id),
  reason text not null check(char_length(reason) between 5 and 1000),
  status text not null default 'pending' check(status in ('pending','reviewed','dismissed')),
  created_at timestamptz not null default now(),
  unique(post_id,reporter_id)
);
create index if not exists post_reports_status_idx on public.post_reports(status,created_at);

-- RLS defense in depth (create policies only if absent, suitable for new database).
alter table public.places enable row level security;
alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.place_reports enable row level security;
alter table public.posts enable row level security;
alter table public.post_reports enable row level security;

-- Limit direct client data access: reads only and no direct client writes.
revoke all on public.places, public.profiles, public.admin_users, public.place_reports,
  public.posts, public.post_reports from anon, authenticated;
grant select on public.places, public.profiles, public.posts to anon, authenticated;

-- Note: PostgreSQL CREATE POLICY IF NOT EXISTS isn't portable; use conditional DO blocks.
do $$ begin
  if not exists(select 1 from pg_policies where schemaname='public' and tablename='places' and policyname='places_public_select') then
    create policy places_public_select on public.places for select to anon,authenticated using (status='published');
  end if;
  if not exists(select 1 from pg_policies where schemaname='public' and tablename='posts' and policyname='posts_public_select') then
    create policy posts_public_select on public.posts for select to anon,authenticated
    using (status='published' and exists(select 1 from public.places p where p.id=posts.place_id and p.status='published'));
  end if;
  if not exists(select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='profiles_public_select') then
    create policy profiles_public_select on public.profiles for select to anon,authenticated using (true);
  end if;
end $$;

-- Admin assignment: only via Supabase SQL Editor/server-authorized process.
-- Do not create policies for anonymous admin_users/place_reports/post_reports access.
-- No INSERT/UPDATE/DELETE grants for anon/authenticated.
-- With these grants, all app writes must be handled server side with appropriate checks.
-- The server key bypasses RLS: server code MUST enforce correct auth, owner, admin,
-- and publicly visible place checks before it inserts/updates/deletes anything.
