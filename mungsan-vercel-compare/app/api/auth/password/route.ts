import {handle,json,body,sameOrigin,requireUser,rateLimit,ApiError} from '@/lib/http';import {sessionClient} from '@/lib/supabase';import {updatePasswordSchema} from '@/lib/auth-validation';
export async function POST(req:Request){return handle(async()=>{
 sameOrigin(req);const user=await requireUser();const input=updatePasswordSchema.parse(await body(req));await rateLimit('password-update:'+user.id,5);
 const client=await sessionClient();const {error}=await client.auth.updateUser({password:input.password});
 if(error)throw new ApiError(400,'PASSWORD_FAILED','비밀번호를 변경하지 못했습니다. 새 비밀번호를 확인하거나 재설정 메일을 다시 받아 주세요.');
 const {error:logoutError}=await client.auth.signOut({scope:'global'});
 if(logoutError)throw new ApiError(500,'SIGNOUT_FAILED','비밀번호는 변경됐지만 로그아웃을 완료하지 못했습니다. 로그아웃 후 다시 로그인해 주세요.');return json({ok:true});
});}
