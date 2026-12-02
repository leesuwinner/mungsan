import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),require=createRequire(import.meta.url);
// Execute production route modules and signed proofs; mock only external services.
function fixture(options={}){
 const state={deleted:[],signouts:0,logs:[],oauth:[],passwords:[]},jar=new Map(),cache=new Map();
 const token='header.'+Buffer.from(JSON.stringify({session_id:options.sessionId??'session-one'})).toString('base64url')+'.signature';
 const user={id:'member',email:'member@example.com',identities:[{provider:'google'},{provider:'email'}]};
 const db={from(table){assert.equal(table,'admin_users');const filters={};const q={select(){return q;},eq(k,v){filters[k]=v;return q;},async maybeSingle(){assert.deepEqual(filters,{user_id:user.id,active:true});return {data:options.admin?{user_id:user.id}:null,error:options.lookupError?Error('lookup'):null};}};return q;},async rpc(name){assert.equal(name,'consume_rate_limit');return {data:!options.limited,error:null};},auth:{admin:{async deleteUser(id){state.deleted.push(id);return {error:options.deleteError?Error('delete'):null};}}}};
 const client={auth:{async getSession(){return {data:{session:options.noSession?null:{access_token:token}}};},async signOut(){state.signouts++;if(options.signoutThrows)throw Error('offline');return {error:options.signoutError?Error('offline'):null};},async signInWithPassword(input){state.passwords.push(input);return {data:{user:{id:options.wrongUser?'other':user.id},session:{access_token:token}},error:options.passwordError?Error('password'):null};},async signInWithOAuth(input){state.oauth.push(input);return {data:{url:'https://accounts.google.com/example'},error:null};}}};
 function load(file){const path=resolve(root,file);if(cache.has(path))return cache.get(path).exports;const record={exports:{}};cache.set(path,record);const code=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
  const localRequire=id=>{if(id==='server-only')return {};if(id==='next/headers')return {cookies:async()=>({get:name=>jar.has(name)?{value:jar.get(name)}:undefined,set:(name,value)=>jar.set(name,value),delete:name=>{if(options.cookieThrows)throw Error('cookie');jar.delete(name);}})};const target=id.startsWith('@/')?resolve(root,id.slice(2)):id.startsWith('.')?resolve(dirname(path),id):null;if(target===resolve(root,'lib/supabase'))return {adminClient:()=>db,sessionClient:async()=>client,currentUser:async()=>options.anonymous?null:user};if(target===resolve(root,'lib/auth-config'))return {googleAvailable:async()=>true};if(target)return load(target+'.ts');return require(id);};
  new Function('require','module','exports','process','console','fetch',code)(localRequire,record,record.exports,{env:{APP_ORIGIN:'https://app.example',RATE_LIMIT_SECRET:'test-only-secret',TURNSTILE_SECRET_KEY:'test-only-captcha'}},{error:m=>state.logs.push(m)},async()=>Response.json({success:!options.badCaptcha,hostname:'app.example'}));return record.exports;
 }
 const {signProof}=load('lib/signed-proof.ts');if(!options.noProof)jar.set('mungsan-recent-auth',signProof({purpose:'withdrawal',userId:options.proofUser??user.id,sid:'session-one',exp:options.expired?Date.now()-1:Date.now()+300000},'test-only-secret'));
 async function call(kind='delete',payload,origin='https://app.example'){
  const data=payload??{confirmation:'회원 탈퇴',understood:true},isDelete=kind==='delete';
  const handler=load(isDelete?'app/api/account/route.ts':'app/api/account/reauth/route.ts')[isDelete?'DELETE':'POST'];
  const response=await handler(new Request('https://app.example/api/account',{method:isDelete?'DELETE':'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)}));assert.equal(response.headers.get('cache-control'),'no-store');return {status:response.status,...await response.json()};
 }
 return {state,jar,call,load,token};
}
test('origin, authentication and strict confirmation protect deletion',async()=>{
 for(const [opts,payload,origin,status] of [[{},undefined,'https://other.example',403],[{anonymous:true},undefined,undefined,401],[{},{confirmation:'회원 탈퇴',understood:true,user_id:'victim'},undefined,400],[{},{confirmation:'',understood:true},undefined,400]]){const f=fixture(opts);assert.equal((await f.call('delete',payload,origin)).status,status);assert.equal(f.state.deleted.length,0);}
});
test('proof is signed, recent, and bound to both user and session',async()=>{
 for(const options of [{noProof:true},{expired:true},{proofUser:'other'},{sessionId:'other'},{noSession:true}]){const f=fixture(options);assert.equal((await f.call()).error.code,'REAUTH_REQUIRED');assert.equal(f.state.deleted.length,0);}
 const f=fixture();f.jar.set('mungsan-recent-auth',f.jar.get('mungsan-recent-auth')+'tampered');assert.equal((await f.call()).status,403);
});
test('admin, failed lookup and request limit fail closed',async()=>{
 for(const [opts,status] of [[{admin:true},409],[{lookupError:true},500],[{limited:true},429]]){const f=fixture(opts);assert.equal((await f.call()).status,status);assert.equal(f.state.deleted.length,0);}
});
test('failed deletion preserves session and never reports success',async()=>{const f=fixture({deleteError:true});assert.equal((await f.call()).status,503);assert.equal(f.state.signouts,0);assert(f.jar.has('mungsan-recent-auth'));});
test('deletion targets current user and clears proofs',async()=>{const f=fixture();assert.deepEqual(await f.call(),{status:200,ok:true});assert.deepEqual(f.state.deleted,['member']);assert.equal(f.state.signouts,1);assert.equal(f.jar.size,0);});
test('cleanup failure after deletion does not pretend deletion failed',async()=>{for(const opts of [{signoutThrows:true},{signoutError:true},{cookieThrows:true}]){const f=fixture(opts);assert.equal((await f.call()).status,200);assert(f.state.logs.length);}});
test('password reauthentication uses server email and issues fresh proof',async()=>{const f=fixture({noProof:true});assert.equal((await f.call('reauth',{method:'password',password:'example-password',captcha:'test'})).status,200);assert.deepEqual(f.state.passwords[0],{email:'member@example.com',password:'example-password'});assert(await f.load('lib/account-auth.ts').recentAuth('member',f.token));});
test('failed password, mismatched user, captcha and identity injection cannot issue proof',async()=>{
 for(const options of [{passwordError:true},{wrongUser:true},{badCaptcha:true}]){const f=fixture(options);assert.notEqual((await f.call('reauth',{method:'password',password:'example-password',captcha:'test'})).status,200);assert(!f.jar.has('mungsan-recent-auth'));}
 const f=fixture({noProof:true});assert.equal((await f.call('reauth',{method:'google',user_id:'other'})).status,400);assert.equal(f.jar.size,0);
});
test('Google confirmation binds initiating identity and consumes challenge once',async()=>{
 const f=fixture();await f.call('reauth',{method:'google'});assert(!f.jar.has('mungsan-recent-auth'));assert.equal(f.state.oauth[0].options.queryParams.prompt,'select_account');const auth=f.load('lib/account-auth.ts');assert.equal(await auth.completeGoogleReauth('other',f.token),false);assert(!f.jar.has('mungsan-recent-auth'));
 await f.call('reauth',{method:'google'});assert.equal(await auth.completeGoogleReauth('member',f.token),true);assert(await auth.recentAuth('member',f.token));assert.equal(await auth.completeGoogleReauth('member',f.token),false);assert(!f.jar.has('mungsan-recent-auth'));
});
test('reauth itself rejects foreign origin and unsigned visitors',async()=>{const a=fixture(),b=fixture({anonymous:true});assert.equal((await a.call('reauth',{method:'google'},'https://evil.example')).status,403);assert.equal((await b.call('reauth',{method:'google'})).status,401);assert.equal(a.state.oauth.length+b.state.oauth.length,0);});
