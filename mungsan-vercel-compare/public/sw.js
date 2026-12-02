/* No API, map, account, or user content is stored by this worker. */
const OFFLINE_CACHE='mungsan-offline-v1';
const OFFLINE_URL='/offline.html';
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(OFFLINE_CACHE).then(cache=>cache.add(OFFLINE_URL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('mungsan-offline-')&&key!==OFFLINE_CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||request.mode!=='navigate'||new URL(request.url).origin!==self.location.origin)return;
  if(new URL(request.url).pathname.startsWith('/api/'))return;
  event.respondWith(fetch(request).catch(async()=>{
    const cache=await caches.open(OFFLINE_CACHE);
    return await cache.match(OFFLINE_URL)||new Response('인터넷 연결을 확인한 뒤 다시 열어 주세요.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }));
});
