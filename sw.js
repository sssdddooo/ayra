/* ayra: офлайн-режим для всего приложения */
const V='ayra-all-v2';
const CORE=['./','./index.html','./ayra.css','./health.html','./train.html','./finance.html','./zxing.min.js','./manifest.json','./apple-touch-icon.png','./icon-192.png','./icon-512.png'];
const LIBS=['fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  /* страницы ayra: свежая версия из интернета, без связи — сохранённая копия */
  if(u.origin===location.origin){
    e.respondWith((async()=>{
      const c=await caches.open(V);
      try{
        const res=await Promise.race([fetch(r),new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),4000))]);
        if(res&&res.ok)c.put(r,res.clone());
        return res;
      }catch(err){
        const m=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('./index.html'):null);
        if(m)return m;throw err;
      }
    })());
    return;
  }
  /* шрифт: из копии, если есть */
  if(LIBS.includes(u.hostname)){
    e.respondWith((async()=>{const c=await caches.open(V);const m=await c.match(r);if(m)return m;const res=await fetch(r);if(res.ok||res.type==='opaque')c.put(r,res.clone());return res})());
  }
});
