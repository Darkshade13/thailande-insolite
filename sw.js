'use strict';
const CACHE='thailand-atlas-v33';
const ROOT=new URL('./',self.registration.scope);
const FILES=['index.html','atelier-photos.html','manifest.webmanifest','icon-192.png','icon-512.png','thailande_432_lieux.csv'];
const URLS=FILES.map(f=>new URL(f,ROOT).href);
const ALLOWED=new Set(URLS);
function cacheKey(request){const u=new URL(request.url);if(u.origin!==ROOT.origin)return null;u.search='';u.hash='';if(u.href===ROOT.href)return new URL('index.html',ROOT).href;return ALLOWED.has(u.href)?u.href:null}
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(URLS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('thailand-atlas-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET')return;const key=cacheKey(req);if(!key)return;
event.respondWith((async()=>{const cache=await caches.open(CACHE);const html=key.endsWith('.html');if(!html){const hit=await cache.match(key);if(hit)return hit}
try{const response=await fetch(req,{signal:AbortSignal.timeout(7000)});if(!response.ok)throw Error('HTTP '+response.status);if(response.type==='basic'&&!response.redirected)await cache.put(key,response.clone());return response}catch(error){const hit=await cache.match(key);return hit||new Response('Cette ressource n’est pas encore enregistrée hors connexion.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}})())});