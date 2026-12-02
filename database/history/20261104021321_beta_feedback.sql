begin;
create table public.beta_feedback (
 id uuid primary key default gen_random_uuid(),
 category text not null check(category in ('bug','idea','review','other')),
 body text not null check(char_length(btrim(body)) between 10 and 2000),
 status text not null default 'new' check(status in ('new','reviewing','done')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null
);
create index beta_feedback_status_created on public.beta_feedback(status,created_at desc,id);
alter table public.beta_feedback enable row level security;
revoke all on public.beta_feedback from public,anon,authenticated,service_role;
grant select,insert,update on public.beta_feedback to service_role;
commit;
