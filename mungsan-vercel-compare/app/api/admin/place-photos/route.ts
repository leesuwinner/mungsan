import {revalidateTag} from 'next/cache';
import {z} from 'zod';
import {handle,json,body,sameOrigin,requireAdmin,ApiError} from '@/lib/http';
import {adminClient} from '@/lib/supabase';
import {uuid} from '@/lib/validation';
import {PHOTO_BUCKET,tryPhotoCleanup} from '@/lib/photo-storage';
import {initialPlacesTag} from '@/lib/initial-places';
export async function GET(req:Request){return handle(async()=>{
 await requireAdmin();await tryPhotoCleanup();const q=new URL(req.url).searchParams;const report=q.get('report'),place=q.get('place');
 if((!report&&!place)||(report&&place))throw new ApiError(400,'INPUT','장소 또는 제보를 선택해 주세요.');
 uuid.parse(report||place);const db=adminClient();
 const result=await db.from('place_report_photos').select('id,credit,status,created_at,object_key').eq(report?'report_id':'place_id',report||place!).order('created_at').limit(100);
 if(result.error)throw Error('PHOTO_LIST');
 const photos=await Promise.all(result.data.map(async p=>{
  const signed=await db.storage.from(PHOTO_BUCKET).createSignedUrl(p.object_key,300);if(signed.error)throw Error('PHOTO_PREVIEW');
  return {id:p.id,credit:p.credit,status:p.status,url:signed.data.signedUrl};
 }));return json({photos});
});}
export async function PATCH(req:Request){return handle(async()=>{
 sameOrigin(req);const user=await requireAdmin();const input=z.object({place_id:uuid,mode:z.enum(['select','api','hide']),photo_id:uuid.optional()}).strict().parse(await body(req));
 const result=await adminClient().rpc('set_place_photo',{p_actor:user.id,p_place:input.place_id,p_mode:input.mode,p_photo:input.photo_id??null});
 if(result.error?.code==='P0002')throw new ApiError(409,'PHOTO_CONFLICT','제보 승인 상태와 사진을 다시 확인해 주세요.');if(result.error)throw Error('PHOTO_SELECT');
 revalidateTag(initialPlacesTag,{expire:0});return json({ok:true});
});}
export async function DELETE(req:Request){return handle(async()=>{
 sameOrigin(req);await requireAdmin();const input=z.object({id:uuid}).strict().parse(await body(req));
 const result=await adminClient().from('place_report_photos').delete().eq('id',input.id);if(result.error)throw Error('PHOTO_REMOVE');await tryPhotoCleanup();
 revalidateTag(initialPlacesTag,{expire:0});return json({ok:true});
});}
