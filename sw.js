// Keeps the game working without a connection: every file is saved on first visit.
const V='main-character-v1';
const FILES=['./','index.html','game.js','manifest.webmanifest','icon-192.png','icon-512.png','art/button.png','art/cheese.png','art/crayon.png','art/crumb.png','art/eye.png','art/gaegu.woff2','art/heart.png','art/heart0.png','art/mouse.png','art/paper.png','art/road1.png','art/road2.png','art/rock.png','art/t_cheese.png','art/t_main.png','art/t_road.png','art/t_rock.png','art/t_trees.png','art/tree1.png','art/tree2.png',];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok){const copy=n.clone();caches.open(V).then(c=>c.put(e.request,copy))}return n})))});
