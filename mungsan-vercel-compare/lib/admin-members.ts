import 'server-only';
import {z} from 'zod';
import {requireAdmin} from './http';
import {adminClient} from './supabase';
import {CONSENT_VERSION} from './admin-consent-config';
import {MEMBERS_PAGE_SIZE,memberSummary} from './admin-member-view';

export async function listMembers(page:number){
  await requireAdmin();
  const db=adminClient();
  const {data,error}=await db.auth.admin.listUsers({page,perPage:MEMBERS_PAGE_SIZE});
  if(error)throw new Error('ADMIN_MEMBERS_READ');
  const ids=data.users.map(user=>user.id);
  if(!ids.length)return {members:[],hasNext:false};
  const [admins,consents,restrictions]=await Promise.all([
    db.from('admin_users').select('user_id').in('user_id',ids).eq('active',true),
    db.from('member_consents').select('user_id').in('user_id',ids).eq('version',CONSENT_VERSION),
    db.from('member_restrictions').select('user_id,suspended').in('user_id',ids),
  ]);
  if(admins.error||consents.error||restrictions.error)throw new Error('ADMIN_MEMBERS_READ');
  const adminIds=new Set(admins.data.map(row=>row.user_id));
  const consentIds=new Set(consents.data.map(row=>row.user_id));
  return {members:data.users.map(user=>({...memberSummary(user,adminIds.has(user.id),consentIds.has(user.id)),suspended:!!restrictions.data.find(row=>row.user_id===user.id)?.suspended})),hasNext:page<data.lastPage};
}

export async function memberDetail(id:string,postsPage:number,reportsPage:number){
  await requireAdmin();
  if(!z.string().uuid().safeParse(id).success)return null;
  const db=adminClient();
  const {data,error}=await db.auth.admin.getUserById(id);
  if(error){if(error.status===404||error.code==='user_not_found')return null;throw new Error('ADMIN_MEMBER_READ');}
  if(!data.user)return null;
  const [admin,profile,consents,posts,reports,restriction,events]=await Promise.all([
    db.from('admin_users').select('user_id').eq('user_id',id).eq('active',true).maybeSingle(),
    db.from('profiles').select('display_name').eq('user_id',id).maybeSingle(),
    db.from('member_consents').select('version,source,accepted_at').eq('user_id',id).order('accepted_at',{ascending:false}).limit(20),
    db.from('posts').select('id,place_id,type,title,body,status,created_at',{count:'exact'}).eq('author_id',id).neq('status','deleted').order('created_at',{ascending:false}).order('id').range((postsPage-1)*20,postsPage*20-1),
    db.from('post_reports').select('id,post_id,reason,status,created_at',{count:'exact'}).eq('reporter_id',id).order('created_at',{ascending:false}).order('id').range((reportsPage-1)*20,reportsPage*20-1),
    db.from('member_restrictions').select('suspended,reason,updated_at,updated_by').eq('user_id',id).maybeSingle(),
    db.from('member_restriction_events').select('id,actor_id,suspended,reason,created_at').eq('user_id',id).order('created_at',{ascending:false}).order('id').limit(50),
  ]);
  if([admin,profile,consents,posts,reports,restriction,events].some(result=>result.error))throw new Error('ADMIN_MEMBER_READ');
  return {restriction:restriction.data,events:events.data??[],loginRestricted:!!data.user.banned_until&&Date.parse(data.user.banned_until)>Date.now(),member:memberSummary(data.user,!!admin.data,(consents.data??[]).some(row=>row.version===CONSENT_VERSION)),displayName:profile.data?.display_name??null,consents:consents.data??[],posts:posts.data??[],postCount:posts.count??0,reports:reports.data??[],reportCount:reports.count??0};
}
