"use strict";
(function(){
 const access=document.getElementById("accessScreen"),online=document.getElementById("onlineScreen"),section=document.getElementById("cloudPanel"),onlinePanel=document.getElementById("onlinePanel"),bottomNav=document.getElementById("tripBottomNav"),auth=LabAuth;
 let wizardBack=null,tripLibraryBack=null;
 let busy=false,version=0,expiryTimer=null,activeTrip=null;const budgetViews=new Map(),planningOpen=new Map();
 function make(tag,txt){const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;return el}
 function button(txt,fn){const b=make("button",txt);b.type="button";b.onclick=fn;return b}
 function glyph(name){const ns="http://www.w3.org/2000/svg",s=document.createElementNS(ns,"svg"),paths={user:"M20 21v-2a6 6 0 0 0-6-6h-4a6 6 0 0 0-6 6v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",bell:"M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10 M10 21h4",doc:"M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6 M9 16h6",check:"M4 4h16v16H4Z M8 12l3 3 6-7",car:"M5 11l2-5h10l2 5 M3 18v-5l2-2h14l2 2v5H3 M5 18v3 M19 18v3",star:"M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z",home:"M3 11 12 3l9 8v10h-6v-6H9v6H3Z",bed:"M3 18V7 M3 15h18v6 M5 10h5v5 M10 10h8a3 3 0 0 1 3 3v2 M3 18h18",menu:"M4 6h16 M4 12h16 M4 18h16",calendar:"M8 3v4 M16 3v4 M4 10h16 M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z",wallet:"M19 8V5H5a2 2 0 0 0-2 2v12h17V8H5a1 1 0 0 1 0-2 M20 12h-5a2 2 0 0 0 0 4h5",heart:"M20.8 8.6c0 4-8.8 10-8.8 10S3.2 12.6 3.2 8.6a4.8 4.8 0 0 1 8.8-2.7 4.8 4.8 0 0 1 8.8 2.7Z",plus:"M12 5v14 M5 12h14",pin:"M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z",plane:"M3 11l8 3 6 7 2-1-3-8 5-6a2 2 0 0 0-3-3l-6 5-8-3-1 2 5 5 M3 21l4-4",chevron:"M9 5l7 7-7 7",back:"M15 5l-7 7 7 7"};s.setAttribute("viewBox","0 0 24 24");s.setAttribute("class","ui-glyph");s.setAttribute("aria-hidden","true");s.setAttribute("focusable","false");const p=document.createElementNS(ns,"path");p.setAttribute("d",paths[name]||paths.pin);p.setAttribute("fill","none");p.setAttribute("stroke","currentColor");p.setAttribute("stroke-width","1.7");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");s.append(p);return s}
 function sectionHeading(kicker,title,subtitle){const h=make("div");h.className="editorial-heading";h.append(make("span",kicker),make("h1",title));if(subtitle)h.append(make("p",subtitle));return h}
 function status(parent,txt){const p=make("p",txt);p.setAttribute("role","status");parent.append(p);return p}
 function screen(name){LabDocuments.close();if(name!=="online"){briefCache.clear();locationPromises.clear();designerCache.clear();hotelSources.clear();weatherCache.clear();seasonalPending.clear();publicPhotoMemory.clear()}document.getElementById("headerTools").hidden=name!=="online"||!auth.connected();LabVaultUI.lockActive();LabConverter.setOffline(false);access.hidden=name!=="access";online.hidden=name!=="online";hideTripNav();LabConverter.reset();window.scrollTo(0,0)}
 function hideTripNav(){bottomNav.hidden=true;bottomNav.replaceChildren();document.body.classList.remove("with-trip-nav")}
 function setTripNav(row,selected){LabDocuments.close();if(!auth.connected()||activeTrip?.id!==row.id){hideTripNav();return}bottomNav.replaceChildren();bottomNav.hidden=false;document.body.classList.add("with-trip-nav");const rail=make("div");rail.className="trip-nav-rail";const extras=make("div");extras.className="trip-nav-extras";extras.hidden=true;function tab(id,label,icon,fn){const b=button("",()=>{if(!busy&&auth.connected()&&activeTrip?.id===row.id){extras.hidden=true;fn()}});b.className="trip-nav-tab";b.append(glyph(icon),make("span",label));b.setAttribute("aria-current",selected===id?"page":"false");return b}rail.append(tab("home","Accueil","home",()=>showTripHome(row)),tab("explore","Explorer","pin",()=>showTripExplore(row)),tab("planning","Mon voyage","calendar",()=>showPlanning(row)),tab("hotels","Hôtels","bed",()=>showTripHotels(row)));const more=button("",()=>{extras.hidden=!extras.hidden;more.setAttribute("aria-expanded",String(!extras.hidden))});more.className="trip-nav-tab";more.append(glyph("menu"),make("span","Plus"));more.setAttribute("aria-expanded","false");more.setAttribute("aria-controls","tripNavExtras");extras.id="tripNavExtras";if(!["home","explore","planning","hotels"].includes(selected))more.setAttribute("aria-current","page");rail.append(more);extras.append(tab("budget","Budget","wallet",()=>showBudget(row)),tab("practical","Infos pratiques","doc",()=>showPractical(row)),tab("transport","Transports","car",()=>showTransport(row)),tab("checklist","Checklist","check",()=>showVault(row,"checklist")),tab("documents","Documents","doc",()=>showVault(row,"documents")),tab("tools","Assistant de voyage","star",()=>showTools(row)));bottomNav.append(extras,rail);bottomNav.onkeydown=e=>{if(e.key==="Escape"&&!extras.hidden){extras.hidden=true;more.setAttribute("aria-expanded","false");more.focus()}}}
 // V20.69: retry actual licensed source alternatives; keep local assets first.
 // Public guides cached for the authenticated session; no third-party image URLs introduced to the WebView.
 const briefCache=new Map();let briefQueue=Promise.resolve(),briefLast=0;

 const locationPromises=new Map();
 function photoPlace(name,context=null){const account=auth.localAccountId(),direct=M.destinationBriefRequest(name,context);if(direct||!account||!navigator.onLine)return Promise.resolve(direct);name=M.cityBase(name);const key=JSON.stringify([account,name,context?.countryCode||context?.country_code,context?.timezone,context?.currency]);if(locationPromises.has(key))return locationPromises.get(key);if(locationPromises.size>=40)locationPromises.delete(locationPromises.keys().next().value);const task=auth.searchLocations(M.cityBase(name)).then(raw=>{if(auth.localAccountId()!==account)return null;const found=M.exactCity({...(context||{}),name},M.normalizeLocationResults(raw));return found?M.destinationBriefRequest(name,found):null}).catch(()=>null);locationPromises.set(key,task);task.then(x=>{if(!x&&locationPromises.get(key)===task)locationPromises.delete(key)});return task}
 function manualKey(account,p,name,context){const id=M.photoIdentity(p);const record=typeof context?.id==="string"&&/^[a-zA-Z0-9-]{1,80}$/.test(context.id)?context.id:null;return account&&(id||record)?"evasion-lab-cover-v1:"+account+":"+(id||"record:"+record+":"+M.searchText(name)):null}
 function readManual(key){if(!key)return null;try{const p=JSON.parse(localStorage.getItem(key)||"null");return p&&typeof p.data==="string"&&p.data.length<=260000&&/^data:image\/jpeg;base64,\/[89]j\/[A-Za-z0-9+/=]+$/.test(p.data)?{name:"Photo choisie pour la destination",author:"Choix manuel",license:"Photo personnelle ou autorisée",data:p.data,manual:true,key}:null}catch{return null}}
 function chooseManual(name,context,current,reload,parent){const account=auth.localAccountId();if(!account||!current())return;const picker=make("input");picker.type="file";picker.accept="image/jpeg,image/png,image/webp";picker.hidden=true;parent.append(picker);const msg=make("small");msg.setAttribute("role","status");parent.append(msg);picker.onchange=async()=>{const file=picker.files?.[0];picker.remove();if(!file||!current()||auth.localAccountId()!==account)return;try{if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>10000000)throw Error("Choisis un JPEG, PNG ou WebP de moins de 10 Mo.");const p=context?.id?.startsWith("hotel-")?null:await photoPlace(name,context),key=manualKey(account,p,name,context);if(!current()||auth.localAccountId()!==account)return;if(!key)throw Error("Précise d’abord la ville et le pays pour mémoriser la bonne destination.");if(!confirm("Cette photo représente bien "+name+" et tu as le droit de l’utiliser ?"))return;const url=URL.createObjectURL(file);let data;try{const img=make("img");await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error("Image illisible.")),8000);img.onload=()=>{clearTimeout(timeout);resolve()};img.onerror=()=>{clearTimeout(timeout);reject(Error("Image illisible."))};img.src=url});if(img.naturalWidth<160||img.naturalHeight<100||img.naturalWidth*img.naturalHeight>50000000)throw Error("Dimensions de photo non prises en charge.");const scale=Math.min(1,960/Math.max(img.naturalWidth,img.naturalHeight));const canvas=make("canvas");canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);const ctx=canvas.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);for(const q of [.78,.62,.45,.3]){data=canvas.toDataURL("image/jpeg",q);if(data.length<=260000)break}if(!data||data.length>260000)throw Error("Photo trop volumineuse après compression.")}finally{URL.revokeObjectURL(url)}if(!current()||auth.localAccountId()!==account)return;try{localStorage.setItem(key,JSON.stringify({data}))}catch{throw Error("Stockage local plein ou indisponible. Aucune photo existante n’a été supprimée.")}reload(false)}catch(e){if(current())msg.textContent=e.message||"Impossible de choisir cette photo."}};picker.click()}
 function manualActions(parent,name,context,current,reload,photo=null){parent.append(button(photo?"Choisir une photo personnelle":"Choisir une photo",()=>chooseManual(name,context,current,reload,parent)));if(photo&&!photo.manual&&navigator.onLine)parent.append(button("Actualiser depuis Internet",()=>{if(!current())return;briefCache.clear();reload(true)}));if(photo?.manual)parent.append(button("Revenir à la recherche automatique",()=>{if(!current())return;try{localStorage.removeItem(photo.key);reload(false)}catch{}}));parent.append(make("small","Choix mémorisé sur cet appareil uniquement."))}

 function guide(name,context=null){const account=auth.localAccountId();if(!account||!name||!navigator.onLine)return Promise.resolve(null);const key=JSON.stringify([account,M.searchText(M.cityBase(name)),context?.countryCode||context?.country_code,context?.timezone,context?.currency,context?.latitude,context?.longitude]);if(briefCache.has(key))return briefCache.get(key);if(briefCache.size>=24)briefCache.delete(briefCache.keys().next().value);const task=briefQueue.then(async()=>{if(auth.localAccountId()!==account)return null;try{const p=await photoPlace(name,context);if(!p||auth.localAccountId()!==account)return null;const delay=Math.max(0,1600-(Date.now()-briefLast));if(delay)await new Promise(r=>setTimeout(r,delay));if(auth.localAccountId()!==account)return null;briefLast=Date.now();for(let i=0;i<3;i++){if(auth.localAccountId()!==account)return null;let raw;try{raw=await auth.destinationBrief(p)}catch(e){if(i===2||![429,503,504].includes(e.status)&&e.name!=="AbortError")throw e}const value=M.normalizeDestinationBrief(raw);if(value?.photo||i===2)return value;await new Promise(r=>setTimeout(r,1800*(i+1)));briefLast=Date.now()}return null}catch{return null}});briefQueue=task.catch(()=>null);briefCache.set(key,task);task.then(value=>{if(!value?.photo&&briefCache.get(key)===task)briefCache.delete(key)});return task}
 function loadPhoto(img,p,ready,failed){let objectUrl=null;let urls=[];if(p.data){try{if(typeof p.data!=="string"||p.data.length>1250000||!/^data:image\/jpeg;base64,\/[89]j\/[A-Za-z0-9+/=]+$/.test(p.data))throw Error("Invalid photo");const binary=atob(p.data.slice("data:image/jpeg;base64,".length)),bytes=new Uint8Array(binary.length);for(let n=0;n<binary.length;n++)bytes[n]=binary.charCodeAt(n);if(bytes.length<100||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)throw Error("Invalid JPEG");objectUrl=URL.createObjectURL(new Blob([bytes],{type:"image/jpeg"}));urls=[objectUrl]}catch{failed();return}}else urls=M.photoCandidates(p).map(x=>x.startsWith("photos/")?new URL(x,document.baseURI).href:x);let i=0,timer=null,finished=false;img.referrerPolicy="no-referrer";img.decoding="async";img.loading="eager";function clear(){if(timer!==null){clearTimeout(timer);timer=null}}function finish(ok){if(finished)return;finished=true;clear();img.onload=null;img.onerror=null;if(ok){try{ready()}finally{if(objectUrl)URL.revokeObjectURL(objectUrl)}}else{if(objectUrl)URL.revokeObjectURL(objectUrl);img.removeAttribute("src");failed()}}function next(){if(finished)return;clear();if(i>=urls.length){finish(false);return}timer=setTimeout(next,8000);img.src=urls[i++]}img.onload=()=>{if(img.naturalWidth<160||img.naturalHeight<100){next();return}finish(true)};img.onerror=next;next()}
 function photoCredit(p){const d=make("details");d.className="photo-source";d.append(make("summary","Crédit photo"),make("small",p.manual?"Photo choisie manuellement · enregistrée sur cet appareil":p.name+" · "+p.author+" · "+p.license+" · "+p.file+" · "+p.licenseUrl+" · recadrage"+(p.provider==="openverse"?" · Openverse / Flickr : ville et pays concordants dans les métadonnées, GPS non vérifié":p.verification==="geographic-nearby"?" · Photo géolocalisée dans les environs de la destination":"")));return d}
 const publicPhotoMemory=new Map();
 function savedPublicPhoto(p){const account=auth.localAccountId(),identity=M.photoIdentity(p),id=account&&identity?account+":"+identity:null;if(!id)return null;if(publicPhotoMemory.has(id))return publicPhotoMemory.get(id);try{const raw=JSON.parse(localStorage.getItem("evasion-public-photo-cache-v2:"+account)||"[]"),entry=Array.isArray(raw)&&raw.find(x=>x.id===id&&Date.now()-x.at<30*86400000);if(!entry)return null;const normalized=M.normalizeDestinationBrief({status:"photo_only",title:p.name,photo:entry.photo});if(!normalized?.photo)return null;publicPhotoMemory.set(id,normalized.photo);return normalized.photo}catch{return null}}
 function savePublicPhoto(p,photo){const account=auth.localAccountId(),identity=M.photoIdentity(p),id=account&&identity?account+":"+identity:null;if(!id||!photo?.data||photo.manual)return;const value={...photo,provider:photo.provider==="wikimedia"?undefined:photo.provider};publicPhotoMemory.set(id,photo);while(publicPhotoMemory.size>16)publicPhotoMemory.delete(publicPhotoMemory.keys().next().value);try{const raw=JSON.parse(localStorage.getItem("evasion-public-photo-cache-v2:"+account)||"[]");const rows=[{id,at:Date.now(),photo:value},...(Array.isArray(raw)?raw:[]).filter(x=>x.id!==id&&Date.now()-x.at<30*86400000)].slice(0,8);while(rows.length>1&&JSON.stringify(rows).length>1800000)rows.pop();localStorage.setItem("evasion-public-photo-cache-v2:"+account,JSON.stringify(rows))}catch{}}

 async function getPhoto(name,context,onlineOnly=false){const account=auth.localAccountId(),direct=M.destinationBriefRequest(name,context),staticPhoto=!onlineOnly&&M.destinationPhoto(name);let manual=readManual(manualKey(account,direct,name,context))||readManual(manualKey(account,null,name,context));if(manual)return manual;if(staticPhoto)return staticPhoto;const place=direct||await photoPlace(name,context);if(account!==auth.localAccountId())return null;manual=readManual(manualKey(account,place,name,context));if(manual)return manual;const cached=savedPublicPhoto(place);if(cached&&!onlineOnly)return cached;const photo=(await guide(name,context))?.photo||null;if(account!==auth.localAccountId())return null;if(photo)savePublicPhoto(place,photo);return photo||cached}
 function photoCard(name,context=null,{compact=false,cover=null}={}){
  if(!name)return null;
  const figure=make("figure");
  figure.className=compact?"destination-suggestion-photo":"lab-photo";
  let request=0;
  function load(onlineOnly=false){
   const token=++request;
   figure.replaceChildren(make("small","Recherche de la photographie…"));
   const current=()=>figure.isConnected&&request===token;
   function failed(){
    if(!current())return;
    const message=compact
     ? navigator.onLine?"Photo représentative indisponible.":"Photo indisponible hors connexion."
     : navigator.onLine?"Photo non disponible auprès de la source.":"Connexion Internet indisponible.";
    figure.replaceChildren(make("small",message));
    if(compact)figure.append(button("Réessayer la photo",()=>load(navigator.onLine)));
    if(!compact){
     figure.append(button("Réessayer la photo",()=>load(navigator.onLine)));
     manualActions(figure,name,context,current,load);
    }
   }
   getPhoto(name,context,onlineOnly).then(photo=>{
    if(!current())return;
    if(!photo){failed();return}
    const img=make("img");
    img.alt=photo.name;
    const credit=photoCredit(photo);
    figure.replaceChildren(img,credit);
    loadPhoto(img,photo,()=>{
     if(current()&&cover){
      const background=img;background.className="city-cover";
      cover.querySelector(".city-cover")?.remove();cover.prepend(background);
     }
     if(current()&&!compact)manualActions(photo.manual?figure:credit,name,context,current,load,photo);
    },()=>{
     if(!current())return;
     if(!onlineOnly&&!photo.data&&navigator.onLine){load(true);return}
     failed();
    });
   }).catch(failed);
  }
  load();
  return figure;
 }
 function immersiveCover(name,title,subtitle,kicker,context=null){const box=make("section");box.className="home-immersion";const copy=make("div");copy.className="home-cover-copy";copy.append(make("small",kicker),make("h1",title),make("p",subtitle));box.append(copy);const fallback=make("small");fallback.className="photo-missing";if(!name)return box;copy.append(fallback);let request=0;function load(onlineOnly=false){const token=++request;for(const old of box.querySelectorAll("img,.home-photo-credit"))old.remove();box.classList.remove("photo-ready","light-photo");fallback.replaceChildren(make("span","Recherche de la photographie…"));if(!fallback.isConnected)copy.append(fallback);const current=()=>box.isConnected&&request===token;function failed(){if(!current())return;fallback.replaceChildren(make("span",navigator.onLine?"Photo vérifiée indisponible":"Hors connexion"),button("Réessayer",()=>load(navigator.onLine)));manualActions(fallback,name,context,current,load)}getPhoto(name,context,onlineOnly).then(p=>{if(!current())return;if(!p){failed();return}const img=make("img");img.alt=p.name;box.prepend(img);const credit=photoCredit(p);credit.className="home-photo-credit";credit.hidden=true;box.append(credit);loadPhoto(img,p,()=>{if(!current())return;box.classList.add("photo-ready");credit.hidden=false;fallback.remove();if(p.manual){fallback.replaceChildren();copy.append(fallback);manualActions(fallback,name,context,current,load,p)}else manualActions(credit,name,context,current,load,p);try{const cv=make("canvas");cv.width=24;cv.height=24;const ctx=cv.getContext("2d");ctx.drawImage(img,0,0,24,24);const data=ctx.getImageData(0,14,24,10).data;let lum=0;for(let i=0;i<data.length;i+=4)lum+=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];if(lum/(data.length/4)>165)box.classList.add("light-photo")}catch{}},()=>{if(!current())return;img.remove();credit.remove();box.classList.remove("photo-ready","light-photo");if(!onlineOnly&&!p.data&&navigator.onLine){load(true);return}failed()})}).catch(failed)}load();return box}

 const weatherCache=new Map(),seasonalPending=new Map();let seasonalQueue=Promise.resolve(),seasonalLast=0;
 function seasonalFor(loc,force=false){const account=auth.localAccountId();if(!account||!M.geoPoint(loc))return Promise.reject(Error("Lieu météo non identifié"));const key="season:"+account+":"+loc.latitude+":"+loc.longitude;if(seasonalPending.has(key))return seasonalPending.get(key);const hit=weatherCache.get(key);if(!force&&hit&&Date.now()-hit.at<86400000)return Promise.resolve(hit.raw);const job=seasonalQueue.then(async()=>{for(let attempt=0;attempt<2;attempt++){const delay=Math.max(0,3200-(Date.now()-seasonalLast));if(delay)await new Promise(r=>setTimeout(r,delay));if(auth.localAccountId()!==account)throw Error("Session modifiée");seasonalLast=Date.now();try{const raw=await auth.seasonalContext(loc.latitude,loc.longitude);if(auth.localAccountId()!==account)throw Error("Session modifiée");if(!M.normalizeSeasonalContext(raw,loc))throw Error("Historique incomplet");weatherCache.set(key,{raw,at:Date.now()});while(weatherCache.size>30)weatherCache.delete(weatherCache.keys().next().value);return raw}catch(e){if(attempt||e.status!==429)throw e;await new Promise(r=>setTimeout(r,3300))}}throw Error("Historique indisponible")});seasonalPending.set(key,job);seasonalQueue=job.catch(()=>null);const done=()=>{if(seasonalPending.get(key)===job)seasonalPending.delete(key)};job.then(done,done);return job}

 function automaticWeather(parent,place,from,to,guard,showHistory=true){
  if(!place?.name||!M.validDate(from)||!M.validDate(to)||from>=to)return;
  const panel=make("section");panel.className="panel destination-weather";panel.append(make("strong","Météo · "+M.cityBase(place.name)));const output=make("div");output.setAttribute("role","status");output.textContent="Chargement automatique…";panel.append(output);parent.append(panel);const current=()=>panel.isConnected&&guard();
  (async()=>{try{let loc=M.exactCity({name:place.name,timezone:place.timezone,currency:place.currency,country_code:place.country_code||place.countryCode});if(place.source==="GeoNames via Open-Meteo"&&M.geoPoint(place))loc=place;if(!loc){const rows=M.normalizeLocationResults(await auth.searchLocations(M.cityBase(place.name)));loc=M.exactCity({...place,name:M.cityBase(place.name)},rows)}if(!current())return;if(!loc){output.textContent="Localisation météo non confirmée.";return}const stage={name:loc.name,timezone:loc.timezone,currency:loc.currency,arrival_date:from,departure_date:to},req=M.forecastRequest(stage,loc);if(req){try{const key="forecast:"+req.url;let raw=weatherCache.get(key);if(!raw||Date.now()-raw.at>900000){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);try{const response=await fetch(req.url,{credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",signal:ctrl.signal});if(!response.ok)throw Error("Météo indisponible");raw={at:Date.now(),data:await response.json()};weatherCache.set(key,raw)}finally{clearTimeout(timer)}}if(!current())return;const forecast=M.normalizeScenarioForecast(raw.data,stage,loc,new Date(raw.at).toISOString());if(forecast?.days.length){output.replaceChildren();for(const d of forecast.days.slice(0,7))output.append(make("p",d.day+" · "+Math.round(d.low)+"–"+Math.round(d.high)+" °C · pluie "+Math.round(d.rain)+" %"));output.append(make("small","Prévisions Open-Meteo · "+(forecast.complete?"période couverte":"couverture partielle")));return}}catch{if(!current())return;output.textContent="Prévisions indisponibles, recherche de l’historique…"}}if(!showHistory){output.textContent="Séjour hors de la fenêtre de prévision. Les prévisions sont disponibles jusqu’à 16 jours avant le séjour.";return}const historic=M.normalizeSeasonalContext(await seasonalFor(loc),loc);if(!current())return;if(!historic)throw Error("Historique indisponible");const m=historic.months[Number(from.slice(5,7))-1];output.replaceChildren(make("p",Math.round(m.meanLowC)+"–"+Math.round(m.meanHighC)+" °C · "+Math.round(m.wetDayPct)+" % de jours humides"),make("small","Moyennes historiques du mois · 2020–2024 · pas une prévision"));while(weatherCache.size>30)weatherCache.delete(weatherCache.keys().next().value)}catch{if(current())output.textContent="Météo temporairement indisponible."}})()
 }

 function externalLink(parent,label,url){const a=make("a",label);a.href=url;a.rel="noreferrer noopener";a.referrerPolicy="no-referrer";a.className="research-link";parent.append(a);return a}
 function stopTimer(){if(expiryTimer!==null){clearInterval(expiryTimer);expiryTimer=null}}
 function login(message){
  LabSecureAccess.clear();++version;stopTimer();activeTrip=null;budgetViews.clear();planningOpen.clear();onlinePanel.replaceChildren();screen("access");section.replaceChildren();
  const f=make("form"),email=make("input"),password=make("input"),le=make("label","Adresse e-mail"),lp=make("label","Mot de passe"),submit=make("button","Se connecter");
  email.type="email";email.required=true;email.autocomplete="username";password.type="password";password.required=true;password.autocomplete="current-password";
  le.append(email);lp.append(password);submit.type="submit";submit.className="primary";f.append(le,lp,submit);section.append(f);
  const msg=status(f,message||"Connecte-toi pour retrouver tes voyages.");
  // A deliberate click on a credential field is the only trigger for online biometric login.
  // Cancellation leaves both fields usable without another prompt during this visit.
  let attempted=false,checking=false;const current=()=>f.isConnected&&!auth.connected();
  const onCredentialTap=async event=>{if(!event.isTrusted||attempted||checking||busy||!current())return;checking=true;const field=event.currentTarget,screenVersion=version;try{const r=await LabSecureAccess.status();if(!current()||version!==screenVersion||busy||attempted||!r.supported||!r.enabled||r.ready!==true||document.visibilityState!=="visible"||document.activeElement!==field)return;attempted=true;busy=true;field.blur();const turn=++version;msg.textContent="Identification sécurisée…";try{const result=await LabSecureAccess.login(auth);if(turn===version)showOnline(result.rotated?undefined:"Connecté. Réactive l’empreinte dans Mon compte.")}catch(e){if(turn===version&&current()){msg.textContent=(e.message||"Identification indisponible.")+" Tu peux saisir tes identifiants.";field.focus()}}finally{busy=false}}catch{}finally{checking=false}};
  email.addEventListener("click",onCredentialTap);password.addEventListener("click",onCredentialTap);
  const offline=button("Hors connexion",showOfflineVaults);offline.className="network-switch";section.append(offline);
  f.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;submit.disabled=true;const turn=++version;msg.textContent="Connexion…";const pw=password.value;password.value="";try{await auth.signIn(email.value,pw);if(turn===version)showOnline(undefined,false,true)}catch(e){if(turn===version)msg.textContent=e.name==="AbortError"?"Délai de connexion dépassé.":e.message||"Connexion impossible."}finally{busy=false;submit.disabled=false}};
 }
 async function showOfflineVaults(){if(auth.connected())return;LabVaultUI.lockActive();LabConverter.setOffline(true);const turn=++version;section.replaceChildren();section.append(make("h2","Hors connexion"),button("Internet · retour à la connexion",()=>login()));const msg=status(section,"Déverrouille le téléphone pour accéder à tes voyages.");let unlocked=null;try{unlocked=await LabSecureAccess.unlockOffline()}catch(e){if(turn===version)msg.textContent=e.message||"Active d’abord l’accès protégé dans Mon compte."}if(turn!==version||auth.connected()||!unlocked)return;let keys=[];try{keys=LabVault.list(localStorage).filter(k=>k.startsWith("evasion-lab-vault-v1:"+unlocked.account+":"))}catch{}if(!keys.length){msg.textContent="Aucune copie locale. Prépare ton voyage en ligne avant le départ.";return}msg.textContent="Voyages disponibles sur cet appareil";for(const [i,key] of keys.entries()){let label="Carnet local "+(i+1);try{const raw=localStorage.getItem(key),snapshot=await LabVault.open(key,unlocked.secret,raw);label=snapshot.snapshot?.trip?.title||label}catch{}if(turn!==version)return;section.append(button(label,()=>{const token=++version;section.replaceChildren();section.append(button("Retour",showOfflineVaults));LabVaultUI.show(section,key,{secureSecret:unlocked.secret,online:false,current:()=>version===token&&!auth.connected(),back:showOfflineVaults})}))}}
 function reminderKey(row){const id=auth.localAccountId();return id&&row?.id?"evasion-reminder-prefs-v2:"+id+":"+row.id:null}
 function getReminderPrefs(row){try{const key=reminderKey(row);return M.reminderPreferences(key?JSON.parse(localStorage.getItem(key)||"{}"):null)}catch{return M.reminderPreferences(null)}}
 let reminderRequest=null;
 function sendReminder(row,action,extra={}){return new Promise((resolve,reject)=>{const account=auth.localAccountId(),bridge=globalThis.LabReminders;if(!account||!bridge?.postMessage||reminderRequest){reject(Error("Action Android indisponible ou déjà en cours."));return}const id=crypto.randomUUID();const timer=setTimeout(()=>{if(reminderRequest===id){reminderRequest=null;reject(Error("Aucune confirmation Android."))}},15000);reminderRequest=id;bridge.onmessage=e=>{try{const r=JSON.parse(e.data);if(r.id!==id||reminderRequest!==id)return;clearTimeout(timer);reminderRequest=null;resolve(r.status)}catch{}};try{bridge.postMessage(JSON.stringify({id,account,trip:row.id,action,...extra}))}catch(e){clearTimeout(timer);reminderRequest=null;reject(e)}})}
 async function syncReminders(row,prefs,events,stages){if(!auth.connected()||activeTrip?.id!==row.id)return "invalid";const schedule=tripReminders(row,events,stages,prefs);if(schedule.length>60)return "limit";return sendReminder(row,prefs.enabled?"replace":"clear",prefs.enabled?{schedule}:{})}
 async function showReminders(row){
  const turn=++version;onlinePanel.replaceChildren();tripHeader(row,"Notifications");const current=()=>turn===version&&auth.connected()&&activeTrip?.id===row.id;const msg=status(onlinePanel,"Chargement…");if(!globalThis.LabReminders?.postMessage||!auth.localAccountId()){msg.textContent="Notifications disponibles dans l’APK Android compatible.";return}
  const panel=make("section");panel.className="panel reminder-settings";const stored=getReminderPrefs(row),choices={kinds:{},offsets:{}};function check(parent,label,on){const l=make("label"),c=make("input");c.type="checkbox";c.checked=on;l.append(c,document.createTextNode(label));parent.append(l);return c}const enabled=check(panel,"Activer les rappels pour ce voyage",stored.enabled);panel.append(make("h3","Catégories"));for(const [id,label] of [["transport","Vols et transports"],["hotel","Hôtels"],["activity","Activités"],["other","Autres"]])choices.kinds[id]=check(panel,label,stored.kinds.includes(id));panel.append(make("h3","Quand ?"));for(const [n,label] of [[1440,"24 heures avant"],[60,"1 heure avant"]])choices.offsets[n]=check(panel,label,stored.offsets.includes(n));const currentPrefs=()=>M.reminderPreferences({enabled:enabled.checked,kinds:Object.keys(choices.kinds).filter(k=>choices.kinds[k].checked),offsets:Object.keys(choices.offsets).filter(k=>choices.offsets[k].checked).map(Number)});const labels={replaced:"Rappels mis à jour sur cet appareil.",cleared:"Rappels désactivés pour ce voyage.",permission:"Vérifie les autorisations Android.",test:"Notification de test demandée.",disabled:"Notifications Android désactivées. Autorise-les puis réessaie.",limit:"Plus de 60 rappels. Réduis le nombre de catégories.",invalid:"Rappels non valides.",error:"Programmation non confirmée. Réessaie."};
  async function action(a){try{const result=await sendReminder(row,a);if(current())msg.textContent=labels[result]||"Action non confirmée."}catch(e){if(current())msg.textContent=e.message}}
  const save=button("Enregistrer et programmer",async()=>{if(!current())return;save.disabled=true;const p=currentPrefs();try{const [stages,data]=await Promise.all([auth.destinations(row.id),auth.reservationData(row.id)]);if(!current())return;const result=await syncReminders(row,p,data.events,stages);if(!current())return;if(result==="replaced"||result==="cleared"){localStorage.setItem(reminderKey(row),JSON.stringify(p));msg.textContent=labels[result]+" "+tripReminders(row,data.events,stages,p).length+" rappel(s) éligible(s)."}else msg.textContent=labels[result]||"Action non confirmée."}catch(e){if(current())msg.textContent=e.message||"Impossible de confirmer la programmation."}finally{save.disabled=false}});save.className="primary";panel.append(save,button("Autoriser les notifications",()=>action("permission")),button("Tester une notification",()=>action("test")));onlinePanel.append(panel);msg.textContent="Préférences propres à ton compte sur cet appareil. Rappels locaux : Android peut retarder la livraison. Seules les réservations confirmées avec date, heure et fuseau fiables sont éligibles.";
 }
 function accountSettings(){const id=auth.localAccountId();if(!id)return {};try{const raw=JSON.parse(localStorage.getItem("evasion-account-settings-v1:"+id)||"{}");return {hotelMode:raw.hotelMode==="live"?"live":"sandbox",nickname:typeof raw.nickname==="string"?raw.nickname.slice(0,40):"",homeCurrency:M.fxCurrency(raw.homeCurrency)||"EUR"}}catch{return {homeCurrency:"EUR"}}}
 function hotelModeSettings(panel){
  const mode=selectField(panel,"Mode de recherche des hôtels",[
   ["sandbox","Test · tarifs simulés"],["live","Réel · disponibilités LiteAPI"]
  ]);
  mode.value=accountSettings().hotelMode||"sandbox";
  const hint=make("small");
  hint.setAttribute("role","status");
  function describe(){
   hint.textContent=mode.value==="live"
    ?"Les tarifs réels dépendent de l’activation du fournisseur. Aucune réservation ni paiement automatique."
    :"Les offres sont simulées. Les voyages créés restent enregistrés dans ton compte.";
  }
  mode.onchange=describe;
  describe();
  panel.append(hint,make("small","ÉVASION · V21.1.29 · Enregistre tes préférences avant de créer ton prochain voyage."));
  return mode;
 }
 function personalSpace(nav,nick){
  const turn=version,space=make("details"),shared=make("details");
  space.className=shared.className="panel";
  space.append(make("summary","Mes informations"));
  shared.append(make("summary","Voyages partagés"));
  nav.after(space,shared);
  input(space,"Adresse e-mail de connexion","email",auth.accountEmail?.()||"",{readOnly:true});
  async function load(box,fetchRows,render){
   if(!box.open||box.dataset.busy)return;
   box.dataset.busy="true";
   const note=status(box,"Chargement…");
   try{
    const rows=await fetchRows();
    if(turn!==version||!box.isConnected)return;
    note.remove();render(rows);
   }catch{note.textContent="Chargement impossible. Ferme et rouvre pour réessayer.";delete box.dataset.busy}
  }
  shared.ontoggle=()=>load(shared,()=>auth.sharedTrips(),rows=>{
   if(!rows.length)shared.append(make("p","Aucun voyage partagé actif."));
   for(const row of rows)shared.append(button(row.title,()=>openTrip(row)));
  });
  space.ontoggle=()=>load(space,()=>auth.personalInfo(),data=>{
   const first=input(space,"Prénom","text",data.first_name,{maxLength:80}),last=input(space,"Nom","text",data.last_name,{maxLength:80});
   const display=input(space,"Pseudo du profil","text",data.display_name||nick.value,{maxLength:80});
   const msg=make("p"),save=button("Enregistrer mes informations",async()=>{
    const values={first:first.value.trim(),last:last.value.trim(),nick:display.value.trim()};
    if(!values.first||!values.last){msg.textContent="Indique ton prénom et ton nom.";return}
    save.disabled=true;
    try{await auth.personalInfo(values);msg.textContent="Profil enregistré."}
    catch{msg.textContent="Enregistrement impossible."}finally{save.disabled=false}
   });
   space.append(save,msg);
  });
 }
 function showAccount(){LabDocuments.close();if(!auth.connected())return;LabVaultUI.lockActive();++version;onlinePanel.replaceChildren();hideTripNav();onlinePanel.append(make("h1","Mon compte"));const nav=make("div");nav.className="account-navigation";nav.append(button("‹ Retour",()=>activeTrip?showTripHome(activeTrip):showOnline()),button("Mes voyages",()=>showOnline()));const panel=make("section");panel.className="panel account-preferences";panel.append(make("h2","Mes préférences"));const nick=input(panel,"Pseudo","text",accountSettings().nickname||"",{maxLength:40,autocomplete:"off"}),appearance=selectField(panel,"Apparence",[["auto","Automatique (téléphone)"],["light","Clair"],["dark","Sombre"]]);const homeCurrency=input(panel,"Ma devise habituelle","text",accountSettings().homeCurrency||"EUR",{maxLength:3,autocapitalize:"characters"});appearance.value=appearanceMode;appearance.onchange=()=>setAppearance(appearance.value);const hotelMode=hotelModeSettings(panel);panel.append(button("Enregistrer mes préférences",()=>{const id=auth.localAccountId();if(!id)return;try{localStorage.setItem("evasion-account-settings-v1:"+id,JSON.stringify({hotelMode:hotelMode.value,nickname:nick.value.trim().slice(0,40),homeCurrency:M.fxCurrency(homeCurrency.value)||"EUR"}));status(panel,"Préférences enregistrées sur cet appareil.")}catch{status(panel,"Stockage indisponible.")}}));panel.append(make("small","Préférences propres à cet appareil."));const biometric=make("section");biometric.className="panel account-security";biometric.append(make("h2","Accès sécurisé"),button("Activer la connexion par empreinte",async()=>{try{await LabSecureAccess.enroll(auth);if(biometric.isConnected)status(biometric,"Accès protégé activé. Touche le champ e-mail ou mot de passe pour te connecter par empreinte.")}catch(e){if(biometric.isConnected)status(biometric,e.message)}}),button("Désactiver l’accès biométrique",async()=>{await LabSecureAccess.deactivate();if(biometric.isConnected)status(biometric,"Accès biométrique désactivé sur cet appareil.")}));const tripTools=make("section");tripTools.className="panel account-trip-settings";if(activeTrip)tripTools.append(make("h2","Voyage actif"),button("Notifications",()=>showReminders(activeTrip)),button("Accès hors connexion",()=>showVault(activeTrip)));const legal=make("details");legal.className="panel account-legal";legal.append(make("summary","Sources et informations juridiques"),make("p","Les données et informations présentées proviennent notamment des services suivants."));
 for(const [label,url] of [["OpenStreetMap · données cartographiques","https://www.openstreetmap.org/copyright"],["Wikipédia · conditions et licences","https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use/fr"],["Wikidata · accès aux données","https://www.wikidata.org/wiki/Wikidata:Data_access"],["Open-Meteo · données météorologiques et géographiques","https://open-meteo.com/en/terms"]])externalLink(legal,label,url);
 legal.append(make("p","Les crédits propres aux photographies et les liens vers les sources d’un lieu restent consultables sur les contenus concernés."));
 onlinePanel.append(make("h2","Mon espace"),nav,panel);
 personalSpace(nav,nick);
 if(!activeTrip){
  for(const [title,action] of [["Mes notifications",showReminders],["Données hors connexion",showVault]]){
   const box=make("details");box.append(make("summary",title));tripTools.append(box);
   box.ontoggle=async()=>{
    if(!box.open||box.children.length>1)return;
    const note=status(box,"Chargement…");
    try{
     const rows=(await auth.trips()).filter(r=>!r.archived);
     if(!box.isConnected)return;
     note.textContent=rows.length?"Choisis un voyage.":"Aucun voyage actif.";
     for(const row of rows)box.append(button(row.title,()=>{activeTrip=row;action(row)}));
    }catch{note.textContent="Voyages indisponibles."}
   };
  }
 }
 const privacy=make("section");privacy.className="panel";
 privacy.append(make("h2","Confidentialité et application"));
 for(const [title,body] of [
  ["Sécurité du compte","Accès réservé aux comptes autorisés. Utilise un mot de passe unique. La biométrie se règle sur cet appareil."],
  ["Confidentialité et données personnelles","Supabase gère la connexion et les données du carnet. Les voyages partagés sont accessibles aux membres autorisés. Cartes, photos et disponibilités utilisent des services tiers. Les préférences locales restent sur cet appareil."],
  ["Mentions légales","Évasion est une application privée en développement. Les droits des contenus tiers restent à leurs auteurs. Coordonnées de l’éditeur, durée de conservation et modalités d’exercice des droits à compléter."],
  ["À propos d’Évasion","Carnet de voyage personnel et partagé · V21.1.29"]]){
   const box=make("details");box.append(make("summary",title),make("p",body));privacy.append(box);
 }
 onlinePanel.append(tripTools,biometric,privacy,legal,button("Déconnexion",()=>logout()))}
 function showTools(row,focus=""){
  ++version;onlinePanel.replaceChildren();tripHeader(row,"Assistant de voyage");
  const tools=make("div");tools.className="travel-tools";
  const trip=make("p",row.title||row.destination);trip.className="tools-trip";
  tools.append(trip);
  function action(id,icon,label,description,open){
   const control=button("",()=>open(row,id));
   control.dataset.tool=id;
   const copy=make("span"),arrow=make("span","›");
   arrow.setAttribute("aria-hidden","true");
   const title=make("strong",label),hint=make("small",description);
   hint.id="tool-hint-"+id;
   control.setAttribute("aria-label",label);control.setAttribute("aria-describedby",hint.id);
   copy.append(title,hint);control.append(glyph(icon),copy,arrow);
   tools.append(control);
  }
  action("audit","check","Vérifier mon voyage","Repérer les nuits sans hôtel et les dates à vérifier.",showTripAudit);
  tools.append(make("h2","Organiser mon séjour"));
  action("designer","star","Hôtels et activités","Des idées à chaque étape.",showDesigner);
  action("routes","pin","Comparer les itinéraires","Explorer d’autres parcours.",showTripScenarios);
  tools.append(make("h2","Mes réglages"));
  action("profile","heart","Mes préférences","Rythme, confort et envies.",showPreferences);
  action("offline","doc","Accès hors connexion","Garder une copie locale.",(trip,id)=>showVault(trip,"all",id));
  onlinePanel.append(tools);
  if(focus)tools.querySelector('[data-tool="'+focus+'"]')?.focus({preventScroll:true});
 }

 function placeSources(sourceUrl){
  return M.placeEvidence({evidence:["Wikidata","Wikipedia","OpenStreetMap"].map(source=>({source,sourceUrl}))});
 }
 function activityMetadata(e){
  if(e.kind!=="activity")return null;
  return /^(?:Parcours proposé le [0-9-]+ [(][0-9]+[/][0-9]+[)]. )?Suggestion à confirmer · (.+?) GPS : ([-.0-9]+), ([-.0-9]+)[.] Tarif, disponibilité et horaires non vérifiés[.](?: Durées indicatives pour cette journée · [0-9]+ min de visite, [0-9]+ min de déplacements avec marges et [0-9]+ min de pause[.])?/.exec(e.notes||"");
 }
 function activityIdea(title,next){
  if(/musée|museum|galerie|gallery/i.test(title))return "Choisis une collection à explorer en priorité et vérifie si un créneau de visite est nécessaire.";
  if(/parc|park|jardin|garden/i.test(title))return "Profite de la fraîcheur du matin pour une balade et prévois une pause sur place.";
  if(/marché|market|bazar/i.test(title))return "Fais un premier tour des étals avant de choisir une spécialité locale à goûter.";
  if(/temple|église|church|cathédrale|mosquée/i.test(title))return "Vérifie les heures de visite en dehors des offices et les consignes vestimentaires.";
  if(/plage|beach|baie/i.test(title))return "Prévois une balade en bord de mer et vérifie les conditions locales avant la baignade.";
  if(next)return "Après "+title+", poursuis ta journée avec "+next+".";
  return "Prends le temps de découvrir "+title+" puis explore les rues alentour à ton rythme.";
 }
 function reservationProof(row,source){
  if(!source?.url)return null;
  const proof=make("details");proof.className="reservation-proof";
  if(placeSources(source.url).length){proof.append(make("summary","Liens et documents"));externalLink(proof,"Découvrir le lieu en ligne",source.url);proof.append(button("Mes documents",()=>showVault(row,"documents")));return proof;}
  proof.append(make("summary","Justificatifs"),make("small",source.url),button("Mes documents",()=>showVault(row,"documents")));
  return proof;
 }
 async function showTransport(row){
  const turn=++version;onlinePanel.replaceChildren();tripHeader(row,"Transports");
  const header=make("div"),add=button("+ Ajouter",()=>showReservation(row,undefined,{kind:"transport-prefill"}));
  header.className="transport-header";add.className="primary";
  header.append(onlinePanel.lastElementChild,add);onlinePanel.append(header);
  const message=status(onlinePanel,"Chargement…");
  try{
   const [data,expenses]=await Promise.all([auth.reservationData(row.id),auth.tripBudget(row.id)]);
   if(turn!==version||!auth.connected())return;
   const dateFormat=new Intl.DateTimeFormat("fr-FR",{dateStyle:"full",timeZone:"UTC"});
   const dayLabel=day=>dateFormat.format(new Date(day+"T12:00:00Z"));
   const items=M.transportSchedule(data.events,confirmedSchedule(row)).filter(e=>e.kind==="transport").map(event=>{
    const day=M.validDate(event.day)?event.day:"",time=event.local_time?.slice(0,5)||"";
    // V19.19 stored the declared duration in a dedicated line of the reservation notes.
    const minutes=event.scheduledLeg?.durationMinutes||Number(event.notes?.match(/^Durée[ \t]*:[ \t]*(\d{1,6})[ \t]*min[ \t]*\r?$/m)?.[1]);
    const duration=minutes>=1&&minutes<=525600?[
     [Math.floor(minutes/1440),"j"],[Math.floor(minutes%1440/60),"h"],[minutes%60,"min"]
    ].filter(([amount])=>amount).map(([amount,unit])=>amount+" "+unit).join(" "):"";
    return {event,day,time,duration,confirmed:event.confidence==="confirmed"};
   }).sort((a,b)=>{
    const date=(a.day||"9999").localeCompare(b.day||"9999");
    if(date)return date;
    const first=M.transportOrder(a.event),second=M.transportOrder(b.event);
    // Keep an untimed airport transfer before its return flight.
    if(first||second)return first-second;
    return (a.time||"99:99").localeCompare(b.time||"99:99");
   });
   const filters=make("div");filters.className="transport-filters";
   const search=input(filters,"Rechercher un trajet","search","",{placeholder:"Nom du trajet…"});
   const statusFilter=selectField(filters,"Statut des trajets",[["","Tous les statuts"],["confirmed","Confirmés"],["pending","À organiser"]]);
   statusFilter.setAttribute("aria-label","Statut des trajets");
   const overview=make("article"),grid=make("div"),list=make("div");
   overview.className="panel transport-overview";grid.className="transport-metrics";
   overview.append(make("h2","Nos trajets en un coup d’œil"),grid);
   const metrics=[{id:"all",label:"Trajets",matches:()=>true},
    {id:"ready",label:"Confirmés ou terminés",matches:x=>x.confirmed},
    {id:"nohour",label:"Sans heure",matches:x=>!x.time},
    {id:"nodate",label:"Sans date",matches:x=>!x.day}];
   let activeMetric=metrics[0];
   const controls=metrics.map(metric=>{
    const count=items.filter(metric.matches).length,control=button("",()=>{activeMetric=metric;draw()});
    control.className="ev199-transport-metric";
    control.setAttribute("aria-label",metric.label+" ("+count+")");
    control.append(make("strong",String(count)),make("small",metric.label));grid.append(control);
    return [metric,control];
   });
   const progress=make("progress");progress.max=Math.max(1,items.length);
   progress.value=items.filter(x=>x.confirmed).length;
   progress.setAttribute("aria-label","Trajets confirmés");overview.append(progress);
   const today=M.homeLocalDay(row.timezone),next=items.find(x=>today&&x.day>=today);
   if(next)overview.append(button("Voir la prochaine journée de transport · "+dayLabel(next.day),()=>showPlanning(row,next.day)));
   const count=status(onlinePanel,"");count.className="transport-count";
   onlinePanel.insertBefore(filters,count);onlinePanel.insertBefore(overview,count);onlinePanel.append(list);
   function draw(){
    for(const [metric,control] of controls)control.setAttribute("aria-pressed",String(metric===activeMetric));
    const query=M.searchText(search.value),selected=statusFilter.value;
    const visible=items.filter(x=>activeMetric.matches(x)&&(!selected||x.confirmed===(selected==="confirmed"))&&
     (!query||M.searchText([x.event.title,x.event.notes,x.day,x.time].join(" ")).includes(query)));
    count.textContent=visible.length+" trajet(s) sur "+items.length;
    list.replaceChildren();
    if(!visible.length){list.append(make("p",items.length?"Aucun trajet correspondant.":"Aucun trajet enregistré."));return}
    const groups=new Map();
    for(const {event,day,time,duration,confirmed} of visible){
     if(!groups.has(day)){
      const group=make("section");group.className="transport-day";group.dataset.day=day;
      group.append(make("h3",day?dayLabel(day):"Trajets sans date"));groups.set(day,group);list.append(group);
     }
     const card=make("details"),summary=make("summary"),text=make("span");
     const badge=make("small",confirmed?"Confirmé":"À organiser");
     const endDay=M.validDate(event.end_day)&&event.end_day>day?event.end_day:"";
     const dates=day?"Date · "+dayLabel(day)+(endDay?" → "+dayLabel(endDay):""):"Date à préciser";
     card.className="panel planning-entry transport-card";card.dataset.kind="transport";
     summary.className="transport-card-summary";badge.className="transport-state";
     text.append(make("strong",event.title),make("small",dates),
      make("small",event.scheduledLeg?.arrival?.time?"Heures locales · "+time+" → "+event.scheduledLeg.arrival.time:time?"Heure locale · "+time:"Heure à préciser"),
      make("small",duration?"Durée · "+duration:"Durée à préciser"));
     summary.append(glyph("pin"),text,badge);card.append(summary);
     if(event.notes)card.append(make("p",M.transportOrder(event)?event.notes.slice(event.notes.indexOf("\n")+1):event.notes));
     if(day)card.append(button("Voir la journée dans le planning",()=>showPlanning(row,day)));
     const source=data.sources.find(x=>x.id===event.source_id);
     const proof=reservationProof(row,source);if(proof)card.append(proof);
     card.append(button("Modifier",()=>showEditReservation(row,event,source,event.day,expenses.find(x=>x.event_id===event.id))));
     groups.get(day).append(card);
    }
   }
   search.oninput=draw;statusFilter.onchange=draw;draw();message.remove();
  }catch(e){if(turn===version)message.textContent="Transports indisponibles."}
 }
 async function showPractical(row){
  const turn=++version;
  onlinePanel.replaceChildren();tripHeader(row,"Infos pratiques");
  const notice=status(onlinePanel,"Chargement…");
  const [stages,profile]=await Promise.all([auth.destinations(row.id).catch(()=>null),tripPreferences(row.id).catch(()=>null)]);
  if(turn!==version||!auth.connected()||activeTrip?.id!==row.id)return;
  const guides=LabPractical.guides(M,row,stages||[],profile);
  notice.textContent=(stages?"":"Étapes indisponibles. ")+"Formalités selon ton passeport et ton transit. Vérifie la fiche officielle avant le départ.";
  const nav=make("nav");nav.className="guide-nav";nav.setAttribute("aria-label","Pays du voyage");
  if(guides.length>1)onlinePanel.append(nav);
  for(const guide of guides){
   const section=make("section"),title=make("h2",guide.city&&guide.city!==guide.name?guide.city+" · "+guide.name:guide.name);
   section.className="panel country-guide";title.tabIndex=-1;
   nav.append(button(guide.name,()=>{title.focus({preventScroll:true});section.scrollIntoView({block:"start"})}));
   section.append(title);
   guide.blocks.forEach(({title,lines},index)=>{
    const block=make("section"),heading=make("h3",title);
    if(index===0)externalLink(heading,"Site officiel",guide.url);
    block.append(heading);
    for(const line of lines)block.append(make("p",line));
    section.append(block);
   });
   onlinePanel.append(section);
  }
  const shortcuts=make("details");shortcuts.className="panel";
  shortcuts.append(make("summary","Préparer mon voyage"),button("Profil du voyage",()=>showPreferences(row)),button("Diagnostic et points à vérifier",()=>showTripAudit(row)),button("Préparer les documents",()=>showVault(row,"documents")));
  onlinePanel.append(shortcuts);
 }

 function showDocuments(row){if(!auth.connected()||activeTrip?.id!==row.id)return;const turn=++version;onlinePanel.replaceChildren();tripHeader(row,"Mes documents");LabDocuments.show(onlinePanel,row.id,auth,()=>turn===version&&auth.connected()&&activeTrip?.id===row.id)}
 async function showVault(row,view="all",tool=""){if(view==="documents"){showDocuments(row);return}if(!auth.connected()||activeTrip?.id!==row.id)return;const turn=++version;onlinePanel.replaceChildren();tripHeader(row,view==="documents"?"Mes documents":view==="checklist"?"Checklist":"Carnet local",tool);const key=LabVault.scope(auth.localAccountId(),row.id);if(!key){onlinePanel.append(make("p","Carnet indisponible pour cette session."));return}let secret=LabSecureAccess.forAccount(auth.localAccountId());if(!secret){const gate=make("section");gate.className="panel";gate.append(make("h3","Protéger la copie locale"),make("p","Utilise l’empreinte ou le verrouillage du téléphone. Aucun mot de passe supplémentaire."));const activate=button("Activer l’accès protégé",async()=>{activate.disabled=true;try{await LabSecureAccess.enroll(auth);if(turn===version&&auth.connected())showVault(row,view,tool)}catch(e){if(turn===version)status(gate,e.message)}finally{activate.disabled=false}});gate.append(activate);onlinePanel.append(gate);return}LabVaultUI.show(onlinePanel,key,{secureSecret:secret,view,online:true,current:()=>turn===version&&auth.connected()&&activeTrip?.id===row.id,back:()=>tool?showTools(row,tool):showTripHome(row),snapshot:async()=>{const [stages,data,expenses]=await Promise.all([auth.destinations(row.id),auth.reservationData(row.id),auth.tripBudget(row.id)]);return {savedAt:new Date().toISOString(),trip:{title:row.title,destination:row.destination,start_date:row.start_date,end_date:row.end_date},stages:stages.map(s=>({id:s.id,name:s.name,arrival_date:s.arrival_date,departure_date:s.departure_date})),events:data.events.map(e=>({id:e.id,title:e.title,kind:e.kind,day:e.day,end_day:e.end_day,local_time:e.local_time,confidence:e.confidence,notes:e.notes})),expenses:expenses.map(e=>({title:e.title,amount:e.amount,currency:e.currency,paid_amount:e.paid_amount}))}}})}
 async function logout(message){if(busy)return;busy=true;stopTimer();++version;onlinePanel.replaceChildren();screen("access");section.replaceChildren();status(section,"Déconnexion…");try{await LabSecureAccess.deactivate();const ok=await auth.signOut();login(message||(ok?"Déconnecté.":"Déconnecté localement ; révocation serveur non confirmée."))}finally{busy=false}}
 function periodText(row){if(row.date_mode==="month")return (row.window_start||"").slice(0,7)+" → "+(row.window_end||"").slice(0,7)+" · "+row.preferred_nights+" nuits";return (row.start_date||"")+" → "+(row.end_date||"")+(row.date_mode==="flex"?" · ±3 jours":"")}
 // Long press is local selection only; a normal tap still opens the journey. Moving/scrolling cancels the gesture.
 function journeyDateText(row){const f=(v,monthOnly=false)=>{if(typeof v!=="string"||!(/^\d{4}-\d{2}(-\d{2})?$/.test(v)))return "";const date=new Date(v.slice(0,7)+(monthOnly?"-01":v.length===7?"-01":v.slice(7))+"T12:00:00Z");if(!Number.isFinite(date.valueOf()))return "";return new Intl.DateTimeFormat("fr-FR",{...(monthOnly?{}:{day:"numeric"}),month:"long",year:"numeric",timeZone:"UTC"}).format(date)};if(row.date_mode==="month"){const a=f(row.window_start,true),b=f(row.window_end,true);return [a===b?a:[a,b].filter(Boolean).join(" – "),row.preferred_nights?row.preferred_nights+" nuits":""].filter(Boolean).join(" · ")||periodText(row)}const a=f(row.start_date),b=f(row.end_date);if(!a||!b)return periodText(row);const same=row.start_date.slice(0,7)===row.end_date.slice(0,7);return (same?Number(row.start_date.slice(8,10))+" – "+b:a+" – "+b)+(row.date_mode==="flex"?" · ±3 jours":"")}
 function bindTripHold(item,onTap,onHold,guard=()=>true){
  let timer=null,pointer=null,startX=0,startY=0,suppress=false,held=false;
  const clear=()=>{if(timer!==null)clearTimeout(timer);timer=null;pointer=null};
  const down=e=>{if(!guard()||e.button!==0||e.isPrimary===false)return;clear();suppress=false;held=false;pointer=e.pointerId;startX=e.clientX;startY=e.clientY;timer=setTimeout(()=>{timer=null;if(!guard()||!item.isConnected||pointer===null)return;held=true;suppress=true;onHold()},550)};
  item.addEventListener("pointerdown",down);
  item.addEventListener("pointermove",e=>{if(pointer===e.pointerId&&Math.hypot(e.clientX-startX,e.clientY-startY)>10){clear();suppress=true}});
  for(const name of ["pointerup","pointercancel","pointerleave","lostpointercapture"])item.addEventListener(name,e=>{if(pointer===e.pointerId){if(name!=="pointerup")suppress=true;clear()}});
  item.addEventListener("contextmenu",e=>{e.preventDefault();if(!guard()||held||suppress)return;clear();held=true;suppress=true;onHold()});
  item.addEventListener("click",e=>{if(!guard())return;if(suppress&&e.detail!==0){suppress=false;e.preventDefault();return}suppress=false;onTap()});
 }
 async function archiveSelectedTrips(ids,archive,guard,archiveOne,onDone=()=>{}){
  const done=[],failed=[];for(const id of [...new Set(ids)]){if(!guard())break;try{await archiveOne(id,archive);done.push(id);onDone(id,true)}catch{failed.push(id);onDone(id,false)}}return {done,failed};
 }
 function showOnline(message,showArchived=false,offerBiometric=false){
  ++version;activeTrip=null;budgetViews.clear();planningOpen.clear();screen("online");onlinePanel.replaceChildren();const heading=make("div");heading.className="editorial-heading";heading.append(make("h1","Mes voyages"),make("p","Ton carnet personnel : retrouve tes escapades ou prépare la prochaine."));onlinePanel.append(heading);if(message)status(onlinePanel,message);
  const list=make("div");list.className="trip-library";const turnAtOpen=version,account=auth.localAccountId(),selectedIds=new Set(),cards=new Map();let selecting=false,archiving=false;const current=()=>turnAtOpen===version&&auth.connected()&&auth.localAccountId()===account;const refresh=button("Actualiser",load),create=button("+ Créer un voyage",()=>showCreate()),out=button("Se déconnecter",()=>logout());create.className="primary create-journey";create.replaceChildren(glyph("plus"),make("span","Créer un voyage"));const libraryTools=make("div");libraryTools.className="library-tools";const switchLibrary=button(showArchived?"Voyages actifs":"Voyages archivés",()=>showOnline(undefined,!showArchived)),selectMode=button("Sélectionner",()=>{selecting=true;paintSelection()});selectMode.className="trip-select-trigger";libraryTools.append(switchLibrary,refresh,out);const selectionBar=make("section");selectionBar.className="trip-selection-bar";selectionBar.hidden=true;const count=make("strong"),notice=make("small");count.setAttribute("role","status");notice.setAttribute("role","status");const all=button("Tout sélectionner",()=>{for(const id of cards.keys())selectedIds.add(id);paintSelection()}),cancel=button("Annuler",cancelSelection),archive=button(showArchived?"Restaurer":"Archiver",submitArchive);archive.className="primary";selectionBar.append(count,all,cancel,archive,notice);const hint=make("small","Appui long sur un voyage pour en sélectionner plusieurs.");hint.className="trip-select-hint";onlinePanel.append(create,selectionBar,list,selectMode,hint,libraryTools);function paintSelection(){selectionBar.hidden=!selecting;selectMode.hidden=selecting||!cards.size;hint.hidden=selecting||!cards.size;const total=selectedIds.size;count.textContent=total===0?"Choisis les voyages à sélectionner":total+(total===1?" voyage sélectionné":" voyages sélectionnés");archive.textContent=(showArchived?"Restaurer":"Archiver")+" ("+selectedIds.size+")";archive.disabled=archiving||!selectedIds.size;all.disabled=archiving||!cards.size||selectedIds.size===cards.size;cancel.disabled=archiving;create.disabled=archiving;refresh.disabled=loading||archiving;switchLibrary.disabled=archiving;out.disabled=archiving;for(const [id,item] of cards){item.disabled=archiving;item.classList.toggle("trip-selected",selecting&&selectedIds.has(id));item.classList.toggle("trip-selecting",selecting);if(selecting)item.setAttribute("aria-pressed",String(selectedIds.has(id)));else item.removeAttribute("aria-pressed")}}function toggle(id){if(!current()||archiving||!cards.has(id))return;selecting=true;if(selectedIds.has(id))selectedIds.delete(id);else selectedIds.add(id);paintSelection()}async function submitArchive(){if(!current()||archiving||busy||!selectedIds.size)return;const ids=[...selectedIds];if(!confirm((showArchived?"Restaurer ":"Archiver ")+ids.length+" voyage(s) ? Les réservations, dépenses et documents sont conservés."))return;archiving=true;busy=true;notice.textContent="Traitement…";paintSelection();try{const result=await archiveSelectedTrips(ids,!showArchived,current,(id,value)=>auth.archiveTrip(id,value),(id,ok)=>{if(ok){selectedIds.delete(id);budgetViews.delete(id);planningOpen.delete(id)}});if(!current())return;notice.textContent=result.done.length+" voyage(s) "+(showArchived?"restauré(s)":"archivé(s)")+(result.failed.length?" · "+result.failed.length+" échec(s), réessaie.":".");if(!result.failed.length){selecting=false;selectedIds.clear();status(onlinePanel,notice.textContent)}await load()}finally{archiving=false;busy=false;if(current())paintSelection()}}if(offerBiometric){const turn=version;LabSecureAccess.status().then(r=>{if(turn!==version||!auth.connected()||!r.supported||r.enabled)return;const prompt=make("section");prompt.className="panel";prompt.append(make("strong","Connexion par empreinte"),make("p","Active l’accès biométrique d’Évasion pour te connecter en touchant le champ e-mail ou mot de passe."));const enable=button("Activer la connexion par empreinte",async()=>{if(busy)return;busy=true;enable.disabled=true;try{await LabSecureAccess.enroll(auth);if(prompt.isConnected)prompt.replaceChildren(make("small","Connexion biométrique activée."))}catch(e){if(prompt.isConnected)status(prompt,e.message||"Activation indisponible.")}finally{busy=false;enable.disabled=false}});prompt.append(enable,button("Plus tard",()=>prompt.remove()));onlinePanel.insertBefore(prompt,create)}).catch(()=>{})}
  function cancelSelection(){selecting=false;selectedIds.clear();notice.textContent="";paintSelection()}
  tripLibraryBack=()=>{
   if(!current()||!selectionBar.isConnected)return false;
   if(!selecting){
    if(!showArchived)return false;
    showOnline();
    return true;
   }
   cancelSelection();
   selectMode.focus();
   return true;
  };
  let loading=false;
  async function load(){if(loading)return;loading=true;refresh.disabled=true;const turn=version;list.textContent="Chargement…";try{const rows=await auth.trips();if(turn!==version||!auth.connected())return;list.replaceChildren();cards.clear();const visible=rows.filter(row=>Boolean(row.archived)===showArchived);for(const id of selectedIds)if(!visible.some(row=>row.id===id))selectedIds.delete(id);if(!showArchived){const live=M.activeCurrencyTrip(visible);if(live){LabConverter.setCurrency(live.currency,accountSettings().homeCurrency);auth.destinations(live.id).then(stages=>{if(turn===version&&!activeTrip&&auth.connected())LabConverter.setCurrency(M.tripCurrency(live,stages),accountSettings().homeCurrency)}).catch(()=>{})}else LabConverter.reset()}if(!visible.length)list.append(make("p",showArchived?"Aucun voyage archivé.":"Aucun voyage actif."));for(const row of visible){const item=make("button");item.type="button";item.className="journey-card journey-card-editorial";cards.set(row.id,item);bindTripHold(item,()=>{if(selecting)toggle(row.id);else if(showArchived)showArchive(row,false);else openTrip(row)},()=>{if(!selecting||!selectedIds.has(row.id))toggle(row.id)},()=>current()&&!archiving);const cover=make("div");cover.className="journey-cover";cover.append(glyph("pin"));function renderCover(onlineOnly=false){getPhoto(row.destination,row,onlineOnly).then(pic=>{if(!pic||!cover.isConnected)return;const img=make("img");img.alt=pic.name;cover.replaceChildren(img);cover.title=pic.name+" · "+pic.author+" · "+pic.license;loadPhoto(img,pic,()=>{cover.classList.add("has-photo");item.classList.add("has-cover-photo")},()=>{if(!cover.isConnected)return;cover.replaceChildren(glyph("pin"));cover.classList.remove("has-photo");item.classList.remove("has-cover-photo");if(!onlineOnly&&!pic.data&&navigator.onLine)renderCover(true)})}).catch(()=>{})}renderCover();const body=make("div");body.className="journey-card-copy";body.append(make("strong",String(row.title)));if(String(row.title).trim().toLocaleLowerCase("fr")!==String(row.destination).trim().toLocaleLowerCase("fr"))body.append(make("p",String(row.destination)));body.append(make("small",journeyDateText(row)));const mark=make("span","✓");mark.className="trip-select-mark";mark.setAttribute("aria-hidden","true");item.append(cover,body,glyph("chevron"),mark);list.append(item)}paintSelection()}catch(e){if(turn===version){cards.clear();list.textContent=e.message||"Connexion indisponible."}}finally{loading=false;if(current())paintSelection()}}
  stopTimer();expiryTimer=setInterval(()=>{if(!auth.connected()&&!busy){auth.clearLocal();login("Session expirée. Reconnecte-toi.")}},1000);load();
 }
 function openTrip(row){if(online.hidden||!auth.connected()||!row?.id||row.archived)return; if(activeTrip?.id!==row.id){budgetViews.clear();planningOpen.clear()}activeTrip=row;LabConverter.setCurrency(row.currency,accountSettings().homeCurrency);showTripHome(row)}
 function tripReturn(label="Mes voyages",go=()=>showOnline()){
  const back=button(label,go),chevron=make("span","‹");
  back.className="trip-return";
  chevron.setAttribute("aria-hidden","true");
  back.prepend(chevron);
  return back;
 }
 function tripHeader(row,title,tool=""){LabVaultUI.lockActive();window.scrollTo(0,0);setTripNav(row,({"Planning":"planning","Budget":"budget","Profil du voyage":"profile","Diagnostic du voyage":"audit","Comparer des scénarios":"scenarios","Explorer":"explore","Hôtels":"hotels","Mes documents":"documents","Checklist":"checklist","Transports":"transport","Infos pratiques":"practical","Assistant de voyage":"tools"})[title]||"other");onlinePanel.append(tool?tripReturn("Retour à l’assistant",()=>showTools(row,tool)):tripReturn(),make("h1",({Planning:"Notre itinéraire",Hôtels:"Nos escales",Transports:"Nos déplacements",Checklist:"Nos préparatifs"})[title]||title))}
 function shortDestinationText(value){
  const text=String(value||"").trim().replace(/\s+/g," ");
  const sentence=text.match(/^.+?[.!?](?=\s|$)/u)?.[0]||text;
  const excerpt=sentence.length<=210?sentence:sentence.slice(0,211).replace(/\s+\S*$/,"").trimEnd()+"…";
  return excerpt?excerpt[0].toLocaleUpperCase("fr")+excerpt.slice(1):"";
 }
 let homePlacesQueue=Promise.resolve(),homePlacesLast=0;
 function searchHomePlaces(location,current){
  const task=homePlacesQueue.then(async()=>{
   if(!current())return null;
   const delay=Math.max(0,3100-(Date.now()-homePlacesLast));
   if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
   if(!current())return null;
   homePlacesLast=Date.now();
   return auth.discoverPlaces(location.latitude,location.longitude).catch(()=>null);
  }).catch(()=>null);
  homePlacesQueue=task;
  return task;
 }
 function addHomePlacePhoto(figure,place,current,illustrated=false){
  const request=M.designerArticleRequest(place);
  const unavailable=()=>{if(current()&&!illustrated)figure.replaceChildren(make("small","Photo du lieu indisponible."))};
  if(!request){unavailable();return}
  if(!illustrated)figure.append(make("small","Recherche d’une photo du lieu…"));
  const task=briefQueue.then(async()=>{
   if(!current())return null;
   const delay=Math.max(0,1600-(Date.now()-briefLast));
   if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
   if(!current())return null;
   briefLast=Date.now();
   const response=M.normalizeDestinationBrief(await auth.destinationBrief(request));
   if(response?.photo?.verification!=="article-linked"||M.searchText(response.title)!==M.searchText(request.name))return null;
   return response.photo;
  }).catch(()=>null);
  briefQueue=task;
  task.then(photo=>{
   if(!current())return;
   if(!photo){unavailable();return}
   const img=make("img");
   img.alt=place.title;
   loadPhoto(img,photo,()=>{if(current())figure.replaceChildren(img,photoCredit(photo))},unavailable);
  });
 }
 function homeDestinationPlaces(panel,stages,profile,current){
  const candidates=[],seenCities=new Set();
  for(const stage of stages){
   const location=savedStageLocation(stage,profile),key=M.cityIdentity(stage.name)+"|"+(location?.countryCode||stage.country||"");
   if(!M.geoPoint(location)||seenCities.has(key)||restrictedLeisure(savedStageAdvice(stage,profile)))continue;
   seenCities.add(key);candidates.push({stage,location});
   if(candidates.length===3)break;
  }
  const places=make("div"),state=make("p");
  places.className="home-place-cards";
  state.setAttribute("role","status");state.hidden=true;
  panel.append(state,places);
  let started=false;
  async function reveal(){
   if(!panel.open||started||!current())return;
   state.hidden=false;
   if(!navigator.onLine){state.textContent="Les lieux à découvrir seront disponibles en ligne.";return}
   started=true;
   if(!candidates.length){state.textContent="Aucun lieu documenté pour ces étapes.";return}
   state.textContent="Recherche de lieux à découvrir…";
   const seenPlaces=new Set(),limit=Math.floor(4/candidates.length);
   let searched=false;
   for(const {stage,location} of candidates){
    const response=await searchHomePlaces(location,current);
    if(!current())return;
    searched||=response?.status==="ok";
    const matches=M.normalizeDiscoveredPlaces(response,location,profile||{})
     .filter(place=>!seenPlaces.has(place.sourceUrl));
    const withArticle=matches.filter(place=>M.designerArticleRequest(place));
    const ranked=[...withArticle,...matches.filter(place=>!withArticle.includes(place))];
    for(const place of ranked.slice(0,limit)){
     seenPlaces.add(place.sourceUrl);
     const card=make("article"),figure=make("figure");
     card.className="panel home-place-card";figure.className="home-place-photo";
     card.append(make("h3",place.title),make("small",stage.name,"home-place-stage"),
      figure,make("p",shortDestinationText(place.description)));
     externalLink(card,"Source du lieu",place.sourceUrl);
     places.append(card);
     addHomePlacePhoto(figure,place,()=>current()&&figure.isConnected);
    }
   }
   state.hidden=Boolean(places.childElementCount);
   if(!state.hidden)state.textContent=searched?"Aucun lieu documenté trouvé pour le moment.":"La recherche de lieux est indisponible pour le moment.";
  }
  panel.addEventListener("toggle",reveal);
  void reveal();
 }
 function scheduleKey(row){return "evasion-local-times:"+auth.localAccountId()+":"+row.id}
 function confirmedSchedule(row){
  try{return JSON.parse(localStorage.getItem(scheduleKey(row))||"null")}catch{return null}
 }
 function tripReminders(row,events,stages,prefs){
  const calendar=confirmedSchedule(row),all=events.slice(),places=stages.slice();
  for(const leg of [calendar?.outbound,calendar?.inbound]){
   const point=leg?.departure;
   if(!point?.time||!leg.reminderId)continue;
   const at=M.reminderInstant(point.day,point.time,point.timezone);
   if(events.some(e=>e.kind==="transport"&&e.confidence==="confirmed"&&M.reminderInstant(e.day,e.local_time,stages.find(x=>x.id===e.destination_id)?.timezone)===at))continue;
   places.push({id:leg.reminderId,timezone:point.timezone});
   all.push({id:leg.reminderId,destination_id:leg.reminderId,kind:"transport",confidence:"confirmed",day:point.day,local_time:point.time});
  }
  return M.reminderSchedule(all,places,prefs);
 }
 function travelReminder(row,profile,stages,host){
  const gateway=profile?.itinerary_draft?.flight_gateway;
  const estimate=gateway?.calendar;
  const saved=confirmedSchedule(row)||(!estimate?.estimated&&estimate);
  const original=saved||estimate;
  const box=make("details"),label=make("summary"),fields={},note=make("p");
  box.className="panel travel-reminder";note.setAttribute("role","status");
  const title=()=>label.textContent="Aller et retour · "+(confirmedSchedule(row)||saved?"Voir mes horaires":"Horaires à confirmer");
  title();box.append(label,make("p","Vérifie les dates et les heures locales indiquées sur tes billets."));
  const point=(key,name,fallback)=>({name:key?.city||name,timezone:key?.timezone||fallback});
  const origin=point(original?.outbound?.departure,profile?.origin||"chez toi",profile?.origin_location?.timezone||M.originLocation(profile||{})?.timezone);
  const arrival=point(original?.outbound?.arrival,stages[0]?.name||row.destination,stages[0]?.timezone||row.timezone);
  const last=gateway?.returnTransfer?stages[0]:stages.at(-1);
  const departure=point(original?.inbound?.departure,last?.name||arrival.name,last?.timezone||arrival.timezone);
  const missingZones=new Map();
  for(const place of [origin,arrival,departure])if(!place.timezone&&!missingZones.has(place.name)){
   missingZones.set(place.name,input(box,"Fuseau horaire · "+place.name,"text","",{placeholder:"Ex. Europe/Paris"}));
  }
  function pair(id,text,place,value,day){
   const group=make("fieldset");group.append(make("legend",text+" · "+place.name));
   fields[id]={day:input(group,"Date","date",value?.day||day||""),time:input(group,"Heure locale","time",value?.time||"")};box.append(group);
  }
  pair("departHome","Aller · départ",origin,original?.outbound?.departure,row.start_date);
  pair("arriveThere","Aller · arrivée",arrival,original?.outbound?.arrival,stages[0]?.arrival_date);
  pair("departThere","Retour · départ",departure,original?.inbound?.departure,stages.at(-1)?.departure_date);
  pair("arriveHome","Retour · arrivée",origin,original?.inbound?.arrival,row.end_date);
  box.append(make("small","Horaires conservés sur cet appareil. Vérifie les nuits d’hôtel si les dates changent."),note,button("Confirmer mes horaires",()=>{
   try{
    const schedule=Object.fromEntries(Object.entries(fields).map(([id,f])=>[id,{day:f.day.value,time:f.time.value}]));
    if(Object.values(schedule).some(x=>!x.day||!x.time))throw Error("Complète les quatre dates et heures locales.");
    const period=row.start_date&&row.end_date?M.period(row.date_mode==="flex"?"flex":"exact",row.start_date,row.end_date):M.period("exact",schedule.departHome.day,schedule.arriveHome.day);
    for(const place of [origin,arrival,departure])if(missingZones.has(place.name))place.timezone=missingZones.get(place.name).value.trim();
    const calendar=M.flightStayWindow(period,schedule,{origin,arrival,departure});
    for(const leg of ["outbound","inbound"])calendar[leg].reminderId=original?.[leg]?.reminderId||crypto.randomUUID();
    localStorage.setItem(scheduleKey(row),JSON.stringify(calendar));title();
    note.textContent="Horaires enregistrés. "+calendar.nights+" nuit(s) sur place. Les réservations restent inchangées. Active les rappels de transport pour recevoir une notification.";
    const prefs=getReminderPrefs(row);
    if(prefs.enabled&&globalThis.LabReminders?.postMessage){
     auth.reservationData(row.id).then(data=>syncReminders(row,prefs,data.events,stages)).then(result=>{
      if(result!=="replaced")note.textContent+=" Vérifie les rappels dans Notifications.";
     }).catch(()=>{note.textContent+=" Programmation des rappels à vérifier."});
    }
   }catch(e){note.textContent=e.message}
  }),button("Régler les rappels",()=>showReminders(row)));
  host.before(box);
 }
 async function showTripHome(row,message){
  if(!auth.connected()||activeTrip?.id!==row.id)return;
  LabVaultUI.lockActive();const turn=++version;onlinePanel.replaceChildren();setTripNav(row,"home");const current=()=>turn===version&&activeTrip?.id===row.id&&auth.connected(),top=make("div");top.className="home-greeting";const greeting=make("h2"),greetingText=make("span","Bonjour"+(accountSettings().nickname?" "+accountSettings().nickname:"")),net=make("span",navigator.onLine?"Internet":"Hors ligne");greeting.append(greetingText,glyph("star"));greetingText.className="greeting-text";net.className="home-network";const networkButton=button("",()=>{if(confirm("Ouvrir la copie locale chiffrée ? Le voyage en ligne reste intact."))showVault(row)});networkButton.className="network-switch";networkButton.append(net);top.append(greeting,networkButton);
  let homeCover=immersiveCover(row.destination,String(row.title||row.destination),periodText(row),"NOTRE VOYAGE",row);homeCover.classList.add("home-split-cover");onlinePanel.append(top,homeCover,tripReturn());if(message)status(onlinePanel,message);const pendingChoices=readDesignerPending(row.id);if(pendingChoices.length){const resume=button("Reprendre "+pendingChoices.length+" choix du concepteur",()=>showDesigner(row));resume.className="primary";onlinePanel.append(resume)}
  const destinationIntro=make("details");destinationIntro.className="panel destination-intro";destinationIntro.append(make("summary","Découvrir notre destination"));onlinePanel.append(destinationIntro);const summary=make("div");summary.className="home-summary";const state=status(summary,"Chargement de ton voyage…");onlinePanel.append(summary);
  const shortcuts=make("details");shortcuts.className="panel home-shortcuts";shortcuts.append(make("summary","Outils de préparation"));const tiles=make("div");tiles.className="home-shortcut-grid";for(const [title,desc,icon,fn] of [["Budget","Dépenses et paiements","wallet",()=>showBudget(row)],["Scénarios","Comparer les itinéraires","pin",()=>showTripScenarios(row)],["Diagnostic","Points à vérifier","calendar",()=>showTripAudit(row)],["Concepteur","Hôtels et activités","star",()=>showDesigner(row)],["Ajouter","Réservation ou activité","plus",()=>showReservation(row)]]){const b=button("",fn);b.append(glyph(icon),make("strong",title),make("small",desc));tiles.append(b)}shortcuts.append(tiles);onlinePanel.append(shortcuts);
  const stops=make("section");stops.className="home-stops";stops.append(make("h3","Les étapes de ton voyage"));const rail=make("div");rail.className="home-stop-rail";stops.append(rail,button("+ Ajouter une destination",()=>showAddDestination(row)));onlinePanel.append(stops);
  const extra=make("details");extra.className="panel home-more";extra.append(make("summary","Réglages et gestion du voyage"),button("Renommer ce voyage",()=>showRename(row)),button("Profil du voyage",()=>showPreferences(row)),button("Actualiser les informations",()=>showTripHome(row)),button("Archiver ce voyage",()=>showArchive(row,true)));onlinePanel.append(extra);window.scrollTo(0,0);
  try{const [data,bookingData,profile]=await Promise.all([auth.destinations(row.id),auth.reservationData(row.id).catch(()=>null),tripPreferences(row.id).catch(()=>null)]);if(!current())return;travelReminder(row,profile,data,destinationIntro);const bookings=bookingData?.events||null,s=M.tripHomeSummary(row,data,bookings,Date.now(),profile);const country=M.countryChoice(profile?.requested_destinations?.[0]),destinationName=country?.name||row.destination;const first=data.find(x=>M.searchText(x.name)===M.searchText(row.destination)),context=profile?.selected_location?.name===row.destination?{...profile.selected_location,countryCode:profile.selected_location.country_code}:first;const sourceGuide=guide(destinationName,country||context);if((country&&M.searchText(destinationName)!==M.searchText(row.destination))||(!M.destinationPhoto(destinationName)&&context&&M.destinationBriefRequest(destinationName,context))){const replacement=immersiveCover(destinationName,row.title||destinationName,periodText(row),"NOTRE VOYAGE",country||context);replacement.classList.add("home-split-cover");homeCover.replaceWith(replacement);homeCover=replacement}const introText=make("p","Présentation en préparation…");destinationIntro.append(introText);sourceGuide.then(g=>{if(!current())return;if(g?.intro&&g.source){introText.textContent=shortDestinationText(g.intro);const credit=make("details");credit.append(make("summary","Source de la présentation"));externalLink(credit,"Wikipédia · CC BY-SA",g.source);introText.after(credit)}else introText.hidden=true});homeDestinationPlaces(destinationIntro,data.length?data:[{...context,name:row.destination,timezone:row.timezone,currency:row.currency}],profile,current);LabConverter.setCurrency(M.tripCurrency(row,data),accountSettings().homeCurrency);state.remove();summary.replaceChildren();
   const headline=make("section");headline.className="panel home-phase";if(s.phase==="prepare"){{const badge=make("span","J−"+s.daysUntil);badge.className="home-countdown";homeCover.querySelector(".home-cover-copy").append(badge)}}else if(s.phase==="stay"){headline.append(make("small","AUJOURD’HUI"),make("h2","Jour "+s.dayNumber),make("p",s.active.length?s.active.map(x=>x.name).join(" · "):"Journée de transition ou étape à préciser"),button("Voir le programme du jour",()=>showPlanning(row,s.today)))}else if(s.phase==="complete"){headline.append(make("h2","Ton voyage"),make("p","Retrouve ton itinéraire et tes réservations."))}else{headline.append(make("h2","Ton voyage se dessine"),make("p","Dates flexibles ou fuseau à préciser : aucun compte à rebours supposé."))}if(s.pending!==null)headline.append(make("small",s.pending+" réservation(s) à confirmer"));else headline.append(make("small","Réservations momentanément indisponibles."));if(s.phase!=="prepare"||s.pending===null)summary.append(headline);if(bookings?.some(e=>e.confidence!=="confirmed")){const todo=bookings.filter(e=>e.confidence!=="confirmed"),block=make("details");block.className="panel home-todo";block.append(make("summary","Réservations à confirmer · "+todo.length));for(const e of todo.slice(0,3)){const b=button("",()=>showPlanning(row,e.day||undefined));b.className="home-event";b.append(glyph(e.kind==="transport"?"car":"check"),make("strong",e.title),glyph("chevron"));block.append(b)}block.append(button("Voir le planning",()=>showPlanning(row)));summary.append(block)}
   if(s.phase==="stay"&&s.active.length===1)automaticWeather(summary,s.active[0],s.today,M.shift(s.today,1),current);else if(s.phase==="prepare"){const upcoming=s.stages.find(x=>M.validDate(x.arrival_date)&&M.validDate(x.departure_date)&&x.departure_date>x.arrival_date)||{...context,name:row.destination,timezone:row.timezone,currency:row.currency,arrival_date:row.start_date,departure_date:row.end_date};if(M.validDate(upcoming.arrival_date)&&M.validDate(upcoming.departure_date))automaticWeather(summary,upcoming,upcoming.arrival_date,upcoming.departure_date,current,true)}if(s.phase==="stay"&&s.todayEvents.length){const day=make("section");day.className="panel home-day";day.append(make("h3","Programme du jour"));for(const e of s.todayEvents.slice(0,3)){const item=button("",()=>showPlanning(row,s.today));item.className="home-event";item.append(make("small",e.local_time&&e.day===s.today?e.local_time.slice(0,5):"À consulter"),make("strong",e.title),glyph("chevron"));day.append(item)}if(s.todayEvents.length>3)day.append(button("Voir tout le programme",()=>showPlanning(row,s.today)));summary.append(day)}
   if(s.nextHotel&&s.phase!=="complete"){const h=s.nextHotel,b=button("",()=>showTripHotels(row,h.id));b.className="home-next-hotel";const copy=make("div");copy.append(make("small","PROCHAIN HÉBERGEMENT"),make("strong",h.title),make("small",h.day+(h.end_day?" → "+h.end_day:"")+(h.confidence==="confirmed"?" · Confirmé":" · À confirmer")));b.append(glyph("bed"),copy,glyph("chevron"));summary.prepend(b)}
   const discovery=M.homeDiscovery(row,data,bookings,profile);
   if(discovery){
    const stage=data.find(place=>place.id===discovery.stage.id);
    const location=stage&&savedStageLocation(stage,profile);
    const advice=stage&&savedStageAdvice(stage,profile);
    if(location&&!restrictedLeisure(advice)){
     const panel=make("section");panel.className="panel home-discovery";
     const state=make("p","Recherche de visites à proximité…");
     state.setAttribute("role","status");
     panel.append(make("h2","Visites proposées à "+stage.name),state,
      button("Voir la journée",()=>showPlanning(row,discovery.date)));
     summary.append(panel);
     designerSearch(location,profile||{},current).then(found=>{
      if(!current())return;
      const day=M.dailyProgramme(row,data,profile,bookings,discovery.date);
      const suggestions=M.adaptiveDayIdeas(day,found.activities,bookings,profile).places.slice(0,3);
      if(!suggestions.length){panel.remove();return}
      const places=make("ul");
      for(const visit of suggestions)places.append(make("li",visit.title));
      state.replaceWith(places);
     }).catch(()=>{if(current())panel.remove()});
    }
   }
   if(!s.stages.length)rail.append(make("p","Aucune étape renseignée."));for(const d of s.stages){const card=make("section");card.className="home-stop-card";const cover=immersiveCover(d.name,d.name,validDateForStop(d),"ÉTAPE "+(s.stages.indexOf(d)+1),d);card.append(cover);if(M.validDate(d.arrival_date)&&M.validDate(d.departure_date)&&d.arrival_date<d.departure_date){card.append(button("Voir cette étape",()=>showPlanning(row,d.arrival_date)))}else card.append(make("small","Dates à préciser"));rail.append(card)}
  }catch(e){if(current())state.textContent=e.message||"Destinations indisponibles."}
 }
 function showRename(row){const f=writeForm("Renommer le voyage",()=>showTripHome(row)),title=input(f.fields,"Nouveau nom","text",row.title,{required:true,maxLength:160});f.run(async()=>{const name=title.value.trim();if(!name)throw Error("Indique un nom.");await auth.renameTrip(row.id,name,row.title);const updated={...row,title:name};activeTrip=updated;showTripHome(updated,"Nom du voyage enregistré.")})}
 function validDateForStop(d){return M.validDate(d.arrival_date)&&M.validDate(d.departure_date)&&d.arrival_date<d.departure_date?d.arrival_date+" → "+d.departure_date+" · "+M.days(d.arrival_date,d.departure_date)+" nuit(s)":"Dates à préciser"}
 async function showTripExplore(row){
  const turn=++version;onlinePanel.replaceChildren();tripHeader(row,"Explorer");const note=status(onlinePanel,"Chargement des destinations…");try{const [stages,profile]=await Promise.all([auth.destinations(row.id),tripPreferences(row.id).catch(()=>null)]);if(turn!==version||!auth.connected())return;const current=()=>turn===version&&auth.connected()&&activeTrip?.id===row.id;if(!stages.length){note.textContent="Ajoute une destination pour commencer.";return}
   note.textContent="Lieux à découvrir autour de ton escale";
   const controls=make("section");controls.className="panel explorer-controls";const stageSelect=selectField(controls,"Destination",stages.map(s=>[s.id,s.name])),kind=selectField(controls,"Envie de découverte",Object.keys(M.experienceTags).sort((a,b)=>Number((profile?.interests||[]).includes(b))-Number((profile?.interests||[]).includes(a))).map(k=>[k,M.interestLabels[k]])),matches=make("div"),state=make("p");state.setAttribute("role","status");let location=null,places=[],selected=null,request=0,adviceReady=false,view="map";const favorites=new Set();const favoriteAccount=auth.localAccountId(),favoriteKey=favoriteAccount?"evasion-lab-favorite-ids-v1:"+favoriteAccount+":"+row.id:null;try{const raw=favoriteKey?JSON.parse(localStorage.getItem(favoriteKey)||"[]"):[];if(Array.isArray(raw))for(const id of raw.slice(0,200))if(typeof id==="string"&&id.length<=180)favorites.add(id)}catch{}function favoriteId(p){return stage().id+":"+p.id}function rememberFavorites(){if(!favoriteKey)return false;try{localStorage.setItem(favoriteKey,JSON.stringify([...favorites].slice(0,200)));return true}catch{return false}}const tabs=make("div");tabs.className="explorer-tabs";const tabButtons=[];for(const [id,title] of [["map","Carte"],["for-you","Pour vous"],["favorites","Favoris & proximité"]]){const tab=button(title,()=>{view=id;details.hidden=true;renderView()});tab.setAttribute("aria-pressed",String(id===view));tabButtons.push([id,tab]);tabs.append(tab)}onlinePanel.append(tabs);
   const mapPanel=make("section");mapPanel.className="panel explorer-map-shell";mapPanel.hidden=true;const mapHost=make("div"),details=make("section"),list=make("div");details.className="panel explorer-detail";details.hidden=true;list.className="explorer-list";const map=LabExplorerMap.create(mapHost,{onSelect:p=>{if(current())showPlace(p)},isCurrent:current});mapPanel.append(mapHost);onlinePanel.append(mapPanel,details,controls,list);
   function renderView(){for(const [id,tab] of tabButtons)tab.setAttribute("aria-pressed",String(id===view));mapPanel.hidden=!adviceReady||view!=="map";list.hidden=view==="map";drawList()}
   function stage(){return stages.find(s=>s.id===stageSelect.value)}
   function reset(){request++;location=null;places=[];selected=null;adviceReady=false;matches.replaceChildren();details.hidden=true;details.replaceChildren();list.replaceChildren();mapPanel.hidden=true;map.clear();state.textContent="Identifie la destination exacte.";wiki.disabled=osm.disabled=true;renderView()}
   function showPlace(p){if(!current()||!places.some(x=>x.id===p.id))return;selected=p.id;map.select(p.id);details.hidden=false;details.replaceChildren();details.append(make("h3",p.title),make("p",p.description),make("small",p.distanceKm+" km du centre · à vol d’oiseau"));const fid=favoriteId(p),favorite=button(favorites.has(fid)?"♥ Retirer des favoris":"♡ Ajouter aux favoris",()=>{if(!current())return;if(favorites.has(fid))favorites.delete(fid);else if(favorites.size<200)favorites.add(fid);else{state.textContent="Limite de 200 favoris atteinte.";return}if(!rememberFavorites())state.textContent="Favori de session uniquement : stockage indisponible.";favorite.textContent=favorites.has(fid)?"♥ Retirer des favoris":"♡ Ajouter aux favoris";drawList()});details.append(favorite);const coords=make("details");coords.append(make("summary","Coordonnées GPS"),make("small",p.latitude.toFixed(5)+", "+p.longitude.toFixed(5)));details.append(coords);const contextPhoto=photoCard(stage()?.name,location);if(contextPhoto){const context=make("details");context.append(make("summary","Photo de la destination (pas du lieu)"),contextPhoto);details.append(context)}for(const fact of M.experiencePractical(p))details.append(make("p",fact));const evidence=M.placeEvidence(p);for(const e of evidence){const line=make("div");externalLink(line,e.source==="Wikipedia"?"Lire la fiche Wikipédia":"Voir le lieu sur OpenStreetMap",e.sourceUrl);details.append(line)}details.append(make("small","Horaires, tarifs, accès et qualité à vérifier. Les photos propres au lieu peuvent être consultées sur la fiche source lorsqu’elles existent ; aucune photo non vérifiée n’est associée au point."));const s=stage();if(M.validDate(s.arrival_date)&&M.validDate(s.departure_date)&&s.arrival_date<s.departure_date){const day=input(details,"Jour de visite","date",s.arrival_date,{min:s.arrival_date,max:M.shift(s.departure_date,-1)});details.append(button("Préparer dans le planning",()=>{if(current()&&M.validDate(day.value)&&day.value>=s.arrival_date&&day.value<s.departure_date)showReservation(row,day.value,{...p,destinationId:s.id})}))}details.scrollIntoView({block:"nearest"})}
   function drawList(){list.replaceChildren();let visible=places.slice();if(view==="favorites")visible=visible.filter(p=>favorites.has(favoriteId(p))).sort((a,b)=>a.distanceKm-b.distanceKm);list.append(make("h3",view==="favorites"?"Mes favoris · "+visible.length:visible.length+" lieux localisés"));if(view==="favorites")list.append(make("small","Favoris mémorisés sur cet appareil, retrouvés lorsque les lieux réapparaissent dans les résultats. Pas de synchronisation."));for(const p of visible){const card=make("section");card.className="panel explorer-result-card";const title=make("strong",(favorites.has(favoriteId(p))?"♥ ":"")+p.title),meta=make("small",p.distanceKm+" km · "+M.placeEvidence(p).map(x=>x.source).join(" / "));card.append(title,meta,button("Voir la fiche",()=>{if(current())showPlace(p)}),button("Localiser",()=>{view="map";renderView();map.focus(p);showPlace(p)}));list.append(card)}if(!visible.length)list.append(make("p",view==="favorites"?"Aucun favori dans les résultats actuels.":"Aucun lieu exploitable dans les sources consultées."))}
   function renderPlaces(rows){places=M.explorerCandidates(location,[places,rows]);map.setPlaces(places);renderView();state.textContent=places.length+" lieux sourcés. Si tu as enregistré des favoris, retrouve-les dans l’onglet dédié après cette recherche."}
   async function locate(){if(!current())return;reset();const s=stage(),req=++request;if(!s)return;state.textContent="Préparation de l’escale…";const choose=async loc=>{if(!current()||req!==request)return;location=loc;matches.replaceChildren();const country=M.advisoryCountry(loc),raw=country?await auth.travelAdvice(country).catch(()=>null):null;if(!current()||req!==request)return;const advice=M.assessTravelAdvice(raw,country);if(["avoid-country","essential-country"].includes(advice.level)){state.textContent="Découvertes suspendues : avis officiel défavorable.";return}adviceReady=true;renderView();map.setCenter(loc);wiki.disabled=osm.disabled=false;state.textContent=advice.requiresReview?"Contexte de sécurité à vérifier.":"Lieux en cours de recherche…";await search("wiki")};try{const saved=profile?.selected_location,local=M.exactCity(s);if(saved&&M.geoPoint(saved)&&M.searchText(saved.name)===M.searchText(s.name)&&saved.timezone===s.timezone&&saved.currency===s.currency){await choose({...saved,countryCode:saved.country_code});return}if(local){await choose(local);return}const country=M.countryChoice(s.name);if(country){const options=M.recommendedCities(country,profile||{});state.textContent="Sélectionne la ville de cette escale.";for(const city of options)matches.append(button(city.name,()=>choose(city)));if(!options.length)state.textContent="Précise une ville dans l’itinéraire.";return}const rows=M.normalizeLocationResults(await auth.searchLocations(s.name));if(!current()||req!==request)return;const exact=M.exactCity(s,rows);if(exact){await choose(exact);return}state.textContent=rows.length?"Choisis la correspondance exacte.":"Lieu introuvable. Précise l’étape dans le voyage.";for(const loc of rows.filter(x=>!s.country_code||x.countryCode===s.country_code))matches.append(button([loc.name,loc.region,loc.country].filter(Boolean).join(" · "),()=>choose(loc)))}catch{if(current()&&req===request)state.textContent="Recherche géographique indisponible."}}
   async function search(type){if(!current()||!location||!adviceReady)return;const loc=location,s=stage(),k=kind.value,req=++request;wiki.disabled=osm.disabled=true;state.textContent="Recherche de lieux géolocalisés…";try{const raw=type==="wiki"?await auth.discoverPlaces(loc.latitude,loc.longitude):await auth.discoverExperiences(loc.latitude,loc.longitude,k);if(!current()||req!==request)return;if(raw.status!=="ok"){state.textContent=raw.status==="limited"?"Limite de recherche atteinte.":"Source indisponible.";return}const rows=type==="wiki"?M.normalizeDiscoveredPlaces(raw,loc,profile||{}):M.normalizeExperiences(raw,loc,k,profile||{});renderPlaces(rows)}catch{if(current()&&req===request)state.textContent="Recherche indisponible."}finally{if(current()&&req===request)wiki.disabled=osm.disabled=false}}
   const wiki=button("Sites culturels et naturels",()=>search("wiki")),osm=button("Expériences à proximité",()=>search("osm"));controls.append(matches,wiki,osm,state);stageSelect.onchange=locate;kind.onchange=()=>{if(adviceReady)search("osm")};locate();
  }catch(e){if(turn===version)note.textContent=e.message||"Destinations indisponibles."}
 }
 async function hotelWikiRequest(host,params){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000);
  try{
   const url="https://"+host+"/w/api.php?"+new URLSearchParams({format:"json",origin:"*",...params});
   const res=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal:controller.signal});
   if(!res.ok)throw Error("Photo indisponible");
   return await res.json();
  }finally{clearTimeout(timeout)}
 }
 async function wikidataHotelPhoto(id){
  const raw=await hotelWikiRequest("www.wikidata.org",{action:"wbgetentities",ids:id,props:"claims"});
  const claims=raw.entities?.[id]?.claims;
  if(!claims||claims.P576||claims.P3999)return null;
  const files=(claims.P18||[]).filter(x=>x.rank!=="deprecated").map(x=>x.mainsnak?.datavalue?.value)
   .filter(x=>typeof x==="string"&&x.length<210&&/\.(jpe?g|webp)$/i.test(x)&&!/(engraving|illustration|dessin|drawing|lithograph|painting|sketch|gravure)/i.test(x));
  for(const file of files.slice(0,2)){
   const result=await hotelWikiRequest("commons.wikimedia.org",{action:"query",prop:"imageinfo",titles:"File:"+file,iiprop:"url|extmetadata",iiurlwidth:"640"});
   const info=Object.values(result.query?.pages||{})[0]?.imageinfo?.[0];
   const clean=k=>String(info?.extmetadata?.[k]?.value||"").replace(/<[^>]*>/g,"").trim().slice(0,180);
   const author=clean("Artist"),license=clean("LicenseShortName");
   if(!author||!license)continue;
   let thumb;
   try{thumb=new URL(info.thumburl)}catch{continue}
   if(!/^https:\/\/(upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/thumb\/[a-f0-9]\/[a-f0-9]{2}\/[^/?#]+\/[^/?#]+\.(jpe?g|webp)$/i.test(thumb.origin+thumb.pathname)||
    thumb.username||thumb.password||thumb.hash||[...thumb.searchParams.keys()].some(k=>!["utm_source","utm_campaign","utm_content"].includes(k)))continue;
   thumb.search="";
   if(/engraving|illustration|drawing|lithograph|painting|sketch|gravure|dessin/i.test(clean("Categories")+" "+clean("ImageDescription")))continue;
   return {urls:[thumb.href],source:author+" · "+license+" · Wikimedia Commons · "+file,file};
  }
  return null;
 }
 function hotelRecord(e){return {id:"hotel-"+e.id}}
 async function hotelSourceId(source){
  const direct=source?.match(/^https:\/\/www\.wikidata\.org\/wiki\/(Q[1-9][0-9]*)$/);
  if(direct)return direct[1];
  const article=source?.match(/^https:\/\/(fr|en)\.wikipedia\.org\/\?curid=([0-9]+)$/);
  if(article){
   const raw=await hotelWikiRequest(article[1]+".wikipedia.org",{action:"query",prop:"pageprops",pageids:article[2],ppprop:"wikibase_item"});
   return raw.query?.pages?.[article[2]]?.pageprops?.wikibase_item;
  }
  const osm=source?.match(/^https:\/\/www\.openstreetmap\.org\/(node|way|relation)\/([0-9]+)$/);
  if(osm){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),7000);
   try{
    const response=await fetch("https://api.openstreetmap.org/api/0.6/"+osm[1]+"/"+osm[2]+".json",{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal:controller.signal});
    if(!response.ok)return;
    const element=(await response.json()).elements?.[0];
    if(element?.type===osm[1]&&String(element.id)===osm[2])return element.tags?.wikidata;
   }finally{clearTimeout(timeout)}
  }
 }
 function hotelPhotoLoader(row,stages,data,profile){
  const searches=new Map(),pictures=new Map();
  async function resolve(e){
   const source=data.sources.find(s=>s.id===e.source_id)?.url;
   let id=await hotelSourceId(source).catch(()=>null);
   if(!/^Q[1-9][0-9]*$/.test(id)){
    const stage=stages.find(s=>s.id===e.destination_id);
    if(!stage)return null;
    const loc=savedStageLocation(stage,profile);
    if(!loc||!auth.discoverWikidataHotels)return null;
    if(!searches.has(stage.id))searches.set(stage.id,auth.discoverWikidataHotels(loc.latitude,loc.longitude,"fr"));
    const matches=M.normalizeWikidataHotels(await searches.get(stage.id),loc).filter(x=>M.searchText(x.title)===M.searchText(e.title));
    if(matches.length!==1)return null;
    id=matches[0].sourceUrl.split("/").pop();
   }
   if(!pictures.has(id))pictures.set(id,wikidataHotelPhoto(id));
   return pictures.get(id);
  }
  return async(img,e,ready,failed)=>{
   img.referrerPolicy="no-referrer";img.decoding="async";
   const manual=readManual(manualKey(auth.localAccountId(),null,e.title,hotelRecord(e)));
   if(manual){loadPhoto(img,manual,()=>ready({source:"Photo personnelle"}),failed);return}
   async function load(ref){
    for(const url of ref?.urls||[]){
     if(!img.isConnected)return false;
     img.src=url;
     let timer;
     try{
      await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(reject,8000)})]);
      if(img.naturalWidth>=160&&img.naturalHeight>=100){ready(ref);return true}
     }catch{}finally{clearTimeout(timer)}
    }
    return false;
   }
   await Promise.resolve();
   try{
    if(await load(hotelPicture(row,e)))return;
    if(img.isConnected&&navigator.onLine&&await load(await resolve(e)))return;
   }catch{}
   if(img.isConnected)failed();
  };
 }
 function hotelPicturesKey(id){return "evasion-hotel-pictures:"+auth.localAccountId()+":"+id}
 function storedHotel(row,e){
  try{
   const pictures=JSON.parse(localStorage.getItem(hotelPicturesKey(row.id))||"[]");
   return pictures.find(x=>x.title===e.title&&x.stage===e.destination_id&&(!x.event||x.event===e.id));
  }catch{return null}
 }
 function hotelPicture(row,e){
  try{
   const item=storedHotel(row,e);
   const urls=(item?.urls||[item?.url]).map(M.hotelProviderPhoto).filter(Boolean).slice(0,8);
   if(urls.length)return {source:"LiteAPI",urls};
  }catch{}
  return M.hotelPhotoReference(e.title);
 }
 function hotelChoicesKey(id){return "evasion-hotel-choices-v1:"+auth.localAccountId()+":"+id}
 function savedHotelChoices(row){
  try{
   const stored=JSON.parse(localStorage.getItem(hotelChoicesKey(row.id))||"[]");
   for(const group of stored){
    const box=make("details");box.className="panel hotel-compare";
    box.append(make("summary",group.city+" · Ma sélection ("+group.names.length+")"));
    for(const name of group.names){
     const line=make("div");line.append(make("span",name));
     externalLink(line,"Voir sur Booking", "https://www.booking.com/searchresults.html?"+new URLSearchParams({ss:name+" "+group.city}));
     box.append(line);
    }
    onlinePanel.append(box);
   }
  }catch{}
 }
 async function showTripHotels(row,focusId){
  const turn=++version;onlinePanel.replaceChildren();tripHeader(row,"Hôtels");const add=button("+ Ajouter",()=>showReservation(row,undefined,{kind:"hotel-prefill"}));add.className="primary hotel-add";
  const header=make("div");header.className="hotel-header";
  header.append(onlinePanel.lastElementChild,add);onlinePanel.append(header);
  savedHotelChoices(row);const note=status(onlinePanel,"Chargement…");try{const [stages,data,expenses,profile]=await Promise.all([auth.destinations(row.id),auth.reservationData(row.id),auth.tripBudget(row.id),tripPreferences(row.id).catch(()=>null)]);if(turn!==version||!auth.connected())return;const hotelImage=hotelPhotoLoader(row,stages,data,profile);const hotels=data.events.filter(e=>e.kind==="hotel").sort((a,b)=>(a.day||"9999").localeCompare(b.day||"9999")),filters=make("div"),search=make("input"),filter=make("select"),grid=make("div");filters.className="hotel-search";search.type="search";search.placeholder="Rechercher…";search.setAttribute("aria-label","Rechercher un hôtel");for(const [v,t] of [["","Tous les statuts"],["confirmed","Confirmés"],["pending","À confirmer"]]){const opt=make("option",t);opt.value=v;filter.append(opt)}filter.setAttribute("aria-label","Statut des hôtels");filters.append(search,filter);grid.className="hotel-grid";onlinePanel.append(filters,grid);function showHotel(e){if(turn!==version)return;const h=M.hotelCardData(row,stages,e,expenses,data.sources);if(!h)return;++version;onlinePanel.replaceChildren();tripHeader(row,"Hôtels");onlinePanel.lastElementChild.replaceWith(button("‹ Nos escales",()=>showTripHotels(row)));const card=make("section");card.className="panel hotel-detail-screen";const media=make("div");media.className="stay-media";
   const edit=()=>showEditReservation(row,e,h.source,e.day||undefined,h.expense);
   hotelSheet({card,row,e,h,profile,offer:storedHotel(row,e),account:auth.localAccountId(),make,button,externalLink,edit,media});
   function renderMedia(){
    media.replaceChildren();
    const photo=make("img"),credit=make("small","Recherche de la photo…"),controls=make("div");
    photo.alt=e.title;
    media.append(photo,credit,controls);
    controls.append(make("small","Couverture · façade, vue ou piscine"));
    const record=hotelRecord(e),account=auth.localAccountId();
    const own=readManual(manualKey(account,null,e.title,record));
    manualActions(controls,e.title,record,()=>controls.isConnected,renderMedia,own);
    const gallery=make("div");gallery.className="stay-gallery";
    const slots=make("details");slots.className="stay-block";
    slots.append(make("summary","Compléter les photos · 8 maximum"));
    media.append(gallery,slots);
    const labels=["Chambre réservée","Deuxième angle de la chambre","Salle de bain","Vue depuis la chambre","Espaces communs","Petit-déjeuner ou restaurant","Rue ou environs"];
    let room=7;
    for(const [index,label] of labels.entries()){
     const context=hotelRecord(e);context.id+="-"+(index+1);
     const saved=readManual(manualKey(account,null,e.title,context));
     const box=make("div");
     if(saved){
      room--;
      const image=make("img"),figure=make("figure");image.alt=label;
      figure.append(image,make("figcaption",label));gallery.append(figure);
      loadPhoto(image,saved,()=>{},()=>image.remove());
      box.append(button("Retirer · "+label,()=>{
       if(!box.isConnected||!confirm("Retirer cette photo ?"))return;
       localStorage.removeItem(saved.key);renderMedia();
      }));
     }
     box.append(button((saved?"Remplacer":"Ajouter")+" · "+label,()=>chooseManual(e.title,context,()=>box.isConnected,renderMedia,box)));
     slots.append(box);
    }
    hotelImage(photo,e,p=>{
     credit.textContent=p.source;
     if(p.file)externalLink(credit,"Voir la source","https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(p.file));
     const provider=hotelPicture(row,e);
     if(provider?.source!=="LiteAPI")return;
     for(const url of provider.urls.filter(x=>x!==photo.src).slice(0,room)){
      const image=make("img");image.alt="Photo de "+e.title+" · LiteAPI";image.loading="lazy";
      image.onerror=()=>image.remove();image.src=url;gallery.append(image);
     }
    },()=>{photo.remove();credit.textContent="Aucune photo vérifiée disponible. Ajoute une photo de cet hôtel."});
   }
   renderMedia();
   const detail=make("details");detail.append(make("summary","Informations de réservation"),make("p",e.notes||"Aucune note enregistrée."));if(placeSources(h.source?.url).length)externalLink(detail,"Découvrir cet hébergement",h.source.url);if(h.source?.url)detail.append(make("small",h.source.url),button("Copier le lien",async()=>{try{await navigator.clipboard.writeText(h.source.url)}catch{}}));card.append(detail,button("Modifier",edit));if(e.day)card.append(button("Voir la journée",()=>showPlanning(row,e.day)));if(h.expense)card.append(button("Budget",()=>showBudget(row)));card.append(button("Mes documents",()=>showVault(row,"documents")));onlinePanel.append(card)}
  function draw(){grid.replaceChildren();const q=M.searchText(search.value),rows=hotels.filter(e=>(!q||M.searchText(e.title).includes(q))&&(!filter.value||(filter.value==="confirmed"?e.confidence==="confirmed":e.confidence!=="confirmed")));note.textContent=rows.length+" hébergement(s)";for(const e of rows){const stage=stages.find(s=>s.id===e.destination_id),tile=button("",()=>showHotel(e)),img=make("img"),mark=make("span",e.confidence==="confirmed"?"✓ Confirmé":"À confirmer"),copy=make("div"),caption=make("small");tile.className="hotel-tile";img.alt="";img.loading="eager";mark.className="hotel-mark";copy.className="hotel-tile-copy";copy.append(make("strong",e.title),make("small",M.compactHotelDates(e.day,e.end_day)),caption);tile.append(img,mark,copy);caption.textContent="Recherche de la photo…";
    hotelImage(img,e,p=>{
     tile.classList.add("hotel-photo-ready");caption.textContent="";tile.title=p.source;
    },()=>{img.remove();caption.textContent="Ajouter une photo"});
    grid.append(tile)}if(!rows.length)grid.append(make("p","Aucun hôtel correspondant."))}search.oninput=draw;filter.onchange=draw;draw();if(focusId){const e=hotels.find(x=>x.id===focusId);if(e)showHotel(e)}}catch(e){if(turn===version)note.textContent=e.message||"Hébergements indisponibles."}
 }
 async function showTripScenarios(row,tool=""){
  const turn=++version;onlinePanel.replaceChildren();tripHeader(row,"Comparer des scénarios",tool);const msg=status(onlinePanel,"Chargement du voyage…");
  try{const [stages,data,expenses,profile]=await Promise.all([auth.destinations(row.id),auth.reservationData(row.id),auth.tripBudget(row.id),tripPreferences(row.id).catch(()=>null)]);if(turn!==version||!auth.connected()||activeTrip?.id!==row.id)return;const ctx=M.scenarioContext(row,stages);if(!ctx){msg.textContent="Complète les dates des étapes et résous les chevauchements avant de comparer (12 étapes maximum).";onlinePanel.append(button("Ouvrir le diagnostic",()=>showTripAudit(row)));return}
   msg.textContent="Même période et mêmes voyageurs · simulations indépendantes. Sauvegarde locale facultative. Aucune modification du voyage.";const currency=profile?.budget_currency||row.currency||"devise à préciser",baseline=ctx.stages.map(s=>({id:s.id,nights:M.days(s.arrival_date,s.departure_date)})),saved=[],original=M.compareTripScenario(row,stages,data.events,expenses,profile,{allocations:baseline}),evidencePanels=new Map();
   const account=auth.localAccountId(),storageKey=account&&row.id?"evasion-lab-scenarios-v1:"+account+":"+row.id:null,storePanel=make("section");storePanel.className="panel";storePanel.append(make("h3","Mes scénarios enregistrés"),make("p","Sur cet appareil uniquement, dans le stockage local de l’application, non chiffré par Évasion. Pas de synchronisation entre appareils ; une suppression des données de l’app peut les effacer. Les réservations sont revérifiées à la restauration."));const storeMsg=make("p");storeMsg.setAttribute("role","status");let blockedSnapshot=false;
   if(storageKey){try{const raw=localStorage.getItem(storageKey);if(raw!==null){let snapshot=null;try{if(raw.length<=30000)snapshot=JSON.parse(raw)}catch{}const loaded=M.restoreScenarioSnapshot(snapshot,row,stages,data.events,expenses,profile);if(loaded.status==="ok"){saved.push(...loaded.scenarios);storeMsg.textContent=saved.length+" scénario(s) restauré(s)."}else{blockedSnapshot=true;storeMsg.textContent="Sauvegarde incompatible avec le voyage actuel. Elle n’a pas été écrasée ; efface-la explicitement pour enregistrer de nouveaux scénarios."}}}catch{storeMsg.textContent="Stockage local indisponible."}const save=button("Enregistrer la comparaison sur cet appareil",()=>{if(turn!==version||auth.localAccountId()!==account)return;if(blockedSnapshot){storeMsg.textContent="Efface d’abord la sauvegarde incompatible.";return}const snapshot=M.makeScenarioSnapshot(row,stages,data.events,expenses,profile,saved);if(!snapshot){storeMsg.textContent="Sauvegarde impossible.";return}try{localStorage.setItem(storageKey,JSON.stringify(snapshot));storeMsg.textContent=saved.length+" scénario(s) enregistré(s)."}catch{storeMsg.textContent="Impossible d’enregistrer sur cet appareil."}}),remove=button("Effacer la sauvegarde locale",()=>{if(turn!==version||auth.localAccountId()!==account)return;if(!confirm("Effacer les scénarios enregistrés sur cet appareil ? Le voyage et les scénarios actuellement affichés ne seront pas modifiés."))return;try{localStorage.removeItem(storageKey);blockedSnapshot=false;storeMsg.textContent="Sauvegarde locale effacée."}catch{storeMsg.textContent="Suppression impossible."}});storePanel.append(save,remove)}else storeMsg.textContent="Sauvegarde locale indisponible pour cette session.";storePanel.append(storeMsg);onlinePanel.append(storePanel);
   const auto=make("section");auto.className="panel";auto.append(make("h3","Alternatives recommandées"),make("p","Évasion recherche des répartitions différentes en préservant les extrémités du voyage. Aucun tarif ni confort réel déduit du nombre d’étapes."));const priority=selectField(auto,"Priorité",[["balanced","Équilibre"],["price","Économies à rechercher"],["experiences","Découvertes"],["comfort","Confort à rechercher"],["relaxed","Détente"]]);priority.value=["balanced","price","experiences","comfort"].includes(profile?.priority)?profile.priority:"balanced";const autoResults=make("div");auto.append(button("Générer des alternatives",()=>{if(turn!==version||!auth.connected())return;const rec=M.recommendTripScenarios(row,stages,data.events,expenses,profile,priority.value);autoResults.replaceChildren();if(rec.status!=="ok"){autoResults.append(make("p","Comparaison indisponible."));return}autoResults.append(make("p",rec.recommended==="alternative"?"Une alternative structurelle améliore la priorité choisie sans réservation affectée détectée.":"Conserver le voyage enregistré comme référence : aucun avantage suffisamment établi pour recommander un changement."));for(const l of rec.limitations)autoResults.append(make("small",l));for(const [i,a] of rec.alternatives.entries()){const item=make("section");item.className="daily-idea";item.append(make("strong","Alternative "+(i+1)),make("p",a.scenario.stages.map(s=>s.name+" · "+s.nights+" n.").join(" → ")),make("p",a.scenario.confirmedAffected+" réservation(s) confirmée(s) à revérifier"));for(const reason of a.reasons)item.append(make("small",reason));item.append(button("Charger dans le comparateur",()=>{if(turn!==version||!auth.connected())return;for(const [pos,x] of a.allocations.entries()){const f=fields.find(y=>y.id===x.id);f.order.value=String(pos+1);f.nights.value=String(x.nights)}amount.value="";minutes.value="";comfort.value="unknown";invalidateCost();for(const x of costFields)x.field.value="";notice.textContent="Alternative chargée. Complète les estimations si disponibles puis ajoute-la à la comparaison.";panel.scrollIntoView({block:"start"})}));autoResults.append(item)}if(!rec.alternatives.length)autoResults.append(make("p","Aucune autre répartition exploitable."))}),autoResults);onlinePanel.append(auto);
   const panel=make("section");panel.className="panel";panel.append(make("h3","Construire une alternative"),make("p",ctx.start+" → "+ctx.end+" · "+ctx.nights+" nuits. Répartis toutes les nuits ; zéro retire une étape du scénario uniquement."));onlinePanel.append(panel);
   const fields=ctx.stages.map((s,i)=>{const label=make("div");label.append(make("strong",s.name));panel.append(label);return {id:s.id,order:input(label,"Ordre","number",String(i+1),{min:"1",max:String(ctx.stages.length),step:"1"}),nights:input(label,"Nuits","number",String(baseline[i].nights),{min:"0",max:String(ctx.nights),step:"1"})}});
   const amount=input(panel,"Estimation totale pour tous les voyageurs ("+currency+", facultative)","number","",{min:"0",step:"0.01"}),minutes=input(panel,"Durée totale des transports, aller-retour inclus (min, facultative)","number","",{min:"0",step:"1"}),comfort=selectField(panel,"Confort envisagé",[["unknown","Non précisé"],["budget","Économique"],["standard","Standard"],["premium","Haut de gamme"],["luxury","Luxe"]]);
   const cost=make("details");cost.className="panel";cost.append(make("summary","Décomposer le budget prévisionnel"),make("p","Montants manuels pour tout le groupe, dans la même devise. Laisse vide si inconnu ; 0 signifie un coût nul explicitement renseigné."));const costFields=M.costSlots.map(([id,label])=>({id,field:input(cost,label,"number","",{min:"0",step:"0.01"})})),costMsg=make("p");costMsg.setAttribute("role","status");let calculatedAmount=null;function invalidateCost(){if(calculatedAmount!==null&&amount.value===calculatedAmount)amount.value="";calculatedAmount=null;costMsg.textContent=""}for(const x of costFields)x.field.addEventListener("input",invalidateCost);amount.addEventListener("input",()=>{calculatedAmount=null});cost.append(button("Calculer le total",()=>{invalidateCost();const calc=M.scenarioCostBreakdown(Object.fromEntries(costFields.map(x=>[x.id,x.field.value===""?null:Number(x.field.value)])),currency);if(calc.status!=="ok"){costMsg.textContent="Vérifie les montants et la devise.";return}costMsg.textContent=calc.complete?"Total estimé : "+calc.total+" "+currency:"Sous-total connu : "+calc.subtotal+" "+currency+" · "+calc.missing.length+" poste(s) manquant(s). Aucun total complet déduit.";if(calc.complete){calculatedAmount=String(calc.total);amount.value=calculatedAmount}}),button("Effacer la décomposition",()=>{invalidateCost();for(const x of costFields)x.field.value="";amount.value=""}),costMsg);panel.append(cost,make("small","Estimations manuelles, même périmètre : transports, hôtels, activités et autres dépenses du voyage. Aucun prix fournisseur importé."));const notice=make("p");notice.setAttribute("role","status");const results=make("div");onlinePanel.append(results);
   function evidencePanel(scenario){
    const detail=make("details");detail.className="panel";detail.append(make("summary","Enrichir avec des sources externes"),make("p","Identifie chaque ville exacte. Les recherches sont effectuées à la demande : historique climatique, avis officiel et estimation routière. Aucun prix ou créneau réel n’est disponible via les prestataires non connectés."));const records=Object.create(null),routes=[],output=make("div"),research=make("div"),guard=()=>turn===version&&auth.connected()&&activeTrip?.id===row.id&&detail.isConnected;const stageRequests=new Map();let routeEpoch=0;const forecasts=Object.create(null),forecastRequests=new Map();
    function renderEvidence(){if(!guard())return;output.replaceChildren();const e=M.scenarioEvidence(scenario,records,routes);if(e.status!=="ok")return;const c=e.coverage;output.append(make("p","Sources renseignées : villes "+c.locations+"/"+c.stageCount+" · climat "+c.climate+"/"+c.stageCount+" · avis "+c.advice+"/"+c.stageCount+" · trajets "+c.roads+"/"+c.legCount));if(e.severe)output.append(make("strong","Avis officiel défavorable : ne pas retenir ce scénario sans réexamen."));else if(e.review)output.append(make("p","Contexte de sécurité à vérifier ; absence d’alerte formelle ne signifie pas absence de risque."));for(const s of e.stages){const line=make("section");line.append(make("strong",s.name),make("p",s.location?[s.location.name,s.location.region,s.location.country].filter(Boolean).join(" · "):"Ville exacte non identifiée"));if(s.season){for(const m of s.season.months)line.append(make("p","Mois "+m.month+" : maximum moyen "+Math.round(m.meanHighC)+" °C · jours humides "+Math.round(m.wetDayPct)+" %"));line.append(make("small",s.season.source+" · 2020–2024 · historique, pas une prévision"))}else line.append(make("small","Historique climatique indisponible."));const stage=scenario.stages.find(x=>x.id===s.id),weather=s.location?M.forecastWindow(stage,s.location):null,forecast=forecasts[s.id]?M.normalizeScenarioForecast(forecasts[s.id].raw,stage,s.location,forecasts[s.id].observedAt):null;if(weather?.available){line.append(make("p","Prévisions disponibles sur la partie du séjour comprise dans les 16 prochains jours."));if(forecast){for(const d of forecast.days)line.append(make("small",d.day+" · "+Math.round(d.low)+"–"+Math.round(d.high)+" °C · pluie "+Math.round(d.rain)+" %"));line.append(make("small","Open-Meteo · consulté "+forecast.observedAt+(forecast.complete?"":" · couverture partielle")))}const b=button("Consulter la météo réelle",async()=>{if(!guard())return;const req=M.forecastRequest(stage,s.location);if(!req)return;const seq=(forecastRequests.get(s.id)||0)+1;forecastRequests.set(s.id,seq);b.disabled=true;const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);try{const response=await fetch(req.url,{credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",signal:c.signal});if(!response.ok)throw Error("Prévisions indisponibles");const raw=await response.json(),observedAt=new Date().toISOString();if(!guard()||forecastRequests.get(s.id)!==seq)return;if(!M.normalizeScenarioForecast(raw,stage,s.location,observedAt))throw Error("Prévisions indisponibles ou incohérentes");forecasts[s.id]={raw,observedAt};renderEvidence()}catch{if(guard()&&forecastRequests.get(s.id)===seq)line.append(make("small","Prévisions indisponibles. L’historique reste indicatif."))}finally{clearTimeout(timer);b.disabled=false}});line.append(b);if(!forecast&&!forecastRequests.has(s.id))setTimeout(()=>{if(guard()&&b.isConnected&&!forecastRequests.has(s.id))b.click()},0)}else if(s.location)line.append(make("small","Séjour hors de la fenêtre de prévision ; historique uniquement."));line.append(make("p","Avis officiel : "+({"avoid-country":"éviter tout voyage","essential-country":"voyages essentiels uniquement",regional:"alerte régionale à consulter","no-formal-alert":"aucune alerte formelle signalée",unknown:"inconnu"})[s.advice.level]));if(s.advice.sourceUrl)line.append(make("small",s.advice.source+" · "+s.advice.observedAt+" · "+s.advice.sourceUrl));output.append(line)}for(const l of e.legs)output.append(make("p",l.from+" → "+l.to+" : "+(l.route?l.route.minutes+" min · "+l.route.distanceKm+" km (voiture, openrouteservice)":"trajet non estimé")));if(e.roadComplete)output.append(make("p","Total des seuls trajets routiers entre étapes : "+e.roadMinutes+" min. Ne comprend ni vols internationaux, ni transferts locaux, ni trafic réel."));output.append(make("small","Prix et disponibilités : API commerciales non connectées. Recherche manuelle uniquement."));research.replaceChildren();research.append(make("h3","Rechercher les offres"),make("p","Les liens ouvrent le navigateur externe et transmettent les destinations/dates nécessaires à la recherche. Aucun accès aux comptes fournisseurs ni réservation automatique."));for(const link of M.scenarioResearchLinks(scenario,profile,records)){const item=make("div");externalLink(item,link.title,link.url);item.append(make("small",link.note));research.append(item)}if(!M.scenarioResearchLinks(scenario,profile,records).length)research.append(make("small","Identifie une ville exacte pour préparer les recherches."));research.append(make("p","Reporte les tarifs totaux constatés dans la décomposition du budget du comparateur."))}
    for(const s of scenario.stages){const box=make("div"),found=make("div"),msg=make("small"),identify=button("Identifier "+s.name,async()=>{if(!guard())return;identify.disabled=true;const req=(stageRequests.get(s.id)||0)+1;stageRequests.set(s.id,req);found.replaceChildren();msg.textContent="Recherche…";try{const rows=M.normalizeLocationResults(await auth.searchLocations(s.name)).filter(x=>M.scenarioLocation(s,x));if(!guard()||req!==stageRequests.get(s.id))return;msg.textContent=rows.length?"Sélectionne la ville exacte.":"Aucune correspondance exacte ; aucune donnée inventée.";for(const loc of rows)found.append(button([loc.name,loc.region,loc.country].filter(Boolean).join(" · "),async()=>{if(!guard()||req!==stageRequests.get(s.id))return;const request=req+1;stageRequests.set(s.id,request);records[s.id]={location:loc};delete forecasts[s.id];forecastRequests.set(s.id,(forecastRequests.get(s.id)||0)+1);routeEpoch++;routes.length=0;found.replaceChildren();msg.textContent="Sources en cours de consultation…";renderEvidence();const country=M.advisoryCountry(loc);const [season,advice]=await Promise.all([seasonalFor(loc).catch(()=>null),country?auth.travelAdvice(country).catch(()=>null):Promise.resolve(null)]);if(!guard()||request!==stageRequests.get(s.id))return;records[s.id]={location:loc,season,advice};msg.textContent="Sources consultées (les données absentes restent inconnues).";renderEvidence()}))}catch{if(guard()&&req===stageRequests.get(s.id))msg.textContent="Recherche indisponible."}finally{identify.disabled=false}});box.append(identify,msg,found);detail.append(box)}
    const routeButton=button("Estimer les trajets en voiture entre étapes",async()=>{if(!guard())return;if(scenario.stages.length>6){output.append(make("p","Estimation limitée à six étapes par scénario."));return}if(!scenario.stages.every(s=>M.scenarioLocation(s,records[s.id]?.location))){output.append(make("p","Identifie d’abord toutes les villes."));return}const req=++routeEpoch;routeButton.disabled=true;routes.length=0;renderEvidence();try{for(let i=1;i<scenario.stages.length;i++){const a=scenario.stages[i-1],b=scenario.stages[i],payload=await auth.roadRoute(records[a.id].location,records[b.id].location).catch(()=>null);if(!guard()||req!==routeEpoch)return;routes.push({fromId:a.id,toId:b.id,payload})}renderEvidence()}finally{routeButton.disabled=false}});detail.append(routeButton,button("Revérifier la fraîcheur des données",renderEvidence),output,research);detail.ontoggle=()=>{if(detail.open)renderEvidence()};return {detail,refresh:renderEvidence};
   }
   function drawVisual(){const v=M.scenarioVisualComparison(original,saved);if(v.status!=="ok")return;const wrap=make("section");wrap.className="panel scenario-overview";wrap.append(make("h3","Comparer les itinéraires d’un regard"),make("p",v.nights+" nuits · même échelle · "+v.start+" → "+v.end));const legend=make("div");legend.className="scenario-legend";for(const l of v.legend){const item=make("span"),swatch=make("span");swatch.className="scenario-swatch scenario-color-"+l.color;swatch.setAttribute("aria-hidden","true");item.append(swatch,make("span",l.name));legend.append(item)}wrap.append(legend);for(const r of v.rows){const box=make("section");box.className="scenario-row";const name=r.index===0?"Voyage enregistré":"Scénario "+r.index;box.append(make("strong",name));const ns="http://www.w3.org/2000/svg",bar=document.createElementNS(ns,"svg");bar.setAttribute("viewBox","0 0 "+v.nights+" 1");bar.setAttribute("preserveAspectRatio","none");bar.setAttribute("class","scenario-bar");bar.setAttribute("aria-hidden","true");for(const seg of r.segments){const rect=document.createElementNS(ns,"rect");rect.setAttribute("x",String(seg.offset));rect.setAttribute("y","0");rect.setAttribute("width",String(seg.nights));rect.setAttribute("height","1");rect.setAttribute("class","scenario-color-"+seg.color);bar.append(rect)}box.append(bar);const timeline=make("div");timeline.className="scenario-segments";for(const seg of r.segments){const l=make("span"),dot=make("span");dot.className="scenario-swatch scenario-color-"+seg.color;dot.setAttribute("aria-hidden","true");l.append(dot,make("span",seg.name+" · "+seg.nights+" n."));timeline.append(l)}box.append(timeline);const facts=make("div");facts.className="scenario-facts";for(const [label,value] of [["Changements d’étape",String(r.transfers)+(r.index&&r.transferDelta!==0?" ("+(r.transferDelta>0?"+":"")+r.transferDelta+")":"")],["Étapes courtes",String(r.shortStages)],["Réservations à revoir",String(r.affected)],["Dont confirmées",String(r.confirmedAffected)]]){const cell=make("div");cell.append(make("strong",value),make("small",label));facts.append(cell)}box.append(facts);if(r.index){const estimate=make("p","Coût total estimé : "+(r.amount===null?"non renseigné":new Intl.NumberFormat("fr-FR").format(r.amount)+" "+r.currency)+" · transports : "+(r.travelMinutes===null?"non renseignés":r.travelMinutes+" min estimées"));estimate.className="scenario-estimate";box.append(estimate)}wrap.append(box)}wrap.append(make("small","La longueur des bandes représente les nuits, pas la distance parcourue. Les couleurs identifient les étapes, pas leur qualité. Tarifs et durées saisis manuellement, sans classement financier."));results.append(wrap)}
   function draw(){results.replaceChildren();drawVisual();for(const [i,s] of [original,...saved].entries()){const card=make("section");card.className="panel";card.append(make("h3",i===0?"Voyage enregistré":"Scénario "+i),make("p",s.stages.map(x=>x.name+" · "+x.nights+" n.").join(" → ")),make("p",s.transfers+" changement(s) d’étape · "+s.shortStages+" étape(s) sous le rythme souhaité ("+s.paceTarget+" nuits indicatives)"),make("p","Envies reconnues dans le catalogue : "+(s.matchedInterests.map(t=>M.interestLabels[t]||t).join(", ")||"aucune renseignée")+(s.interestCoverageKnown?"":" · catalogue incomplet")),make("p","Réservations à revérifier : "+s.affected.length+" dont "+s.confirmedAffected+" confirmée(s)"));if(i===0){const t=M.expenseTotals(expenses);for(const v of t.totals)card.append(make("p","Montants enregistrés : "+v.total/100+" "+v.currency));card.append(make("small",t.missing+" montants manquants · non comparables à une estimation totale."))}else{card.append(make("p","Estimation totale : "+(s.estimate.amount===null?"inconnue":s.estimate.amount+" "+s.estimate.currency)),make("p","Transports : "+(s.estimate.travelMinutes===null?"durée inconnue":s.estimate.travelMinutes+" min estimées")),make("p","Confort envisagé : "+(M.comfortLabels[s.estimate.comfort]||"non précisé")));if(s.estimate.budgetDelta!==null)card.append(make("p","Écart estimé au budget cible : "+s.estimate.budgetDelta+" "+s.estimate.currency));for(const e of s.affected)card.append(make("small",(e.confirmed?"Confirmée · ":"")+e.title+" : "+e.reason));for(const v of s.recordedAtRisk.totals)card.append(make("p","Montants liés aux réservations à vérifier : "+v.total/100+" "+v.currency+" (dont payé renseigné : "+v.paid/100+"). Ce n’est pas une estimation des pertes."));if(s.gatewayReview)card.append(make("p","Vérifier la compatibilité avec les aéroports aller-retour."));card.append(button("Retirer ce scénario",()=>{evidencePanels.delete(s);saved.splice(i-1,1);draw()}))}if(!evidencePanels.has(s))evidencePanels.set(s,evidencePanel(s));const evidence=evidencePanels.get(s);card.append(evidence.detail);results.append(card);if(evidence.detail.open)evidence.refresh()}}
   panel.append(button("Ajouter à la comparaison",()=>{if(turn!==version||!auth.connected())return;if(saved.length>=3){notice.textContent="Trois alternatives maximum.";return}const order=fields.map(f=>({...f,pos:Number(f.order.value)}));if(order.some(f=>!Number.isInteger(f.pos)||f.pos<1||f.pos>fields.length)||new Set(order.map(f=>f.pos)).size!==fields.length){notice.textContent="Chaque ordre doit être unique, de 1 à "+fields.length+".";return}const allocations=order.sort((a,b)=>a.pos-b.pos).map(f=>({id:f.id,nights:f.nights.value===""?NaN:Number(f.nights.value)}));const s=M.compareTripScenario(row,stages,data.events,expenses,profile,{allocations,amount:amount.value===""?null:Number(amount.value),travelMinutes:minutes.value===""?null:Number(minutes.value),comfort:comfort.value});if(s.status!=="ok"){notice.textContent="Vérifie la répartition des nuits et les estimations.";return}saved.push(s);notice.textContent="Alternative ajoutée. Aucune donnée du voyage modifiée.";draw()}),notice);draw();
  }catch(e){if(turn===version)msg.textContent="Comparaison indisponible : "+(e.message||"données incomplètes")}
 }
 async function showTripAudit(row,tool=""){
  const turn=++version;onlinePanel.replaceChildren();tripHeader(row,"Diagnostic du voyage",tool);const msg=status(onlinePanel,"Analyse des données enregistrées…");
  try{const [stages,data,expenses,profile]=await Promise.all([auth.destinations(row.id),auth.reservationData(row.id),auth.tripBudget(row.id),tripPreferences(row.id).catch(()=>null)]);if(turn!==version||!auth.connected()||activeTrip?.id!==row.id)return;
   const report=M.auditTrip(row,stages,data.events,expenses,profile);if(report.status!=="ok"){msg.textContent="Diagnostic incomplet : données indisponibles.";return}const c=report.checks,n=c.nights,conflicts=report.issues.filter(x=>x.severity==="conflict").length;
   msg.textContent=conflicts?conflicts+" type(s) d’incohérences à examiner en priorité.":"Aucune incohérence structurelle détectée par les contrôles disponibles.";
   const summary=make("section");summary.className="panel";summary.append(make("h3","Vue d’ensemble"),make("p",n.total+" nuits analysées · "+c.bookings+" réservations · "+c.expenses+" dépenses"),make("p",report.issues.length+" points de contrôle à examiner."),make("small","Analyse des données saisies uniquement. Les trajets, durées, disponibilités et correspondances ne sont pas vérifiés. "+(c.profileAvailable?"":"Profil indisponible : contrôle du retour aéroport incomplet.")));onlinePanel.append(summary);
   const resolutions=M.tripResolutionOptions(row,stages,data.events,expenses,profile);
   for(const issue of report.issues){const card=make("section");card.className="panel";card.append(make("small",issue.severity==="conflict"?"Incohérence à examiner":"Information à vérifier"),make("h3",issue.title+" ("+issue.count+")"),make("p",issue.detail),button(issue.section==="budget"?"Ouvrir le budget":issue.section==="stages"?"Voir les étapes":"Ouvrir le planning",()=>{if(turn!==version||!auth.connected())return;if(issue.section==="budget")showBudget(row);else if(issue.section==="stages")showTripHome(row);else showPlanning(row,issue.day||undefined)}));const resolution=resolutions.options.find(x=>x.code===issue.code);if(resolution){const detail=make("details");detail.append(make("summary","Solutions proposées"),make("p",resolution.action));for(const draft of resolution.drafts){const p=make("section");p.className="daily-idea";p.append(make("strong",draft.title),make("p",draft.day+(draft.endDay?" → "+draft.endDay:"")),make("p","Simulation : "+draft.preview.before+" → "+draft.preview.after+" point(s) de ce type. Une réservation à confirmer et une dépense à renseigner ; tarif et disponibilité inconnus."),button("Préparer le brouillon",async()=>{if(turn!==version||!auth.connected())return;try{const [freshStages,freshData,freshExpenses]=await Promise.all([auth.destinations(row.id),auth.reservationData(row.id),auth.tripBudget(row.id)]);if(turn!==version||!auth.connected())return;const fresh=M.tripResolutionOptions(row,freshStages,freshData.events,freshExpenses,profile).options.find(x=>x.code===draft.issueCode)?.drafts.find(x=>x.destinationId===draft.destinationId&&x.day===draft.day&&x.endDay===draft.endDay);if(!fresh){showTripAudit(row);return}showReservation(row,fresh.day,fresh)}catch{if(turn===version)msg.textContent="Impossible de revérifier ce brouillon. Actualise le diagnostic."}}));detail.append(p)}card.append(detail)}onlinePanel.append(card)}
   onlinePanel.append(button("Actualiser le diagnostic",()=>showTripAudit(row,tool)));
  }catch(e){if(turn===version)msg.textContent="Diagnostic indisponible : "+(e.message||"données incomplètes")}
 }
 function showArchive(row,archive){const f=writeForm(archive?"Archiver le voyage":"Restaurer le voyage",()=>archive?showTripHome(row):showOnline(undefined,true));f.fields.append(make("h3",row.title),make("p",archive?"Le voyage sera retiré de la liste active, sans supprimer ses réservations, dépenses ou préférences. Son propriétaire pourra le restaurer.":"Le voyage réapparaîtra dans la liste active avec ses données."));const label=make("label"),ack=make("input");ack.type="checkbox";ack.required=true;label.append(ack,document.createTextNode(archive?" Je confirme l’archivage.":" Je confirme la restauration."));f.fields.append(label);f.run(async()=>{if(!ack.checked)throw Error("Confirmation requise.");await auth.archiveTrip(row.id,archive);budgetViews.delete(row.id);planningOpen.delete(row.id);showOnline(archive?"Voyage archivé.":"Voyage restauré.")})}
 const preferenceFields=[
  ["pace","Rythme",M.paceLabels,"any"],
  ["comfort","Confort",M.comfortLabels,"any"],
  ["priority","Priorité",M.priorityLabels,"balanced"]
 ];
 function preferenceKey(id){
  const account=auth.localAccountId();
  return account?"evasion-travel-tastes-v1:"+account+":"+id:null;
 }
 function localTastes(key){
  const values={};
  if(!key)return values;
  try{
   const raw=JSON.parse(localStorage.getItem(key));
   for(const [name,,labels] of preferenceFields){
    if(typeof raw?.[name]==="string"&&Object.hasOwn(labels,raw[name]))values[name]=raw[name];
   }
   if(Array.isArray(raw?.interests))values.interests=Object.keys(M.interestLabels).filter(k=>raw.interests.includes(k));
  }catch{}
  return values;
 }
 async function tripPreferences(id){
  const key=preferenceKey(id),profile=await auth.getPreferences(id);
  const local=localTastes(key);
  return Object.keys(local).length?{pace:"any",comfort:"any",priority:"balanced",interests:[],...profile,...local}:profile;
 }
 async function showPreferences(row,tool=""){
  const turn=++version,key=preferenceKey(row.id);
  onlinePanel.replaceChildren();tripHeader(row,"Mes préférences",tool);
  const msg=status(onlinePanel,"Chargement…");
  const current=()=>turn===version&&auth.connected()&&activeTrip?.id===row.id&&key===preferenceKey(row.id);
  try{
   const p=await auth.getPreferences(row.id);
   if(!current())return;
   if(!key)throw Error("Reconnecte-toi pour ajuster tes préférences.");
   msg.textContent="Ces choix adaptent les prochaines suggestions pour ce voyage sur cet appareil. Tes réservations restent inchangées.";
   const editor=make("section"),fields={},checks={},feedback=make("p");
   editor.className="panel trip-tastes";feedback.setAttribute("role","status");
   for(const [name,label,labels] of preferenceFields)fields[name]=selectField(editor,label,Object.entries(labels));
   const group=make("fieldset");
   group.append(make("legend","Mes centres d’intérêt"));
   for(const [id,title] of Object.entries(M.interestLabels)){
    const label=make("label"),box=make("input");box.type="checkbox";
    checks[id]=box;label.append(box,make("span",title));group.append(label);
   }
   function fill(values){
    for(const [name,,,fallback] of preferenceFields)fields[name].value=values[name]||fallback;
    for(const [id,box] of Object.entries(checks))box.checked=values.interests?.includes(id)||false;
   }
   function read(){
    const values={interests:Object.keys(checks).filter(id=>checks[id].checked)};
    for(const [name,field] of Object.entries(fields))values[name]=field.value;
    return values;
   }
   function update(reset){
    if(!current())return;
    try{
     if(reset)localStorage.removeItem(key);
     else{
      const changed=read();
      for(const [name,,,fallback] of preferenceFields)if(changed[name]===(p?.[name]||fallback))delete changed[name];
      if(Object.keys(checks).every(id=>checks[id].checked===Boolean(p?.interests?.includes(id))))delete changed.interests;
      if(Object.keys(changed).length)localStorage.setItem(key,JSON.stringify(changed));
      else localStorage.removeItem(key);
     }
     fill({...p,...localTastes(key)});
     feedback.textContent=reset?"Préférences initiales rétablies.":"Préférences enregistrées sur cet appareil.";
    }catch{feedback.textContent="Enregistrement impossible. Vérifie l’espace disponible sur cet appareil."}
   }
   const save=button("Enregistrer mes préférences",()=>update(false));
   save.className="primary";
   editor.onchange=()=>feedback.textContent="Modifications à enregistrer";
   fill({...p,...localTastes(key)});
   editor.append(group,save,feedback,button("Rétablir les préférences initiales",()=>update(true)));
   onlinePanel.append(editor);
   if(!p)return;
   const original=make("details");original.className="panel";
   original.append(make("summary","Profil initial du voyage"));onlinePanel.append(original);
   const s=make("section");s.className="panel";for(const [k,v] of [["Recherche initiale",({known:"Destination connue",compare:"Comparaison",open:"Inspiration"})[p.destination_mode]||"Non précisée"],["Destinations étudiées",Array.isArray(p.requested_destinations)?p.requested_destinations.join(" · ")||"Ouvert aux suggestions":"Non précisées"],["Départ",p.origin||"À préciser"],["Voyageurs",p.adults+" adulte(s), "+p.children+" enfant(s)"],["Budget total",p.budget===null?"À préciser":p.budget+" "+p.budget_currency],["Rythme",M.paceLabels[p.pace]],["Confort",M.comfortLabels[p.comfort]],["Priorité",M.priorityLabels[p.priority]],["Envies",(p.interests||[]).map(x=>M.interestLabels[x]).join(", ")||"Sans préférence"],["Événement souhaité",p.event_wish?p.event_wish.name+(p.event_wish.date?" · "+p.event_wish.date:" · date à confirmer"):"Aucun précisé"],["Événement retenu",p.selected_event?p.selected_event.title+" · "+p.selected_event.date+" · à organiser":"Aucun retenu"],["Contraintes",p.notes||"Aucune précisée"]])s.append(make("strong",k),make("p",String(v)));original.append(s);if(p.itinerary_draft?.stops?.length){const itinerary=make("section");itinerary.className="panel";itinerary.append(make("h3","Itinéraire proposé"),make("p","Répartition initiale proposée, non confirmée. Les étapes actuelles figurent dans ton espace voyage."));for(const x of p.itinerary_draft.stops)itinerary.append(make("strong",x.name+" · "+x.nights+" nuit(s)"),make("p",x.arrival?x.arrival+" → "+x.departure+" · dates proposées":"Dates à définir"));for(const w of p.itinerary_draft.warnings||[])itinerary.append(make("p",w));original.append(itinerary)}
  }catch(e){if(turn===version)msg.textContent=e.message||"Profil indisponible."}
 }

 function savedStageLocation(stage,profile){
  const locations=profile?.geographic_stops;
  const saved=Array.isArray(locations)?locations.find(place=>place?.id===stage.id):null;
  return M.geoPoint(saved)?saved:M.geoPoint(stage)?stage:M.exactCity(stage);
 }
 function savedStageAdvice(stage,profile){
  const checks=profile?.travel_advice?.checks;
  return Array.isArray(checks)?checks.find(advice=>advice?.locations?.includes?.(stage.name)):null;
 }
 function restrictedLeisure(advice){return ["avoid-country","essential-country"].includes(advice?.level)}

 // Highlights and the designer share a server cooldown and concurrency limit.
 function createTourismQueue(now=()=>performance.now(),later=setTimeout){
  const pending=[];
  let running=false,timer=null,nextStart=0;
  function schedule(){
   if(running||timer!==null||!pending.length)return;
   timer=later(dispatch,Math.max(0,nextStart-now()));
  }
  async function dispatch(){
   timer=null;
   // Recheck on dispatch: the user may have picked a route or left a card while waiting.
   for(let i=pending.length-1;i>=0;i--){
    if(!pending[i].current())pending.splice(i,1)[0].reject(Error("Recherche annulée."));
   }
   if(!pending.length)return;
   if(now()<nextStart){schedule();return}
   const index=pending.reduce((first,job,i)=>job.priority<pending[first].priority?i:first,0);
   const job=pending.splice(index,1)[0];
   running=true;nextStart=now()+16000;
   try{job.resolve(await job.run())}catch(e){job.reject(e)}
   finally{running=false;schedule()}
  }
  return (priority,current,run)=>new Promise((resolve,reject)=>{
   pending.push({priority,current,run,resolve,reject});schedule();
  });
 }
 const queueTourism=createTourismQueue();

 // Designer selections are suggestions, never confirmed reservations or estimated prices.
 const designerCache=new Map();
 const hotelSources=new Map();
 function sourceKey(loc){return JSON.stringify([auth.localAccountId(),loc.latitude,loc.longitude])}
 function hotelSourcesFor(loc){
  const key=sourceKey(loc);
  let sources=hotelSources.get(key);
  if(!sources||Date.now()-sources.at>1800000){
   sources={at:Date.now()};hotelSources.set(key,sources);
   while(hotelSources.size>24)hotelSources.delete(hotelSources.keys().next().value);
  }
  return sources;
 }
 async function documentedSearch(loc,profile,guard){
  const sources=hotelSourcesFor(loc);
  const merge=()=>M.mergeDesignerSources(sources.osm,sources.wiki,loc,profile,Date.now(),sources.wikidata);
  if(merge().hotels.length)return merge();
  const language=["US","GB","AU","CA","NZ","SG","IE"].includes(loc.countryCode)?"en":"fr";
  // Wikidata has an independent endpoint. Do not wait for activities or highlights.
  const fast=Promise.resolve(auth.discoverWikidataHotels?.(loc.latitude,loc.longitude,language)).then(raw=>{sources.wikidata=raw});
  const local=sources.pending||queueTourism(0,guard,async()=>{
   if(sources.pending)return sources.pending;
   if(!sources.osm)sources.osm=await auth.discoverExperiences(loc.latitude,loc.longitude,"designer");
  });
  try{return await Promise.any([fast,local].map(async task=>{
   await task;const result=merge();if(!result.hotels.length)throw Error();return result;
  }))}catch{return merge()}
 }

 async function designerSearch(loc,profile,guard=()=>true,refresh=false){
  const account=auth.localAccountId();
  const includeHotels=profile.requireLiveHotels!==true;
  if(!account||!M.geoPoint(loc))throw Error("Lieu non identifié.");
  const key=JSON.stringify([account,loc.latitude,loc.longitude,includeHotels]);
  const current=()=>auth.localAccountId()===account&&guard();
  if(!current())throw Error("Recherche annulée.");
  const merge=entry=>M.mergeDesignerSources(entry.osm,entry.wiki,loc,profile,Date.now(),entry.wikidata,entry.highlights);
  const hit=()=>{const entry=designerCache.get(key);return !refresh&&entry&&Date.now()-entry.at<1800000?entry:null};
  const cached=hit();
  if(cached)return merge(cached);
  const entry=await queueTourism(0,current,async()=>{
   const existing=hit();
   if(existing)return existing;
   const language=["US","GB","AU","CA","NZ","SG","IE"].includes(loc.countryCode)?"en":"fr";
   const sources=hotelSourcesFor(loc);
   sources.pending=auth.discoverExperiences(loc.latitude,loc.longitude,"designer").catch(()=>null).then(raw=>sources.osm=raw);
   const [osm,wiki,wikidata]=await Promise.all([
    sources.pending,
    auth.discoverPlaces(loc.latitude,loc.longitude,language).catch(()=>null).then(raw=>sources.wiki=raw),
    includeHotels?Promise.resolve(auth.discoverWikidataHotels?.(loc.latitude,loc.longitude,language)).catch(()=>null):null
   ]);
   return {at:Date.now(),osm,wiki,wikidata};
  });
  if(!current())throw Error("Recherche annulée.");
  let found=merge(entry);
  if(!found.activities.length&&entry.highlights===undefined){
   // The secondary search shares the service cooldown with the primary catalogue.
   const highlights=await queueTourism(0,current,()=>auth.discoverExperiences(loc.latitude,loc.longitude,"highlights")).catch(()=>null);
   if(!current())throw Error("Recherche annulée.");
   entry.highlights=highlights;
   found=merge(entry);
  }
  if(found.status==="ok"&&found.activities.length){
   designerCache.set(key,entry);
   while(designerCache.size>20)designerCache.delete(designerCache.keys().next().value);
  }
  return found;
 }
 function illustrate(card,p){
  const figure=make("figure");figure.className="place-art";
  if(p.kind==="hotel"){
   figure.dataset.scene="hotel";card.append(figure);
   const watcher=new IntersectionObserver(async entries=>{
    if(!entries.some(entry=>entry.isIntersecting))return;
    watcher.disconnect();
    try{
     const id=await hotelSourceId(p.sourceUrl);
     const ref=/^Q[1-9][0-9]*$/.test(id)?await wikidataHotelPhoto(id):null;
     if(!figure.isConnected)return;
     if(!ref){
      if(M.designerArticleRequest(p))addHomePlacePhoto(figure,p,()=>figure.isConnected,true);
      return;
     }
     const img=make("img");img.alt=p.title;img.referrerPolicy="no-referrer";
     img.src=ref.urls[0];await img.decode();
     if(!figure.isConnected)return;
     const caption=make("figcaption",ref.source);
     externalLink(caption,"Source","https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(ref.file));
     figure.append(img,caption);
    }catch{figure.remove()}
   });
   watcher.observe(figure);return;
  }
  figure.dataset.scene=/musée|museum|art|temple|culture|monument/i.test([p.title,p.type,p.tags].join(" "))?"culture":"nature";
  card.append(figure);
  if(!M.designerArticleRequest(p)||typeof addHomePlacePhoto!=="function")return;
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(x=>x.isIntersecting))return;
   observer.disconnect();
   addHomePlacePhoto(figure,p,()=>figure.isConnected,true);
  });
  observer.observe(figure);
 }
 function designerDetails(card,p,s,profile){illustrate(card,p);const why=make("details");why.className="designer-research";why.append(make("summary","Pourquoi ce choix ?"));for(const reason of M.designerReasons(p,profile))why.append(make("p",reason));for(const link of M.designerResearchLinks(p,s,profile)){const a=make("a",link.label);a.href=link.url;a.rel="noreferrer noopener";a.referrerPolicy="no-referrer";a.className="research-link";why.append(a)}const source=make("a","Source : "+p.source);source.href=p.sourceUrl;source.rel="noreferrer noopener";source.referrerPolicy="no-referrer";why.append(source,make("small","Les liens ouvrent une recherche externe, pas une offre ni une réservation vérifiée."));card.append(why);const request=M.designerArticleRequest(p);if(request){let started=false;why.addEventListener("toggle",async()=>{if(!why.open||started||!card.isConnected)return;started=true;const account=auth.localAccountId(),figure=make("figure");figure.className="designer-verified-photo";const status=make("small","Recherche d’une photographie du lieu…");figure.append(status);why.prepend(figure);try{const result=M.normalizeDestinationBrief(await auth.destinationBrief(request));if(account!==auth.localAccountId()||!card.isConnected)return;if(!result?.photo){status.textContent="Aucune photographie vérifiée disponible.";return}const img=make("img");img.alt=p.title;figure.replaceChildren(img,photoCredit(result.photo));loadPhoto(img,result.photo,()=>{},()=>{figure.replaceChildren(make("small","Photo momentanément indisponible."))})}catch{if(card.isConnected)status.textContent="Photographie indisponible."}})}}
 const expiredHotelVerification="La vérification des hôtels a expiré. Actualise les disponibilités.";
 function wizardHotels(parent,stages,profile,period,draft,event,session,guard,{
  activitiesForStage,documentedForStage,onDocumented,onVerifiedHotels,onSplit,onDates,onBusy,onClearExpiryWarning
 }){
  const mode=profile.hotelProviderMode||"sandbox",sandbox=mode==="sandbox",action=name=>sandbox?"sandbox-"+name:name;
  const section=make("section"),message=make("p"),results=make("div");
  section.className="panel wizard-verified-hotels";message.setAttribute("role","status");
  section.append(make("h3",sandbox?"Hébergements proposés":"Hébergements disponibles"));
  if(sandbox)section.append(make("small","Mode test · tarifs et disponibilités simulés par LiteAPI. Aucune réservation ni paiement."));
  else section.append(make("small","Mode réel · Recherche de tarifs LiteAPI. Aucune réservation ni paiement automatique."));
  const retryAvailability=button("Actualiser la recherche",()=>{void open()});
  retryAvailability.hidden=true;
  const documentedResults=make("div");
  section.append(message,retryAvailability,results,documentedResults);
  parent.prepend(section);
  const stageRequests=stages.map(stage=>({latitude:stage.latitude,longitude:stage.longitude,checkin:stage.arrival,checkout:stage.departure}));
  const offsets=M.hotelDateOffsets(period,draft,event);
  const outsideSandboxDates="Dates hors de la période couverte par le fournisseur. Tu peux créer ce voyage sans offre hôtelière.";
  function sandboxDatesCovered(){
   const today=new Date().toISOString().slice(0,10),lastDate=M.shift(today,365);
   return stageRequests.every(stage=>stage.checkout>today&&stage.checkin<=lastDate)&&offsets.some(offset=>
    M.shift(stageRequests[0].checkin,offset)>=today&&M.shift(stageRequests.at(-1).checkout,offset)<=lastDate);
  }
  if(!draft.flight_gateway?.calendar&&stages.every(stage=>M.validDate(stage.arrival)&&M.validDate(stage.departure))){
   section.append(make("small","Dates d’hôtel provisoires. Vérifie tes nuits après avoir confirmé les horaires sur l’accueil du voyage."));
  }
  const dateFormat=new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
  const showDate=date=>dateFormat.format(new Date(date+"T12:00:00Z"));
  const dates=(from,to)=>showDate(from)+" → "+showDate(to);
  const money=n=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:profile.budget_currency}).format(n);
  let targets=M.designerBudget(stages,profile,profile.returnToFirst!==false);
  let plan=null,searchedStages=[],staleStages=[],adopted=false,opened=false,pending=false,selected=[];
  const manualSelections=new Set();
  const shortlist=stages.map(stage=>{
   const key=JSON.stringify([stage.countryCode,stage.name,stage.latitude,stage.longitude]);
   if(!session.shortlists.has(key))session.shortlists.set(key,new Map());
   return session.shortlists.get(key);
  });
  const divisionKey=i=>JSON.stringify([i,stages[i].name,stages[i].countryCode,stages[i].nights]);
  const comparison=make("div"),splits=stages.map((_,i)=>session.divisions.get(divisionKey(i))||null);
  splits.forEach((rows,i)=>{if(rows)onSplit(i,rows)});
  function stayButton(i,name,choose){
   const b=button("",()=>{
    if(!guard())return;
    const names=stayNames(i),active=names.includes(name);
    if(!splits[i]&&(!names.length||active)){choose();syncStays();return}
    const next=active?names.filter(x=>x!==name):[...names,name];
    if(next.length===1){
     divide(i,false);
     const target=[...section.querySelectorAll(".stay-choice")].find(x=>x.hotelIndex===i&&x.hotelName===next[0]);
     if(target&&!stayNames(i).includes(next[0]))target.choose();
    }else divide(i,true,next);
    syncStays();
    comparison.querySelector('[data-allocation="'+i+'"]')?.scrollIntoView({block:"center"});
   });
   b.hotelIndex=i;b.hotelName=name;b.choose=choose;b.className="stay-choice";
   b.sync=()=>{
    const names=stayNames(i),active=names.includes(name);
    b.textContent=active?"✓ Dans mon séjour":names.length?"Ajouter au séjour":"Séjourner ici";
    b.disabled=!active&&names.length>=stages[i].nights;
    b.setAttribute("aria-pressed",String(active));
    b.hidden=!splits[i]&&(!names.length||active||stages[i].nights<2);
   };
   b.sync();return b;
  }
  function stayNames(i){
   const main=documentedForStage(i)?.title||selected[i]?.name;
   return splits[i]?.map(x=>x.name)||(main?[main]:[]);
  }
  function syncStays(){for(const b of section.querySelectorAll(".stay-choice"))b.sync()}
  function divide(i,enabled,chosenNames){
   const nights=stages[i].nights,names=chosenNames||[...new Set(shortlist[i].values())];
   splits[i]=enabled?names.map((name,j)=>({name,nights:Math.floor(nights/names.length)+(j<nights%names.length?1:0)})):null;
   if(enabled)session.divisions.set(divisionKey(i),splits[i]);
   else session.divisions.delete(divisionKey(i));
   for(const node of section.querySelectorAll("[data-single-hotel]")){
    if(Number(node.dataset.singleHotel)===i)node.hidden=enabled;
   }
   syncStays();onSplit(i,splits[i]);
   paintShortlist();
  }
  function allocation(box,i){
   const stage=stages[i],count=new Set(shortlist[i].values()).size;
   if(!splits[i]&&count<2)return;
   if(!splits[i]&&count>stage.nights){box.append(make("p","Pour répartir les nuits, garde au maximum un hôtel par nuit."));return}
   const rows=splits[i];
   box.append(button(rows?"Revenir à un seul hôtel":"Répartir mes nuits entre ces hôtels",()=>divide(i,!rows)));
   if(!rows)return;
   const editor=make("section"),summary=make("p");
   editor.className="night-allocation";editor.dataset.allocation=i;
   editor.append(make("strong",stage.nights+" nuits · ordre de sélection"),make("small","Modifie chaque durée librement. Les autres hôtels se partagent les nuits restantes. Tarifs et disponibilités à revérifier pour chaque période."));
   const fields=rows.map((h,j)=>{
    const field=input(editor,h.name+" · nuits","number",String(h.nights),{min:1,max:stage.nights,step:1});
    const max=stage.nights-rows.length+1;
    field.max=String(max);
    field.oninput=()=>{
     const value=field.valueAsNumber;
     if(!Number.isInteger(value)||value<1||value>max){
      summary.textContent="Choisis entre 1 et "+max+" nuit(s) pour cet hôtel.";
      return;
     }
     let delta=value-h.nights;
     h.nights=value;
     for(let k=rows.length-1;k>=0&&delta!==0;k--){
      if(k===j)continue;
      const take=Math.min(delta,rows[k].nights-1);
      rows[k].nights-=take;delta-=take;
      fields[k].value=String(rows[k].nights);
     }
     update();onSplit(i,rows);
    };
    field.onblur=()=>{field.value=String(h.nights);update()};
    return field;
   });
   function update(){
    try{summary.textContent=M.hotelSegments(stage,rows).map(x=>x.name+" · "+(x.arrival?dates(x.arrival,x.departure):x.nights+" nuit(s)")).join(" / ")}
    catch(e){summary.textContent=e.message}
   }
   update();editor.append(summary);box.append(editor);
  }
  section.append(comparison);
  function paintShortlist(){
   comparison.replaceChildren();
   shortlist.forEach((hotels,i)=>{
    if(!hotels.size&&!splits[i])return;
    const box=make("section");
    box.className="hotel-compare";
    box.append(make("h4",stages[i].name+" · Ma sélection"),make("small","Sélectionne plusieurs hôtels pour les comparer ou répartir tes nuits."));
    for(const [key,name] of hotels){
     const remove=button("Retirer",()=>{
      hotels.delete(key);
      paintShortlist();
     });
     remove.setAttribute("aria-label","Retirer "+name+" de ma sélection");
     const row=make("div");
     row.append(make("span",name),remove);box.append(row);
    }
    allocation(box,i);comparison.append(box);
   });
   for(const node of section.querySelectorAll(".hotel-compare-choice"))node.syncChoice();
  }
  function comparisonButton(i,key,name){
   const hotels=shortlist[i];
   const toggle=button("",()=>{
    if(!guard())return;
    if(hotels.has(key))hotels.delete(key);else hotels.set(key,name);
    paintShortlist();
   });
   toggle.className="hotel-compare-choice";
   toggle.syncChoice=()=>{
    toggle.setAttribute("aria-pressed",String(hotels.has(key)));
    toggle.textContent=hotels.has(key)?"✓ Comparé":"+ Comparer";
   };
   toggle.syncChoice();
   return toggle;
  }
  paintShortlist();
  function loading(label){
   message.classList.add("ev-loading");message.textContent=label;
   const progress=make("progress");
   progress.setAttribute("aria-label",label);message.append(progress);
   const timer=setTimeout(()=>{
    if(guard()&&message.contains(progress))message.append(make("small","Toujours en cours… Tu peux consulter le planning ci-dessous."));
   },5000);
   return ()=>{clearTimeout(timer);progress.remove();message.classList.remove("ev-loading")};
  }
  const documentedSections=new Map(),documentedRefresh=new Map();
  const anchorFor=i=>M.hotelSearchAnchor(stageRequests[i],activitiesForStage(i));
  function staleStage(i){
   const searched=searchedStages[i],current=anchorFor(i);
   return !searched||!current||searched.latitude!==current.latitude||searched.longitude!==current.longitude;
  }
  const hotelTarget=i=>targets?.specified?targets.rows[i]?.hotel:null;
  const rankedHotels=(leg,i)=>M.rankLiveHotels(leg.offers,profile,hotelTarget(i));
  function selectAutomaticHotels(){
   selected=plan.legs.map((leg,i)=>documentedForStage(i)?null:manualSelections.has(i)?selected[i]:staleStages[i]?null:rankedHotels(leg,i)[0]||null);
  }

  function showDocumentedFallback(indices=stages.map((_,i)=>i)){
   for(const i of indices){
    if(documentedSections.has(i))continue;
    const stage=stages[i],details=make("details"),list=make("div");
    details.className="documented-hotel-stage";list.className="hotel-rail";
    const notice=make("p","Prix, disponibilité et activité actuelle de l’établissement à vérifier.");
    notice.setAttribute("role","status");
    details.append(make("summary",stage.name+" · Hébergements documentés"),notice,list);
    documentedSections.set(i,details);
    documentedResults.append(details);
    let loading=false,loaded=false;
    details.addEventListener("toggle",async()=>{
     if(!details.open||loading||loaded||!guard())return;
     if(!M.geoPoint(stage)){notice.textContent="Ville exacte à préciser.";return}
     loading=true;notice.classList.add("ev-loading");
     notice.textContent="Recherche d’hébergements documentés…";
     try{
      const found=await documentedSearch(stage,profile,guard);
      if(!guard()||!details.isConnected)return;
      const places=[...found.hotels];
      session.hotelSources??=new Map();
      for(const place of places)if(placeSources(place.sourceUrl).length)session.hotelSources.set(JSON.stringify([i,place.title]),place.sourceUrl);
      const current=documentedForStage(i);
      if(current&&!places.some(place=>place.id===current.id))places.push(current);
      if(!places.length){notice.textContent=found.partial||found.status!=="ok"?"Sources d’hébergement momentanément indisponibles.":"Aucun hébergement documenté trouvé.";return}
      notice.textContent="Prix, disponibilité et activité actuelle de l’établissement à vérifier.";
      function refresh(){
       const ranked=M.rankDesignerHotels(places,[],activitiesForStage(i)).slice(0,8);
       const retained=documentedForStage(i);
       if(retained&&!ranked.some(place=>place.id===retained.id))ranked.push(retained);
       list.replaceChildren();
       for(const place of ranked){
        const card=make("article"),isSelected=retained?.id===place.id;
        card.className="designer-option";
        const choose=button(isSelected?"Hébergement retenu":"Retenir cet hébergement",()=>{
         if(!guard())return;
         if(!isSelected){manualSelections.add(i);selected[i]=null;onClearExpiryWarning()}
         onDocumented(i,isSelected?null:place);
         if(plan)render();syncStays();
        });
        choose.dataset.singleHotel=i;choose.hidden=!!splits[i];
        choose.setAttribute("aria-pressed",String(isSelected));
        card.append(make("strong",place.title),make("p","Hébergement documenté · prix et disponibilité à vérifier"),choose);
        card.append(stayButton(i,place.title,()=>choose.click()),comparisonButton(i,"doc:"+place.id,place.title));designerDetails(card,place,stage,profile);
        list.append(card);
       }
      }
      documentedRefresh.set(i,refresh);
      loaded=true;
      refresh();
     }catch{
      if(guard()&&details.isConnected)notice.textContent="Recherche momentanément indisponible.";
     }finally{loading=false;notice.classList.remove("ev-loading")}
    });
   }
  }

  function gallery(card,hotel,featured,index){
   const host=make("div");host.className="verified-hotel-gallery";card.append(host);
   const photos=new Set();
   const pictureKey=JSON.stringify([index,hotel.name]);
   session.pictures??=new Map();
   session.pictures.set(pictureKey,photos);
   session.offerDetails??=new Map();
   session.offerDetails.set(pictureKey,{stars:hotel.stars,address:hotel.address,extraFees:hotel.extraFees,refundable:hotel.refundable});
   function showPhoto(url){
    const safe=M.hotelProviderPhoto(url);
    if(!safe||photos.has(safe))return;
    photos.add(safe);

    const image=make("img");
    image.alt="Photo de "+hotel.name;image.loading=featured?"eager":"lazy";
    image.referrerPolicy="no-referrer";
    image.addEventListener("error",()=>{
     photos.delete(safe);
     image.remove();
     if(!featured&&url===hotel.photo&&guard()&&host.isConnected)fetchPhotos();
     if(!host.children.length)host.append(make("small","Photo indisponible."));
    });
    host.querySelector("small")?.remove();
    image.src=safe;host.append(image);
   }
   showPhoto(hotel.photo);
   if(!featured&&photos.size)return;
   if(!featured){
    const watcher=new IntersectionObserver(entries=>{
     if(!host.isConnected||!guard()){watcher.disconnect();return}
     if(entries.some(entry=>entry.isIntersecting)){watcher.disconnect();fetchPhotos()}
    },{rootMargin:"180px"});
    watcher.observe(host);
   }else fetchPhotos();
   function fetchPhotos(){
   if(!session.photos.has(hotel.id)){
    session.photos.set(hotel.id,auth.hotelSandbox({action:action("hotel-photos"),id:hotel.id}).then(raw=>
     raw?.status==="ok"&&raw.mode===mode&&raw.provider==="LiteAPI"&&raw.id===hotel.id&&Array.isArray(raw.photos)
      ?raw.photos.slice(0,8):[]).catch(()=>[]));
   }
   session.photos.get(hotel.id).then(urls=>{
    if(!guard()||!host.isConnected)return;
    for(const url of urls)if(photos.size<8)showPhoto(url);
    if(!host.children.length)host.append(make("small","Photo indisponible."));
   });
  }
  }
  const sandboxResultMessage={
   "no-offers":"Aucune offre de test compatible pour ces dates et ces chambres.",
   "provider-access":"LiteAPI a refusé l’accès au Sandbox.",
   "provider-limited":"LiteAPI limite actuellement les recherches Sandbox.",
   "provider-request":"LiteAPI a refusé les critères de la recherche Sandbox.",
   "provider-unavailable":"Le fournisseur LiteAPI Sandbox est indisponible.",
   "provider-response":"La réponse LiteAPI reçue ne correspond pas au format Sandbox attendu.",
   "provider-timeout":"LiteAPI Sandbox n’a pas répondu à temps.",
   "provider-unknown":"Le serveur n’a pas transmis le motif de l’échec Sandbox pour cette étape."
  };
  function render(){
   results.replaceChildren();
   onVerifiedHotels(adopted?selected:[]);
   if(!plan)return;
   const shifted=plan.offset!==0;
   if(shifted&&(adopted||!staleStages.some(Boolean))){
    const first=plan.legs[0],last=plan.legs.at(-1),range=dates(first.checkin,last.checkout);
    const note=make("p",(adopted?"Dates retenues · ":"Disponibilité trouvée aux dates suivantes · ")+range);
    results.append(note);
    if(!adopted){
     const accept=button("Adopter ces dates",()=>{
      if(!guard()||plan.legs.some((_,i)=>staleStage(i)))return;
      adopted=true;onDates(plan.offset);paintShortlist();render();
     });
     accept.className="primary";results.append(accept);
    }
   }
   for(const [i,leg] of plan.legs.entries()){
    const stage=stages[i],block=make("section");
    block.className="verified-hotel-stage";
    block.append(make("h4",stage.name),make("p",dates(leg.checkin,leg.checkout)));
    if(!leg.offers.length&&!staleStages[i]){
     const reason=sandbox?sandboxResultMessage[leg.failure]:leg.checked?"Aucune offre trouvée pour ces dates.":"Disponibilité momentanément inconnue.";
     block.append(make("p",reason));
     results.append(block);continue;
    }
    const ranked=rankedHotels(leg,i),target=hotelTarget(i);
    const choices=[];
    function choose(hotel){
     if(!adopted||!guard())return;
     const removing=selected[i]?.id===hotel.id,stale=staleStage(i);
     if(stale&&!removing)return;
     manualSelections.add(i);
     selected[i]=removing?null:hotel;
     if(!removing&&documentedForStage(i)){
      onDocumented(i,null);
     }
     if(!selected.some(Boolean))onClearExpiryWarning();
     if(stale){render();return}
     for(const [offer,control] of choices){
      const active=selected[i]?.id===offer.id;
      control.setAttribute("aria-pressed",String(active));control.textContent=active?"Hôtel retenu":"Retenir cet hôtel";
     }
     onVerifiedHotels(selected);syncStays();
    }
    function card(hotel,featured){
     const item=make("article"),title=make("h5",hotel.name);
     item.className="designer-option verified-hotel-card";
     title.dir="auto";
     if(featured)item.append(make("strong","Le choix d’Évasion"));
     item.append(title);
     const reasons=[];
     if(featured&&(profile.priority==="price"||profile.comfort==="budget"))reasons.push("Tarif privilégié parmi les offres reçues");
     if(Number.isFinite(target)&&hotel.amount<=target&&!hotel.extraFees)reasons.push("Tarif affiché dans ton enveloppe");
     if(hotel.rating&&hotel.reviews)reasons.push(hotel.rating+"/10 sur "+hotel.reviews+" avis");
     if(hotel.stars)reasons.push(hotel.stars+" étoile"+(hotel.stars>1?"s":""));
     if(hotel.distance!==null)reasons.push(new Intl.NumberFormat("fr-FR",{maximumFractionDigits:1}).format(hotel.distance)+" km du point recherché");
     item.append(make("p",reasons.join(" · ")||"Une offre pour toutes les nuits et tous les voyageurs."));
     gallery(item,hotel,featured,i);title.after(item.querySelector(".verified-hotel-gallery"));
     item.append(make("p",money(hotel.amount)+(sandbox?" · tarif de test pour tout le séjour":" · tarif affiché pour tout le séjour")));
     if(hotel.address){
      const address=make("details");address.append(make("summary","Adresse"),make("small",hotel.address));item.append(address);
     }
     if(hotel.extraFees)item.append(make("small","Des frais supplémentaires sont signalés."));
     if(hotel.refundable)item.append(make("small","Tarif remboursable selon les conditions de l’offre."));
     if(adopted){
      const active=selected[i]?.id===hotel.id,control=button(active?"Hôtel retenu":"Retenir cet hôtel",()=>choose(hotel));
      control.dataset.singleHotel=i;control.hidden=!!splits[i];
      choices.push([hotel,control]);control.setAttribute("aria-pressed",String(active));item.append(control,stayButton(i,hotel.name,()=>choose(hotel)));
     }
     item.append(comparisonButton(i,"offer:"+hotel.id,hotel.name));
     return item;
    }
    if(staleStages[i]){
     block.append(make("p","La zone de recherche a changé. Les offres automatiques précédentes sont retirées."));
     if(manualSelections.has(i)&&selected[i])block.append(card(selected[i],false));
     results.append(block);continue;
    }
    block.append(card(ranked[0],true));
    if(ranked.length>1){
     const alternatives=make("details"),list=make("div");
     list.className="hotel-rail";alternatives.append(make("summary","Autres hôtels disponibles"),make("small","Fais glisser les fiches pour parcourir les hôtels."),list);
     const more=button("Montrer plus d’hôtels",()=>showNext());
     let shown=1;
     function showNext(){
      const next=Math.min(ranked.length,shown+(shown===1?4:5));
      for(const hotel of ranked.slice(shown,next))list.append(card(hotel,false));
      shown=next;more.hidden=shown>=ranked.length;
     }
     alternatives.addEventListener("toggle",()=>{if(alternatives.open&&shown===1)showNext()});
     more.hidden=true;alternatives.append(more);block.append(alternatives);
    }
    results.append(block);
   }
   results.append(make("small","Offres LiteAPI consultées à "+new Intl.DateTimeFormat("fr-FR",{hour:"2-digit",minute:"2-digit"}).format(plan.verifiedAt)
    +(sandbox?" · résultats simulés, non réservables.":" · tarif et disponibilité susceptibles de changer.")));
  }

  // Check only the capability while the route is displayed. No dates, location or passenger data.
  function capabilityCheck(){
   return session.ready??=auth.hotelSandbox?.({action:action("availability-status")}).catch(()=>null);
  }
  const maxStageNights=30;
  if(stageRequests.every(r=>M.validDate(r.checkin)&&M.validDate(r.checkout)&&M.geoPoint(r)&&
    (!sandbox||M.days(r.checkin,r.checkout)<=maxStageNights))&&(!sandbox||sandboxDatesCovered())){
   setTimeout(()=>{if(!opened&&guard()&&section.isConnected)void capabilityCheck()},300);
  }
  async function open(){
   if(opened||!guard())return;
   opened=true;
   if(stageRequests.some(stage=>!M.validDate(stage.checkin)||!M.validDate(stage.checkout))){
    message.textContent="La disponibilité des hôtels sera recherchée quand le séjour aura des dates précises.";
    showDocumentedFallback();
    return;
   }
   if(sandbox&&stageRequests.some(stage=>M.days(stage.checkin,stage.checkout)>maxStageNights)){
    message.textContent="La vérification des hôtels est limitée à "+maxStageNights+" nuits par étape. Tu peux créer ce voyage sans offre hôtelière.";
    showDocumentedFallback();
    return;
   }
   if(sandbox&&!sandboxDatesCovered()){
    message.textContent=outsideSandboxDates;
    showDocumentedFallback();
    return;
   }
   if(stageRequests.some(stage=>!M.geoPoint(stage))){
    message.textContent="Localisation exacte indisponible pour une des étapes.";
    return;
   }
   retryAvailability.hidden=true;
   const stopLoading=loading("Connexion au service de disponibilités…");
   const capability=await capabilityCheck();stopLoading();
   if(!guard())return;
   if(capability?.status!=="ready"||capability.mode!==mode||capability.provider!=="LiteAPI"){
    message.textContent=capability?.status==="not-configured"&&sandbox?"Le service de test LiteAPI est indisponible. Tu peux continuer sans hébergement.":sandbox?"Le service de test est indisponible.":"Tarifs réels indisponibles. Continue sans offre ou choisis le mode Test dans Mon compte pour ton prochain voyage.";
    session.ready=null;opened=false;
    retryAvailability.hidden=false;
    showDocumentedFallback();
    return;
   }
   message.textContent="";
   const form=make("fieldset");
   const disclosure=make("p","Pour vérifier les offres, Évasion transmet à LiteAPI les dates et zones du séjour, la devise, la composition des chambres, la nationalité du voyageur principal et, le cas échéant, l’âge des enfants. Aucun nom ni e-mail n’est envoyé.");
   disclosure.className="hotel-search-disclosure";
   form.append(disclosure);
   const limitMessage=value=>value==="quota-reached"?"Le plafond de recherches hôtelières est atteint."
    :value==="search-limit"?"Seule une partie des dates a pu être vérifiée pour limiter le nombre de recherches."
    :value==="quota-unavailable"?"Le plafond hôtelier ne peut pas être vérifié. Réessaie plus tard.":"";
   const nationality=input(form,"Nationalité du voyageur principal (code pays, ex. FR)","text",session.nationality,{maxLength:2});
   nationality.autocapitalize="characters";
   const ages=Array.from({length:profile.children},(_,i)=>
    input(form,"Âge de l’enfant "+(i+1)+" pendant le séjour","number",session.ages[i]??"",{min:"0",max:"17",step:"1"}));
   function reset(){
    plan=null;searchedStages=[];staleStages=[];adopted=false;selected=[];manualSelections.clear();
    onVerifiedHotels([]);
    results.replaceChildren();onDates(0);paintShortlist();onClearExpiryWarning();
    session.nationality=nationality.value.trim().toUpperCase();
    session.ages=ages.map(field=>field.value);
   }
   function request(){
    const agesAtStay=ages.map(field=>field.value),country=nationality.value.trim().toUpperCase();
    if(agesAtStay.some(age=>age===""))return null;
    const occupancies=M.hotelOccupancies(profile.adults,agesAtStay.map(Number));
    const requests=stageRequests.map((stage,i)=>({...stage,...anchorFor(i)}));
    return /^[A-Z]{2}$/.test(country)&&occupancies?{stages:requests,offsets,occupancies,
     nationality:country,currency:profile.budget_currency}:null;
   }
   async function search(quick=false){
    if(pending||!guard())return;
    reset();
    if(sandbox&&!sandboxDatesCovered()){message.textContent=outsideSandboxDates;return}
    const query=request();
    if(!query){message.textContent="Renseigne le code de nationalité et les âges des enfants pour vérifier les chambres.";return}
    if(quick===true)query.offsets=[0];
    pending=true;form.disabled=true;onBusy(true);
    const stopSearch=loading(query.offsets.length>1?"Recherche sur tes dates et, si nécessaire, dans la marge de 3 jours…":"Vérification des chambres pour tout le séjour…");
    try{
     const key=JSON.stringify([mode,query]);
     const cached=session.searches.get(key);
     const raw=!cached?.limitReason&&M.liveHotelPlan(cached,query,Date.now(),mode)?cached:await auth.hotelSandbox({action:action("availability"),...query});
     if(!guard())return;
     plan=M.liveHotelPlan(raw,query,Date.now(),mode);
     if(!plan){
      message.textContent=raw?.status==="outside-dates"?"Dates hors de la période couverte par le fournisseur."
       :limitMessage(raw?.status)||(raw?.status==="limited"?(sandbox?"Recherche temporairement limitée par le service.":"Recherche limitée par le fournisseur. Réessaie dans quelques instants.")
        :sandbox&&raw?.status==="not-configured"?"Le service Sandbox n’est pas activé."
        :sandbox?"Le service Sandbox n’a pas fourni de réponse exploitable.":"Disponibilités momentanément indisponibles.");
      showDocumentedFallback();
      return;
     }
     if(!sandbox||plan.legs.every(leg=>leg.offers.length))session.searches.set(key,raw);
     searchedStages=query.stages;
     staleStages=plan.legs.map((_,i)=>staleStage(i));
     adopted=plan.offset===0;
     selectAutomaticHotels();
     message.textContent=limitMessage(raw.limitReason);
     render();
     showDocumentedFallback(plan.legs.flatMap((leg,i)=>leg.offers.length?[]:[i]));
    }catch(error){
     if(guard()){
      message.textContent=sandbox&&error?.status===400?"La recherche Sandbox a été refusée pour ces critères."
      :sandbox&&(error?.status===401||error?.status===403)?"L’accès au service Sandbox a été refusé pour cette session."
      :sandbox&&error?.status===429?"Recherche Sandbox temporairement limitée."
      :"Disponibilités momentanément indisponibles.";
      showDocumentedFallback();
     }
    }finally{
     stopSearch();pending=false;form.disabled=false;
     if(guard())onBusy(false);
    }
   }
   form.oninput=()=>{reset();message.textContent=""};
   form.onkeydown=event=>{
    if(event.key==="Enter"&&event.target.matches("input")){event.preventDefault();void search()}
   };
   if(offsets.length>1)form.append(button("Recherche rapide · dates exactes",()=>search(true)));
   form.append(button("Vérifier la disponibilité",()=>search()));section.insertBefore(form,results);
  }
  function activitiesChanged(){
   if(!guard())return;
   for(const refresh of documentedRefresh.values())refresh();
   if(!plan)return;
   const next=plan.legs.map((_,i)=>staleStage(i));
   if(next.every((stale,i)=>stale===staleStages[i]))return;
   staleStages=next;
   selectAutomaticHotels();
   if(!selected.some(Boolean))onClearExpiryWarning();
   render();
  }
  function submission(){
   const stays=splits.map((rows,i)=>rows?M.hotelSegments(stages[i],rows):null);
   if(!plan||!adopted)return {offset:0,hotels:[],stays};
   const hotels=selected.map((hotel,i)=>!stays[i]&&(manualSelections.has(i)||!staleStage(i))?hotel:null);
   if(hotels.some(Boolean)&&Date.now()-plan.verifiedAt>900000)throw Error(expiredHotelVerification);
   return {offset:plan.offset,hotels,stays,verifiedAt:plan.verifiedAt,currency:plan.currency,mode};
  }
  function updateBudget(){
   targets=M.designerBudget(stages,profile,profile.returnToFirst!==false);
   if(plan&&guard())render();
  }
  return {open,submission,activitiesChanged,updateBudget,
   savedChoices:()=>shortlist.map((hotels,i)=>({city:stages[i].name,names:[...hotels.values()]})).filter(x=>x.names.length)
  };
 }

 function designerPanel(parent,stages,profile,guard,choices,onProgress=()=>{}){
 const automatic=profile.autoDesigner,liveHotels=profile.requireLiveHotels;
 const activityMessages={
  empty:"Les sources consultées n’ont renvoyé aucune activité compatible.",
  partial:"Aucune activité trouvée dans les sources accessibles. La recherche est partielle.",
  limited:"La recherche d’activités est temporairement limitée par une source.",
  unavailable:"Les sources d’activités sont momentanément indisponibles.",
  unlocated:"La ville exacte reste à identifier pour chercher des activités."
 };
 parent.replaceChildren();
 parent.append(make("h3",automatic?"Ton séjour proposé":"Choisis tes hôtels et activités"),
  make("small","Tarifs, horaires et disponibilités non confirmés."));
 const note=make("p");note.setAttribute("role","status");
 let budget=null;
 const money=n=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:profile.budget_currency||"EUR",maximumFractionDigits:2}).format(n);
 const budgetPanel=make("details"),stageBudgetBoxes=[];
 budgetPanel.className="panel designer-budget";
 function refreshBudget(){
  budget=profile.autoDesigner?M.designerBudget(stages,profile,profile.returnToFirst!==false):null;
  const specified=Number.isFinite(profile.budget)&&profile.budget>0;
  budgetPanel.hidden=!budget&&!specified;
  budgetPanel.replaceChildren();
  if(budget){
   budgetPanel.append(make("summary","Enveloppe du séjour · "+money(budget.total)),
    make("p",(budget.specified?"Budget que tu as fixé":"Budget indicatif proposé")+" pour tous les voyageurs."),
    make("p","Transports, transferts et imprévus : "+money(budget.fixed)),
    make("p","Disponible sur place : "+money(budget.available)));
   if(budget.fit==="below")budgetPanel.append(make("strong","Budget inférieur à la fourchette indicative minimale ("+money(budget.estimateLow)+"). Les tarifs réels restent inconnus."));
   else if(budget.fit==="tight")budgetPanel.append(make("small","Le budget se situe près du minimum indicatif."));
   budgetPanel.append(make("small","Répartition de préparation, pas des tarifs observés. Repas et activités sont des objectifs de dépenses ; aucun montant n’est enregistré automatiquement."));
  }else if(specified){
   budgetPanel.append(make("summary","Budget retenu · "+money(profile.budget)),
    make("p","La répartition indicative est indisponible pour ces informations."));
  }
  for(const [index,box] of stageBudgetBoxes.entries())renderStageBudget(box,index);
 }
 function renderStageBudget(box,index){
  const target=budget?.rows[index];
  box.hidden=!target;box.replaceChildren();
  if(target)box.append(make("strong","Objectif pour cette étape · "+money(target.total)),
   make("p","Hébergement : "+money(target.hotel)+" pour "+target.nights+" nuit(s) · "+money(target.hotelPerNight)+"/nuit pour toutes les chambres"),
   make("p","Activités : "+money(target.activities)+" · Repas et déplacements locaux : "+money(target.mealsAndLocal)));
 }
 if(automatic){parent.append(budgetPanel);refreshBudget()}
 const preview=make("section"),stageDates=[];preview.className="panel designer-programme";const programme=make("div");preview.append(note,programme);
 const originalDates=stages.map(({arrival,departure})=>({arrival,departure}));
 function summary(){
  const hotels=choices.filter(x=>x.hotel).length,activities=choices.reduce((n,x)=>n+x.activities.length,0);
  const remaining=choices.filter(x=>!x.ready).length;
  note.textContent=automatic&&remaining
   ?"Préparation en cours · "+(choices.length-remaining)+" / "+choices.length+" étapes recherchées"
   :liveHotels?activities+" activité(s) proposées":hotels+" hébergement(s) · "+activities+" activité(s) sélectionné(s)";
  note.classList.toggle("ev-loading",remaining>0);onProgress(remaining);
  const expanded=new Map(Array.from(programme.querySelectorAll("details[data-programme-key]"),item=>[item.dataset.programmeKey,item.open]));
  const dateLabel=new Intl.DateTimeFormat("fr-FR",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"});
  programme.replaceChildren();
  for(const plan of M.designerProgramme(stages,choices,profile)){
   const index=plan.stageIndex,stage=stages[index],block=make("section");
   block.className="designer-stay-summary";
   block.append(make("h4",stage.name+" · "+stage.nights+" nuit(s)"));
   const activityMessage=activityMessages[choices[index].activityStatus];
   if(automatic&&activityMessage)block.append(make("p",activityMessage));
   if(plan.existingHotel)block.append(make("p","Hébergement déjà enregistré."));
   else if(choices[index].split){
    for(const h of choices[index].split)block.append(make("p",h.name+" · "+h.nights+" nuit(s)"));
   }
   else if(choices[index].verifiedHotel)block.append(make("p","Hôtel retenu · "+choices[index].verifiedHotel.name+(profile.hotelProviderMode==="sandbox"?" · offre simulée":"")));
   else if(plan.hotel)block.append(make("p","Hébergement proposé · "+plan.hotel.title));
   else if(automatic&&!liveHotels)block.append(make("p",choices[index].ready
    ?"Aucun hébergement présélectionné."
    :"Recherche d’un hébergement en cours…"));
   if(!plan.days.length)block.append(make("p","Les activités seront datées lorsque le séjour aura des dates précises."));
   for(const [i,d] of plan.days.entries()){
    const line=make("details"),heading=make("summary"),chevron=make("span","⌄");
    line.className="designer-day";line.dataset.programmeKey=index+":"+d.date;
    line.open=expanded.get(line.dataset.programmeKey)??(index===0&&i===0);
    chevron.className="designer-day-chevron";chevron.setAttribute("aria-hidden","true");
    heading.append(make("span","Jour "+(i+1)+" · "+dateLabel.format(new Date(d.date+"T12:00:00Z"))),chevron);
    line.append(heading);
    const calendar=profile.itinerary_draft?.flight_gateway?.calendar;
    const leg=[calendar?.outbound,calendar?.inbound].find(x=>x?.departure?.day<=d.date&&x?.arrival?.day>=d.date);
    const from=d.type==="arrival"?index-1:index,to=from+1;
    if(leg)line.append(make("p",leg.departure.city+" → "+leg.arrival.city+M.travelDuration(leg.durationMinutes)));
    else if(d.type==="transfer"&&index===stages.length-1&&profile.itinerary_draft?.flight_gateway?.returnTransfer){
     line.append(make("p",stage.name+" → "+stages[0].name+M.travelDuration(M.travelFit(stage,stages[0],1).minutes)));
    }
    else if(d.type==="arrival"&&stages[from]&&stages[to]){
     const minutes=profile.itinerary_draft?.transfers?.[from]?.minutes||M.travelFit(stages[from],stages[to],1).minutes;
     line.append(make("p",stages[from].name+" → "+stages[to].name+M.travelDuration(minutes)));
    }
    else if(d.type==="arrival")line.append(make("p","Arrivée et installation"));
    else if(d.type==="departure"||d.type==="transfer")line.append(make("p","Départ ou transfert"));
    else if(d.type==="occupied")line.append(make("p","Journée réservée à un événement ou une réservation."));
    else if(!d.activities.length)line.append(make("p","Temps libre"));
    if(d.activities.length){
     const combined=d.activities.length>1;
     const label=make("h6",combined?"Parcours proposé · horaires à confirmer":"Horaires à confirmer"),list=make(combined?"ol":"ul");
     label.className="designer-unscheduled-title";list.className="designer-unscheduled";
     for(const activity of d.activities){const card=make("li");card.className="designer-unscheduled-card";card.append(make("strong",activity.title));illustrate(card,choices[index].activities.find(p=>p.title===activity.title)||activity);list.append(card)}
     const estimates=d.activities[0].estimates;
     line.append(label,list);
     if(estimates)line.append(make("small","Hypothèses pour la journée · "+estimates.visitMinutes+" min de visite, "+
      estimates.transferMinutes+" min de déplacements avec marges et "+estimates.restMinutes+" min de pause."));
    }
    block.append(line);
   }
   if(plan.unscheduled.length){
    block.append(make("strong","Activités proposées sans date"));
    const list=make("ul");
    for(const activity of plan.unscheduled)list.append(make("li",activity.title));
    block.append(list);
   }
   programme.append(block);
  }
 }
 summary();
 const options=make("details");options.append(make("summary","Modifier les choix par étape"));
 if(automatic)parent.append(preview,options);
 const stagesParent=automatic?options:parent;
 function manualSearchLinks(parent,stage){
  const destination=[M.cityBase(stage.name),stage.country].filter(Boolean).join(" ");
  const booking=new URL("https://www.booking.com/searchresults.html");
  booking.searchParams.set("ss",destination);
  if(M.hotelDatesCurrent(stage)){booking.searchParams.set("checkin",stage.arrival);booking.searchParams.set("checkout",stage.departure)}
  const hotel=make("a","Rechercher un hébergement sur Booking.com");
  hotel.href=booking.href;hotel.rel="noreferrer noopener";hotel.referrerPolicy="no-referrer";hotel.className="research-link";
  const visits=make("a","Rechercher des activités sur GetYourGuide");
  visits.href="https://www.getyourguide.com/s/?"+new URLSearchParams({q:destination}).toString();
  visits.rel="noreferrer noopener";visits.referrerPolicy="no-referrer";visits.className="research-link";
  parent.append(hotel,visits);
 }
 for(const [index,s] of stages.entries()){const section=make("section");section.className="panel designer-stage";const heading=make("h3",s.name+" · "+s.nights+" nuit(s)");const content=make("div"),statusLine=make("p");statusLine.setAttribute("role","status");const retry=button("Relancer la recherche",()=>load(true));const dateLabel=make("small",s.arrival&&s.departure?s.arrival+" → "+s.departure:"Dates à définir");stageDates.push(dateLabel);section.append(heading,dateLabel);const pick=choices[index];pick.hotelCriteria=M.designerCriteriaKeys(pick.hotelCriteria);let refreshCriteria=()=>{};const preferences=make("details");preferences.className="designer-hotel-preferences";preferences.append(make("summary","Mes critères d’hébergement"),make("small","Choisis les équipements souhaités pour cette étape. Les critères non documentés ne seront jamais présentés comme acquis."));const criteriaGrid=make("div");criteriaGrid.className="designer-criteria-grid";for(const [key,labelText] of Object.entries(M.designerHotelCriteria)){const label=make("label"),check=make("input");check.type="checkbox";check.checked=pick.hotelCriteria.includes(key);label.append(check,make("span",labelText));check.onchange=()=>{pick.hotelCriteria=M.designerCriteriaKeys(check.checked?[...pick.hotelCriteria,key]:pick.hotelCriteria.filter(x=>x!==key));updateCriteriaLink();refreshCriteria()};criteriaGrid.append(label)}const criteriaSearch=make("a","Rechercher les hébergements correspondant à mes critères");criteriaSearch.rel="noreferrer noopener";criteriaSearch.referrerPolicy="no-referrer";criteriaSearch.className="research-link";function updateCriteriaLink(){const url=M.designerCriteriaLink(s,null,pick.hotelCriteria);criteriaSearch.hidden=!url;if(url)criteriaSearch.href=url}updateCriteriaLink();preferences.append(criteriaGrid,criteriaSearch,make("small","La présélection automatique exige des critères documentés. Les autres hôtels restent accessibles pour vérification manuelle."));if(!liveHotels)section.append(preferences);const target=budget?.rows[index];const box=make("div");box.className="designer-stage-budget";stageBudgetBoxes.push(box);renderStageBudget(box,index);section.append(box);section.append(statusLine,content,retry);stagesParent.append(section);
 async function load(forceRefresh=false){
  if(!guard()||retry.disabled)return;
  retry.disabled=true;retry.hidden=true;statusLine.textContent="Recherche de lieux réels…";
  if(pick.ready){pick.ready=false;pick.activityStatus=null;summary()}
  try{
   let loc=M.geoPoint(s)?s:M.exactCity({name:M.cityBase(s.name),timezone:s.timezone,currency:s.currency});
   if(!loc){
    const rows=M.normalizeLocationResults(await auth.searchLocations(M.cityBase(s.name)));
    loc=M.exactCity({...s,name:M.cityBase(s.name)},rows);
   }
   if(!guard()||!section.isConnected)return;
   if(!loc){pick.activityStatus="unlocated";statusLine.textContent=activityMessages.unlocated;retry.hidden=false;return}
   const found=await designerSearch(loc,profile,guard,forceRefresh);
   if(!guard()||!section.isConnected)return;
   pick.activityStatus=found.activityStatus;
   if(found.status!=="ok"){
    statusLine.textContent=activityMessages[found.activityStatus];
    retry.hidden=false;return;
   }
 // Chercher aussi autour d’un lieu retenu pour le séjour.
 const initial=pick.activities.length?pick.activities:M.designerAutoChoice(s,found,profile).activities;
 const anchor=!liveHotels&&!found.hotels.length&&initial.find(place=>M.geoDistance(loc,place)>0.8);
 if(anchor){
  statusLine.textContent="Recherche d’hébergements près de "+anchor.title+"…";
  try{
   const nearby=await designerSearch({...anchor,countryCode:loc.countryCode},profile,guard);
   if(!guard()||!section.isConnected)return;
   for(const hotel of nearby.hotels){
    if(!found.hotels.some(existing=>existing.id===hotel.id||M.searchText(existing.title)===M.searchText(hotel.title)&&M.geoDistance(existing,hotel)<0.25))found.hotels.push(hotel);
   }
  }catch{if(!guard()||!section.isConnected)return}
 }
 // Keep the catalogue separate from the user's current selection; never erase selections during refresh.
 const optionsBefore=Array.from(content.querySelectorAll(".designer-options"));
 const [previousHotels,previousActivities]=liveHotels?[null,...optionsBefore]:optionsBefore;
 content.replaceChildren();const limit=M.designerActivityLimit(s.nights,profile.pace);const propose=()=>{
  const retained=pick.hotel;
  Object.assign(pick,M.designerAutoChoice(s,liveHotels?{...found,hotels:[]}:found,{...profile,hotelCriteria:pick.hotelCriteria,requireHotelCriteria:true},choices.filter((_,i)=>i!==index).flatMap(x=>x.activities)));
  if(liveHotels)pick.hotel=retained;
 };if(profile.autoDesigner&&!pick.initialized)propose();pick.initialized=true;const checks=[];const refresh=()=>{refreshHotels();for(const [p,check] of checks)check.checked=pick.activities.some(x=>x.id===p.id);summary()};
 let refreshHotels=()=>summary();
 if(!liveHotels){
 const hotels=make("details");hotels.open=previousHotels?.open??(!s.existingHotel&&(!profile.autoDesigner||!pick.hotel));hotels.className="designer-options";hotels.append(make("summary","Hébergements"),make("small","Un hébergement par étape · tarif et disponibilité à vérifier"));if(s.existingHotel)hotels.append(make("p","Un hébergement est déjà enregistré pour cette étape. Il est conservé."));if(!found.hotels.length){hotels.append(make("p",found.partial?"Recherche partielle : aucun hébergement trouvé.":"Aucun hébergement répertorié dans le rayon de recherche."));manualSearchLinks(hotels,s)}
 const hotelButtons=[],hotelCards=[];const fitNotice=make("small");fitNotice.setAttribute("role","status");hotels.append(fitNotice);refreshHotels=()=>{for(const [p,b] of hotelButtons){const selected=pick.hotel?.id===p.id;b.setAttribute("aria-pressed",String(selected));b.textContent=selected?"✓ Hôtel retenu":"Retenir cet hôtel"}summary();refreshCriteria()};
 for(const p of [...M.rankDesignerHotels(found.hotels,pick.hotelCriteria,pick.activities),...(pick.hotel&&!found.hotels.some(x=>x.id===pick.hotel.id)?[pick.hotel]:[])]){const card=make("article");card.className="designer-option";card.append(make("strong",p.title),make("p",p.type+(p.stars?" · "+p.stars+" étoile(s) renseignée(s) sur la carte":" · catégorie non renseignée")),make("small",[p.pool?"Piscine indiquée":null,p.spa?"Spa indiqué":null,p.accessibility==="yes"?"Accès fauteuil roulant indiqué":p.accessibility==="limited"?"Accessibilité partielle indiquée":null,p.needsCurrentCheck?"Établissement documenté : activité actuelle à vérifier":null,"Prix et disponibilité inconnus"].filter(Boolean).join(" · ")));const b=button("Retenir cet hôtel",()=>{if(s.existingHotel)return;pick.hotel=pick.hotel?.id===p.id?null:p;refreshHotels()});b.disabled=!!s.existingHotel;hotelButtons.push([p,b]);card.append(b);if(target){if(!pick.hotelQuotes)pick.hotelQuotes={};const quote=make("label"),field=make("input"),assessment=make("small");field.type="number";field.min="0";field.max="1000000";field.step="0.01";field.inputMode="decimal";field.value=pick.hotelQuotes[p.id]??"";quote.append(make("span","Tarif total trouvé (EUR, toutes chambres)"),field);const assess=()=>{const q=M.designerQuoteAssessment(field.value,target);assessment.textContent=q.status==="unknown"?"Tarif non renseigné : comparaison impossible.":q.status==="within"?money(q.delta)+" sous l’objectif hébergement.":money(-q.delta)+" au-dessus de l’objectif hébergement.";if(q.amount===null)delete pick.hotelQuotes[p.id];else pick.hotelQuotes[p.id]=q.amount};field.oninput=assess;assess();card.append(quote,assessment)}const fit=make("div");fit.className="designer-hotel-fit";const verify=make("a","Vérifier mes critères pour cet hôtel");verify.className="research-link";verify.rel="noreferrer noopener";verify.referrerPolicy="no-referrer";card.append(fit,verify);hotelCards.push({p,card,fit,verify});designerDetails(card,p,s,{...profile,nearbyActivities:pick.activities});hotels.append(card)}refreshCriteria=()=>{const ranked=M.rankDesignerHotels(hotelCards.map(x=>x.p),pick.hotelCriteria,pick.activities);for(const p of ranked){const entry=hotelCards.find(x=>x.p.id===p.id);if(!entry)continue;const match=M.designerHotelFit(p,pick.hotelCriteria);entry.fit.replaceChildren();entry.fit.hidden=!match.keys.length;for(const [group,title] of [[match.matched,"Indiqué dans les données"],[match.unknown,"À vérifier auprès de l’hôtel"],[match.unmet,"Ne correspond pas au critère"]])if(group.length)entry.fit.append(make("small",title+" : "+group.map(k=>M.designerHotelCriteria[k]).join(", ")));const url=M.designerCriteriaLink(s,p,pick.hotelCriteria);entry.verify.hidden=!url;if(url)entry.verify.href=url;hotels.append(entry.card)}const count=hotelCards.filter(x=>!x.p.needsCurrentCheck&&M.designerHotelFit(x.p,pick.hotelCriteria).allKnown).length;fitNotice.textContent=pick.hotelCriteria.length?(count?count+" hôtel(s) avec tous les critères documentés.":"Aucun hôtel avec tous les critères documentés. Les correspondances partielles restent visibles."):"";if(pick.hotel&&pick.hotelCriteria.length&&!M.designerHotelFit(pick.hotel,pick.hotelCriteria).allKnown)fitNotice.textContent+=" Certains critères restent inconnus pour l’hôtel retenu.";};refreshHotels();refreshCriteria();content.append(hotels);
 }
 const acts=make("details");acts.open=previousActivities?.open??(!profile.autoDesigner||!pick.activities.length);acts.className="designer-options";acts.append(make("summary","Activités et visites"),make("small","Jusqu’à "+limit+" idées pour cette étape selon ton rythme. "+(profile.assignDesignerDates?"Dates proposées sur les journées entières, sans heure imposée. Le reste est présenté sans date.":"Jours et horaires non attribués.")));
 for(const p of [...found.activities.slice(0,12),...pick.activities.filter(p=>!found.activities.slice(0,12).some(x=>x.id===p.id))]){const card=make("article");card.className="designer-option";const label=make("label"),check=make("input");check.type="checkbox";check.checked=pick.activities.some(x=>x.id===p.id);checks.push([p,check]);label.append(check,make("strong",p.title));card.append(label,make("p",p.type+" · "+p.distanceKm+" km du centre"),make("small",p.matched.length?"Correspond à : "+p.matched.map(x=>M.interestLabels[x]).filter(Boolean).join(", "):"À découvrir"));for(const detail of M.experiencePractical(p).slice(0,2))card.append(make("small",detail));designerDetails(card,p,s,profile);check.onchange=()=>{if(check.checked){if(pick.activities.length>=limit){check.checked=false;statusLine.textContent="Limite d’activités atteinte pour le rythme choisi.";return}if(!pick.activities.some(x=>x.id===p.id))pick.activities.push(p)}else pick.activities=pick.activities.filter(x=>x.id!==p.id);refreshCriteria();summary()};acts.append(card)}content.append(acts);const reset=button("Proposer un séjour pour cette étape",()=>{if(!guard())return;if((pick.hotel||pick.activities.length)&&!confirm("Remplacer uniquement tes choix de cette étape ?"))return;propose();refresh();const visible=new Set(checks.map(([p])=>p.id));if(pick.activities.some(p=>!visible.has(p.id))){load();return}});const clear=button("Retirer toutes les suggestions",()=>{pick.hotel=null;pick.activities=[];refresh()});content.prepend(reset,clear);summary();statusLine.textContent=activityMessages[found.activityStatus]||
  (liveHotels?"":found.hotels.length+" hébergement(s) et ")+found.activities.length+" idée(s) trouvés."+(found.partial?" · Résultats partiels ; tarifs et disponibilité à vérifier.":"");retry.textContent="Actualiser les propositions";retry.hidden=liveHotels&&!found.partial&&found.activities.length>0;
 }catch{
  if(guard()&&section.isConnected){pick.activityStatus="unavailable";statusLine.textContent=activityMessages.unavailable;retry.hidden=false}
 }finally{
  retry.disabled=false;
  if(guard()&&section.isConnected){pick.ready=true;summary()}
 }
 }
 retry.hidden=true;
 setTimeout(()=>{if(guard()&&section.isConnected)load()},index*200);
 }
 if(!automatic)parent.append(preview);
 const updateDates=offset=>{
  for(const [i,stage] of stages.entries()){
   const {arrival,departure}=originalDates[i];
   if(!M.validDate(arrival)||!M.validDate(departure))continue;
   stage.arrival=M.shift(arrival,offset);stage.departure=M.shift(departure,offset);
   stageDates[i].textContent=stage.arrival+" → "+stage.departure;
  }
  summary();
 };
 updateDates.refreshBudget=refreshBudget;
 updateDates.refreshSummary=summary;
 return updateDates;
 }
 function designerPendingKey(id){const account=auth.localAccountId();return account?"evasion-designer-pending-v1:"+account+":"+id:null}
 function readDesignerPending(id){try{const key=designerPendingKey(id),raw=key&&JSON.parse(localStorage.getItem(key)||"null");return Array.isArray(raw)?raw:[]}catch{return []}}
 function writeDesignerPending(id,items){const key=designerPendingKey(id);if(!key)throw Error("Session indisponible.");if(items.length)localStorage.setItem(key,JSON.stringify(items));else localStorage.removeItem(key)}
 async function applyDesignerPending(row,items){const account=auth.localAccountId();if(!account||!Array.isArray(items))throw Error("Session indisponible.");const [stages,data,expenses]=await Promise.all([auth.destinations(row.id),auth.reservationData(row.id),auth.tripBudget(row.id)]);if(auth.localAccountId()!==account)throw Error("Session modifiée.");const existing=new Set(data.events.map(e=>e.id)),available=expenses.filter(e=>e.event_id==null&&e.source_id==null&&e.amount==null&&e.paid_amount==null&&!e.manual_override);let pending=items.slice(),added=0;
 for(const item of items){if(auth.localAccountId()!==account)throw Error("Session modifiée.");if(existing.has(item.p_id)){pending=pending.filter(x=>x.p_id!==item.p_id);writeDesignerPending(row.id,pending);continue}if(!stages.some(x=>x.id===item.p_destination)||item.p_trip!==row.id||item.p_confirmed!==false||!["hotel","activity","transport"].includes(item.p_kind))throw Error("Brouillon invalide.");const target=available.find(x=>x.destination_id===item.p_destination&&x.category===item.p_kind);const request={...item,p_expense:target?.id||null};await auth.addReservation(request);if(target)available.splice(available.indexOf(target),1);added++;pending=pending.filter(x=>x.p_id!==item.p_id);writeDesignerPending(row.id,pending)}return added}
 function showDesigner(row,tool=""){if(!auth.connected()||activeTrip?.id!==row.id)return;const turn=++version;onlinePanel.replaceChildren();tripHeader(row,"Hôtels et activités",tool);const area=make("section"),msg=status(onlinePanel,"Préparation…");onlinePanel.append(area);const guard=()=>turn===version&&auth.connected()&&activeTrip?.id===row.id;const finish=async items=>{if(!guard()||busy)return;busy=true;try{writeDesignerPending(row.id,items);msg.textContent="Ajout au planning et au budget…";const n=await applyDesignerPending(row,items);if(guard()){msg.textContent=n+" suggestion(s) ajoutée(s) à confirmer.";area.replaceChildren(button("Voir le planning",()=>showPlanning(row)),button("Voir les hôtels",()=>showTripHotels(row)))}}catch(e){if(guard()){msg.textContent="Ajout interrompu. Les choix restants sont conservés.";area.replaceChildren(button("Reprendre les ajouts",()=>finish(readDesignerPending(row.id))))}}finally{busy=false}};
 (async()=>{try{const pending=readDesignerPending(row.id);if(pending.length){msg.textContent="Des choix restent à intégrer.";area.append(button("Reprendre les ajouts",()=>finish(pending)));return}const [stages,profile,data]=await Promise.all([auth.destinations(row.id),tripPreferences(row.id).catch(()=>null),auth.reservationData(row.id)]);if(!guard())return;const p={...(profile||{pace:"balanced",comfort:"standard",interests:[]}),reservations:data.events};const geo=Array.isArray(p.geographic_stops)?p.geographic_stops:[];const mapped=stages.map(s=>({...geo.find(x=>x.id===s.id),...s,existingHotel:data.events.some(e=>e.kind==="hotel"&&e.destination_id===s.id),existingActivities:data.events.filter(e=>e.kind==="activity"&&e.destination_id===s.id).map(e=>e.title),arrival:s.arrival_date,departure:s.departure_date,nights:M.validDate(s.arrival_date)&&M.validDate(s.departure_date)?Math.max(1,M.days(s.arrival_date,s.departure_date)):1}));const choices=mapped.map(()=>({hotel:null,activities:[]}));msg.textContent="Recherche automatique par étape.";designerPanel(area,mapped,p,guard,choices);onlinePanel.append(button("Ajouter mes choix au voyage",()=>{const drafts=M.designerDrafts(mapped,choices,p).filter(d=>!data.events.some(e=>e.destination_id===mapped[d.stageIndex].id&&M.searchText(e.title)===M.searchText(d.title)&&e.kind===d.kind));const items=drafts.map(d=>({p_id:d.id,p_trip:row.id,p_destination:mapped[d.stageIndex].id,p_kind:d.kind,p_title:d.title,p_day:d.day,p_end_day:d.endDay,p_time:null,p_confirmed:false,p_url:d.sourceUrl,p_notes:d.notes,p_expense:null}));if(!items.length){msg.textContent="Aucun nouveau choix à ajouter.";return}finish(items)}))}catch(e){if(guard())msg.textContent=e.message||"Recherche indisponible."}})()
 }

 function showCreate(){
  if(!auth.connected())return;
  ++version;onlinePanel.replaceChildren();const heading=sectionHeading("CONSTRUIRE TON ÉVASION","Nouveau voyage","Un séjour qui te ressemble.");heading.classList.add("trip-heading");onlinePanel.append(heading);
  const f=make("form"),fields=make("fieldset");fields.className="cloud-fields";f.append(fields);onlinePanel.append(f);
  const step=make("div"),basics=make("section"),prefs=make("section"),review=make("section"),route=make("section"),designer=make("section");step.className="wizard-progress";fields.classList.add("wizard-fields");for(const s of [basics,prefs,review,route,designer])s.className="wizard-stage";fields.append(step,basics,prefs,review,route,designer);
  const read=buildTripFields(basics,async q=>M.normalizeLocationResults(await auth.searchLocations(q)),renderKnownAdvice),readPreferences=buildPreferenceFields(prefs,read,async q=>M.normalizeLocationResults(await auth.searchLocations(q)));
  basics.classList.add("trip-basics");const submit=make("button","Créer ce voyage"),cancel=button("Retour aux voyages",()=>showOnline());submit.type="submit";submit.className="primary";const bottom=make("div");bottom.className="wizard-actions";bottom.append(submit,cancel);f.append(bottom);const msg=status(f,"");
  // Catch short-lived status messages as well as long provider requests.
  new MutationObserver(changes=>{
   for(const change of changes){
    const target=change.target.nodeType===3?change.target.parentElement:change.target;
    if(target?.matches('[role="status"],.destination-advice small')&&!target.children.length)
     target.classList.toggle("ev-loading",/…$/.test(target.textContent.trim()));
   }
  }).observe(f,{childList:true,characterData:true,subtree:true});
  const saveNow=make("button","Créer sans attendre les autres activités");
  saveNow.type="submit";
  saveNow.hidden=true;
  bottom.insertBefore(saveNow,cancel);
  function updateCreation(){
   const waiting=stage===5&&designerView?.remaining>0;
   const locked=submitting||!!designerView?.hotelsBusy;
   submit.disabled=locked||(waiting&&!attempt);
   saveNow.hidden=!waiting||locked||!!attempt;
  }
  function creationError(message){
   msg.textContent=message;
   msg.scrollIntoView({block:"center"});
  }
  f.addEventListener("invalid",event=>{
   if(stage!==5)return;
   const field=event.target;
   const index=[basics,prefs,review,route,designer].findIndex(section=>section.contains(field));
   const label=field.labels?.[0]?.firstChild?.textContent?.trim()||field.getAttribute("aria-label")||"Champ à vérifier";
   if(index>=0&&index<4)event.preventDefault();
   creationError((index>=0?"Étape "+(index+1)+" · ":"")+label+" — "+field.validationMessage);
  },true);
  let countries=[],choosingCountries=true;
  let selection=[],stayMode="",chosenStayCountry=null,directRoute=false,destinationKey=null,routeOptions=null,automaticHighlights=0;
  let rememberRoute=()=>{};

  const hotelSession={shortlists:new Map(),divisions:new Map(),mode:accountSettings().hotelMode||"sandbox",nationality:"",ages:[],ready:null,searches:new Map(),photos:new Map()};
  const wizardVersion=version;
  wizardBack=()=>{if(version!==wizardVersion||!f.isConnected)return false;if(submitting||busy)return true;if(stage===1){if(confirm("Quitter la création de ce voyage ?"))showOnline();return true}if(stage===5){const back=Array.from(designer.querySelectorAll("button")).find(b=>b.textContent==="Retour · modifier l’itinéraire");if(back){back.click();return true}}show(stage===4&&directRoute?1:stage-1);return true};
  let stage=1,selected=null,attempt=null,submitting=false,zone,currency,city,chosenEvent=null,draft=null,routeMetadata=[],routeFirst=null,adviceGate=null,designerChoices=[],designerSignature="",designerView=null;
  const adviceByCountry=new Map(),confirmedAdvice=new Set();
  let adviceQueue=Promise.resolve(),lastAdviceRequest=0;
  let refreshSelectedAdvice=()=>{};
  const adviceKey=advice=>JSON.stringify([advice.country,advice.level,advice.updatedAt]);
  function adviceFor(place){
   const country=M.advisoryCountry(place);
   if(adviceByCountry.has(country))return adviceByCountry.get(country);
   const entry={pending:Boolean(country),value:M.assessTravelAdvice(null,country)};
   adviceByCountry.set(country,entry);
   if(!country)return entry;
   entry.ready=adviceQueue.then(async()=>{
    try{
     if(!f.isConnected||!auth.connected())return;
     const wait=Math.max(0,1600-(Date.now()-lastAdviceRequest));
     if(wait)await new Promise(resolve=>setTimeout(resolve,wait));
     if(!f.isConnected||!auth.connected())return;
     lastAdviceRequest=Date.now();
     entry.value=M.assessTravelAdvice(await auth.travelAdvice(country),country);
    }catch{}finally{entry.pending=false}
   });
   adviceQueue=entry.ready;
   return entry;
  }
  function showAdvice(place,container){
   const entry=adviceFor(place);
   container.hidden=false;
   function render(){
    container.replaceChildren();
    if(entry.pending){
     container.append(make("small","Consultation de l’avis officiel…"));
     return;
    }
    const advice=entry.value;
    if(!advice.requiresReview)return;
    const labels={
     "avoid-country":"Voyage déconseillé dans tout le pays.",
     "essential-country":"Déplacements non essentiels déconseillés dans tout le pays.",
     regional:"Certaines zones du pays sont déconseillées. Consulte la liste officielle des zones concernées.",
     unknown:"Avis officiel indisponible pour cette destination."
    };
    container.append(make("small",labels[advice.level]));
    if(advice.reason)container.append(make("small","Motif publié par le FCDO · "+advice.reason));
    if(advice.sourceUrl)externalLink(container,"Lire l’avis officiel",advice.sourceUrl);
    const label=make("label"),ack=make("input"),key=adviceKey(advice);
    ack.type="checkbox";ack.dataset.adviceKey=key;ack.checked=confirmedAdvice.has(key);
    ack.onchange=()=>{
     if(ack.checked)confirmedAdvice.add(key);
     else confirmedAdvice.delete(key);
     for(const input of f.querySelectorAll("input[data-advice-key]")){
      if(input.dataset.adviceKey===key)input.checked=ack.checked;
     }
    };
    label.append(ack,make("small","J’ai pris connaissance de cet avertissement."));
    container.append(label);
   }
   render();
   if(entry.pending)entry.ready.then(()=>{if(container.isConnected&&!container.hidden)render()});
  }
  function preciseCity(place){
   return place&&place.type!=="country"&&M.geoPoint(place)&&place.timezone&&place.currency;
  }
  function renderKnownAdvice(place,host){
   host.replaceChildren();
   if(!preciseCity(place))return;
   const notice=make("div");
   notice.className="destination-advice";notice.setAttribute("aria-live","polite");
   host.append(notice);showAdvice(place,notice);
  }
  function shortStayCity(values){
   const place=values.knownLocation;
   return stayMode==="stay"&&values.destinationMode==="known"&&preciseCity(place)?place:null;
  }
  function checkedAdvice(places){
   const grouped=new Map();
   for(const place of places){
    const entry=adviceFor(place);
    if(entry.pending)throw Error("La consultation de l’avis officiel est en cours.");
    const advice=entry.value;
    if(advice.observedAt&&Date.now()-Date.parse(advice.observedAt)>3600000){
     adviceByCountry.delete(advice.country);
     if(stage===2){refreshShortStay();throw Error("Actualisation de l’avis officiel en cours.")}
     if(stage===3){
      refreshSelectedAdvice();
      throw Error("Actualisation de l’avis officiel en cours.");
     }
     throw Error(directRoute?"Reviens aux préférences pour actualiser l’avis officiel."
      :"Reviens au choix des villes pour actualiser l’avis officiel.");
    }
    if(advice.requiresReview&&!confirmedAdvice.has(adviceKey(advice)))throw Error("Consulte l’avertissement affiché sous la ville retenue.");
    if(!grouped.has(advice.country))grouped.set(advice.country,{...advice,locations:[]});
    grouped.get(advice.country).locations.push(place.name);
   }
   const checks=[...grouped.values()];
   return {checkedAt:new Date().toISOString(),acknowledged:checks.some(x=>x.requiresReview),checks,transitCountries:"not-checked",nationalitySpecific:"not-checked"};
  }
  let compactRoute=false;
  const stepNames=["","Destination et dates","Préférences","Choisir les villes","Itinéraire proposé","Hôtels et activités"];
  function drawSteps(n){
   const nav=make("nav");
   nav.className="wizard-bars";
   nav.setAttribute("aria-label","Étapes du voyage");
   const direct=n===2?!!shortStayCity(read()):n>=4&&directRoute;
   const next=n===2&&direct?4:n+1;
   for(let i=1;i<=5;i++){
    const tab=button("",()=>{
     if(stage!==n||busy||submitting||attempt||nextPrefs.disabled)return;
     if(i<n){
      if(n===5)wizardBack();
      if(stage!==i)show(i);
     }else if(i===next){
      const action=n===1?nextBasics:n===2?nextPrefs:
       (n===3?review:route).querySelector(".primary.wizard-next");
      if(action&&!action.disabled)action.click();
      else (n===3?review:route).querySelector(".itinerary-night-warning:not([hidden])")?.focus();
     }
    });
    tab.setAttribute("aria-label","Étape "+i+" · "+stepNames[i]);
    tab.disabled=i===n||i>next||(direct&&i===3);
    if(i===n)tab.setAttribute("aria-current","step");
    if(i<=n)tab.className="reached";
    nav.append(tab);
   }
   step.firstElementChild?.remove();
   step.prepend(nav);
  }
  function show(n){
   if(n===2)prefs.querySelector(".event-wish").hidden=read().destinationMode==="open";
   if(stage===4&&n<4){
    rememberRoute();
    if(n===3){selected=null;drawReview(read(),readPreferences())}
   }
   stage=n;if(n<4)designerView=null;basics.hidden=n!==1;prefs.hidden=n!==2;review.hidden=n!==3;route.hidden=n!==4;designer.hidden=n!==5;submit.hidden=n!==5;updateCreation();step.replaceChildren();if(n<4)compactRoute=false;
   drawSteps(n);
   const labels=make("div");labels.className="wizard-label";labels.append(make("strong",stepNames[n]),make("small","Étape "+n+" sur 5"));step.append(labels);msg.textContent="";
   if(n===1){readPreferences.setDestination(null);read.refreshKnownAdvice()}
   if(n===2){readPreferences.refresh();refreshShortStay()}
   if(n===3)refreshSelectedAdvice();
   window.scrollTo(0,0);
  }
  function legKey(from,to){
   return JSON.stringify([from,to].map(place=>[place.name,place.countryCode,place.latitude,place.longitude]));
  }
  function requestedTripKey(values){
   const place=values.knownLocation;
   return JSON.stringify([stayMode,values.destinationMode,values.requestedDestinations.map(M.searchText).sort(),
    place?.countryCode,place?.latitude,place?.longitude]);
  }
  function countryOf(place){
   const countryCode=M.advisoryCountry(place)||M.countryChoice(place?.country)?.countryCode;
   return countryCode?{countryCode,name:place.country||countryCode}:null;
  }
  function requestedStayCountry(values){
   if(values.destinationMode!=="known")return null;
   return countryOf(values.knownLocation)||M.countryChoice(values.requestedDestinations[0]);
  }
  function inStayCountry(place,country){
   return !country||countryOf(place)?.countryCode===country.countryCode;
  }
  function openTripControl(stageNumber,control){
   show(stageNumber);
   const target=control();
   target?.focus({preventScroll:true});
   target?.scrollIntoView({block:"center"});
  }
  function nightWarning(){
   const warning=make("div");
   warning.className="panel itinerary-night-warning";
   warning.hidden=true;
   warning.tabIndex=-1;
   return warning;
  }
  function explainNightLimit(warning,result,preferences,count,retry){
   const message=make("p","Tu as choisi "+count+" destinations pour "+result.nights+" nuits. Pour garder le rythme « "+M.paceLabels[preferences.pace]+" » avec les déplacements et le séjour, prévois au moins "+result.minimumNights+" nuits.");
   message.setAttribute("role","alert");
   warning.replaceChildren(message,
    button("Revoir mes préférences",()=>openTripControl(2,readPreferences.paceControl)));
   if(result.canCompress)warning.append(button("Continuer comme ça",()=>{
    compactRoute=true;
    retry();
   }));
   const extra=result.minimumNights-result.nights;
   warning.append(button("Ajouter "+extra+(extra===1?" nuit":" nuits"),()=>{
    try{
     const direct=stage===4&&directRoute;
     if(stage===4)rememberRoute();
     const first=selectedCity(selection[0]);
     checkedAdvice(selection);
     read.extendStay(extra);
     compactRoute=false;
     show(4);
     drawRoute(first,selection.slice(1),direct);
    }catch(error){creationError(error.message)}
   }));
   warning.hidden=false;
  }
  const nextBasics=button("Continuer · personnaliser",()=>{try{read();show(2)}catch(e){msg.textContent=e.message}});nextBasics.className="primary wizard-next";basics.append(nextBasics);
  const stayChoice=make("fieldset"),stayButtons=make("div");
  stayChoice.className="choice-field";stayButtons.className="choice-chips";
  const stayOptions=[];
  for(const [id,label] of [["stay","Une seule ville"],["same-country","Plusieurs villes, même pays"],["countries","Plusieurs pays"]]){
   const option=button(label,()=>{
    stayMode=id;msg.textContent="";
    for(const [value,b] of stayOptions){
     b.setAttribute("aria-pressed",String(value===id));
     b.classList.toggle("selected",value===id);
    }
    refreshShortStay();
   });
   option.setAttribute("aria-pressed","false");
   stayOptions.push([id,option]);stayButtons.append(option);
  }
  stayChoice.append(make("legend","Quel type de séjour veux-tu ?"),stayButtons);
  prefs.append(stayChoice);
  const shortStay=make("div");shortStay.className="known-stay-destination";
  prefs.append(shortStay);
  function refreshShortStay(){
   shortStay.replaceChildren();
   const place=shortStayCity(read());
   if(stage===2)drawSteps(2);nextPrefs.textContent=place?"Voir l’itinéraire proposé":"Voir les propositions";
   if(!place)return;
   const warning=make("div");
   shortStay.append(make("strong","Séjour à "+place.name),warning);
   renderKnownAdvice(place,warning);
  }
  const nextPrefs=button("Voir les propositions",async()=>{
   if(nextPrefs.disabled)return;
   if(!stayMode){
    msg.textContent="Choisis le type de séjour avant de voir les propositions.";
    stayOptions[0][1].focus();return;
   }
   nextPrefs.disabled=true;
   const turn=version,current=()=>turn===version&&nextPrefs.isConnected&&stage===2;
   try{
    const v=read(),p=readPreferences();p.trip_nights=v.period.nights;
    if(stayMode!=="stay"&&v.period.nights<2)throw Error("Prévois au moins deux nuits ou choisis un séjour dans une seule ville.");
    if(!M.originLocation(p)&&p.origin){
     msg.textContent="Identification du point de départ…";
     const rows=M.normalizeLocationResults(await auth.searchLocations(p.origin));
     const origin=M.exactCity({name:p.origin},rows);if(origin)p.origin_location=origin;
    }
    if(!current())return;
    if(v.destinationMode==="open"&&!M.originLocation(p))throw Error("Sélectionne précisément ta ville de départ pour obtenir des destinations adaptées à la durée du séjour.");
    if(p.origin_location)readPreferences.setOrigin(p.origin_location);
    const key=requestedTripKey(v);
    if(destinationKey!==key){
     destinationKey=key;countries=[];choosingCountries=true;selection=[];chosenStayCountry=null;chosenEvent=null;routeOptions=null;
    }else if(chosenEvent&&M.eventDateOptions(v.period,chosenEvent).status==="outside"){
     chosenEvent=null;
    }
    const place=shortStayCity(v);
    if(place){
     await adviceFor(place).ready;
     if(!current()||stayMode!=="stay")return;
     const first=selectedCity(place);
     checkedAdvice([first]);
     selection=[first];
     readPreferences.setDestination(first);
     show(4);drawRoute(first,[],true);
    }else{
     selected=null;
     readPreferences.setDestination(selection[0]||null);
     drawReview(v,p);show(3);
    }
   }catch(e){if(turn===version&&nextPrefs.isConnected&&(stage===2||stage===4))msg.textContent=e.message}
   finally{nextPrefs.disabled=false}
  });
  nextPrefs.className="primary wizard-next";
  prefs.append(nextPrefs,button("Retour · destination et dates",()=>show(1)));
  function drawReview(v,p){

   review.replaceChildren();
   const singleStay=stayMode==="stay",nights=v.period.nights;
   const sameCountry=stayMode==="same-country",severalCountries=stayMode==="countries";
   const requestedCountry=v.destinationMode==="known"&&(!v.knownLocation||v.knownLocation.type==="country")
    ? v.knownLocation||M.countryChoice(v.requestedDestinations[0])
    : null;
   const knownCity=requestedCountry?null:v.knownLocation;
   const fixedCountry=sameCountry?requestedStayCountry(v):null;
   const country=sameCountry?fixedCountry||chosenStayCountry||countryOf(selection[0]):null;
   const allowedCity=place=>!severalCountries||countries.some(c=>inStayCountry(place,c));
   if(severalCountries&&choosingCountries){
    const anchor=requestedCountry||countryOf(knownCity);
    if(!countries.length&&anchor)countries.push(anchor);
    const ideas=M.stayCountryIdeas("open",[],{...p,trip_nights:nights});
    const picks=make("div"),options=make("div"),info=make("p");
    picks.className=options.className="choice-chips";
    review.append(make("h3","Choisis tes pays"),make("p","De 2 à 6 pays, dans l’ordre du voyage. Les suggestions tiennent compte de ton confort et des trajets."),picks);
    const q=input(review,"Nom du pays","search","",{maxLength:100});
    const next=button("Choisir les villes",()=>{
     choosingCountries=false;selection=selection.filter(allowedCity);selected=null;routeOptions=null;
     drawReview(v,p);window.scrollTo(0,0);
    });
    next.className="primary";
    review.append(info,options,next,button("Modifier mes préférences",()=>show(2)));
    const sample=c=>ideas.find(x=>x.countryCode===c.countryCode)?.cities[0]||M.recommendedCities(c,p)[0]||c;
    function compatible(c){
     const rows=[...countries,c].map(sample);
     if(rows.length>nights)return false;
     const max=({budget:1800,standard:4500,premium:9500})[p.comfort]||Infinity;
     if(rows.slice(1).some((x,i)=>M.geoDistance(rows[i],x)>max))return false;
     const stops=rows.map((x,i)=>({...x,nights:Math.floor(nights/rows.length)+(i<nights%rows.length?1:0)}));
     const estimate=M.planningBudget({period:{nights}},p,{stops,returnToFirst:M.flightRoutingPreference(p)==="roundtrip-first"});
     return !p.budget||!estimate||estimate.low<=p.budget;
    }
    function render(){
     picks.replaceChildren();options.replaceChildren();
     for(const c of countries)picks.append(button(c.name+" ×",()=>{countries=countries.filter(x=>x!==c);render()}));
     next.disabled=countries.length<2;
     const term=q.value.trim(),exact=M.countryChoice(term);
     const rows=term?(exact?[exact]:M.locationChoices(term).filter(x=>x.type==="country")):ideas;
     for(const c of rows){
      if(countries.length>=6||countries.some(x=>x.countryCode===c.countryCode)||(!term&&!compatible(c)))continue;
      options.append(button(c.name,()=>{countries.push(c);q.value="";render()}));
     }
     info.textContent=term&&exact&&!compatible(exact)?"Hors des recommandations de distance ou de budget. Vérifie le coût à l’étape suivante.":options.children.length?"":"Aucune autre suggestion. Essaie une recherche par pays.";
    }
    q.oninput=render;render();return;
   }
   if(sameCountry&&!country){
    refreshSelectedAdvice=()=>{};
    review.append(make("h3","Choisir un pays"),make("p","Choisis le pays qui te plaît. Évasion te proposera ensuite ses villes les plus intéressantes selon tes envies, ton budget et la durée du séjour."));
    const scope=make("div");scope.className="destination-country-scope";
    scope.append(make("p","Un seul pays pour toutes les étapes de ce voyage."));
    const list=make("div");list.className="destination-country-proposals destination-proposals";
    const choices=M.stayCountryIdeas(v.destinationMode,v.requestedDestinations,{...p,trip_nights:nights});
    function chooseCountry(place){
     if(!place?.countryCode)return;
     chosenStayCountry={name:place.name,countryCode:place.countryCode};
     selection=[];selected=null;chosenEvent=null;routeOptions=null;readPreferences.setDestination(null);
     drawReview(v,p);window.scrollTo(0,0);
    }
    function countryCard(place,host){
     const item=make("section");item.className="panel destination-suggestion";
     const cover=make("div");
     item.append(cover,make("h4",place.name));
     const observer=new IntersectionObserver(entries=>{
      if(!item.isConnected){observer.disconnect();return}
      if(entries.some(entry=>entry.isIntersecting)){
       observer.disconnect();
       cover.append(photoCard(place.name,{...place,type:"country"},{compact:true}));
      }
     },{rootMargin:"160px"});
     observer.observe(item);
     if(place.examples?.length)item.append(make("p","Idées de villes : "+place.examples.join(" · ")));
     if(place.matched?.length)item.append(make("small","Selon tes envies : "+place.matched.map(t=>M.interestLabels[t]).filter(Boolean).join(" · ")));
     const choose=button("Choisir "+place.name,()=>chooseCountry(place));choose.className="destination-choice";item.append(choose);host.append(item);
    }
    let shown=0;const more=button("Charger plus de pays",()=>drawCountries());
    function drawCountries(){const next=Math.min(choices.length,shown+8);for(;shown<next;shown++)countryCard(choices[shown],list);more.hidden=shown>=choices.length}
    drawCountries();
    const search=make("section");search.className="panel";search.append(make("h3","Chercher un autre pays"));
    const q=input(search,"Nom du pays","search","",{maxLength:100,placeholder:"Ex. Espagne"}),found=make("div"),note=make("p");note.setAttribute("role","status");
    function lookup(){
     found.replaceChildren();const term=q.value.trim();
     const exact=M.countryChoice(term);
     const rows=exact?[exact]:M.locationChoices(term).filter(x=>x.type==="country");
     for(const place of rows)countryCard(place,found);
     note.textContent=rows.length?"":"Aucun pays reconnu. Saisis son nom complet.";
    }
    q.oninput=lookup;search.append(button("Rechercher un pays",lookup),note,found);
    review.append(scope,list,more,search,button("Modifier mes préférences",()=>show(2)),button("Modifier les destinations et dates",()=>show(1)));
    return;
   }
   const countryToSearch=severalCountries?null:country||requestedCountry;
   const cityKey=x=>M.cityIdentity(x.name)+"|"+(countryOf(x)?.countryCode||x.country||"");
   const withMatches=d=>{
    const matched=(d.tags||[]).filter(tag=>p.interests.includes(tag));
    return {...d,matched,score:matched.length};
   };
   let candidates;
   if(requestedCountry)candidates=M.rankReachable(M.recommendedCities(requestedCountry,p),p,nights,{exclude:false});
   else if(knownCity){
    candidates=[knownCity];
    if(!singleStay)candidates.push(...M.itinerarySuggestions(knownCity,p,nights));
    candidates=candidates.map(withMatches);
   }else candidates=M.destinationIdeas(v.destinationMode,v.requestedDestinations,{...p,trip_nights:nights},Infinity);
   if(country){
    candidates=candidates.filter(city=>inStayCountry(city,country));
    const local=M.recommendedCities(country,p);
    candidates.push(...(v.destinationMode==="open"?M.rankOpenDestinations(local,p,nights)
     :M.rankReachable(local,p,nights,{exclude:!fixedCountry})));
   }
   let internationalIdeas=[];
   if(severalCountries){
    const groups=countries.map(c=>[...candidates.filter(x=>inStayCountry(x,c)),...M.recommendedCities(c,p).map(withMatches)]);
    candidates=Array.from({length:Math.max(...groups.map(g=>g.length))},(_,i)=>groups.map(g=>g[i]).filter(Boolean)).flat();
    review.append(make("strong",countries.map(c=>c.name).join(" → ")),button("Modifier les pays",()=>{choosingCountries=true;drawReview(v,p)}));
   }
   const seen=new Set();
   candidates=candidates.filter(city=>{
    const key=cityKey(city);
    if(seen.has(key))return false;
    seen.add(key);return true;
   });
   const recommended=singleStay&&!requestedCountry&&M.bestStayCity(candidates,p,nights);
   const primary=selection.length?selection:recommended?[recommended]:[];
   if(primary.length){
    const seen=new Set(primary.map(cityKey));
    candidates=[...primary.map(withMatches),...candidates.filter(city=>!seen.has(cityKey(city)))];
   }
   const heading=country?"Nos idées pour "+country.name:requestedCountry&&!severalCountries?"Nos idées pour "+requestedCountry.name:singleStay?"Séjour sur place":v.destinationMode==="open"?"Destinations recommandées":"Choisir les villes";
   const instruction=singleStay?"Évasion sélectionne une ville selon tes préférences. Tu peux choisir une autre ville.":sameCountry?"Choisis au moins deux villes différentes dans le même pays.":"Choisis des villes dans au moins deux pays différents.";
   review.append(make("h3",heading),make("p",instruction));
   if(sameCountry){
    const scope=make("div");scope.className="destination-country-scope";
    scope.append(make("strong",country.name));
    if(country)scope.append(button("Changer de pays",()=>{
     if(fixedCountry){show(1);return;}
     selection=[];selected=null;chosenStayCountry=null;chosenEvent=null;routeOptions=null;readPreferences.setDestination(null);
     drawReview(v,p);msg.textContent="Choisis un autre pays.";
    }));
    review.append(scope);
   }
   const cards=make("div"),chosen=make("section");
   cards.className="destination-proposals";
   chosen.className="panel";
   const options=[],seasonActions=new Map();
   refreshSelectedAdvice=()=>{
    for(const [place,,notice] of options){
     if(!notice.hidden)showAdvice(place,notice);
    }
   };
   let seasonDelay=0,selectionEpoch=0;
   // Évasion editorial catalogue: stable named attractions, not copied articles.
   const cityExamples=new Map([["JP","Tokyo",[["shopping","parcourir les boutiques de Ginza et Shibuya"],["culture","visiter le temple Sensō-ji à Asakusa"],["food","explorer le marché extérieur de Tsukiji"],["nightlife","découvrir les ruelles animées de Shinjuku"]]],["JP","Kyoto",[["culture","visiter les sanctuaires Fushimi Inari et Kiyomizu-dera"],["nature","se promener dans la bambouseraie d’Arashiyama"],["food","découvrir le marché Nishiki"],["romance","flâner dans les ruelles de Gion"]]],["JP","Osaka",[["food","goûter les takoyaki à Dōtonbori"],["culture","explorer le château d’Osaka"],["shopping","parcourir Shinsaibashi"],["nightlife","découvrir les enseignes lumineuses de Dōtonbori"]]],["TH","Bangkok",[["culture","visiter le Grand Palais et Wat Pho"],["food","goûter la cuisine de rue à Yaowarat"],["shopping","explorer le marché de Chatuchak"],["wellness","prévoir un massage traditionnel thaïlandais"]]],["TH","Chiang Mai",[["culture","visiter Wat Phra That Doi Suthep"],["nature","explorer les montagnes du Doi Inthanon en excursion"],["food","goûter le khao soi dans la vieille ville"],["wellness","découvrir les massages traditionnels du nord"]]],["TH","Krabi",[["beach","se détendre sur la plage de Railay"],["nature","découvrir les falaises calcaires et les îles voisines"],["adventure","faire du kayak dans les mangroves d’Ao Thalane"],["romance","admirer le coucher du soleil à Ao Nang"]]],["PT","Lisbonne",[["culture","découvrir Belém et le monastère des Hiéronymites"],["food","goûter les pastéis de nata à Belém"],["romance","flâner dans Alfama et ses belvédères"],["beach","prévoir une excursion sur le littoral de Cascais"]]],["PT","Porto",[["culture","explorer la Ribeira et la gare de São Bento"],["food","goûter une francesinha"],["romance","traverser le pont Dom-Luís et longer le Douro"]]],["IT","Rome",[["culture","visiter le Colisée et le Forum romain"],["food","découvrir les trattorias de Trastevere"],["romance","flâner autour de la fontaine de Trevi"],["shopping","explorer les boutiques de la via del Corso"]]],["IT","Florence",[["culture","visiter la galerie des Offices et le Duomo"],["food","découvrir le Mercato Centrale"],["romance","admirer Florence depuis la piazzale Michelangelo"]]],["ES","Barcelone",[["culture","découvrir la Sagrada Família et le parc Güell"],["beach","se promener sur la plage de la Barceloneta"],["food","explorer le marché de la Boqueria"],["shopping","parcourir le Passeig de Gràcia"]]],["ES","Séville",[["culture","visiter l’Alcázar et la cathédrale"],["food","goûter des tapas dans Triana"],["romance","flâner sur la Plaza de España"]]],["GR","Athènes",[["culture","visiter l’Acropole et son musée"],["food","découvrir les tavernes de Psyrri"],["romance","admirer la ville depuis le mont Lycabette"]]],["GR","Héraklion",[["culture","visiter le musée archéologique et le palais de Knossos"],["beach","se détendre sur la plage d’Ammoudara"],["nature","explorer les paysages de Crète en excursion"],["food","goûter les spécialités crétoises"]]],["MA","Marrakech",[["culture","visiter le palais de la Bahia et la médina"],["shopping","parcourir les souks autour de Jemaa el-Fna"],["food","goûter les tajines et la cuisine de rue"],["wellness","prévoir un hammam traditionnel"]]],["TR","Istanbul",[["culture","découvrir Sainte-Sophie et le palais de Topkapı"],["shopping","explorer le Grand Bazar"],["food","goûter les spécialités turques à Kadıköy"],["wellness","découvrir un hammam traditionnel"]]],["IS","Reykjavik",[["nature","partir découvrir le Cercle d’Or"],["wellness","profiter des bains géothermiques"],["wildlife","envisager une sortie d’observation des baleines selon la saison"],["adventure","prévoir une randonnée guidée sur les paysages volcaniques"]]],["US","New York",[["culture","visiter le Metropolitan Museum of Art"],["shopping","parcourir la Cinquième Avenue et SoHo"],["food","explorer les marchés et restaurants de Chelsea"],["events","voir un spectacle à Broadway"]]],["US","Los Angeles",[["culture","découvrir le Getty Center et l’observatoire Griffith"],["beach","profiter de Santa Monica et Venice Beach"],["shopping","explorer les boutiques de Melrose Avenue"],["events","prévoir un spectacle ou une visite de studio"]]],["CA","Montréal",[["culture","explorer le Vieux-Montréal"],["food","goûter les bagels du Mile End et la poutine"],["nightlife","découvrir les salles et bars du Quartier des spectacles"],["events","consulter la programmation des festivals"]]],["CA","Vancouver",[["nature","faire le tour de Stanley Park"],["adventure","explorer les sentiers des montagnes de North Shore"],["food","découvrir le marché de Granville Island"],["wildlife","observer les oiseaux du littoral ou envisager une excursion marine saisonnière"]]],["SG","Singapour",[["culture","explorer Chinatown et Kampong Glam"],["food","découvrir les hawker centres"],["shopping","parcourir Orchard Road"],["family","visiter Gardens by the Bay ou Sentosa"]]],["VN","Hanoï",[["culture","visiter le Temple de la Littérature et le vieux quartier"],["food","goûter le phở et le café aux œufs"],["adventure","prévoir une excursion dans les paysages karstiques de Ninh Bình"]]],["VN","Da Nang",[["beach","se détendre sur My Khe"],["nature","découvrir les montagnes de Marbre"],["food","goûter le mì Quảng"],["wellness","prévoir un séjour reposant sur le littoral"]]],["ID","Ubud",[["culture","découvrir le palais d’Ubud et les temples balinais"],["nature","explorer les rizières de Tegallalang"],["wellness","prévoir des séances de yoga ou de spa"],["romance","faire une promenade dans les paysages de Campuhan Ridge"]]],["ID","Denpasar",[["culture","visiter le musée de Bali"],["food","explorer le marché Badung"],["beach","profiter du littoral voisin de Sanur"],["wellness","prévoir une pause spa à Sanur"]]],["ZA","Cape Town",[["nature","explorer la montagne de la Table"],["beach","se promener à Camps Bay"],["wildlife","observer les manchots à Boulders Beach en excursion"],["food","découvrir les marchés du V&A Waterfront"]]],["AU","Sydney",[["culture","découvrir l’Opéra et le quartier The Rocks"],["beach","profiter de Bondi Beach"],["nature","suivre la promenade côtière Bondi–Coogee"],["wildlife","visiter le zoo de Taronga"]]],["AE","Dubaï",[["shopping","explorer le Dubai Mall et les souks de Deira"],["beach","profiter du littoral de Jumeirah"],["family","visiter Dubai Aquarium"],["wellness","prévoir une journée spa"]]],["MX","Mexico",[["culture","visiter le musée national d’anthropologie et le centre historique"],["food","goûter les tacos dans les marchés de la ville"],["events","consulter la programmation des salles de spectacle de Mexico"]]],["MX","Cancún",[["beach","profiter de Playa Delfines"],["nature","explorer les mangroves de la lagune Nichupté"],["adventure","envisager une sortie snorkeling selon les conditions"],["romance","prévoir une excursion à Isla Mujeres"]]],["FR","Paris",[["culture","visiter le Louvre et le musée d’Orsay"],["shopping","parcourir les grands magasins du boulevard Haussmann"],["food","découvrir les boulangeries et marchés parisiens"],["romance","se promener le long de la Seine"]]],["ES","Alicante",[["beach","profiter de la plage du Postiguet"],["culture","visiter le château de Santa Bárbara"],["food","goûter les plats de riz au marché central et dans les restaurants"],["romance","flâner sur l’Esplanade d’Espagne"]]],["ES","Valence",[["culture","visiter la Cité des arts et des sciences"],["beach","profiter de la plage de la Malvarrosa"],["food","découvrir le marché central et la paella valencienne"]]],["EG","Le Caire",[["culture","visiter les pyramides de Gizeh en excursion et les musées égyptiens"],["food","goûter le koshari"],["adventure","explorer les paysages désertiques avec un guide"]]],["EG","Louxor",[["culture","découvrir Karnak et la vallée des Rois"],["adventure","envisager une montgolfière selon les conditions"],["romance","admirer le Nil au coucher du soleil"]]],["EG","Assouan",[["culture","visiter le temple de Philae"],["nature","découvrir les îles du Nil"],["romance","faire une balade en felouque selon les conditions"]]],["EG","Hurghada",[["beach","profiter du littoral de la mer Rouge"],["adventure","découvrir les récifs en plongée ou snorkeling selon les conditions"],["wellness","prévoir une pause spa dans un resort"]]],["MA","Essaouira",[["culture","explorer la médina et les remparts"],["beach","se promener sur la plage d’Essaouira"],["food","découvrir le poisson et les spécialités du port"]]],["MA","Agadir",[["beach","profiter de la grande plage d’Agadir"],["wellness","prévoir une pause hammam ou spa"],["food","découvrir le souk El Had et ses spécialités"]]],["MA","Fès",[["culture","explorer Fès el-Bali et la médersa Bou Inania"],["shopping","découvrir les ateliers artisanaux et les souks"],["food","goûter la cuisine fassie"]]],["MA","Casablanca",[["culture","visiter la mosquée Hassan II selon les conditions d’accès"],["food","découvrir le marché central"],["shopping","explorer le quartier des Habous"]]],["FR","Toulouse",[["culture","visiter la basilique Saint-Sernin et la place du Capitole"],["food","explorer le marché Victor Hugo et les spécialités du Sud-Ouest"]]],["FR","Nice",[["beach","se promener sur la promenade des Anglais"],["culture","explorer le Vieux-Nice et le musée Matisse"],["food","goûter la socca au cours Saleya"],["romance","admirer la baie depuis la colline du Château"]]],["FR","Bordeaux",[["culture","explorer la place de la Bourse et la Cité du Vin"],["food","goûter les canelés et découvrir le marché des Capucins"],["romance","flâner sur les quais de la Garonne"]]],["FR","Carcassonne",[["culture","visiter la cité médiévale et ses remparts"],["romance","flâner dans les ruelles de la cité"]]],["FR","Biarritz",[["beach","profiter de la Grande Plage et du littoral basque"],["wellness","prévoir une séance de thalassothérapie"],["romance","admirer l’océan depuis le Rocher de la Vierge"]]],["ES","San Sebastián",[["beach","se promener sur la baie de La Concha"],["food","goûter les pintxos de la vieille ville"],["romance","admirer la baie depuis le mont Igueldo"]]],["US","Las Vegas",[["nightlife","découvrir les lumières du Strip et Fremont Street"],["events","consulter les spectacles du Strip"],["food","explorer les restaurants du Strip"],["shopping","parcourir les galeries commerciales des grands hôtels"]]],["FI","Helsinki",[["culture","visiter la forteresse de Suomenlinna et la cathédrale"],["food","découvrir les halles du vieux marché"],["shopping","explorer les boutiques du Design District"]]],["FI","Turku",[["culture","visiter le château de Turku et la cathédrale"],["food","découvrir les halles de Turku"],["romance","se promener le long de la rivière Aura"]]],["FI","Rovaniemi",[["nature","explorer les forêts et paysages de Laponie"],["adventure","prévoir des activités de neige en hiver ou de randonnée en été"]]]].map(([country,name,ideas])=>[country+"|"+M.cityIdentity(name),ideas]));
   const list=new Intl.ListFormat("fr-FR");
   // Official UAE tourism references, separate from the catalogue ranking.
   const extraExamples=new Map([
    ["AE|abou dabi",{latitude:24.4539,longitude:54.3773,ideas:[["culture","visiter la grande mosquée Cheikh Zayed et le Louvre Abu Dhabi"],["beach","profiter des plages de la Corniche et de Saadiyat"],["family","découvrir les parcs de loisirs de Yas Island"],["romance","découvrir le palais Qasr Al Watan"]]}],
    ["AE|ajman",{latitude:25.4052,longitude:55.5136,ideas:[["culture","visiter le musée d’Ajman installé dans le fort"],["beach","profiter du littoral d’Ajman"],["nature","explorer la réserve naturelle d’Al Zorah"],["wildlife","observer les oiseaux dans les mangroves d’Al Zorah"]]}],
    ["AE|sharjah",{latitude:25.3463,longitude:55.4209,ideas:[["culture","visiter le musée de la civilisation islamique et le quartier historique"],["family","découvrir l’aquarium de Sharjah"],["romance","se promener au bord de l’eau à Al Majaz"]]}]
   ]);
   function citySummary(place){
    const summary=make("div");summary.className="destination-introduction";
    const interests=Array.isArray(p.interests)?p.interests:[];
    const code=place.countryCode||place.country_code;
    const known=M.destinationMatches(M.cityBase(place.name)).find(x=>x.countryCode===code&&M.cityIdentity(x.name)===M.cityIdentity(place.name));
    const same=known&&M.geoPoint(place)&&M.geoDistance(known,place)<35;
    const key=code+"|"+M.cityIdentity(place.name),extra=extraExamples.get(key);
    const examples=extra&&M.geoPoint(place)&&M.geoDistance(extra,place)<35?extra.ideas:same?cityExamples.get(key)||[]:[];
    if(examples.length){
     const relevant=examples.filter(([tag])=>interests.includes(tag)),other=examples.filter(([tag])=>!interests.includes(tag));
     const first=(relevant.length?relevant:other).slice(0,2);
     const rest=[...relevant,...other].filter(x=>!first.includes(x)).slice(0,2);
     summary.append(make("p",(relevant.length?"Pour tes envies, "+place.name+" te permet de ":"À "+place.name+", tu peux ")+list.format(first.map(x=>x[1]))+"."));
     if(rest.length)summary.append(make("p","À découvrir aussi : "+list.format(rest.map(x=>x[1]))+"."));
     if(!relevant.length&&interests.length)summary.append(make("p","Ces idées ne correspondent pas directement aux centres d’intérêt sélectionnés ; d’autres activités restent à explorer."));
     if((place.tags||[]).includes("nightlife")&&interests.includes("wellness")){
      const tradeoff=make("p");tradeoff.className="destination-fit-note";
      tradeoff.append(make("strong","À savoir"),document.createTextNode(" · Les quartiers animés le soir se prêtent moins à un séjour axé sur la détente."));
      summary.append(tradeoff);
     }
     summary.append(make("small","Idées Évasion · accès, horaires et disponibilités à vérifier."));
     if(extra&&examples===extra.ideas){const source=make("p");externalLink(source,"Source : ministère du Tourisme des Émirats","https://www.moet.gov.ae/en/tourist-attractions?delta=20&p_l_back_url=%2Fsearch-results%3Fq%3DInvest%2520in%2520UAE%26start%3D17");summary.append(source)}
    }else{
     const reason=make("p",(place.tags||[]).some(tag=>interests.includes(tag)&&M.interestLabels[tag])
      ?"Pour tes envies de "+place.tags.filter(tag=>interests.includes(tag)&&M.interestLabels[tag]).map(tag=>M.interestLabels[tag].toLowerCase()).join(" et ")+"."
      :place.tags?.length?"Ses points forts · "+place.tags.map(tag=>M.interestLabels[tag]).filter(Boolean).join(" · ")
      :place.region?"Une étape pour explorer la région de "+place.region+".":"À explorer dans "+(place.country||place.name)+".");summary.append(reason);
    }
    // A bounded geographic search with independent structured data fallback; no article prose.
    // The photo pipeline can retrieve a licensed photo, but its article text is never rendered here.
    if(M.geoPoint(place)&&auth.discoverExperiences){
     const results=make("div"),status=make("p");status.setAttribute("role","status");let loaded=false;
     async function findHighlights(background){
      if(check.disabled||!summary.isConnected||stage!==3)return;
      const account=auth.localAccountId(),current=()=>summary.isConnected&&stage===3&&account===auth.localAccountId();
      check.disabled=true;results.replaceChildren();status.textContent="Recherche en attente…";
      try{
       const raw=await queueTourism(background?2:1,current,()=>{
        status.textContent="Recherche de lieux cartographiés…";
        return auth.discoverExperiences(place.latitude,place.longitude,"highlights");
       });
       if(!current())return;
       const data=M.normalizeDestinationHighlights(raw,place,{interests});
       const allowed=data.activities.filter(x=>["OpenStreetMap","Wikidata"].includes(x.source)&&M.placeEvidence(x).some(e=>e.source===x.source));
       const chosen=[],categories=new Set();
       for(const entry of allowed){const tag=entry.tags?.[0];if(categories.has(tag))continue;chosen.push(entry);categories.add(tag);if(chosen.length===4)break;}
       if(!chosen.length){status.textContent=data.status==="limited"?"Recherche limitée pour le moment. Réessaie plus tard.":data.status==="unavailable"?"Les sources touristiques sont momentanément indisponibles. Réessaie.":"Aucun lieu touristique documenté dans les résultats reçus.";return;}
       loaded=true;status.textContent="À découvrir à proximité · "+chosen[0].source;
       for(const entry of chosen){
        const line=make("p");externalLink(line,entry.title,entry.sourceUrl);
        line.append(document.createTextNode(" · "+entry.type+(entry.matched.length?" · correspond à tes envies":"")));results.append(line);
       }
       results.append(make("small",(chosen[0].source==="OpenStreetMap"?"© contributeurs OpenStreetMap":"Données structurées Wikidata")+" · accès et horaires non vérifiés."));
      }catch{if(current())status.textContent="Les sources touristiques sont momentanément indisponibles. Réessaie.";}
      finally{if(summary.isConnected)check.disabled=false;}
     }
     const check=button("Découvrir les lieux à visiter",()=>findHighlights(false));
     summary.append(check,status,results);
     if(!examples.length)summary.autoLoad=()=>{if(!loaded&&!check.disabled)void findHighlights(true)};
    }
    return summary;
   }
   const picks=make("div"),durationWarning=nightWarning(),stayStatus=make("p");picks.className="selected-city-list";picks.setAttribute("aria-label","Villes retenues");stayStatus.className="stay-mode-status";stayStatus.setAttribute("role","status");
   function syncSelection(){
    picks.replaceChildren();
    const fit=M.stayModeCheck(stayMode,selection);
    stayStatus.textContent=fit.label+" · "+fit.cities+" ville(s) · "+fit.countries+" pays"+(fit.ok?"":" · "+fit.message);
    if(!singleStay)for(const [i,d] of selection.entries())picks.append(button((i+1)+". "+d.name+(severalCountries?" · "+(countries.find(c=>inStayCountry(d,c))?.name||d.country):"")+" · Retirer",()=>changeCity(d)));
    for(const [x,b,notice] of options){
     const active=selection.some(d=>cityKey(x)===cityKey(d));
     b.setAttribute("aria-pressed",String(active));b.className=active?"destination-choice primary":"destination-choice";
     if(active&&notice.hidden)showAdvice(x,notice);
     else if(!active&&!notice.hidden){notice.hidden=true;notice.replaceChildren()}
    }
   }
   function changeCity(d,ensure=false){
    const i=selection.findIndex(x=>cityKey(x)===cityKey(d));
    if(singleStay){
     if(i===0)return true;
     selection=[d];
     chosenEvent=null;
    }else if(i>=0){
     if(!ensure){selection.splice(i,1);if(chosenEvent&&M.cityIdentity(chosenEvent.city)===M.cityIdentity(d.name))chosenEvent=null}
    }else{
     const nextCountry=countryOf(d);
     if(sameCountry&&(!nextCountry||!inStayCountry(d,country))){
      msg.textContent=country?"Choisis une ville dans le pays retenu · "+country.name+".":"Choisis une ville dont le pays est identifié.";
      return false;
     }
     if(selection.length>=Math.min(6,nights)){msg.textContent="Il faut garder au moins une nuit par ville (six villes maximum).";return false}
     selection.push(d);
    }
    if(sameCountry&&!fixedCountry&&!chosenStayCountry&&countryOf(selection[0])?.countryCode!==country?.countryCode){
     selected=null;
     if(!selection.length)routeOptions=null;
     readPreferences.setDestination(selection[0]||null);
     drawReview(v,p);
     if(!selection.length)msg.textContent="Choisis une ville dans le nouveau pays.";
     return true;
    }
    durationWarning.hidden=true;editPreferences.hidden=false;
    syncSelection();
    const first=selection[0];
    if(!first){selected=null;chosenEvent=null;city.value="";zone.value="";currency.value="";selectedDetails.replaceChildren();++selectionEpoch;readPreferences.setDestination(null);chosen.hidden=true}
    else if(selected!==first)select(first);
    msg.textContent=singleStay?d.name+" retenue pour le séjour."
     :selection.length?selection.map(x=>x.name).join(" · ")+" : villes retenues.":"Choisis au moins une ville.";
    return true;
   }
   function select(d){selected=d;city.value=d.name;zone.value=d.timezone;currency.value=d.currency;chosen.hidden=false;readPreferences.setDestination(d);const token=++selectionEpoch;selectedDetails.replaceChildren();const photo=photoCard(d.name,d);if(photo)selectedDetails.append(photo);const weatherBackground=make("div");weatherBackground.hidden=true;selectedDetails.append(weatherBackground);const forecastStart=v.period.mode==="exact"||v.period.mode==="flex"?v.period.start:v.period.earliestDeparture,forecastEnd=v.period.mode==="exact"||v.period.mode==="flex"?v.period.end:v.period.latestReturn;if(forecastStart&&forecastEnd)automaticWeather(weatherBackground,d,forecastStart,M.shift(forecastEnd,1),()=>token===selectionEpoch&&stage===3,true);seasonActions.get(d)?.();msg.textContent=d.timezone&&d.currency?d.name+" sélectionné.":"Lieu à confirmer dans les propositions."}
   // Fare research and comfort comparisons are internal; show only requested trip choices.
   if(p.event_wish?.date){const options=M.eventDateOptions(v.period,p.event_wish);if(options.status==="outside"||options.status==="travel-day"){const n=make("p",options.status==="outside"?"Ton événement souhaité est hors de la période sélectionnée.":"Ton événement souhaité tombe sur une journée de transport.");review.append(n,button("Revoir les dates",()=>show(1)))}}
   function addCard(d,parent){if(!allowedCity(d)||!inStayCountry(d,country))return;const item=make("section"),notice=make("div");item.className="panel destination-suggestion";notice.className="destination-advice";notice.hidden=true;notice.setAttribute("aria-live","polite");const b=button("Choisir "+d.name,async()=>{if(d.timezone&&d.currency){changeCity(d);return}b.disabled=true;try{const rows=M.normalizeLocationResults(await auth.searchLocations(d.name)),exact=M.exactCity(d,rows);if(!item.isConnected||stage!==3)return;if(exact?.timezone&&exact?.currency){option[0]=exact;changeCity(exact)}else msg.textContent="Choisis le lieu précis dans la recherche ci-dessous."}catch{msg.textContent="Recherche de destination indisponible."}finally{b.disabled=false}});b.className="destination-choice";const option=[d,b,notice];options.push(option);syncSelection();
    const summary=citySummary(d);
    const details=make("details"),heading=make("summary"),caption=make("span",d.name);
    const icons={nature:"🌿",beach:"🏖️",culture:"🏛️",food:"🍴",adventure:"🥾",wellness:"🪷",shopping:"🛍️",nightlife:"🌙",events:"🎟️",romance:"♡",family:"👪",wildlife:"🐾"};
    const tags=[...new Set([...(d.matched||[]),...(d.tags||[])])].filter(t=>icons[t]).slice(0,3);
    const symbols=make("small",tags.map(t=>icons[t]).join(" "));
    symbols.setAttribute("aria-label",tags.map(t=>M.interestLabels[t]).join(", "));
    caption.append(symbols);
    heading.append(caption);
    if(severalCountries){
     const label=make("small",countries.find(c=>inStayCountry(d,c))?.name||d.country||d.countryCode);
     label.className="city-country";caption.prepend(label);
    }else if(!country&&d.country)caption.append(make("small",d.country));
    if(tags.length)summary.append(make("small",tags.map(t=>M.interestLabels[t]).join(" · ")));
    details.className="city-bubble";
    details.append(heading,summary);
    item.append(details,b,notice);
    let loaded=false,photo;
    function loadCover(){
     if(photo)return;
     photo=photoCard(d.name,d,{compact:true,cover:heading});heading.after(photo);
    }
    const observer=new IntersectionObserver(entries=>{
     if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();loadCover()}
    },{rootMargin:"80px"});
    observer.observe(heading);
    details.ontoggle=()=>{
     if(!details.open||stage!==3||!item.isConnected)return;
     for(const other of parent.querySelectorAll(".city-bubble[open]"))if(other!==details)other.open=false;
     heading.scrollIntoView({block:"nearest"});
     if(loaded)return;
     loaded=true;
     loadCover();
     const estimate=M.planningBudget({period:v.period,knownLocation:d,destination:d.name},p);
     if(estimate&&p.comfort!=="any"){
      const money=new Intl.NumberFormat("fr-FR",{style:"currency",currency:estimate.currency,maximumFractionDigits:0});
      const comparison=estimate.fit==="below"?" · Au-dessus de ton budget":estimate.fit==="tight"?" · Budget serré":"";
      summary.before(make("p",M.comfortLabels[p.comfort]+" · "+estimate.nights+" nuits sur place · "+
       money.format(estimate.low)+" à "+money.format(estimate.high)+comparison,
       "city-cost-range"));
     }
     if(summary.autoLoad&&automaticHighlights<3){automaticHighlights++;summary.autoLoad()}
    };
    if(Number.isFinite(d.latitude)&&Number.isFinite(d.longitude)){
     const check=()=>{if(item.isConnected&&stage===3)void seasonalFor(d).catch(()=>{})};
     seasonActions.set(d,check);setTimeout(check,seasonDelay++*3200);
    }
    if(d.countryCode&&p.event_wish?.name){const eventsBox=make("div");eventsBox.setAttribute("role","status");const findEvents=button("Rechercher les événements",async()=>{findEvents.disabled=true;eventsBox.textContent="Recherche événementielle…";try{const start=v.period.mode==="exact"?v.period.start:v.period.earliestDeparture,end=v.period.mode==="exact"?v.period.end:v.period.latestReturn;const response=await auth.searchEvents({city:d.name,country:d.countryCode,start,end,keyword:p.event_wish?.name||""});if(!item.isConnected||stage!==3)return;eventsBox.replaceChildren();if(response.status!=="ok"){eventsBox.textContent="Source événementielle non disponible actuellement. Aucun résultat n’est inventé.";return}const events=M.normalizeEvents(response,d,v.period);eventsBox.append(make("p",events.length?"Événements publiés · Ticketmaster Discovery. Billets et horaires à confirmer.":"Aucun événement correspondant trouvé dans cette source. D’autres événements peuvent exister."));for(const e of events){const entry=make("section");entry.className="panel";entry.append(make("strong",e.title),make("p",e.date+(e.venue?" · "+e.venue:"")));const fit=M.eventDateOptions(v.period,{date:e.date});if(fit.status==="travel-day")entry.append(make("p","Date de transport : horaires à vérifier."));entry.append(button("Retenir cet événement",()=>{if(!changeCity(d,true))return;chosenEvent=e;msg.textContent=e.title+" retenu comme souhait, pas comme réservation."}));eventsBox.append(entry)}}catch{if(item.isConnected)eventsBox.textContent="Recherche indisponible."}finally{findEvents.disabled=false}});item.append(findEvents,eventsBox)}
    parent.append(item)
   }
   function recommendCountryCity(cities){
    if(!singleStay||selection.length)return;
    const best=M.bestStayCity(cities,p,nights);
    if(best)changeCity(best,true);
   }
   const pageSize=8,endOfProposals=make("p","Toutes les propositions disponibles sont affichées.","muted");
   endOfProposals.setAttribute("role","status");
   // Keep the automatically recommended city and its advice visible for an explicitly chosen country.
   let shown=0,limit=singleStay&&requestedCountry?Infinity:pageSize,countryPending=Boolean(countryToSearch);
   const more=button("Charger plus de destinations",()=>{
    const firstNewIndex=shown;
    limit=shown+pageSize;
    drawProposals();
    const firstNewChoice=cards.querySelectorAll(".destination-choice")[firstNewIndex];
    firstNewChoice?.focus({preventScroll:true});
    firstNewChoice?.scrollIntoView({block:"center"});
   });
   more.className="wizard-next";
   function drawProposals(){
    for(;shown<Math.min(limit,candidates.length);shown++)addCard(candidates[shown],cards);
    const remaining=candidates.length-shown;
    more.hidden=remaining===0;
    more.disabled=countryPending&&remaining<pageSize;
    endOfProposals.hidden=countryPending||remaining>0||shown===0;
   }
   function appendProposals(places){
    const knownKeys=new Set(candidates.map(cityKey));
    for(const place of places){
     const key=cityKey(place);
     if(knownKeys.has(key))continue;
     candidates.push(place);knownKeys.add(key);
    }
    countryPending=false;drawProposals();
   }
   drawProposals();
   if(severalCountries){
    const missing=countries.filter(c=>!candidates.some(x=>inStayCountry(x,c)));
    for(const c of missing){
     const note=make("p","Recherche de villes dans "+c.name+"…");note.className="ev-loading";cards.append(note);
     auth.searchCountryCities(c.countryCode).then(payload=>{
      if(stage!==3||!cards.isConnected)return;
      const rows=M.normalizeLocationResults(payload).filter(x=>x.countryCode===c.countryCode)
       .map(x=>withMatches({...x,country:c.name,tags:[]}));
      if(!rows.length)throw Error();
      note.remove();limit=Math.max(limit,candidates.length+1);appendProposals(rows);
     }).catch(()=>{note.className="";note.textContent="Recherche une ville dans "+c.name+" ci-dessous."});
    }
   }
   if(countryToSearch){
    const loading=make("p","Recherche de villes dans "+countryToSearch.name+"…");loading.className="ev-loading";loading.setAttribute("role","status");cards.append(loading);
    setTimeout(async()=>{
     if(stage!==3||!cards.isConnected)return;
     try{
      const payload=await auth.searchCountryCities(countryToSearch.countryCode);
      if(stage!==3||!cards.isConnected)return;
      const rows=M.normalizeLocationResults(payload).filter(x=>x.countryCode===countryToSearch.countryCode);
      const countryCities=rows.map(city=>{
       const known=M.exactCity({name:city.name,countryCode:city.countryCode});
       const distance=known?M.geoDistance(city,known):null;
       const tags=distance!==null&&distance<35?known.tags:[];
       return withMatches({...city,country:countryToSearch.name,tags});
      });
      const ranked=country&&!fixedCountry&&v.destinationMode==="open"
       ? M.rankOpenDestinations(countryCities,p,nights)
       : M.rankReachable(countryCities,p,nights,{exclude:false});
      loading.remove();appendProposals([...ranked,...internationalIdeas]);
      recommendCountryCity(candidates);
      if(!candidates.length)cards.append(make("p","Aucune ville trouvée. Recherche une ville ci-dessous."));
     }catch{
      if(stage!==3||!cards.isConnected)return;
      loading.className="";loading.textContent="Recherche de villes indisponible. Recherche une ville ci-dessous.";
      appendProposals(internationalIdeas);
      recommendCountryCity(candidates);
     }
    },1600);
   }
   const live=make("section");live.className="panel";live.append(make("h3",singleStay?"Chercher une autre ville":"Ajouter une autre ville"));const q=input(live,"Nom de ville","search",v.destinationMode==="known"&&!v.knownLocation?v.requestedDestinations[0]||"":"",{maxLength:100,placeholder:"Ex. Luang Prabang"}),found=make("div"),note=make("p");note.setAttribute("role","status");let lookupTurn=0;
   const lookup=button("Rechercher",async()=>{
    const turn=++lookupTurn,query=q.value.trim();
    if(query.length<2){note.textContent="Saisis au moins deux caractères.";return;}
    lookup.disabled=true;note.textContent="Recherche géographique…";found.replaceChildren();
    try{
     const rows=M.locationCandidates(query,M.normalizeLocationResults(await auth.searchLocations(query)));
     if(turn!==lookupTurn||stage!==3||!live.isConnected)return;
     const cities=rows.filter(place=>allowedCity(place)&&inStayCountry(place,country)).flatMap(place=>place.type==="country"?M.recommendedCities(place,p).slice(0,6):[place]);
     note.textContent=cities.length?"Choisis une destination.":country?"Aucune ville trouvée dans le pays retenu · "+country.name+".":"Aucun lieu trouvé.";
     for(const place of cities)addCard(place,found);
    }catch{if(turn===lookupTurn&&live.isConnected)note.textContent="Service indisponible. La sélection manuelle reste possible."}
    finally{lookup.disabled=false;}
   });
   q.oninput=()=>{lookupTurn++;found.replaceChildren();note.textContent=""};live.append(lookup,note,found);let searchTimer=null;q.addEventListener("input",()=>{clearTimeout(searchTimer);if(q.value.trim().length>=2)searchTimer=setTimeout(()=>{if(live.isConnected&&stage===3)lookup.click()},1600)});
   if(!candidates.length&&!countryToSearch)cards.append(make("p","Aucune ville suggérée pour cette recherche. Recherche une ville ci-dessous."));
   review.append(cards,live,chosen);
   chosen.hidden=true;
   chosen.append(make("h3",singleStay?"Ville retenue":"Villes retenues"));
   chosen.append(stayStatus);
   if(!singleStay)chosen.append(picks);
   city=input(chosen,singleStay?"Ville du séjour":"Première ville","text","",{maxLength:160,readOnly:true});
   zone=make("input");zone.type="hidden";currency=make("input");currency.type="hidden";
   const selectedDetails=make("div");selectedDetails.className="selected-destination-details";
   chosen.append(zone,currency,selectedDetails);
   const editPreferences=button("Modifier mes préférences",()=>show(2));
   review.append(editPreferences,button("Modifier les destinations et dates",()=>show(1)),durationWarning);
   const nextRoute=button("Continuer · mon itinéraire",()=>{
    try{
     const currentTrip=read(),currentPreferences=readPreferences();
     const first=selectedCity(selected&&{...selected,name:city.value,timezone:zone.value,currency:currency.value});
     const stops=[first,...selection.slice(1)];
     const fit=M.stayModeCheck(stayMode,stops);
     if(!fit.ok)throw Error(fit.message);
     if(severalCountries&&countries.some(c=>!stops.some(x=>inStayCountry(x,c))))throw Error("Choisis une ville dans chaque pays retenu.");
     const legs=stops.slice(1).map((to,index)=>{
      const minutes=routeOptions?.manualMinutes.get(legKey(stops[index],to));
      return minutes===undefined?undefined:{minutes};
     });
     const result=M.itineraryDraft(currentTrip.period,currentPreferences,stops,legs,null,compactRoute);
     if(result.status==="too-many-stops"){
      explainNightLimit(durationWarning,result,currentPreferences,stops.length,()=>nextRoute.click());
      editPreferences.hidden=true;
      durationWarning.focus();
      return;
     }
     checkedAdvice(selection);show(4);drawRoute(first,selection.slice(1));
    }
    catch(e){msg.textContent=e.message}
   });nextRoute.className="primary wizard-next";review.append(endOfProposals,more,nextRoute);
   if(selection.length){select(selection[0]);syncSelection()}
   else if(recommended)changeCity(recommended,true);
   else if(!singleStay&&knownCity?.timezone&&knownCity.currency)changeCity(candidates[0],true);
   else if(!singleStay&&v.destinationMode==="known"&&candidates.length===1&&candidates[0].timezone&&candidates[0].currency)changeCity(candidates[0],true);

  }
  function selectedCity(place){
   const name=place?.name?.trim(),timezone=place?.timezone?.trim(),currency=place?.currency?.trim().toUpperCase();
   if(!name||!timezone||!/^[A-Z]{3}$/.test(currency))throw Error("Choisis une destination et vérifie ses informations locales.");
   try{new Intl.DateTimeFormat("fr-FR",{timeZone:timezone}).format()}catch{throw Error("Fuseau horaire invalide.")}
   return {...place,name,timezone,currency};
  }
  function drawRoute(first,otherStops,direct=false){
   directRoute=direct;
   route.replaceChildren();draft=null;routeFirst=null;adviceGate=null;
   const v=read(),p=readPreferences();
   let stops=[first,...otherStops],drawVersion=0;
   adviceGate=()=>{const fit=M.stayModeCheck(stayMode,stops);if(!fit.ok)throw Error(fit.message);return checkedAdvice(stops)};
   const manualMinutes=routeOptions?.manualMinutes||new Map(),roads=new Map();
   let roadQueue=Promise.resolve(),addSameCity=null,manualOrder=routeOptions?.manualOrder||false;
   let beforeProposal=routeOptions?.beforeProposal||null;
   let budgetExpanded=false;
   const budgetSection=make("section"),estimatePanel=make("section"),budgetEditor=make("div"),allocationPanel=make("section");
   budgetSection.className="panel itinerary-budget-section";
   estimatePanel.className="itinerary-budget";
   budgetEditor.className="itinerary-budget-editor";
   allocationPanel.className="itinerary-budget-allocation";
   budgetEditor.hidden=true;
   const budgetAmount=input(budgetEditor,"Budget total pour tous les voyageurs","number",p.budget===null?"":String(p.budget),{min:"0",max:"1000000000",step:"0.01",placeholder:"Facultatif"});
   const budgetCurrency=input(budgetEditor,"Devise du budget","text",p.budget_currency,{maxLength:3});
   const budgetMessage=make("p");budgetMessage.setAttribute("role","status");
   function openBudgetEditor(){
    budgetEditor.hidden=false;
    budgetAmount.focus({preventScroll:true});
    budgetAmount.scrollIntoView({block:"center"});
   }
   function applyBudget(){
    const updated=readPreferences.setBudget(budgetAmount.value,budgetCurrency.value);
    p.budget=updated.budget;p.budget_currency=updated.budget_currency;
    budgetAmount.value=updated.budget===null?"":String(updated.budget);
    budgetCurrency.value=updated.budget_currency;
   }
   function updateBudget(){
    try{applyBudget();budgetMessage.textContent="";calculate();return true}
    catch(e){budgetMessage.textContent=e.message;openBudgetEditor();return false}
   }
   budgetAmount.onchange=budgetCurrency.onchange=updateBudget;
   budgetEditor.append(budgetMessage);
   budgetSection.append(estimatePanel,budgetEditor,allocationPanel);
   const body=make("div"),preview=make("section"),routeStay=make("p");routeStay.className="stay-mode-status";routeStay.setAttribute("role","status");body.className="route-stages";preview.className="panel itinerary-preview";route.append(make("h3","Ton itinéraire"),make("p",stayMode==="stay"?"Voici le séjour proposé dans la ville retenue.":"Voici les étapes proposées selon tes envies et la durée du voyage. Tu peux modifier cette proposition."),routeStay,body,preview,budgetSection);
   const localDate=new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"UTC"});
   const formatDate=date=>localDate.format(new Date(date+"T12:00:00Z"));
   const geo=make("details"),geoStatus=make("p");
   geo.className="panel";geoStatus.setAttribute("role","status");
   const returnLabel=make("label"),returnFirst=make("input");
   returnFirst.type="checkbox";returnFirst.checked=routeOptions?.returnFirst??(M.flightRoutingPreference(p)==="roundtrip-first");
   returnLabel.append(returnFirst,document.createTextNode(" Revenir dans la première ville avant de rentrer chez moi"));
   const lastLabel=make("label"),lockLast=make("input");
   lockLast.type="checkbox";lockLast.checked=routeOptions?.lockLast||false;
   rememberRoute=()=>{
    selection=stops.slice();
    routeOptions={manualMinutes,manualOrder,returnFirst:returnFirst.checked,lockLast:lockLast.checked,beforeProposal};
   };
   lastLabel.append(lockLast,document.createTextNode(" Garder la dernière étape à sa place quand l’ordre change"));
   function estimatedLegMinutes(from,to){
    const key=legKey(from,to),given=manualMinutes.get(key);
    if(Number.isFinite(given)&&given>0&&given<=2880)return given;
    const km=M.geoDistance(from,to),road=roads.get(key)?.route;
    switch(M.suggestLegTransport(from,to,p,road)){
     case "local":return 20+km*3;
     case "road":return road.minutes;
     case "air":return 150+km/650*60;
     case "rail":return 45+km/95*60;
     default:return 20+km/65*60;
    }
   }
   function optimize(){
    const origin=M.originLocation(p);
    if(stops.length<2){geoStatus.textContent="";return}
    const result=M.optimizeGeoOrder(stops,{returnToFirst:returnFirst.checked,lockLast:lockLast.checked,
     legMinutes:estimatedLegMinutes,origin,accessMinutes:(from,to)=>M.travelFit(from,to,v.period.nights).minutes});
    if(result.status!=="ok"){
     geoStatus.textContent=stops.length>1?"Ordre conservé · certaines coordonnées manquent.":"";
     return;
    }
    stops=result.stops;
    const time=Math.round(result.optimizedMinutes||0);
    geoStatus.textContent="Ordre proposé · "+Math.floor(time/60)+" h "+String(time%60).padStart(2,"0")+" de trajets estimés. Cet ordre minimise le temps de trajet estimé"+(origin?" depuis et jusqu’à "+origin.name:" entre les étapes")+(returnFirst.checked?", retour par "+stops[0].name+" inclus.":".");
   }
   returnFirst.onchange=lockLast.onchange=()=>{
    beforeProposal=null;
    if(!manualOrder)optimize();
    draw();
   };
   const routeSummary=make("summary");
   geo.append(routeSummary,make("p","Si tu décoches le retour par la première ville, tu rentreras directement depuis la dernière étape."),returnLabel,lastLabel);
   const revertRoute=button("Rétablir l’ordre précédent",()=>{
    if(!beforeProposal)return;
    stops=beforeProposal;beforeProposal=null;manualOrder=true;
    geoStatus.textContent="Ordre précédent rétabli.";
    draw();
   });
   const routeTools=make("div");routeTools.append(geoStatus,geo,revertRoute);
   route.insertBefore(routeTools,body);
   if(stayMode!=="stay"){
    const country=stayMode==="same-country"?requestedStayCountry(v)||countryOf(first):null;
    const extra=make("div"),name=input(extra,"Ajouter une étape de ton choix","search","",{maxLength:100,placeholder:"Ville ou quartier"}),suggested=make("div"),locationMsg=make("small");
    locationMsg.setAttribute("role","status");
    let lookupSeq=0,lookupTimer=null;
    function appendStage(place){
     if(!countryOf(place)){locationMsg.textContent="Identifie le pays de cette ville.";return;}
     if(!inStayCountry(place,country)){locationMsg.textContent="Choisis une ville dans le pays retenu · "+country.name+".";return;}
     if(stops.length>=6){locationMsg.textContent="Six étapes maximum.";return}
     stops.push(M.sameCityStage(stops,place));
     beforeProposal=null;
     if(!manualOrder)optimize();
     name.value="";suggested.replaceChildren();locationMsg.textContent="";
     draw();
    }
    function drawOptions(rows,complete=false){
     suggested.replaceChildren();
     const cities=rows.filter(x=>x.type!=="country"&&x.timezone&&x.currency&&inStayCountry(x,country));
     if(country)locationMsg.textContent=complete&&!cities.length?"Aucune ville trouvée dans le pays retenu · "+country.name+".":"";
     for(const x of cities){
      suggested.append(button([x.name,x.country].filter(Boolean).join(" · "),()=>appendStage(x)));
     }
    }
    addSameCity=button("",()=>appendStage(stops[0]));
    extra.append(addSameCity,suggested,locationMsg);
    name.oninput=()=>{
     clearTimeout(lookupTimer);
     const term=name.value.trim(),seq=++lookupSeq;
     drawOptions(M.locationChoices(term));
     if(term.length>=2)lookupTimer=setTimeout(async()=>{
      try{
       const rows=M.locationCandidates(term,M.normalizeLocationResults(await auth.searchLocations(term)));
       if(seq===lookupSeq&&extra.isConnected&&stage===4)drawOptions(rows,true);
      }catch{if(seq===lookupSeq&&extra.isConnected)locationMsg.textContent="Recherche indisponible."}
     },1600);
    };
    route.append(extra);
   }
   const preparation=make("p"),durationWarning=nightWarning();preparation.setAttribute("role","status");
   const back=direct?button("Modifier la destination ou les dates",()=>show(1)):button("Retour · destination",()=>show(3));
   const editPreferences=button("Modifier mes préférences",()=>show(2));
   route.append(preparation,back,editPreferences,durationWarning);
   const nextDesigner=button("Voir mon séjour",()=>{
    try{
     if(!draft||!adviceGate)throw Error("Vérifie ton itinéraire.");
     adviceGate();
     if(!updateBudget())return;
     if(!draft||!designerView)throw Error("Vérifie ton itinéraire.");
     show(5);
     void designerView.hotels.open();
    }catch(e){msg.textContent=e.message}
   });
   nextDesigner.className="primary wizard-next";route.append(nextDesigner);

   function prepareDesigner(returnToFirst){
    const {budget,budget_currency,...preferences}=p;
    const mapped=draft.stops.map((stop,i)=>({...routeMetadata[i],...stop}));
    const signature=JSON.stringify([mapped,preferences]);
    const keyFor=(amount,currency)=>JSON.stringify([signature,amount,currency,returnToFirst,chosenEvent?.date,draft.flight_gateway.calendar]);
    const key=keyFor(budget,budget_currency);
    if(designerView?.key===key)return;
    if(signature!==designerSignature){
     designerChoices=mapped.map(()=>({hotel:null,activities:[]}));
     designerSignature=signature;
    }
    for(const choice of designerChoices){choice.verifiedHotel=null;choice.split=null}
    const view={key,remaining:mapped.length,hotelsBusy:false},turn=version,account=auth.localAccountId();
    designerView=view;
    const guard=()=>designerView===view&&turn===version&&auth.localAccountId()===account
     &&(stage===4||stage===5)&&designer.isConnected;
    const profile={...p,stay_mode:stayMode,assignDesignerDates:true,autoDesigner:true,requireLiveHotels:true,
     hotelProviderMode:hotelSession.mode,returnToFirst,itinerary_draft:draft,selected_event:chosenEvent};
    view.suggestions=()=>M.designerDrafts(mapped,designerChoices,profile);
    const setDates=designerPanel(designer,mapped,profile,guard,designerChoices,remaining=>{
     view.remaining=remaining;
     preparation.classList.toggle("ev-loading",remaining>0);preparation.textContent=remaining?"Évasion prépare les activités…":"Recherche d’activités terminée.";
     if(designerView===view)updateCreation();
     view.hotels?.activitiesChanged();
    });
    view.hotels=wizardHotels(designer,mapped,profile,v.period,draft,chosenEvent||p.event_wish,hotelSession,guard,{
     activitiesForStage:index=>designerChoices[index].activities,
     documentedForStage:index=>designerChoices[index].hotel,
     onDocumented(index,hotel){designerChoices[index].hotel=hotel;setDates.refreshSummary()},
     onSplit(i,rows){designerChoices[i].split=rows;setDates.refreshSummary()},
     onVerifiedHotels(hotels){
      if(designerChoices.every((choice,index)=>choice.verifiedHotel===(hotels[index]||null)))return;
      designerChoices.forEach((choice,index)=>{choice.verifiedHotel=hotels[index]||null});
      setDates.refreshSummary();
     },
     onDates:setDates,
     onBusy(pending){
      view.hotelsBusy=pending;
      if(designerView===view)updateCreation();
     },
     onClearExpiryWarning(){
      if(msg.textContent===expiredHotelVerification)msg.textContent="";
     }
    });
    const budgetReview=make("details"),budgetNotice=make("p");
    budgetReview.className="panel designer-budget-editor";
    budgetReview.append(make("summary","Modifier mon budget"));
    const amount=input(budgetReview,"Budget total pour tous les voyageurs ("+p.budget_currency+")","number",
     p.budget===null?"":String(p.budget),{min:"0",max:"1000000000",step:"0.01",placeholder:"Facultatif"});
    budgetNotice.setAttribute("role","status");
    const saveBudget=button("Enregistrer le budget",()=>{
     if(!guard())return;
     try{
      const updated=readPreferences.setBudget(amount.value,p.budget_currency);
      p.budget=profile.budget=updated.budget;
      amount.value=budgetAmount.value=p.budget===null?"":String(p.budget);
      view.key=keyFor(p.budget,p.budget_currency);
      setDates.refreshBudget();
      view.hotels.updateBudget();
      budgetNotice.textContent="Budget mis à jour. Tes choix d’hôtels et d’activités sont conservés.";
     }catch(error){budgetNotice.textContent=error.message}
    });
    amount.onkeydown=event=>{
     if(event.key==="Enter"){event.preventDefault();saveBudget.click()}
    };
    budgetReview.append(saveBudget,budgetNotice);
    designer.insertBefore(budgetReview,designer.querySelector(".designer-budget"));
    const jump=make("nav");jump.className="stay-jumps";jump.setAttribute("aria-label","Accès rapide au séjour");
    for(const [text,selector] of [["Hôtels",".wizard-verified-hotels"],["Planning",".designer-programme"],["Activités",".designer-stage"]]){
     jump.append(button(text,()=>{
      const dest=designer.querySelector(selector);if(!dest)return;
      const parent=dest.closest("details");if(parent)parent.open=true;
      dest.scrollIntoView({block:"start"});
     }));
    }
    designer.prepend(jump);
    designer.append(button("Retour · modifier l’itinéraire",()=>{show(4);draw()}));
   }
   function calculate(){
    preview.replaceChildren();
    budgetSection.hidden=true;
    durationWarning.hidden=true;editPreferences.hidden=false;draft=null;
    try{
     const fit=M.stayModeCheck(stayMode,stops);
     routeStay.textContent=fit.label+" · "+fit.cities+" ville(s) · "+fit.countries+" pays";
     if(!fit.ok){designerView=null;nextDesigner.disabled=true;const warning=make("p",fit.message);warning.setAttribute("role","alert");preview.append(warning);return;}
     const first=stops[0],legs=stops.slice(1).map((to,index)=>plannedLeg(stops[index],to));
     const event=chosenEvent?{date:chosenEvent.date,city:chosenEvent.city}:p.event_wish?{date:p.event_wish.date,city:null}:null;
     const singleCity=new Set(stops.map(x=>M.cityIdentity(x.name)+"|"+(x.countryCode||x.country||""))).size===1;
     const returnToFirst=singleCity||returnFirst.checked;
     const gateway=M.flightGatewayPlan(stops,p,returnToFirst);
     const endCity=returnToFirst?first:stops.at(-1),origin=M.originLocation(p);
     const estimated=M.estimateTripCalendar(v.period,{origin,arrival:first,departure:endCity});

     if(estimated?.status==="too-short"){
      preview.append(make("p","Les trajets estimés ne laissent aucune nuit sur place. Vérifie les dates des trajets ou allonge la période."));
      nextDesigner.disabled=true;return;
     }
     let calendar=estimated;
     const nights=calendar?.nights??v.period.nights;
     const lodgingPeriod=calendar&&nights>0?M.period(calendar.estimated&&v.period.mode==="flex"?"flex":"exact",calendar.start,calendar.end):v.period;
     const result=nights>0?M.itineraryDraft(lodgingPeriod,p,stops,legs,event,compactRoute):null;
     if(calendar?.estimated&&result?.start&&calendar.start!==result.start){
      calendar=M.shiftTripCalendar(calendar,M.days(calendar.start,result.start));
     }
     const note=make("p",calendar
      ?"Hébergement du "+formatDate(calendar.start)+" au "+formatDate(calendar.end)+"."+(calendar.estimated?" Dates et durées estimées, à vérifier selon tes trajets.":"")
      :"Nuits d’hôtel provisoires. Vérifie tes horaires dans l’accueil du voyage après sa création.");
     preview.append(make("h3","Nuits d’hôtel à prévoir · "+nights),note);
     if(calendar)gateway.calendar=calendar;
     if(nights===0){
      preview.append(make("p","Ces dates ne laissent aucune nuit à réserver. Le créateur a besoin d’au moins une nuit sur place."),
       button("Modifier la durée du voyage",()=>openTripControl(1,read.durationControl)));
      nextDesigner.disabled=true;return;
     }
     if(result.status==="too-many-stops"){
      explainNightLimit(durationWarning,result,p,stops.length,calculate);
      editPreferences.hidden=true;nextDesigner.disabled=true;
      return;
     }
     geo.hidden=singleCity;draft={...result,flight_gateway:gateway};routeFirst=first;routeMetadata=stops.map(x=>({name:x.name,timezone:x.timezone||"",currency:x.currency||"",...(Number.isFinite(x.latitude)&&Number.isFinite(x.longitude)&&Math.abs(x.latitude)<=90&&Math.abs(x.latitude)<=180?{latitude:x.latitude,longitude:x.longitude}:{}),...(/^[A-Z]{2}$/.test(x.countryCode||"")?{countryCode:x.countryCode}:{})}));nextDesigner.disabled=false;const timeline=make("div");timeline.className="route-timeline";for(const [index,x] of result.stops.entries()){const item=make("div");item.className="route-node";const count=make("span",String(index+1));count.className="route-number";const detail=make("div");detail.append(make("strong",x.name),make("p",x.arrival?x.arrival+" → "+x.departure+" · dates proposées":"Dates à définir"));if(x.matched.length)detail.append(make("small","Envies correspondantes · "+x.matched.map(t=>M.interestLabels[t]).filter(Boolean).join(", ")));else detail.append(make("small","Intérêts du lieu à préciser."));const duration=make("span",x.nights+" nuit"+(x.nights>1?"s":""));duration.className="night-count";item.append(count,detail,duration);timeline.append(item)}preview.append(timeline);for(const t of result.transfers)preview.append(make("p",t.from+" → "+t.to+" : "+(t.minutes===null?"trajet à rechercher":t.source==="openrouteservice"?t.minutes+" min · "+t.distanceKm+" km · estimation routière":t.minutes+" min indicatives")));
 const unsupportedBudgetCurrency=p.budget_currency!==M.planningBudgetCurrency;
 const budgetRoute={stops:stops.map((place,index)=>({...place,countryCode:place.countryCode||M.advisoryCountry(place),nights:result.stops[index].nights})),returnToFirst};
 const envelope=M.planningBudget({period:{nights},knownLocation:first,destination:first.name},p,budgetRoute);
 const estimatedMoney=new Intl.NumberFormat("fr-FR",{style:"currency",currency:p.budget_currency,maximumFractionDigits:0});
 const range=({low,high})=>estimatedMoney.format(low)+" – "+estimatedMoney.format(high);
 const changeAmount=button("Modifier le montant",openBudgetEditor);
 estimatePanel.replaceChildren(make("h3","Budget estimé"));
 if(envelope){
  estimatePanel.append(make("strong",estimatedMoney.format(envelope.suggested)),make("p",range(envelope)+" pour "+envelope.travelers+" voyageurs, "+envelope.nights+" nuit(s) d’hôtel et "+envelope.rooms+" chambre(s) estimée(s)."));
  if(envelope.fit==="below")estimatePanel.append(make("p","Budget insuffisant selon cette estimation. Il manque au moins "+estimatedMoney.format(envelope.low-p.budget)+"."));
  const lines=make("div");lines.className="itinerary-budget-lines";
  const [outbound,inbound]=envelope.gatewayTransport;
  if(singleCity){
   const title=outbound.mode==="air"&&inbound.mode==="air"?"Vol aller-retour":"Transport aller-retour";
   lines.append(make("p",title+" · "+outbound.from+" ↔ "+outbound.to+" · "+range(envelope.costs[0])));
  }else{
   for(const [leg,direction] of [[outbound,"aller"],[inbound,"retour"]]){
    const title=(leg.mode==="air"?"Vol ":"Transport ")+direction;
    lines.append(make("p",title+" · "+leg.from+" → "+leg.to+" · "+range(leg)));
   }
  }
  for(const leg of envelope.transferLegs)lines.append(make("p","Transfert · "+leg.from+" → "+leg.to+" · "+range(leg)));
  const labels={hotel:"Hébergement",daily:"Repas, déplacements et activités",transfers:"Transferts entre étapes",reserve:"Marge pour imprévus"};
  for(const cost of envelope.costs.slice(1))if(cost.id!=="transfers")lines.append(make("p",labels[cost.id]+" · "+range(cost)));
  const breakdown=make("details");
 breakdown.open=budgetExpanded;
 breakdown.ontoggle=()=>{if(breakdown.isConnected)budgetExpanded=breakdown.open};
 for(const row of lines.children){
  const text=row.textContent,cut=text.lastIndexOf(" · ");
  if(cut>0)row.replaceChildren(make("span",text.slice(0,cut)),make("b",text.slice(cut+3)));
 }
 breakdown.append(make("summary","Détail du budget"),lines);
 estimatePanel.append(breakdown);
  const keepAmount=button("Garder ce budget",()=>{
   budgetAmount.value=String(envelope.suggested);
   if(updateBudget())estimatePanel.querySelector(".itinerary-budget-kept")?.focus({preventScroll:true});
  });
  keepAmount.disabled=p.budget===envelope.suggested;
  estimatePanel.append(keepAmount);
 }else if(unsupportedBudgetCurrency){
  estimatePanel.append(make("small","Fourchette indicative indisponible en "+p.budget_currency+". Elle est calculée en "+M.planningBudgetCurrency+"."));
 }else if(!M.originLocation(p)){
  estimatePanel.append(make("p","Précise ta ville de départ pour estimer les trajets aller et retour."),
   button("Préciser le départ",()=>openTripControl(2,readPreferences.originControl)));
 }else{
  estimatePanel.append(make("p","Vérifie les lieux de chaque étape pour calculer l’estimation complète."));
 }
 estimatePanel.append(changeAmount);
 if(p.budget!==null){
  const money=new Intl.NumberFormat("fr-FR",{style:"currency",currency:p.budget_currency,maximumFractionDigits:2});
  const kept=make("p","Budget retenu · "+money.format(p.budget),"itinerary-budget-kept");
  kept.setAttribute("role","status");kept.tabIndex=-1;estimatePanel.append(kept);
 }
 const allocationStages=result.stops.map((stop,index)=>({...stops[index],nights:stop.nights}));
 const allocation=M.designerBudget(allocationStages,p,returnToFirst);
 allocationPanel.replaceChildren();
 allocationPanel.append(make("h3","Répartition proposée du budget"));
 if(allocation){
  const money=n=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:allocation.currency,maximumFractionDigits:0}).format(n);
  allocationPanel.append(make("p",(allocation.specified?"Budget indiqué":"Budget indicatif proposé")+" · "+money(allocation.total)),
   make("p","Transports, transferts et imprévus · "+money(allocation.fixed)),
   make("p","Disponible pour les étapes · "+money(allocation.available)));
  for(const item of allocation.rows){
   const stage=make("details");
   stage.className="itinerary-budget-stage";
   stage.append(make("summary",item.name+" · "+item.nights+" nuit(s) · "+money(item.total)),
    make("p","Hébergement · "+money(item.hotel)),
    make("p","Activités · "+money(item.activities)),
    make("p","Repas et déplacements locaux · "+money(item.mealsAndLocal)));
   allocationPanel.append(stage);
  }
  if(allocation.fit==="below")allocationPanel.append(make("p","Le budget est inférieur à la fourchette indicative minimale. Modifie tes préférences ou vérifie les tarifs."));

 }else{
  if(typeof p.budget==="number"&&Number.isFinite(p.budget)&&p.budget>0)allocationPanel.append(make("p","Budget indiqué · "+new Intl.NumberFormat("fr-FR",{style:"currency",currency:p.budget_currency}).format(p.budget)));
  allocationPanel.append(make("p",unsupportedBudgetCurrency
   ?"Répartition indisponible pour cette devise."
   :"Répartition indisponible. Vérifie le point de départ et les étapes."));
 }
 budgetSection.hidden=false;
 if(gateway.returnTransfer){
  const transfer=make("section"),out=make("p"),last=stops.at(-1);
  out.className="route-transport-status";out.setAttribute("role","status");
  transfer.append(make("strong","Retour · "+last.name+" → "+first.name),out);
  if(calendar)transfer.append(make("small","Le nombre total de nuits est ajusté. La répartition de la dernière nuit reste provisoire tant que ce transfert n’est pas daté."));
  preview.append(transfer);
  const entry=M.geoPoint(last)&&M.geoPoint(first)?lookupRoad(last,first):null;
  showTransportSuggestion(out,last,first,entry);
  if(entry?.pending)entry.done.then(()=>{
   if(out.isConnected)showTransportSuggestion(out,last,first,entry);
  });
 }
 for(const warning of result.warnings)preview.append(make("p",warning));
 prepareDesigner(returnToFirst);
 }catch(e){preview.append(make("p",e.message));nextDesigner.disabled=true}}
   function plannedLeg(from,to){
    const key=legKey(from,to);
    if(manualMinutes.has(key))return {minutes:manualMinutes.get(key)};
    const road=roads.get(key)?.route;
    return road&&M.suggestLegTransport(from,to,p,road)==="road"?road:undefined;
   }
   function lookupRoad(from,to){
    const key=legKey(from,to);
    if(roads.has(key))return roads.get(key);
    const entry={pending:true,route:null};
    const point=city=>({latitude:city.latitude,longitude:city.longitude});
    const a=point(from),b=point(to);
    roads.set(key,entry);
    entry.done=roadQueue.then(async()=>{
     try{
      const current=stops.slice(1).some((city,i)=>legKey(stops[i],city)===key)
       ||(returnFirst.checked&&draft?.flight_gateway?.returnTransfer&&legKey(stops.at(-1),stops[0])===key);
      if((stage!==4&&stage!==5)||!body.isConnected||!current||!auth.connected()){
       roads.delete(key);
       return;
      }
      entry.route=M.normalizeRoadRoute(await auth.roadRoute(a,b),a,b);
     }catch{}finally{entry.pending=false}
    });
    roadQueue=entry.done;
    return entry;
   }
   function showTransportSuggestion(out,from,to,entry){
    if(entry?.pending){
     out.textContent="Calcul du trajet en arrière-plan…";
     return;
    }
    const road=entry?.route,mode=M.suggestLegTransport(from,to,p,road);
    const labels={
     local:"Transports locaux suggérés.",
     road:"Voiture suggérée.",
     rail:"Train suggéré · autocar en alternative.",
     air:"Vol suggéré · train longue distance en alternative.",
     compare:"Transport non déterminé pour cette liaison."
    };
    out.replaceChildren(make("strong",labels[mode]||"Coordonnées des villes insuffisantes pour proposer un trajet."));
    if(mode==="local"||!mode)return;
    const distance=Math.round(M.geoDistance(from,to));
    const details=road?road.distanceKm+" km et "+road.minutes+" min en voiture selon openrouteservice."
     :distance+" km à vol d’oiseau.";
    out.append(make("small",details+" Horaires, prix et disponibilités non vérifiés."));
   }
   function moveStop(from,to,focus){
    if(from===to||to<0||to>=stops.length)return;
    const [city]=stops.splice(from,1);
    stops.splice(to,0,city);
    beforeProposal=null;
    manualOrder=true;geoStatus.textContent="Ordre personnalisé.";
    draw();
    msg.textContent=city.name+" en position "+(to+1)+" sur "+stops.length+".";
    if(focus){
     const row=body.querySelector('[data-route-index="'+to+'"]');
      row?.querySelector(".route-stage-grip")?.focus({preventScroll:true});
    }
   }
   function bindStageDrag(grip,index){
    let drag=null,target=null,frame=0;
    function setTarget(row){
     if(row===target)return;
     target?.classList.remove("route-drop-target");
     target=row;
     target?.classList.add("route-drop-target");
    }
    function rowAt(x,y){
     const row=document.elementFromPoint(x,y)?.closest("[data-route-index]");
     return row&&body.contains(row)?row:null;
    }
    function scrollWhileDragging(){
     if(!drag?.moved||!grip.isConnected||stage!==4)return;
     if(drag.y<75)window.scrollBy(0,-12);
     else if(drag.y>window.innerHeight-90)window.scrollBy(0,12);
     setTarget(rowAt(drag.x,drag.y));
     frame=requestAnimationFrame(scrollWhileDragging);
    }
    function clear(){
     cancelAnimationFrame(frame);frame=0;drag=null;setTarget(null);
    }
    grip.addEventListener("pointerdown",event=>{
     if(!event.isPrimary||event.button!==0)return;
     event.preventDefault();
     drag={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
     grip.setPointerCapture(event.pointerId);
    });
    grip.addEventListener("pointermove",event=>{
     if(event.pointerId!==drag?.id)return;
     if(!drag.moved&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<6)return;
     drag.x=event.clientX;drag.y=event.clientY;drag.moved=true;
     if(!frame)scrollWhileDragging();
    });
    grip.addEventListener("pointerup",event=>{
     if(event.pointerId!==drag?.id)return;
     const row=drag.moved?rowAt(event.clientX,event.clientY):null;
     clear();
     if(row)moveStop(index,Number(row.dataset.routeIndex));
    });
    grip.addEventListener("pointercancel",clear);
    grip.addEventListener("lostpointercapture",clear);
   }
   function draw(){
    routeSummary.textContent="Retour chez toi depuis "+(returnFirst.checked?stops[0]:stops.at(-1)).name+" · Modifier";
    revertRoute.hidden=!beforeProposal;
    const turn=++drawVersion;
    body.replaceChildren();
    if(addSameCity)addSameCity.textContent="Ajouter une autre étape dans "+stops[0].name;
    geo.hidden=stops.length<2;
    if(stops.length>1)body.append(make("p","Glisse les trois traits à droite pour modifier l’ordre des étapes.","muted"));
    stops.forEach((city,index)=>{
     const row=make("section");
     row.className="panel";
     row.dataset.routeIndex=String(index);
     const title=make("strong",(index+1)+". "+city.name+(city.country?" · "+city.country:""));
     const current=()=>turn===drawVersion&&stage===4&&row.isConnected;
     if(stops.length>1){
       const heading=make("div"),grip=make("button");
       heading.className="route-stage-heading";
       grip.type="button";grip.className="route-stage-grip";
       grip.setAttribute("aria-label","Déplacer "+city.name+" avec les flèches haut et bas");
       grip.setAttribute("aria-keyshortcuts","ArrowUp ArrowDown");
       grip.append(glyph("menu"));heading.append(title,grip);
       grip.onkeydown=event=>{
        if(event.key!=="ArrowUp"&&event.key!=="ArrowDown")return;
        event.preventDefault();
        moveStop(index,index+(event.key==="ArrowUp"?-1:1),true);
       };
       bindStageDrag(grip,index);
       row.append(heading);
     }else row.append(title);
     if(!M.geoPoint(city)){
      const note=make("p","Lieu à identifier pour optimiser le trajet"),options=make("div");
      const identify=button("Identifier la ville",async()=>{
       identify.disabled=true;options.replaceChildren();note.textContent="Recherche géographique…";
       try{
        const locations=M.normalizeLocationResults(await auth.searchLocations(M.cityBase(city.name)));
        if(!current())return;
        const matches=locations.filter(place=>M.searchText(place.name)===M.searchText(M.cityBase(city.name))&&(!city.country||M.searchText(place.country)===M.searchText(city.country)));
        note.textContent=matches.length?"Choisis le lieu correspondant.":"Aucun lieu exact identifié. Les durées restent inconnues.";
        for(const place of matches)options.append(button([place.name,place.region,place.country].filter(Boolean).join(" · "),()=>{
         Object.assign(city,place,{name:city.name,geoSource:place.source});
         draw();
        }));
       }catch{if(current())note.textContent="Recherche géographique indisponible."}finally{identify.disabled=false}
      });
      row.append(note,options);
      setTimeout(()=>{if(current())identify.click()},index*1800);
     }
     if(index>0){
      const from=stops[index-1],key=legKey(from,city);
      row.append(button("Retirer",()=>{stops.splice(index,1);beforeProposal=null;draw()}));
      const duration=input(row,"Trajet depuis "+from.name+" (minutes, facultatif)","number",String(manualMinutes.get(key)??""),{min:"1",max:"2880",step:"1"});
      duration.oninput=()=>{
       if(duration.value==="")manualMinutes.delete(key);
       else manualMinutes.set(key,Number(duration.value));
       calculate();
      };
      const out=make("p");out.className="route-transport-status";out.setAttribute("role","status");
      const canRoute=M.geoPoint(from)&&M.geoPoint(city)&&M.suggestLegTransport(from,city,p)!=="local";
      const entry=canRoute?lookupRoad(from,city):null;
      showTransportSuggestion(out,from,city,entry);
      if(entry?.pending)entry.done.then(()=>{
       if(!current())return;
       showTransportSuggestion(out,from,city,entry);
       calculate();
      });
      row.append(out);
     }
     const reviewed=selection.some(place=>M.cityIdentity(place.name)===M.cityIdentity(city.name)&&M.advisoryCountry(place)===M.advisoryCountry(city));
     if(!reviewed){
      const notice=make("div");notice.className="destination-advice";notice.setAttribute("aria-live","polite");
      row.append(notice);showAdvice(city,notice);
     }
     body.append(row);
    });
    calculate();
   }
   if(manualOrder)geoStatus.textContent="Ordre personnalisé.";
   else{
    const original=stops.slice();
    optimize();
    if(stops.some((stop,i)=>stop!==original[i]))beforeProposal=original;
   }
   draw();
  }
  show(1);
  f.onsubmit=async e=>{e.preventDefault();if(submitting||stage!==5)return;
    if(!auth.connected())return creationError("Connexion interrompue. Vérifie ta session avant de créer le voyage.");
    if((designerView?.remaining>0&&e.submitter!==saveNow&&!attempt)||designerView?.hotelsBusy)return creationError("Recherche en cours. Attends la fin des recherches avant de créer le voyage.");
    let payload;try{
    if(attempt)payload=attempt;else{if(!draft||!adviceGate)throw Error("Vérifie le brouillon d’itinéraire.");const travelAdvice=adviceGate();const v=read(),calendar=draft.flight_gateway.calendar;
    const p=calendar&&!calendar.estimated?M.period("exact",calendar.outbound.departure.day,calendar.inbound.arrival.day):v.period;
    const profile=readPreferences();const destination=routeFirst?.name?.trim(),tz=routeFirst?.timezone?.trim(),destinationCurrency=routeFirst?.currency?.trim().toUpperCase();
    if(!destination||!tz||!/^[A-Z]{3}$/.test(destinationCurrency||""))throw Error("Choisis une destination et vérifie ses informations locales.");
    try{new Intl.DateTimeFormat("fr-FR",{timeZone:tz}).format()}catch{throw Error("Fuseau horaire invalide.")}
    const hotelPlan=designerView.hotels.submission();
    const accepted=hotelPlan.offset?{...draft,flight_gateway:{...draft.flight_gateway,...(calendar?{calendar:M.shiftTripCalendar(calendar,hotelPlan.offset)}:{})},start:M.shift(draft.start,hotelPlan.offset),end:M.shift(draft.end,hotelPlan.offset),
     stops:draft.stops.map(stop=>({...stop,arrival:M.shift(stop.arrival,hotelPlan.offset),departure:M.shift(stop.departure,hotelPlan.offset)}))}:draft;
    const ids=accepted.stops.map(()=>crypto.randomUUID()),materialized=M.materializeDraft(accepted,routeMetadata,ids);payload={p_trip:{p_id:crypto.randomUUID(),p_destination_id:ids[0],p_title:v.title||M.journeyTitle(routeMetadata),p_destination:destination,p_timezone:tz,p_currency:destinationCurrency,p_mode:p.mode,p_start:p.mode==="month"?null:p.start,p_end:p.mode==="month"?null:p.end,p_month_from:p.mode==="month"?p.monthFrom+"-01":null,p_month_to:p.mode==="month"?p.monthTo+"-01":null,p_nights:p.mode==="month"?p.nights:null},p_preferences:{...profile,geographic_stops:draft.stops.map((x,i)=>({name:x.name,id:ids[i],country:x.country,timezone:routeMetadata[i].timezone,currency:routeMetadata[i].currency,...(M.exactCity({name:x.name,timezone:routeMetadata[i].timezone,currency:routeMetadata[i].currency})||{}),...(Number.isFinite(routeMetadata[i].latitude)&&Number.isFinite(routeMetadata[i].longitude)?{latitude:routeMetadata[i].latitude,longitude:routeMetadata[i].longitude}:{}),...(routeMetadata[i].countryCode?{countryCode:routeMetadata[i].countryCode}:{})})),destination_mode:v.destinationMode,stay_mode:stayMode,...(stayMode==="same-country"?{stay_country:M.advisoryCountry(routeFirst)}:{}),requested_destinations:v.requestedDestinations,itinerary_draft:materialized,travel_advice:travelAdvice,...(chosenEvent?{selected_event:chosenEvent}:{}),...(routeFirst.source?{selected_location:{id:routeFirst.id,name:routeFirst.name,country:routeFirst.country,region:routeFirst.region,country_code:routeFirst.countryCode,latitude:routeFirst.latitude,longitude:routeFirst.longitude,timezone:routeFirst.timezone,currency:routeFirst.currency,source:routeFirst.source,observed_at:routeFirst.observedAt}}:{})}};const items=designerView.suggestions().filter(d=>d.kind!=="hotel"||!hotelPlan.stays[d.stageIndex]).map(d=>({p_id:d.id,p_trip:payload.p_trip.p_id,p_destination:ids[d.stageIndex],p_kind:d.kind,p_title:d.title,p_day:d.day,p_end_day:d.endDay,p_time:null,p_confirmed:false,p_url:d.sourceUrl,p_notes:d.notes,p_expense:null}));
    for(const [i,segments] of hotelPlan.stays.entries())if(segments){
     for(const [j,h] of segments.entries())items.push({
      p_id:crypto.randomUUID(),p_trip:payload.p_trip.p_id,p_destination:ids[i],p_kind:"hotel",
      p_title:h.name,p_day:h.arrival,p_end_day:h.departure,p_time:null,p_confirmed:false,p_url:hotelSession.hotelSources?.get(JSON.stringify([i,h.name]))||null,p_expense:null,
      p_notes:"Hôtel "+(j+1)+"/"+segments.length+" · "+h.nights+" nuit(s). Tarif et disponibilité à vérifier pour ces dates. Aucune réservation."
     });
    }
    for(const [i,hotel] of hotelPlan.hotels.entries())if(hotel){
     items.push({p_id:crypto.randomUUID(),p_trip:payload.p_trip.p_id,p_destination:ids[i],p_kind:"hotel",
      p_title:hotel.name,p_day:accepted.stops[i].arrival,p_end_day:accepted.stops[i].departure,
      p_time:null,p_confirmed:false,p_url:null,p_expense:null,
      p_notes:(hotelPlan.mode==="sandbox"?"TEST SANDBOX — tarif simulé, non réservable. ":"Offre LiteAPI. ")+"Consultée le "+new Date(hotelPlan.verifiedAt).toISOString()+" · "+hotel.amount+" "+hotelPlan.currency+" pour le séjour. Réservation non effectuée."});
    }
    items.push(...M.transportDrafts(payload,items,()=>crypto.randomUUID()));
    writeDesignerPending(payload.p_trip.p_id,items);attempt=payload}
   }catch(err){creationError(err.message);return}
   submitting=true;busy=true;fields.disabled=true;updateCreation();cancel.disabled=true;
   msg.classList.add("trip-saving");msg.dataset.motion="05";msg.textContent="Création de ton voyage…";
   try{await auth.createItineraryTrip(payload);
    let storageMessage="";
    try{
     const pictures=[];
     for(const item of readDesignerPending(payload.p_trip.p_id)){
      if(item.p_kind!=="hotel")continue;
      const stage=item.p_destination;
      const index=payload.p_preferences.itinerary_draft.stops.findIndex(stop=>stop.id===stage);
      const urls=hotelSession.pictures?.get(JSON.stringify([index,item.p_title]));
      const candidates=Array.from(urls||[]).map(M.hotelProviderPhoto).filter(Boolean).slice(0,8);
      const offer=hotelSession.offerDetails?.get(JSON.stringify([index,item.p_title]));
      if(candidates.length||offer)pictures.push({stage,event:item.p_id,title:item.p_title,urls:candidates,...offer});
     }
     if(pictures.length)localStorage.setItem(hotelPicturesKey(payload.p_trip.p_id),JSON.stringify(pictures));
    }catch{storageMessage="Voyage créé. Photos des hôtels non enregistrées sur cet appareil."}
    const savedChoices=designerView.hotels.savedChoices();
    if(savedChoices.length)try{localStorage.setItem(hotelChoicesKey(payload.p_trip.p_id),JSON.stringify(savedChoices))}catch{storageMessage="Voyage créé. Sélection d’hôtels non enregistrée sur cet appareil."}
    rememberTravelHabits(payload.p_preferences);const r=payload.p_trip,items=readDesignerPending(r.p_id);if(items.length){msg.textContent="Voyage créé · intégration de tes choix…";try{await applyDesignerPending({id:r.p_id},items)}catch{}}openTrip({id:r.p_id,title:r.p_title,destination:r.p_destination,start_date:r.p_start,end_date:r.p_end,date_mode:r.p_mode,window_start:r.p_month_from,window_end:r.p_month_to,preferred_nights:r.p_nights,currency:r.p_currency,timezone:r.p_timezone,archived:false});if(storageMessage)status(onlinePanel,storageMessage)}catch(err){creationError((err.message||"Échec de connexion.")+" Réessaie avec les mêmes données ou reviens à la liste pour vérifier si le voyage existe.");submit.textContent="Réessayer";if(err.status===400||err.status===403){attempt=null;fields.disabled=false;submit.textContent="Créer ce voyage"}}finally{msg.classList.remove("trip-saving");delete msg.dataset.motion;submitting=false;busy=false;updateCreation();cancel.disabled=false}
  };
 }
 function writeForm(title,back){
  LabVaultUI.lockActive();hideTripNav();++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1",title));const f=make("form"),fields=make("fieldset");fields.className="cloud-fields";f.append(fields);onlinePanel.append(f);const submit=make("button","Enregistrer"),cancel=button("Annuler",back);submit.type="submit";submit.className="primary";f.append(submit,cancel);const msg=status(f,"");
  function run(fn){f.onsubmit=async e=>{e.preventDefault();if(busy||!auth.connected())return;busy=true;fields.disabled=true;submit.disabled=true;cancel.disabled=true;
   msg.classList.add("trip-saving");msg.dataset.motion="05";msg.textContent="Création de ton voyage…";try{await fn()}catch(err){msg.textContent=err.message||"Enregistrement impossible.";if(err.conflict)submit.hidden=true}finally{busy=false;fields.disabled=false;submit.disabled=false;cancel.disabled=false}}}
  return {fields,msg,run}
 }
 function showAddDestination(row){
  const f=writeForm("Ajouter une étape",()=>showTripHome(row)),name=input(f.fields,"Ville ou étape","text","",{required:true,maxLength:160}),tz=input(f.fields,"Fuseau horaire","text",row.timezone,{required:true,maxLength:100}),currency=input(f.fields,"Devise","text",row.currency,{required:true,maxLength:3});
  const id=crypto.randomUUID();let pending=null;const note=make("small");f.fields.append(note);auth.destinations(row.id).then(stages=>{if(!f.fields.isConnected)return;for(const d of stages){if(!M.cityBase(d.name))continue;f.fields.append(button("Autre étape à "+M.cityBase(d.name),()=>{name.value=M.cityBase(d.name);tz.value=d.timezone;currency.value=d.currency;note.textContent="Nouvelle étape indépendante dans la même ville."}))}}).catch(()=>{});
  f.run(async()=>{const base=name.value.trim();if(!base)throw Error("Indique la ville.");const v=pending||{p_id:id,p_trip:row.id,p_name:M.sameCityStage(await auth.destinations(row.id),{name:base}).name,p_timezone:tz.value.trim(),p_currency:currency.value.trim().toUpperCase()};
   if(!v.p_name||!/^[A-Z]{3}$/.test(v.p_currency))throw Error("Vérifie la destination et la devise.");try{new Intl.DateTimeFormat("fr-FR",{timeZone:v.p_timezone}).format()}catch{throw Error("Fuseau horaire invalide.")}
   if(pending&&(M.cityIdentity(pending.p_name)!==M.cityIdentity(base)||pending.p_timezone!==tz.value.trim()||pending.p_currency!==currency.value.trim().toUpperCase()))throw Error("Une tentative a déjà été envoyée. Reviens au budget pour vérifier avant de changer les données.");pending=v;
   await auth.addDestination(v);showTripHome(row,"Destination ajoutée. Budget généré.")});
 }
 // Budget filters and expanded rows are scoped to the active trip.
 function budgetView(row){
  if(!budgetViews.has(row.id))budgetViews.set(row.id,{query:"",destination:"",category:"",currency:"",payment:"",link:"",
   groups:new Map(),opened:new Set(),focus:null,filtersOpen:false});
  return budgetViews.get(row.id);
 }
 async function showBudget(row,message){
  const turn=++version,view=budgetView(row);
  onlinePanel.replaceChildren();tripHeader(row,"Budget");
  const header=make("div"),add=button("+ Dépense",()=>showAddExpense(row));
  header.className="budget-header";add.className="primary";
  const convert=button("Convertir",()=>LabConverter.open());
  convert.className="budget-convert";
  header.append(onlinePanel.lastElementChild,convert,add);onlinePanel.append(header);
  const list=make("div");onlinePanel.append(list);
  if(message)status(list,message);
  const content=make("div");list.append(content);content.textContent="Chargement…";
  try{
   const [rows,dests]=await Promise.all([auth.tripBudget(row.id),auth.destinations(row.id)]);
   if(turn!==version||!auth.connected())return;
   content.replaceChildren();
   const numbers=new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2});
   const number=cents=>numbers.format(cents/100),money=(cents,currency)=>number(cents)+" "+currency;
   const categories=[
    ["hotel","Hôtels","hotel"],["transport","Transports","pin"],["activity","Activités","star"],["other","Autres dépenses","wallet"]
   ];
   const names=new Map(categories.map(([id,label])=>[id,label]));
   const destinations=new Map(dests.map(d=>[d.id,d.name]));
   destinations.set(null,"Dépenses générales");
   const expenseCount=n=>n+" dépense"+(n===1?"":"s");
   const paymentLabels={paid:"Payé",due:"À régler",partial:"Partiellement payé",unknown:"Paiement à vérifier",missing:"Montant à renseigner"};
   const lines=[["paid","Déjà payé"],["due","Reste à payer confirmé"],["unknown","Paiement à vérifier"]];
   function totalCard(parent,{totals,missing},title,recorded=false){
    const card=make("section");card.className="panel budget-card budget-summary-new";
    if(recorded)card.classList.add("budget-recorded");
    card.append(make("h3",title));
    if(!totals.length)card.append(make("p","Aucun montant renseigné."));
    for(const v of totals){
     const block=make("div"),amounts=make("div"),bar=make("div");
     block.className="budget-currency-block";block.dataset.currency=v.currency;
     block.append(make("small",(recorded?"TOTAL ENREGISTRÉ":"SOUS-TOTAL")+" · "+v.currency),make("strong",money(v.total,v.currency)));
     amounts.className="budget-summary-lines";bar.className="budget-payment-bar";bar.setAttribute("aria-hidden","true");
     for(const [key,label] of lines){
      const line=make("div"),segment=make("span");
      line.className="budget-line "+key;line.append(make("span",label),make("b",money(v[key],v.currency)));amounts.append(line);
      segment.className=key;segment.style.width=(v.total?100*v[key]/v.total:0)+"%";bar.append(segment);
     }
     block.append(amounts,bar);card.append(block);
    }
    card.append(make("small",expenseCount(missing)+" sans montant."));
    parent.append(card);
   }
   const categoryBar=make("div"),chips=[];
   categoryBar.className="budget-category-bar";categoryBar.setAttribute("role","group");
   categoryBar.setAttribute("aria-label","Filtrer le budget par catégorie");
   for(const [id,label,icon] of [["","Tout",""],...categories]){
    const chip=button("",()=>{view.category=id;if(id)view.groups.set(id,true);draw()});
    chip.className="budget-category-chip";
    if(icon)chip.append(glyph(icon));
    chip.append(make("span",id==="other"?"Autres":label));chips.push([id,chip]);categoryBar.append(chip);
   }
   const recorded=M.expenseTotals(rows);
   content.append(categoryBar);totalCard(content,recorded,"Budget global",true);
   const heading=make("h3","Dépenses par catégorie");heading.className="budget-section-heading";
   const filters=make("details"),fields=make("div");
   filters.className="panel budget-extra";fields.className="budget-filter-fields";filters.open=view.filtersOpen;
   filters.append(make("summary","Rechercher, filtrer"),fields);
   filters.ontoggle=()=>{if(filters.isConnected)view.filtersOpen=filters.open};
   const search=input(fields,"Recherche","search",view.query,{placeholder:"Rechercher une dépense…"});
   const dest=selectField(fields,"Destination",[]),cat=selectField(fields,"Catégorie",[]),currency=selectField(fields,"Devise",[]);
   const payment=selectField(fields,"Paiement",[]),link=selectField(fields,"Rattachement",[["","Tous"],["linked","Avec réservation"],["free","Sans réservation"]]);
   const resetFilters=()=>{Object.assign(view,{query:"",destination:"",category:"",currency:"",payment:"",link:""});search.value=""};
   fields.append(button("Tout afficher / réinitialiser",()=>{resetFilters();draw()}));
   const count=make("small"),actions=make("div"),results=make("div"),groups=make("div");
   count.setAttribute("aria-live","polite");actions.className="budget-group-actions";results.className="budget-filtered-results";
   function expand(open){for(const group of groups.querySelectorAll(".budget-category-group")){view.groups.set(group.dataset.category,open);group.open=open}}
   actions.append(button("Tout déplier",()=>expand(true)),button("Tout replier",()=>expand(false)));
   content.append(heading,filters,count,actions,results,groups);

   const advanced=make("details");advanced.className="panel budget-extra";
   advanced.append(make("summary","Gérer le budget"),button("Planning",()=>showPlanning(row)),
    button("+ Destination",()=>showAddDestination(row)),button("Compléter le budget automatique",()=>showRegenerate(row)));
   const audit=make("details");audit.className="panel budget-extra";
   audit.append(make("summary","Contrôle détaillé des totaux"));
   const allCategories=new Map(categories.map(([id])=>[id,M.expenseTotals(rows.filter(e=>e.category===id))]));
   for(const v of recorded.totals){
    const table=make("table"),head=make("thead"),headerRow=make("tr"),body=make("tbody");
    table.className="budget-audit-table";
    table.append(make("caption","Montants en "+v.currency),head,body);head.append(headerRow);
    for(const label of ["Catégorie","Total","Payé","À régler","À vérifier"]){
     const cell=make("th",label);cell.scope="col";headerRow.append(cell);
    }
    for(const [id,label] of [...categories,["","Budget global"]]){
     const value=id?allCategories.get(id).totals.find(x=>x.currency===v.currency):v;
     const row=make("tr"),name=make("th",label);name.scope="row";row.append(name);
     for(const amount of [value?.total,value?.paid,value?.due,value?.unknown])row.append(make("td",amount===undefined?"—":number(amount)));
     body.append(row);
    }
    const scroll=make("div");scroll.className="budget-audit-scroll";scroll.append(table);audit.append(scroll);
   }
   if(!recorded.totals.length)audit.append(make("p","Aucun montant renseigné."));
   if(recorded.missing){
    audit.append(make("h4","Dépenses sans montant"));
    const missing=make("ul");
    for(const e of rows.filter(e=>M.expensePaymentState(e)==="missing"))missing.append(make("li",e.title));
    audit.append(missing);
   }

   const tools=make("details");tools.className="panel budget-extra budget-tools";
   tools.append(make("summary","Convertisseur, taux et export CSV"));
   const home=accountSettings().homeCurrency;
   const foreign=[...new Set([row.currency,...dests.map(d=>d.currency),...rows.map(e=>e.currency),"EUR","USD"].map(M.fxCurrency))]
    .filter(code=>code&&code!==home);
   const rateCurrency=selectField(tools,"Devise à convertir",foreign.map(c=>[c,c]));
   tools.append(button("Ouvrir le convertisseur et consulter le taux",()=>LabConverter.open(rateCurrency.value,home)));
   const exportAll=button("Exporter le budget complet (CSV)",()=>exportCsv(rows));
   const exportVisible=button("Exporter la liste filtrée (CSV)",()=>exportCsv(visible));
   const exportStatus=status(tools,"");exportAll.disabled=!rows.length;
   tools.append(exportAll,exportVisible,exportStatus);
   content.append(advanced,audit,tools);

   let visible=[],exporting=false;
   function exportCsv(selected){
    if(!selected.length||exporting)return;
    const field=value=>{
     const text=String(value??"");
     return '"'+(/^[\s]*[=+\-@\t\r]/.test(text)?"'":"")+text.replace(/"/g,'""')+'"';
    };
    const cells=[["Catégorie","Destination","Libellé","Devise","Montant enregistré","Déjà payé","Reste confirmé","Paiement"]];
    for(const e of selected){
     const payment=M.expensePaymentState(e);
     const due=e.amount!=null&&e.paid_amount!=null?(Math.round(Number(e.amount)*100)-Math.round(Number(e.paid_amount)*100))/100:null;
     cells.push([names.get(e.category),destinations.get(e.destination_id),e.title,e.currency,e.amount,e.paid_amount,due,paymentLabels[payment]]);
    }
    const csv="\ufeff"+cells.map(row=>row.map(field).join(";")).join("\r\n")+"\r\n";
    const bridge=globalThis.LabBudgetExport;
    if(globalThis.LabTheme?.postMessage||bridge?.postMessage){
     if(!bridge?.postMessage){exportStatus.textContent="Export indisponible sur cet appareil.";return}
     if(new TextEncoder().encode(csv).length>1000000){
      exportStatus.textContent="Ce budget dépasse la taille autorisée pour un fichier. Filtre la liste pour l’exporter par parties.";
      return;
     }
     exporting=true;exportAll.disabled=exportVisible.disabled=true;exportStatus.textContent="";
     function done(result){
      exporting=false;exportAll.disabled=!rows.length;exportVisible.disabled=!visible.length;
      exportStatus.textContent=result==="ok"?"Budget CSV enregistré.":result==="cancelled"?"Export annulé.":"Le fichier CSV n’a pas pu être enregistré.";
     }
     const id=crypto.randomUUID();
     bridge.onmessage=event=>{
      const [responseId,result]=String(event.data).split(":");
      if(responseId===id)done(result);
     };
     try{bridge.postMessage(JSON.stringify({id,csv}))}catch{done("error")}
     return;
    }
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),download=make("a");
    download.href=url;download.download="budget-voyage.csv";document.body.append(download);download.click();download.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
   }
   function options(select,items,key){
    select.replaceChildren();
    for(const [value,label] of items){const option=make("option",label);option.value=value;select.append(option)}
    if(!items.some(([id])=>id===view[key]))view[key]="";
    select.value=view[key];
   }
   function draw(){
    const q={query:view.query},byQuery=M.filterExpenses(rows,dests,q);
    options(dest,[["","Toutes les destinations"],...[...destinations].map(([id,name])=>[
     id===null?"general":id,name+" ("+byQuery.filter(e=>e.destination_id===id).length+")"
    ])],"destination");
    q.destination=view.destination;const byDest=M.filterExpenses(rows,dests,q);
    options(cat,[["","Toutes les catégories"],...categories.map(([id,label])=>[id,label+" ("+byDest.filter(e=>e.category===id).length+")"])],"category");
    q.category=view.category;const byCat=M.filterExpenses(rows,dests,q);
    const codes=[...new Set(rows.map(e=>e.currency).filter(Boolean))].sort();
    options(currency,[["","Toutes les devises"],...codes.map(code=>[code,code+" ("+byCat.filter(e=>e.currency===code).length+")"])],"currency");
    q.currency=view.currency;const byCur=M.filterExpenses(rows,dests,q);
    options(payment,[["","Tous les paiements"],...Object.entries(paymentLabels).map(([v,label])=>[
     v,label+" ("+byCur.filter(e=>M.expensePaymentState(e)===v).length+")"
    ])],"payment");
    link.value=view.link;
    for(const [id,chip] of chips)chip.setAttribute("aria-pressed",String(id===view.category));
    visible=M.filterExpenses(rows,dests,view);
    const active=Boolean(view.query||view.destination||view.category||view.currency||view.payment||view.link);
    exportVisible.hidden=!active;exportVisible.disabled=exporting||!visible.length;
    count.textContent=expenseCount(visible.length)+" sur "+rows.length;
    results.replaceChildren();groups.replaceChildren();
    if(active)totalCard(results,M.expenseTotals(visible),"Sous-total filtré");
    if(!visible.length)results.append(make("p",active?"Aucune dépense correspondant aux filtres.":"Aucune dépense enregistrée."));
    for(const [id,label,icon] of categories){
     if(view.category&&view.category!==id)continue;
     const items=visible.filter(e=>e.category===id);
     if(active&&!items.length&&!view.category)continue;
     const {totals,missing}=M.expenseTotals(items),group=make("details"),summary=make("summary"),name=make("span"),labels=make("span");
     group.className="budget-category-group";group.dataset.category=id;
     group.open=(view.groups.get(id)??(active&&items.length>0))||items.some(e=>e.id===view.focus);
     group.ontoggle=()=>{if(group.isConnected)view.groups.set(id,group.open)};
     name.className="budget-group-name";summary.className="budget-category-summary";
     labels.append(make("strong",label),make("small",expenseCount(items.length)+(missing?" · "+missing+" à renseigner":"")));
     name.append(glyph(icon),labels);
     const amounts=make("span"),chevron=make("span","⌄");
     amounts.className="budget-group-total";chevron.setAttribute("aria-hidden","true");chevron.className="budget-group-chevron";
     for(const amount of totals.length?totals.map(v=>money(v.total,v.currency)):[items.length?"À renseigner":money(0,row.currency)])amounts.append(make("strong",amount));
     summary.append(name,amounts,chevron);group.append(summary);
     const body=make("div");body.className="budget-category-body";group.append(body);
     if(!items.length)body.append(make("p","Aucune dépense enregistrée."));
     for(const e of items){
      const item=make("details"),title=make("summary"),left=make("span"),right=make("span");
      item.className="budget-entry";item.dataset.expenseId=e.id;item.open=view.opened.has(e.id)||e.id===view.focus;
      item.ontoggle=()=>{if(item.isConnected){if(item.open)view.opened.add(e.id);else view.opened.delete(e.id)}};
      left.append(make("strong",e.title),make("small",destinations.get(e.destination_id)||"Destination à préciser"));
      right.append(make("strong",e.amount==null?"À renseigner":money(Math.round(Number(e.amount)*100),e.currency)));
      if(e.amount!=null)right.append(make("small",paymentLabels[M.expensePaymentState(e)]));
      title.append(left,right);
      const controls=make("div");controls.className="budget-entry-actions";
      item.append(title);
      if(e.amount!=null&&e.paid_amount!=null){
       item.append(make("p","Déjà payé · "+money(Math.round(Number(e.paid_amount)*100),e.currency)));
      }
      controls.append(button("Modifier",()=>{view.focus=e.id;showEdit(row,e)}));
      if(e.event_id)controls.append(button("Réservation associée",()=>{view.focus=e.id;showExpenseReservation(row,e)}));
      else if(e.source_id===null)controls.append(button("Relier à une réservation",()=>{view.focus=e.id;showExpenseReservation(row,e)}));
      item.append(controls);
      body.append(item);
     }
     const target=view.destination&&view.destination!=="general"?view.destination:null;
     body.append(button("+ Ajouter une dépense",()=>showAddExpense(row,target,id,dests)));groups.append(group);
    }
    if(view.focus){
     const id=view.focus,target=[...groups.querySelectorAll("[data-expense-id]")].find(x=>x.dataset.expenseId===id);view.focus=null;
     if(target){target.open=true;target.scrollIntoView({block:"center"})}
     else if(rows.some(x=>x.id===id))results.prepend(button("La dépense modifiée est masquée : l’afficher",()=>{resetFilters();view.focus=id;draw()}));
    }
   }
   search.oninput=()=>{view.query=search.value;draw()};
   for(const [control,key] of [[dest,"destination"],[cat,"category"],[currency,"currency"],[payment,"payment"],[link,"link"]]){
    control.onchange=()=>{view[key]=control.value;if(key==="category"&&control.value)view.groups.set(control.value,true);draw()};
   }
   draw();
  }catch(e){if(turn===version)content.textContent=e.message||"Budget indisponible."}
 }
 function showRegenerate(row){const f=writeForm("Compléter le budget automatique",()=>showBudget(row));f.fields.append(make("p","Ajoute uniquement les catégories manquantes de chaque destination. Les dépenses, prix et paiements existants restent inchangés."));f.run(async()=>{const n=await auth.regenerateBudget(row.id);showBudget(row,n+" ligne(s) manquante(s) ajoutée(s).")})}
 async function showAddExpense(row,preferredDestination,preferredCategory,knownDestinations){
  const turn=++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1","Ajouter une dépense"),button("Retour au budget",()=>showBudget(row)));const msg=status(onlinePanel,"Chargement…");
  try{const dests=knownDestinations||await auth.destinations(row.id);if(turn!==version||!auth.connected())return;const f=writeForm("Ajouter une dépense",()=>showBudget(row)),title=input(f.fields,"Nom de la dépense","text","",{required:true,maxLength:160}),d=selectField(f.fields,"Destination",[["","Dépense générale du voyage"],...dests.map(x=>[x.id,x.name])]),kind=selectField(f.fields,"Catégorie",Object.entries(reservationKinds)),a=input(f.fields,"Montant total (vide = à renseigner)","number","",{min:"0",step:"0.01"}),c=input(f.fields,"Devise","text",row.currency,{maxLength:3}),p=input(f.fields,"Déjà payé / acompte","number","",{min:"0",step:"0.01"});d.value=preferredDestination||"";kind.value=preferredCategory||"other";const id=crypto.randomUUID();let pending=null;
   f.fields.append(make("p","Cette dépense est indépendante du planning. Elle pourra être associée à une réservation si nécessaire."));
   f.run(async()=>{if(!title.value.trim())throw Error("Renseigne le nom de la dépense.");const v={};M.setExpense(v,a.value,c.value.trim().toUpperCase(),p.value);const payload={p_id:id,p_trip:row.id,p_destination:d.value||null,p_category:kind.value,p_title:title.value.trim(),p_amount:v.amount,p_currency:v.currency,p_paid:v.paid};if(pending&&JSON.stringify(pending)!==JSON.stringify(payload))throw Error("Une tentative a déjà été envoyée. Vérifie le budget avant de modifier les données.");pending=payload;await auth.addExpense(payload);showBudget(row,"Dépense ajoutée.")});
  }catch(e){if(turn===version)msg.textContent=e.message||"Chargement impossible."}
 }
 function showEdit(row,e){
  const f=writeForm(e.title,()=>showBudget(row)),a=input(f.fields,"Montant total (vide = à renseigner)","number",e.amount===null?"":String(e.amount),{min:"0",step:"0.01"}),c=input(f.fields,"Devise","text",e.currency||row.currency,{maxLength:3}),p=input(f.fields,"Déjà payé","number",e.paid_amount===null?"":String(e.paid_amount),{min:"0",step:"0.01"});
  f.run(async()=>{const v={};M.setExpense(v,a.value,c.value.trim().toUpperCase(),p.value);await auth.editExpense({p_trip:row.id,p_id:e.id,p_old_amount:e.amount,p_old_currency:e.currency,p_old_paid:e.paid_amount,p_amount:v.amount,p_currency:v.currency,p_paid:v.paid});showBudget(row,"Dépense enregistrée.")});
 }

 const reservationKinds={hotel:"Hébergement",transport:"Transport",activity:"Activité",other:"Autre"};
 function selectField(parent,label,options){const l=make("label",label),s=make("select");for(const [v,t] of options){const o=make("option",t);o.value=v;s.append(o)}l.append(s);parent.append(l);return s}
 function priceFields(parent,currency){
  const box=make("fieldset");box.className="cloud-fields";box.append(make("h3","Prix de la réservation"));parent.append(box);
  const a=input(box,"Montant total (vide = à renseigner)","number","",{min:"0",step:"0.01"}),c=input(box,"Devise","text",currency,{maxLength:3}),p=input(box,"Déjà payé / acompte","number","",{min:"0",step:"0.01"});let old=null;
  function load(e){old=e||null;a.value=e?.amount??"";c.value=e?.currency||currency;p.value=e?.paid_amount??""}
  function read(){const v={};M.setExpense(v,a.value,c.value.trim().toUpperCase(),p.value);return {old_amount:old?.amount??null,old_currency:old?.currency??null,old_paid:old?.paid_amount??null,amount:v.amount,currency:v.currency,paid:v.paid}}
  load(null);return {load,read}
 }
 function reservationNotes(fields,label,value=""){
  const wrapper=make("label",label),notes=make("textarea");
  notes.value=value;notes.maxLength=2000;notes.rows=3;
  wrapper.append(notes);fields.append(wrapper);
  return notes;
 }
 async function showReservation(row,selected,suggestion=null){
  hideTripNav();const turn=++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1","Ajouter une réservation"),button("Retour au planning",()=>showPlanning(row)));const msg=status(onlinePanel,"Chargement…");
  try{
   const [dest,expenses]=await Promise.all([auth.destinations(row.id),auth.tripBudget(row.id)]);if(turn!==version||!auth.connected())return;if(!dest.length){msg.textContent="Ajoute une destination avant de créer une réservation.";return}
   const f=writeForm("Ajouter une réservation",()=>showPlanning(row)),title=input(f.fields,"Nom","text","",{required:true,maxLength:160}),d=selectField(f.fields,"Destination",dest.map(x=>[x.id,x.name])),kind=selectField(f.fields,"Type",Object.entries(reservationKinds)),day=input(f.fields,"Date de début (facultative)","date",""),end=input(f.fields,"Date de fin (facultative)","date",""),time=input(f.fields,"Heure locale (facultative)","time",""),confirmed=selectField(f.fields,"Statut",[["no","À confirmer"],["yes","Confirmée"]]),url=input(f.fields,"Lien public HTTPS (facultatif)","url","",{maxLength:2048}),notes=reservationNotes(f.fields,"Notes (facultatives)"),expense=selectField(f.fields,"Dépense associée",[]);
   const checkDates=reservationDateControls(f.fields,row,day,end,time,selected,false);if(suggestion?.kind==="transport-prefill"){kind.value="transport"}else if(suggestion?.kind==="hotel-prefill"){kind.value="hotel"}else if(suggestion?.kind==="audit-draft"){if(!dest.some(x=>x.id===suggestion.destinationId)||suggestion.day!==selected||!["hotel","transport"].includes(suggestion.category))throw Error("Le contexte du brouillon a changé. Reviens au diagnostic.");title.value=suggestion.title;d.value=suggestion.destinationId;kind.value=suggestion.category;day.value=suggestion.day;end.value=suggestion.endDay||"";day.dispatchEvent(new Event("change"));end.dispatchEvent(new Event("change"));confirmed.value="no";notes.value=suggestion.notes;f.fields.append(make("p","Brouillon de recherche, non réservé. Vérifie le prestataire, le prix et les disponibilités avant d’enregistrer."));}else if(suggestion?.kind==="excursion-draft"){if(!dest.some(x=>x.id===suggestion.destinationId)||suggestion.day!==selected)throw Error("Le contexte de cette offre a changé. Reviens au comparateur.");title.value=suggestion.title;d.value=suggestion.destinationId;kind.value="activity";confirmed.value="no";url.value=suggestion.sourceUrl;notes.value=suggestion.notes;f.fields.append(make("p","Excursion à organiser : aucun prix du comparateur n’est transféré au budget. Vérifie le montant et le statut avant d’enregistrer."));}else if(suggestion&&dest.some(x=>x.id===suggestion.destinationId)){title.value=suggestion.title.slice(0,160);d.value=suggestion.destinationId;kind.value="activity";confirmed.value="no";url.value=suggestion.sourceUrl;notes.value="Idée à organiser · source "+(suggestion.source==="OpenStreetMap"?"© les contributeurs d’OpenStreetMap (ODbL : https://www.openstreetmap.org/copyright/fr)":"Wikipédia")+". Coordonnées : "+suggestion.latitude+", "+suggestion.longitude+". Horaires, accès et prix à vérifier.";const practical=M.experiencePractical(suggestion);if(practical.length)notes.value+=" Indications cartographiques non vérifiées : "+practical.join(" ; ")+". ";for(const e of M.placeEvidence(suggestion).filter(e=>e.sourceUrl!==suggestion.sourceUrl))notes.value+=" Source complémentaire : "+(e.source==="OpenStreetMap"?"© les contributeurs d’OpenStreetMap (ODbL : https://www.openstreetmap.org/copyright/fr) ":"Wikipédia ")+e.sourceUrl;}
   const search=input(f.fields,"Rechercher une dépense dans le voyage","search","",{placeholder:"Hôtel Tokyo, 250, EUR…"}),reclass=make("p"),confirmLabel=make("label"),confirmMove=make("input");confirmMove.type="checkbox";confirmLabel.append(confirmMove,document.createTextNode(" Je confirme le reclassement dans la destination et catégorie de cette réservation."));f.fields.append(reclass,confirmLabel);
   const price=priceFields(f.fields,row.currency);
   const named=expenses.map(e=>({...e,destination_name:destinationName(dest,e.destination_id),category_name:reservationKinds[e.category]}));
   function choices(reset){const old=reset?"":expense.value;expense.replaceChildren();const candidates=M.expenseCandidates(named,{destination_id:d.value,kind:kind.value},search.value);for(const [v,t] of [["","Choisir une dépense ou en créer une"],...candidates.map(e=>[e.id,expenseLabel(e,dest,d.value,kind.value)]),["new","Nouvelle dépense distincte"]]){const o=make("option",t);o.value=v;expense.append(o)}const empty=!search.value&&candidates.find(e=>e.destination_id===d.value&&e.category===kind.value&&e.amount===null&&e.paid_amount===null&&!e.manual_override);expense.value=candidates.some(e=>e.id===old)||old==="new"?old:empty?empty.id:candidates.length?"":"new";loadPrice()}
   function loadPrice(){const x=expenses.find(e=>e.id===expense.value);price.load(x);confirmMove.checked=false;const move=x&&(x.destination_id!==d.value||x.category!==kind.value);confirmLabel.hidden=!move;confirmMove.disabled=!move;reclass.textContent=move?"Cette dépense sera reclassée : "+destinationName(dest,x.destination_id)+" / "+reservationKinds[x.category]+" → "+destinationName(dest,d.value)+" / "+reservationKinds[kind.value]:x?"Dépense sélectionnée : "+expenseLabel(x,dest,d.value,kind.value):""}
   d.onchange=kind.onchange=()=>choices(true);search.oninput=()=>choices(false);expense.onchange=loadPrice;choices(true);
   f.fields.append(make("p","Le prix est prérempli si tu sélectionnes une dépense existante. Tu peux le modifier ici. Il n’est enregistré qu’une fois dans le budget. Le lien est conservé sans extraction automatique."));
   const id=crypto.randomUUID();let pending=null;
   f.run(async()=>{checkDates();if(!title.value.trim())throw Error("Renseigne le nom.");if((end.value&&(!day.value||end.value<day.value))||(time.value&&!day.value))throw Error("Vérifie les dates et l'heure.");if(!expense.value)throw Error("Choisis comment rattacher la réservation au budget.");let link=url.value.trim();if(link){let parsed;try{parsed=new URL(link)}catch{throw Error("Lien HTTPS invalide.")}if(parsed.protocol!=="https:"||parsed.username||parsed.password)throw Error("Utilise un lien HTTPS public, sans identifiants.")}
    const v={p_id:id,p_trip:row.id,p_destination:d.value,p_kind:kind.value,p_title:title.value.trim(),p_day:day.value||null,p_end_day:end.value||null,p_time:time.value||null,p_confirmed:confirmed.value==="yes",p_url:link||null,p_notes:notes.value,p_expense:expense.value==="new"?null:expense.value};const target=expenses.find(e=>e.id===expense.value);if(target&&(target.destination_id!==d.value||target.category!==kind.value)){if(!confirmMove.checked)throw Error("Confirme le reclassement de la dépense.");v.p_reclassify={destination_id:target.destination_id,category:target.category,title:target.title}}const pr=price.read(),submission={v,pr};if(pending&&JSON.stringify(pending)!==JSON.stringify(submission))throw Error("Une tentative a déjà été envoyée. Vérifie le planning avant de modifier les données.");pending=submission;await auth.saveReservationPrice(v,pr,false);showPlanning(row,day.value||null,"Réservation enregistrée et budget lié.")});
  }catch(e){if(turn===version)msg.textContent=e.message||"Chargement impossible."}
 }
 function expenseCompatible(a,b){return !(a.amount!==null&&b.amount!==null&&(Number(a.amount)!==Number(b.amount)||a.currency!==b.currency))&&!(a.paid_amount!==null&&b.paid_amount!==null&&Number(a.paid_amount)!==Number(b.paid_amount))}
 function expenseMatch(a,b){return a.amount!==null&&b.amount!==null&&Number(a.amount)===Number(b.amount)&&a.currency===b.currency}
 function expenseSummary(x){return x.amount===null?"Montant à renseigner":x.amount+" "+x.currency+(x.paid_amount===null?"":" · payé "+x.paid_amount)}
 function destinationName(dests,id){return id===null?"Dépenses générales":dests.find(d=>d.id===id)?.name||"Destination inconnue"}
 function expenseLabel(x,dests,destination,category){return x.title+" · "+expenseSummary(x)+" · "+destinationName(dests,x.destination_id)+" / "+(reservationKinds[x.category]||x.category)+(x.destination_id===destination&&x.category===category?"":" · à reclasser")}
 function eligibleExpense(x,e){return x.event_id===null&&x.source_id===null&&(x.destination_id===e.destination_id&&x.category===e.kind||x.generation_key===null)}
 async function showRelinkReservation(row,e,selected,preferredTarget,fromBudget=false){
  const back=()=>fromBudget?showBudget(row):showPlanning(row,selected);
  const turn=++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1","Relier à une dépense existante"),button("Retour",back));const msg=status(onlinePanel,"Chargement…");
  try{const [expenses,dests]=await Promise.all([auth.tripBudget(row.id),auth.destinations(row.id)]);if(turn!==version||!auth.connected())return;const linked=expenses.filter(x=>x.event_id===e.id);if(linked.length!==1){msg.textContent="Le rattachement actuel est ambigu. Vérifie le budget.";return}const current=linked[0],compatible=x=>expenseCompatible(current,x),same=x=>expenseMatch(current,x);
   const named=expenses.map(x=>({...x,destination_name:destinationName(dests,x.destination_id),category_name:reservationKinds[x.category]}));const candidates=M.expenseCandidates(named,e).sort((a,b)=>Number(same(b))-Number(same(a)));
   if(!candidates.length){msg.textContent="Aucune dépense disponible. Les dépenses déjà rattachées à une réservation ne peuvent pas être fusionnées ici. Vérifie leur réservation dans Budget.";return}
   const f=writeForm("Relier à une dépense existante",back);f.fields.append(make("p","Réservation : "+e.title+" · "+expenseSummary(current)+" · "+destinationName(dests,e.destination_id)+" / "+reservationKinds[e.kind]));const search=input(f.fields,"Rechercher dans toutes les destinations","search","",{placeholder:"Nom, montant, devise, destination…"});
   const target=selectField(f.fields,"Dépense existante",[["","Sélectionner"],...candidates.map(x=>[x.id,(same(x)?"Montant identique · ":"")+expenseLabel(x,dests,e.destination_id,e.kind)+(compatible(x)?"":" · Montants incompatibles")])]);
   if(candidates.some(x=>x.id===preferredTarget))target.value=preferredTarget;
   const summary=make("p");f.fields.append(summary);const unavailable=expenses.filter(x=>x.event_id!==null&&x.id!==current.id);if(unavailable.length)f.fields.append(make("p",unavailable.length+" autre(s) dépense(s) déjà rattachée(s) : visibles dans Budget, non fusionnables ici."));const label=make("label"),confirm=make("input");confirm.type="checkbox";confirm.required=true;label.append(confirm,document.createTextNode(" Je confirme que ces deux lignes correspondent à la même dépense."));f.fields.append(label);
   function draw(){confirm.checked=false;const x=candidates.find(v=>v.id===target.value);summary.textContent=!x?"Choisis une ligne.":!compatible(x)?"Les montants ou acomptes diffèrent. Corrige-les dans Budget avant de fusionner.":"Après confirmation : une seule ligne au nom de la réservation, "+expenseSummary({amount:x.amount??current.amount,currency:x.currency??current.currency,paid_amount:x.paid_amount??current.paid_amount})+". L’ancienne ligne en double sera retirée."+(x.destination_id!==e.destination_id||x.category!==e.kind?" Reclassement : "+destinationName(dests,x.destination_id)+" / "+reservationKinds[x.category]+" → "+destinationName(dests,e.destination_id)+" / "+reservationKinds[e.kind]+".":"");confirm.disabled=!x||!compatible(x)}
   search.oninput=()=>{const old=target.value;target.replaceChildren();const filtered=M.expenseCandidates(named,e,search.value).sort((a,b)=>Number(same(b))-Number(same(a)));for(const [v,t] of [["","Sélectionner"],...filtered.map(x=>[x.id,(same(x)?"Montant identique · ":"")+expenseLabel(x,dests,e.destination_id,e.kind)+(compatible(x)?"":" · Montants incompatibles")])]){const o=make("option",t);o.value=v;target.append(o)}if(filtered.some(x=>x.id===old))target.value=old;draw()};target.onchange=draw;draw();
   f.run(async()=>{const x=candidates.find(v=>v.id===target.value);if(!x||!compatible(x)||!confirm.checked)throw Error("Confirme une dépense compatible.");const snapshot=v=>({id:v.id,title:v.title,amount:v.amount,currency:v.currency,paid_amount:v.paid_amount,destination_id:v.destination_id,category:v.category});await auth.relinkReservation({p_trip:row.id,p_event:e.id,p_revision:e.revision,p_current:snapshot(current),p_target:{...snapshot(x),reclassify:x.destination_id!==e.destination_id||x.category!==e.kind}});if(fromBudget)showBudget(row,"Dépense rattachée. Doublon retiré.");else showPlanning(row,selected,"Dépense rattachée. Doublon retiré.")});
  }catch(err){if(turn===version)msg.textContent=err.message||"Chargement impossible."}
 }
 async function showExpenseReservation(row,expense){
  const turn=++version;onlinePanel.replaceChildren();onlinePanel.append(make("h1",expense.event_id?"Réservation associée":"Relier à une réservation"),button("Retour au budget",()=>showBudget(row)));const msg=status(onlinePanel,"Chargement…");
  try{const [data,expenses,dests]=await Promise.all([auth.reservationData(row.id),auth.tripBudget(row.id),auth.destinations(row.id)]);if(turn!==version||!auth.connected())return;const fresh=expenses.find(x=>x.id===expense.id);if(!fresh){msg.textContent="Cette dépense a changé. Actualise le budget.";return}
   if(fresh.event_id){const e=data.events.find(x=>x.id===fresh.event_id);if(!e){msg.textContent="Réservation introuvable.";return}showEditReservation(row,e,data.sources.find(s=>s.id===e.source_id),e.day||undefined,fresh,true);return}
   const candidates=data.events.filter(e=>eligibleExpense(fresh,e)&&expenses.filter(x=>x.event_id===e.id).length===1).map(e=>({e,linked:expenses.find(x=>x.event_id===e.id)})).sort((a,b)=>Number(expenseMatch(fresh,b.linked))-Number(expenseMatch(fresh,a.linked)));
   msg.textContent=candidates.length?"Sélectionne la réservation correspondant à cette dépense : "+fresh.title+".":"Aucune réservation disponible à relier.";
   for(const {e,linked} of candidates){const item=make("section");item.className="panel";item.append(make("strong",e.title),make("p",expenseSummary(linked)+" · "+destinationName(dests,e.destination_id)+" / "+reservationKinds[e.kind]+(expenseMatch(fresh,linked)?" · Montant identique":"")));if(expenseCompatible(fresh,linked))item.append(button("Sélectionner",()=>showRelinkReservation(row,e,e.day,fresh.id,true)));else item.append(make("p","Montants ou acomptes incompatibles."));onlinePanel.append(item)}
  }catch(err){if(turn===version)msg.textContent=err.message||"Chargement impossible."}
 }
 function showEditReservation(row,e,src,selected,linked,fromBudget=false){
  const originalNotes=e.notes||"";
  const prefix=M.transportOrder(e)?e.notes.slice(0,e.notes.indexOf("\n")+1):activityMetadata(e)?.[0]||"";
  const userNotes=originalNotes.slice(prefix.length);
  const f=writeForm("Modifier la réservation",()=>fromBudget?showBudget(row):showPlanning(row,selected)),title=input(f.fields,"Nom","text",e.title,{required:true,maxLength:160}),day=input(f.fields,"Date de début (facultative)","date",e.day||""),end=input(f.fields,"Date de fin (facultative)","date",e.end_day||""),time=input(f.fields,"Heure locale (facultative)","time",e.local_time?.slice(0,5)||""),confirmed=selectField(f.fields,"Statut",[["no","À confirmer"],["yes","Confirmée"]]),url=input(f.fields,"Lien public HTTPS (facultatif)","url",src?.url||"",{maxLength:2048}),notes=reservationNotes(f.fields,"Notes",userNotes);
  const checkDates=reservationDateControls(f.fields,row,day,end,time,selected,true);confirmed.value=e.confidence==="confirmed"?"yes":"no";const price=priceFields(f.fields,row.currency);price.load(linked);if(linked)f.fields.append(button("Relier à une dépense existante",()=>showRelinkReservation(row,e,selected,undefined,fromBudget)));
  f.fields.append(make("p","Le prix et l’acompte peuvent être modifiés ici. Pour changer le rattachement, utilise le bouton dédié."));
  f.run(async()=>{checkDates();if(!title.value.trim())throw Error("Renseigne le nom.");if((end.value&&(!day.value||end.value<day.value))||(time.value&&!day.value))throw Error("Vérifie les dates et l'heure.");const link=url.value.trim();if(link){let parsed;try{parsed=new URL(link)}catch{throw Error("Lien HTTPS invalide.")}if(parsed.protocol!=="https:"||parsed.username||parsed.password)throw Error("Utilise un lien HTTPS public, sans identifiants.")}
   const savedNotes=notes.value===userNotes.replace(/\r\n?/g,"\n")?originalNotes:prefix+notes.value;
   await auth.saveReservationPrice({p_trip:row.id,p_id:e.id,p_revision:e.revision,p_title:title.value.trim(),p_day:day.value||null,p_end_day:end.value||null,p_time:time.value||null,p_confirmed:confirmed.value==="yes",p_url:link||null,p_notes:savedNotes},price.read(),true);if(fromBudget)showBudget(row,"Réservation modifiée. Budget conservé.");else showPlanning(row,day.value||selected,"Réservation modifiée. Budget conservé.")
  });
 }
 async function showPlanning(row,chosen,message){
  const turn=++version;onlinePanel.replaceChildren();tripHeader(row,"Planning");onlinePanel.append(button("+ Réservation",()=>showReservation(row,day.value)),button("Budget",()=>showBudget(row)));if(message)status(onlinePanel,message);
  const localToday=()=>{const t=new Date();return new Date(t.getTime()-t.getTimezoneOffset()*60000).toISOString().slice(0,10)};
  const bounds=M.tripDateBounds(row),initial=M.validDate(chosen)?chosen:bounds?.preferredStart||localToday();if(!planningOpen.has(row.id))planningOpen.set(row.id,new Set());const opened=planningOpen.get(row.id);
  const tabs=make("div"),allButton=button("Toutes les réservations",()=>setMode("all")),dayButton=button("Jour par jour",()=>setMode("day"));tabs.className="planning-tabs";tabs.append(dayButton,allButton);onlinePanel.append(tabs);
  const filters=make("details");filters.className="panel planning-filters";filters.append(make("summary","Recherche et filtres"));const query=input(filters,"Rechercher une réservation","search","",{placeholder:"Nom, destination, activité…"}),dest=selectField(filters,"Destination",[["","Toutes"]]),kind=selectField(filters,"Catégorie",[["","Toutes"]]),state=selectField(filters,"Statut",[["","Tous"]]);filters.append(button("Réinitialiser les filtres",()=>{query.value="";dest.value="";kind.value="";state.value="";draw()}));onlinePanel.append(filters);
  const nav=make("section");nav.className="planning-navigation";nav.setAttribute("aria-label","Navigation dans les journées");
  const dayNavigation=make("div"),heading=make("div"),dayCounter=make("strong"),selectedDate=make("h2");
  const prev=button("",()=>move(-1)),next=button("",()=>move(1));
  prev.setAttribute("aria-label","Jour précédent");prev.append(glyph("back"));
  next.setAttribute("aria-label","Jour suivant");next.append(glyph("chevron"));
  dayNavigation.className="planning-day-navigation";heading.className="planning-day-heading";heading.setAttribute("aria-live","polite");
  dayCounter.className="planning-day-counter";heading.append(dayCounter,selectedDate);
  dayNavigation.append(prev,heading,next);nav.append(dayNavigation);
  const dayRail=make("div");dayRail.className="day-rail";nav.append(dayRail);
  const dateTools=make("details");dateTools.className="planning-date-tools";dateTools.append(make("summary","Choisir une autre date"));const day=input(dateTools,"Journée","date",initial),jump=selectField(dateTools,"Journées du voyage",[["","Choisir une date"]]);dateTools.append(button("Premier jour du voyage",()=>{day.value=plannedRange?.start||bounds?.preferredStart||initial;draw()}));nav.append(dateTools);onlinePanel.insertBefore(nav,filters);
  const fullDay=new Intl.DateTimeFormat("fr-FR",{dateStyle:"full",timeZone:"UTC"}),shortWeekday=new Intl.DateTimeFormat("fr-FR",{weekday:"short",timeZone:"UTC"}),shortMonth=new Intl.DateTimeFormat("fr-FR",{month:"short",timeZone:"UTC"});
  const list=make("div");onlinePanel.append(list);list.textContent="Chargement…";let mode="day",data=null,dests=[],expenses=[],profile=null,plannedRange=null;const placeCache=new Map(),experienceCache=new Map(),locationCache=new Map(),locationLookups=new Map();
  function setMode(v){mode=v;draw()}
  function move(n){if(M.validDate(day.value)){const next=M.shift(day.value,n);if(plannedRange&&(next<plannedRange.start||next>plannedRange.end))return;day.value=next;draw()}}
  function options(s,opts){const old=s.value;s.replaceChildren();for(const [v,t] of opts){const o=make("option",t);o.value=v;s.append(o)}if(opts.some(x=>x[0]===old))s.value=old;else s.value=""}
  function discoveryPanel(programme,selected){
   if(programme.type!=="stay"||programme.stages.length!==1||!programme.ideas.some(x=>x.kind==="idea")||programme.ideas.some(x=>x.kind==="wish"||x.kind==="logistics"))return null;
   const stage=dests.find(d=>d.id===programme.stages[0].id);if(!stage)return null;
   const box=make("section"),results=make("div"),statusLine=make("p");
   box.className="panel";statusLine.setAttribute("role","status");
   box.append(make("h3","Visites proposées"));
   let location=locationCache.get(stage.id)||savedStageLocation(stage,profile);
   const checkedAdvice=savedStageAdvice(stage,profile);
   if(restrictedLeisure(checkedAdvice)){
    box.append(make("p","Les recommandations de loisirs sont suspendues pour cette étape selon l’avis officiel enregistré."));
    return box;
   }
   if(!checkedAdvice||checkedAdvice.level!=="no-formal-alert"||Date.now()-Date.parse(checkedAdvice.observedAt)>3600000)box.append(make("p","Contexte de sécurité local à vérifier avant de retenir un lieu."));
   const current=()=>turn===version&&auth.connected()&&box.isConnected&&mode==="day"&&day.value===selected;
   const filters=make("details");filters.append(make("summary","Explorer d’autres lieux"));
   const preferred=Object.keys(M.experienceTags).sort((a,b)=>Number((profile?.interests||[]).includes(b))-Number((profile?.interests||[]).includes(a)));
   const kind=selectField(filters,"Type de découverte",preferred.map(k=>[k,M.interestLabels[k]]));
   let requestVersion=0;
   const adapt=make("details");adapt.className="panel";adapt.append(make("summary","Adapter mes découvertes"),make("p","Conditions indiquées par toi, non détectées automatiquement. Les filtres s’appliquent aux lieux déjà recherchés dans cette étape."));
   const weather=selectField(adapt,"Conditions météo",[["normal","Sans contrainte"],["rain","Pluie"],["heat","Forte chaleur"]]),energy=selectField(adapt,"Énergie",[["normal","Normale"],["low","Journée tranquille / fatigue"]]),budgetMode=selectField(adapt,"Budget activités",[["normal","Sans filtre"],["limited","Privilégier les accès gratuits indiqués"]]);
   let excluded=new Set(),adaptSettings={weather:"normal",energy:"normal",budget:"normal",excluded:[]};const excludedInfo=make("small");
   function applyAdapt(){if(!current())return;adaptSettings={weather:weather.value,energy:energy.value,budget:budgetMode.value,excluded:[...excluded]};excludedInfo.textContent=excluded.size?excluded.size+" lieu(x) écarté(s) pour cette session.":"Aucun lieu écarté.";render(getCached())}
   weather.onchange=energy.onchange=budgetMode.onchange=applyAdapt;
   adapt.append(button("Réinitialiser les alternatives",()=>{if(!current())return;weather.value=energy.value=budgetMode.value="normal";excluded.clear();applyAdapt()}),excludedInfo);
   const excursionPanel=make("details");excursionPanel.className="panel";excursionPanel.append(make("summary","Excursions et expériences auprès de prestataires"),make("p","Recherches externes ciblées, sans offre ni disponibilité confirmée dans Évasion."));const excursionKind=selectField(excursionPanel,"Envie du jour",M.excursionThemeOrder(profile||{}).map(k=>[k,M.excursionThemes[k].label])),excursionLinks=make("div");excursionPanel.append(excursionLinks);
   function renderExcursions(){excursionLinks.replaceChildren();if(!location){excursionLinks.append(make("small","Identifie d’abord la ville exacte."));return}const plan=M.excursionResearch(location,excursionKind.value);if(!plan)return;excursionLinks.append(make("p","Recherche : "+plan.destination),make("small","Seuls la destination publique et le thème choisi seront transmis à l’ouverture du lien. Vérifie la date, le prix total, les conditions, les avis et les créneaux sur le site."));for(const p of plan.providers){const line=make("p"),link=make("a","Rechercher sur "+p.name+" ↗");link.href=p.url;link.rel="noreferrer noopener";link.onclick=e=>{if(!current())e.preventDefault()};line.append(link);excursionLinks.append(line)}excursionLinks.append(make("small","Aucune réservation ni dépense créée automatiquement."))}
   excursionKind.onchange=renderExcursions;renderExcursions();
   const compareBox=make("details");compareBox.className="panel";compareBox.append(make("summary","Comparer des expériences"),make("p","Recopie les caractéristiques des offres consultées. Comparaison temporaire sur cette journée, non synchronisée et non vérifiée par Évasion."));excursionPanel.append(compareBox);
   const party=Number(profile?.adults)+Number(profile?.children),context={day:selected,travelers:Number.isInteger(party)&&party>0&&party<=100?party:0,destinationId:stage.id};
   let comparison=[];const compareResults=make("div"),compareMessage=make("p");compareMessage.setAttribute("role","status");
   if(!context.travelers){compareBox.append(make("p","Nombre de voyageurs inconnu : complète le profil du voyage pour comparer."))}
   else{
    compareBox.append(make("small","Date de référence : "+selected+" · "+context.travelers+" voyageurs"));
    const form=make("div");const input=(label,type="text",max=160)=>{const l=make("label",label),f=make("input");f.type=type;if(type==="text"||type==="url")f.maxLength=max;l.append(f);form.append(l);return f};
    const title=input("Nom de l’expérience"),provider=input("Prestataire / plateforme"),url=input("Lien public de l’offre (facultatif)","url",2048),offerDay=input("Date de prestation concernée par le prix","date");offerDay.value=selected;
    const travelers=input("Nombre de voyageurs couvert par le prix","number");travelers.min="1";travelers.max="100";travelers.value=String(context.travelers);
    const amount=input("Prix affiché (facultatif)","number");amount.min="0";amount.step="0.01";
    const currency=input("Devise ISO (EUR, THB…)","text",3);currency.value=stage.currency||row.currency||"";
    const basis=selectField(form,"Type de prix",[["unknown","Non précisé"],["party-total","Total pour tous les voyageurs"],["per-person","Par personne"]]);
    const fees=selectField(form,"Taxes et frais obligatoires",[["unknown","Non précisés"],["included","Tous inclus"],["excluded","Frais supplémentaires"]]);
    const rating=input("Note affichée sur 5 (facultatif)","number");rating.min="0";rating.max="5";rating.step="0.1";
    const reviews=input("Nombre d’avis (facultatif)","number");reviews.min="0";reviews.step="1";
    const duration=input("Durée en minutes (facultatif)","number");duration.min="1";duration.step="1";
    const privacy=selectField(form,"Type de prestation",[["unknown","Non précisé"],["private","Privative"],["shared","Partagée"]]);
    const cancellation=selectField(form,"Annulation",[["unknown","Non précisée"],["free","Gratuite sous conditions"],["paid","Avec frais"],["none","Non remboursable"]]);
    const cancellationDetails=input("Conditions / délai d’annulation","text",250),includes=input("Prestations incluses","text",500);
    const availability=selectField(form,"Disponibilité affichée par le prestataire",[["unknown","Non vérifiée"],["reported-available","Affichée disponible"],["reported-unavailable","Affichée indisponible"]]);
    function drawComparison(){compareResults.replaceChildren();if(!comparison.length)return;const data=M.compareExcursions(comparison,context);compareResults.append(make("small","Données saisies manuellement. Aucun classement global de qualité, aucune conversion de devise ni disponibilité confirmée."));
     for(const g of data.priceGroups)compareResults.append(make("p","Prix total le plus bas parmi "+g.count+" offres comparables : "+g.lowest+" "+g.currency));
     for(const [i,o] of data.rows.entries()){const c=make("section");c.className="daily-idea";c.append(make("strong",o.title),make("p",o.provider+" · "+(o.day||"Date non précisée")),make("p",o.amount===null?"Prix inconnu":o.amount+" "+o.currency+" · "+(o.priceBasis==="party-total"?"total groupe":o.priceBasis==="per-person"?"par personne":"base inconnue")+" · "+(o.comparable?"prix comparable":"prix non comparable")),make("p",o.rating===null?"Note inconnue":"Note relevée : "+o.rating+"/5"+(o.reviews===null?" · nombre d’avis inconnu":" · "+o.reviews+" avis")),make("p",o.duration===null?"Durée inconnue":"Durée : "+o.duration+" min"),make("p","Prestation : "+({private:"privative",shared:"partagée",unknown:"non précisée"})[o.privacy]),make("p","Annulation : "+({free:"gratuite sous conditions",paid:"avec frais",none:"non remboursable",unknown:"non précisée"})[o.cancellation]+(o.cancellationDetails?" · "+o.cancellationDetails:"")),make("p","Inclus : "+(o.includes||"non précisé")),make("p","Disponibilité : "+({unknown:"non vérifiée","reported-available":"affichée disponible, à confirmer","reported-unavailable":"affichée indisponible"})[o.availability]));if(o.url)c.append(make("small","Source saisie : "+o.url));const draft=M.excursionReservationDraft(o,context);if(draft)c.append(button("Préparer dans le planning",()=>{if(current())showReservation(row,selected,draft)}));else c.append(make("small","Pour retenir cette offre, vérifie la date, le groupe et la disponibilité."));c.append(button("Retirer de la comparaison",()=>{comparison.splice(i,1);drawComparison()}));compareResults.append(c)}}
    form.append(button("Ajouter à la comparaison",()=>{if(!current())return;try{if(comparison.length>=6)throw Error("Maximum six offres par comparaison.");const next=M.normalizeExcursionComparison({title:title.value,provider:provider.value,url:url.value,day:offerDay.value,travelers:travelers.value,amount:amount.value,currency:currency.value,priceBasis:basis.value,fees:fees.value,rating:rating.value,reviews:reviews.value,duration:duration.value,privacy:privacy.value,cancellation:cancellation.value,cancellationDetails:cancellationDetails.value,includes:includes.value,availability:availability.value},context);if(comparison.some(o=>o.title===next.title&&o.provider===next.provider&&o.url===next.url&&o.amount===next.amount&&o.day===next.day&&o.currency===next.currency))throw Error("Cette offre est déjà présente.");comparison.push(next);drawComparison();compareMessage.textContent="Offre ajoutée.";for(const f of [title,provider,url,amount,rating,reviews,duration,cancellationDetails,includes])f.value="";for(const f of [basis,fees,privacy,cancellation,availability])f.value="unknown"}catch(e){compareMessage.textContent=e.message||"Offre invalide."}}));
    compareBox.append(form,compareMessage,compareResults);
   }
   function sectorPlanner(group){
    const section=make("section");section.className="daily-visit-plan";
    const list=make("ol"),note=make("small");
    const panel=make("details");panel.append(make("summary","Ajuster les durées et les marges"));
    const begin=input(panel,"Début de la plage souhaitée","time","09:00"),end=input(panel,"Fin de la plage souhaitée","time","17:00");
    const buffer=input(panel,"Marge par déplacement (min)","number","30"),rest=input(panel,"Pause / repas / marge libre (min)","number",profile?.pace==="relaxed"?"90":"60");
    const fields=group.places.map(place=>{
     const include=make("input"),label=make("label");
     include.type="checkbox";include.checked=true;
     label.append(include,document.createTextNode(" "+place.title));panel.append(label);
     const duration=input(panel,"Temps de visite envisagé (min)","number","60");
     return {include,duration,place};
    });
    const schedule=make("div");
    function calculate(){
     list.replaceChildren();schedule.replaceChildren();
     const chosen=fields.filter(f=>f.include.checked);
     const plan=M.optimizeDaySector(programme,chosen.map(f=>f.place),{
      start:begin.value,end:end.value,bufferMinutes:Number(buffer.value),
      restMinutes:rest.value===""?NaN:Number(rest.value),durations:chosen.map(f=>Number(f.duration.value))
     });
     if(!plan.stops){
      note.textContent=chosen.length?"Durées ou plage horaire invalides.":"Temps libre.";
      return;
     }
     for(const stop of plan.stops){
      list.append(make("li",stop.place.title));
      if(stop.start)schedule.append(make("p",stop.start+"–"+stop.end+" · "+stop.place.title));
     }
     note.textContent="Ordre proposé par proximité · horaires d’ouverture non vérifiés.";
     schedule.prepend(make("small",plan.status==="fits"
      ?"Simulation avec "+plan.transferMinutes+" min de déplacements et "+plan.restMinutes+" min de pause."
      :"Le parcours dépasse cette plage de "+(-plan.remainingMinutes)+" min."));
    }
    panel.onchange=calculate;
    panel.append(schedule);
    section.append(make("h4","Parcours suggéré"),list,note,panel);
    calculate();
    return section;
   }
   function render(places){
    results.replaceChildren();
    const adaptation=M.adaptiveDayIdeas(programme,places,data.events,profile,adaptSettings);
    const groups=M.nearbyGroups(adaptation.places);
    statusLine.textContent=groups.length?"":adaptation.active
     ?"Aucun lieu documenté pour ces critères."
     :"Aucune visite documentée trouvée pour cette journée.";
    for(const reason of adaptation.reasons)results.append(make("small",reason));
    if(!groups.length)return;
    results.append(sectorPlanner(groups[0]));
    const alternatives=make("details");alternatives.append(make("summary","Lieux, sources et alternatives"));
    for(const place of adaptation.places){
     const card=make("article");card.className="daily-idea";illustrate(card,place);
     card.append(make("strong",place.title),make("p",place.description),
      make("p",place.distanceKm+" km du centre à vol d’oiseau"),
      button("Retenir dans le planning",()=>showReservation(row,selected,{...place,destinationId:stage.id})),
      button("Écarter ce lieu",()=>{if(current()){excluded.add(place.id);applyAdapt()}}));
     const assessment=place.assessment||M.experienceAssessment(place);
     for(const evidence of assessment.evidence)externalLink(card,evidence.source==="OpenStreetMap"
      ?"© contributeurs OpenStreetMap · ODbL":"Wikipédia",evidence.sourceUrl);
     const practical=M.experiencePractical(place);
     for(const fact of practical)card.append(make("small",fact));
     alternatives.append(card);
    }
    results.append(alternatives);
   }
   const getCached=()=>{
    const chosen=experienceCache.get(stage.id+":"+kind.value);
    const recent=v=>v&&Date.now()-v.time<1800000;
    const extras=adaptSettings.weather!=="normal"||adaptSettings.energy!=="normal"||adaptSettings.budget!=="normal"||adaptSettings.excluded.length
     ?Array.from(experienceCache.entries()).filter(([k,v])=>k.startsWith(stage.id+":")&&recent(v)).flatMap(([,v])=>v.places)
     :recent(chosen)?chosen.places:[];
    return M.mergePlaceCandidates(extras,placeCache.get(stage.id)?.places||[]);
   };
   async function prepare(refresh=false){
    if(!current())return;
    search.hidden=true;
    if(!location){
     statusLine.textContent="Identification de la ville…";
     if(refresh||!locationLookups.has(stage.id)){
      locationLookups.set(stage.id,auth.searchLocations(M.cityBase(stage.name)).then(M.normalizeLocationResults).catch(()=>[]));
     }
     const rows=await locationLookups.get(stage.id);
     if(!current())return;
     location=M.exactCity(stage,rows);
     if(!location){
      statusLine.textContent="Ville exacte non identifiée.";
      results.replaceChildren();
      const matches=rows.filter(x=>M.cityIdentity(x.name)===M.cityIdentity(stage.name)&&x.timezone===stage.timezone&&(!x.currency||x.currency===stage.currency));
      for(const match of matches){
       results.append(button([match.name,match.region,match.country].filter(Boolean).join(" · "),()=>{
        location=match;results.replaceChildren();void prepare();
       }));
      }
      search.hidden=false;return;
     }
    }
    locationCache.set(stage.id,location);
    renderExcursions();experience.hidden=false;
    let entry=placeCache.get(stage.id);
    if(!entry||refresh||Date.now()-entry.time>=1800000){
     entry={time:Date.now(),places:[]};
     placeCache.set(stage.id,entry);
     const account=auth.localAccountId(),sameTrip=()=>turn===version&&auth.localAccountId()===account;
     entry.ready=designerSearch(location,profile||{},sameTrip,refresh).then(found=>{
      entry.places=found.activities;return found.status;
     }).catch(()=>"unavailable");
    }
    statusLine.textContent="Recherche de visites à proximité…";
    const found=await entry.ready;
    if(!current()||placeCache.get(stage.id)!==entry)return;
    render(getCached());
    if(found!=="ok"){
     statusLine.textContent="Sources de visites momentanément indisponibles.";
     search.hidden=false;
    }
   }
   const search=button("Relancer la recherche",()=>prepare(true));
   const experience=button("Rechercher dans cette catégorie",async()=>{
    if(!location)return;
    const chosenKind=kind.value,req=++requestVersion;
    experience.disabled=true;statusLine.textContent="Recherche de lieux locaux…";
    try{
     const raw=await auth.discoverExperiences(location.latitude,location.longitude,chosenKind);
     if(!current()||req!==requestVersion)return;
     if(raw?.status!=="ok"){statusLine.textContent="Source indisponible.";return}
     experienceCache.set(stage.id+":"+chosenKind,{time:Date.now(),places:M.normalizeExperiences(raw,location,chosenKind,profile)});
     render(getCached());
    }catch{if(current()&&req===requestVersion)statusLine.textContent="Recherche indisponible."}
    finally{experience.disabled=false}
   });
   kind.onchange=()=>{requestVersion++;if(location)render(getCached())};
   search.hidden=experience.hidden=true;filters.append(experience,adapt,excursionPanel);
   box.append(statusLine,results,search,filters);
   queueMicrotask(()=>prepare());
   return box;
  }
  function draw(){
   nav.hidden=mode!=="day";allButton.setAttribute("aria-pressed",String(mode==="all"));dayButton.setAttribute("aria-pressed",String(mode==="day"));allButton.className=mode==="all"?"primary":"";dayButton.className=mode==="day"?"primary":"";if(!data)return;
   const q={query:query.value},byQuery=M.filterReservations(row,data.events,dests,q);
   options(dest,[["","Toutes les destinations ("+byQuery.length+")"],...dests.map(d=>[d.id,d.name+" ("+byQuery.filter(e=>e.destination_id===d.id).length+")"]).filter((_,i)=>byQuery.some(e=>e.destination_id===dests[i].id))]);
   q.destination=dest.value;const byDest=M.filterReservations(row,data.events,dests,q);
   options(kind,[["","Toutes les catégories ("+byDest.length+")"],...Object.entries(reservationKinds).map(([v,t])=>[v,t+" ("+byDest.filter(e=>e.kind===v).length+")"]).filter(([v])=>byDest.some(e=>e.kind===v))]);
   q.category=kind.value;const byKind=M.filterReservations(row,data.events,dests,q);
   options(state,[["","Tous les statuts ("+byKind.length+")"],...Object.entries({confirmed:"Confirmées",pending:"À confirmer",undated:"Sans date",outside:"Hors période"}).map(([v,t])=>[v,t+" ("+M.filterReservations(row,byKind,dests,{status:v},profile).length+")"])]);
   q.status=state.value;const result=M.filterReservations(row,data.events,dests,q,profile);
   const selected=day.value,selectionValid=M.validDate(selected);
   const dates=new Set(data.events.map(e=>e.day).filter(M.validDate));
   const range=M.dayRail(plannedRange?.start||bounds?.min,plannedRange?.end||bounds?.max,selected);
   for(const d of range)dates.add(d.date);
   const railDates=Array.from(dates).sort();
   options(jump,[["","Choisir une date"],...railDates.map(v=>[v,fullDay.format(new Date(v+"T12:00:00Z"))])]);
   jump.value=dates.has(selected)?selected:"";
   if(selectionValid&&!dates.has(selected)){railDates.push(selected);railDates.sort()}
   dayRail.replaceChildren();
   for(const date of railDates){const dt=new Date(date+"T12:00:00Z"),active=date===selected,b=button("",()=>{day.value=date;draw();dayRail.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})});b.className="day-tile";b.setAttribute("aria-label",fullDay.format(dt));b.setAttribute("aria-pressed",String(active));b.append(make("small",shortWeekday.format(dt)),make("strong",String(dt.getUTCDate())),make("small",shortMonth.format(dt)));dayRail.append(b);if(active)requestAnimationFrame(()=>{if(b.isConnected)dayRail.scrollLeft=b.offsetLeft-dayRail.offsetLeft-dayRail.clientWidth/2+b.clientWidth/2})}
   dayCounter.textContent=plannedRange&&selectionValid&&selected>=plannedRange.start&&selected<=plannedRange.end?"Jour "+(M.days(plannedRange.start,selected)+1)+" / "+(M.days(plannedRange.start,plannedRange.end)+1):bounds&&bounds.mode!=="exact"?"Dates flexibles":"Jour par jour";
   selectedDate.textContent=selectionValid?fullDay.format(new Date(selected+"T12:00:00Z")):"Choisis une date";
   list.replaceChildren();const chosenStages=dests.filter(d=>d.arrival_date&&d.departure_date&&d.arrival_date<=selected&&selected<d.departure_date);const dayCurrencies=[...new Set(chosenStages.map(d=>d.currency).filter(Boolean))];LabConverter.setCurrency(dayCurrencies.length===1?dayCurrencies[0]:dayCurrencies.length>1?null:row.currency,accountSettings().homeCurrency);prev.disabled=!!plannedRange&&selected<=plannedRange.start;next.disabled=!!plannedRange&&selected>=plannedRange.end;const dayView=mode==="day"?M.planningDayView(dests,result,selected):null;if(dayView){const names=[...dayView.leaving,...dayView.active].map(s=>s.name).filter((v,i,a)=>a.indexOf(v)===i),title=names.join(" → ")||"Lieu à préciser",label=fullDay.format(new Date(selected+"T12:00:00Z"));if(names.length){const hero=immersiveCover(names.length===1?names[0]:"",title,label,"MON VOYAGE",names.length===1?[...dayView.active,...dayView.leaving].find(x=>x.name===names[0]):null);hero.classList.add("planning-day-cover");list.append(hero)}{const weatherStages=[...dayView.active,...dayView.leaving].filter((x,i,a)=>a.findIndex(y=>M.cityIdentity(y.name)===M.cityIdentity(x.name))===i);for(const weatherStage of weatherStages.slice(0,2))automaticWeather(list,weatherStage,selected,M.shift(selected,1),()=>turn===version&&day.value===selected)}const toggles=make("div");toggles.className="day-toggle-actions";for(const [label,open] of [["Tout déplier",true],["Tout replier",false]])toggles.append(button(label,()=>{for(const entry of list.querySelectorAll(".planning-entry"))entry.open=open}));list.append(toggles);if(dayView.leaving.length&&dayView.active.length)list.append(make("small","Journée de transition · horaires à vérifier."))}
   function group(name,rows,dayGroup=""){const g=make("section");g.className="panel planning-group";if(dayGroup)g.classList.add(dayGroup);if(name)g.append(make("h3",name+(dayGroup?"":" ("+rows.length+")")));if(!rows.length)g.append(make("p","Aucune réservation."));for(const e of rows){const detail=make("details"),sum=make("summary",String(e.title));detail.className="planning-entry";detail.dataset.kind=e.kind;const slice=dayView?.entries.find(x=>x.event.id===e.id);if(slice&&dayGroup!=="planning-day-timed"){const hint=make("small",slice.phase==="checkout"?"Départ de l’hôtel":slice.phase==="continuing"?"Se poursuit aujourd’hui":slice.time||"Heure à préciser");hint.className="planning-time";sum.prepend(hint)}const date=e.day?(e.day+(e.end_day&&e.end_day!==e.day?" → "+e.end_day:"")+(e.local_time?" · "+e.local_time.slice(0,5):"")):"Date à confirmer";sum.append(make("small",(e.confidence==="confirmed"?"✓ Confirmé":"À organiser")+" · "+(reservationKinds[e.kind]||e.kind)+(mode==="all"?" · "+date:"")));detail.open=opened.has(e.id);detail.ontoggle=()=>{if(detail.isConnected){if(detail.open)opened.add(e.id);else opened.delete(e.id)}};detail.append(sum,make("p",(reservationKinds[e.kind]||e.kind)+" · "+(e.confidence==="confirmed"?"Confirmée":"À confirmer")));if(M.reservationDateStatus(row,e.day,e.end_day,profile)==="outside")detail.append(make("p","Attention : hors période du voyage."));if(e.kind==="activity"){
     const source=data.sources.find(x=>x.id===e.source_id);
     const generated=activityMetadata(e);
     const [link]=placeSources(source?.url);
     illustrate(detail,{...e,...link,latitude:Number(generated?.[2]),longitude:Number(generated?.[3])});
     if(generated){
      const next=rows[rows.indexOf(e)+1];
      const idea=activityIdea(e.title,next&&next.day===e.day&&next.kind==="activity"?next.title:null);
      detail.append(make("p",idea));
      const extra=e.notes.slice(generated[0].length).trim();
      if(extra)detail.append(make("p",extra));
      const credit=make("details");credit.append(make("summary","Source"),make("small",generated[1]));detail.append(credit);
     }else if(e.notes)detail.append(make("p",e.notes));
    }else if(e.notes)detail.append(make("p",M.transportOrder(e)?e.notes.slice(e.notes.indexOf("\n")+1):e.notes));const src=data.sources.find(s=>s.id===e.source_id),proof=reservationProof(row,src);if(proof)detail.append(proof);const linked=expenses.find(x=>x.event_id===e.id);if(reservationKinds[e.kind])detail.append(button("Modifier",()=>showEditReservation(row,e,src,e.day||selected,linked)));if(e.day&&mode==="all")detail.append(button("Voir cette journée",()=>{day.value=e.day;setMode("day")}));if(dayGroup==="planning-day-timed"&&slice?.time){
     const row=make("div"),time=make("time",slice.time);row.className="planning-timeline-row";time.className="planning-timeline-time";time.dateTime=slice.time;row.append(time,detail);g.append(row);
    }else g.append(detail)}list.append(g)}
   if(mode==="all"){list.append(make("p",result.length+" réservation(s) sur "+data.events.length+" · toutes dates"));group("Réservations datées",result.filter(e=>e.day));group("Dates à confirmer",result.filter(e=>!e.day))}
   else if(!M.validDate(selected))list.append(make("p","Choisis une date."));else{const entries=dayView?.entries||[],scheduled=entries.map(x=>x.event),visits=entries.filter(x=>x.event.kind!=="hotel");
    const timelineTitle=make("h2","Fil de la journée");timelineTitle.className="designer-day-title";list.append(timelineTitle);
    const draft=M.dailyProgramme(row,dests,profile,data.events,selected);
    if(!visits.length&&!draft?.ideas.some(x=>x.kind==="logistics")){const empty=make("p","Aucun trajet ni activité planifiés pour cette journée.");empty.className="planning-day-empty";list.append(empty)}
    const timed=visits.filter(x=>x.time),untimed=visits.filter(x=>!x.time&&!x.routePosition);
    const route=visits.filter(x=>x.routePosition);
    if(timed.length)group("",timed.map(x=>x.event),"planning-day-timed");
    if(untimed.length)group("Horaires à confirmer",untimed.map(x=>x.event),"planning-day-untimed");
    if(route.length)group("Parcours proposé · horaires à confirmer",route.map(x=>x.event),"planning-day-untimed");
    if(scheduled.some(e=>e.kind==="hotel"))group("Hébergement et départs",scheduled.filter(e=>e.kind==="hotel"));
    if(draft){
     const ideas=draft.ideas.filter(idea=>idea.kind!=="idea");
     if(ideas.length||draft.warnings.length){
      const section=make("section");section.className="panel daily-draft";
      section.append(make("h3","Organisation de la journée"));
      for(const idea of ideas){
       const card=make("div");card.className="daily-idea";
       card.append(make("strong",idea.title),make("p",idea.detail));section.append(card);
      }
      for(const warning of draft.warnings)section.append(make("p",warning));
      list.append(section);
     }
     const discovery=discoveryPanel(draft,selected);
     if(discovery)list.append(discovery);
    }
    if(!scheduled.length)list.append(button("Retrouver toutes les réservations",()=>setMode("all")));
    group("Dates à confirmer",result.filter(e=>!e.day));
   }
  }
  query.oninput=draw;dest.onchange=()=>{kind.value="";state.value="";draw()};kind.onchange=()=>{state.value="";draw()};state.onchange=draw;day.onchange=draw;jump.onchange=()=>{if(jump.value){day.value=jump.value;draw()}};
  draw();
  const current=()=>turn===version&&auth.connected();
  const budgetData=auth.tripBudget(row.id).catch(()=>null),preferencesData=tripPreferences(row.id).catch(()=>null);
  try{
   [data,dests]=await Promise.all([auth.reservationData(row.id),auth.destinations(row.id).catch(()=>[])]);
   if(!current())return;
   data={...data,events:M.transportSchedule(data.events,confirmedSchedule(row))};
   const prefs=getReminderPrefs(row);
   if(prefs.enabled&&!reminderRequest&&dests.length)syncReminders(row,prefs,data.events,dests).catch(()=>{});
   plannedRange=M.plannedDayRange(row,dests);
   if(plannedRange&&!M.validDate(chosen))day.value=plannedRange.start;
   draw();
   profile=await preferencesData;
   if(!current())return;
   const localCalendar=confirmedSchedule(row);
   if(localCalendar)profile={...profile,itinerary_draft:{...profile?.itinerary_draft,flight_gateway:{...profile?.itinerary_draft?.flight_gateway,calendar:localCalendar}}};
   if(profile){
    const range=M.plannedDayRange(row,dests,profile);
    if(range&&!M.validDate(chosen)&&day.value===plannedRange?.start)day.value=range.start;
    plannedRange=range;draw();
   }
   const budget=await budgetData;
   if(current()&&Array.isArray(budget)){expenses=budget;draw()}
  }catch(e){if(current())list.textContent=e.message||"Planning indisponible."}

 }
 const bell=document.getElementById("headerBell"),accountButton=document.getElementById("headerAccount");bell.append(glyph("bell"));accountButton.append(glyph("user"));bell.onclick=()=>activeTrip?showReminders(activeTrip):showAccount();accountButton.onclick=showAccount;
 window.evasionAndroidBack=()=>{
  if(busy)return true;
  const dialog=document.querySelector("dialog[open]");
  if(dialog){
   if(dialog.dispatchEvent(new Event("cancel",{cancelable:true})))dialog.close();
   return true;
  }
  if(tripLibraryBack?.())return true;
  if(!bottomNav.hidden){const extras=bottomNav.querySelector(".trip-nav-extras");if(extras&&!extras.hidden){extras.hidden=true;bottomNav.querySelector("[aria-controls=tripNavExtras]")?.setAttribute("aria-expanded","false");return true}}
  if(wizardBack?.())return true;
  const panel=online.hidden?section:onlinePanel;
  const back=Array.from(panel.querySelectorAll("button")).find(b=>!b.disabled&&b.getClientRects().length>0&&/^(?:[‹←]\s*)?Retour(?:\s|$)/i.test(b.textContent.trim()));
  if(back){back.click();return true}
  if(activeTrip){showOnline();return true}
  return false;
 };
 login();
})();
