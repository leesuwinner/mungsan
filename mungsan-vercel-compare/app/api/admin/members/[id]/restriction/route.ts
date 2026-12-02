import {handle,json,body,sameOrigin,requireAdmin,rateLimit,ApiError} from '@/lib/http';
import {adminClient} from '@/lib/supabase';
import {uuid} from '@/lib/validation';
import {restrictionSchema} from '@/lib/restriction-validation';
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){
  return handle(async()=>{
    sameOrigin(req);const actor=await requireAdmin();const {id}=await params;uuid.parse(id);
    const input=restrictionSchema.parse(await body(req));
    if(id===actor.id)throw new ApiError(409,'PROTECTED_MEMBER','운영자 본인은 정지할 수 없습니다.');
    await rateLimit('member-restriction:'+actor.id,30);
    const {data,error}=await adminClient().rpc('set_member_restriction',{p_actor:actor.id,p_user:id,p_suspended:input.suspended,p_expected:input.expected,p_reason:input.reason});
    if(error){
      if(error.message==='PROTECTED_MEMBER')throw new ApiError(409,error.message,'운영자 계정은 정지·해제 대상이 아닙니다.');
      if(error.message==='RESTRICTION_CONFLICT')throw new ApiError(409,error.message,'회원 상태가 변경됐습니다. 새로고침 후 확인해 주세요.');
      if(error.message==='MEMBER_NOT_FOUND')throw new ApiError(404,error.message,'회원을 찾을 수 없습니다.');
      if(error.message==='ADMIN_REQUIRED')throw new ApiError(403,error.message,'운영자 권한을 다시 확인해 주세요.');
      throw new Error('RESTRICTION_SAVE');
    }
    return json({ok:true,suspended:data});
  });
}
