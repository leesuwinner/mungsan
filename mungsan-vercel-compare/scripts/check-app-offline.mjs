import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=await readFile(new URL('../public/sw.js',import.meta.url),'utf8');
const handlers={},added=[],removed=[];
let networkResult=new Response('online'),networkError=false;
const cache={add:async url=>added.push(url),match:async()=>new Response('offline')};
const context={URL,Response,fetch:async()=>{if(networkError)throw Error('offline');return networkResult;},
 caches:{open:async()=>cache,keys:async()=>['mungsan-offline-v0','unrelated-cache','mungsan-offline-v1'],delete:async name=>removed.push(name)},
 self:{location:{origin:'https://mungsan-web-compare.vercel.app'},addEventListener:(name,fn)=>{handlers[name]=fn;},skipWaiting:async()=>{},clients:{claim:async()=>{}}}};
vm.runInNewContext(source,context);
let task;
handlers.install({waitUntil:p=>{task=p;}});await task;
assert.deepEqual(added,['/offline.html']);
handlers.activate({waitUntil:p=>{task=p;}});await task;
assert.deepEqual(removed,['mungsan-offline-v0']);
function request(path,method='GET',mode='navigate'){
 let response;
 handlers.fetch({request:{url:new URL(path,context.self.location.origin).href,method,mode},respondWith:p=>{response=p;}});
 return response;
}
for(const [url,method,mode] of [['/api/account','GET','navigate'],['/api/place-reports','POST','cors'],['/account','GET','cors'],['https://accounts.google.com','GET','navigate']])assert.equal(request(url,method,mode),undefined);
assert.equal(await (await request('/account')).text(),'online');
networkResult=new Response('server error',{status:500});
assert.equal((await request('/')).status,500);
networkError=true;
assert.equal(await (await request('/community')).text(),'offline');
assert.deepEqual(added,['/offline.html']);
console.log('PASS: only generic offline HTML cached; API/write/external requests untouched; network responses preserved.');
