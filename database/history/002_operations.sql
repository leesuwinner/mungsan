begin;
-- RPCs are server-only. Browser roles have read-only RLS access.
create table public.request_buckets(key text primary key, hits integer not null, expires_at timestamptz not null);
alter table public.request_buckets enable row level security;
revoke all on public.request_buckets from public,anon,authenticated;
grant all on public.request_buckets to service_role;
grant all on public.places,public.profiles,public.posts,public.place_reports,public.post_reports,public.admin_users to service_role;
revoke all on public.places,public.profiles,public.posts,public.place_reports,public.post_reports,public.admin_users from public;
create function public.consume_rate_limit(p_key text,p_limit integer,p_seconds integer) returns boolean
language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if p_limit < 1 or p_seconds < 1 then raise exception 'Invalid limit'; end if;
 insert into public.request_buckets values(p_key,1,now()+make_interval(secs=>p_seconds))
 on conflict(key) do update set hits=case when request_buckets.expires_at<=now() then 1 else request_buckets.hits+1 end,
 expires_at=case when request_buckets.expires_at<=now() then now()+make_interval(secs=>p_seconds) else request_buckets.expires_at end
 returning hits into n;
 return n<=p_limit;
end; $$;
revoke all on function public.consume_rate_limit(text,integer,integer) from public,anon,authenticated;
grant execute on function public.consume_rate_limit(text,integer,integer) to service_role;

create function public.create_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(user_id,display_name) values(new.id,'산책친구 '||substr(replace(gen_random_uuid()::text,'-',''),1,8));
 return new;
end; $$;
revoke all on function public.create_profile() from public,anon,authenticated;
create trigger mungsan_profile after insert on auth.users for each row execute function public.create_profile();
insert into public.profiles(user_id,display_name)
 select id,'산책친구 '||substr(replace(gen_random_uuid()::text,'-',''),1,8) from auth.users on conflict do nothing;

create function public.review_place_report(p_id uuid,p_actor uuid,p_action text,p_place jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.place_reports; pid uuid;
begin
 if not exists(select 1 from public.admin_users where user_id=p_actor and active) then raise exception 'Forbidden' using errcode='42501'; end if;
 select * into r from public.place_reports where id=p_id and status='pending' for update;
 if not found then raise exception 'Already reviewed' using errcode='P0002'; end if;
 if p_action='approve' then
   if p_place is null then raise exception 'Place required'; end if;
   if r.type='new' then
     insert into public.places(name,address,latitude,longitude,category,shade,grass,slope,surface,facilities,pet_policy,source_type,source_url,source_external_id,source_checked_at,field_verified_at,status)
     select x.name,x.address,x.latitude,x.longitude,x.category,x.shade,x.grass,x.slope,x.surface,x.facilities,x.pet_policy,x.source_type,x.source_url,x.source_external_id,x.source_checked_at,x.field_verified_at,'published'
     from jsonb_populate_record(null::public.places,p_place) x returning id into pid;
   else
     pid:=r.place_id;
     update public.places p set name=x.name,address=x.address,latitude=x.latitude,longitude=x.longitude,category=x.category,
       shade=x.shade,grass=x.grass,slope=x.slope,surface=x.surface,facilities=x.facilities,pet_policy=x.pet_policy,
       source_type=x.source_type,source_url=x.source_url,source_external_id=x.source_external_id,
       source_checked_at=x.source_checked_at,field_verified_at=x.field_verified_at,status='published',updated_at=now()
     from jsonb_populate_record(null::public.places,p_place) x where p.id=pid;
     if not found then raise exception 'Place missing'; end if;
   end if;
 elsif p_action<>'reject' then raise exception 'Invalid action';
 end if;
 update public.place_reports set status=case when p_action='approve' then 'approved' else 'rejected' end, reviewed_at=now(),reviewed_by=p_actor where id=p_id;
 return pid;
end; $$;
revoke all on function public.review_place_report(uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.review_place_report(uuid,uuid,text,jsonb) to service_role;

alter table public.posts add column moderation_reason text, add column moderated_by uuid references auth.users(id), add column moderated_at timestamptz;
-- Avoid exposing private moderation metadata through direct public REST queries.
revoke select on public.posts from anon,authenticated;
grant select(id,place_id,author_id,author_name,type,title,body,status,created_at,deleted_at) on public.posts to anon,authenticated;
create function public.moderate_post(p_id uuid,p_actor uuid,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.admin_users where user_id=p_actor and active) then raise exception 'Forbidden' using errcode='42501'; end if;
 if char_length(btrim(p_reason)) not between 5 and 1000 then raise exception 'Reason required'; end if;
 update public.posts set status='hidden',moderation_reason=p_reason,moderated_by=p_actor,moderated_at=now() where id=p_id and status<>'deleted';
 if not found then raise exception 'Post unavailable'; end if;
 update public.post_reports set status='reviewed' where post_id=p_id and status='pending';
end; $$;
revoke all on function public.moderate_post(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.moderate_post(uuid,uuid,text) to service_role;
commit;
