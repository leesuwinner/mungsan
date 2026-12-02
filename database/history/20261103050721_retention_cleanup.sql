begin;
create schema if not exists private;
create function private.cleanup_mungsan_retention(p_dry_run boolean default true)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; r uuid; k text; users_n int:=0; reports_n int:=0; buckets_n int:=0;
begin
 if not pg_catalog.pg_try_advisory_xact_lock(72301926) then
  return jsonb_build_object('skipped','already_running');
 end if;
 -- Lock each candidate so confirmation/login cannot race the condition check.
 -- Auth, storage and application activity all exclude an account from cleanup.
 for u in
  select a.id from auth.users a
  where a.email is not null and a.created_at < now()-interval '7 days'
   and a.email_confirmed_at is null and a.phone_confirmed_at is null and a.last_sign_in_at is null
   and not exists(select 1 from auth.identities i where i.user_id=a.id and i.provider<>'email')
   and not exists(select 1 from auth.sessions s where s.user_id=a.id)
   and not exists(select 1 from public.admin_users m where m.user_id=a.id)
   and not exists(select 1 from public.member_consents c where c.user_id=a.id)
   and not exists(select 1 from public.posts p where p.author_id=a.id or p.moderated_by=a.id)
   and not exists(select 1 from public.post_reports p where p.reporter_id=a.id)
   and not exists(select 1 from public.place_reports p where p.reviewed_by=a.id)
   and not exists(select 1 from storage.objects o where o.owner_id=a.id::text or o.owner=a.id)
  order by a.created_at,a.id limit 1000 for update of a skip locked
 loop
  users_n:=users_n+1;
  if not p_dry_run then delete from auth.users where id=u; end if;
 end loop;
 for r in
  select id from public.place_reports
  where (status='pending' and created_at < now()-interval '90 days')
   or (status in ('approved','rejected') and reviewed_at < now()-interval '30 days')
  order by created_at,id limit 1000 for update skip locked
 loop
  reports_n:=reports_n+1;
  if not p_dry_run then delete from public.place_reports where id=r; end if;
 end loop;
 for k in select key from public.request_buckets
  where expires_at < now()-interval '24 hours' order by expires_at,key limit 10000 for update skip locked
 loop
  buckets_n:=buckets_n+1;
  if not p_dry_run then delete from public.request_buckets where key=k; end if;
 end loop;
 return jsonb_build_object('dry_run',p_dry_run,'unconfirmed_unused_accounts',users_n,'place_report_originals',reports_n,'expired_rate_buckets',buckets_n);
end; $$;
revoke all on function private.cleanup_mungsan_retention(boolean) from public,anon,authenticated,service_role;
comment on function private.cleanup_mungsan_retention(boolean) is 'Owner-only daily retention; approved 2026-11-03. Default dry run; no member or published place deletion.';
commit;
