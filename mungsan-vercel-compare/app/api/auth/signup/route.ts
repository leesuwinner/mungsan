import {nicknameDestination} from '@/lib/nickname';
import {handle,json,body,sameOrigin,captcha,rateLimit,ApiError} from '@/lib/http';
import {sessionClient} from '@/lib/supabase';import {safeNext} from '@/lib/validation';import {signupSchema} from '@/lib/auth-validation';
export async function POST(req:Request){return handle(async()=>{
 sameOrigin(req);const input=signupSchema.parse(await body(req));await captcha(input.captcha);await rateLimit('signup:'+input.email,3);
 const {data,error}=await (await sessionClient()).auth.signUp({email:input.email,password:input.password,options:{emailRedirectTo:`${process.env.APP_ORIGIN}/auth/callback?next=${encodeURIComponent(safeNext(input.next))}`}});
 if(error){if(error.code==='user_already_exists')return json({ok:true,confirmation:true});throw new ApiError(400,'SIGNUP_FAILED','가입 요청을 처리하지 못했습니다. 비밀번호 조건을 확인하거나 잠시 후 다시 시도해 주세요.');}
 return json({ok:true,confirmation:!data.session,next:data.session&&data.user?await nicknameDestination(data.user.id,safeNext(input.next)):safeNext(input.next)});
});}
