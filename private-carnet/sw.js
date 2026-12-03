const CACHE='carnet-public-shell-v11.0';
const scope=self.registration.scope;
const shell=new URL('index.html',scope).href;
const atlas=new URL('../index.html',scope).href;
const assets=['app.js?v=10.5','offline.js?v=10.5','manifest.webmanifest'].map(p=>new URL(p,scope).href);
const permitted=new Set([shell,...assets,atlas]);
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll([shell,...assets].map(url=>new Request(url,{cache:'reload',credentials:'omit'})));try{await cache.add(new Request(atlas,{cache:'reload',credentials:'omit'}))}catch{}await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(k=>k.startsWith('carnet-public-shell-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})()));
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET')return;const url=new URL(req.url);const samePage=url.origin===self.location.origin&&[new URL(scope).pathname,new URL(shell).pathname,new URL('offline.html',scope).pathname].includes(url.pathname);if(req.mode==='navigate'&&samePage){event.respondWith((async()=>{const c=await caches.open(CACHE);const hit=await c.match(shell);if(hit)return hit;return fetch(shell,{credentials:'omit',cache:'no-store'})})());return}if(!permitted.has(url.href))return;event.respondWith((async()=>{const c=await caches.open(CACHE);const hit=await c.match(url.href);return hit||fetch(req)})())});
