import {createHash} from 'node:crypto';
import {handle,json,body,sameOrigin,captcha,rateLimit,ApiError} from '@/lib/http';
import {adminClient,currentUser} from '@/lib/supabase';
import {feedbackSchema} from '@/lib/feedback-validation';
export async function POST(req:Request){return handle(async()=>{
 sameOrigin(req);const input=feedbackSchema.parse(await body(req));const user=await currentUser();if(user){const {data:profile,error}=await adminClient().from('profiles').select('nickname_set').eq('user_id',user.id).maybeSingle();if(error)throw new Error('PROFILE_LOOKUP');if(!profile?.nickname_set)throw new ApiError(403,'NICKNAME_REQUIRED','닉네임 설정 후 의견을 보내 주세요.');}await captcha(input.captcha);
 await rateLimit('feedback-global',100);
 const fields={category:input.category,body:input.body};
 await rateLimit('feedback-duplicate:'+createHash('sha256').update(JSON.stringify(fields)).digest('hex'),1);
 const {error}=await adminClient().from('beta_feedback').insert({...fields,author_id:user?.id??null});
 if(error)throw new Error('FEEDBACK_SAVE');return json({ok:true},201);
});}
