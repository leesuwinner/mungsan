-- Expand only the development app's existing RLS-protected tables.
alter table public.places drop constraint places_category_check;
alter table public.places add constraint places_category_check check(category in ('park','trail','restaurant','cafe'));
alter table public.places
 add column admission_area text not null default 'unknown' check(admission_area in ('unknown','indoor','outdoor','conditional','unavailable')),
 add column admission_basis text not null default 'unknown' check(admission_basis in ('unknown','public_api','user_report','venue')),
 add column admission_checked_at timestamptz,
 add column admission_weight text,
 add column admission_breed text,
 add column admission_count text,
 add column admission_equipment text,
 add constraint admission_evidence_date check(admission_basis='unknown' or admission_checked_at is not null);
alter table public.place_reports add column suggested_category text not null default 'park' check(suggested_category in ('park','trail','restaurant','cafe'));
create or replace function public.review_place_report(p_id uuid,p_actor uuid,p_action text,p_place jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.place_reports; pid uuid;
begin
 if not exists(select 1 from public.admin_users where user_id=p_actor and active) then raise exception 'Forbidden' using errcode='42501'; end if;
 select * into r from public.place_reports where id=p_id and status='pending' for update;
 if not found then raise exception 'Already reviewed' using errcode='P0002'; end if;
 if p_action='approve' then
   if p_place is null then raise exception 'Place required'; end if;
   if p_place->>'status' is null or p_place->>'status' not in ('pending','published','archived') then raise exception 'Valid place status required'; end if;
   if r.type='new' then
     insert into public.places(name,address,latitude,longitude,category,shade,grass,slope,surface,facilities,pet_policy,source_type,source_url,source_external_id,source_checked_at,field_verified_at,status,admission_area,admission_basis,admission_checked_at,admission_weight,admission_breed,admission_count,admission_equipment)
     select x.name,x.address,x.latitude,x.longitude,x.category,x.shade,x.grass,x.slope,x.surface,x.facilities,x.pet_policy,x.source_type,x.source_url,x.source_external_id,x.source_checked_at,x.field_verified_at,x.status,coalesce(x.admission_area,'unknown'),coalesce(x.admission_basis,'unknown'),x.admission_checked_at,x.admission_weight,x.admission_breed,x.admission_count,x.admission_equipment
     from jsonb_populate_record(null::public.places,p_place) x returning id into pid;
   else
     pid:=r.place_id;
     update public.places p set name=x.name,address=x.address,latitude=x.latitude,longitude=x.longitude,category=x.category,
       shade=x.shade,grass=x.grass,slope=x.slope,surface=x.surface,facilities=x.facilities,pet_policy=x.pet_policy,
       source_type=x.source_type,source_url=x.source_url,source_external_id=x.source_external_id,
       source_checked_at=x.source_checked_at,field_verified_at=x.field_verified_at,status=x.status,admission_area=coalesce(x.admission_area,'unknown'),admission_basis=coalesce(x.admission_basis,'unknown'),admission_checked_at=x.admission_checked_at,admission_weight=x.admission_weight,admission_breed=x.admission_breed,admission_count=x.admission_count,admission_equipment=x.admission_equipment,updated_at=now()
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


