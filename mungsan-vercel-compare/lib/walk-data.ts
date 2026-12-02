import 'server-only';
import {adminClient,currentUser} from './supabase';
import type {WalkState,WalkMeetup,WalkApplication,WalkReport,WalkNotice,WalkAudit} from './walk-validation';
export async function walkState():Promise<WalkState>{
 const db=adminClient(),user=await currentUser();
 const admin=user?await db.from('admin_users').select('active').eq('user_id',user.id).eq('active',true).maybeSingle():{data:null,error:null};
 if(admin.error)throw Error('WALK_ADMIN');const isAdmin=!!admin.data;
 let query=db.from('walk_meetups').select('id,host_id,info,capacity,starts_at,closed,hidden,cancelled,deleted_at,revision').order('created_at',{ascending:false}).limit(500);
 if(!isAdmin)query=query.eq('hidden',false).is('deleted_at',null);
 const [ms,as,rs,ns,logs]=await Promise.all([query,
  user?db.rpc('walk_visible_applications',{p_actor:user.id}):Promise.resolve({data:[],error:null}),
  isAdmin?db.from('walk_reports').select('*').order('created_at',{ascending:false}).limit(500):user?db.from('walk_reports').select('id,meetup_id,status').eq('reporter_id',user.id).limit(500):Promise.resolve({data:[],error:null}),
  user?db.from('walk_notices').select('id,meetup_id,title,body,read').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100):Promise.resolve({data:[],error:null}),
  isAdmin?db.from('walk_audit').select('*').order('created_at',{ascending:false}).limit(200):Promise.resolve({data:[],error:null})]);
 if([ms,as,rs,ns,logs].some(r=>r.error))throw Error('WALK_READ');
 const meetups=ms.data as WalkMeetup[];
 // Public counts contain no applicant identity or application text.
 const counts=await db.rpc('walk_member_counts',{p_ids:meetups.map(m=>m.id)});
 if(counts.error)throw Error('WALK_COUNTS');
 const applications=(as.data as WalkApplication[]).filter(a=>a.user_id===user?.id||meetups.some(m=>m.id===a.meetup_id&&m.host_id===user?.id));
 const ids=[...new Set([...(user?[user.id]:[]),...meetups.map(m=>m.host_id),...applications.map(a=>a.user_id),...(isAdmin?(rs.data as WalkReport[]).map(r=>r.reporter_id):[]),...(logs.data as WalkAudit[]).map(a=>a.actor_id)])];
 const profiles=ids.length?await db.from('profiles').select('user_id,display_name').in('user_id',ids):{data:[],error:null};
 if(profiles.error)throw Error('WALK_PROFILES');const names=new Map(profiles.data?.map(p=>[p.user_id,p.display_name]));
 return {userId:user?.id??null,nickname:user?names.get(user.id)??null:null,isAdmin,
 meetups:meetups.map(m=>({...m,host:names.get(m.host_id)||'탈퇴한 회원',members:Number((counts.data as {meetup_id:string;members:number}[]??[]).find(a=>a.meetup_id===m.id)?.members??1)})),
 applications:applications.map(a=>({...a,nickname:names.get(a.user_id)||'회원'})),
 reports:(rs.data as WalkReport[]).map(r=>({...r,nickname:isAdmin?names.get(r.reporter_id)||'회원':''})),
 notices:ns.data as WalkNotice[],audit:(logs.data as WalkAudit[]).map(a=>({...a,nickname:names.get(a.actor_id)||'운영자'}))};
}
