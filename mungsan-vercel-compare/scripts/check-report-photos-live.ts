// Explicit opt-in integration test. Only synthetic fixtures are created and removed.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import sharp from 'sharp';
import {normalizePhoto,PHOTO_CONSENT} from '../lib/photo-input';
async function main(){
 assert.equal(process.env.PHOTO_LIVE_TEST,'1');
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL!;assert.equal(new URL(url).hostname,'ejlznjsszhvmkjenajmz.supabase.co');
 const db=createClient(url,process.env.SUPABASE_SECRET_KEY!,{auth:{persistSession:false}}),anon=createClient(url,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false}});
 const report=randomUUID(),photo=randomUUID(),key=`${report}/${photo}.jpg`,bucket='place-report-photos';let place:string|null=null;
 const ok=<T extends {error:unknown}>(result:T)=>{if(result.error)throw Error('Integration operation failed: '+JSON.stringify(result.error));return result;};
 try{
  const admins=ok(await db.from('admin_users').select('user_id').eq('active',true).limit(1));assert(admins.data?.[0]);const actor=admins.data[0].user_id;
  ok(await db.from('place_reports').insert({id:report,type:'new',suggested_category:'park',suggested_name:'[자동검증] 사진 비공개 테스트',suggested_location:'실제 장소 아님',body:'사진 첨부 검증용 임시 제보입니다. 실제 공개하지 않습니다.',status:'pending',photos_ready:false}));
  ok(await db.from('place_report_photos').insert({id:photo,report_id:report,slot:0,object_key:key,credit:'익명 제보',consent_version:PHOTO_CONSENT}));
  const file=await normalizePhoto(await sharp({create:{width:400,height:300,channels:3,background:'#196448'}}).withMetadata().jpeg().toBuffer());
  ok(await db.storage.from(bucket).upload(key,file,{contentType:'image/jpeg',upsert:false}));
  const anonymous=await anon.storage.from(bucket).download(key);assert(anonymous.error);assert.equal(anonymous.data,null);
  const publicRes=await fetch(`${url}/storage/v1/object/public/${bucket}/${key}`);assert(!publicRes.ok);
  const preview=ok(await db.storage.from(bucket).createSignedUrl(key,30));const privateRes=await fetch(preview.data!.signedUrl);assert(privateRes.ok);assert.equal(privateRes.headers.get('content-type'),'image/jpeg');
  const meta=await sharp(Buffer.from(await privateRes.arrayBuffer())).metadata();assert(!meta.exif);
  ok(await db.from('place_reports').update({photos_ready:true}).eq('id',report));
  const p={name:'[자동검증] 비공개 사진 장소',address:'실제 장소 아님',latitude:37,longitude:127,category:'park',status:'archived',source_type:'manual',shade:null,grass:null,slope:null,surface:null,facilities:null,pet_policy:null,source_url:null,source_external_id:null,source_checked_at:null,field_verified_at:null};
  const review=ok(await db.rpc('review_place_report_with_photo',{p_id:report,p_actor:actor,p_action:'approve',p_place:p,p_photo:photo}));place=review.data;assert(place);
  const saved=ok(await db.from('places').select('status,representative_photo_id,photo_credit').eq('id',place).single());assert(saved.data);assert.equal(saved.data.status,'archived');assert.equal(saved.data.representative_photo_id,photo);assert.equal(saved.data.photo_credit,'익명 제보');
  const hidden=await anon.from('places').select('id').eq('id',place);assert(!hidden.data?.length);
  ok(await db.from('place_report_photos').delete().eq('id',photo));const reset=ok(await db.from('places').select('representative_photo_id,photo_credit').eq('id',place).single());assert(reset.data);assert.equal(reset.data.representative_photo_id,null);assert.equal(reset.data.photo_credit,null);
  const queued=ok(await db.from('photo_file_cleanup').select('object_key').eq('object_key',key));assert.equal(queued.data?.length,1);
  console.log('PASS: real private Storage upload/preview, anonymous denial, stripped metadata, archived-place approval, photo deletion and cleanup queue');
 }finally{
  ok(await db.from('place_report_photos').delete().eq('id',photo));ok(await db.from('place_reports').delete().eq('id',report));
  if(place)ok(await db.from('places').delete().eq('id',place));ok(await db.storage.from(bucket).remove([key]));ok(await db.from('photo_file_cleanup').delete().eq('object_key',key));
  console.log('Synthetic fixture rows and file removed. No existing places or members changed.');
 }
}
main().catch(()=>{console.error('LIVE_PHOTO_TEST_FAILED (no secrets printed)');process.exitCode=1;});
