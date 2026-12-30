const CACHE="interviews-pwa-v10";
const SHELL=["./","./index.html","./manifest.webmanifest","./icon.svg"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("interviews-pwa-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const q=e.request;if(q.method!=="GET")return;
 const u=new URL(q.url);if(u.origin!==self.location.origin)return;
 if(q.mode==="navigate"){
  e.respondWith(fetch(q).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(q,copy));}return r;}).catch(()=>caches.match(q).then(r=>r||caches.match("./index.html"))));
  return;
 }
 e.respondWith(caches.match(q).then(hit=>hit||fetch(q).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(q,copy));}return r;})));
});