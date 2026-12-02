import {handle,json,body,sameOrigin,captcha,rateLimit,ApiError} from '@/lib/http';
import {adminClient,currentUser} from '@/lib/supabase';
import {reportSchema} from '@/lib/validation';
import {getPlace} from '@/lib/data';
import {createHash,randomUUID} from 'node:crypto';
import {normalizePhoto,readPhotoForm,PHOTO_CONSENT} from '@/lib/photo-input';
import {PHOTO_BUCKET,tryPhotoCleanup} from '@/lib/photo-storage';
export async function POST(req:Request){return handle(async()=>{
 sameOrigin(req);
 let parsed:Awaited<ReturnType<typeof readPhotoForm>>|null=null;
 if(req.headers.get('content-type')?.startsWith('multipart/form-data')){
  try{parsed=await readPhotoForm(req);}catch{throw new ApiError(400,'PHOTO_INPUT','사진은 최대 3장, 전체 3MB 이하로 첨부하고 사진 제공 안내에 동의해 주세요.');}
 }
 const input=reportSchema.parse(parsed?parsed.input:await body(req));
 await captcha(input.captcha);await rateLimit('guest-global',100);
 if(input.type==='correction'&&!await getPlace(input.place_id))throw new ApiError(404,'NOT_FOUND','공개된 장소를 찾을 수 없습니다.');
 const fields=input.type==='new'?{type:input.type,suggested_category:input.suggested_category,suggested_name:input.suggested_name,suggested_location:input.suggested_location,body:input.body}:{type:input.type,place_id:input.place_id,body:input.body};
 const buffers:Buffer[]=[];
 if(parsed){for(const file of parsed.files){try{buffers.push(await normalizePhoto(new Uint8Array(await file.arrayBuffer())));}catch{throw new ApiError(400,'PHOTO_FORMAT','읽을 수 없는 사진입니다. JPG·PNG·WebP 사진을 다시 선택해 주세요.');}}}
 const db=adminClient();const user=parsed?await currentUser():null;let credit='익명 제보';
 if(user&&parsed?.showCredit){const profile=await db.from('profiles').select('nickname,nickname_set').eq('user_id',user.id).maybeSingle();if(profile.error)throw Error('PHOTO_CREDIT');if(profile.data?.nickname_set)credit=profile.data.nickname;}
 const fingerprint=createHash('sha256').update(JSON.stringify(fields)).digest('hex');if(!parsed)await rateLimit('duplicate:'+fingerprint,1);
 await tryPhotoCleanup();
 const {data,error}=await db.from('place_reports').insert({...fields,status:'pending',photos_ready:!parsed}).select('id,status').single();
 if(error)throw Error('REPORT_SAVE');
 if(parsed){try{
  for(let slot=0;slot<buffers.length;slot++){
   const id=randomUUID(),object_key=`${data.id}/${id}.jpg`;
   const row=await db.from('place_report_photos').insert({id,report_id:data.id,author_id:user?.id??null,slot,object_key,credit,consent_version:PHOTO_CONSENT});if(row.error)throw Error('PHOTO_RECORD');
   const upload=await db.storage.from(PHOTO_BUCKET).upload(object_key,buffers[slot],{contentType:'image/jpeg',upsert:false});if(upload.error)throw Error('PHOTO_UPLOAD');
  }
  await rateLimit('duplicate:'+fingerprint,1);
  const ready=await db.from('place_reports').update({photos_ready:true}).eq('id',data.id).select('id').single();if(ready.error)throw Error('PHOTO_FINALIZE');
 }catch(error){
  await db.from('place_reports').delete().eq('id',data.id).eq('photos_ready',false);await tryPhotoCleanup();
  if(error instanceof ApiError)throw error;
  throw new ApiError(503,'PHOTO_UPLOAD','사진을 저장하지 못해 접수를 완료하지 않았습니다. 잠시 후 다시 제출해 주세요.');
 }}
 return json(data,201);
});}
