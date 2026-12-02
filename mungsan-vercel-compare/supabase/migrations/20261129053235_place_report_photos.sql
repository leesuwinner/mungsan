-- Images stay private. Only the server may upload, review or deliver them.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('place-report-photos','place-report-photos',false,800000,array['image/jpeg']);

alter table public.place_reports add column photos_ready boolean not null default true;
create table public.place_report_photos(
 id uuid primary key default gen_random_uuid(),
 report_id uuid references public.place_reports(id) on delete set null,
 place_id uuid references public.places(id) on delete cascade,
 author_id uuid references auth.users(id) on delete cascade,
 slot smallint not null check(slot between 0 and 2),
 object_key text not null unique,
 credit text not null default '익명 제보' check(length(credit) between 1 and 80),
 consent_version text not null check(consent_version='photo-2026-11-29'),
 status text not null default 'pending' check(status in ('pending','approved')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 unique(report_id,slot)
);
create index place_report_photos_place_idx on public.place_report_photos(place_id);
create index place_report_photos_author_idx on public.place_report_photos(author_id);
alter table public.place_report_photos enable row level security;
revoke all on public.place_report_photos from public,anon,authenticated;
grant all on public.place_report_photos to service_role;
alter table public.places add column representative_photo_id uuid references public.place_report_photos(id) on delete set null;
alter table public.places add column photo_hidden boolean not null default false;
alter table public.places add column photo_credit text;
create index places_representative_photo_idx on public.places(representative_photo_id) where representative_photo_id is not null;

create table public.photo_file_cleanup(
 object_key text primary key,
 created_at timestamptz not null default now()
);
alter table public.photo_file_cleanup enable row level security;
revoke all on public.photo_file_cleanup from public,anon,authenticated;
grant all on public.photo_file_cleanup to service_role;

create function private.queue_photo_file_cleanup() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.photo_file_cleanup(object_key) values(old.object_key) on conflict do nothing;
 update public.places set photo_credit=null where representative_photo_id=old.id;
 return old;
end $$;
revoke all on function private.queue_photo_file_cleanup() from public,anon,authenticated,service_role;
create trigger queue_photo_file_cleanup before delete on public.place_report_photos for each row execute function private.queue_photo_file_cleanup();

-- Existing report-retention jobs must not remove a reviewed representative photo.
create function private.cleanup_report_photos() returns trigger language plpgsql security definer set search_path='' as $$
begin
 delete from public.place_report_photos where report_id=old.id and status<>'approved';
 return old;
end $$;
revoke all on function private.cleanup_report_photos() from public,anon,authenticated,service_role;
create trigger cleanup_report_photos before delete on public.place_reports for each row execute function private.cleanup_report_photos();

create function public.set_place_photo(p_actor uuid,p_place uuid,p_mode text,p_photo uuid default null)
returns void language plpgsql security invoker set search_path='' as $$
declare pic public.place_report_photos;
begin
 if not exists(select 1 from public.admin_users where user_id=p_actor and active) then raise exception 'Forbidden' using errcode='42501'; end if;
 perform 1 from public.places where id=p_place for update;
 if not found then raise exception 'Place missing' using errcode='P0002'; end if;
 if p_mode='select' then
  select * into pic from public.place_report_photos where id=p_photo and place_id=p_place for update;
  if not found then raise exception 'Photo does not belong to this place' using errcode='P0002'; end if;
  if pic.report_id is not null and not exists(select 1 from public.place_reports where id=pic.report_id and status='approved' and photos_ready) then raise exception 'Review report first' using errcode='P0002'; end if;
  update public.place_report_photos set status='approved',reviewed_at=now() where id=p_photo;
  update public.places set representative_photo_id=p_photo,photo_hidden=false,photo_credit=pic.credit,updated_at=now() where id=p_place;
 elsif p_mode in ('api','hide') then
  update public.places set representative_photo_id=null,photo_credit=null,photo_hidden=(p_mode='hide'),updated_at=now() where id=p_place;
 else raise exception 'Invalid action';
 end if;
end $$;
revoke all on function public.set_place_photo(uuid,uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.set_place_photo(uuid,uuid,text,uuid) to service_role;

create function public.review_place_report_with_photo(p_id uuid,p_actor uuid,p_action text,p_place jsonb,p_photo uuid default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare pid uuid;
begin
 perform 1 from public.place_reports where id=p_id and status='pending' and photos_ready for update;
 if not found then raise exception 'Report unavailable' using errcode='P0002'; end if;
 if p_photo is not null and not exists(select 1 from public.place_report_photos where id=p_photo and report_id=p_id) then raise exception 'Photo mismatch' using errcode='P0002'; end if;
 pid:=public.review_place_report(p_id,p_actor,p_action,p_place);
 if p_action='approve' then
  update public.place_report_photos set place_id=pid where report_id=p_id;
  if p_photo is not null then perform public.set_place_photo(p_actor,pid,'select',p_photo); end if;
 else
  delete from public.place_report_photos where report_id=p_id;
 end if;
 return pid;
end $$;
revoke all on function public.review_place_report_with_photo(uuid,uuid,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.review_place_report_with_photo(uuid,uuid,text,jsonb,uuid) to service_role;
