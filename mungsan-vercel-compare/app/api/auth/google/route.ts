import {handle,json,body,sameOrigin,ApiError} from '@/lib/http';import {sessionClient} from '@/lib/supabase';import {safeNext} from '@/lib/validation';import {googleSchema} from '@/lib/auth-validation';import {googleAvailable} from '@/lib/auth-config';
export async function POST(req:Request){return handle(async()=>{
 sameOrigin(req);const input=googleSchema.parse(await body(req));
 if(!await googleAvailable())throw new ApiError(503,'GOOGLE_UNAVAILABLE','구글 로그인을 준비 중입니다. 이메일로 이용해 주세요.');
 const {data,error}=await (await sessionClient()).auth.signInWithOAuth({provider:'google',options:{redirectTo:`${process.env.APP_ORIGIN}/auth/callback?next=${encodeURIComponent(safeNext(input.next))}`,skipBrowserRedirect:true,queryParams:{prompt:'select_account'}}});
 if(error||!data.url)throw new ApiError(503,'GOOGLE_FAILED','구글 로그인을 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.');return json({url:data.url});
});}
