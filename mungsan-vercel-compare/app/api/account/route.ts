import {revalidateTag} from 'next/cache';
import {tryPhotoCleanup} from '@/lib/photo-storage';
import {handle,json,body,sameOrigin,requireUser,ApiError,rateLimit} from '@/lib/http';
import {adminClient,sessionClient} from '@/lib/supabase';
import {withdrawalSchema} from '@/lib/account-validation';
import {recentAuth,clearAccountProofs} from '@/lib/account-auth';

export async function DELETE(req:Request){return handle(async()=>{
 sameOrigin(req);const user=await requireUser();withdrawalSchema.parse(await body(req));
 const client=await sessionClient(),{data:{session}}=await client.auth.getSession();
 if(!session||!await recentAuth(user.id,session.access_token))throw new ApiError(403,'REAUTH_REQUIRED','본인 확인을 다시 진행한 뒤 5분 이내에 탈퇴해 주세요.');
 const db=adminClient();
 const {data:admin,error:lookupError}=await db.from('admin_users').select('user_id').eq('user_id',user.id).eq('active',true).maybeSingle();
 if(lookupError)throw Error('ADMIN_LOOKUP');
 if(admin)throw new ApiError(409,'ADMIN_HANDOVER','운영자는 관리 권한을 인계한 뒤 탈퇴할 수 있습니다.');
 await rateLimit('withdraw:'+user.id,3);
 // The auth.users trigger removes community references in this same transaction.
 const {error}=await db.auth.admin.deleteUser(user.id);
 if(error)throw new ApiError(503,'WITHDRAW_FAILED','탈퇴가 완료되지 않았습니다. 잠시 후 다시 시도하거나 문의해 주세요.');
 try{revalidateTag('public-initial-places',{expire:0});}catch{console.error('WITHDRAW_PHOTO_CACHE_CLEANUP_FAILED');}
 await tryPhotoCleanup();
 try{const {error}=await client.auth.signOut({scope:'local'});if(error)console.error('WITHDRAW_SESSION_CLEANUP_FAILED');}catch{console.error('WITHDRAW_SESSION_CLEANUP_FAILED');}
 try{await clearAccountProofs();}catch{console.error('WITHDRAW_PROOF_CLEANUP_FAILED');}
 return json({ok:true});
});}
