// Opens from the phone's own copy at once (so it works on a plane), then fetches any newer
// version in the background for next time.
const CACHE='last-run-3';
const FILES=['./','net.js','manifest.webmanifest','vendor/mqtt.esm.js','vendor/qrcode.js','fonts/paytone-one-latin-400-normal.woff2','fonts/figtree-latin-500-normal.woff2','fonts/figtree-latin-700-normal.woff2','fonts/figtree-latin-800-normal.woff2','icons/icon-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('last-run-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),hit=await c.match(e.request,{ignoreSearch:true});
    const net=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}
    return net;
  })());
});
