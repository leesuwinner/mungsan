-- Community storage. Browser roles cannot bypass the authenticated application API.
create table public.walk_meetups (
 id uuid primary key default gen_random_uuid(), host_id uuid not null references auth.users(id),
 info jsonb not null check(jsonb_typeof(info)='object'), starts_at timestamptz not null,
 capacity integer not null check(capacity between 2 and 10), chat_url text not null default '',
 closed boolean not null default false, hidden boolean not null default false, cancelled boolean not null default false,
 created_at timestamptz not null default now(), deleted_at timestamptz, revision integer not null default 1
);
create index walk_meetups_host on public.walk_meetups(host_id);
create index walk_meetups_public on public.walk_meetups(created_at desc) where not hidden and not cancelled;
create table public.walk_applications (
 id uuid primary key default gen_random_uuid(), meetup_id uuid not null references public.walk_meetups(id),
 user_id uuid not null references auth.users(id), dog text not null, message text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected','withdrawn')),
 created_at timestamptz not null default now(), unique(meetup_id,user_id)
);
create index walk_applications_user on public.walk_applications(user_id);
create table public.walk_reports (
 id uuid primary key default gen_random_uuid(), meetup_id uuid not null references public.walk_meetups(id),
 reporter_id uuid not null references auth.users(id), reason text not null, description text not null default '',
 status text not null default 'pending' check(status in ('pending','resolved')), created_at timestamptz not null default now(),
 action text, note text, actor_id uuid references auth.users(id), resolved_at timestamptz
);
create unique index walk_reports_pending on public.walk_reports(meetup_id,reporter_id) where status='pending';
create index walk_reports_reporter on public.walk_reports(reporter_id);
create index walk_reports_actor on public.walk_reports(actor_id);
create table public.walk_notices (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id),
 meetup_id uuid not null references public.walk_meetups(id), title text not null, body text not null,
 read boolean not null default false, created_at timestamptz not null default now()
);
create index walk_notices_user on public.walk_notices(user_id,created_at desc);
create index walk_notices_meetup on public.walk_notices(meetup_id);
create table public.walk_audit (
 id uuid primary key default gen_random_uuid(), meetup_id uuid not null references public.walk_meetups(id),
 actor_id uuid not null references auth.users(id), action text not null, note text not null, created_at timestamptz not null default now()
);
create index walk_audit_meetup on public.walk_audit(meetup_id);
create index walk_audit_actor on public.walk_audit(actor_id);
alter table public.walk_meetups enable row level security;
alter table public.walk_applications enable row level security;
alter table public.walk_reports enable row level security;
alter table public.walk_notices enable row level security;
alter table public.walk_audit enable row level security;
revoke all on public.walk_meetups, public.walk_applications, public.walk_reports, public.walk_notices, public.walk_audit from anon,authenticated;
grant all on public.walk_meetups, public.walk_applications, public.walk_reports, public.walk_notices, public.walk_audit to service_role;

-- Only the server may call this invoker function; actor is taken from verified auth.getUser.
-- Row lock serializes approval and cancellation, keeping capacity and notifications atomic.
create function public.walk_command(p_actor uuid,p_action text,p_id uuid default null,p_data jsonb default '{}')
returns uuid language plpgsql security invoker set search_path=public,pg_temp as $$
declare m public.walk_meetups; a public.walk_applications; r public.walk_reports;
 result_id uuid; mid uuid; target_status text; admin boolean; target_action text;
begin
 if p_actor is null or not exists(select 1 from public.profiles where user_id=p_actor) then raise exception '로그인이 필요합니다.'; end if;
 select exists(select 1 from public.admin_users where user_id=p_actor and active) into admin;
 if exists(select 1 from public.member_restrictions where user_id=p_actor and suspended) then raise exception '이용이 제한된 계정입니다.'; end if;
 if not exists(select 1 from public.profiles where user_id=p_actor and nickname_set) then raise exception '닉네임 설정이 필요합니다.'; end if;
 if p_action='read' then
  update public.walk_notices set read=true where user_id=p_actor and (p_id is null or id=p_id); return p_id;
 elsif p_action='create' then
  if (p_data->>'starts_at')::timestamptz<=now() then raise exception '미래 일정을 선택해 주세요.'; end if;
  insert into public.walk_meetups(host_id,info,starts_at,capacity,chat_url)
  values(p_actor,p_data-'chatUrl'-'starts_at', (p_data->>'starts_at')::timestamptz,(p_data->>'capacity')::int,coalesce(p_data->>'chatUrl','')) returning id into result_id;
  return result_id;
 end if;
 if p_action in ('approve','reject','withdraw') then
  select meetup_id into mid from public.walk_applications where id=p_id;
 elsif p_action='resolve' then
  if not admin then raise exception '운영자 권한이 필요합니다.'; end if;
  select meetup_id into mid from public.walk_reports where id=p_id;
 else mid:=p_id; end if;
 select * into m from public.walk_meetups where id=mid for update;
 if not found then raise exception '모임을 찾을 수 없습니다.'; end if;
 if m.deleted_at is not null and p_action not in ('moderate','resolve') then raise exception '삭제된 모임입니다.'; end if;
 if p_action='update' then
  if m.host_id<>p_actor then raise exception '작성자만 모임을 수정할 수 있습니다.'; end if;
  if m.hidden or m.cancelled or m.starts_at<=now() then raise exception '숨김·취소되었거나 시작된 모임은 수정할 수 없습니다.'; end if;
  if (p_data->>'revision')::int is distinct from m.revision then raise exception '다른 화면에서 수정된 모임입니다. 새로 불러온 뒤 다시 수정해 주세요.'; end if;
  if (p_data->>'starts_at') is null or (p_data->>'starts_at')::timestamptz<=now() then raise exception '미래 일정을 선택해 주세요.'; end if;
  if (p_data->>'capacity')::int < 1+(select count(*) from public.walk_applications where meetup_id=m.id and status='approved') then raise exception '확정된 참여 인원보다 정원을 줄일 수 없습니다.'; end if;
  if m.info is distinct from (p_data-'chatUrl'-'starts_at'-'revision') then
   update public.walk_meetups set info=p_data-'chatUrl'-'starts_at'-'revision',starts_at=(p_data->>'starts_at')::timestamptz,capacity=(p_data->>'capacity')::int,revision=revision+1 where id=m.id;
   insert into public.walk_notices(user_id,meetup_id,title,body)
   select user_id,m.id,'신청한 산책 모임의 내용이 변경됐어요','모임 상세에서 변경된 일정·장소·참여 조건을 확인해 주세요. 참여가 어려우면 신청을 취소할 수 있어요.' from public.walk_applications where meetup_id=m.id and status in ('pending','approved');
   insert into public.walk_audit(meetup_id,actor_id,action,note) values(m.id,p_actor,'update','작성자가 모임 내용을 수정했습니다.');
  end if;
 elsif p_action='delete' then
  if m.host_id<>p_actor then raise exception '작성자만 모임을 삭제할 수 있습니다.'; end if;
  update public.walk_meetups set deleted_at=now(),cancelled=true,closed=true,chat_url='',revision=revision+1 where id=m.id;
  insert into public.walk_notices(user_id,meetup_id,title,body)
  select user_id,m.id,'신청한 산책 모임이 삭제됐어요','모집자가 모임을 삭제하여 산책 약속이 취소되었습니다. 해당 모임에 참여하지 않도록 확인해 주세요.' from public.walk_applications where meetup_id=m.id and status in ('pending','approved');
  update public.walk_applications set status='withdrawn' where meetup_id=m.id and status in ('pending','approved');
  insert into public.walk_audit(meetup_id,actor_id,action,note) values(m.id,p_actor,'delete','작성자가 모임을 삭제했습니다. 신청은 취소되고 공개 목록에서 제외되었습니다.');
 elsif p_action='apply' then
  if m.host_id=p_actor then raise exception '본인 모임에는 신청할 수 없습니다.'; end if;
  if m.hidden or m.cancelled or m.closed or m.starts_at<=now() or 1+(select count(*) from public.walk_applications where meetup_id=m.id and status='approved')>=m.capacity then raise exception '신청이 마감된 모임입니다.'; end if;
  if exists(select 1 from public.walk_applications where meetup_id=m.id and user_id=p_actor and status in ('pending','approved')) then raise exception '이미 신청한 모임입니다.'; end if;
  insert into public.walk_applications(meetup_id,user_id,dog,message) values(m.id,p_actor,p_data->>'dog',p_data->>'message')
  on conflict(meetup_id,user_id) do update set status='pending',dog=excluded.dog,message=excluded.message,created_at=now() returning id into result_id;
  insert into public.walk_notices(user_id,meetup_id,title,body) values(m.host_id,m.id,'새 참여 신청이 도착했어요','모임 상세에서 신청자의 소개를 확인해 주세요.');
 elsif p_action in ('approve','reject','withdraw') then
  select * into a from public.walk_applications where id=p_id;
  if p_action='withdraw' then
   if a.user_id<>p_actor or a.status not in ('pending','approved') then raise exception '취소할 수 없는 신청입니다.'; end if;
   target_status:='withdrawn';
  else
   if m.host_id<>p_actor or a.status<>'pending' then raise exception '모집자만 대기 신청을 처리할 수 있습니다.'; end if;
   if m.cancelled or m.hidden then raise exception '현재 모임은 신청을 처리할 수 없습니다.'; end if;
   if p_action='approve' and (m.closed or m.starts_at<=now() or 1+(select count(*) from public.walk_applications where meetup_id=m.id and status='approved')>=m.capacity) then raise exception '마감되었거나 정원이 가득 찼습니다.'; end if;
   target_status:=case when p_action='approve' then 'approved' else 'rejected' end;
  end if;
  update public.walk_applications set status=target_status where id=a.id;
  insert into public.walk_notices(user_id,meetup_id,title,body) values(case when p_action='withdraw' then m.host_id else a.user_id end,m.id,
   case p_action when 'approve' then '산책 참여가 승인됐어요' when 'reject' then '산책 신청 결과를 확인해 주세요' else '참여 신청이 취소됐어요' end,
   case p_action when 'approve' then '모임 상세에서 승인된 참여자용 연락방을 확인할 수 있어요.' when 'reject' then '이번 참여 신청은 거절되었습니다. 다른 산책 약속도 둘러보세요.' else '신청자가 참여 신청을 취소했습니다.' end);
  result_id:=a.id;
 elsif p_action='close' then
  if m.host_id<>p_actor or m.cancelled or m.hidden then raise exception '모집 상태를 변경할 수 없습니다.'; end if;
  update public.walk_meetups set closed=(p_data->>'closed')::boolean where id=m.id;
 elsif p_action='chat' then
  if m.host_id<>p_actor or m.cancelled or m.hidden then raise exception '연락방을 변경할 수 없습니다.'; end if;
  update public.walk_meetups set chat_url=p_data->>'chatUrl' where id=m.id;
 elsif p_action='report' then
  if m.host_id=p_actor or m.hidden or m.cancelled then raise exception '신고할 수 없는 모임입니다.'; end if;
  if exists(select 1 from public.walk_reports where meetup_id=m.id and reporter_id=p_actor and status='pending') then raise exception '이미 검토 중인 신고가 있습니다.'; end if;
  insert into public.walk_reports(meetup_id,reporter_id,reason,description) values(m.id,p_actor,p_data->>'reason',p_data->>'description') returning id into result_id;
 elsif p_action in ('moderate','resolve') then
  if not admin then raise exception '운영자 권한이 필요합니다.'; end if;
  target_action:=p_data->>'action';
  if m.deleted_at is not null and target_action='restore' then raise exception '작성자가 삭제한 모임은 복구할 수 없습니다.'; end if;
  if target_action not in ('hide','restore','cancel','dismiss') or length(trim(p_data->>'note'))<10 then raise exception '처리 방식과 사유를 확인해 주세요.'; end if;
  if p_action='resolve' then
   select * into r from public.walk_reports where id=p_id for update;
   if r.status<>'pending' then raise exception '이미 처리된 신고입니다.'; end if;
   update public.walk_reports set status='resolved',action=target_action,note=p_data->>'note',actor_id=p_actor,resolved_at=now() where id=r.id;
   insert into public.walk_notices(user_id,meetup_id,title,body) values(r.reporter_id,m.id,'신고 검토가 완료됐어요',case target_action when 'hide' then '검토 결과 게시글을 숨겼습니다.' when 'cancel' then '검토 결과 모임을 취소했습니다.' when 'restore' then '검토 결과 게시글을 복구했습니다.' else '검토 결과 추가 조치 없이 종료했습니다.' end);
  end if;
  if target_action='hide' then update public.walk_meetups set hidden=true where id=m.id;
  elsif target_action='restore' then update public.walk_meetups set hidden=false where id=m.id;
  elsif target_action='cancel' and not m.cancelled then
   update public.walk_meetups set cancelled=true,closed=true where id=m.id;
   insert into public.walk_notices(user_id,meetup_id,title,body)
   select uid,m.id,'예정된 산책 모임이 취소됐어요','운영자 검토로 모임이 취소되었습니다. 예정된 모임에 참여하지 않도록 확인해 주세요.' from (select m.host_id uid union select user_id from public.walk_applications where meetup_id=m.id and status in ('pending','approved')) recipients;
  end if;
  insert into public.walk_audit(meetup_id,actor_id,action,note) values(m.id,p_actor,target_action,p_data->>'note');
 else raise exception '지원하지 않는 요청입니다.'; end if;
 return coalesce(result_id,m.id);
end $$;
revoke all on function public.walk_command(uuid,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.walk_command(uuid,text,uuid,jsonb) to service_role;

create function public.walk_member_counts(p_ids uuid[]) returns table(meetup_id uuid,members bigint)
language sql stable security invoker set search_path=public,pg_temp as $$
 select m.id,1+count(a.id) from public.walk_meetups m left join public.walk_applications a
 on a.meetup_id=m.id and a.status='approved' where m.id=any(p_ids) group by m.id
$$;
revoke all on function public.walk_member_counts(uuid[]) from public,anon,authenticated;
grant execute on function public.walk_member_counts(uuid[]) to service_role;

-- Select only this member's applications or applications to their own meetups.
create function public.walk_visible_applications(p_actor uuid) returns setof public.walk_applications
language sql stable security invoker set search_path=public,pg_temp as $$
 select a.* from public.walk_applications a where a.user_id=p_actor or exists
 (select 1 from public.walk_meetups m where m.id=a.meetup_id and m.host_id=p_actor)
 order by a.created_at desc limit 1000
$$;
revoke all on function public.walk_visible_applications(uuid) from public,anon,authenticated;
grant execute on function public.walk_visible_applications(uuid) to service_role;

