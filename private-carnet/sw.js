const VERSION='19.13';
const CACHE='carnet-public-shell-v'+VERSION;
const scope=self.registration.scope;
const shell=new URL('index.html',scope).href;
const atlas=new URL('../index.html',scope).href;
const assets=['app.js?v='+VERSION,'offline.js?v='+VERSION,'manifest.webmanifest','evasion-icon-192.png','evasion-icon-512.png','evasion-logo-v0.png','evasion-tropical-night.svg','evasion-tropical.svg','explorer-map.js?v='+VERSION,'vendor/openlayers/ol.js','vendor/openlayers/ol.css','design-v1.css?v='+VERSION,'document-preview.mjs?v='+VERSION].map(p=>new URL(p,scope).href);
const permitted=new Set([shell,...assets,atlas]);
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll([shell,...assets].map(url=>new Request(url,{cache:'reload',credentials:'omit'})));const html=await (await cache.match(shell)).text();const sources=await Promise.all(assets.slice(0,2).map(async url=>(await cache.match(url)).text()));if(!html.includes('data-release="'+VERSION+'"')||!html.includes('design-v1.css?v='+VERSION+'"')||sources.some(source=>!source.startsWith('// CARNET_RELEASE:'+VERSION+'\n'))){await caches.delete(CACHE);throw Error('Version incomplète ou incohérente')}try{await cache.add(new Request(atlas,{cache:'reload',credentials:'omit'}))}catch{}await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{if(event.data?.type==='CARNET_VERSION')event.ports[0]?.postMessage({version:VERSION})});
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET')return;const url=new URL(req.url);const samePage=url.origin===self.location.origin&&[new URL(scope).pathname,new URL(shell).pathname,new URL('offline.html',scope).pathname].includes(url.pathname);if(req.mode==='navigate'&&samePage){event.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(shell)||fetch(shell,{credentials:'omit',cache:'no-store'})})());return}if(!permitted.has(url.href)){if(url.origin===self.location.origin&&['app.js','offline.js','explorer-map.js','design-v1.css'].some(p=>url.pathname===new URL(p,scope).pathname)&&/^\d+\.\d+$/.test(url.searchParams.get('v')||'')){event.respondWith((async()=>{const key='carnet-public-shell-v'+url.searchParams.get('v');if((await caches.keys()).includes(key)){const hit=await (await caches.open(key)).match(req);if(hit)return hit}return fetch(req)})())}return}event.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(url.href)||fetch(req)})())});

self.addEventListener('push',event=>event.waitUntil((async()=>{
 let payload={};try{payload=event.data?.json()||{}}catch{}
 const test=payload.kind==='test',at=Date.now();
 const body=test?'Test serveur à '+new Date(at).toLocaleTimeString('fr-FR')+'.':payload.offset==='hour'?'Un événement approche dans une heure. Ouvrez votre carnet.':'Un événement approche. Ouvrez votre carnet.';
 const options={body};
 let shown=false;
 try{const title=test?'Évasion · test serveur':'Évasion';await self.registration.showNotification(title,{...options,icon:new URL('evasion-icon-192.png',scope).href}).catch(()=>self.registration.showNotification(title,options));shown=true}
 finally{if(test){const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const c of windows)if(c.url.startsWith(scope))c.postMessage({type:'EVASION_PUSH_TEST',at,shown})}}
})()));
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{
 const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 const existing=windows.find(c=>c.url.startsWith(scope));
 if(existing){await existing.focus();return}
 await self.clients.openWindow(scope)
})())});
