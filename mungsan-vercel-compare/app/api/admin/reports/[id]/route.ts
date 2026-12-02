import {tryPhotoCleanup} from '@/lib/photo-storage';
import {revalidateTag} from 'next/cache';
import {initialPlacesTag} from '@/lib/initial-places';
import {handle,json,body,sameOrigin,requireAdmin,ApiError} from '@/lib/http';import {adminClient} from '@/lib/supabase';import {reviewSchema,uuid} from '@/lib/validation';
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){return handle(async()=>{sameOrigin(req);const user=await requireAdmin();const {id}=await params;uuid.parse(id);const input=reviewSchema.parse(await body(req));const {data,error}=await adminClient().rpc('review_place_report_with_photo',{p_id:id,p_actor:user.id,p_action:input.action,p_place:input.place||null,p_photo:input.photo_id||null});if(error?.code==='P0002')throw new ApiError(409,'CONFLICT','이미 처리되었거나 존재하지 않는 제보입니다.');if(error)throw new Error('REVIEW');await tryPhotoCleanup();revalidateTag(initialPlacesTag,{expire:0});return json({ok:true,place_id:data});});}
