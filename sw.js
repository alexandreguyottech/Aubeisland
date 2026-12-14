/* Aube — fonctionnement hors ligne. Changer VERSION à chaque mise à jour. */
const VERSION='aube-3.5.0';
const FILES=['./','index.html','world.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','voix-bonjour-1.mp3','voix-bonjour-2.mp3','voix-bonjour-3.mp3','voix-bonsoir-1.mp3','voix-bonsoir-2.mp3','voix-bonsoir-3.mp3','voix-objectifs.mp3','voix-pomo-start.mp3','voix-pomo-pause.mp3','voix-pomo-fin.mp3','voix-armure.mp3'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{if(res.ok&&new URL(e.request.url).origin===location.origin){const cp=res.clone();caches.open(VERSION).then(c=>c.put(e.request,cp))}return res}).catch(()=>caches.match('index.html'))))});
