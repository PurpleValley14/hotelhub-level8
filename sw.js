/* HotelHub 8.0.0. Cache only this release's public static shell. */
'use strict';
const RELEASE='8.0.0';
const BASE=new URL(self.registration.scope);
const PREFIX='hotelhub-static:'+BASE.href+':';
const CACHE=PREFIX+RELEASE;
const PUBLIC_FILES=['index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
const STATIC=new Set(PUBLIC_FILES.map(x=>new URL(x,BASE).href));
const INDEX=new URL('index.html',BASE).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([...STATIC].map(url=>new Request(url,{cache:'reload',credentials:'omit',redirect:'error'})));
  // A replacement worker waits until the user closes other clients or requests update.
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{
  if(event.data?.type==='ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  // No API, POST, credential-bearing request, cross-origin link or query is cached.
  if(r.method!=='GET'||u.origin!==BASE.origin||u.search||r.headers.has('authorization')||r.headers.has('apikey'))return;
  let key=(r.mode==='navigate'&&(u.href===BASE.href||u.href===INDEX))?INDEX:u.href;
  if(!STATIC.has(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const saved=await cache.match(key);
    if(saved)return saved;
    // A missing cache entry requires network; do not dynamically cache unknown responses.
    return fetch(r,{cache:'no-store'});
  })());
});
