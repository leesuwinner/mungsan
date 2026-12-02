import {handle,json,body,sameOrigin,requireAdmin,ApiError} from '@/lib/http';
import {adminClient} from '@/lib/supabase';
import {uuid} from '@/lib/validation';
import {feedbackUpdateSchema} from '@/lib/feedback-validation';
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){return handle(async()=>{
 sameOrigin(req);const actor=await requireAdmin();const {id}=await params;uuid.parse(id);const input=feedbackUpdateSchema.parse(await body(req));
 const {data,error}=await adminClient().from('beta_feedback').update({status:input.status,updated_by:actor.id,updated_at:new Date().toISOString()}).eq('id',id).eq('status',input.expected).select('id').maybeSingle();
 if(error)throw new Error('FEEDBACK_UPDATE');if(!data)throw new ApiError(409,'CONFLICT','다른 곳에서 상태가 변경됐거나 없는 의견입니다. 새로고침해 주세요.');return json({ok:true});
});}
