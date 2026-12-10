/* Meglerstatistikk – gjør appen tilgjengelig uten nett. Versjon mk-7aa3230ca612 */
const V='mk-7aa3230ca612';
const FILES=[
 "bilder/kosinus_av_b.webp",
 "bilder/kosinus_av_c.webp",
 "bilder/kosinus_av_o.webp",
 "bilder/kosinus_b.webp",
 "bilder/kosinus_c.webp",
 "bilder/kosinus_o.webp",
 "ikoner/apple-touch-icon.png",
 "ikoner/favicon.png",
 "ikoner/ikon-192.png",
 "ikoner/ikon-512.png",
 "ikoner/ikon-maskable-512.png",
 "./",
 "manifest.webmanifest",
 "program/data.js",
 "program/html2canvas.min.js",
 "program/jspdf.umd.min.js",
 "program/oppdater.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
/* egne filer: hent fra nett når det går (nyeste versjon), ellers fra lageret. SSB og Norges Bank røres ikke. */
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r})
  .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('./'):undefined))))});
