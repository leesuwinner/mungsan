import {walkState} from '@/lib/walk-data';
import {commandInput} from '@/lib/walk-validation';
import {adminClient} from '@/lib/supabase';
import {handle,json,body,sameOrigin,requireWritableUser,requireAdmin,rateLimit,ApiError} from '@/lib/http';
export async function GET(){return handle(async()=>json(await walkState()));}
export async function POST(req:Request){return handle(async()=>{
 sameOrigin(req);const user=await requireWritableUser();const input=commandInput.parse(await body(req));
 if(input.action==='moderate'||input.action==='resolve')await requireAdmin();
 await rateLimit(`community:${user.id}`,80);
 const data='data' in input?input.data:{};
 if(input.action==='create'||input.action==='update'){
  const start=new Date(`${input.data.date}T${input.data.time}:00+09:00`);
  if(!Number.isFinite(start.getTime())||start.getTime()<=Date.now())throw new ApiError(400,'DATE','미래 일정을 선택해 주세요.');
  Object.assign(data,{starts_at:start.toISOString()});
 }
 const {data:id,error}=await adminClient().rpc('walk_command',{p_actor:user.id,p_action:input.action,p_id:'id' in input?input.id??null:null,p_data:data});
 if(error){if(error.code==='P0001')throw new ApiError(400,'COMMUNITY_RULE',error.message);throw Error('WALK_WRITE');}
 return json({id});
});}
