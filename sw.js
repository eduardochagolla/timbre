// Guarda la app en el teléfono para que abra sin internet.
const V='timbre-1',ARCHIVOS=['./','index.html','app.js','ia.js','manifest.json','icono.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(ARCHIVOS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('timbre-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
  const clave=e.request.mode==='navigate'?'index.html':e.request;
  // Abre al instante lo guardado y, si hay internet, baja la versión nueva para la próxima vez.
  const red=caches.open(V).then(c=>fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)return c.put(clave,r.clone()).then(()=>r);return r}));
  e.respondWith(caches.open(V).then(c=>c.match(clave,{ignoreSearch:true})).then(r=>r||red));
  e.waitUntil(red.catch(()=>{}));
});
