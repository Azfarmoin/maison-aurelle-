const V="aurelle-v1",OFFLINE="/offline.html";
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.add(OFFLINE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||r.mode!=="navigate")return;e.respondWith(fetch(r).catch(()=>caches.match(OFFLINE)))});
