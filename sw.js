const V='sidamping-v7',ASET=['./','index.html','app.html','style.css','app.js','config.js','manifest.json','icon-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(ASET)));});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
/* hanya berkas statis yang di-cache; data API (POST) selalu dari server */
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.hostname.endsWith('google.com'))return;
 e.respondWith(caches.open(V).then(async c=>{
  const ada=await c.match(e.request);
  const baru=fetch(e.request).then(r=>{if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r;});
  if(ada){e.waitUntil(baru.catch(()=>{}));return ada;}
  return baru;
 }));
});