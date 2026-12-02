begin;
create table public.member_consents(
 user_id uuid not null references auth.users(id) on delete cascade,
 version text not null,
 terms boolean not null check(terms), privacy boolean not null check(privacy), age14 boolean not null check(age14),
 source text not null check(source in ('email','google','onboarding')),
 accepted_at timestamptz not null default now(),
 primary key(user_id,version)
);
alter table public.member_consents enable row level security;
revoke all on public.member_consents from public,anon,authenticated;
grant select,insert on public.member_consents to service_role;
-- Auth user deletion is a single transaction; dependent personal content follows it.
alter table public.posts drop constraint posts_author_id_fkey,
 add constraint posts_author_id_fkey foreign key(author_id) references auth.users(id) on delete cascade;
alter table public.post_reports drop constraint post_reports_post_id_fkey,
 add constraint post_reports_post_id_fkey foreign key(post_id) references public.posts(id) on delete cascade;
alter table public.post_reports drop constraint post_reports_reporter_id_fkey,
 add constraint post_reports_reporter_id_fkey foreign key(reporter_id) references auth.users(id) on delete cascade;
alter table public.place_reports drop constraint place_reports_reviewed_by_fkey,
 add constraint place_reports_reviewed_by_fkey foreign key(reviewed_by) references auth.users(id) on delete set null;
alter table public.posts drop constraint posts_moderated_by_fkey,
 add constraint posts_moderated_by_fkey foreign key(moderated_by) references auth.users(id) on delete set null;
commit;
