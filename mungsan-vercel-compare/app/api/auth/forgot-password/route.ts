import {handle,json,body,sameOrigin,captcha,rateLimit,ApiError} from '@/lib/http';import {sessionClient} from '@/lib/supabase';import {recoverySchema} from '@/lib/auth-validation';
export async function POST(req:Request){return handle(async()=>{
 sameOrigin(req);const input=recoverySchema.parse(await body(req));await captcha(input.captcha);await rateLimit('recovery:'+input.email,3);
 const {error}=await (await sessionClient()).auth.resetPasswordForEmail(input.email,{redirectTo:`${process.env.APP_ORIGIN}/auth/callback?next=/reset-password`});
 if(error)throw new ApiError(429,'EMAIL_FAILED','메일 요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.');return json({ok:true});
});}
