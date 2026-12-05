'use strict';
if(typeof document==='undefined'){
 self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
 self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
}else{
 const status=document.getElementById('status'),button=document.getElementById('test'),cleanup=document.getElementById('cleanup');
 const base=new URL('./',location.href).href;
 const report=s=>status.textContent=s;
 button.onclick=async()=>{
  button.disabled=true;
  try{
   if(!('Notification' in window)||!('serviceWorker' in navigator))throw Error('Notifications non prises en charge.');
   if(Notification.permission!=='granted')throw Error('Autorisation actuelle : '+Notification.permission+'. Utilise Samsung Internet et vérifie que le domaine est autorisé.');
   const reg=await navigator.serviceWorker.register('./test.js',{scope:base});
   if(reg.scope!==base)throw Error('Périmètre du test inattendu.');
   const active=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Activation du test non confirmée.')),10000))]);
   if(active.scope!==base)throw Error('Un autre service worker contrôle la page. Ferme puis rouvre cet onglet.');
   await active.showNotification('Évasion — diagnostic indépendant',{body:'Test simple, '+new Date().toLocaleTimeString('fr-FR')});
   const list=await active.getNotifications();
   report('Notification créée. Présente dans le navigateur : '+(list.some(n=>n.title==='Évasion — diagnostic indépendant')?'oui':'non')+'. Vérifie maintenant le volet Android.');
  }catch(e){report(e.message||'Test non confirmé.')}finally{button.disabled=false}
 };
 cleanup.onclick=async()=>{
  const reg=await navigator.serviceWorker.getRegistration(base);
  if(reg?.scope===base){for(const n of await reg.getNotifications())n.close();await reg.unregister()}
  report('Test nettoyé. Le carnet et ses autorisations sont inchangés.');
 };
 report('Autorisation actuelle : '+(typeof Notification==='undefined'?'non prise en charge':Notification.permission)+'.');
}