'use strict';
const carnet=new URL('../private-carnet/',self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>event.waitUntil((async()=>{
 let payload={};try{payload=event.data?.json()||{}}catch{}
 const test=payload.kind==='test',at=Date.now();
 const body=test?'Test serveur à '+new Date(at).toLocaleTimeString('fr-FR')+'.':payload.offset==='hour'?'Un événement approche dans une heure. Ouvrez votre carnet.':'Un événement approche. Ouvrez votre carnet.';
 let shown=false;
 try{const title=test?'Évasion · test serveur':'Évasion';await self.registration.showNotification(title,{body,icon:new URL('evasion-icon-192.png',carnet).href}).catch(()=>self.registration.showNotification(title,{body}));shown=true}
 finally{if(test){const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const c of windows)if(c.url.startsWith(carnet))c.postMessage({type:'EVASION_PUSH_TEST',at,shown})}}
})()));
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{
 const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 const existing=windows.find(c=>c.url.startsWith(carnet));
 if(existing){await existing.focus();return}
 await self.clients.openWindow(carnet)
})())});
