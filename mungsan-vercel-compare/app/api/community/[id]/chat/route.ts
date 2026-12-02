import {handle,json,requireUser,ApiError} from '@/lib/http';
import {adminClient} from '@/lib/supabase';
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){return handle(async()=>{
 const user=await requireUser(),{id}=await params,db=adminClient();
 const {data:m,error}=await db.from('walk_meetups').select('host_id,chat_url,hidden,cancelled,deleted_at').eq('id',id).maybeSingle();
 if(error||!m||m.hidden||m.cancelled||m.deleted_at)throw new ApiError(404,'UNAVAILABLE','연락방을 이용할 수 없습니다.');
 const suspended=await db.from('member_restrictions').select('suspended').eq('user_id',user.id).maybeSingle();
 if(suspended.error||suspended.data?.suspended)throw new ApiError(403,'FORBIDDEN','연락방을 이용할 수 없습니다.');
 if(m.host_id!==user.id){const {data:a,error:ae}=await db.from('walk_applications').select('id').eq('meetup_id',id).eq('user_id',user.id).eq('status','approved').maybeSingle();if(ae||!a)throw new ApiError(403,'FORBIDDEN','승인된 참여자만 입장할 수 있습니다.');}
 if(!m.chat_url)throw new ApiError(404,'CHAT_PENDING','모집자가 아직 연락방을 등록하지 않았습니다.');
 return json({url:m.chat_url});
});}
