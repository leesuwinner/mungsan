-- Run with the auth deletion transaction: either all removal succeeds or none does.
-- Only auth.users DELETE triggers this function; it is not an RPC endpoint.
begin;
create schema if not exists private;
alter table public.walk_notices alter column meetup_id drop not null;

create or replace function private.cleanup_account_community()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.admin_users where user_id=old.id and active) then
  raise exception 'ADMIN_HANDOVER';
 end if;
 -- Match the command function's meetup lock before modifying applications.
 perform 1 from public.walk_meetups m
 where m.host_id=old.id or exists(select 1 from public.walk_applications a where a.meetup_id=m.id and a.user_id=old.id)
 order by m.id for update;

 -- No name, old title or private contact link is retained in cancellation notices.
 insert into public.walk_notices(user_id,meetup_id,title,body)
 select a.user_id,null,'신청한 산책 모임이 취소됐어요','모집자가 탈퇴하여 예정된 산책 모임과 참여 신청이 삭제되었습니다. 해당 약속에 참여하지 않도록 확인해 주세요.'
 from public.walk_applications a join public.walk_meetups m on m.id=a.meetup_id
 where m.host_id=old.id and a.user_id<>old.id and a.status in ('pending','approved')
 and m.starts_at>now() and not m.cancelled and m.deleted_at is null;

 insert into public.walk_notices(user_id,meetup_id,title,body)
 select m.host_id,m.id,'참여 신청이 취소됐어요','신청자가 탈퇴하여 참여 신청이 삭제되었습니다. 현재 참여 인원을 확인해 주세요.'
 from public.walk_applications a join public.walk_meetups m on m.id=a.meetup_id
 where a.user_id=old.id and m.host_id<>old.id and a.status in ('pending','approved')
 and m.starts_at>now() and not m.cancelled and m.deleted_at is null;

 delete from public.walk_notices n where n.user_id=old.id or n.meetup_id in(select id from public.walk_meetups where host_id=old.id);
 delete from public.walk_audit a where a.actor_id=old.id or a.meetup_id in(select id from public.walk_meetups where host_id=old.id);
 delete from public.walk_reports r where r.reporter_id=old.id or r.meetup_id in(select id from public.walk_meetups where host_id=old.id);
 update public.walk_reports set actor_id=null where actor_id=old.id;
 delete from public.walk_applications a where a.user_id=old.id or a.meetup_id in(select id from public.walk_meetups where host_id=old.id);
 delete from public.walk_meetups where host_id=old.id;
 return old;
end $$;
revoke all on function private.cleanup_account_community() from public,anon,authenticated,service_role;
create trigger mungsan_account_community_cleanup before delete on auth.users
 for each row execute function private.cleanup_account_community();
commit;
