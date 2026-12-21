/** Sólo recursos públicos; los datos financieros permanecen en IndexedDB/Supabase. */
export function codigoWorker(revision, rutas) {
  return `const CACHE='skyward-shell-${revision}';
const BASICOS=${JSON.stringify(rutas)};
self.addEventListener('install', e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASICOS))));
self.addEventListener('activate', e=>e.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('skyward-shell-')&&k!==CACHE).map(k=>caches.delete(k)))),self.clients.claim()])));
self.addEventListener('message', e=>{if(e.data==='ACTIVAR')self.skipWaiting()});
self.addEventListener('fetch', e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin)return;
 if(r.mode==='navigate'){
  e.respondWith(fetch(r).catch(async()=>await caches.match('/index.html')||Response.error()));return;
 }
 if(!u.pathname.startsWith('/assets/')&&!u.pathname.startsWith('/icons/')&&u.pathname!=='/manifest.webmanifest')return;
 e.respondWith((async()=>{
  let c;try{c=await caches.open(CACHE)}catch{}
  const key=u.pathname;
  let hit;try{hit=await c?.match(key)}catch{}
  if(hit)return hit;
  const response=await fetch(r);
  if(response.ok&&response.type==='basic')try{await c?.put(key,response.clone())}catch{}
  return response;
 })());
});`
}
