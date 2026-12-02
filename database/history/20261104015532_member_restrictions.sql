begin;
create table public.member_restrictions(
 user_id uuid primary key references auth.users(id) on delete cascade,
 suspended boolean not null,
 reason text not null check(char_length(btrim(reason)) between 5 and 500),
 updated_by uuid references auth.users(id) on delete set null,
 updated_at timestamptz not null default now()
);
create table public.member_restriction_events(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 actor_id uuid references auth.users(id) on delete set null,
 suspended boolean not null,
 reason text not null check(char_length(btrim(reason)) between 5 and 500),
 created_at timestamptz not null default now()
);
create index member_restriction_events_user_idx on public.member_restriction_events(user_id,created_at desc);
alter table public.member_restrictions enable row level security;
alter table public.member_restriction_events enable row level security;
revoke all on public.member_restrictions,public.member_restriction_events from public,anon,authenticated,service_role;
grant select,insert,update on public.member_restrictions to service_role;
grant select,insert on public.member_restriction_events to service_role;

create function public.set_member_restriction(p_actor uuid,p_user uuid,p_suspended boolean,p_expected boolean,p_reason text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare current_state boolean;
begin
 if p_actor is null or p_user is null or p_actor=p_user then raise exception 'PROTECTED_MEMBER'; end if;
 if p_suspended is null or p_expected is null or p_reason is null or char_length(btrim(p_reason)) not between 5 and 500 then raise exception 'INVALID_RESTRICTION'; end if;
 perform 1 from public.admin_users where user_id=p_actor and active for share;
 if not found then raise exception 'ADMIN_REQUIRED'; end if;
 -- Serialize moderation with writes from this member, including existing sessions.
 perform 1 from public.profiles where user_id=p_user for update;
 if not found then raise exception 'MEMBER_NOT_FOUND'; end if;
 if exists(select 1 from public.admin_users where user_id=p_user and active) then raise exception 'PROTECTED_MEMBER'; end if;
 select suspended into current_state from public.member_restrictions where user_id=p_user;
 current_state:=coalesce(current_state,false);
 if current_state<>p_expected or current_state=p_suspended then raise exception 'RESTRICTION_CONFLICT'; end if;
 insert into public.member_restrictions(user_id,suspended,reason,updated_by)
 values(p_user,p_suspended,btrim(p_reason),p_actor)
 on conflict(user_id) do update set suspended=excluded.suspended,reason=excluded.reason,updated_by=excluded.updated_by,updated_at=now();
 insert into public.member_restriction_events(user_id,actor_id,suspended,reason) values(p_user,p_actor,p_suspended,btrim(p_reason));
 return p_suspended;
end;$$;
revoke all on function public.set_member_restriction(uuid,uuid,boolean,boolean,text) from public,anon,authenticated;
grant execute on function public.set_member_restriction(uuid,uuid,boolean,boolean,text) to service_role;

create schema if not exists private;
create function private.guard_member_write() returns trigger language plpgsql security invoker set search_path='' as $$
declare member_id uuid;
begin
 if tg_table_name='posts' then member_id:=new.author_id; else member_id:=new.reporter_id; end if;
 perform 1 from public.profiles where user_id=member_id for update;
 if exists(select 1 from public.member_restrictions where user_id=member_id and suspended) then
   raise exception 'MEMBER_SUSPENDED' using errcode='P0001';
 end if;
 return new;
end;$$;
revoke all on function private.guard_member_write() from public,anon,authenticated;
create trigger guard_posts_member_write before insert on public.posts for each row execute function private.guard_member_write();
create trigger guard_reports_member_write before insert on public.post_reports for each row execute function private.guard_member_write();
commit;
