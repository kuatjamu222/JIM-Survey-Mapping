const C='jim-app-v1',T='jim-tiles-v1';
const A=['./','./index.html','./style.css','./app.js','./manifest.json','./icon.svg',
'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css','https://cdnjs.cloudflare.com/ajax/libs/leaflet.draw/1.0.4/leaflet.draw.css',
'https://cdn.tailwindcss.com/3.4.17','https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js','https://cdnjs.cloudflare.com/ajax/libs/leaflet.draw/1.0.4/leaflet.draw.js',
'https://cdnjs.cloudflare.com/ajax/libs/proj4js/2.9.2/proj4.js','https://cdn.jsdelivr.net/npm/@turf/turf@6.5.0/turf.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
'https://cdn.jsdelivr.net/npm/shpjs@4.0.4/dist/shp.min.js','https://cdn.jsdelivr.net/npm/@mapbox/togeojson@0.16.0/togeojson.js','https://cdnjs.cloudflare.com/ajax/libs/FileSaver.js/2.0.5/FileSaver.min.js',
'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>Promise.allSettled(A.map(u=>c.add(u)))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==T).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const isTile=u=>/tile|\/vt\/|MapServer|basemaps|virtualearth|opentopomap/.test(u);
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
e.respondWith(caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'}).then(r=>r||fetch(e.request).then(res=>{
if(res.ok||res.type==='opaque'){const cl=res.clone();caches.open(isTile(e.request.url)?T:C).then(c=>c.put(e.request,cl))}return res})
.catch(()=>e.request.mode==='navigate'?caches.match('./index.html'):new Response('',{status:504}))))});
