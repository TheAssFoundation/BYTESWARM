'use strict';

// BYTE SWARM offline service worker — 0.9.248
// Network-first keeps online launches fresh. Every successful same-origin response is
// mirrored into a versioned cache under a canonical URL with the runtime _bs token removed,
// so an offline launch can reuse the exact deployed bytes without inventing a network URL.

const BS_SW_VERSION='0.9.251';
const BS_CACHE=`byte-swarm-offline-${BS_SW_VERSION}`;
const BS_MANIFEST='/offline-manifest.json';

function bsCanonical(input){
 const u=new URL(typeof input==='string'?input:input.url,self.location.origin);
 if(u.origin!==self.location.origin)return null;
 u.searchParams.delete('_bs');
 u.hash='';
 return u.pathname+(u.search||'');
}
async function bsPut(cache,key,response){
 if(!key||!response||!response.ok)return;
 try{await cache.put(key,response.clone())}catch(_){ }
}
async function bsFetchAndCache(cache,path,{required=false}={}){
 try{
  const res=await fetch(new Request(path,{cache:'reload',credentials:'same-origin'}));
  if(!res.ok)throw new Error(`HTTP ${res.status} for ${path}`);
  await bsPut(cache,bsCanonical(path),res);
  return true
 }catch(err){
  if(required)throw err;
  console.warn('BYTE SWARM optional offline cache miss:',path,err);
  return false
 }
}
async function bsReadManifest(){
 const res=await fetch(new Request(BS_MANIFEST,{cache:'no-store',credentials:'same-origin'}));
 if(!res.ok)throw new Error(`Offline manifest HTTP ${res.status}`);
 return res.json()
}
async function bsWarm(paths,{required=false}={}){
 const cache=await caches.open(BS_CACHE),list=[...new Set((paths||[]).filter(Boolean))];
 const concurrency=6;
 let cursor=0;
 async function worker(){
  while(cursor<list.length){const i=cursor++;await bsFetchAndCache(cache,list[i],{required})}
 }
 await Promise.all(Array.from({length:Math.min(concurrency,Math.max(1,list.length))},worker));
}
async function bsWarmManifest({critical=true,optional=false}={}){
 const manifest=await bsReadManifest(),jobs=[];
 if(critical)jobs.push(...(manifest.critical||[]));
 if(optional)jobs.push(...(manifest.optional||[]));
 await bsWarm(jobs,{required:critical&&!optional});
}

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  // The app shell and critical gameplay pack must finish caching before this worker may
  // become the offline controller. This prevents a half-installed PWA from claiming ready.
  await bsWarmManifest({critical:true,optional:false});
  await self.skipWaiting();
 })());
});

self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('byte-swarm-offline-')&&k!==BS_CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
  // Best effort: fill the rest of the game so more stages/audio work even before they are
  // visited. Quota/network failures here never invalidate the already-complete core pack.
  try{await bsWarmManifest({critical:false,optional:true})}catch(err){console.warn('BYTE SWARM optional offline warm failed:',err)}
 })());
});

self.addEventListener('message',event=>{
 if(event.data?.type!=='BYTE_SWARM_WARM_OFFLINE')return;
 event.waitUntil(bsWarmManifest({critical:false,optional:true}).catch(err=>console.warn('BYTE SWARM optional offline warm failed:',err)));
});

self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const key=bsCanonical(req);if(!key)return;

 if(req.mode==='navigate'){
  event.respondWith((async()=>{
   const cache=await caches.open(BS_CACHE);
   try{
    const res=await fetch(req);
    if(res.ok){await bsPut(cache,'/index.html',res);await bsPut(cache,'/BYTESWARM.html',res)}
    return res
   }catch(_){
    return (await cache.match('/index.html'))||(await cache.match('/BYTESWARM.html'))||new Response('BYTE SWARM OFFLINE CACHE IS NOT READY',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})
   }
  })());
  return
 }

 event.respondWith((async()=>{
  const cache=await caches.open(BS_CACHE),cached=await cache.match(key);
  try{
   const res=await fetch(req);
   if(res.ok)await bsPut(cache,key,res);
   return res
  }catch(err){
   if(cached)return cached;
   throw err
  }
 })());
});
