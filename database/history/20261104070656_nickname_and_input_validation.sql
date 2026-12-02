begin;
alter table public.profiles add column nickname_set boolean not null default false;
alter table public.profiles add constraint nickname_format check(not nickname_set or (
 display_name ~ '^[가-힣A-Za-z0-9_]{2,16}$' and lower(display_name) not in ('관리자','운영자','멍산책','admin','administrator','moderator','null','undefined') and display_name !~ '^익명[0-9]*$'));
create unique index profiles_nickname_unique on public.profiles(lower(display_name)) where nickname_set;
create function public.nickname_available(p_name text) returns boolean language sql stable security invoker set search_path='' as $$
 select not exists(select 1 from public.profiles where nickname_set and lower(display_name)=lower(p_name));
$$;
create function public.set_initial_nickname(p_user uuid,p_name text) returns void language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.profiles where user_id=p_user and not nickname_set for update;
 if not found then raise exception 'NICKNAME_ALREADY_SET'; end if;
 update public.profiles set display_name=p_name,nickname_set=true where user_id=p_user;
end;
$$;
revoke all on function public.nickname_available(text),public.set_initial_nickname(uuid,text) from public,anon,authenticated;
grant execute on function public.nickname_available(text),public.set_initial_nickname(uuid,text) to service_role;
alter table public.beta_feedback add column author_id uuid references public.profiles(user_id) on delete cascade;
alter table public.beta_feedback add column guest_number bigint generated always as identity;
grant usage on sequence public.beta_feedback_guest_number_seq to service_role;
create or replace function private.clean_required_text(t text) returns text language sql immutable security invoker set search_path='' as $$
 select btrim(regexp_replace(replace(translate(t,U&'\200B\200C\200D\2060\FEFF',''),U&'\00A0',' '),'[[:space:]]+',' ','g'));
$$;
revoke all on function private.clean_required_text(text) from public,anon,authenticated;
grant execute on function private.clean_required_text(text) to service_role;
alter table public.posts add constraint posts_nonblank check(char_length(private.clean_required_text(title))>=1 and char_length(private.clean_required_text(body))>=10) not valid;
alter table public.place_reports add constraint reports_nonblank check(char_length(private.clean_required_text(body))>=10 and (type<>'new' or (suggested_name is not null and suggested_location is not null and char_length(private.clean_required_text(suggested_name))>=1 and char_length(private.clean_required_text(suggested_location))>=1))) not valid;
alter table public.post_reports add constraint post_reports_nonblank check(char_length(private.clean_required_text(reason))>=5) not valid;
alter table public.places add constraint places_nonblank check(char_length(private.clean_required_text(name))>=1 and (status<>'published' or char_length(private.clean_required_text(address))>=1)) not valid;
alter table public.beta_feedback add constraint feedback_nonblank check(char_length(private.clean_required_text(body))>=10) not valid;
alter table public.member_restrictions add constraint restrictions_nonblank check(char_length(private.clean_required_text(reason))>=5) not valid;
alter table public.member_restriction_events add constraint restriction_events_nonblank check(char_length(private.clean_required_text(reason))>=5) not valid;
commit;
