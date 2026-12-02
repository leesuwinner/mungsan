import {nicknameDestination} from '@/lib/nickname';
import {handle,json,body,sameOrigin,captcha,rateLimit,ApiError} from '@/lib/http';
import {sessionClient} from '@/lib/supabase';
import {safeNext} from '@/lib/validation';
import {passwordLoginSchema} from '@/lib/auth-validation';
export async function POST(req:Request){return handle(async()=>{
 sameOrigin(req);const input=passwordLoginSchema.parse(await body(req));
 await captcha(input.captcha);await rateLimit('password-login:'+input.email,10);
 const {data,error}=await (await sessionClient()).auth.signInWithPassword({email:input.email,password:input.password});
 if(error)throw new ApiError(401,'LOGIN_FAILED','이메일과 비밀번호를 확인해 주세요. 가입 인증 메일을 아직 확인하지 않았다면 먼저 인증해 주세요.');
 return json({ok:true,next:await nicknameDestination(data.user.id,safeNext(input.next))});
});}
