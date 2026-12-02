import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
async function main(){
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);
 create table public.admin_users(user_id uuid primary key references auth.users on delete cascade,active boolean);
 create table public.member_restrictions(user_id uuid primary key references auth.users on delete cascade,suspended boolean);
 create table public.profiles(user_id uuid primary key references auth.users on delete cascade,nickname_set boolean);
 create table public.posts(id uuid primary key default gen_random_uuid(),author_id uuid references auth.users on delete cascade);
 create table public.beta_feedback(id uuid primary key default gen_random_uuid(),author_id uuid references profiles(user_id) on delete cascade);`);
 await db.exec(readFileSync('docs/community-schema.sql','utf8'));
 await db.exec(readFileSync('supabase/migrations/20261128103713_account_community_withdrawal.sql','utf8'));
 const host='00000000-0000-4000-8000-000000000001',guest='00000000-0000-4000-8000-000000000002',other='00000000-0000-4000-8000-000000000003',admin='00000000-0000-4000-8000-000000000004';
 for(const id of [host,guest,other,admin]){await db.query('insert into auth.users values($1)',[id]);await db.query('insert into profiles values($1,true)',[id]);}
 await db.query('insert into admin_users values($1,true)',[admin]);
 const cmd=async(user:string,action:string,id:string|null=null,data:unknown={})=>(await db.query<{id:string}>('select walk_command($1,$2,$3,$4) id',[user,action,id,JSON.stringify(data)])).rows[0].id;
 const info={title:'테스트 모임',starts_at:'2099-01-01T01:00:00Z',capacity:4,chatUrl:'https://open.kakao.com/o/TestRoom'};
 const a=await cmd(host,'create',null,info),b=await cmd(other,'create',null,info);
 const app=await cmd(guest,'apply',a,{dog:'모찌',message:'참가 신청 테스트입니다.'});await cmd(host,'approve',app);
 await cmd(guest,'apply',b,{dog:'모찌',message:'다른 모임 테스트입니다.'});
 await cmd(host,'apply',b,{dog:'두부',message:'모집자도 다른 모임에 참가합니다.'});
 await cmd(guest,'report',a,{reason:'기타',description:'신고 테스트'});
 await cmd(admin,'moderate',a,{action:'hide',note:'숨김된 모임도 탈퇴 때 정리합니다.'});
 await db.query('insert into posts(author_id) values($1),($2)',[host,other]);await db.query('insert into beta_feedback(author_id) values($1),($2)',[host,other]);
 // An unrelated FK failure rolls back notifications and removals together.
 await db.exec('create table public.test_blocker(user_id uuid references auth.users)');await db.query('insert into test_blocker values($1)',[host]);
 const noticeCount=(await db.query('select * from walk_notices')).rows.length;
 await assert.rejects(db.query('delete from auth.users where id=$1',[host]));
 assert.equal((await db.query('select * from walk_meetups where id=$1',[a])).rows.length,1);assert.equal((await db.query('select * from walk_notices')).rows.length,noticeCount);
 await db.exec('drop table test_blocker');
 await assert.rejects(db.query('delete from auth.users where id=$1',[admin]),/ADMIN_HANDOVER/);
 await db.query('delete from auth.users where id=$1',[host]);
 for(const table of ['walk_meetups','walk_applications','walk_reports','walk_audit'])assert.equal((await db.query(`select * from ${table} where ${table==='walk_meetups'?'id':'meetup_id'}=$1`,[a])).rows.length,0);
 assert.equal((await db.query('select * from walk_meetups where id=$1',[b])).rows.length,1);
 assert.equal((await db.query('select * from profiles where user_id=$1',[host])).rows.length,0);assert.equal((await db.query('select * from posts')).rows.length,1);assert.equal((await db.query('select * from beta_feedback')).rows.length,1);
 const cancellation=(await db.query<{meetup_id:string|null;body:string}>('select meetup_id,body from walk_notices where user_id=$1 and title=$2',[guest,'신청한 산책 모임이 취소됐어요'])).rows;
 assert.equal(cancellation.length,1);assert.equal(cancellation[0].meetup_id,null);assert(!cancellation[0].body.includes('TestRoom'));
 await db.query('delete from auth.users where id=$1',[guest]);assert.equal((await db.query('select * from walk_applications')).rows.length,0);assert.equal((await db.query('select * from walk_notices where user_id=$1',[guest])).rows.length,0);
 assert.equal((await db.query('select * from walk_meetups where id=$1',[b])).rows.length,1);
 for(const role of ['anon','authenticated','service_role'])assert.equal((await db.query<{ok:boolean}>('select has_function_privilege($1,\'private.cleanup_account_community()\',\'EXECUTE\') ok',[role])).rows[0].ok,false);
 await db.close();console.log('PASS: community withdrawal, notifications, other-member isolation, admin protection, transactional rollback, private trigger privileges');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
