import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {PGlite} from '@electric-sql/pglite';
import {normalizePhoto,readPhotoForm,PHOTO_CONSENT,PHOTO_BODY_LIMIT} from '../lib/photo-input';
import {withPlacePhoto} from '../lib/place-photos';
import type {Place} from '../types/domain';
async function main(){
 const original=await sharp({create:{width:1500,height:1000,channels:3,background:'#187555'}}).withMetadata({orientation:6}).jpeg().toBuffer();
 const safe=await normalizePhoto(original),metadata=await sharp(safe).metadata();
 assert.equal(metadata.format,'jpeg');assert.equal(metadata.height,1280);assert(!metadata.exif);assert(!metadata.xmp);assert(!metadata.icc);assert(!metadata.orientation);
 await assert.rejects(normalizePhoto(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>')));
 await assert.rejects(normalizePhoto(new Uint8Array(800001)));await assert.rejects(normalizePhoto(Buffer.from('fake jpg')));
 const input={type:'correction',place_id:'00000000-0000-4000-8000-000000000001',body:'직접 촬영한 사진을 첨부합니다.',captcha:'test'};
 function request(count:number,consent=true){const form=new FormData();form.set('payload',JSON.stringify(input));if(consent)form.set('photo_consent',PHOTO_CONSENT);for(let i=0;i<count;i++)form.append('photos',new Blob([new Uint8Array(safe)],{type:'image/jpeg'}),'photo.jpg');return new Request('http://localhost',{method:'POST',body:form});}
 assert.equal((await readPhotoForm(request(3))).files.length,3);await assert.rejects(readPhotoForm(request(4)));await assert.rejects(readPhotoForm(request(1,false)));
 await assert.rejects(readPhotoForm(new Request('http://localhost',{method:'POST',headers:{'Content-Type':'multipart/form-data; boundary=a'},body:new Uint8Array(PHOTO_BODY_LIMIT+1)})));
 assert.equal(withPlacePhoto({photo_hidden:true,representative_photo_id:'test'} as Place).photo,null);
 assert.equal(withPlacePhoto({representative_photo_id:'test',photo_credit:'모찌',updated_at:'today'} as Place).photo?.license,'Contribution');

 const db=new PGlite();await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create schema private;create schema storage;
 create table auth.users(id uuid primary key);create table public.admin_users(user_id uuid,active boolean);
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table public.places(id uuid primary key default gen_random_uuid(),updated_at timestamptz default now());
 create table public.place_reports(id uuid primary key default gen_random_uuid(),status text default 'pending',place_id uuid);
 create function public.review_place_report(p_id uuid,p_actor uuid,p_action text,p_place jsonb) returns uuid language plpgsql as $$ declare pid uuid;begin
 if not exists(select 1 from public.admin_users where user_id=p_actor and active) then raise exception 'Forbidden';end if;
 select place_id into pid from public.place_reports where id=p_id and status='pending' for update;if not found then raise exception 'Already reviewed';end if;
 if p_action='approve' then update public.place_reports set status='approved' where id=p_id;else update public.place_reports set status='rejected' where id=p_id;end if;return pid;end $$;`);
 await db.exec(readFileSync('supabase/migrations/20261129053235_place_report_photos.sql','utf8'));
 const owner='00000000-0000-4000-8000-000000000001',admin='00000000-0000-4000-8000-000000000002';
 await db.query('insert into auth.users values($1),($2)',[owner,admin]);await db.query('insert into admin_users values($1,true)',[admin]);
 const id=async(sql:string,args:unknown[]=[])=>String((await db.query<{id:string}>(sql,args)).rows[0].id);
 const place=await id('insert into places default values returning id'),other=await id('insert into places default values returning id');
 const report=await id('insert into place_reports(place_id) values($1) returning id',[place]);
 const report2=await id('insert into place_reports(place_id) values($1) returning id',[other]);
 const add=async(r:string,slot:number)=>id(`insert into place_report_photos(report_id,author_id,slot,object_key,consent_version,credit) values($1,$2,$3,gen_random_uuid()::text,'photo-2026-11-29','모찌') returning id`,[r,owner,slot]);
 const p1=await add(report,0),p2=await add(report,1),foreign=await add(report2,0);
 await assert.rejects(add(report,0));await assert.rejects(add(report,3));
 const review=(r:string,p:string|null)=>db.query("select review_place_report_with_photo($1,$2,'approve','{}',$3)",[r,admin,p]);
 await assert.rejects(review(report,foreign));assert.equal((await db.query<{status:string}>('select status from public.place_reports where id=$1',[report])).rows[0].status,'pending');
 await review(report,p1);assert.equal((await db.query<{representative_photo_id:string}>('select representative_photo_id from places where id=$1',[place])).rows[0].representative_photo_id,p1);
 await assert.rejects(db.query("select set_place_photo($1,$2,'select',$3)",[owner,place,p2]));
 await assert.rejects(db.query("select set_place_photo($1,$2,'select',$3)",[admin,place,foreign]));
 await db.query("select set_place_photo($1,$2,'hide')",[admin,place]);assert.equal((await db.query<{photo_hidden:boolean}>('select photo_hidden from places where id=$1',[place])).rows[0].photo_hidden,true);
 await db.query("select set_place_photo($1,$2,'select',$3)",[admin,place,p1]);
 await db.query('delete from public.place_reports where id=$1',[report]);
 assert.equal((await db.query('select id from place_report_photos where id=$1',[p2])).rows.length,0);
 assert.equal((await db.query<{report_id:string|null}>('select report_id from place_report_photos where id=$1',[p1])).rows[0].report_id,null);
 assert.equal((await db.query('select * from photo_file_cleanup')).rows.length,1);
 await db.query('delete from auth.users where id=$1',[owner]);
 const after=(await db.query<{representative_photo_id:string|null;photo_credit:string|null}>('select representative_photo_id,photo_credit from places where id=$1',[place])).rows[0];assert.equal(after.representative_photo_id,null);assert.equal(after.photo_credit,null);assert.equal((await db.query('select * from photo_file_cleanup')).rows.length,3);
 for(const role of ['anon','authenticated']){
  assert.equal((await db.query<{ok:boolean}>("select has_table_privilege($1,'place_report_photos','SELECT') ok",[role])).rows[0].ok,false);
  assert.equal((await db.query<{ok:boolean}>("select has_function_privilege($1,'public.set_place_photo(uuid,uuid,text,uuid)','EXECUTE') ok",[role])).rows[0].ok,false);
 }
 assert.equal((await db.query<{public:boolean}>('select public from storage.buckets')).rows[0].public,false);
 await db.close();console.log('PASS: metadata stripping, image limits, 3-photo multipart, consent, public override, private storage permissions, atomic review, cross-place/role denial, retention and withdrawal cleanup');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
