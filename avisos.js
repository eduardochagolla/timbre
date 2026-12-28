/* Recordatorios con la app cerrada. ntfy.sh guarda la hora y un código al azar; los títulos se quedan en el teléfono. */
(g=>{
const BASE='https://ntfy.sh',LLAVE='BEMjM0sNxh41x0a6Lz3YaqkJ7AUhZefxsOQgw-at69i0fM1CybVBcj7-QQXf4N_tPCgFnOXdRbQ5jrSrr9Yg9Lc',H=36e5,VENTANA=71*H,GRACIA=3e5;
let bd=null,corre=null,otra=false;
const db=()=>bd=bd||new Promise((si,no)=>{const r=indexedDB.open('timbre',2);r.onupgradeneeded=()=>{for(const s of['fotos','avisos'])if(!r.result.objectStoreNames.contains(s))r.result.createObjectStore(s)};r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();bd=null};si(d)};r.onerror=()=>{bd=null;no(r.error)}});
const caja=async(t,m,f)=>{const d=await db();return new Promise((si,no)=>{const x=d.transaction(t,m),q=f(x.objectStore(t));x.oncomplete=()=>si(q?.result);x.onerror=x.onabort=()=>no(x.error)})};
const lee=k=>caja('avisos','readonly',s=>s.get(k)),pone=(k,v)=>caja('avisos','readwrite',s=>s.put(v,k));
const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const F=(f,h='00:00')=>{const[a,b,c]=f.split('-').map(Number),[x,y]=h.split(':').map(Number);return new Date(a,b-1,c,x,y)};
const hora=d=>(d.getHours()%12||12)+':'+p2(d.getMinutes())+(d.getHours()<12?' a.m.':' p.m.'),MS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function veces(t,desde,hasta){const o=F(t.f,t.h||'00:00');if(!t.r)return+o>=desde&&+o<=hasta?[+o]:[];const r=[];
 for(let n=0;n<4000;n++){let d;if(t.r==='diario'||t.r==='semanal'){d=new Date(o);d.setDate(o.getDate()+n*(t.r==='diario'?1:7))}else{const m=t.r==='mensual'?n:12*n;d=new Date(o.getFullYear(),o.getMonth()+m,1,o.getHours(),o.getMinutes());d.setDate(Math.min(o.getDate(),new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))}
  if(+d>hasta)break;if(+d>=desde)r.push(+d)}return r}
const delDia=(L,d)=>{const a=+F(iso(d)),b=+new Date(d.getFullYear(),d.getMonth(),d.getDate(),23,59);return L.filter(t=>veces(t,a,b).length)};
function plan(L,c,ya){const W=[];
 for(const t of L){if(!t.h||t.a<0)continue;for(const v of veces(t,ya-GRACIA,ya+VENTANA+t.a*6e4)){let ts=v-t.a*6e4;if(ts<ya-GRACIA)ts=v;if(ts>ya+VENTANA)continue;const d=new Date(v);W.push([t.id+'_'+Math.round(ts/6e4).toString(36),{ts,id:t.id,t:t.t,b:ts===v?'Es la hora: '+hora(d):(iso(d)===iso(new Date(ts))?'Hoy a las ':'Mañana a las ')+hora(d)}])}}
 if(c.resumen){for(let i=0;i<4;i++){const d=new Date(ya);d.setDate(d.getDate()+i);const ts=+F(iso(d),c.hora||'08:00');if(ts>=ya-GRACIA&&ts<=ya+VENTANA&&delDia(L,d).length)W.push(['r_'+iso(d),{ts,r:1}])}
  if(!W.some(([,w])=>w.ts>ya)){const s=L.flatMap(t=>veces(t,ya,ya+14*24*H).slice(0,1).map(v=>[v,t])).sort((a,b)=>a[0]-b[0])[0];if(s){const d=new Date(ya);d.setDate(d.getDate()+2);const q=new Date(s[0]);W.push(['k_'+iso(d),{ts:+F(iso(d),'09:00'),id:s[1].id,t:'Se acerca: '+s[1].t,b:'Es el '+q.getDate()+' de '+MS[q.getMonth()]+(s[1].h?', '+hora(q):'')}])}}}
 for(const[k,w]of Object.entries(c.extra||{}))if(w.ts>ya-GRACIA)W.push([k,w]);
 return new Map(W.sort((a,b)=>a[1].ts-b[1].ts).slice(0,45))}
const pide=async(u,o)=>{const r=await fetch(BASE+u,{keepalive:true,...o});if(!r.ok)throw new Error('ntfy '+r.status);return r};
async function haz(){let c=await lee('cfg');if(!c?.on||!c.sub)return;const L=await lee('lista')||[],ya=Date.now(),W=plan(L,c,ya),ant=c.puestos||{},nuevos=[...W.keys()].filter(k=>!(k in ant)),sobra=Object.keys(ant).some(k=>ant[k].ts>ya-GRACIA&&!W.has(k));
 if(!nuevos.length&&!sobra&&ya-(c.visto||0)<20*H)return;
 const hechos={...ant};let falla=null;
 try{for(const k of nuevos){const w=W.get(k);await pide('/'+c.secreto+'_'+k+'?at='+Math.round(Math.max(w.ts,Date.now()+12e3)/1000),{method:'POST',body:'Timbre'});hechos[k]=w}
  await pide('/v1/webpush',{method:'POST',body:JSON.stringify({...c.sub,topics:[...W.keys()].map(k=>c.secreto+'_'+k)})})}catch(e){falla=e}
 c=await lee('cfg');if(!c)return;c.puestos=falla?hechos:Object.fromEntries(W);if(!falla)c.visto=ya;await pone('cfg',c);if(falla)throw falla}
const programa=()=>{if(corre){otra=true;return corre}corre=haz().finally(()=>{corre=null;if(otra){otra=false;programa().catch(()=>{})}});return corre};
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat(-s.length&3)),c=>c.charCodeAt(0));
const ficha=s=>{const j=s.toJSON();return{endpoint:j.endpoint,auth:j.keys.auth,p256dh:j.keys.p256dh}};
async function activa(){const p=await Notification.requestPermission();if(p!=='granted')return p;const reg=await navigator.serviceWorker.ready;let k=LLAVE;try{k=(await(await fetch(BASE+'/v1/config')).json()).web_push_public_key||k}catch{}
 const v=await reg.pushManager.getSubscription();if(v)await v.unsubscribe();const s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(k)}),c=await lee('cfg')||{};
 await pone('cfg',{resumen:true,hora:'08:00',secreto:'tmb'+[...crypto.getRandomValues(new Uint8Array(20))].map(b=>(b%36).toString(36)).join(''),...c,on:true,sub:ficha(s),puestos:{},visto:0});await programa();return p}
async function apaga(){const c=await lee('cfg');if(!c)return;await pone('cfg',{...c,on:false,puestos:{}});try{await pide('/v1/webpush',{method:'POST',body:JSON.stringify({...c.sub,topics:[]})})}catch{}try{await(await(await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe()}catch{}}
async function prueba(){const c=await lee('cfg');c.extra={['x_'+Date.now().toString(36)]:{ts:Date.now()+15e3,t:'Timbre funciona',b:'Así llegarán tus recordatorios.'}};await pone('cfg',c);await programa()}
async function revisa(){const c=await lee('cfg');if(!c?.on)return c;const s=await(await navigator.serviceWorker.ready).pushManager.getSubscription();if(!s||Notification.permission!=='granted'){c.on=false;c.perdido=true;await pone('cfg',c)}else if(s.endpoint!==c.sub.endpoint){c.sub=ficha(s);c.visto=0;await pone('cfg',c)}return c}
g.Avisos={caja,lee,pone,programa,activa,apaga,prueba,revisa,delDia,plan}})(self);
