// Guarda la app en el teléfono para que abra sin internet y muestra los recordatorios.
importScripts('avisos.js');
const V='timbre-3',ARCHIVOS=['./','index.html','app.js','ia.js','avisos.js','manifest.json','icono.png'];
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
self.addEventListener('push',e=>e.waitUntil((async()=>{
  let t='Tienes un recordatorio',b='Toca para verlo.',id='',tag='timbre';
  try{
    const d=e.data.json(),c=await Avisos.lee('cfg'),k=(d.message?.topic||'').slice(c.secreto.length+1),w=c.puestos?.[k];
    if(d.event==='subscription_expiring'){t='Abre Timbre';b='Así seguirán llegando tus recordatorios.'}
    else if(w?.r||k.startsWith('r_')){const l=Avisos.delDia(await Avisos.lee('lista')||[],new Date());tag=k;t=l.length?(l.length>1?'Hoy tienes '+l.length+' tareas':'Hoy tienes 1 tarea'):'Buenos días';b=l.length?l.slice(0,4).map(x=>x.t).join(', ')+(l.length>4?' y '+(l.length-4)+' más':''):'No te queda nada para hoy.'}
    else if(w){t=w.t;b=w.b;id=w.id||'';tag=k}
  }catch{}
  await self.registration.showNotification(t,{body:b,tag,icon:'icono.png',data:{id}});
  await Avisos.programa().catch(()=>{});
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();const id=e.notification.data?.id||'';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l.find(x=>x.url.startsWith(self.registration.scope));if(c){c.postMessage({abre:id});return c.focus()}return self.clients.openWindow('./'+(id?'?t='+encodeURIComponent(id):''))}))});
