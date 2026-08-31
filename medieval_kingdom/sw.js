const CACHE='medieval-kingdom-v1';
const FILES=[
  './',
  './index.html',
  './battle.html',
  './battle-engine.js',
  './battle-scene.js',
  './battle-ui.js',
  './kingdom-war.js',
  './ai/ai1.js',
  './ai/ai2.js',
  './ai/ai3.js',
  './ai/brain.js',
  './assets/hero.glb',
  './manifest.json'
];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>
    Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))
  ).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  e.respondWith(
    caches.match(e.request).then(r=>{
      if(r)return r;
      return fetch(e.request).then(res=>{
        const copy=res.clone();
        caches.open(CACHE).then(c=>c.put(e.request,copy));
        return res;
      }).catch(()=>caches.match('./index.html'));
    })
  );
});