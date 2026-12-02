import {handle,json,body,sameOrigin,requireUser,rateLimit,captcha,ApiError} from '@/lib/http';
import {sessionClient} from '@/lib/supabase';
import {reauthSchema} from '@/lib/account-validation';
import {beginGoogleReauth,markRecentAuth,clearAccountProofs} from '@/lib/account-auth';
import {googleAvailable} from '@/lib/auth-config';

export async function POST(req:Request){return handle(async()=>{
 sameOrigin(req);const user=await requireUser(),input=reauthSchema.parse(await body(req));
 await rateLimit('account-reauth:'+user.id,10);await clearAccountProofs();
 const client=await sessionClient();
 if(input.method==='google'){
  if(!user.identities?.some(i=>i.provider==='google')||!await googleAvailable())throw new ApiError(400,'PROVIDER','이 계정에 연결된 로그인 방식을 이용해 주세요.');
  const {data,error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:`${process.env.APP_ORIGIN}/auth/callback?next=${encodeURIComponent('/account?reauth=1')}`,skipBrowserRedirect:true,queryParams:{prompt:'select_account'}}});
  if(error||!data.url)throw new ApiError(503,'REAUTH_FAILED','구글 확인을 시작하지 못했습니다. 다시 시도해 주세요.');
  await beginGoogleReauth(user.id);return json({url:data.url});
 }
 await captcha(input.captcha);
 if(!user.email||!user.identities?.some(i=>i.provider==='email'))throw new ApiError(400,'PROVIDER','이 계정에 연결된 로그인 방식을 이용해 주세요.');
 const {data,error}=await client.auth.signInWithPassword({email:user.email,password:input.password});
 if(error||!data.session||data.user?.id!==user.id)throw new ApiError(401,'REAUTH_FAILED','비밀번호를 확인해 주세요.');
 await markRecentAuth(user.id,data.session.access_token);return json({ok:true,next:'/account?verified=1'});
});}
