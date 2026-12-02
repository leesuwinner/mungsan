import {handle,ApiError} from '@/lib/http';
import {adminClient} from '@/lib/supabase';
import {uuid} from '@/lib/validation';
import {PHOTO_BUCKET} from '@/lib/photo-storage';
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){return handle(async()=>{
 const {id}=await params;uuid.parse(id);const db=adminClient();
 const place=await db.from('places').select('id').eq('representative_photo_id',id).eq('status','published').eq('photo_hidden',false).maybeSingle();
 if(place.error)throw Error('PHOTO_PLACE_READ');if(!place.data)throw new ApiError(404,'NOT_FOUND','사진을 찾을 수 없습니다.');
 const photo=await db.from('place_report_photos').select('object_key').eq('id',id).eq('place_id',place.data.id).eq('status','approved').maybeSingle();
 if(photo.error)throw Error('PHOTO_READ');if(!photo.data)throw new ApiError(404,'NOT_FOUND','사진을 찾을 수 없습니다.');
 const file=await db.storage.from(PHOTO_BUCKET).download(photo.data.object_key);
 if(file.error||!file.data)throw new ApiError(404,'NOT_FOUND','사진을 찾을 수 없습니다.');
 return new Response(file.data,{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Disposition':'inline'}});
});}
