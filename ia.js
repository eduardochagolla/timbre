window.timbre={
 clave(v){try{if(v===undefined)return localStorage.getItem('timbre.gemini')||'';v?localStorage.setItem('timbre.gemini',v):localStorage.removeItem('timbre.gemini')}catch{return''}},
 modelo:'',
 async pide(cuerpo,signal){
  const k=this.clave(),lista=[...new Set([this.modelo,'gemini-flash-latest','gemini-3.6-flash','gemini-3.5-flash-lite','gemini-3.1-flash-lite'])].filter(Boolean);
  for(const m of lista){let r;
   try{r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent',{method:'POST',signal,headers:{'content-type':'application/json','x-goog-api-key':k},body:JSON.stringify(cuerpo)})}
   catch(e){throw{code:signal?.aborted?'cancelled':'upstream_error'}}
   if(r.status===404)continue;
   if(r.status===429)throw{code:'rate_limited'};
   if(r.status===401||r.status===403||r.status===400)throw{code:'clave'};
   if(!r.ok)throw{code:'upstream_error'};
   this.modelo=m;const j=await r.json();return(j.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('')}
  throw{code:'upstream_error'}},
 foto(f){return new Promise((si,no)=>{const u=URL.createObjectURL(f),i=new Image;i.onload=()=>{const e=Math.min(1,1400/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*e);c.height=Math.round(i.height*e);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);si({inline_data:{mime_type:'image/jpeg',data:c.toDataURL('image/jpeg',.82).split(',')[1]}})};i.onerror=()=>{URL.revokeObjectURL(u);no({code:'image_rejected'})};i.src=u})}
};
{const lee=async(texto,o={})=>{if(!navigator.onLine)throw{code:'sin_red'};if(!timbre.clave())throw{code:'sin_clave'};
  const fotos=await Promise.all([...(o.images||[])].map(f=>timbre.foto(f)));
  const s=await timbre.pide({contents:[{role:'user',parts:[...fotos,{text:texto}]}],generationConfig:{responseMimeType:'application/json',temperature:.2}},o.signal);
  try{return JSON.parse(s)}catch{const m=s.match(/[\[{][\s\S]*[\]}]/);if(m)try{return JSON.parse(m[0])}catch{}throw{code:'invalid_json'}}};
 const sample={json:lee,limits:async()=>({images:{maxCount:4,mediaTypes:['image/jpeg','image/png','image/webp']}})};
 const downloads={async save({filename,data}){const tipo=filename.endsWith('.ics')?'text/calendar':'application/json',f=new File([data],filename,{type:tipo});
  if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({files:[f]});return{status:'saved'}}catch(e){if(e.name==='AbortError')throw{code:'declined'}}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return{status:'saved'}}};
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null,est='idle';const oE=[],oP=[],oF=[],pasa=(s,reason)=>{est=s;oE.forEach(f=>f({state:s,reason}))};
 const dictation=SR?{active:()=>est!=='idle',start:()=>new Promise((si,no)=>{const r=rec=new SR;let falla='';r.lang='es-MX';r.continuous=true;r.interimResults=true;
  r.onstart=()=>{pasa('listening');si()};
  r.onresult=e=>{let p='';for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript.trim();if(!t)continue;if(e.results[i].isFinal)oF.forEach(f=>f({text:' '+t}));else p+=' '+t}oP.forEach(f=>f({text:p.trim()}))};
  r.onerror=e=>{falla={'not-allowed':'not_granted','service-not-allowed':'unavailable','language-not-supported':'unavailable'}[e.error]||'upstream_error';no({code:falla})};
  r.onend=()=>{pasa('idle');no({code:'stopped'})};
  pasa('starting');try{r.start()}catch{pasa('idle');no({code:'unavailable'})}}),stop:async()=>rec?.stop(),onState:f=>oE.push(f),onPartial:f=>oP.push(f),onFinal:f=>oF.push(f)}:null;
 window.claude={use:async n=>({sample:timbre.clave()?sample:null,downloads,dictation})[n]||null};
 window.timbreIA=sample}
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
navigator.storage?.persist?.().catch(()=>{});
