// CARNET_RELEASE:19.17
const net=window.CarnetNet;const online=()=>net.enabled&&navigator.onLine;let authorized=false,localSession=false,initPromise=null,networkGeneration=0,lockGeneration=0,unlockSequence=0,memberCheckPending=false;const requests=new Set();async function guardedFetch(input,options={}){if(!online())throw Error('Internet désactivé');const target=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,location.href);if(!authorized&&(/\/storage\/v1(?:\/|$)/.test(target.pathname)||(/\/rest\/v1(?:\/|$)/.test(target.pathname)&&!target.pathname.endsWith('/rpc/is_trip_member'))))throw Error('Vérification du compte nécessaire.');const c=new AbortController();requests.add(c);const upstream=options.signal||input?.signal;const abort=()=>c.abort();const timer=setTimeout(()=>c.abort(),25000);if(upstream?.aborted)c.abort();else upstream?.addEventListener('abort',abort,{once:true});try{return await fetch(input,{...options,signal:c.signal,cache:'no-store',referrerPolicy:'no-referrer'})}finally{clearTimeout(timer);requests.delete(c);upstream?.removeEventListener('abort',abort)}}
const $=id=>document.getElementById(id);
const msg=s=>{$('message').textContent=s};
// Public destination presentation, independent of private trip rows.
const tripProfile=Object.freeze({key:'thailand',destination:'Thaïlande',mood:'Nature • Romance • Évasion',cover:'lanta',palette:'warm-sunset-lagoon',description:'Des jungles de Khao Yai aux temples d’Ayutthaya, des villages de montagne aux plages de Koh Lanta : seize nuits entre nature, découvertes, villas intimistes et douceur de vivre, avant les lumières de Bangkok.',currency:'THB',locale:'fr-FR',zone:'Asia/Bangkok'});
let viewerKey='device',accountEmail='',personalProfile=null,profilePrompted=false,travelProfile=null,travelProfileEpoch=0,personalProfileEpoch=0;
function preferenceGet(key,fallback=''){try{return localStorage.getItem('evasion:'+tripProfile.key+':'+viewerKey+':'+key)??fallback}catch{return fallback}}
function preferenceSet(key,value){try{localStorage.setItem('evasion:'+tripProfile.key+':'+viewerKey+':'+key,value)}catch{}}
function nextHotel(rows,today){return rows.filter(x=>x.section==='hotels'&&validISODate(x.day)&&x.status!=='Terminé'&&x.day>=today).sort((a,b)=>a.day.localeCompare(b.day)||String(a.id).localeCompare(String(b.id)))[0]||null}
function renderNextHotel(out,fromDay=null){
 const today=fromDay||new Date().toLocaleDateString('sv-SE',{timeZone:tripProfile.zone});const x=nextHotel(items,today);
 if(!x)return;const key=String(x.id)+':'+x.day;if(preferenceGet('dismissed-hotel')===key)return;
 const bar=node('div');bar.className='evasion-next-hotel';const go=button('',()=>openHotel(x.id));go.className='next-hotel-link';go.append(uiIcon('bed'));const copy=node('span');copy.append(node('small','Votre prochain hôtel'),node('strong',x.title),node('small',hotelDateShort(x.day)+(hotelEnd(x)?' – '+hotelDateShort(hotelEnd(x)):'')));go.append(copy,uiIcon('chevron'));const close=button('×',()=>{preferenceSet('dismissed-hotel',key);bar.remove()});close.className='next-hotel-dismiss';close.setAttribute('aria-label','Masquer ce prochain hôtel');bar.append(go,close);out.append(bar)
}

function homeItineraryStops(rows,days){
 const allowed=['khao','ayutthaya','mae','chiang','lanta','bangkok'],stops=[];
 const ordered=[...new Set(days)].filter(validISODate).sort();
 const add=(key,day)=>{if(!allowed.includes(key))return;const last=stops.at(-1),delta=last?Date.parse(day)-Date.parse(last.days.at(-1)):Infinity;if(last?.key===key&&delta>=0&&delta<=86400000){if(!last.days.includes(day))last.days.push(day)}else stops.push({key,days:[day]})};
 const hotels=rows.filter(x=>x.section==='hotels'&&validISODate(x.day)).map(x=>({x,key:hotelTheme(x),end:hotelEnd(x)})).filter(h=>allowed.includes(h.key));
 for(const day of ordered){
 // Include checkout on the existing stop, without creating a fictitious new stop.
 const last=stops.at(-1);
 if(last&&hotels.some(h=>h.key===last.key&&h.end===day&&h.x.day<=last.days.at(-1)))add(last.key,day);
 const planKeys=[...new Set(rows.filter(x=>x.section==='planning'&&x.day===day).map(x=>destinationKey(x.title)).filter(k=>allowed.includes(k)))];
 const stayKeys=[...new Set(hotels.filter(h=>h.x.day===day||h.x.day<day&&h.end&&day<h.end).map(h=>h.key))];
 for(const key of planKeys.filter(k=>!stayKeys.includes(k)))add(key,day);
 for(const key of stayKeys)add(key,day);
 if(!stayKeys.length&&!planKeys.length&&(!last||!last.days.includes(day))){const key=themeForDay(day);if(allowed.includes(key))add(key,day)}
 }
 return stops
}
function homeStopDates(stop){const start=stop.days[0],end=stop.days.at(-1);return hotelDateShort(start)+(end!==start?' – '+hotelDateShort(end):'')}
function homeStopEvents(rows,stop,day,allStops){
 const shared=allStops.filter(s=>s.days.includes(day)).length>1;
 return rows.filter(x=>['planning','transports','activites'].includes(x.section)).map(x=>({x,s:eventOnDay(x,day),key:destinationKey(x.title)})).filter(e=>e.s&&!e.s.parking&&(e.x.section==='transports'||!e.key||e.key===stop.key)).map(e=>({...e,transition:shared&&(e.x.section==='transports'||!e.key)})).sort((a,b)=>(a.s.from??1441)-(b.s.from??1441)||String(a.x.title).localeCompare(String(b.x.title),'fr'))
}
function openHomeStop(stop){
 if(!destinationThemes[stop.key]||$('app').hidden)return;
 selectedHomeStop={key:stop.key,anchor:stop.days[0]};render();window.scrollTo({top:0,behavior:'instant'})
}
function renderHomeStop(out,stop){
 const theme=destinationThemes[stop.key];if(!theme)return;
 out.replaceChildren();const panel=node('section');panel.className='ev174-stop-recap';out.append(panel);
 const back=button('← Toutes les étapes',()=>navigate('home'));back.className='secondary';panel.append(back);
 const hero=node('div');hero.className='ev174-stop-hero';hero.append(destinationMedia(stop.key));const title=node('div');title.append(node('h2',theme.name),node('p',theme.sub+' · '+homeStopDates(stop)));hero.append(title);panel.append(hero);
 const hotels=items.filter(x=>x.section==='hotels'&&hotelTheme(x)===stop.key&&stop.days.some(day=>x.day===day||x.day<day&&hotelEnd(x)>day));
 if(hotels.length){const group=accountGroup(panel,'Hébergement');for(const x of hotels){const b=button('',()=>openHotel(x.id));b.className='ev174-stop-link ev175-stay-link';const photo=node('span');photo.className='ev175-stay-photo';hotelTilePhoto(photo,x,hotelInfo(x.notes).info);const copy=node('span');copy.append(node('strong',x.title),node('small',hotelTileDate(x.day,hotelEnd(x))),node('small',x.status));b.append(photo,copy,uiIcon('chevron'));group.append(b)}}
 const program=accountGroup(panel,'Programme de cette étape');const stops=homeItineraryStops(items,tripDays());
 for(const day of stop.days){const group=node('div');group.className='ev174-stop-day';group.append(node('strong',dateLabel(day)));
 const rows=homeStopEvents(items,stop,day,stops);if(!rows.length)group.append(node('small','Aucun événement associé à cette étape.'));
 for(const transition of [false,true]){const entries=rows.filter(r=>r.transition===transition);if(transition&&entries.length)group.append(node('small','Journée de transition · événements communs aux étapes'));
 for(const {x,s} of entries){const b=button('',()=>{selectedDay=day;navigate('planning');const target=Array.from($('items').querySelectorAll('[data-trip-item]')).find(el=>el.dataset.tripItem===String(x.id));if(target){if(target.tagName==='DETAILS')target.open=true;target.scrollIntoView({block:'start'})}});b.className='ev174-stop-link ev175-event';const copy=node('span');copy.append(node('strong',x.title),node('small',eventSliceText(s)||'Horaire à préciser'));b.append(uiIcon(sectionVisuals[x.section]?.[0]||'note'),copy,uiIcon('chevron'));group.append(b)}}
 const dayButton=button('Voir la journée →',()=>{selectedDay=day;navigate('planning')});dayButton.className='secondary';group.append(dayButton);program.append(group)}
 if(explorerScopes[stop.key]){const ideas=button('Explorer cette étape →',()=>showExplorerSelection(stop.key,stop.days[0]));panel.append(ideas)}
}
const THAILAND_COVER_HD={"name":"Baie de Phang Nga · Thaïlande","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Pang_Nga_bay.jpg/1280px-Pang_Nga_bay.jpg","file":"https://commons.wikimedia.org/wiki/File:Pang_Nga_bay.jpg","author":"Stéphane Bidouze","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","hero":true};
function renderDestinationIntro(out,context=null){
 const d=node('details');d.className='evasion-destination evasion-immersion';d.dataset.palette=tripProfile.palette;d.open=preferenceGet('destination-open','1')!=='0';
 const summary=node('summary');summary.className='immersion-cover';const heroMedia=destinationMedia(tripProfile.cover,THAILAND_COVER_HD);heroMedia.classList.add('ev1913-country-cover');summary.append(heroMedia);
 const copy=node('span');copy.className='immersion-heading';const kicker=node('span');kicker.className='immersion-kicker';kicker.append(node('span','NOTRE VOYAGE'));if(context?.start)kicker.append(node('span',new Date(context.start+'T12:00:00Z').toLocaleDateString('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'}).toUpperCase()));copy.append(kicker,node('strong',tripProfile.destination),node('span',tripProfile.mood));
 const {start,end}=journeyDates(items);if(start&&end){const today=new Date().toLocaleDateString('sv-SE',{timeZone:tripProfile.zone});const days=Math.round((Date.parse(start)-Date.parse(today))/86400000);const meta=node('span');meta.className='immersion-meta';meta.append(node('span',hotelDateShort(start)+' — '+hotelDateShort(end)),node('b',days>0?'J−'+days:today<=end?'En voyage':'Voyage terminé'));copy.append(meta)}
 summary.append(copy,uiIcon('chevron'));d.append(summary);const body=node('div');body.className='evasion-destination-copy';const lead=node('div');lead.className='ev169-destination-lead';lead.append(node('small','DE LA JUNGLE AU LAGON'),node('h2','Nos escales, mille horizons'),node('p',tripProfile.description));body.append(lead);
 const route=node('div');route.className='immersion-route ev174-route';route.setAttribute('aria-label','Les étapes de votre itinéraire');
 const stops=homeItineraryStops(items,tripDays());
 for(const stop of stops){const b=button('',()=>openHomeStop(stop));b.className='immersion-route-stop';b.dataset.destination=stop.key;b.setAttribute('aria-label','Voir le séjour à '+destinationThemes[stop.key].name);const picture=destinationMedia(stop.key);const note=node('small','Photo indisponible');note.className='ev173-photo-fallback';picture.append(note);const info=node('span');info.className='ev169-stop-copy';info.append(node('strong',destinationThemes[stop.key].name),node('small',homeStopDates(stop)));b.append(picture,info,uiIcon('chevron'));route.append(b)}
 if(stops.length)body.append(route);
 if(!stops.length){const go=button('Ouvrir le planning',()=>navigate('planning'));go.className='immersion-link';go.append(uiIcon('chevron'));body.append(go)}d.append(body);d.ontoggle=()=>preferenceSet('destination-open',d.open?'1':'0');out.append(d)
}
let explorerView='map';
let explorerMap=null,explorerMapEpoch=0,explorerRequest=0;const explorerMapFilters={query:'',category:''};
function disposeExplorerMap(){explorerMapEpoch++;explorerMap?.dispose();explorerMap=null}
function closeExplorerPlace(){const d=$('evasion-place-dialog');if(d){if(d.open)d.close();d.remove()}explorerRequest++}
// Explorer: public map scope and private recommendation filters remain separate.
let explorerScope='',explorerMood='',explorerDay='',explorerShort=false,explorerDetails=false;
const explorerScopes={khao:'Khao Yai',ayutthaya:'Ayutthaya',mae:'Mae Kampong',chiang:'Chiang Mai',lanta:'Koh Lanta',bangkok:'Bangkok'};
function explorerCandidates(rows,scope,mood,shortOnly){return rows.filter(p=>(!scope||p[1]===scope)&&(!mood||p[3]===mood)&&(!shortOnly||contextRecommendationRows([p],{restrict:true}).length>0))}
function showExplorerSelection(region='',day=null){explorerScope=region;explorerMood='';explorerDay=day||'';explorerShort=false;explorerDetails=true;curatedRegion=region;curatedTheme='';curatedFavorites=false;curatedState='';if(day)selectedDay=day;explorerView='activities';navigate('atlas')}
function explorerSelect(options,value,label,onChange){const s=node('select');s.setAttribute('aria-label',label);for(const [v,txt] of options){const opt=node('option',txt);opt.value=v;s.append(opt)}s.value=value;s.onchange=()=>onChange(s.value);return s}
function explorerScopeRail(){
 const rail=node('div');rail.className='v162-scope-rail';rail.setAttribute('aria-label','Escales du voyage');
 const all=button('Tout le voyage',()=>{explorerScope='';explorerDay='';render()});all.className='v162-scope-all';all.setAttribute('aria-pressed',String(!explorerScope));rail.append(all);
 for(const [key,name] of Object.entries(explorerScopes)){const b=button('',()=>{explorerScope=key;explorerDay='';render()});b.className='v162-scope-chip';b.setAttribute('aria-pressed',String(explorerScope===key));b.append(destinationMedia(key),node('span',name));rail.append(b)}return rail
}
function renderExplorerIdeas(out){
 const wrap=node('section');wrap.className='v162-ideas';
 const hdr=node('div');hdr.className='v162-ideas-heading';hdr.append(uiIcon('sparkles'),node('h2','Des idées pour vous'));wrap.append(hdr,node('p','Affinez selon votre journée et vos envies. Les activités déjà ajoutées sont écartées.'));const profileButton=button(travelProfile?'Modifier mon profil voyageur':'Personnaliser mes envies',()=>openTravelProfile());profileButton.className='secondary ev181-profile-open';wrap.append(profileButton);
 const box=node('div');box.className='v162-idea-controls';
 const dayOptions=[['','Toutes les journées'],...tripDays().filter(d=>curatedRegions[themeForDay(d)]&&(!explorerScope||themeForDay(d)===explorerScope)).map(d=>[d,hotelDateShort(d)+' · '+curatedRegions[themeForDay(d)]])];
 const moods=[['','Toutes les envies'],...[...new Set(curatedActivities.map(p=>p[3]))].map(m=>[m,m])];
 box.append(explorerSelect(dayOptions,explorerDay,'Journée souhaitée',v=>{explorerDay=v;if(v)explorerScope=themeForDay(v)||'';render()}),explorerSelect(moods,explorerMood,'Envie',v=>{explorerMood=v;render()}));
 const short=button(explorerShort?'✓ Expériences courtes':'Expériences courtes',()=>{explorerShort=!explorerShort;render()});short.className='v162-short';short.setAttribute('aria-pressed',String(explorerShort));box.append(short);wrap.append(box);
 const candidates=explorerCandidates(curatedActivities,explorerScope,explorerMood,explorerShort);
 renderRecommendationShelf(wrap,{day:explorerDay||null,region:explorerScope,limit:6,heading:explorerScope?'À découvrir à '+explorerScopes[explorerScope]:'Nos coups de cœur',candidateRows:candidates,allRegions:!explorerScope&&!explorerDay});
 out.append(wrap)
}
function renderExplorerHub(out){
 const active=out.querySelector('#evasion-openlayers-map');
 if(active&&active.dataset.mapEpoch===String(explorerMapEpoch)&&explorerView==='map'&&online()&&authorized&&out.dataset.explorerView==='map'&&out.dataset.explorerScope===explorerScope){
  const old=out.querySelector('.v162-ideas');if(old){const fresh=node('div');renderExplorerIdeas(fresh);old.replaceWith(fresh.firstChild)}return
 }
 const oldScroll=out.querySelector('.v162-scope-rail')?.scrollLeft||0;
 disposeExplorerMap();out.dataset.explorerView=explorerView;out.dataset.explorerScope=explorerScope;out.replaceChildren();
 const hero=node('div');hero.className='v162-explore-head';const title=node('div');title.append(node('small','THAÏLANDE · À VOTRE RYTHME'),node('h2','Explorer'));hero.append(title);const count=node('span',atlasData?atlasData.length+' lieux localisés':'Lieux localisés');count.className='v162-count';hero.append(count);out.append(hero);void getAtlas().then(places=>{if(count.isConnected)count.textContent=places.length+' lieux localisés'}).catch(()=>{})
 const top=node('div');top.className='v162-tabs';
 for(const [id,label,icon] of [['map','Carte','pin'],['activities','Pour vous','sparkles'],['atlas','Favoris & proximité','heart']]){const b=button('',()=>{explorerView=id;if(id==='atlas'){nearHotelId='';atlasFilter={query:'',province:'',cat:'',gps:false,photo:false,fav:true,limit:30}}if(id==='activities'){curatedRegion=explorerScope;curatedTheme=explorerMood;curatedState='';curatedFavorites=false}render()});b.append(uiIcon(icon),node('span',label));b.setAttribute('aria-pressed',String(explorerView===id||(id==='map'&&explorerView==='catalogue')));top.append(b)}out.append(top);
 if(explorerView!=='atlas'){const rail=explorerScopeRail();out.append(rail);rail.scrollLeft=oldScroll}
 const launch=button(explorerView==='catalogue'?'← Retour à la carte':'Catalogue des lieux localisés',()=>{explorerView=explorerView==='catalogue'?'map':'catalogue';if(explorerView==='catalogue'){nearHotelId='';atlasFilter={query:'',province:'',cat:'',gps:false,photo:false,fav:false,limit:30}}render()});launch.className='v162-atlas-launch';
 if(explorerView==='activities'){renderExplorerIdeas(out);const planned=button('Mes activités enregistrées',()=>navigate('activites'));planned.className='secondary';out.append(planned);const details=node('details');details.className='v162-full-selection';details.append(node('summary','Toutes les expériences · détails, budget et réservation'));const target=node('div');details.append(target);details.open=explorerDetails;const populate=()=>{if(details.open&&!target.childElementCount){curatedRegion=explorerScope;curatedTheme=explorerMood;renderCuratedActivities(target)}};details.ontoggle=()=>{explorerDetails=details.open;populate()};out.append(details);populate();out.append(launch);return}

 if(explorerView==='atlas'||explorerView==='catalogue'||!online()||!authorized){
  if(!online())out.append(node('small','Hors connexion : les fiches et favoris restent consultables si l’atlas est en cache. Le fond routier nécessite Internet.'));
  if(explorerView!=='atlas')out.append(launch);const panel=node('div');out.append(panel);void renderAtlas(panel);renderExplorerIdeas(out);return
 }
 const card=node('div');card.className='v16-map-shell v162-map-shell ev163-shell';
 const bar=node('div');bar.className='v16-map-head';const label=node('span');label.append(node('strong',explorerScope?explorerScopes[explorerScope]:'Toute la Thaïlande'),node('small','Glissez à un doigt · pincez à deux doigts'));bar.append(label);
 const expand=button('⛶',()=>{card.classList.toggle('v16-map-expanded');const expanded=card.classList.contains('v16-map-expanded');expand.textContent=expanded?'×':'⛶';expand.setAttribute('aria-pressed',String(expanded));expand.setAttribute('aria-label',expanded?'Réduire la carte':'Agrandir la carte');requestAnimationFrame(()=>explorerMap?.resize())});expand.className='secondary';expand.setAttribute('aria-label','Agrandir la carte');bar.append(expand);card.append(bar);
 const target=node('div');target.id='evasion-openlayers-map';target.dataset.mapEpoch=String(explorerMapEpoch);target.className='ev163-target';target.append(node('p','Chargement de la carte…'));card.append(target);out.append(card,launch);
 const run=explorerMapEpoch,g=networkGeneration,l=lockGeneration;
 const current=()=>run===explorerMapEpoch&&g===networkGeneration&&l===lockGeneration&&section==='atlas'&&explorerView==='map'&&target.isConnected&&authorized&&online()&&!$('app').hidden;
 Promise.all([getAtlas(),import('./explorer-map.js?v=19.17')]).then(async([places,engine])=>{
  if(!current())return;const map=await engine.createExplorerMap(target,{places,scope:explorerScope,filters:explorerMapFilters,renderSuggestions:renderExplorerIdeas,openPlace:p=>openExplorerPlace(p,current),isCurrent:current});
  if(!current()){map?.dispose();return}explorerMap=map
 }).catch(()=>{if(current())target.replaceChildren(node('p','La carte n’a pas pu être chargée. Les fiches des lieux localisés restent accessibles dans le catalogue.'),button('Réessayer',()=>{disposeExplorerMap();target.remove();render()}),button('Voir les fiches',()=>launch.click()))})
}
// V16.5: shared atlas place preview and full detail in the same dialog.
function explorerPhoto(p,full=false){
 const wrap=node('div');wrap.className='ev165-photo';const photo=p.photo?.url&&!p.photo.regional?p.photo:null;
 if(!photo?.url||!online())return wrap;
 const link=safeLink('Agrandir la photo',photo.url);if(!link)return wrap;
 const img=node('img');img.alt=p.name;img.loading='eager';img.referrerPolicy='no-referrer';const urls=landscapeAlternatives(photo);let attempt=0;
 const next=()=>{if(attempt>=urls.length){wrap.replaceChildren();wrap.hidden=true;return}img.src=urls[attempt++]};img.onerror=next;
 link.className='ev165-photo-link';link.replaceChildren(img);link.setAttribute('aria-label','Agrandir '+p.name);wrap.append(link);
 const credit=node('small','Photo : '+(photo.author||'Auteur à vérifier')+' · '+(photo.license||'Licence à vérifier')+' · recadrage');credit.className='ev165-credit';const src=safeLink('Original',photo.file),lic=safeLink('Licence',photo.licenseUrl);if(src)credit.append(document.createTextNode(' · '),src);if(lic)credit.append(document.createTextNode(' · '),lic);wrap.append(credit);
 next();return wrap
}
function explorerCommonsURL(p){const aliases={'377':'Black Rock Viewpoint Phuket Pa Hin Dum','155':'Bua Thong Waterfalls','172':'Wat Ton Kwen','43':'Prasat Nakhon Luang','270':'Wat Ban Rai','354':'Khao Ngon Nak','365':'Bamboo Bay Koh Lanta','349':'Khao Mai Kaew Cave','157':'Muang On Cave','44':'Wat Phra Ngam','350':'Ko Rok','352':'Tung Yee Peng'};return aliases[p.id]||String(p.name).replace(/\s*\([^)]*\)/g,'').trim()}
function explorerPhotoNorm(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function explorerPhotoMatches(p,entry){
 const name=explorerPhotoNorm(explorerCommonsURL(p)),province=explorerPhotoNorm(p.province);
 const title=explorerPhotoNorm(entry.title),description=explorerPhotoNorm(entry.description),categories=explorerPhotoNorm(entry.categories);
 const includes=(text,part)=>(' '+text+' ').includes(' '+part+' ');
 // Require an explicit place name, never a generic province or a nearby landscape.
 const words=name.split(' ').filter(Boolean);
 if(name.length<5||words.length<2&&!province)return false;
 const named=includes(title,name)||includes(description,name)||includes(categories,name);
 if(!named)return false;
 if(entry.gps&&hasGPS({gps:entry.gps})&&hasGPS(p))return distanceKm(entry.gps,p.gps)<=3;
 // Geographic corroboration in metadata or a distinctive full name with a matching file title.
 return !!(province&&includes([title,description,categories].join(' '),province))||
  (words.length>=3&&name.length>=14&&includes(title,name)&&includes(categories,name));
}
const explorerPhotoCache=new Map();
async function lookupExplorerPhotos(p){
 if(!online())return [];
 const key=String(p.id)+':'+explorerCommonsURL(p);
 if(explorerPhotoCache.has(key))return explorerPhotoCache.get(key);
 const api=new URL('https://commons.wikimedia.org/w/api.php');const name=explorerCommonsURL(p).replace(/"/g,'');
 api.search=new URLSearchParams({action:'query',generator:'search',gsrsearch:'"'+name+'" '+p.province,gsrnamespace:'6',gsrlimit:'18',prop:'imageinfo|coordinates|categories',cllimit:'30',iiprop:'url|extmetadata|mime',iiurlwidth:'640',format:'json',origin:'*'}).toString();
 const plain=s=>new DOMParser().parseFromString(String(s||''),'text/html').body.textContent.trim();
 const request=(async()=>{
  let res=await guardedFetch(api,{credentials:'omit',signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error('photo request');let data=await res.json();
  if(!Object.keys(data.query?.pages||{}).length&&online()){api.searchParams.set('gsrsearch','"'+name+'"');res=await guardedFetch(api,{credentials:'omit',signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error('photo request');data=await res.json()}
  const found=[];const seen=new Set();
  for(const x of Object.values(data.query?.pages||{})){const i=x.imageinfo?.[0],m=i?.extmetadata;if(!i||!/^image\/(jpeg|png|webp)$/.test(i.mime)||!/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(i.thumburl||'')||!/^https:\/\/commons\.wikimedia\.org\//.test(i.descriptionurl||'')||!(/^(CC BY(?:-SA)? [1-4]\.[05]|CC0)$/i.test(plain(m?.LicenseShortName?.value))&&plain(m?.Artist?.value)&&/^https:\/\/creativecommons\.org\//.test(m?.LicenseUrl?.value||'')))continue;
   const c=x.coordinates?.[0],gps=c?[c.lat,c.lon]:null;
   const entry={title:String(x.title||''),description:plain(m?.ImageDescription?.value),categories:(x.categories||[]).map(c=>c.title).join(' '),gps};
   if(!explorerPhotoMatches(p,entry)||seen.has(i.descriptionurl)||i.descriptionurl===p.photo?.file)continue;
   seen.add(i.descriptionurl);found.push({title:entry.title,url:i.thumburl,file:i.descriptionurl,author:plain(m.Artist.value),license:plain(m.LicenseShortName.value),licenseUrl:m.LicenseUrl.value});if(found.length>=8)break
  }return found
 })();
 explorerPhotoCache.set(key,request);if(explorerPhotoCache.size>100)explorerPhotoCache.delete(explorerPhotoCache.keys().next().value);
 try{const found=await request;if(!found.length&&explorerPhotoCache.get(key)===request)explorerPhotoCache.delete(key);return found}catch(e){if(explorerPhotoCache.get(key)===request)explorerPhotoCache.delete(key);throw e}
}
function displayExplorerGallery(p,box,valid,{preview=false}={}){
 if(!valid()||!box.isConnected)return;
 if(!online()){box.replaceChildren(node('small','Photos supplémentaires disponibles avec Internet.'));return}
 box.setAttribute('aria-busy','true');box.replaceChildren(node('small','Chargement des photos du lieu…'));
 void lookupExplorerPhotos(p).then(images=>{
  if(!valid()||!box.isConnected)return;
  box.replaceChildren();const grid=node('div');grid.className='ev165-photo-grid';if(preview)grid.classList.add('ev194-preview-gallery');
  const empty=()=>{if(valid()&&box.isConnected&&!grid.childElementCount)box.replaceChildren(node('small',p.photo?.url?'Aucune photo supplémentaire identifiée pour ce lieu.':'Aucune photo de ce lieu identifiée pour le moment.'))};
  for(const item of images.slice(0,preview?2:8)){const fig=node('figure'),src=safeLink('Agrandir la photo',item.file);if(!src)continue;
   const img=node('img');img.src=item.url;img.alt=p.name;img.loading=preview?'eager':'lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{fig.remove();empty()};src.replaceChildren(img);src.setAttribute('aria-label','Agrandir '+p.name);
   const caption=node('figcaption',item.author+' · ');const lic=safeLink(item.license,item.licenseUrl);if(lic)caption.append(lic);fig.append(src,caption);grid.append(fig)
  }if(grid.childElementCount){box.append(grid,node('small','Photos identifiées par leur nom et leurs métadonnées Wikimedia Commons.'))}else empty()
 }).catch(()=>{if(valid()&&box.isConnected){box.replaceChildren(node('small','Les photos n’ont pas pu être chargées.'));const retry=button('Réessayer',()=>displayExplorerGallery(p,box,valid,{preview}));retry.className='secondary';box.append(retry)}}).finally(()=>{if(box.isConnected)box.removeAttribute('aria-busy')})
}
function openExplorerPlace(p,current){
 if(!current()||!p||!/^\d{1,8}$/.test(String(p.id)))return;
 closeExplorerPlace();
 const request=explorerRequest,d=node('dialog');d.id='evasion-place-dialog';d.className='v16-place-dialog ev163-place-dialog ev165-preview';d.setAttribute('aria-labelledby','ev165-place-title');
 const valid=()=>current()&&request===explorerRequest&&d.isConnected&&d.open;
 let page=0;
 const top=node('div');top.className='v16-place-head ev165-place-head';const back=button('←',()=>renderPage(false));back.className='secondary ev165-back';back.setAttribute('aria-label','Revenir à l’aperçu');back.hidden=true;
 const title=node('h3',p.name);title.id='ev165-place-title';const close=button('×',()=>d.close());close.className='secondary';close.setAttribute('aria-label','Fermer la fiche');top.append(back,title,close);d.append(top);
 const content=node('div');content.className='ev165-content';d.append(content);
 const actions=node('div');actions.className='ev165-actions';d.append(actions);
 function makeFav(){const fav=button(favRow(p)?'♥ Retirer le favori':'♡ Favori partagé',async()=>{if(!valid()||!authorized||!online())return;await toggleAtlasFav(p,fav);if(fav.isConnected){fav.textContent=favRow(p)?'♥ Retirer le favori':'♡ Favori partagé';fav.setAttribute('aria-pressed',String(!!favRow(p)))}});fav.className='secondary';fav.setAttribute('aria-pressed',String(!!favRow(p)));return fav}
 function mapLinks(full=false){const links=node('div');links.className='hotel-links ev165-links';const map=safeLink('Localiser sur Google Maps',p.maps||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(hasGPS(p)?p.gps.join(','):p.loc||p.name+' Thailand'));if(map)links.append(map);if(full&&hasGPS(p)){const route=safeLink('Itinéraire GPS','https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(p.gps.join(',')));if(route)links.append(route)}return links}
 function renderPage(full){
  page=full?1:0;d.classList.toggle('ev165-full',full);d.classList.toggle('ev165-preview',!full);back.hidden=!full;content.replaceChildren();actions.replaceChildren();content.scrollTop=0;
  const meta=node('small',[p.region,p.province,p.cat].filter(Boolean).join(' · '));meta.className='ev165-meta';const cover=explorerPhoto(p,full);content.append(meta,cover);
  if(!full){if(!cover.childElementCount){const previewPhotos=node('div');previewPhotos.className='ev165-photo-results';content.append(previewPhotos);queueMicrotask(()=>displayExplorerGallery(p,previewPhotos,()=>valid()&&page===0,{preview:true}))}const desc=node('p',p.desc||'Description à compléter.');desc.className='ev165-preview-desc';content.append(desc);const cta=button('Voir la fiche détaillée →',()=>renderPage(true));cta.className='ev165-detail-cta';actions.append(cta,makeFav());return}
  const description=node('section');description.className='ev165-detail-section';description.dataset.tone='discovery';description.append(node('h4','Découvrir le lieu'),node('p',p.desc||'Description à compléter.'));
  if(p.loc)description.append(node('small',p.loc));content.append(description);
  const photos=node('section');photos.className='ev165-detail-section';photos.dataset.tone='photos';photos.append(node('h4','Photos du lieu'));
  const results=node('div');results.className='ev165-photo-results';photos.append(results);content.append(photos);
  queueMicrotask(()=>displayExplorerGallery(p,results,()=>valid()&&page===1));
  const practical=node('section');practical.className='ev165-detail-section';practical.dataset.tone='visit';practical.append(node('h4','Préparer la visite'),node('p','Horaires, tarifs, accès et conditions de visite restent à vérifier auprès des sources.'));
  if(p.verify)practical.append(node('small',p.verify));
  const precision={site:'Position publiée du site',zone:'Repère de zone, non exact',indicatif:'Position indicative',acces:'Point de départ ou accès',lien_documente:'Lien cartographique documenté'};
  practical.append(node('p',hasGPS(p)?(precision[p.gpsPrecision]||'Coordonnées documentées, précision à vérifier')+' : '+p.gps.join(', '):'GPS individuel à confirmer'));
  if(p.gpsAudit)practical.append(node('small',p.gpsAudit));practical.append(mapLinks(true));content.append(practical);
  const sources=node('section');sources.className='ev165-detail-section';sources.dataset.tone='sources';sources.append(node('h4','Sources et vérifications'));
  if(p.status)sources.append(node('p',p.status));if(p.audit)sources.append(node('small',p.audit));
  const links=node('div');links.className='hotel-links';for(const [label,url] of [['Source du lieu',p.source],['Source complémentaire',p.extra],['Source GPS',p.gpsSource]]){const link=safeLink(label,url);if(link)links.append(link)}sources.append(links);content.append(sources);
  const plan=atlasSchedule(p);content.append(plan);const schedule=button('＋ Ajouter au planning',()=>{plan.open=true;plan.scrollIntoView({block:'nearest',behavior:'smooth'})});schedule.className='ev165-detail-cta';actions.append(schedule,makeFav());
 }
 d.addEventListener('close',()=>{d.remove()},{once:true});document.body.append(d);renderPage(false);d.showModal()
}

// Contextual guidance based only on the itinerary and the existing curated catalogue.
function dayRecommendationContext(rows,day){
 const events=rows.filter(x=>['planning','transports','activites'].includes(x.section)&&x.status!=='Terminé').map(x=>({x,s:eventOnDay(x,day)})).filter(e=>e.s&&!e.s.parking);
 const transports=events.filter(e=>e.x.section==='transports');
 const spans=events.filter(e=>e.x.section!=='planning'&&e.s.from!==null&&e.s.to!==null).map(e=>[Math.max(480,e.s.from),Math.min(1260,e.s.to)]).filter(r=>r[1]>r[0]).sort((a,b)=>a[0]-b[0]);
 let occupied=0,last=480;for(const [start,end] of spans){if(end>last){occupied+=end-Math.max(start,last);last=end}}
 const unknown=events.some(e=>e.x.section!=='planning'&&(e.s.from===null||e.s.to===null));
 const travelDay=transports.length>0,packed=occupied>=360,restrict=travelDay||packed||unknown;
 return {travelDay,packed,unknown,occupied,restrict}
}
function contextRecommendationRows(rows,context){
 if(!context?.restrict)return rows;
 return rows.filter(p=>!/journée|demi.journée|safari|^[3-9]\s*[–-]/i.test(String(p[5]||''))&&!/\b(safari|snorkeling|excursion)\b/i.test(p[2]||''));
}
function comparisonLinks(kind,query){
 const q=encodeURIComponent(query);const providers=kind==='hotel'?[['Booking.com','https://www.booking.com/searchresults.fr.html?ss='+q],['Google Hotels','https://www.google.com/travel/hotels?q='+q]]:kind==='transport'?[['12Go','https://12go.asia/fr'],['Google Flights','https://www.google.com/travel/flights?hl=fr']]:[['GetYourGuide','https://www.getyourguide.com/s/?q='+q],['Viator','https://www.viator.com/searchResults/all?text='+q]];
 const box=node('div');box.className='v161-compare-links';for(const [label,url] of providers){const link=safeLink(label,url);if(link)box.append(link)}return box
}
function hotelRecommendationBlock(out,x){
 const panel=node('section');panel.className='v161-hotel-guide';
 const header=node('div');header.className='v161-context-heading';header.append(uiIcon('sparkles'),node('h3','À découvrir autour de cet hôtel'));panel.append(header);
 const location=hotelLocation(x),list=node('div');list.className='ev192-near-list';
 panel.append(node('p',location?'Sélection dans un rayon de 20 km autour de l’établissement, classée par distance à vol d’oiseau.':'Position précise de l’établissement non renseignée : aucune suggestion de proximité estimée.'),list);
 const near=button('Voir les lieux autour de cet hôtel →',()=>openHotelNearby(x));near.className='secondary v161-near';panel.append(near);out.append(panel);
 if(!location)return;
 if(location.source){const source=safeLink('Source de la position de l’hôtel',location.source);if(source)panel.append(source)}
 const g=networkGeneration,l=lockGeneration;
 const current=()=>panel.isConnected&&g===networkGeneration&&l===lockGeneration&&section==='hotels'&&!$('app').hidden;
 list.append(node('small','Recherche des lieux localisés…'));
 void getAtlas().then(places=>{if(!current())return;list.replaceChildren();const found=hotelNearbyPlaces(places,x,20).slice(0,4);for(const {p,km} of found){const row=node('article');row.className='ev192-near-card';row.append(node('strong',p.name),node('small',p.cat+' · '+km.toFixed(1)+' km à vol d’oiseau'));const open=button('Voir la fiche',()=>openExplorerPlace(p,current));open.className='secondary';row.append(open);const link=safeLink('Itinéraire depuis l’hôtel','https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(location.gps.join(','))+'&destination='+encodeURIComponent(p.gps.join(',')));if(link)row.append(link);list.append(row)}if(!found.length)list.append(node('small','Aucun lieu localisé dans ce rayon. Vous pouvez élargir la recherche dans Explorer.'))}).catch(()=>{if(current())list.replaceChildren(node('small','Catalogue indisponible. Réessayez depuis Explorer.'))})
}
function travelPreferenceScore(p,profile){
 if(!profile)return 0;
 const category={Nature:['nature','adventure'],Culture:['culture'],Insolite:['unusual','adventure'],Détente:['relax'],Gastronomie:['food'],Mer:['nature','relax'],'Shopping et design':['shopping']}[p[3]]||[];
 const romance=['ky-villa','cnx-evening','lanta-sunset','lanta-spa','bkk-river','bkk-rooftop','cnx-cook'].includes(p[0]);const tags=romance?[...category,'romance']:category;
 let score=tags.some(k=>profile.interests.includes(k))?3:0;
 if(profile.pace==='relaxed'&&p[3]==='Détente')score+=2;
 if(profile.pace==='active'&&['Nature','Insolite','Mer'].includes(p[3])&&p[5]!=='Soirée')score+=1;
 // Do not infer price from category: budget style is stored for future verified-price search.
 return score
}
function recommendationChoices(rows,region,limit,profile=null){return rows.filter(p=>(!region||p[1]===region)&&p[4]!==2&&!curatedMatches(p)).sort((a,b)=>(b[4]+travelPreferenceScore(b,profile))-(a[4]+travelPreferenceScore(a,profile))).slice(0,limit)}
function renderRecommendationShelf(out,{day=null,limit=3,heading='Pour vous',region=null,hotel=null,candidateRows=curatedActivities,allRegions=false,home=false}={}){
 const days=tripDays(),today=new Date().toLocaleDateString('sv-SE',{timeZone:tripProfile.zone});
 const nextDay=day||days.find(d=>d>=today&&curatedRegions[themeForDay(d)])||days.find(d=>curatedRegions[themeForDay(d)]);
 const scope=allRegions?null:region||(nextDay?themeForDay(nextDay):null);
 const context=day?dayRecommendationContext(items,day):null;const eligible=contextRecommendationRows(candidateRows,context);const chosen=recommendationChoices(eligible,curatedRegions[scope]?scope:null,limit,travelProfile);
 const shelf=node('section');shelf.className='v16-recommendations';const head=node('div');head.className='v16-rec-head';const title=node('div');const kicker=node('small',travelProfile?.interests.length||travelProfile&&travelProfile.pace!=='flexible'?'SÉLECTION PERSONNALISÉE':'SÉLECTION ÉVASION');kicker.className='v16-rec-kicker';title.append(kicker,node('h2',heading));const all=button('Tout voir →',()=>showExplorerSelection(curatedRegions[scope]?scope:'',allRegions?null:nextDay));all.className='v16-rec-all';head.append(title,all);shelf.append(head,node('p',hotel?'Suggestions pour la région de votre hôtel, distances et accès à vérifier.':home&&scope&&curatedRegions[scope]?'Une sélection pour '+curatedRegions[scope]+(day?' · '+hotelDateShort(day):'')+'. À adapter à vos envies et à votre planning.':day?'Des idées pour cette escale, à ajuster aux horaires de votre journée.':scope&&curatedRegions[scope]?'Des idées pour '+curatedRegions[scope]+', votre prochaine escale.':'Des expériences sélectionnées pour votre voyage à deux.'));if(context?.restrict){const note=node('div');note.className='v161-context-note';note.append(uiIcon('clock'),node('span',context.travelDay?'Journée de trajet : priorité aux expériences courtes, selon le temps réellement disponible.':context.packed?'Journée déjà chargée : priorité aux activités courtes.': 'Des horaires restent à préciser : ces idées ne constituent pas des créneaux libres confirmés.'));shelf.append(note)}
 const rail=node('div');rail.className='v16-rec-rail';
 for(const p of chosen){const [id,region,name,category,priority,duration,desc]=p;const card=node('article');card.className='v16-rec-card';card.dataset.region=region;const media=curatedMedia(id,region,category);const badge=node('span',priority===1?'Coup de cœur':category);badge.className='v16-rec-badge';media.append(badge);card.append(media);const body=node('div');body.className='v16-rec-body';body.append(node('small',curatedRegions[region]+' · '+duration),node('h3',name),node('p',desc));
 const price=curatedVerified[id]?.[0];if(!home)body.append(node('small',price||'Budget et disponibilité à vérifier'));const why=node('small',hotel?'Sélection dans la même région · trajet à vérifier':context?.restrict?'Option courte à envisager, sans garantie de créneau':priority===1?'Coup de cœur pour votre voyage à deux':'Une alternative selon vos envies');why.className='v161-why';body.append(why);if(hotel&&p[7]){const link=safeLink('Calculer le trajet depuis l’hôtel','https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(hotel.title+' Thailand')+'&destination='+encodeURIComponent(p[7]+' Thailand'));if(link)body.append(link)}const b=button('Voir les détails',()=>{showExplorerSelection(region,allRegions?null:nextDay);requestAnimationFrame(()=>{const target=document.querySelector('[data-experience-id="'+id+'"]');target?.scrollIntoView({block:'start',behavior:'smooth'})})});b.className='v16-rec-action';body.append(b);card.append(body);rail.append(card)}
 if(!chosen.length)rail.append(node('p',context?.restrict?'Aucune idée courte supplémentaire dans cette sélection. Consultez Explorer pour préparer une autre journée.':'Aucune autre idée prioritaire pour cette escale. Retrouvez le catalogue dans Explorer.'));
 shelf.append(rail);const foot=node('small',home?'Sélection éditoriale adaptée à votre itinéraire. Disponibilités à vérifier.':'Sélection éditoriale adaptée au planning · pas de génération IA en direct ni de disponibilité vérifiée.');foot.className='v16-rec-foot';shelf.append(foot);out.append(shelf)
}
function renderTravelAction(out){
 const row=items.filter(x=>['transports','checklist','activites'].includes(x.section)&&['À organiser','En attente'].includes(x.status)).sort((a,b)=>(a.day||'9999').localeCompare(b.day||'9999'))[0];if(!row)return;
 const card=node('div');card.className='v16-travel-action';const copy=node('span');copy.append(node('small','À ANTICIPER'),node('strong',row.title),node('small',row.day?hotelDateShort(row.day):'À planifier avant le départ'));const b=button('Voir →',()=>openPendingItem(row));b.className='secondary';card.append(uiIcon(sectionVisuals[row.section][0]),copy,b);out.append(card);if(row.section==='transports'&&online()){const compare=node('details');compare.className='v161-compare v161-travel-compare';compare.append(node('summary','Comparer les options de transport'),node('small','Outils de recherche : vérifiez les horaires et les conditions du trajet.'),comparisonLinks('transport',''));out.append(compare)}
}
const sections={home:'Accueil',planning:'Planning',hotels:'Hôtels',transports:'Transports',budget:'Budget',checklist:'Checklist',activites:'Activités',atlas:'Explorer',infos:'Infos pratiques',documents:'Documents'};
let client,section='home',editing=null,items=[],epoch=0,selectedHotelId=null,hotelReturnDay=null,selectedHomeStop=null,hotelReturnStop=null;
function node(tag,text){const n=document.createElement(tag);if(text!=null)n.textContent=text;return n}
function button(label,fn){const b=node('button',label);b.type='button';b.onclick=fn;return b}
let editingRevision=null,formGeneration=0,savePending=false,budgetEditReturn=null;let checklistDoneOpen=false;
function reset(){$('itemForm').querySelector('.ev199-import')?.remove();editorActivityTiming?.wrap.remove();editorActivityTiming=null;formGeneration++;editingRevision=null;editing=null;budgetEditReturn=null;$('itemForm').reset();$('editor').hidden=true}
function lock(){restoreInternetControl();cancelAutofillLogin();personalProfileEpoch++;travelProfile=null;travelProfileEpoch++;personalProfile=null;profilePrompted=false;selectedHomeStop=null;hotelReturnStop=null;closeAccount();accountEmail='';viewerKey='device';closeExplorerPlace();disposeExplorerMap();nativeRowsReady=false;budgetLoadError=false;nativeSyncGeneration++;closeReminderCenter();window.CarnetOffline?.clearAutoSession();checklistDoneOpen=false;lockGeneration++;unlockSequence++;$('local-pass').value='';$('password').value='';authorized=false;localSession=false;for(const c of requests)c.abort();requests.clear();nearHotelId='';budgetCategory=budgetCurrency=budgetPayment=budgetQuery='';budgetAuditMode='total';budgetOpenGroups.clear();budgetOpenRows.clear();budgetSort='date';budgetToolsOpen=budgetAuditOpen=budgetFiltersOpen=false;clearDocUrls();selectedDay=null;openDayEvents.clear();selectedHotelId=null;epoch++;$('file').value='';items=[];reset();$('items').replaceChildren();$('files').replaceChildren();$('totals').replaceChildren();$('app').hidden=true;$('login').hidden=false}
function fail(error){msg(error?.message||'Une erreur est survenue.')}
async function recheckMembership(){if(!online()||!authorized||!client||memberCheckPending)return;const active=client,g=networkGeneration,l=lockGeneration;memberCheckPending=true;try{const result=await active.rpc('is_trip_member');if(active!==client||g!==networkGeneration||l!==lockGeneration||!authorized||!online())return;if(result.error)return;if(result.data!==true){if(nativeBridge())void nativeCall('clear').catch(()=>{});lock();updateLogin();try{await active.auth.signOut({scope:'local'})}catch{}msg('Accès au carnet retiré. Reconnectez-vous avec un compte autorisé.')}}catch{}finally{memberCheckPending=false}}
async function sessionCheck(credentials=null){if(!online()||!client)return;authorized=false;const token=++epoch;const {data,error}=await client.auth.getSession();if(token!==epoch)return;if(error){lock();fail(error);return}if(!data.session){lock();return}const result=await client.rpc('is_trip_member');if(token!==epoch)return;if(result.error){if(online()){lock();updateLogin();msg('Impossible de vérifier les droits du compte. Reconnectez-vous.')}return}if(result.data!==true){if(nativeBridge())void nativeCall('clear').catch(()=>{});lock();await client.auth.signOut();msg('Ce compte n’est pas autorisé.');return}if(viewerKey!==data.session.user.id){personalProfileEpoch++;travelProfile=null;travelProfileEpoch++;personalProfile=null;profilePrompted=false}viewerKey=data.session.user.id;accountEmail=data.session.user.email||'';authorized=true;localSession=false;$('login').hidden=true;$('app').hidden=false;if(credentials){const owner=data.session.user.id,l=lockGeneration,g=networkGeneration;await window.CarnetOffline.prepareAutoCopy(credentials.password,owner,()=>l===lockGeneration&&g===networkGeneration&&online()&&authorized);if(l!==lockGeneration||g!==networkGeneration||!authorized||!online())return}await reload();if(online()&&authorized){void loadTravelProfile();await loadPersonalGreeting()}}
let reloadPending=null, reloadQueued=false, budgetLoadError=false;
function completeTripRows(data,count){return Array.isArray(data)&&Number.isSafeInteger(count)&&count>=0&&data.length===count&&data.every(x=>x&&typeof x.id==='string'&&x.id.length>0)&&new Set(data.map(x=>x.id)).size===data.length}
async function reload(force=true){
 if(!online()||!authorized||!client)return;
 if(reloadPending){if(force)reloadQueued=true;return reloadPending}
 const active=client,g=networkGeneration,l=lockGeneration,token=++epoch;
 const current=()=>active===client&&g===networkGeneration&&l===lockGeneration&&token===epoch&&online()&&authorized;
 reloadPending=(async()=>{try{
 const {data,error,count}=await active.from('trip_items').select('*',{count:'exact'}).order('day',{ascending:true,nullsFirst:false}).order('title').order('id');
 if(!current())return;if(error)throw error;if(!completeTripRows(data,count))throw Error('Synchronisation incomplète');
 if(!data.length&&items.length)throw Error('Réponse vide inattendue');
 const hadLoadError=budgetLoadError;budgetLoadError=false;const next=data;await window.CarnetOffline.syncAutoCopy(next,current);if(!current())return;nativeRowsReady=true;if(!force&&!hadLoadError&&JSON.stringify(items)===JSON.stringify(next)){if(nativeBridge()&&!reminderPrefs.synced)void syncNativeReminders();return}items=next;if(nativeBridge())void syncNativeReminders();
 if(!$('editor').hidden)return;render();
 }catch(e){if(current()){const newlyFailed=!budgetLoadError;budgetLoadError=true;if(section==='budget'&&$('editor').hidden&&newlyFailed)render();}if(current()&&force){msg('Impossible d’actualiser le carnet. Les données déjà affichées sont conservées. Réessayez.');if(!$('items').childElementCount&&$('editor').hidden){const again=button('Réessayer le chargement',()=>reload(true));again.className='secondary';$('items').append(node('p','Le carnet n’a pas pu être chargé.'),again)}}}})();
 try{await reloadPending}finally{reloadPending=null;const queued=reloadQueued;reloadQueued=false;if(queued&&online()&&authorized)await reload(true)}
}
function money(value,currency){return new Intl.NumberFormat('fr-FR',{style:'currency',currency}).format(value)}
function costSummary(out){const costRows=items.filter(x=>['hotels','transports','budget','activites'].includes(x.section)&&x.amount!=null);out.append(node('h2','Budget global renseigné'));for(const c of ['EUR','THB','USD']){const group=costRows.filter(x=>x.currency===c);if(!group.length)continue;const sum=group.reduce((a,x)=>a+Number(x.amount),0);const confirmed=group.filter(x=>['Confirmé','Terminé'].includes(x.status)).reduce((a,x)=>a+Number(x.amount),0);out.append(node('h3',money(sum,c)),node('small','Réservations confirmées et éléments terminés : '+money(confirmed,c)+' · autres montants : '+money(sum-confirmed,c)))}out.append(node('p','Montants renseignés uniquement. Une réservation confirmée ne signifie pas nécessairement qu’elle est payée. Ajouter dans Budget uniquement les dépenses non déjà comptabilisées ailleurs.'))}

const sectionVisuals={home:['home','Votre voyage','Retrouvez toutes les étapes de votre escapade.'],planning:['calendar','Notre itinéraire','Un jour à la fois, toutes les étapes au même endroit.'],hotels:['bed','Nos escales','Choisissez vos dates pour découvrir votre hôtel.'],transports:['car','Nos déplacements','Vols, transferts et trajets dans l’ordre du voyage.'],budget:['wallet','Notre budget','Dépenses, paiements et montants à vérifier.'],checklist:['check','Nos préparatifs','Retrouvez ce qui reste à faire avant le départ.'],activites:['sparkles','Nos expériences','Retrouvez les activités prévues et vos idées.'],atlas:['pin','Explorer la Thaïlande','Inspirez-vous, trouvez des lieux et ajoutez-les au planning.'],infos:['note','Infos pratiques','Les informations utiles, à portée de main.'],documents:['document','Nos documents','Vos justificatifs, dans votre espace privé.']};
const extraIcons={mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',user:'<circle cx="12" cy="8" r="3.5"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',plane:'<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>',home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m4 4h3m4 0h3m-10 4h3"/>',wallet:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M21 10h-6a2 2 0 0 0 0 4h6m-5-2h.1"/>',check:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',menu:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',chevron:'<path d="m9 6 6 6-6 6"/>'};
function uiIcon(name){if(!extraIcons[name])return hotelIcon(name);const wrap=node('span');wrap.className='hotel-icon';wrap.setAttribute('aria-hidden','true');wrap.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+extraIcons[name]+'</svg>';return wrap}
function uiHeading(id,title,description){const box=node('div');box.className='ui-heading';box.dataset.headingSection=id;const row=node('div');row.className='ui-heading-row';row.append(uiIcon(sectionVisuals[id]?.[0]||'note'),node('h2',title||sectionVisuals[id]?.[1]||sections[id]));box.append(row);const sub=description??sectionVisuals[id]?.[2];if(sub)box.append(node('p',sub));return box}
function uiNotes(a,x){const text=displayNotes(x);if(!text)return;const box=node('div');box.className='ui-note-grid';const lines=displayTextParts(text).filter(line=>x.section!=='transports'||!(/^(?:Heure\s*:\s*(?:[01]\d|2[0-3]):[0-5]\d|Durée\s*:\s*\d{1,6}\s*min)\s*$/u.test(line)));for(const line of lines){const match=displayTextPair(line);const row=node('div');row.className='ui-note-row';if(match&&!/^https?$/i.test(match[1])){row.append(node('small',match[1]),node('p',match[2]));}else row.append(node('p',line));box.append(row)}if(box.childElementCount)a.append(box)}
function uiStatus(x){const b=node('span',x.status);b.className='status '+(['Confirmé','Terminé'].includes(x.status)?'ready':x.status==='En attente'?'waiting':'');return b}
function uiProgress(done,total){const bar=node('div');bar.className='progress';bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Progression');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');const val=total?Math.round(done/total*100):0;bar.setAttribute('aria-valuenow',String(val));const fill=node('span');fill.style.width=val+'%';bar.append(fill);return bar}
function uiNav(){const nav=$('nav');nav.replaceChildren();const primary=['home','atlas','planning','hotels'];const tripSections=['planning','transports','checklist','documents','budget'];const selectedPrimary=tripSections.includes(section)?'planning':section==='activites'?'atlas':section;const rail=node('div');rail.className='nav-rail';const extras=node('div');extras.className='nav-extras';extras.id='nav-extras';extras.hidden=true;function tab(id){const b=button('',()=>navigate(id));b.className='nav-tab';b.dataset.navSection=id;b.append(uiIcon(sectionVisuals[id][0]),node('span',id==='planning'?'Mon voyage':sections[id]));const selected=primary.includes(id)?selectedPrimary===id:section===id;b.setAttribute('aria-pressed',String(selected));if(selected)b.setAttribute('aria-current','page');return b}for(const id of primary)rail.append(tab(id));const more=button('',()=>{extras.hidden=!extras.hidden;more.setAttribute('aria-expanded',String(!extras.hidden))});more.className='nav-tab nav-more';more.dataset.navSection=primary.includes(selectedPrimary)?'more':section;more.append(uiIcon('menu'),node('span',primary.includes(selectedPrimary)?'Plus':sections[section]));more.setAttribute('aria-label',primary.includes(selectedPrimary)?'Toutes les rubriques':'Toutes les rubriques · '+sections[section]);more.setAttribute('aria-controls',extras.id);more.setAttribute('aria-expanded','false');if(!primary.includes(selectedPrimary))more.classList.add('nav-current');rail.append(more);for(const id of ['budget','infos','transports','checklist','documents'])extras.append(tab(id));nav.append(rail,extras);nav.onkeydown=e=>{if(e.key==='Escape'&&!extras.hidden){extras.hidden=true;more.setAttribute('aria-expanded','false');more.focus()}};document.body.dataset.section=section}
function uiActionMenu(a,actions){const d=node('details');d.className='ui-manage';d.append(node('summary','Gérer cet élément'),actions);a.append(d)}

function validISODate(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&departureISO(d)===d}
function journeyDates(rows){
 const dates=rows.filter(x=>['planning','hotels','transports'].includes(x.section)&&validISODate(x.day)).map(x=>x.day);
 const ends=rows.filter(x=>x.section==='hotels'&&validISODate(x.day)).map(hotelEnd).filter(validISODate).concat(rows.filter(eventEligible).map(eventLastDay).filter(validISODate));
 const all=dates.concat(ends).sort();
 return {start:all[0]||null,end:all.at(-1)||null};
}

function inspectTrip(rows){
 const issues=[];
 const validDate=validISODate;
 const add=(label,row,group)=>issues.push({label,row,group});
 const stays=rows.filter(x=>x.section==='hotels').sort((a,b)=>String(a.day||'').localeCompare(String(b.day||'')));
 let previous=null;
 for(const x of stays){
  const end=hotelEnd(x);
  if(!validDate(x.day)||!validDate(end)||end<=x.day){add('Dates du séjour à vérifier',x,'Hébergements');continue}
  if(previous&&previous.end!==x.day)add(previous.end<x.day?'Nuit(s) sans hébergement entre deux séjours':'Chevauchement entre deux séjours',x,'Hébergements');
  if(!previous||end>previous.end)previous={end,x};
  if(x.status!=='Confirmé'&&x.status!=='Terminé')add('Réservation à confirmer',x,'Hébergements');
 }
 for(const x of rows){
  if(x.section==='transports'&&!isParking(x)){
   if(!validDate(x.day))add('Date du trajet non renseignée',x,'Transports');
   if(['À organiser','En attente'].includes(x.status))add('Trajet à finaliser',x,'Transports');
   if(['Confirmé','Terminé'].includes(x.status)&&/\b(vol|flight|avion|airasia|flight)\b/i.test(x.title)&&!scheduleMeta(x).start&&!/\b(?:[01]?\d|2[0-3])\s*(?:h|:)\s*[0-5]\d\b/i.test(String(x.notes||'')+' '+x.title))add('Horaire de vol à préciser',x,'Transports');
  }
  if(costSections.includes(x.section)&&['Confirmé','Terminé'].includes(x.status)){
   if(!validAmount(x.amount)||!currencies.includes(x.currency))add('Montant ou devise non renseignés',x,'Budget');
   else if(!paymentMeta(x))add('Paiement non renseigné',x,'Budget');
  }
 }
 return issues;
}
function renderTripAudit(out){
 const issues=inspectTrip(items),card=node('article');card.className='trip-audit';
 const title=node('div');title.className='ui-item-title';title.append(uiIcon('check'),node('h3','Contrôle du carnet'));card.append(title,node('small','Vérifications automatiques des données. Une alerte signale un point à contrôler, pas nécessairement une erreur.'));
 const details=node('details');details.append(node('summary',issues.length?issues.length+' '+(issues.length===1?'point à vérifier':'points à vérifier'):'Aucun point détecté'));
 if(!issues.length)details.append(node('p','Dates, statuts et montants contrôlés selon les données disponibles.'));
 for(const group of ['Hébergements','Transports','Budget']){
  const found=issues.filter(x=>x.group===group);if(!found.length)continue;
  details.append(node('h3',group+' · '+found.length));
  for(const issue of found){const row=node('div');row.className='trip-audit-row';const info=node('div');info.append(node('strong',issue.row.title),node('small',issue.label));if(issue.row.day)info.append(node('small',hotelDateShort(issue.row.day)));const go=button('Vérifier',()=>{if(group==='Budget'){budgetCategory='';budgetAuditMode='total';budgetAuditOpen=true;navigate('budget');const audit=$('budget-audit');if(audit){const wrap=audit.closest('details');if(wrap)wrap.open=true;audit.scrollIntoView({block:'start',behavior:'smooth'})}}else if(issue.row.section==='hotels')openHotel(issue.row.id);else if(online()&&authorized)editFromDay(issue.row);else navigate(issue.row.section)});go.className='secondary';row.append(info,go);details.append(row)}
 }
 card.append(details);out.append(card);
}


/* Destination artwork: original vector scenery, independent of the private booking data. */
const destinationThemes={
 khao:{name:'Khao Yai',sub:'Collines et nature',sky:'#eee6c7',sun:'#dfbb6f',far:'#8da99c',mid:'#84966b',near:'#244e3d',accent:'#3d6550'},
 ayutthaya:{name:'Ayutthaya',sub:'Temples et patrimoine',sky:'#f6c875',sun:'#fff0c1',far:'#d9a25c',mid:'#a76a45',near:'#663d37',accent:'#a64b37'},
 mae:{name:'Mae Kampong',sub:'Immersion en forêt',sky:'#d9e7d5',sun:'#f6e5a5',far:'#8aa697',mid:'#557c62',near:'#214a3a',accent:'#ba895e'},
 chiang:{name:'Chiang Mai',sub:'Culture et traditions',sky:'#f4d0a6',sun:'#ef996f',far:'#a9a8b7',mid:'#6c8974',near:'#42594b',accent:'#b7753e'},
 lanta:{name:'Koh Lanta',sub:'Plages et lagon',sky:'#fbe0b5',sun:'#efb080',far:'#76bbb6',mid:'#36999a',near:'#20666d',accent:'#e9c997'},
 bangkok:{name:'Bangkok',sub:'Ville et lumières',sky:'#c78da5',sun:'#ffcf9c',far:'#96728e',mid:'#82536f',near:'#50364f',accent:'#e2a36e'},
 airport:{name:'Aéroport',sub:'Ciel et voyage',sky:'#a5bfd8',sun:'#f3dfb2',far:'#7894b2',mid:'#566f96',near:'#263d5c',accent:'#d9e4ed'}
};
function destinationKey(value){const s=geoNorm(value).replace(/[-_]/g,' ');if(/airport|aeroport|suvarnabhumi|don mueang|\b(?:bkk|dmk)\b/.test(s)&&!/ten six hundred/.test(s))return 'airport';if(/ayutthaya|ayuthaya|bang pa.in/.test(s))return 'ayutthaya';if(/mae kampong|lazula/.test(s))return 'mae';if(/chiang mai|99 the heritage/.test(s))return 'chiang';if(/koh lanta|ko lanta|anda lanta|casa blanca/.test(s))return 'lanta';if(/khao\s*yai|civilai/.test(s))return 'khao';if(/bangkok|ten six hundred/.test(s))return 'bangkok';return null}
function hotelTheme(x){
 const address=hotelInfo(x?.notes).info.Adresse;
 const location=geoNorm([x?.title,address].filter(Boolean).join(' '));
 if(/suvarnabhumi|don[ -]?mueang|bangkok|\bbkk\b|\bdmk\b/.test(location)&&destinationKey(location)==='airport')return 'bangkok';
 return destinationKey(x?.title)||destinationKey(address)
}
function themeForDay(day){
 const plans=items.filter(x=>x.section==='planning'&&x.day===day);
 const keys=plans.map(x=>destinationKey(x.title));
 if(keys.includes('ayutthaya'))return 'ayutthaya';
 const stays=hotelsForDay(day),arrival=stays.find(h=>h.day===day),active=stays.find(h=>h.day<day&&hotelEnd(h)>day);
 const stayKey=hotelTheme(arrival||active);
 if(stayKey)return stayKey;
 const lastStay=stays.find(h=>hotelEnd(h)===day);
 if(lastStay&&['bangkok','airport'].includes(hotelTheme(lastStay)))return hotelTheme(lastStay);
 const flight=items.some(x=>x.section==='transports'&&x.day===day&&/\b(vol|flight|avion|décollage)\b/i.test(x.title||''));
 return keys.find(k=>k&&k!=='airport')||keys.find(Boolean)||(flight?'airport':hotelTheme(lastStay))||null
}
function destinationArt(key){const t=destinationThemes[key];if(!t)return null;const el=node('span');el.className='destination-art ev170-destination-light';el.dataset.destination=key;el.setAttribute('aria-hidden','true');return el}
function applyDestination(el,key){if(!destinationThemes[key])return;el.dataset.destination=key;const art=destinationArt(key);if(art)el.prepend(art)}
function destinationPhoto(key){if(key==='ayutthaya')return curatedPhoto('ayut-heritage');const name={khao:'Haew Suwat Waterfall',mae:'Mae Kampong',chiang:'Wat Lok Moli',lanta:'Long Beach',bangkok:'Wat Yan Nawa',airport:'Erawan Museum'}[key];return HOTEL_LANDSCAPES[name]||null}
function destinationMedia(key,photoOverride=undefined){const media=node('span');media.className='v12-destination-media';media.dataset.destination=key;const art=destinationArt(key);if(art)media.append(art);const photo=photoOverride===undefined?destinationPhoto(key):photoOverride;if(photo)attachHotelLandscape(media,photo);return media}
function destinationCredits(out){const panel=node('details');panel.className='destination-credits';panel.append(node('summary','Crédits des photos'));for(const photo of new Map([THAILAND_COVER_HD,...Object.keys(destinationThemes).map(destinationPhoto),...Object.values(dayAirportPhotos),...Object.values(HOTEL_LANDSCAPES),...Object.values(curatedExtraPhotos)].filter(p=>p?.file).map(p=>[p.file,p])).values()){const row=node('div');row.className='destination-credit-row';row.append(node('strong',photo.name),node('small',photo.author+' · '+photo.license+' · recadrage'));const links=node('div');links.className='hotel-links';for(const [label,url] of [['Photo originale',photo.file],['Licence',photo.licenseUrl]]){const link=safeLink(label,url);if(link)links.append(link)}if(links.childElementCount)row.append(links);panel.append(row)}out.append(panel)}
function renderEscapes(out){
 const days=tripDays(),groups=new Map();
 for(const day of days){const key=themeForDay(day);if(!key)continue;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(day)}
 if(!groups.size)return;
 const section=node('section');section.className='destination-section';
 const heading=node('div');heading.className='destination-section-heading';heading.append(node('h2','Nos univers de voyage'),node('small',groups.size+' ambiances'));section.append(heading,node('small','Choisissez une escale pour ouvrir son planning.'));
 const rail=node('div');rail.className='destination-rail';rail.tabIndex=0;rail.setAttribute('aria-label','Univers de voyage');
 const today=new Date().toLocaleDateString('sv-SE');
 for(const [key,dates] of groups){const t=destinationThemes[key],target=dates.find(d=>d>=today)||dates[0];
 const b=button('',()=>{selectedDay=target;navigate('planning')});b.className='destination-card';b.dataset.destination=key;
 b.setAttribute('aria-label',t.name+' : ouvrir le planning du '+hotelDateShort(target));
 b.append(destinationMedia(key));const copy=node('span');copy.className='destination-caption';
 const label=dates.length===1?hotelDateShort(dates[0]):Math.round((Date.parse(dates.at(-1))-Date.parse(dates[0]))/86400000)+1===dates.length?hotelDateShort(dates[0])+' – '+hotelDateShort(dates.at(-1)):dates.map(hotelDateShort).join(' · ');
 copy.append(node('strong',t.name),node('small',t.sub),node('small',label));b.append(copy);rail.append(b)}
 const controls=node('div');controls.className='destination-controls';
 const prev=button('‹',()=>rail.scrollBy({left:-Math.max(rail.clientWidth*.8,150),behavior:'smooth'}));prev.setAttribute('aria-label','Escales précédentes');
 const next=button('›',()=>rail.scrollBy({left:Math.max(rail.clientWidth*.8,150),behavior:'smooth'}));next.setAttribute('aria-label','Escales suivantes');
 controls.append(prev,next);heading.append(controls);section.append(rail);out.append(section);
 const update=()=>{prev.disabled=rail.scrollLeft<2;next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;controls.hidden=rail.scrollWidth<=rail.clientWidth+2};
 rail.addEventListener('scroll',update,{passive:true});requestAnimationFrame(update);

}
function renderNextStop(out){
 const today=new Date().toLocaleDateString('sv-SE');
 const next=tripDays().find(day=>day>=today&&themeForDay(day)&&themeForDay(day)!=='airport')||tripDays().find(day=>day>=today&&themeForDay(day));if(!next)return;
 const key=themeForDay(next),t=destinationThemes[key];const b=button('',()=>{selectedDay=next;navigate('planning')});b.className='next-stop';b.dataset.destination=key;
 b.append(destinationMedia(key));const copy=node('span');copy.className='next-stop-copy';copy.append(node('small',next===today?'Aujourd’hui':'Prochaine escale'),node('strong',t.name),node('small',hotelDateShort(next)+' · '+t.sub));b.append(copy,uiIcon('chevron'));out.append(b)
}

// V16.7 — home: one trip phase, one useful next-action group.
function homeTripContext(start,end,today,days,themeFor){
 const valid=validISODate(start)&&validISODate(end)&&start<=end&&validISODate(today);
 const phase=!valid?'empty':today<start?'prepare':today>end?'complete':'stay';
 const day=phase==='prepare'?start:phase==='stay'?today:null;
 const theme=day?themeFor(day):null;
 const recommendationDay=day?(days.find(d=>d>=day&&d<=end&&curatedRegions[themeFor(d)])||null):null;
 return {start:valid?start:null,end:valid?end:null,today,phase,day,theme,recommendationDay};
}
function homeDayRows(rows,day){
 return rows.filter(x=>['transports','activites'].includes(x.section)&&x.status!=='Terminé')
 .map(x=>({x,s:eventOnDay(x,day)})).filter(e=>e.s&&!e.s.parking)
 .sort((a,b)=>(a.s.from??1441)-(b.s.from??1441)||String(a.x.title||'').localeCompare(String(b.x.title||''),'fr'));
}
function homePendingRows(rows){
 return rows.filter(x=>['En attente','À organiser'].includes(x.status)&&['transports','checklist','activites'].includes(x.section))
 .sort((a,b)=>(a.day||'9999').localeCompare(b.day||'9999')||String(a.title||'').localeCompare(String(b.title||''),'fr'));
}
function renderHomeDay(out,context){
 if(context.phase!=='stay')return;
 const day=context.day,card=node('section');card.className='ev167-day-card';
 const head=node('div');head.className='ev167-section-head';const title=node('div');
 const kicker=node('small','AUJOURD’HUI');kicker.className='ev167-kicker';title.append(kicker,node('h2',dateLabel(day)));
 const go=button('Voir la journée',()=>{selectedDay=day;navigate('planning')});go.className='ev167-text-action';head.append(title,go);card.append(head);
 if(context.theme&&destinationThemes[context.theme])card.append(node('p',destinationThemes[context.theme].name+' · '+destinationThemes[context.theme].sub));
 const plans=items.filter(x=>x.section==='planning'&&x.status!=='Terminé'&&eventOnDay(x,day));for(const x of plans){const row=button('',()=>{selectedDay=day;navigate('planning');const program=$('items').querySelector('.ev197-day-program');if(program)program.open=true;const target=Array.from($('items').querySelectorAll('[data-trip-item]')).find(el=>el.dataset.tripItem===String(x.id));if(target?.tagName==='DETAILS')target.open=true});row.className='ev167-day-row';row.dataset.sectionTile='planning';const copy=node('span');copy.append(node('small','Programme du jour'),node('strong',x.title));row.append(uiIcon('calendar'),copy,uiIcon('chevron'));card.append(row)}
 const events=homeDayRows(items,day);
 for(const {x,s} of events.slice(0,2)){const row=button('',()=>openPendingItem(x));row.className='ev167-day-row';row.dataset.sectionTile=x.section;const copy=node('span');copy.append(node('strong',x.title),node('small',eventSliceText(s)||'Horaire à préciser'));row.append(uiIcon(sectionVisuals[x.section][0]),copy,uiIcon('chevron'));card.append(row)}
 if(!events.length)card.append(node('p','Aucun transport ou activité restante enregistré pour cette journée.'));
 if(events.length>2)card.append(node('small',String(events.length-2)+' autre(s) événement(s) dans le planning.'));
 const stays=hotelsForDay(day).filter(x=>x.status!=='Terminé'&&x.day<=day&&(!hotelEnd(x)||day<hotelEnd(x)));
 const stay=stays.find(x=>x.day===day)||stays[0];
 if(stay){const row=button('',()=>openHotel(stay.id));row.className='ev167-day-row ev167-stay';row.dataset.sectionTile='hotels';const copy=node('span');copy.append(node('small',stay.day===day?'Arrivée à l’hôtel':'Votre hébergement'),node('strong',stay.title));row.append(uiIcon('bed'),copy,uiIcon('chevron'));card.append(row)}
 out.append(card);
}
function renderHomePending(out){
 const pending=homePendingRows(items);const panel=node('details');panel.className='home-pending ev167-pending';panel.open=pending.length>0;
 const summary=node('summary');const title=node('span');title.append(node('small','PRÉPARER SEREINEMENT'),node('strong','À organiser'));const count=node('b',String(pending.length));count.className='ev167-count';summary.append(title,count);panel.append(summary);
 if(!pending.length){panel.append(node('p','Aucune tâche en attente.'));out.append(panel);return}
 const list=node('div');list.className='home-pending-list';let expanded=false;
 function draw(){list.replaceChildren();for(const [i,x] of pending.slice(0,expanded?pending.length:3).entries()){const row=button('',()=>openPendingItem(x));row.className='home-pending-row';row.dataset.sectionTile=x.section;if(i===0)row.classList.add('ev167-priority');const copy=node('span');if(i===0)copy.append(node('small','À anticiper'));copy.append(node('strong',x.title),node('small',sections[x.section]+(x.day?' · '+hotelDateShort(x.day):'')+' · '+x.status));row.append(uiIcon(sectionVisuals[x.section][0]),copy,uiIcon('chevron'));list.append(row)}}
 panel.append(list);if(pending.length>3){const more=button('Voir les '+pending.length+' éléments',()=>{expanded=!expanded;draw();more.textContent=expanded?'Réduire la liste':'Voir les '+pending.length+' éléments';more.setAttribute('aria-expanded',String(expanded))});more.className='secondary pending-more';more.setAttribute('aria-expanded','false');panel.append(more)}
 if(pending[0].section==='transports'&&online()){const compare=node('details');compare.className='v161-compare v161-travel-compare';compare.append(node('summary','Comparer les options de transport'),node('small','Vérifiez les horaires et les conditions du trajet.'),comparisonLinks('transport',''));panel.append(compare)}
 draw();out.append(panel);
}
function renderHomeShortcuts(out){
 const card=node('section');card.className='ev169-shortcuts';const heading=node('h2','Mon espace voyage');card.append(heading);
 const grid=node('div');grid.className='ev169-shortcut-grid';
 for(const [id,label] of [['planning','Mon voyage'],['hotels','Hôtels'],['atlas','Explorer'],['budget','Budget'],['checklist','Préparatifs'],['documents','Documents'],['infos','Infos pratiques'],['transports','Transports']]){
  const b=button('',()=>navigate(id));b.dataset.shortcut=id;b.append(uiIcon(sectionVisuals[id][0]),node('span',label));grid.append(b)
 }card.append(grid);out.append(card)
}
function restoreInternetControl(){const sw=$('evasion-internet-control'),brand=document.querySelector('body>header .carnet-brand');if(sw&&brand&&sw.parentElement!==brand)brand.append(sw)}
function renderHome(out){
 restoreInternetControl();out.replaceChildren();
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:tripProfile.zone}),{start,end}=journeyDates(items),context=homeTripContext(start,end,today,tripDays(),themeForDay);
 const home=node('div');home.className='ev167-home';home.dataset.phase=context.phase;out.append(home);
 const hello=node('div');hello.className='ev1913-home-greeting';const greeting=node('h2');greeting.className='ev176-greeting';paintPersonalGreeting(greeting);hello.append(greeting);const sw=$('evasion-internet-control');if(sw)hello.append(sw);home.append(hello);
 const tripSwitch=button('Voyage actuel · Thaïlande 2027 ▾',()=>openTrips());tripSwitch.className='ev170-trip-switch';home.append(tripSwitch);
 renderDestinationIntro(home,context);
 if(context.phase==='prepare'){renderNextHotel(home);renderHomePending(home)}
 if(context.phase==='stay'){renderHomeDay(home,context);const tomorrow=new Date(Date.parse(today+'T00:00:00Z')+86400000).toISOString().slice(0,10);renderNextHotel(home,tomorrow)}
 if(context.phase==='empty'){const empty=node('section');empty.className='ev167-day-card';empty.append(node('h2','Préparer votre itinéraire'),node('p','Ajoutez vos dates et étapes dans le planning pour personnaliser cet accueil.'));home.append(empty)}
 if(context.phase==='complete'){const done=node('section');done.className='ev167-day-card';done.append(node('h2','Votre voyage'),node('p','Retrouvez votre itinéraire, vos réservations et vos documents dans les rubriques du carnet.'));home.append(done)}
 if(context.recommendationDay){const day=context.recommendationDay;renderRecommendationShelf(home,{day,region:themeForDay(day),heading:'Pour votre escale',home:true})}
 else if(context.phase==='prepare'||context.phase==='stay')renderRecommendationShelf(home,{heading:'Inspirations pour votre voyage',home:true});
 if(context.phase!=='prepare')renderHomePending(home);

 const refresh=button('Actualiser les informations',()=>reload());refresh.className='secondary ui-refresh';home.append(refresh)
}
const dateLabel=d=>d?new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}):'Sans date';
const icons={home:'⌂',planning:'▦',hotels:'⌑',transports:'✈',budget:'€',checklist:'✓',activites:'✦',atlas:'⌖',infos:'ⓘ',documents:'▤'};
let filters={query:'',status:''};
function navigate(id){closeDocumentPreview();selectedHomeStop=null;hotelReturnStop=null;closeExplorerPlace();if(id!=='atlas')disposeExplorerMap();atlasRenderSequence++;hotelReturnDay=null;selectedHotelId=null;section=id;filters={query:'',status:''};reset();render();window.scrollTo({top:0,behavior:'smooth'})}
function openPendingItem(x){
 if($('app').hidden||!items.some(item=>item.id===x.id))return;
 const inPlanning=(['transports','activites','planning'].includes(x.section)||isParking(x))&&x.day&&tripDays().includes(x.day);
 if(inPlanning)selectedDay=x.day;
 navigate(inPlanning?'planning':x.section);
 const target=Array.from($('items').querySelectorAll('[data-trip-item]')).find(el=>el.dataset.tripItem===String(x.id));
 if(!target)return;
 if(target.tagName==='DETAILS')target.open=true;
 target.classList.add('item-highlight');target.tabIndex=-1;
 target.focus({preventScroll:true});
 target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 setTimeout(()=>target.classList.remove('item-highlight'),2200);
}

const hotelKeys=['Image','Adresse','Départ','Prestations','Contact','Téléphone','E-mail','Site','Photos','Source','Horaires','À vérifier'];
function cleanDisplayText(value){return String(value??'').split(/\r?\n/).map(line=>{if(/^\s*(?:suivi paiement\s+v\d+(?:\.\d+)*\s*:|atlas-(?:lieu|favori)\s*:)/i.test(line))return '';if(/^\s*(?:version\s*|mise à jour\s*|import\s*|contrôle technique\s*)?v\d+(?:\.\d+)*\s*[.:;–-]?\s*$/i.test(line))return '';return line.replace(/[\t ]*[\[(]\s*(?:version\s*)?v\d+(?:\.\d+)*\s*[\])]/gi,'').replace(/(?<![\p{L}\p{N}/._-])(?:version\s+)?v\d+(?:\.\d+)*(?![\p{L}\p{N}/._-])/giu,'').replace(/[\t ]{2,}/g,' ').replace(/[\t ]+([:;,])/g,' $1').replace(/^\s*[:;–-]\s*/,'').trim()}).filter(Boolean).join('\n')}
function displayNotes(x){return cleanDisplayText(visibleNotes(x))}
function hotelInfo(notes){const info={},rest=[];for(const line of String(notes||'').split('\n')){if(line.startsWith('Suivi paiement V9 : '))continue;const i=line.indexOf(' : '),key=line.slice(0,i);if(i>0&&hotelKeys.includes(key))info[key]=line.slice(i+3).trim();else rest.push(line)}return {info,rest:rest.join('\n').trim()}}
function safeLink(label,url){if(!online())return null;try{const u=new URL(url);if(u.protocol!=='https:')return null;const a=node('a',label);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';a.className='hotel-link';return a}catch{return null}}
function hotelDateShort(value){const raw=String(value||'').trim();if(!raw)return 'à préciser';const iso=departureISO(raw);return iso?new Date(iso+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):raw}
function openHotel(id){hotelReturnStop=section==='home'?selectedHomeStop:null;selectedHomeStop=null;hotelReturnDay=section==='planning'?selectedDay:null;section='hotels';selectedHotelId=id;reset();render();window.scrollTo({top:0,behavior:'instant'});$('hotel-page-title')?.focus({preventScroll:true})}
function backToHotels(){const day=hotelReturnDay,stop=hotelReturnStop;hotelReturnDay=null;hotelReturnStop=null;selectedHotelId=null;if(stop){section='home';selectedHomeStop=stop;reset();render();window.scrollTo({top:0,behavior:'instant'});return}if(day){selectedDay=day;navigate('planning');return}reset();render();window.scrollTo({top:0,behavior:'instant'})}

const HOTEL_LANDSCAPES={"Haew Suwat Waterfall":{"name":"Haew Suwat Waterfall","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg/960px-Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg","file":"https://commons.wikimedia.org/wiki/File:Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg","author":"Vyacheslav Argenberg","license":"CC BY 4.0","licenseUrl":"https://creativecommons.org/licenses/by/4.0/"},"Sai Sorn Reservoir":{"name":"Sai Sorn Reservoir","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/4/46/1001_Khao_Yai_National_Park_3.jpg/960px-1001_Khao_Yai_National_Park_3.jpg","file":"https://commons.wikimedia.org/wiki/File:1001_Khao_Yai_National_Park_3.jpg","author":"BerryJ","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/"},"Mae Kampong":{"name":"Mae Kampong","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg/960px-%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg","file":"https://commons.wikimedia.org/wiki/File:%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg","author":"Zeuzcloud8","license":"CC BY 4.0","licenseUrl":"https://creativecommons.org/licenses/by/4.0/"},"Wat Lok Moli":{"name":"Wat Lok Moli","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Wat_Lok_Moli.jpg/960px-Wat_Lok_Moli.jpg","file":"https://commons.wikimedia.org/wiki/File:Wat_Lok_Moli.jpg","author":"Christophe95","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/"},"Mu Ko Lanta Lighthouse":{"name":"Mu Ko Lanta Lighthouse","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Mu_Ko_Lanta_National_Park.jpg/960px-Mu_Ko_Lanta_National_Park.jpg","file":"https://commons.wikimedia.org/wiki/File:Mu_Ko_Lanta_National_Park.jpg","author":"Kritchayathorn","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/"},"Wat Yan Nawa":{"name":"Wat Yan Nawa","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Wat_Yan_Nawa.jpg/960px-Wat_Yan_Nawa.jpg","file":"https://commons.wikimedia.org/wiki/File:Wat_Yan_Nawa.jpg","author":"Uthen Smantai","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0/"},"Erawan Museum":{"name":"Erawan Museum","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Erawan_Museum.jpg/960px-Erawan_Museum.jpg","file":"https://commons.wikimedia.org/wiki/File:Erawan_Museum.jpg","author":"Mike Behnken","license":"CC BY 2.0","licenseUrl":"https://creativecommons.org/licenses/by/2.0/"},"Long Beach":{"name":"Long Beach · Koh Lanta","url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Long_Beach_-_panoramio_%283%29.jpg/330px-Long_Beach_-_panoramio_%283%29.jpg","file":"https://commons.wikimedia.org/wiki/File:Long_Beach_-_panoramio_(3).jpg","author":"Luděk Chmurovský","license":"CC BY 3.0","licenseUrl":"https://creativecommons.org/licenses/by/3.0/"}};
function hotelLandscape(x){
 const title=geoNorm(x?.title||'');
 const theme=hotelTheme(x);
 const key=/suvarnabhumi|don[ -]?mueang|airport|aeroport/.test(title)?'Erawan Museum':/civilai/.test(title)?'Sai Sorn Reservoir':/casa blanca/.test(title)?'Long Beach':/anda lanta/.test(title)?'Mu Ko Lanta Lighthouse':({khao:'Haew Suwat Waterfall',mae:'Mae Kampong',chiang:'Wat Lok Moli',lanta:'Long Beach',bangkok:'Wat Yan Nawa',airport:'Erawan Museum'})[theme];
 return HOTEL_LANDSCAPES[key]||null;
}
const hotelPhotoPending=new Map();
async function hotelLandscapeBlob(photo){
 if(hotelPhotoPending.has(photo.url))return hotelPhotoPending.get(photo.url);
 const pending=(async()=>{
  let cache=null;try{cache=await caches.open('carnet-public-hotel-photos-v1');const hit=await cache.match(photo.url);if(hit&&hit.ok){const blob=await hit.blob();if(blob.type.startsWith('image/')&&blob.size>0)return blob}}catch{}
  if(!online())return null;
  try{const response=await guardedFetch(photo.url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))return null;const copy=response.clone();const blob=await response.blob();if(!blob.size||blob.size>6000000)return null;if(cache)try{await cache.put(photo.url,copy)}catch{}return blob}catch{return null}
 })();
 hotelPhotoPending.set(photo.url,pending);
 try{return await pending}finally{hotelPhotoPending.delete(photo.url)}
}
function landscapeAlternatives(photo){const urls=[photo.url];try{const u=new URL(photo.url);if(/^(thumb|upload)\.wikimedia\.org$/.test(u.hostname)&&u.pathname.includes('/thumb/')){u.hostname='upload.wikimedia.org';urls.push(u.href);const smaller=new URL(u);smaller.pathname=smaller.pathname.replace(/\/\d+px-/,'/330px-');if(!photo.hero)urls.push(smaller.href);const original=new URL(u);original.pathname=original.pathname.replace('/thumb/','/').replace(/\/\d+px-[^/]+$/,'');urls.push(original.href)}}catch{}return [...new Set(urls)]}

function attachHotelLandscape(orb,photo){
 if(!photo)return;
 orb.title=photo.name+' · Photo : '+photo.author+' · '+photo.license;
 const img=node('img');img.className='hotel-landscape';img.alt='';img.setAttribute('aria-hidden','true');img.decoding='async';img.referrerPolicy='no-referrer';
 let objectURL=null;const release=()=>{if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}};const urls=landscapeAlternatives(photo);let attempt=0;
 img.onload=()=>{if(photo.hero&&img.naturalWidth<960){next();return}if(orb.isConnected){orb.classList.add('landscape-ready');if(orb.classList.contains('ev1910-day-photo')||orb.classList.contains('ev1914-trip-photo'))updateDayPhotoInk(orb,img)}release()};
 const next=()=>{release();if(!orb.isConnected){img.remove();return}if(attempt>=urls.length){img.remove();orb.classList.remove('landscape-ready');return}const url=urls[attempt++];hotelLandscapeBlob({...photo,url}).then(blob=>{if(!orb.isConnected){img.remove();return}if(blob){objectURL=URL.createObjectURL(blob);img.src=objectURL}else if(online())img.src=url;else next()}).catch(next)};
 img.onerror=next;orb.prepend(img);Promise.resolve().then(next)
}
function hotelLandscapeCredit(a,x){
 const photo=hotelLandscape(x);if(!photo)return;
 const foot=node('div');foot.className='hotel-landscape-credit';foot.append(node('small','Photo de paysage utilisée en secours : '+photo.name+' · '+photo.author+' · '+photo.license+' · recadrage.'));
 const links=node('div');links.className='hotel-links';for(const [label,url] of [['Source de la photo',photo.file],['Licence',photo.licenseUrl]]){const link=safeLink(label,url);if(link)links.append(link)}if(links.childElementCount)foot.append(links);a.append(foot);
}

function hotelTileDate(startDate,endDate){
 const start=hotelDateShort(startDate),end=hotelDateShort(endDate);
 if(!endDate)return start+' · départ à préciser';
 const m=start.match(/^(\d{1,2})\s+(.+)$/),n=end.match(/^(\d{1,2})\s+(.+)$/);
 return m&&n&&m[2]===n[2]?m[1]+'–'+n[1]+' '+m[2]:start+' – '+end
}
function hotelTilePhoto(tile,x,info){
 const known=HOTEL_PUBLIC_PHOTOS.find(([name])=>x.title.toLowerCase().includes(name));
 const urls=[...new Set([...(known?.[2]||[]),info.Image].filter(Boolean))].filter(u=>{try{return new URL(u).protocol==='https:'}catch{return false}});
 const caption=node('small','Illustration de l’escale');caption.className='ev1610-photo-note';tile.append(caption);
 const fallback=()=>{const landscape=hotelLandscape(x);if(landscape){attachHotelLandscape(tile,landscape);caption.textContent='Paysage de la région'}};
 if(!online()||!urls.length){fallback();return}
 const img=node('img');img.className='ev1610-hotel-photo';img.alt='';img.setAttribute('aria-hidden','true');img.referrerPolicy='no-referrer';img.decoding='async';img.loading='lazy';
 let i=0;
 img.onload=()=>{if(tile.isConnected){tile.classList.add('hotel-photo-ready');caption.hidden=true}};
 img.onerror=()=>{if(!tile.isConnected)return;if(online()&&++i<urls.length){img.src=urls[i];return}img.remove();fallback()};
 tile.prepend(img);img.src=urls[i]
}
function hotelBubble(x,index){
 const {info}=hotelInfo(x.notes),end=hotelEnd(x)||info['Départ'],dates=hotelTileDate(x.day,end);
 const tile=button('',()=>openHotel(x.id));tile.className='hotel-bubble-tile ev1610-hotel-tile';tile.dataset.tone=String(index%4);
 tile.setAttribute('aria-label',x.title+' · '+dates+' · '+x.status);
 const theme=hotelTheme(x);if(theme)applyDestination(tile,theme);
 hotelTilePhoto(tile,x,info);
 if(['Confirmé','Terminé'].includes(x.status)){const mark=node('span','✓ '+x.status);mark.className='ev1610-hotel-status';tile.append(mark)}
 const copy=node('span');copy.className='ev1610-hotel-copy';
 const title=node('strong',x.title);title.className='ev1610-hotel-title';copy.append(title,node('small',dates));tile.append(copy);
 return tile
}
const HOTEL_PUBLIC_PHOTOS=[["chill hotel","https://www.chillhotelkhaoyai.com/about",["https://static.wixstatic.com/media/e46130_bbf1e65b8c6d43719ab3f09154963fed~mv2.jpg","https://pix8.agoda.net/hotelImages/79097217/0/f15313225bebbf315ecdc2328479a37c.jpg?ce=3&s=1024x768","https://pix10.agoda.net/hotelImages/79097217/0/ed7fb87bb8443be57a8e6ff9c8fd12d0.jpg?ce=3&s=1024x768"],"https://www.chillhotelkhaoyai.com/about"],["civilai","https://www.civilaihillkhaoyai.com/civ/?module=gallery",["https://ak-d.tripcdn.com/images/1mi12224x8xeohsxx60A4_W_640_0_R5_Q80.jpg?proc=source%2Ftrip","https://www.civilaihillkhaoyai.com/civ/gallery/ani-bird01s.jpg"],"https://www.civilaihillkhaoyai.com/civ/"],["lazula","https://www.hotels.com/ho3888057952/",["https://cf.bstatic.com/xdata/images/hotel/max1024x768/836432237.jpg?k=e0f45b3f20a550d3224b7e60d7877893fa84ce4073af65e2b6602b4fbfbb614d&o=","https://cf.bstatic.com/xdata/images/hotel/max1024x768/760164496.jpg?k=ea1ac6891351eb4cf38392c6a8cb7e6bebfccbe13449774bb058ae0ac9dc26a9&o=","https://s-light.tiket.photos/t/01E25EBZS3W0FY9GTG6C42E1SE/t_htl-dskt/tix-hotel/images-web/2025/09/04/c71230fb-7b0b-4e10-8efe-2eea0585e4ea-1756960502706-77197fd17df89f8a332c1d9ca8008a37.jpg"],"https://www.lannawildgroup.com/LaZuLa/695cc44d2389600013275865"],["99 the heritage","https://www.expedia.com/Chiang-Mai-Hotels-99-The-Heritage-Hotel.h15985491.Hotel-Information",["https://images.trvl-media.com/lodging/16000000/15990000/15985500/15985491/ba631c6b.jpg?impolicy=resizecrop&ra=fit&rw=297","https://www.99theheritagehotels.com/thailand/99-The-Heritage-Hotel-Pool-2-1.jpg"],"https://www.99theheritagehotels.com/"],["anda lanta","https://andalanta.com/resort/rooms/",["https://images.trvl-media.com/lodging/8000000/7070000/7062500/7062407/2b6aa2c8.jpg?h=800&impolicy=fcrop&quality=medium&w=1200","https://pix10.agoda.net/hotelImages/216/216200/216200_20032411220089667558.jpg?ca=10&ce=1&s=1024x"],"https://andalanta.com/"],["lanta casa blanca","https://www.lantacasablanca.com/accommodations/two-bedrooms-pool-villa",["https://www.lantacasablanca.com/images/2076x1600x1000.jpg","https://www.lantacasablanca.com/images/2075x1600x1000.jpg","https://www.lantacasablanca.com/images/2253.jpg"],"https://www.lantacasablanca.com/"],["ten six hundred","https://www.discoverasr.com/en/preference/thailand/ten-six-hundred-chao-phraya-bangkok-by-preference/klong-san-duplex-pool-suite",["https://www.discoverasr.com/content/dam/tal/media/images/properties/thailand/bangkok/ten-six-hundred-chao-phraya-bangkok-by-preference/gallery/amenities/PRCPB-floating-breakfast-bird-eye-view-01.jpg"],"https://www.discoverasr.com/en/preference/thailand/ten-six-hundred-chao-phraya-bangkok-by-preference"],["hyatt regency","https://www.hyatt.com/hyatt-regency/en-US/bkkrb-hyatt-regency-bangkok-suvarnabhumi-airport/gallery",["https://assets.hyatt.com/content/dam/hyatt/hyattdam/images/2025/03/31/0423/BKKRB-P0035-King-Bed.jpg/BKKRB-P0035-King-Bed.16x9.jpg?imwidth=2560","https://assets.hyatt.com/content/dam/hyatt/hyattdam/images/2025/01/22/0632/BKKRB-P0010-Outdoor-Swimming-Pool.jpg/BKKRB-P0010-Outdoor-Swimming-Pool.16x9.jpg?imwidth=1920"],"https://www.hyatt.com/hyatt-regency/fr-FR/bkkrb-hyatt-regency-bangkok-suvarnabhumi-airport"]];
const HOTEL_TEXT_GROUPS=[
 ['room','bed','Chambre & villa',/\b(chambre|villa|suite|lit|king|queen|twin|terrasse|balcon|vue|beachfront|garden|bungalow|room|pool villa|surface|m²|couchage)\b/i],
 ['food','food','Repas & petit-déjeuner',/\b(petit[- ]déjeuner|breakfast|demi[- ]pension|pension complète|repas|dîner|restaurant|bar|cuisine|buffet|pdj)\b/i],
 ['water','water','Piscine & bien-être',/\b(piscine|pool|spa|massage|jacuzzi|sauna|bien[- ]être|fitness|salle de sport)\b/i],
 ['arrival','clock','Arrivée & départ',/\b(check[- ]?in|check[- ]?out|arrivée|départ|réception|horaire|enregistrement|tardif|tardive)\b/i],
 ['transport','car','Transport & accès',/\b(transfert|navette|aéroport|taxi|parking|stationnement|chauffeur|ferry|bateau|transport)\b/i],
 ['terms','document','Conditions de réservation',/\b(annulation|rembours|paiement|acompte|prépay|prélev|caution|dépôt|confirmation|réserv[ée]|non remboursable|tarif|prix|montant|eur|thb|usd)\b|€/i],
 ['service','sparkles','Services & équipements',/\b(wifi|wi-fi|climatisation|ménage|blanchisserie|conciergerie|service|équipement|plage|jardin|activité|excursion|coffre|minibar)\b/i],
 ['other','note','Autres informations',/.*/]
];
const HOTEL_ICON_PATHS={bed:'<path d="M3 18v-8m18 8v-6a2 2 0 0 0-2-2H3m0 5h18M6 10V6h5v4"/>',food:'<path d="M5 3v7m4-7v7M3 3v4a4 4 0 0 0 8 0V3M7 11v10m13-18c-4 3-5 7-5 11h5m0-11v18"/>',water:'<path d="M12 3c-3 5-6 8-6 12a6 6 0 0 0 12 0c0-4-3-7-6-12Z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',car:'<path d="m5 11 2-5h10l2 5M3 17v-5l2-1h14l2 1v5H3Zm2 0v3m14-3v3M7 14h1m8 0h1"/>',document:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',sparkles:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',note:'<path d="M5 4h14v16H5zM8 8h8m-8 4h8m-8 4h5"/>',pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>'};
function hotelIcon(name){const wrap=node('span');wrap.className='hotel-icon';wrap.setAttribute('aria-hidden','true');wrap.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(HOTEL_ICON_PATHS[name]||HOTEL_ICON_PATHS.note)+'</svg>';return wrap}
function displayTextParts(text){return String(text||'').split(/\r?\n|(?:^|\s)[•●]\s*/u).map(t=>t.replace(/^\s*[-–]\s+/,'').trim()).filter(Boolean)}
function displayTextPair(line){return String(line).match(/^([\p{L}][^:\n]{0,47}?)\s*:\s+(.+)$/u)}
function hotelTextParts(text){return displayTextParts(text).flatMap(line=>line.split(/;\s+(?=[\p{L}][^:;]{0,38}\s*:\s+)/u)).map(t=>t.trim()).filter(Boolean)}
function hotelTextGroup(line){const normalized=line.normalize('NFD').replace(/[\u0300-\u036f]/g,'');const label=normalized.match(/^([^:]{1,48})\s*:\s*(.+)$/);const exact=[['room',/^(chambre|villa|suite|occupation|couchage|categorie|type de chambre|superficie|surface)$/i],['food',/^(repas|petit[- ]dejeuner|restauration|pension)$/i],['water',/^(piscine|spa|bien[- ]etre)$/i],['arrival',/^(arrivee|depart|check[- ]?in|check[- ]?out|horaires)$/i],['transport',/^(transfert|navette|transport|acces|parking)$/i],['terms',/^(annulation|paiement|plateforme|promotion|tarif|prix|montant|conditions|reservation)$/i],['service',/^(equipements|services|wifi)$/i]];if(label){const match=exact.find(([,re])=>re.test(label[1].trim()));if(match)return HOTEL_TEXT_GROUPS.find(g=>g[0]===match[0]);}const target=label?label[1]:normalized;return HOTEL_TEXT_GROUPS.find(([id,icon,title,re])=>id!=='other'&&re.test(target))||HOTEL_TEXT_GROUPS.find(([id,icon,title,re])=>id!=='other'&&(re.test(line)||re.test(normalized)))||HOTEL_TEXT_GROUPS[HOTEL_TEXT_GROUPS.length-1]}
function hotelTextCards(container,text){const groups=new Map();const unique=new Set();for(const line of hotelTextParts(cleanDisplayText(text))){if(/^GPS\s*:/i.test(line)||unique.has(line))continue;unique.add(line);const group=hotelTextGroup(line);if(!groups.has(group[0]))groups.set(group[0],[]);groups.get(group[0]).push(line)}const grid=node('div');grid.className='hotel-text-grid';for(const [id,icon,title] of HOTEL_TEXT_GROUPS){const lines=groups.get(id);if(!lines?.length)continue;const card=node('div');card.className='hotel-text-card';const heading=node('div');heading.className='hotel-text-heading';heading.append(hotelIcon(icon),node('h4',title));card.append(heading);for(const line of lines){const p=node('p');const parts=displayTextPair(line);if(parts&&!/^https?$/i.test(parts[1])){p.append(node('strong',parts[1]),node('span',parts[2]));p.className='hotel-text-pair'}else p.textContent=line;card.append(p)}grid.append(card)}if(grid.childElementCount)container.append(grid);return grid.childElementCount}

function hotelQuickOverview(x,info,end,targets){
 const panel=node('div');panel.className='hotel-quick-overview';
 const dates=node('div');dates.className='hotel-quick-dates';
 for(const [label,date] of [['Arrivée',x.day],['Départ',end]]){const cell=node('div');cell.append(node('small',label),node('strong',hotelDateShort(date)));dates.append(cell)}
 panel.append(dates);
 const dep=departureISO(end),nights=validISODate(x.day)&&dep?Math.round((Date.parse(dep)-Date.parse(x.day))/86400000):null;
 const facts=node('div');facts.className='hotel-quick-facts';if(nights>0)facts.append(node('span',nights+' nuit'+(nights>1?'s':'')));facts.append(uiStatus(x));panel.append(facts);
 const hours=node('div');hours.className='hotel-quick-hours';hours.append(uiIcon('clock'));const text=node('div');text.append(node('strong','Horaires d’arrivée et de départ'),node('p',info.Horaires||'Horaires à confirmer auprès de l’hôtel.'));hours.append(text);panel.append(hours);
 const actions=node('div');actions.className='hotel-quick-actions';
 function jump(label,icon,key){const b=button('',()=>{const dest=targets[key];if(!dest)return;if(dest.tagName==='DETAILS')dest.open=true;dest.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});dest.tabIndex=-1;dest.focus({preventScroll:true})});b.className='secondary';b.append(uiIcon(icon),node('span',label));actions.append(b)}
 const destination=hotelGPS(x)?.join(',')||x.title+' '+(info.Adresse||'Thailand');
 const maps=safeLink('','https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(destination));
 if(maps){maps.classList.add('hotel-quick-link');maps.append(uiIcon('pin'),node('span','Itinéraire'));actions.append(maps)}
 if(online()&&authorized)jump('Réservation','bed','reservation');
 jump('Contacts et accès','pin','practical');
 const around=button('',()=>openHotelNearby(x));around.className='secondary';around.append(uiIcon('sparkles'),node('span','À proximité'));actions.append(around);
 panel.append(actions);return panel
}
function hotelPanel(a,x){
 const {info,rest}=hotelInfo(cleanDisplayText(x.notes));const end=hotelEnd(x)||info['Départ'];a.classList.add('hotel-card','hotel-organized');a.dataset.hotelId=x.id;
 const meta=a.querySelector('.meta');const cover=node('div');cover.className='hotel-cover';cover.append(node('span','NOTRE ESCALE'),node('strong',x.title));applyDestination(cover,hotelTheme(x));a.prepend(cover);
 const known=HOTEL_PUBLIC_PHOTOS.find(([name])=>x.title.toLowerCase().includes(name));
 info.Site=info.Site||known?.[3];info.Photos=info.Photos||known?.[1];
 const urls=online()?[...new Set([...(known?.[2]||[]),info.Image].filter(Boolean))].filter(u=>safeLink('Photo',u)):[];
 const targets={};const overview=hotelQuickOverview(x,info,end,targets);cover.after(overview);const media=node('div');media.className='hotel-public-media';overview.after(media);
 const gallery=node('div');gallery.className='hotel-public-gallery';gallery.tabIndex=0;gallery.setAttribute('aria-label','Photos de '+x.title);media.append(gallery);
 const photoSource=safeLink('Galerie complète et source',known?.[1]||info.Photos||info.Site)||safeLink('Photos sur Google Maps','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(x.title+' Thailand'));
 const note=node('small','Photos de l’établissement · catégorie non garantie');const photoFoot=node('div');photoFoot.className='hotel-photo-foot';photoFoot.append(note);if(photoSource)photoFoot.append(photoSource);media.append(photoFoot);
 let failures=0;for(const url of urls){const image=node('img');image.className='hotel-official-photo';image.alt='Photo de '+x.title;image.referrerPolicy='no-referrer';image.decoding='async';image.loading='lazy';image.onerror=()=>{image.remove();if(++failures===urls.length){gallery.hidden=true;note.textContent='Photos distantes indisponibles'}};gallery.append(image);image.src=url}if(!urls.length){gallery.hidden=true;note.textContent=online()?'Photos non renseignées':'Photos disponibles en ligne'}
 function block(title){const el=node('div');el.className='hotel-section';const heading=node('div');heading.className='hotel-section-heading';heading.append(hotelIcon(title==='Notre séjour'?'clock':title==='Prestations de l’hôtel'?'sparkles':title==='Accès et informations pratiques'?'pin':'bed'),node('h3',title));el.append(heading);a.append(el);return el}
 const stay=block('Notre séjour');if(meta)meta.remove();const financial=node('div');financial.className='hotel-stay-dates';const amount=node('div');amount.append(node('small','Montant enregistré'),node('strong',validAmount(x.amount)&&currencies.includes(x.currency)?money(x.amount,x.currency):'À renseigner'));const payment=node('div');payment.append(node('small','Suivi du paiement'),node('strong',paymentState(x)));financial.append(amount,payment);stay.append(financial);
 const clean=hotelTextParts(rest).filter(l=>!/^GPS\s*:/i.test(l)&&!/^CONFIRMATION HÔTEL\s*$/i.test(l));
 if(clean.length){const desc=block('Détails de notre réservation');hotelTextCards(desc,clean.join('\n'))}
 if(info.Prestations){const amenities=block('Prestations de l’hôtel');hotelTextCards(amenities,info.Prestations.split(/;\s+/).join('\n'));const hint=node('small','Inclusions à confirmer avec la réservation.');hint.className='hotel-section-hint';amenities.append(hint)}
 reservationPanel(a,x);targets.reservation=a.querySelector('.reservation-panel');
 const practical=block('Accès et informations pratiques');targets.practical=practical;const actions=node('div');actions.className='hotel-links';const destination=hotelGPS(x)?.join(',')||x.title+' '+(info.Adresse||'Thailand');const maps=safeLink('Itinéraire GPS','https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(destination));if(maps)actions.append(maps);
 const site=safeLink('Site de l’hôtel',info.Site);if(site)actions.append(site);const gallerySite=safeLink('Galerie complète',info.Photos);if(gallerySite&&gallerySite.href!==site?.href)actions.append(gallerySite);const around=button('À découvrir autour de l’hôtel',()=>openHotelNearby(x));around.className='secondary';actions.append(around);
 if(info['Téléphone']){for(const phone of info['Téléphone'].split(/\s*[;,/]\s*|\s+(?=\+)/).filter(v=>/^\+?[\d ()-]{6,25}$/.test(v.trim()))){const link=node('a','Appeler '+phone.trim());link.href='tel:'+phone.replace(/[ ()-]/g,'');link.className='hotel-link';actions.append(link)}}
 if(online()&&info['E-mail']){for(const email of info['E-mail'].split(/\s*[;,]\s*/).filter(v=>/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(v)&&v.length<255)){const link=node('a','Envoyer un e-mail');link.href='mailto:'+email;link.className='hotel-link';actions.append(link)}}
 practical.append(actions);const details=node('dl');details.className='hotel-facts';for(const key of ['Adresse','Horaires','Contact','Téléphone','E-mail','À vérifier'])if(info[key]){const group=node('div');group.append(node('dt',key),node('dd',info[key]));details.append(group)}if(details.childElementCount)practical.append(details);const source=safeLink('Source des informations',info.Source);if(source)practical.append(source);hotelLandscapeCredit(practical,x);hotelRecommendationBlock(a,x);
}



let atlasData=null,atlasPromise=null;
let atlasFilter={query:'',province:'',cat:'',gps:false,photo:false,fav:false,limit:30};
function getAtlas(){if(atlasData)return Promise.resolve(atlasData);if(!atlasPromise)atlasPromise=(online()?guardedFetch('../index.html',{cache:'no-cache'}):caches.match(new URL('../index.html',location.href))).then(r=>{if(!r?.ok)throw Error('Atlas indisponible hors connexion');return r.text()}).then(html=>{const el=new DOMParser().parseFromString(html,'text/html').getElementById('dataset');if(!el)throw Error('Base atlas introuvable');const data=JSON.parse(el.textContent);if(!Array.isArray(data.places))throw Error('Base atlas invalide');atlasData=data.places.filter(isLocatableExplorerPlace);atlasGeo=data.geo||{};atlasCoords=data.coords||{};return atlasData}).catch(e=>{atlasPromise=null;throw e});return atlasPromise}
function atlasFavId(x){return 'atlas-favori:'+String(x.id)}
function isAtlasFav(x){return x.section==='infos'&&String(x.notes||'').startsWith('atlas-favori:')}
function favRow(p){return items.find(x=>isAtlasFav(x)&&x.notes===atlasFavId(p))}
async function favoriteUUID(p){const data=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(atlasFavId(p)));const hex=Array.from(new Uint8Array(data),x=>x.toString(16).padStart(2,'0')).join('').slice(0,32);return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20)}
function hasGPS(p){return Array.isArray(p.gps)&&p.gps.length===2&&p.gps.every(Number.isFinite)&&Math.abs(p.gps[0])<=90&&Math.abs(p.gps[1])<=180}
function isLocatableExplorerPlace(p){return hasGPS(p)&&!['zone','indicatif','non_confirme'].includes(p.gpsPrecision)}
async function toggleAtlasFav(p,b){b.disabled=true;try{const old=favRow(p);let result;if(old)result=await client.from('trip_items').delete().eq('id',old.id).eq('notes',atlasFavId(p));else result=await client.from('trip_items').upsert({id:await favoriteUUID(p),section:'infos',title:String(p.name).slice(0,250),status:'Confirmé',notes:atlasFavId(p)},{onConflict:'id',ignoreDuplicates:true});if(result.error)fail(result.error);else await reload()}catch(e){fail(e)}finally{b.disabled=false}}
let atlasRenderSequence=0;
async function renderAtlas(out){const run=++atlasRenderSequence,g=networkGeneration,l=lockGeneration;const current=()=>out.isConnected&&run===atlasRenderSequence&&g===networkGeneration&&l===lockGeneration&&section==='atlas'&&!$('app').hidden;out.replaceChildren(node('h2','Explorer la Thaïlande'),node('p','Chargement des lieux…'));try{const places=await getAtlas();if(!current())return;out.replaceChildren(node('h3',explorerView==='catalogue'?'Catalogue complet':'Lieux enregistrés et à proximité'),node('small',places.length+' lieux · '+places.filter(hasGPS).length+' GPS renseignés · '+places.filter(p=>p.photo?.url).length+' photos référencées'));const top=node('div');top.className='hotel-links';if(online()&&authorized){const full=button('Voir la carte interactive',()=>{explorerView='map';render()});full.className='secondary';top.append(full)}top.append(button('Actualiser les favoris',()=>reload()));out.append(top);
const controls=node('div');controls.className='atlas-controls';const q=node('input');q.type='search';q.placeholder='Nom, province, description…';q.setAttribute('aria-label','Rechercher un lieu');q.value=atlasFilter.query;controls.append(q);function dropdown(key,label,values){const sel=node('select');sel.setAttribute('aria-label',label);for(const v of ['',...values]){const opt=node('option',v||label);opt.value=v;sel.append(opt)}sel.value=atlasFilter[key];sel.onchange=()=>{atlasFilter[key]=sel.value;atlasFilter.limit=30;draw()};return sel}controls.append(dropdown('province','Toutes les provinces',[...new Set(places.map(p=>p.province).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'))),dropdown('cat','Toutes les catégories',[...new Set(places.map(p=>p.cat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'))));const checks=node('div');checks.className='atlas-checks';for(const [key,label] of [['fav','♥ Nos favoris'],['gps','GPS renseigné'],['photo','Avec photo']]){const l=node('label');const c=node('input');c.type='checkbox';c.checked=atlasFilter[key];c.onchange=()=>{atlasFilter[key]=c.checked;atlasFilter.limit=30;draw()};l.append(c,document.createTextNode(label));checks.append(l)}controls.append(checks);out.append(controls);const count=node('p');count.className='subtle';out.append(count);const near=node('select');near.setAttribute('aria-label','Rechercher autour d’un hôtel');const all=node('option','Tous les lieux');all.value='';near.append(all);for(const h of items.filter(x=>x.section==='hotels')){const o=node('option','Autour de '+h.title);o.value=h.id;near.append(o)}near.value=nearHotelId;near.onchange=()=>{nearHotelId=near.value;atlasFilter.limit=30;if(nearHotelId){atlasFilter.fav=false;const fav=checks.querySelector('input');if(fav)fav.checked=false}draw()};controls.append(near);const radius=node('select');radius.setAttribute('aria-label','Rayon autour de l’hôtel');for(const km of [5,10,20,40,60]){const o=node('option','Rayon : '+km+' km');o.value=String(km);radius.append(o)}radius.value=String(hotelRadius);radius.onchange=()=>{hotelRadius=Number(radius.value);atlasFilter.limit=30;draw()};controls.append(radius);const list=node('div');list.className='atlas-grid';const listHeading=node('h3','Lieux à découvrir');listHeading.className='atlas-list-heading';out.append(listHeading,list);const more=button('Afficher davantage',()=>{atlasFilter.limit+=30;draw()});out.append(more);const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function draw(){const hotel=items.find(x=>x.id===nearHotelId&&x.section==='hotels');let found=places.filter(p=>(!atlasFilter.province||p.province===atlasFilter.province)&&(!atlasFilter.cat||p.cat===atlasFilter.cat)&&(!atlasFilter.gps||hasGPS(p))&&(!atlasFilter.photo||p.photo?.url)&&(!atlasFilter.fav||favRow(p))&&norm([p.name,p.loc,p.province,p.cat,p.desc].join(' ')).includes(norm(atlasFilter.query)));radius.hidden=!hotel;if(hotel)found=hotelNearbyPlaces(found,hotel,hotelRadius).map(x=>x.p);count.textContent=(hotel?(hotelGPS(hotel)?'À '+hotelRadius+' km maximum à vol d’oiseau de '+hotel.title+' · ':'GPS de l’hôtel non renseigné : aucune proximité estimée · '):'')+found.length+' lieu(x) · '+items.filter(isAtlasFav).length+' favori(s) partagé(s)';list.replaceChildren();for(const p of found.slice(0,atlasFilter.limit)){const a=node('article');a.className='atlas-card';if(p.photo?.url){const imageLink=safeLink('Voir la photo',p.photo.url);if(imageLink){const img=node('img');img.src=imageLink.href;img.alt=String(p.name);img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();a.append(img);const credit=node('small','Photo : '+(p.photo.author||'Auteur à vérifier')+' · '+(p.photo.license||'Licence à vérifier')+' · recadrée');const src=safeLink('Source',p.photo.file);const lic=safeLink('Licence',p.photo.licenseUrl);if(src)credit.append(document.createTextNode(' · '),src);if(lic)credit.append(document.createTextNode(' · '),lic);a.append(credit)}}a.append(node('small',[p.province,p.cat].filter(Boolean).join(' · ')),node('h3',p.name),node('p',p.desc||''),node('small',hasGPS(p)?'GPS renseigné : '+p.gps.join(', '):'GPS non vérifié · recherche par nom'));if(hotel&&nearScore(p,hotel)!==null)a.append(node('small',nearScore(p,hotel).toFixed(1)+' km à vol d’oiseau de l’hôtel'));const links=node('div');links.className='hotel-links';const map=safeLink('Localiser','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(hasGPS(p)?p.gps.join(','):p.loc||p.name+' Thailand'));if(map)links.append(map);if(hotel&&hotelGPS(hotel)){const route=safeLink('Itinéraire depuis l’hôtel','https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(hotelGPS(hotel).join(','))+'&destination='+encodeURIComponent(p.gps.join(',')));if(route)links.append(route)}const source=safeLink('Source',p.gpsSource||p.source);if(source)links.append(source);const fav=button(favRow(p)?'♥ Retirer':'♡ Favori partagé',()=>toggleAtlasFav(p,fav));fav.setAttribute('aria-pressed',String(!!favRow(p)));links.append(fav);a.append(links,atlasSchedule(p));list.append(a)}if(!found.length)list.append(node('p','Aucun lieu correspondant.'));more.hidden=found.length<=atlasFilter.limit}q.oninput=()=>{atlasFilter.query=q.value;atlasFilter.limit=30;draw()};draw()}catch(e){if(current())out.replaceChildren(node('h2','Explorer la Thaïlande'),node('p','L’atlas ne peut pas être chargé. Vérifiez la connexion ou réessayez.'),button('Réessayer',()=>renderAtlas(out)))}}


let selectedDay=null;const openDayEvents=new Set();
function tripDays(){const {start,end}=journeyDates(items);const ds=[...new Set(items.filter(x=>x.section==='planning'&&validISODate(x.day)).map(x=>x.day).concat([start,end].filter(Boolean)))].sort();if(!start||!end)return ds;const a=Date.parse(start),b=Date.parse(end);if(!Number.isFinite(a)||!Number.isFinite(b)||b<a||b-a>366*86400000)return ds;for(let t=a;t<=b;t+=86400000)ds.push(new Date(t).toISOString().slice(0,10));return [...new Set(ds)].sort()}
function shortDay(d){return new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short'})}
function departureISO(value){const str=String(value||'').trim().toLowerCase();let y,m,d;const iso=str.match(/^(\d{4})-(\d{2})-(\d{2})$/),numeric=str.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/),french=str.match(/^(\d{1,2})(?:er)?\s+([a-zéèûô.]+)\s+(\d{4})$/u);if(iso){[,y,m,d]=iso}else if(numeric){[,d,m,y]=numeric}else if(french){d=french[1];y=french[3];const month=french[2].replace(/\.$/,'');const months=[['janvier','janv'],['février','févr','fevrier','fevr'],['mars'],['avril','avr'],['mai'],['juin'],['juillet','juil'],['août','aout'],['septembre','sept'],['octobre','oct'],['novembre','nov'],['décembre','déc','decembre','dec']];m=months.findIndex(a=>a.includes(month))+1}else return null;const normalized=String(y)+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');const dt=new Date(normalized+'T12:00:00Z');return Number.isFinite(dt.getTime())&&dt.toISOString().slice(0,10)===normalized?normalized:null}
function hotelsForDay(day){return items.filter(x=>{if(x.section!=='hotels'||!x.day)return false;const end=hotelEnd(x);return x.day===day||!!end&&x.day<day&&day<=end})}
function editFromDay(x){if(!online())return msg('Lecture seule hors connexion.');if(isParking(x)){budgetCategory='budget';budgetOpenGroups.add('budget');navigate('budget');editFromBudget(x,'list');return}navigate(x.section);if(x.section==='hotels')openHotel(x.id);editing=x.id;editingRevision=x.updated_at??null;for(const k of ['title','day','status','amount','currency','notes'])$(k).value=k==='notes'?visibleNotes(x):(x[k]??(k==='currency'?'EUR':''));$('editor').hidden=false;setupActivityEditorTiming();$('editor').scrollIntoView({behavior:'smooth'})}
function editFromBudget(x,scope='list'){
 if(!online()||!authorized||section!=='budget')return msg('Connexion privée nécessaire pour modifier.');
 reset();budgetEditReturn={id:String(x.id),scope,scroll:window.scrollY};
 editing=x.id;editingRevision=x.updated_at??null;
 for(const k of ['title','day','status','amount','currency','notes'])$(k).value=k==='notes'?visibleNotes(x):(x[k]??(k==='currency'?'EUR':''));
 $('editor').hidden=false;setupActivityEditorTiming();$('title').focus({preventScroll:true});$('editor').scrollIntoView({behavior:'smooth',block:'start'});
}
function restoreBudgetEdit(context){
 if(!context||section!=='budget'||$('app').hidden||!$('editor').hidden)return;
 const target=[...$('items').querySelectorAll('[data-budget-id]')].find(el=>el.dataset.budgetId===context.id&&el.dataset.budgetScope===context.scope);
 if(target){for(let el=target;el&&el!==$('items');el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;target.scrollIntoView({behavior:'instant',block:'center'});target.querySelector('.budget-edit-control')?.focus({preventScroll:true})}
 else {const fallback=context.scope==='audit'?$('budget-audit'):null;if(fallback){const wrap=fallback.closest('details');if(wrap)wrap.open=true;fallback.scrollIntoView({behavior:'instant',block:'start'})}else window.scrollTo({top:context.scroll,behavior:'instant'})}
}
function addForDay(day,target='activites'){if(!online())return msg('Lecture seule hors connexion.');navigate(target);reset();$('day').value=day;$('editor').hidden=false;setupActivityEditorTiming();$('title').focus();$('editor').scrollIntoView({behavior:'smooth'})}
function dayEventDetails(x,kind='event'){const a=node('details');a.className='day-item day-event-details';a.dataset.tripItem=String(x.id);const key=kind+':'+String(x.id)+':'+String(selectedDay||x.day||'');a.open=openDayEvents.has(key);a.ontoggle=()=>{if(a.isConnected){if(a.open)openDayEvents.add(key);else openDayEvents.delete(key)}};const summary=node('summary');summary.className='day-event-summary';const title=node('div');title.className='day-event-title';title.append(uiIcon(x.section==='transports'&&/\bvol\b|\bflight\b/i.test(x.title)?'plane':sectionVisuals[budgetCategoryFor(x)]?.[0]||'calendar'),node('strong',x.title));const meta=node('div');meta.className='day-event-meta';meta.append(uiStatus(x));const t=scheduleMeta(x),slice=kind==='hotel'?null:eventOnDay(x,selectedDay||x.day);if(slice&&(slice.continued||slice.continues||slice.parking)){const continuation=node('small',eventSliceText(slice));continuation.className='day-event-continuation';meta.append(continuation)}else if(t.start||t.minutes)meta.append(node('small',[t.start,t.minutes?timingDuration(t.minutes):''].filter(Boolean).join(' · ')));const copy=node('div');copy.className='day-event-copy';copy.append(title,meta);const arrow=node('span','⌄');arrow.className='day-event-chevron';arrow.setAttribute('aria-hidden','true');summary.append(copy,arrow);a.append(summary);const body=node('div');body.className='day-event-body';a.append(body);return {a,body,meta}}
function dayCard(x,kind='event'){const {a,body}=dayEventDetails(x,kind);const slice=eventOnDay(x,selectedDay||x.day);if(slice&&(slice.continued||slice.continues||slice.parking)){const end=eventLastDay(x);const info=node('small','Événement du '+hotelDateShort(x.day)+(end&&end!==x.day?' au '+hotelDateShort(end):'')+' · '+eventSliceText(slice)+'. Horaires calculés à partir du départ et de la durée.');info.className='day-event-range';body.append(info)}if(x.section==='transports'||isParking(x))body.append(transportTiming(x));uiNotes(body,x);if(online()&&authorized){const edit=button('Modifier',()=>editFromDay(x));edit.className='secondary';const manage=node('div');manage.className='card-tools';manage.append(edit);body.append(manage);if(x.section==='activites')timingPanel(x,body)}if(costSections.includes(x.section))reservationPanel(body,x);return a}
function dayClock(min){const h=Math.floor(min/60)%24,m=min%60;return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+(min>=1440?' (+'+Math.floor(min/1440)+' j)':'')}
function dayDuration(min){return (Math.floor(min/60)?Math.floor(min/60)+' h':'')+(min%60?(min>=60?' ':'')+String(min%60)+' min':'')}
function dayTimeline(out,rows,day){
 const ordered=timelineEntries(rows,day),timed=ordered.filter(e=>e.from!==null),untimed=ordered.filter(e=>e.from===null&&e.kind!=='ongoing'),ongoing=ordered.filter(e=>e.kind==='ongoing');
 const heading=node('h2','Fil de la journée');heading.id='day-timeline-title';out.append(heading);
 const overview=node('article');overview.className='day-overview';
 const metrics=node('div');metrics.className='day-overview-metrics';
 for(const [label,value] of [['Trajets',rows.filter(x=>x.section==='transports'&&!isParking(x)).length],['Activités',rows.filter(x=>x.section==='activites').length],['Horaires à préciser',untimed.length]]){
  const cell=node('div');cell.append(node('strong',String(value)),node('small',label));metrics.append(cell)
 }
 overview.append(node('h3','Récapitulatif de la journée'),metrics,node('small','Heures locales renseignées · les intervalles sont indicatifs. Le stationnement en cours ne bloque pas la journée.'));
 const conflicts=overlapRows(rows,day);for(const conflict of conflicts){const warn=node('p','Chevauchement possible : '+conflict.join(' / '));warn.className='schedule-warning';out.append(warn)}
 const list=node('div');list.className='day-timeline';
 const allKnown=untimed.filter(e=>!isParking(e.x)).length===0&&timed.filter(e=>!isParking(e.x)).every(e=>e.to!==null)&&conflicts.length===0;
 const gaps=timelineGaps(timed,allKnown);
 for(let i=0;i<timed.length;i++){const {x,slice,from,to,kind}=timed[i];if(gaps[i]!==null){const gap=node('div');gap.className='day-gap';gap.append(uiIcon('clock'),node('span','Intervalle non planifié · '+dayDuration(gaps[i])));list.append(gap)}
  const row=node('div');row.className='day-timeline-row';row.dataset.kind=budgetCategoryFor(x);
  const time=node('div');time.className='day-timeline-time';time.append(node('strong',sliceClock(from)));if(!slice.parking&&to!==null)time.append(node('small',sliceClock(to)));if(!slice.parking&&slice.continued)time.append(node('small','Suite'));
  const content=node('div');content.className='day-timeline-content';const type=node('small',slice.parking?(kind==='entry'?'ENTRÉE PARKING':'SORTIE PARKING'):(x.section==='transports'?'TRAJET':'ACTIVITÉ')+(slice.continued?' · SUITE':''));type.className='day-timeline-kind';content.append(type,dayCard(x,kind||'event'));row.append(time,content);list.append(row);
 }
 if(timed.length)out.append(list);
 if(untimed.length){const title=node('h3','Horaires à confirmer');title.className='day-unscheduled-title';out.append(title);for(const {x} of untimed){const a=dayCard(x);const label=node('small',(isParking(x)?'Parking':x.section==='transports'?'Trajet':'Activité')+' · horaire à confirmer');label.className='day-unscheduled-label';a.querySelector('.day-event-meta').append(label);out.append(a)}}
 if(ongoing.length){out.append(node('h3','Stationnement en cours'));for(const {x} of ongoing)out.append(dayCard(x,'ongoing'))}
 if(!rows.length)out.append(node('p','Aucun trajet, parking ni activité enregistré pour cette date.'));
 if(!allKnown&&(!conflicts.length))out.append(node('small','Les temps libres ne peuvent pas encore être calculés : certains horaires ou durées manquent.'));
 if(online()&&authorized){const actions=node('div');actions.className='day-quick-actions';for(const [key,label] of [['transports','+ Trajet'],['activites','+ Activité']]){const add=button(label,()=>addForDay(day,key));add.className='secondary';actions.append(add)}out.append(actions)}
 return overview;
}
function plannedPlaceDuration(x,day){
 const t=scheduleMeta(x);if(t.minutes){if(t.start){const s=eventOnDay(x,day);return s&&s.from!==null&&s.to!==null?Math.max(0,s.to-s.from):0}return x.day===day?Math.min(1440,t.minutes):0}
 if(x.day!==day||x.section!=='activites')return 0;
 const m=String(x.notes||'').match(/(?:^|\n|[.!?]\s+)(?:environ\s+|durée(?:\s+sur\s+place)?\s*:\s*)?(\d{1,2})\s*h(?:eures?)?(?:\s*(\d{2})(?!\d))?(?=\s|[.,;!?]|$)/i);
 return m?Math.min(1440,Number(m[1])*60+Number(m[2]||0)):0
}
function dayPlaceKey(x){
 const explicit=String(x.notes||'').match(/^(?:Lieu|Destination|Adresse)\s*:\s*(.+)$/mi)?.[1];if(explicit&&destinationKey(explicit))return destinationKey(explicit);
 const title=String(x.title||'');if(/\b(?:vol|flight|transfert|trajet|direction|départ|retour|aéroport)\b/i.test(title)&&x.section==='planning')return null;
 const matches=Object.keys(destinationThemes).filter(k=>k!=='airport'&&geoNorm(title).includes(geoNorm(destinationThemes[k].name)));if(matches.length>1)return null;
 return destinationKey(title)
}
function primaryDayDestination(rows,day,fallback=null){
 const grouped=new Map();
 for(const x of rows){if(!['planning','activites'].includes(x.section)||isParking(x))continue;const key=dayPlaceKey(x),minutes=plannedPlaceDuration(x,day);if(!key||key==='airport'||!minutes)continue;
 const t=scheduleMeta(x),s=t.start?eventOnDay(x,day):null,e=grouped.get(key)||{spans:[],untimed:0};if(s&&s.from!==null&&s.to!==null)e.spans.push([s.from,s.to]);else e.untimed+=minutes;grouped.set(key,e)}
 const ranked=[...grouped].map(([key,e])=>{let total=e.untimed,end=-1;for(const [a,b] of e.spans.sort((u,v)=>u[0]-v[0])){total+=Math.max(0,b-Math.max(a,end));end=Math.max(end,b)}return {key,minutes:Math.min(1440,total)}}).sort((a,b)=>b.minutes-a.minutes||Number(b.key===fallback)-Number(a.key===fallback));
 return ranked[0]||{key:fallback,minutes:null}
}
function isDayPlaceOverride(x){return x.section==='infos'&&String(x.notes||'').startsWith('evasion-day-place:')&&validISODate(x.day)}
function dayPlaceOverride(rows,day){return rows.find(x=>isDayPlaceOverride(x)&&x.day===day)||null}
function primaryDayForUI(day){const custom=dayPlaceOverride(items,day);if(custom)return {key:destinationKey(custom.title),minutes:null,label:custom.title};return primaryDayDestination(items,day,themeForDay(day))}
async function dayPlaceUUID(day){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('evasion-day-place:'+day));const h=Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('').slice(0,32);return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}
function editDayPlace(day,out){
 if(!online()||!authorized)return msg('Réactive Internet pour modifier le lieu de cette journée.');
 const old=out.querySelector('.ev1913-day-place-editor');if(old){old.remove();return}
 const current=primaryDayForUI(day),saved=dayPlaceOverride(items,day),active=client,l=lockGeneration,g=networkGeneration;
 const form=node('form');form.className='ev1913-day-place-editor';const label=node('label','Lieu principal de la journée'),input=node('input');input.type='text';input.maxLength=120;input.required=true;input.placeholder='Ville, région ou destination';input.value=current.label||destinationThemes[current.key]?.name||'';label.append(input);
 const status=node('small');status.setAttribute('role','status');const save=node('button','Enregistrer');save.type='submit';const cancel=button('Annuler',()=>form.remove());cancel.className='secondary';
 const actions=node('div');actions.className='ev1913-place-actions';actions.append(save,cancel);
 const valid=()=>form.isConnected&&selectedDay===day&&active===client&&l===lockGeneration&&g===networkGeneration&&online()&&authorized;
 async function apply(automatic){if(!valid())return;const value=input.value.trim();if(!automatic&&!value)return;save.disabled=true;try{let result;if(automatic){if(!saved)return;result=await active.from('trip_items').delete().eq('id',saved.id).eq('notes','evasion-day-place:'+day)}else{const id=saved?.id||await dayPlaceUUID(day);if(!valid())return;result=await active.from('trip_items').upsert({id,section:'infos',title:value,day,status:'Confirmé',notes:'evasion-day-place:'+day,amount:null,currency:null},{onConflict:'id'})}if(result.error)throw result.error;if(valid()){form.remove();await reload(true)}}catch{if(valid())status.textContent='Enregistrement impossible. Réessaie.'}finally{save.disabled=false}}
 if(saved){const auto=button('Revenir au lieu automatique',()=>apply(true));auto.className='secondary';actions.append(auto)}
 form.onsubmit=e=>{e.preventDefault();void apply(false)};form.append(label,actions,status);out.querySelector('.day-hero')?.after(form);input.focus()
}
const dayAirportPhotos={"departure":{"name":"Aéroport de Barcelone-El Prat","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/7/73/T1_del_Aeropuerto_de_Barcelona-El_Prat.jpg/1024px-T1_del_Aeropuerto_de_Barcelona-El_Prat.jpg","file":"https://commons.wikimedia.org/wiki/File:T1_del_Aeropuerto_de_Barcelona-El_Prat.jpg","author":"Pop9000","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/"},"return":{"name":"Aéroport de Bangkok-Suvarnabhumi","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/Suvarnabhumi_airport.jpg/960px-Suvarnabhumi_airport.jpg","file":"https://commons.wikimedia.org/wiki/File:Suvarnabhumi_airport.jpg","author":"Shyamal","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0/"}};
function dayDestinationPhoto(theme,day){
 if(day==='2027-01-15')return dayAirportPhotos.departure;
 if(day==='2027-02-01'&&(theme==='airport'||theme==='bangkok'||!theme))return dayAirportPhotos.return;
 if(theme==='airport')return null;
 return destinationPhoto(theme)
}
function dayDestinationVisual(theme,day){
 const photo=dayDestinationPhoto(theme,day);if(!photo)return null;
 const media=destinationMedia(theme||'airport',photo);media.classList.add('ev1910-day-photo');media.setAttribute('role','img');media.setAttribute('aria-label',photo.name);
 const fallback=node('small','Photo indisponible · paysage illustré');fallback.className='ev1910-photo-unavailable';media.append(fallback);
 return {media,photo}
}
function dayPhotoInk(samples){
 if(!samples.length)return 'light';let sum=0;
 for(const v of samples)sum+=v;
 return sum/samples.length>.42?'dark':'light'
}
function updateDayPhotoInk(media,img){
 const head=media.closest('.day-hero,.ev170-trip-card');if(!head||!head.isConnected||!img.naturalWidth||!img.naturalHeight)return;
 // Sample the actual object-fit:cover crop under each line, not the entire source photograph.
 try{
 const r=media.getBoundingClientRect();if(!r.width||!r.height)return;
 const scale=Math.max(r.width/img.naturalWidth,r.height/img.naturalHeight),w=r.width/scale,h=r.height/scale;
 const canvas=document.createElement('canvas');canvas.width=80;canvas.height=80;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return;
 ctx.drawImage(img,(img.naturalWidth-w)/2,(img.naturalHeight-h)/2,w,h,0,0,80,80);
 const pixels=ctx.getImageData(0,0,80,80).data,linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
 for(const text of head.querySelectorAll('.ev1910-day-copy > h2,.ev1910-day-copy > h3,.ev1913-day-place-button > span:first-child,.ev1910-day-copy > small,.ev197-day-program > summary,.day-controls > small,.ev170-trip-copy > strong,.ev170-trip-copy > small')){
 const range=document.createRange();range.selectNodeContents(text);const bounds=range.getBoundingClientRect();
 const x1=Math.max(0,Math.min(79,Math.floor((bounds.left-r.left)/r.width*80))),x2=Math.min(80,Math.max(x1+1,Math.ceil((bounds.right-r.left)/r.width*80)));
 const y1=Math.max(0,Math.min(79,Math.floor((bounds.top-r.top)/r.height*80))),y2=Math.min(80,Math.max(y1+1,Math.ceil((bounds.bottom-r.top)/r.height*80)));
 const samples=[];for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++){const i=(y*80+x)*4;samples.push(.2126*linear(pixels[i])+.7152*linear(pixels[i+1])+.0722*linear(pixels[i+2]))}
 text.dataset.photoInk=dayPhotoInk(samples)
 }
 }catch{/* External image without canvas permission: retain white text with a dark halo. */}
}
function renderDayView(out){const days=tripDays();if(!days.length)return false;if(!days.includes(selectedDay)){const today=new Date().toLocaleDateString('sv-SE');selectedDay=days.find(d=>d>=today)||days[days.length-1]}out.replaceChildren(uiHeading('planning'));const strip=node('div');strip.className='day-strip';for(const day of days){const b=button('',()=>{selectedDay=day;renderDayView(out)});b.className='day-tile';const primary=primaryDayForUI(day),key=primary.key;if(key)b.dataset.destination=key;b.setAttribute('aria-pressed',String(day===selectedDay));b.setAttribute('aria-label',dateLabel(day)+(primary.label?' · '+primary.label:key?' · '+destinationThemes[key].name:''));b.append(node('small',shortDay(day)),node('strong',String(Number(day.slice(8)))),node('small',new Date(day+'T12:00:00').toLocaleDateString('fr-FR',{month:'short'})));strip.append(b)}out.append(strip);const selected=strip.querySelector('[aria-pressed=true]');if(selected)strip.scrollLeft=Math.max(0,selected.offsetLeft-strip.offsetLeft-strip.clientWidth/2+selected.offsetWidth/2);const day=selectedDay,i=days.indexOf(day);const head=node('article');head.className='day-hero';const controls=node('div');controls.className='day-controls';const prev=button('‹',()=>{selectedDay=days[i-1];renderDayView(out)});prev.disabled=i===0;prev.setAttribute('aria-label','Jour précédent');const next=button('›',()=>{selectedDay=days[i+1];renderDayView(out)});next.disabled=i===days.length-1;next.setAttribute('aria-label','Jour suivant');controls.append(prev,node('small','JOUR '+(i+1)+' / '+days.length),next);const plans=items.filter(x=>x.section==='planning'&&eventOnDay(x,day));const dayTitle=plans.length===1?plans[0].title:plans.length?plans.length+' étapes au programme':items.some(x=>['transports','activites'].includes(x.section)&&eventOnDay(x,day))?'Étapes au programme':'Journée libre';const primary=primaryDayForUI(day),theme=primary.key;head.append(controls);const dayCopy=node('div');dayCopy.className='ev1910-day-copy';dayCopy.append(node('h2',dateLabel(day)));const placeName=primary.label||(theme&&destinationThemes[theme]?destinationThemes[theme].name:'Lieu à préciser');const placeTitle=node('h3');placeTitle.className='ev198-day-location';const placeButton=button('',()=>editDayPlace(day,out));placeButton.className='ev1913-day-place-button';placeButton.setAttribute('aria-label','Modifier le lieu : '+placeName);placeButton.append(node('span',placeName),node('span','✎'));placeTitle.append(placeButton);dayCopy.append(placeTitle);if(plans.length){const program=node('details');program.className='ev197-day-program';program.addEventListener('toggle',()=>{const media=head.querySelector('.ev1910-day-photo.landscape-ready'),img=media?.querySelector('img');if(img)updateDayPhotoInk(media,img)});program.append(node('summary',dayTitle));for(const x of plans)program.append(dayCard(x));dayCopy.append(program)}else if(!theme)dayCopy.append(node('small',dayTitle));const dayProgress=uiProgress(i+1,days.length);dayProgress.setAttribute('aria-label','Progression dans le séjour');dayCopy.append(dayProgress);if(theme){head.dataset.destination=theme;const place=node('small',destinationThemes[theme].sub+(primary.minutes?' · '+dayDuration(primary.minutes)+' sur place planifiées':''));place.className='destination-day-label';dayCopy.append(place)}const visual=primary.label&&!theme?null:dayDestinationVisual(theme,day);if(visual){head.classList.add('ev1910-day-with-photo');head.prepend(visual.media);}else if(theme)applyDestination(head,theme);head.append(dayCopy);out.append(head);const eventTools=node('div');eventTools.className='day-event-actions';for(const [label,open] of [['Tout déplier',true],['Tout replier',false]]){const b=button(label,()=>{for(const d of out.querySelectorAll('.day-event-details'))d.open=open});b.className='secondary';eventTools.append(b)}out.append(eventTools);const stays=hotelsForDay(day);const scheduled=items.filter(x=>(['transports','activites'].includes(x.section)||isParking(x))&&eventOnDay(x,day));const overview=dayTimeline(out,scheduled,day);const route=dayRouteLink(scheduled.filter(x=>x.day===day));if(route)out.append(route);const explore=button('Trouver des lieux près de mon hôtel',()=>openHotelNearby(stays.find(h=>h.day===day)||stays[0]));out.append(explore);if(theme&&curatedRegions[theme])renderRecommendationShelf(out,{day,limit:2,heading:'Des idées pour cette journée',region:theme});out.append(overview);const undated=items.filter(x=>x.section==='activites'&&!x.day);if(undated.length){const d=node('details');d.append(node('summary','Idées sans date ('+undated.length+')'));for(const x of undated){const timing=activityTimingFields(scheduleMeta(x));const b=button('Programmer ici',async()=>{if(!online()||!authorized)return;const chosen=timing.read();if(!chosen)return;b.disabled=true;try{const {data,error}=await client.from('trip_items').update({day,notes:buildTimingNotes(x.notes,chosen.time,chosen.minutes),updated_at:new Date().toISOString()}).eq('id',x.id).is('day',null).eq('updated_at',x.updated_at).select('id');if(error||!data?.length)throw error||Error('Activité modifiée, actualise.');await reload()}catch(e){fail(e)}finally{b.disabled=false}});const a=node('article');a.append(node('h3',x.title),timing.wrap,b);d.append(a)}out.append(d)}return true}
function activityTimingValues(mode,time,hours,minutes){
 if(!['known','unknown'].includes(mode))return null;
 if(mode==='known'&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return null;
 const hh=hours===''?0:Number(hours),mm=minutes===''?0:Number(minutes);
 if(!Number.isInteger(hh)||hh<0||hh>8760||!Number.isInteger(mm)||mm<0||mm>59||hh*60+mm>525600)return null;
 return {time:mode==='known'?time:'',minutes:hh*60+mm}
}
function activityTimingFields(meta={start:'',minutes:null}){
 const wrap=node('fieldset');wrap.className='ev188-activity-timing';wrap.append(node('legend','Horaire de l’activité'));
 const question=node('label','Connais-tu l’heure ?'),mode=node('select');for(const [v,label] of [['unknown','Non, à confirmer plus tard'],['known','Oui, je connais l’heure']]){const opt=node('option',label);opt.value=v;mode.append(opt)}mode.value=meta.start?'known':'unknown';question.append(mode);
 const timeLabel=node('label','Heure locale de début'),time=node('input');time.type='time';time.value=meta.start||'';timeLabel.append(time);
 const duration=node('div');duration.className='ev188-duration';const fields=[];for(const [label,max,val] of [['Heures',8760,Math.floor((meta.minutes||0)/60)],['Minutes',59,(meta.minutes||0)%60]]){const lab=node('label',label),input=node('input');input.type='number';input.inputMode='numeric';input.min='0';input.max=String(max);input.step='1';input.placeholder='0';input.value=meta.minutes?String(val):'';lab.append(input);duration.append(lab);fields.push(input)}
 const note=node('small','Durée facultative · ne renseigne que ce que tu connais.');const feedback=node('small');feedback.className='ev188-timing-feedback';feedback.setAttribute('role','status');
 function sync(){const known=mode.value==='known';timeLabel.hidden=!known;time.disabled=!known;time.required=known;feedback.textContent=''}
 mode.onchange=sync;wrap.append(question,timeLabel,node('strong','Durée (facultative)'),duration,note,feedback);sync();
 return {wrap,read(){const v=activityTimingValues(mode.value,time.value,fields[0].value,fields[1].value);feedback.textContent=v?'':'Renseigne une heure valide ou choisis À confirmer, et vérifie la durée.';return v}}
}
let editorActivityTiming=null;
function importPublicLink(raw){
 let u;try{u=new URL(String(raw||'').trim())}catch{return null}
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.href.length>2500||/(?:\/(?:confirmation|checkout|account|manage-booking|my-booking|reservation|reservations)(?:\/|$))/i.test(u.pathname))return null;
 const decode=s=>{try{return decodeURIComponent(s.replace(/\+/g,' '))}catch{return s}},clean=s=>decode(String(s||'')).replace(/\.html?$/i,'').replace(/[_-]+/g,' ').replace(/\s+/g,' ').trim();
 const parts=u.pathname.split('/').filter(Boolean),maps=/^(?:www\.)?google\.(?:com|fr|co\.uk|co\.th)$/.test(u.hostname)&&u.pathname.startsWith('/maps');
 let title='',gps=null;
 if(maps){const i=parts.indexOf('place'),q=u.searchParams.get('query')||u.searchParams.get('q');title=i>=0?clean(parts[i+1]):String(q||'').trim();const c=u.pathname.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)||String(q||'').match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);if(c){const xy=[Number(c[1]),Number(c[2])];if(hasGPS({gps:xy}))gps=xy;if(title===q)title=''}}
 else{let tail=parts.at(-1)||'';if(/^[a-z]{2}(?:\.html)?$/i.test(tail))tail=parts.at(-2)||'';if(!/^(?:index|home|booking|search|details|\d+|[a-f0-9-]{20,})$/i.test(tail))title=clean(tail)}
 const url=new URL(u.origin+u.pathname);if(maps)for(const k of ['api','query','q','query_place_id'])if(u.searchParams.has(k))url.searchParams.set(k,u.searchParams.get(k));
 return {title:title.slice(0,250),url:url.href,gps}
}
function importNorm(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function matchImportPlace(draft,places){
 const name=importNorm(draft.title);const exact=places.filter(p=>[p.source,p.extra,p.maps].some(url=>url&&url===draft.url)||(name&&(importNorm(p.name)===name||importNorm(String(p.name).replace(/\s*\([^)]*\)/g,''))===name)));
 return exact.length===1?exact[0]:null
}
function importSourceField(title,notes,isCurrent){
 const wrap=node('section');wrap.className='ev199-import';const label=node('label','Ajouter à partir d’un lien');const input=node('input');input.type='url';input.placeholder='https://… (site officiel, Google Maps…)';input.autocomplete='off';input.maxLength=2500;label.append(input);
 const feedback=node('small','Lien public uniquement. Vérifie les informations proposées avant d’enregistrer.');feedback.setAttribute('role','status');
 const fill=button('Préremplir depuis le lien',async()=>{if(!isCurrent())return;const draft=importPublicLink(input.value);if(!draft){feedback.textContent='Utilise un lien HTTPS public, sans données personnelles de réservation.';return}fill.disabled=true;
 try{let places=[];if(online())try{places=await getAtlas()}catch{}if(!isCurrent()||!wrap.isConnected)return;const p=matchImportPlace(draft,places),name=p?.name||draft.title;
 const additions=['Source : '+draft.url];if(p?.loc)additions.push('Adresse : '+p.loc);const gps=hasGPS(p||{})?p.gps:draft.gps;if(gps)additions.push('GPS : '+gps.join(', '));if(p?.desc)additions.push(String(p.desc));
 if(name&&!title.value.trim())title.value=name;
 const old=notes.value.split('\n');notes.value=[notes.value.trim(),...additions.filter(line=>!old.includes(line))].filter(Boolean).join('\n');
 feedback.textContent=p?'Lieu identifié dans le catalogue. Vérifie les champs avant d’enregistrer.':'Lien enregistré dans les notes ; nom ou coordonnées proposés lorsqu’ils figurent dans le lien. Les autres informations restent à compléter.';
 }finally{if(wrap.isConnected)fill.disabled=false}});fill.className='secondary';wrap.append(label,fill,feedback);return wrap
}
function setupEditorImport(){
 const form=$('itemForm');form.querySelector('.ev199-import')?.remove();const f=formGeneration,active=client,l=lockGeneration,g=networkGeneration;const field=importSourceField($('title'),$('notes'),()=>f===formGeneration&&active===client&&l===lockGeneration&&g===networkGeneration&&authorized&&!$('editor').hidden);form.prepend(field)
}
function setupActivityEditorTiming(){setupEditorImport();editorActivityTiming?.wrap.remove();editorActivityTiming=null;const original=items.find(x=>x.id===editing);if((original?.section||section)!=='activites')return;editorActivityTiming=activityTimingFields(scheduleMeta(original||{}));$('day').closest('label').parentElement.after(editorActivityTiming.wrap)}
function atlasSchedule(p){const box=node('details');box.className='atlas-schedule';box.append(node('summary','＋ Ajouter au planning'));const dates=tripDays();if(!dates.length){box.append(node('small','Créez d’abord une journée de voyage.'));return box}const sel=node('select');sel.setAttribute('aria-label','Jour de visite');for(const day of dates){const o=node('option',dateLabel(day));o.value=day;sel.append(o)}if(dates.includes(selectedDay))sel.value=selectedDay;const timing=activityTimingFields();const add=button('Programmer',async()=>{if(!online()||!authorized||!tripDays().includes(sel.value))return;const chosen=timing.read();if(!chosen)return;const active=client,g=networkGeneration,l=lockGeneration;const current=()=>online()&&authorized&&active===client&&g===networkGeneration&&l===lockGeneration;add.disabled=true;try{const day=sel.value;const marker='atlas-lieu:'+p.id;const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(marker+':'+day));const h=Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('').slice(0,32);const id=h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);const loc=hasGPS(p)?p.gps.join(','):p.loc||p.name+' Thailand';const notes=[p.desc||'',p.loc||'', 'Carte : https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(loc),marker].filter(Boolean).join('\n');if(!current())return;const {error}=await active.from('trip_items').upsert({id,section:'activites',day,title:String(p.name).slice(0,250),status:'À organiser',notes:buildTimingNotes(notes,chosen.time,chosen.minutes)},{onConflict:'id',ignoreDuplicates:true});if(!current())return;if(error)throw error;selectedDay=day;msg(chosen.time?'Activité ajoutée au planning.':'Activité ajoutée · horaire à confirmer.');navigate('planning');await reload()}catch(e){fail(e)}finally{add.disabled=false}});box.append(sel,timing.wrap,add);return box}


const costSections=['hotels','transports','activites','budget'];
const currencies=['EUR','THB','USD'];
let budgetCategory='',budgetCurrency='',budgetPayment='',budgetQuery='',budgetAuditMode='total';
const paymentPrefix='Suivi paiement V9 : ';
function cents(n){return Math.round(Number(n)*100)}
function validAmount(n){return n!=null&&(typeof n==='number'||typeof n==='string'&&/^\d+(?:\.\d{1,2})?$/.test(n))&&Number.isSafeInteger(cents(n))&&Number(n)>=0&&cents(n)<=999999999999&&Math.abs(Number(n)*100-cents(n))<0.0001}
function paymentMeta(x){const line=String(x.notes||'').split('\n').filter(l=>l.startsWith(paymentPrefix)).at(-1);try{const p=JSON.parse(line.slice(paymentPrefix.length));if(!validAmount(x.amount)||!currencies.includes(x.currency)||p.currency!==x.currency||!Number.isSafeInteger(p.paidCents)||p.paidCents<0||p.paidCents>cents(x.amount))return null;return p}catch{return null}}
function visibleNotes(x){return String(x.notes||'').split('\n').filter(l=>!l.startsWith(paymentPrefix)).join('\n').trim()}
function paymentState(x){if(!validAmount(x.amount)||!currencies.includes(x.currency))return 'Montant à renseigner';const p=paymentMeta(x);if(!p)return 'Paiement à vérifier';return p.paidCents===cents(x.amount)?'Payé':p.paidCents===0?'À régler':'Partiellement payé'}
function totalsFor(rows,c){const a={total:0,paid:0,due:0,unknown:0};for(const x of rows){if(!validAmount(x.amount)||x.currency!==c)continue;const n=cents(x.amount),p=paymentMeta(x);a.total+=n;if(p){a.paid+=p.paidCents;a.due+=n-p.paidCents}else a.unknown+=n}return a}
function showPayment(x,container){if(!online())return null;const panel=node('details');panel.className='payment-panel';panel.append(node('summary','Suivre le paiement'));if(x.amount==null||!currencies.includes(x.currency)){panel.append(node('p','Renseignez le montant et la devise avant de suivre le paiement.'),button('Renseigner le montant',()=>section==='budget'?editFromBudget(x,container.closest('.audit-row')?'audit':'list'):editFromDay(x)));container.append(panel);return panel}const old=paymentMeta(x);const mode=node('select');mode.setAttribute('aria-label','État du paiement');for(const [v,label] of [['unknown','À vérifier'],['none','Non payé'],['partial','Partiellement payé'],['all','Intégralement payé']]){const opt=node('option',label);opt.value=v;mode.append(opt)}mode.value=!old?'unknown':old.paidCents===cents(x.amount)?'all':old.paidCents===0?'none':'partial';const label=node('label','Montant déjà payé ('+x.currency+')');const input=node('input');input.type='number';input.min='0';input.max=String(x.amount);input.step='.01';input.value=old?String(old.paidCents/100):'';label.append(input);label.hidden=mode.value!=='partial';mode.onchange=()=>{label.hidden=mode.value!=='partial'};const save=button('Enregistrer le paiement',async()=>{if(mode.value==='partial'&&(input.value===''||!Number.isFinite(Number(input.value))||cents(input.value)<=0||cents(input.value)>=cents(x.amount))){msg('Saisissez un montant strictement compris entre zéro et le total.');return}const paid=mode.value==='all'?cents(x.amount):mode.value==='none'?0:cents(input.value);const clean=visibleNotes(x);const notes=[clean,mode.value==='unknown'?'':paymentPrefix+JSON.stringify({currency:x.currency,paidCents:paid})].filter(Boolean).join('\n');save.disabled=true;try{const {data,error}=await client.from('trip_items').update({notes,updated_at:new Date().toISOString()}).eq('id',x.id).eq('updated_at',x.updated_at).select('id');if(error)throw error;if(!data?.length)throw Error('Cet élément a été modifié. Actualisez avant de réessayer.');msg('Paiement enregistré.');await reload()}catch(e){fail(e)}finally{save.disabled=false}});panel.append(mode,label,save);container.append(panel);return panel}

function paymentStatusControl(x,container,scope){
 const state=paymentState(x);
 if(!online()){const badge=node('span',state);badge.className='payment-state';badge.dataset.state=state;return badge}
 const panel=showPayment(x,container);
 if(!panel){const badge=node('span',state);badge.className='payment-state';badge.dataset.state=state;return badge}
 panel.id='payment-'+scope+'-'+x.id;
 const control=button('',()=>{if(!online())return;panel.open=!panel.open;control.setAttribute('aria-expanded',String(panel.open));if(panel.open){panel.scrollIntoView({block:'nearest',behavior:'smooth'});panel.querySelector('select,button')?.focus({preventScroll:true})}});
 control.className='payment-state payment-state-control';control.dataset.state=state;control.setAttribute('aria-label',state+' : modifier le paiement de '+x.title);control.setAttribute('aria-controls',panel.id);control.setAttribute('aria-expanded','false');
 control.append(node('span',state),node('span','⌄'));control.lastChild.setAttribute('aria-hidden','true');
 panel.addEventListener('toggle',()=>control.setAttribute('aria-expanded',String(panel.open)));
 return control
}
function budgetSelect(values,value,label,change){const select=node('select');select.setAttribute('aria-label',label);for(const [k,v] of values){const o=node('option',v);o.value=k;select.append(o)}select.value=value;select.onchange=()=>change(select.value);return select}
let budgetRates=window.CarnetOffline?.getRates()||{EUR:1,THB:36.97,USD:1.0856,date:'2026-12-02'};window.addEventListener('carnet-rates',e=>{if(section==='budget'&&!$('app').hidden&&$('editor').hidden&&!document.querySelector('#items details[open]')&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))render()});
function euroRow(x){if(!validAmount(x.amount)||!currencies.includes(x.currency))return null;const original=cents(x.amount),rate=budgetRates[x.currency];if(!Number.isSafeInteger(original)||original<0||!Number.isFinite(rate)||rate<=0)return null;const total=Math.round(original/rate);const p=paymentMeta(x);const paid=p?Math.round(p.paidCents/budgetRates[x.currency]):0;return {total,paid,due:p?total-paid:0,unknown:p?0:total}}
function euroTotals(rows){return rows.reduce((a,x)=>{const t=euroRow(x);if(t)for(const k of Object.keys(a))a[k]+=t[k];return a},{total:0,paid:0,due:0,unknown:0})}

function budgetAudit(rows){
 const box=node('article');box.className='budget-audit';box.id='budget-audit';const heading=node('h3','Détail du budget');const intro=node('p','Seuls les montants enregistrés sont inclus. Aucun forfait estimatif n’est ajouté.');const tabs=node('div');tabs.className='audit-tabs';const result=node('div');const labels={total:'Total',paid:'Déjà payé',due:'À régler',unknown:'À vérifier',excluded:'Montants manquants'};const tabsByKey={};
 const value=(x,key)=>euroRow(x)?.[key]??0;const accounted=rows.filter(x=>euroRow(x)!==null);const missing=rows.filter(x=>euroRow(x)===null);
 const dup=new Map();for(const x of accounted){const k=[String(x.title).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase(),x.day||'',x.currency,cents(x.amount)].join('|');dup.set(k,(dup.get(k)||0)+1)}
 function show(key,scroll=false){budgetAuditMode=key;for(const [id,b] of Object.entries(tabsByKey))b.setAttribute('aria-pressed',String(id===key));result.replaceChildren();const selected=key==='excluded'?missing:key==='total'?accounted:accounted.filter(x=>value(x,key)>0);const totals=key==='excluded'?null:euroTotals(selected)[key];const top=node('div');top.className='audit-total';top.append(node('span',labels[key]+' · '+selected.length+' '+(selected.length===1?'ligne':'lignes')),node('strong',totals===null?'Non inclus':money(totals/100,'EUR')));result.append(top);
 for(const category of costSections){const group=selected.filter(x=>budgetCategoryFor(x)===category);if(!group.length)continue;const details=node('details');details.className='audit-group';details.open=!!budgetCategory;const summary=node('summary');summary.append(node('span',(category==='budget'?'Autres dépenses':sections[category])+' · '+group.length),node('strong',key==='excluded'?'À renseigner':money(euroTotals(group)[key]/100,'EUR')));details.append(summary);for(const x of group){const entry=node('div');entry.className='audit-row';entry.dataset.budgetId=String(x.id);entry.dataset.budgetScope='audit';const left=node('div');left.append(node('strong',x.title));if(x.day)left.append(node('small',dateLabel(x.day)));const t=euroRow(x);if(t){left.append(node('small',money(x.amount,x.currency)+(x.currency==='EUR'?'':' · 1 € = '+budgetRates[x.currency].toLocaleString('fr-FR')+' '+x.currency)));const p=paymentMeta(x);left.append(node('small',p?'Payé '+money(t.paid/100,'EUR')+' · Reste '+money(t.due/100,'EUR'):'Paiement non renseigné'));const k=[String(x.title).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase(),x.day||'',x.currency,cents(x.amount)].join('|');if(dup.get(k)>1){const warning=node('small','Doublon possible · vérifier');warning.className='audit-warning';left.append(warning)}}else left.append(node('small','Montant ou devise à renseigner'));const right=node('div');right.className='audit-value';right.append(node('strong',t?money(t[key]/100,'EUR'):'—'));if(online()){const edit=button('Vérifier / modifier',()=>editFromBudget(x,'audit'));edit.className='secondary audit-edit budget-edit-control';right.append(edit)}const quickPayment=paymentStatusControl(x,left,'audit');right.append(quickPayment);entry.append(left,right);details.append(entry)}result.append(details)}
 if(!selected.length)result.append(node('p','Aucune ligne dans cette catégorie.'));if(scroll)box.scrollIntoView({behavior:'smooth',block:'start'});
 }
 for(const key of Object.keys(labels)){const b=button(key==='excluded'?'Manquants ('+missing.length+')':labels[key],()=>show(key));b.className='secondary audit-tab';tabsByKey[key]=b;tabs.append(b)}
 const note=node('small','Les montants en devise sont des équivalents en euros au taux indiqué. Les paiements non renseignés ne sont pas assimilés à des sommes dues. Les dépenses présentes dans plusieurs rubriques peuvent être comptées deux fois : vérifiez les lignes.');box.append(heading,intro,tabs,result,note);show(Object.hasOwn(labels,budgetAuditMode)?budgetAuditMode:'total');return{box,show};
}

let budgetOpenGroups=new Set(),budgetOpenRows=new Set(),budgetSort='date',budgetToolsOpen=false,budgetAuditOpen=false,budgetFiltersOpen=false;
function budgetRecordedTotals(rows){return currencies.map(currency=>({currency,count:rows.filter(x=>x.currency===currency&&validAmount(x.amount)).length,...totalsFor(rows,currency)})).filter(x=>x.count)}
function renderBudget(out){
 if(online()&&authorized&&!nativeRowsReady&&!items.length){out.replaceChildren(uiHeading('budget','Budget'),node('p',budgetLoadError?'Budget non synchronisé. Aucun montant ne peut être confirmé pour le moment.':'Budget en cours de chargement. Les montants ne sont pas encore disponibles.'),button('Réessayer la synchronisation',()=>reload(true)));return}
 budgetRates=window.CarnetOffline?.getRates()||budgetRates;
 const allRows=items.filter(x=>costSections.includes(x.section));const rows=budgetCategory?allRows.filter(x=>budgetCategoryFor(x)===budgetCategory):allRows;
 const order=['hotels','transports','activites','budget'];
 const names={hotels:'Hôtels',transports:'Transports',activites:'Activités',budget:'Autres dépenses'};
 const t=euroTotals(rows),unknown=rows.filter(x=>!euroRow(x));
 out.replaceChildren();
 const head=node('div');head.className='quick-add';head.append(uiHeading('budget','Budget','Toutes les dépenses du voyage, au même endroit.'));
 if(online()&&authorized)head.append(button('+ Dépense',()=>{reset();$('editor').hidden=false;setupActivityEditorTiming();$('title').focus();$('editor').scrollIntoView({behavior:'smooth'})}));
 out.append(head);
 const saved=budgetRecordedTotals(allRows),savedCount=saved.reduce((n,x)=>n+x.count,0);
 const sync=node('section');sync.className='ev189-budget-sync';const copy=node('div');copy.append(node('strong',savedCount+' montant(s) enregistré(s) dans le voyage'),node('small',saved.length?saved.map(x=>money(x.total/100,x.currency)).join(' + '):'Aucun montant renseigné dans les données chargées.'));sync.append(copy);
 const syncActions=node('div');syncActions.className='ev189-budget-actions';const showAll=button('Tout afficher',()=>{if(!$('editor').hidden)return msg('Enregistre ou annule la saisie avant de changer les filtres.');budgetCategory=budgetCurrency=budgetPayment=budgetQuery='';budgetSort='date';budgetAuditMode='total';budgetOpenGroups=new Set(costSections);renderBudget(out)});showAll.className='secondary';syncActions.append(showAll);
 if(online()&&authorized){const refresh=button('Actualiser',async()=>{if(!$('editor').hidden)return msg('Enregistre ou annule la saisie avant d’actualiser.');refresh.disabled=true;try{await reload(true)}finally{refresh.disabled=false}});refresh.className='secondary';syncActions.append(refresh)}sync.append(syncActions);if(budgetLoadError&&online()){const warning=node('div');warning.className='ev195-budget-warning';warning.setAttribute('role','status');warning.append(node('p','Synchronisation incomplète : les derniers montants chargés restent affichés.'),button('Réessayer la synchronisation',()=>reload(true)));out.append(warning)}
 const categoryBar=node('div');categoryBar.className='budget-category-bar';categoryBar.setAttribute('role','group');categoryBar.setAttribute('aria-label','Filtrer le budget par catégorie');
 function changeCategory(value){if(value===budgetCategory)return;if(editing!==null||!$('editor').hidden){msg('Enregistrez ou annulez la modification avant de changer de rubrique.');return}budgetCategory=value;budgetAuditMode='total';if(value)budgetOpenGroups.add(value);renderBudget(out);out.querySelector('.budget-category-bar [aria-pressed=true]')?.focus({preventScroll:true})}
 for(const key of ['',...order]){const b=button('',()=>changeCategory(key));b.className='budget-category-chip secondary';b.setAttribute('aria-pressed',String(budgetCategory===key));if(key)b.append(uiIcon(sectionVisuals[key][0]));b.append(node('span',key?(key==='budget'?'Autres':names[key]):'Tout'));categoryBar.append(b)}out.append(categoryBar);
 const audit=budgetAudit(rows),auditWrap=node('details');auditWrap.className='budget-extra budget-audit-wrap';auditWrap.open=budgetAuditOpen;auditWrap.append(node('summary','Contrôle détaillé des totaux'),audit.box,sync);auditWrap.ontoggle=()=>{if(auditWrap.isConnected)budgetAuditOpen=auditWrap.open};
 const showAudit=(key)=>{budgetAuditOpen=true;auditWrap.open=true;audit.show(key,true)};
 const card=node('article');card.className='budget-card budget-summary-new';card.append(node('small',budgetCategory?'TOTAL '+names[budgetCategory].toLocaleUpperCase('fr-FR')+' · EUR':'TOTAL ENREGISTRÉ · EUR'));
 const total=button(money(t.total/100,'EUR'),()=>showAudit('total'));total.className='audit-grand-total';card.append(total);
 const amounts=node('div');amounts.className='budget-summary-lines';
 for(const [label,val,style] of [['Déjà payé',t.paid,'paid'],['Reste à payer confirmé',t.due,'due'],['Paiement à vérifier',t.unknown,'unknown']]){
 const line=node('div');line.className='budget-line '+style;const b=button(money(val/100,'EUR'),()=>showAudit(style));b.className='audit-amount';line.append(node('span',label),b);amounts.append(line)}
 card.append(amounts);
 const bar=node('div');bar.className='payment-bar';for(const [val,style] of [[t.paid,'paid'],[t.due,'due'],[t.unknown,'unknown']]){const b=node('span');b.className=style;b.style.width=(t.total?100*val/t.total:0)+'%';bar.append(b)}card.append(bar);
 out.append(card);if(budgetCategory)out.append(node('small','Budget global : '+money(euroTotals(allRows).total/100,'EUR')));out.append(node('small','Montants en euros estimés au taux enregistré. Les dépenses sans montant ne sont pas incluses.'));
 if(unknown.length){const missing=button(unknown.length+' dépense(s) à renseigner ›',()=>showAudit('excluded'));missing.className='secondary budget-missing';out.append(missing)}
 const controls=node('details');controls.className='budget-extra budget-filter-wrap';controls.open=budgetFiltersOpen;
 const filterTitle=node('summary','Filtrer et trier');controls.append(filterTitle);const fields=node('div');fields.className='budget-filter-fields';
 const list=node('div');list.className='budget-entries budget-group-list';
 const search=node('input');search.type='search';search.placeholder='Rechercher une dépense…';search.value=budgetQuery;search.setAttribute('aria-label','Rechercher une dépense');search.oninput=()=>{budgetQuery=search.value;draw()};
 const currency=budgetSelect([['','Toutes les devises'],...currencies.map(c=>[c,c])],budgetCurrency,'Devise',v=>{budgetCurrency=v;draw()});
 const payment=budgetSelect([['','Tous les paiements'],...['Payé','À régler','Partiellement payé','Paiement à vérifier','Montant à renseigner'].map(k=>[k,k])],budgetPayment,'Paiement',v=>{budgetPayment=v;draw()});
 const sorting=budgetSelect([['date','Date croissante'],['date-desc','Date décroissante'],['amount','Montant décroissant'],['name','Nom A–Z']],budgetSort,'Tri des dépenses',v=>{budgetSort=v;draw()});
 for(const [label,input] of [['Recherche',search],['Paiement',payment],['Devise',currency],['Trier par',sorting]]){const l=node('label',label);l.append(input);fields.append(l)}
 const clear=button('Réinitialiser les filtres',()=>{budgetQuery=budgetCurrency=budgetPayment='';budgetSort='date';search.value=currency.value=payment.value='';sorting.value='date';draw()});clear.className='secondary';fields.append(clear);controls.append(fields);controls.ontoggle=()=>{if(controls.isConnected)budgetFiltersOpen=controls.open};
 const heading=node('h3','Dépenses par catégorie');heading.className='budget-section-heading';
 const count=node('small');count.setAttribute('aria-live','polite');
 const actions=node('div');actions.className='budget-group-actions';
 const expand=button('Tout déplier',()=>{for(const d of list.querySelectorAll('.budget-category-group')){budgetOpenGroups.add(d.dataset.category);d.open=true}});
 const collapse=button('Tout replier',()=>{budgetOpenGroups.clear();for(const d of list.querySelectorAll('.budget-category-group'))d.open=false});
 expand.className=collapse.className='secondary';actions.append(expand,collapse);
 out.append(heading,controls,count,actions,list);
 function draw(){
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const found=rows.filter(x=>(!budgetCategory||budgetCategoryFor(x)===budgetCategory)&&(!budgetCurrency||x.currency===budgetCurrency)&&(!budgetPayment||paymentState(x)===budgetPayment)&&norm(x.title).includes(norm(budgetQuery)));
 const active=!!(budgetCurrency||budgetPayment||budgetQuery);
 sync.dataset.filtered=String(!!(budgetCategory||active));showAll.textContent=budgetCategory||active?'Effacer les filtres · tout afficher':'Tout afficher';
 filterTitle.textContent='Filtrer et trier'+(active?' · filtres actifs':'');
 count.textContent=found.length+' dépense(s)'+(active?' · sous-total filtré '+money(euroTotals(found).total/100,'EUR'):' · ouvrir une catégorie pour voir les détails');
 list.replaceChildren();
 function cmp(a,b){if(budgetSort==='amount')return (euroRow(b)?.total??-1)-(euroRow(a)?.total??-1)||a.title.localeCompare(b.title,'fr');if(budgetSort==='name')return a.title.localeCompare(b.title,'fr');if(!a.day||!b.day)return Number(!a.day)-Number(!b.day)||a.title.localeCompare(b.title,'fr');return (budgetSort==='date-desc'?b.day.localeCompare(a.day):a.day.localeCompare(b.day))||a.title.localeCompare(b.title,'fr')}
 for(const key of order){
 if(budgetCategory&&key!==budgetCategory)continue;
 const group=found.filter(x=>budgetCategoryFor(x)===key).sort(cmp);if(active&&!group.length)continue;
 const subt=euroTotals(group),missing=group.filter(x=>!euroRow(x)).length;
 const d=node('details');d.className='budget-category-group';d.dataset.category=key;d.dataset.sectionTile=key;d.open=budgetOpenGroups.has(key)||active;
 const summary=node('summary');summary.className='budget-category-summary';const name=node('div');name.className='budget-group-name';name.append(uiIcon(sectionVisuals[key][0]));const labels=node('div');labels.append(node('strong',names[key]),node('small',group.length+' dépense(s)'+(missing?' · '+missing+' à renseigner':'')));name.append(labels);const right=node('div');right.className='budget-group-total';right.append(node('strong',group.some(x=>euroRow(x))?money(subt.total/100,'EUR'):group.length?'À renseigner':'0 €'),node('span','⌄'));summary.append(name,right);d.append(summary);
 const sub=node('div');sub.className='budget-category-body';
 if(group.length){const amounts=node('div');amounts.className='budget-category-metrics';for(const [label,value] of [['Payé',subt.paid],['À régler',subt.due],['À vérifier',subt.unknown]]){const v=node('div');v.append(node('small',label),node('strong',money(value/100,'EUR')));amounts.append(v)}sub.append(amounts)}
 for(const x of group){
 const row=node('details');row.className='budget-row-compact';row.dataset.budgetId=String(x.id);row.dataset.budgetScope='list';row.open=budgetOpenRows.has(String(x.id));
 const rsum=node('summary');const left=node('div');left.append(node('strong',x.title),node('small',x.day?dateLabel(x.day):'Sans date'));const right=node('div');right.className='budget-row-value';const converted=euroRow(x),p=paymentMeta(x);right.append(node('strong',converted?money(converted.total/100,'EUR'):validAmount(x.amount)&&currencies.includes(x.currency)?money(Number(x.amount),x.currency)+' · conversion indisponible':'À renseigner'));const status=node('span',paymentState(x));status.className='payment-state';status.dataset.state=paymentState(x);right.append(status);rsum.append(left,right);row.append(rsum);
 const inner=node('div');inner.className='budget-row-body';const paymentSlot=node('div');paymentSlot.className='budget-payment-slot';
 if(validAmount(x.amount)&&currencies.includes(x.currency)&&x.currency!=='EUR')inner.append(node('small','Montant d’origine : '+money(Number(x.amount),x.currency)));
 if(p&&converted)inner.append(node('small','Payé : '+money(converted.paid/100,'EUR')+' · Reste : '+money(converted.due/100,'EUR')));
 if(online()&&authorized){inner.append(paymentStatusControl(x,paymentSlot,'list'),paymentSlot);if(x.section==='transports'||isParking(x))inner.append(transportTiming(x));const edit=button('Modifier la dépense',()=>editFromBudget(x,'list'));edit.className='secondary budget-edit-control';inner.append(edit);if(x.section==='budget'){const del=button('Supprimer',async()=>{if(!online()||!authorized||!confirm('Supprimer cette dépense pour les deux membres ? Les justificatifs restent dans Documents.'))return;const {error}=await client.from('trip_items').delete().eq('id',x.id);if(error)fail(error);else reload()});del.className='delete-btn';inner.append(del)}}
 reservationPanel(inner,x);row.append(inner);row.ontoggle=()=>{if(row.isConnected){if(row.open)budgetOpenRows.add(String(x.id));else budgetOpenRows.delete(String(x.id))}};sub.append(row)
 }
 if(!group.length)sub.append(node('p','Aucune dépense enregistrée.'));
 d.append(sub);d.ontoggle=()=>{if(d.isConnected){if(d.open)budgetOpenGroups.add(key);else budgetOpenGroups.delete(key)}};list.append(d)
 }
 if(!found.length&&active)list.append(node('p','Aucun résultat pour ces filtres.'));
 }
 draw();
 const tools=node('details');tools.className='budget-extra budget-tools-wrap';tools.open=budgetToolsOpen;tools.append(node('summary','Convertisseur, taux et export CSV'));
 const toolsBody=node('div');toolsBody.className='budget-tools-body';
 const rates=node('details');rates.className='budget-rates';rates.append(node('summary','Taux de conversion'),node('p',window.CarnetOffline?.rateLabel(budgetRates)||'Taux indicatifs.'));
 const refresh=button('Actualiser les taux et le budget',async()=>{if(!online()||!authorized)return;refresh.disabled=true;try{await window.CarnetOffline?.refreshRates();if(section==='budget'&&authorized)await reload()}finally{refresh.disabled=false}});refresh.className='secondary';if(online())rates.append(refresh);
 const source=safeLink('Source des taux','https://www.frankfurter.dev/');if(source)rates.append(source);toolsBody.append(rates);if(window.CarnetOffline?.renderConverter)window.CarnetOffline.renderConverter(toolsBody,budgetRates);
 const exportButton=button(budgetCategory?'Exporter cette catégorie (CSV)':'Exporter le budget complet (CSV)',()=>exportBudget(rows));exportButton.className='secondary';toolsBody.append(exportButton);if(budgetCategory){const exportAll=button('Exporter le budget complet (CSV)',()=>exportBudget(allRows));exportAll.className='secondary';toolsBody.append(exportAll)}tools.append(toolsBody);tools.ontoggle=()=>{if(tools.isConnected)budgetToolsOpen=tools.open};
 out.append(auditWrap,tools,node('small','Les hôtels, transports et activités sont déjà comptabilisés automatiquement. Ajoutez uniquement les nouvelles dépenses dans Budget.'));
}

let atlasGeo=null,atlasCoords=null,nearHotelId='';
function hotelEnd(x){const inf=hotelInfo(x.notes).info;if(!validISODate(x.day))return null;if(inf['Départ'])return departureISO(inf['Départ']);const m=String(x.notes||'').match(/\b(\d+)\s+nuit(?:s)?\b/i);if(m&&Number(m[1])>0&&Number(m[1])<365){const d=new Date(x.day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+Number(m[1]));return d.toISOString().slice(0,10)}return null}
// Publicly documented property coordinates, not city/province centroids. Explicit saved GPS always takes priority.
const HOTEL_LOCATION_REFERENCE=Object.freeze({
 'chill hotel khaoyai':{gps:[14.6680,101.3957],source:'https://mytriv.com/en/hotel/khao-yai-chill-hotel-khaoyai'},
 'the private pool villas at civilai hill':{gps:[14.64596,101.52051],source:'https://www.thaihotels.com/hotels/civilai-hill-khao-yai-hotel-394265'},
 'lazula forest retreat':{gps:[18.8633,99.2990],source:'https://www.mytriv.com/hotel/chiang-mai-lazula-resort-chiangmai'},
 '99 the heritage':{gps:[18.788881,98.982648],source:'https://www.hotelprio.com/en/hotel/thailand-th/1414692-99-the-heritage-hotel-chiang-mai/'},
 'anda lanta resort':{gps:[7.487303,99.082747],source:'https://www.thailandee.com/en/accommodation-thailand/anda-lanta-resort-koh-lanta-4720'},
 'lanta casa blanca':{gps:[7.592041,99.0324],source:'https://www.ehotelsreviews.com/lanta-casa-blanca-4070959-fr'},
 'ten six hundred bangkok':{gps:[13.70983,100.503239],source:'https://www.infodijogja.com/hotel/46549195-ten-six-hundred-chao-phraya-bangkok-by-preference-managed-by-the-ascott-limited'},
 'hyatt regency bangkok suvarnabhumi airport':{gps:[13.696717,100.751824],source:'https://www.thaihotels.com/hotels/novotel-suvarnabhumi-airport-hotel-bangkok-70240'}
});
function hotelLocation(x){
 if(!x)return null;
 const match=String(x.notes||'').match(/^GPS\s*:\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/m);
 if(match){const gps=[Number(match[1]),Number(match[2])];return hasGPS({gps})?{gps,source:null}:null}
 const key=geoNorm(x.title).replace(/[^a-z0-9]+/g,' ').trim();
 return Object.hasOwn(HOTEL_LOCATION_REFERENCE,key)?HOTEL_LOCATION_REFERENCE[key]:null
}
function hotelGPS(x){return hotelLocation(x)?.gps||null}
function distanceKm(a,b){const rad=Math.PI/180,dy=(b[0]-a[0])*rad,dx=(b[1]-a[1])*rad;const h=Math.sin(dy/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin(dx/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)))}
function geoNorm(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function hotelProvince(x){const addr=geoNorm(hotelInfo(x.notes).info.Adresse||'');const provinces=Object.keys(atlasCoords||{}).sort((a,b)=>b.length-a.length);return provinces.find(p=>addr.includes(geoNorm(p)))||null}
function nearScore(p,x){if(!x)return null;const gps=hotelGPS(x);if(gps&&isLocatableExplorerPlace(p))return distanceKm(gps,p.gps);return null}
function hotelNearbyPlaces(places,hotel,radius=20){if(!hotelGPS(hotel))return [];return places.map(p=>({p,km:nearScore(p,hotel)})).filter(x=>x.km!==null&&x.km<=radius).sort((a,b)=>a.km-b.km||String(a.p.name).localeCompare(String(b.p.name),'fr'))}
let hotelRadius=20;
function openHotelNearby(x){nearHotelId=x?.id||'';hotelRadius=20;atlasFilter={query:'',province:'',cat:'',gps:false,photo:false,fav:false,limit:30};explorerView='atlas';navigate('atlas')}
function svgEl(tag,attrs){const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el}
function atlasViewportClamp(view){
 const size=Math.max(360/24,Math.min(360,view.size));
 const margin=size*.25;
 return {size,x:Math.max(-margin,Math.min(360-size+margin,view.x)),y:Math.max(-margin,Math.min(360-size+margin,view.y))};
}
function atlasViewportZoom(view,factor,from,to=from){
 const size=Math.max(360/24,Math.min(360,view.size/factor));
 return atlasViewportClamp({size,x:view.x+from.x*view.size-to.x*size,y:view.y+from.y*view.size-to.y*size});
}
let atlasRouteMode=false;
function atlasRouteStops(){
 const provinceByTheme={khao:'Nakhon Ratchasima',mae:'Chiang Mai',chiang:'Chiang Mai',lanta:'Krabi',bangkok:'Bangkok',airport:'Samut Prakan'};
 const stops=items.filter(h=>h.section==='hotels'&&validISODate(h.day)).map(h=>{
 const exact=hotelGPS(h),province=hotelProvince(h)||provinceByTheme[hotelTheme(h)],fallback=atlasCoords?.[province];
 return {hotel:h,name:h.title,day:h.day,end:hotelEnd(h),gps:exact||(hasGPS({gps:fallback})?fallback:null),approx:!exact,province};
 });
 const visitDays=[...new Set(items.filter(x=>x.section==='planning'&&validISODate(x.day)&&destinationKey(x.title)==='ayutthaya').map(x=>x.day))];
 for(const day of visitDays){const gps=atlasCoords?.Ayutthaya;stops.push({name:'Ayutthaya',day,gps:hasGPS({gps})?gps:null,approx:true,province:'Ayutthaya',visit:true})}
 return stops.sort((a,b)=>a.day.localeCompare(b.day)||Number(!!b.visit)-Number(!!a.visit)||a.name.localeCompare(b.name,'fr')).map((s,i)=>({...s,number:i+1}));
}
function atlasClusterGroups(entries,size){
 const cell=size*32/360,groups=new Map();
 for(const entry of entries){
 const p=entry.point;
 const family=p.stop?'route':p.hotel?'hotel':p.rows?'approx':'places';
 const key=family+':'+Math.floor(entry.x/cell)+':'+Math.floor(entry.y/cell);
 if(!groups.has(key))groups.set(key,[]);
 groups.get(key).push(entry);
 }
 return [...groups.values()];
}
function atlasMap(container,places,hotel){
 container.replaceChildren();
 const exact=places.filter(hasGPS),grouped=Object.create(null);
 for(const p of places.filter(p=>!hasGPS(p)))if(hasGPS({gps:atlasCoords?.[p.province]}))(grouped[p.province]??=[]).push(p);
 const stops=atlasRouteStops();const points=atlasRouteMode?stops.filter(s=>s.gps).map(stop=>({gps:stop.gps,stop})): [...exact.map(p=>({gps:p.gps,p})),...Object.entries(grouped).map(([province,rows])=>({gps:atlasCoords[province],province,rows}))];
 const hotels=hotel?[hotel]:(!atlasFilter.query&&!atlasFilter.province&&!atlasFilter.cat&&!atlasFilter.fav&&!atlasFilter.photo?items.filter(x=>x.section==='hotels'):[]);
 if(!atlasRouteMode)for(const h of hotels){const gps=hotelGPS(h);if(gps)points.push({gps,hotel:h})}
 const bounds=points.length?points.map(p=>p.gps):[[5.5,97],[21,106]];
 const minLat=Math.min(...bounds.map(p=>p[0]))-.45,maxLat=Math.max(...bounds.map(p=>p[0]))+.45,minLon=Math.min(...bounds.map(p=>p[1]))-.45,maxLon=Math.max(...bounds.map(p=>p[1]))+.45;
 const mid=(minLat+maxLat)/2*Math.PI/180,cos=Math.max(.1,Math.cos(mid));
 const scale=Math.min(330/Math.max(.5,(maxLon-minLon)*cos),340/Math.max(.5,maxLat-minLat));
 const proj=(lat,lon)=>[180+(lon-(minLon+maxLon)/2)*cos*scale,180-(lat-(minLat+maxLat)/2)*scale];
 const frame=node('div');frame.className='atlas-map-frame';
 const svg=svgEl('svg',{viewBox:'0 0 360 360',role:'group',tabindex:0,'aria-label':'Carte interactive. Flèches pour déplacer, plus et moins pour zoomer, 0 pour recentrer.'});svg.classList.add('atlas-interactive');
 const land=svgEl('g',{'aria-hidden':'true'}),markers=svgEl('g',{});
 for(const [country,polys] of Object.entries(atlasGeo||{})){if(!Array.isArray(polys))continue;for(const poly of polys){if(!Array.isArray(poly)||!poly.length)continue;const coords=poly.filter(p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite)).map(p=>proj(p[1],p[0]));if(coords.length<3)continue;const shape=svgEl('polygon',{points:coords.map(p=>p.join(',')).join(' '),'vector-effect':'non-scaling-stroke'});shape.classList.add(country==='Thailand'?'atlas-land-thai':'atlas-land-neighbor');land.append(shape)}}
 const placeLabels=svgEl('g',{'aria-hidden':'true','pointer-events':'none'});const labelEntries=[];for(const province of ['Chiang Mai','Chiang Rai','Nakhon Ratchasima','Ayutthaya','Bangkok','Krabi','Phang Nga','Phuket','Surat Thani','Ubon Ratchathani','Kanchanaburi','Chonburi','Sukhothai','Mae Hong Son']){const gps=atlasCoords?.[province];if(!hasGPS({gps}))continue;const [x,y]=proj(...gps);const t=svgEl('text',{class:'atlas-province-label','text-anchor':'middle'});t.textContent=province;placeLabels.append(t);labelEntries.push({t,x,y})}const routeLayer=svgEl('g',{'aria-hidden':'true'});if(atlasRouteMode){for(let i=1;i<stops.length;i++){const a=stops[i-1],b=stops[i];if(!a.gps||!b.gps)continue;const [x1,y1]=proj(...a.gps),[x2,y2]=proj(...b.gps);const line=svgEl('line',{x1,y1,x2,y2,'vector-effect':'non-scaling-stroke',class:'atlas-route-line'});routeLayer.append(line)}}svg.append(land,placeLabels,routeLayer,markers);frame.append(svg);
 const detail=node('div');detail.className='map-selection atlas-map-detail';detail.setAttribute('aria-live','polite');detail.append(node('p','Touchez un repère pour découvrir le lieu.'));
 const controls=node('div');controls.className='atlas-map-tools';
 const zoomText=node('span','1×');zoomText.className='atlas-zoom-label';zoomText.setAttribute('aria-live','polite');
 const zoomIn=button('+',()=>zoom(1.6)),zoomOut=button('−',()=>zoom(1/1.6)),resetView=button('⌖',()=>{view={x:0,y:0,size:360};paint()});
 for(const [b,label] of [[zoomIn,'Zoom avant'],[zoomOut,'Zoom arrière'],[resetView,'Recentrer la carte']]){b.setAttribute('aria-label',label);b.title=label;b.className='atlas-map-tool'}
 const fullScreen=button('⛶',async()=>{try{if(document.fullscreenElement===frame)await document.exitFullscreen();else if(frame.requestFullscreen)await frame.requestFullscreen();else msg('Plein écran non pris en charge par ce navigateur.')}catch{msg('Le plein écran n’est pas disponible.')}});fullScreen.className='atlas-map-tool';fullScreen.setAttribute('aria-label','Afficher en plein écran');frame.addEventListener('fullscreenchange',()=>{const active=document.fullscreenElement===frame;fullScreen.textContent=active?'×':'⛶';fullScreen.setAttribute('aria-label',active?'Quitter le plein écran':'Afficher en plein écran')});controls.append(zoomIn,zoomOut,resetView,fullScreen,zoomText);frame.append(controls);
 const legend=node('div');legend.className='atlas-map-legend';for(const [kind,label] of [['place','Lieu GPS'],['favorite','Favori'],['hotel','Hôtel'],['approx','Province approximative']]){const entry=node('span');const dot=node('i');dot.dataset.mapKind=kind;entry.append(dot,document.createTextNode(label));legend.append(entry)}
 const entries=[];const hits=new WeakMap();let selected=null,view={x:0,y:0,size:360},raf=0,clusterKey='',visibleEntries=[];
 function paint(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;svg.setAttribute('viewBox',[view.x,view.y,view.size,view.size].join(' '));const factor=view.size/360;for(const {t,x,y} of labelEntries){t.setAttribute('transform','translate('+x+' '+y+') scale('+factor+')');t.setAttribute('y','-14');t.setAttribute('visibility',view.size<=180?'visible':'hidden')}
 const key=(Math.round(Math.log2(360/view.size)*4)/4).toFixed(2);if(key!==clusterKey){clusterKey=key;rebuildClusters()}for(const entry of visibleEntries){entry.g.setAttribute('transform','translate('+entry.x+' '+entry.y+') scale('+factor+')')}
 zoomText.textContent=(360/view.size).toFixed(1).replace(/\.0$/,'')+'×';zoomIn.disabled=view.size<=360/24+.001;zoomOut.disabled=view.size>=359.999;resetView.disabled=view.size===360&&Math.abs(view.x)<.001&&Math.abs(view.y)<.001})}
 function zoom(factor,at={x:.5,y:.5}){view=atlasViewportZoom(view,factor,at);paint()}
 function select(entry){
 if(document.fullscreenElement===frame)document.exitFullscreen().then(()=>detail.scrollIntoView({block:'nearest'})).catch(()=>{});
 if(selected)selected.g.classList.remove('atlas-marker-selected');selected=entry;entry.g.classList.add('atlas-marker-selected');
 const point=entry.point;detail.replaceChildren();
 if(point.cluster){detail.append(node('h3',point.cluster.length+' repères regroupés'),node('small','Zoomez ou sélectionnez un lieu ci-dessous.'));if(view.size>15.001){detail.append(button('Zoomer sur ce groupe',()=>{const at={x:(entry.x-view.x)/view.size,y:(entry.y-view.y)/view.size};zoom(2,at)}))}const choices=node('div');choices.className='atlas-cluster-list';for(const member of point.cluster){const p=member.point;const label=p.stop?p.stop.number+' · '+p.stop.name:p.p?.name||p.hotel?.title||p.province+' · '+p.rows.length+' lieux approximatifs';choices.append(button(label,()=>select(member)))}detail.append(choices);return}
 if(point.stop){const s=point.stop;detail.append(node('small','ÉTAPE '+s.number+' · '+(s.approx?'POSITION APPROXIMATIVE':'GPS ENREGISTRÉ')),node('h3',s.name),node('p',hotelDateShort(s.day)+(s.end?' – '+hotelDateShort(s.end):'')));if(s.approx)detail.append(node('small','Centre de '+(s.province||'la province')+' ; ce repère ne localise pas précisément le lieu.'));if(s.hotel)detail.append(button('Voir la fiche hôtel',()=>openHotel(s.hotel.id)));else detail.append(button('Voir la journée',()=>{selectedDay=s.day;navigate('planning')}));return}
 if(point.hotel){detail.append(node('small','HÉBERGEMENT'),node('h3',point.hotel.title),button('Voir la fiche hôtel',()=>openHotel(point.hotel.id)));return}
 if(point.rows){detail.append(node('small','POSITION APPROXIMATIVE'),node('h3',point.province),node('p',point.rows.length+' lieux sans GPS individuel — centre de province, pas leur emplacement.'));detail.append(button('Filtrer cette province',()=>{atlasFilter.province=point.province;atlasFilter.limit=30;renderAtlas($('items'))}));return}
 const p=point.p;
 if(online()&&p.photo?.url){const imageLink=safeLink('Source photo',p.photo.url);if(imageLink){const img=node('img');img.className='atlas-selected-photo';img.src=imageLink.href;img.alt=String(p.name);img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();detail.append(img);const credit=node('small','Photo : '+(p.photo.author||'Auteur à vérifier')+' · '+(p.photo.license||'Licence à vérifier'));for(const [label,url] of [['Source',p.photo.file],['Licence',p.photo.licenseUrl]]){const a=safeLink(label,url);if(a)credit.append(document.createTextNode(' · '),a)}detail.append(credit)}}
 detail.append(node('small',[p.province,p.cat].filter(Boolean).join(' · ')),node('h3',p.name),node('p',p.desc||''));
 const actions=node('div');actions.className='hotel-links';const link=safeLink('Google Maps','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.gps.join(',')));if(link)actions.append(link);
 if(online()&&authorized){const f=button(favRow(p)?'♥ Retirer des favoris':'♡ Ajouter aux favoris',()=>{if(online()&&authorized)toggleAtlasFav(p,f)});f.setAttribute('aria-pressed',String(!!favRow(p)));actions.append(f)}
 if(actions.childElementCount)detail.append(actions);if(online()&&authorized)detail.append(atlasSchedule(p));
 }
 const ordered=points.slice().sort((a,b)=>Number(!!a.hotel)-Number(!!b.hotel)||Number(!!a.p&&!!favRow(a.p))-Number(!!b.p&&!!favRow(b.p)));
 for(const point of ordered){
 const [x,y]=proj(...point.gps);const kind=point.stop?(point.stop.approx?'route-approx':'route'):point.hotel?'hotel':point.rows?'approx':favRow(point.p)?'favorite':'place';
 const g=svgEl('g',{tabindex:0,role:'button','aria-label':point.stop?point.stop.number+' · '+point.stop.name+(point.stop.approx?' (approximatif)':''):point.p?.name||point.hotel?.title||point.province,'data-map-kind':kind,transform:'translate('+x+' '+y+')'});g.classList.add('atlas-marker');
 const r=point.stop?10:kind==='hotel'?8.5:kind==='approx'?10:kind==='favorite'?7.5:5.5;
 g.append(svgEl('circle',{r:Math.max(12,r+3),fill:'transparent',stroke:'none',class:'atlas-marker-hit'}),svgEl('circle',{r,class:'atlas-marker-dot','stroke-width':1.5}));
 if(point.stop||point.rows||kind==='hotel'||kind==='favorite'){const t=svgEl('text',{x:0,y:3,'font-size':kind==='approx'?8:9,'text-anchor':'middle',class:'atlas-marker-label','pointer-events':'none'});t.textContent=point.stop?String(point.stop.number):point.rows?String(point.rows.length):kind==='hotel'?'H':'♥';g.append(t)}
 const title=svgEl('title',{});title.textContent=point.stop?point.stop.name:point.p?.name||point.hotel?.title||point.province;g.append(title);
 const entry={g,x,y,point};entries.push(entry);hits.set(g,entry);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();select(entry)}};g.onclick=e=>{if(e.detail===0)select(entry)};markers.append(g);
 }
 function rebuildClusters(){
 const focused=markers.contains(document.activeElement)?document.activeElement:null;
 const groups=atlasClusterGroups(entries,view.size);visibleEntries=[];
 const fragment=document.createDocumentFragment();
 for(const members of groups){
 if(members.length===1){const entry=members[0];visibleEntries.push(entry);fragment.append(entry.g);continue}
 const x=members.reduce((n,e)=>n+e.x,0)/members.length,y=members.reduce((n,e)=>n+e.y,0)/members.length;
 const kind=members[0].point.stop?'route-cluster':members[0].point.rows?'approx-cluster':members[0].point.hotel?'hotel-cluster':'cluster';
 const g=svgEl('g',{tabindex:0,role:'button','aria-label':members.length+' repères regroupés','data-map-kind':kind});g.classList.add('atlas-marker');
 const r=members.length>99?14:12;g.append(svgEl('circle',{r:r+4,fill:'transparent',stroke:'none',class:'atlas-marker-hit'}),svgEl('circle',{r,class:'atlas-marker-dot','stroke-width':1.5}));
 const t=svgEl('text',{x:0,y:3.5,'font-size':10,'text-anchor':'middle',class:'atlas-marker-label','pointer-events':'none'});t.textContent=String(members.length);g.append(t);
 const entry={g,x,y,point:{cluster:members}};hits.set(g,entry);visibleEntries.push(entry);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();select(entry)}};g.onclick=e=>{if(e.detail===0)select(entry)};fragment.append(g);
 }
 markers.replaceChildren(fragment);if(focused&&focused.isConnected)focused.focus({preventScroll:true});else if(focused)svg.focus({preventScroll:true});
 }
 const pointers=new Map();let start=null,moved=false;
 const local=e=>{const r=svg.getBoundingClientRect();return {x:(e.clientX-r.left)/Math.max(1,r.width),y:(e.clientY-r.top)/Math.max(1,r.height)}};
 const gesture=()=>{const p=[...pointers.values()];if(p.length<2)return {center:p[0],distance:0};return {center:{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2},distance:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}};
 function rebase(){const g=gesture();start={...g,view:{...view}}}
 let tapEntry=null;
 svg.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;if(pointers.size>=2)return;
 const pos=local(e);if(!pointers.size){moved=false;tapEntry=hits.get(e.target.closest?.('.atlas-marker'));}else{moved=true;tapEntry=null;}
 pointers.set(e.pointerId,pos);try{svg.setPointerCapture(e.pointerId)}catch{}rebase();svg.classList.add('atlas-map-dragging')});
 svg.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||!start)return;pointers.set(e.pointerId,local(e));const g=gesture();if(!moved&&Math.hypot(g.center.x-start.center.x,g.center.y-start.center.y)<.014)return;moved=true;
 if(g.distance>0&&start.distance>0)view=atlasViewportZoom(start.view,g.distance/start.distance,start.center,g.center);
 else view=atlasViewportClamp({size:start.view.size,x:start.view.x+(start.center.x-g.center.x)*start.view.size,y:start.view.y+(start.center.y-g.center.y)*start.view.size});paint()});
 function end(e,cancel=false){if(!pointers.has(e.pointerId))return;const entry=!cancel&&!moved&&pointers.size===1?tapEntry:null;pointers.delete(e.pointerId);if(pointers.size){moved=true;rebase()}else{start=null;tapEntry=null;svg.classList.remove('atlas-map-dragging');if(entry)select(entry)}}
 svg.addEventListener('pointerup',e=>end(e));svg.addEventListener('pointercancel',e=>end(e,true));svg.addEventListener('lostpointercapture',e=>end(e,true));
 svg.addEventListener('wheel',e=>{if(!e.ctrlKey&&!svg.matches(':focus-within'))return;e.preventDefault();zoom(Math.exp(Math.max(-1,Math.min(1,-e.deltaY*.002))),local(e))},{passive:false});
 svg.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.6)}else if(e.key==='-'){e.preventDefault();zoom(1/1.6)}else if(e.key==='0'){e.preventDefault();view={x:0,y:0,size:360};paint()}else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const step=view.size*.15;view=atlasViewportClamp({size:view.size,x:view.x+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),y:view.y+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0)});paint()}});
 const modes=node('div');modes.className='atlas-map-modes';modes.setAttribute('role','group');modes.setAttribute('aria-label','Vue cartographique');
 for(const [route,label] of [[false,'Découvertes'],[true,'Notre itinéraire']]){const b=button(label,()=>{if(atlasRouteMode===route)return;atlasRouteMode=route;atlasMap(container,places,hotel);container.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})});b.setAttribute('aria-pressed',String(atlasRouteMode===route));modes.append(b)}
 container.append(modes,node('small','Glissez pour vous déplacer · pincez à deux doigts pour zoomer.'),frame);const detailed=safeLink('Fond routier détaillé · OpenStreetMap (Internet)','https://www.openstreetmap.org/#map=6/13.5/101');if(detailed)container.append(detailed);
 if(atlasRouteMode){
 const routeInfo=node('small','Étapes issues du carnet · traits indicatifs entre étapes, pas des routes ni des trajets calculés. Les filtres de découvertes ne modifient pas cet itinéraire.');
 container.append(routeInfo,detail);
 const list=node('div');list.className='atlas-route-list';
 for(const s of stops){const row=node('div');row.className='atlas-route-stop';const number=node('span',String(s.number));number.className='atlas-route-number';const copy=node('div');copy.append(node('strong',s.name),node('small',hotelDateShort(s.day)+(s.end?' – '+hotelDateShort(s.end):'')+' · '+(!s.gps?'GPS manquant':s.approx?'Centre de province':'GPS enregistré')));row.append(number,copy);
 const entry=entries.find(e=>e.point.stop===s);
 const b=button(entry?'Voir sur la carte':'Voir la fiche',()=>{if(entry){const size=Math.min(view.size,90);view=atlasViewportClamp({size,x:entry.x-size/2,y:entry.y-size/2});paint();select(entry);frame.scrollIntoView({block:'nearest',behavior:'smooth'})}else if(s.hotel)openHotel(s.hotel.id);else{selectedDay=s.day;navigate('planning')}});b.className='secondary';row.append(b);list.append(row)}
 if(!stops.length)list.append(node('p','Aucune étape datée dans le carnet.'));container.append(list);
 }else{container.append(legend,node('small',exact.length+' lieux GPS · '+Object.keys(grouped).length+' regroupements approximatifs · '+hotels.filter(h=>hotelGPS(h)).length+' hôtels GPS. Les nombres dans les bulles indiquent les repères regroupés. Fond schématique local, sans calcul routier.'),detail)}
 paint();
}
function scheduleMeta(x){const n=String(x.notes||'');const start=n.match(/^Heure\s*:\s*([01]\d|2[0-3]):([0-5]\d)\s*$/m);const duration=n.match(/^Durée\s*:\s*(\d{1,6})\s*min\s*$/m);return {start:start?start[1]+':'+start[2]:'',minutes:duration&&Number(duration[1])>=1&&Number(duration[1])<=525600?Number(duration[1]):null}}
// Calendar projections only: the source reservation and budget row remain unique.
function eventRange(x){if(!validISODate(x.day))return null;const t=scheduleMeta(x);if(!t.start||!t.minutes)return null;const start=Date.parse(x.day+'T00:00:00Z')/60000+Number(t.start.slice(0,2))*60+Number(t.start.slice(3));return {start,end:start+t.minutes}}
function eventOnDay(x,day){if(!validISODate(day)||!validISODate(x.day))return null;const base=Date.parse(day+'T00:00:00Z')/60000,r=eventRange(x),parking=isParking(x);if(!r){if(x.day!==day)return null;const t=scheduleMeta(x);const from=t.start?Number(t.start.slice(0,2))*60+Number(t.start.slice(3)):null;return {from,to:null,continued:false,continues:false,parking,entry:parking&&from!==null,exit:false}}if((parking?r.end<base:r.end<=base)||r.start>=base+1440)return null;return {from:Math.max(0,r.start-base),to:Math.min(1440,r.end-base),continued:r.start<base,continues:parking?r.end>=base+1440:r.end>base+1440,parking,entry:parking&&r.start>=base,exit:parking&&r.end>=base&&r.end<base+1440}}
function eventLastDay(x){const r=eventRange(x);return r?new Date((r.end-(isParking(x)?0:1))*60000).toISOString().slice(0,10):null}
function eventEligible(x){return ['planning','transports','activites'].includes(x.section)||isParking(x)}
function sliceClock(m){return m===1440?'24:00':dayClock(m)}
function eventSliceText(s){if(s.parking){const labels=[];if(s.entry)labels.push('Entrée '+sliceClock(s.from));if(s.exit)labels.push('Sortie '+sliceClock(s.to));return labels.join(' · ')||'Stationnement en cours'}return [s.continued?'Suite de l’événement':null,s.from===null?null:sliceClock(s.from)+(s.to!==null?' – '+sliceClock(s.to):''),s.continues?'Se poursuit le lendemain':null].filter(Boolean).join(' · ')}
function timelineEntries(rows,day){const entries=[];for(const x of rows){const s=eventOnDay(x,day);if(!s)continue;if(!s.parking){entries.push({x,slice:s,from:s.from,to:s.to,anchor:true});continue}if(s.entry)entries.push({x,slice:s,from:s.from,to:s.from,anchor:true,kind:'entry'});if(s.exit)entries.push({x,slice:s,from:s.to,to:s.to,anchor:true,kind:'exit'});if(!s.entry&&!s.exit)entries.push({x,slice:s,from:null,to:null,anchor:false,kind:s.from===null?'unscheduled':'ongoing'})}return entries.sort((a,b)=>(a.from??1441)-(b.from??1441)||a.x.title.localeCompare(b.x.title,'fr'))}
function timelineGaps(entries,enabled=true){let last=null;return entries.map(e=>{if(!e.anchor||e.from===null)return null;const gap=enabled&&last!==null&&e.from-last>=30?e.from-last:null;if(e.to!==null)last=Math.max(last??0,e.to);else last=null;return gap})}
function sortScheduled(rows){return rows.slice().sort((a,b)=>(scheduleMeta(a).start||'99:99').localeCompare(scheduleMeta(b).start||'99:99')||a.title.localeCompare(b.title,'fr'))}
function timingDuration(m){if(!Number.isInteger(m)||m<1)return 'À préciser';const d=Math.floor(m/1440),h=Math.floor(m%1440/60),n=m%60;return [d?d+' j':'',h?h+' h':'',n?n+' min':''].filter(Boolean).join(' ')}
function transportTiming(x){
 const t=scheduleMeta(x),wrap=node('div'),bar=node('div');wrap.className='transport-timing-wrap';bar.className='transport-timing';
 const canEdit=online()&&authorized;const panel=canEdit?makeTimingEditor(x):null;
 for(const [label,value,focus] of [[/parking|stationnement/i.test(x.title)?'Entrée (heure locale)':'Départ (heure locale)',t.start||'À préciser','time'],['Durée',timingDuration(t.minutes),'days']]){
  const cell=canEdit?button('',()=>{panel.open=true;panel.querySelector('[data-timing-field="'+focus+'"]')?.focus()}):node('div');
  cell.className='timing-tile';cell.append(node('small',label),node('strong',value));if(canEdit){const edit=node('span','✎ Modifier');edit.className='timing-edit-hint';cell.append(edit);cell.setAttribute('aria-label','Modifier '+label+' : '+value)}bar.append(cell)
 }
 wrap.append(bar);if(panel)wrap.append(panel);else wrap.append(node('small','Modification disponible en ligne.'));return wrap
}
function transportMetricMatches(x,key){return key==='ready'?['Confirmé','Terminé'].includes(x.status):key==='nohour'?!scheduleMeta(x).start:key==='nodate'?!x.day:true}
function transportOverview(rows,onMetric){
 const a=node('article');a.className='transport-overview';
 const ready=rows.filter(x=>['Confirmé','Terminé'].includes(x.status)).length;
 const dated=rows.filter(x=>x.day),undated=rows.length-dated.length;
 const missing=rows.filter(x=>!scheduleMeta(x).start).length;
 a.append(node('h3','Nos trajets en un coup d’œil'));
 const grid=node('div');grid.className='transport-metrics';
 for(const [key,label,value] of [['all','Trajets',rows.length],['ready','Confirmés ou terminés',ready],['nohour','Sans heure',missing],['nodate','Sans date',undated]]){
  const cell=button('',()=>onMetric(key,label));cell.className='ev199-transport-metric';cell.dataset.metric=key;cell.setAttribute('aria-label',value+' '+label+' : afficher la liste');cell.append(node('strong',String(value)),node('small',label));grid.append(cell)
 }
 a.append(grid,uiProgress(ready,rows.length));
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const next=dated.find(x=>x.day>=day);
 if(next){const b=button('Voir la prochaine journée de transport · '+hotelDateShort(next.day),()=>openTransportDay(next));b.className='secondary transport-day-link';a.append(b)}
 a.append(node('small','Horaires locaux enregistrés uniquement. Les correspondances et les délais de transfert restent à vérifier, notamment entre différents fuseaux horaires.'));
 return a
}
function openTransportDay(x){
 if(!x.day||!tripDays().includes(x.day))return;
 selectedDay=x.day;navigate('planning');
}
function transportDayLink(x){
 if(!x.day||!tripDays().includes(x.day))return null;
 const b=button('Voir la journée dans le planning',()=>openTransportDay(x));b.className='secondary transport-day-link';return b
}
function isParking(x){return ['transports','budget'].includes(x.section)&&/\b(?:parking|stationnement)\b/i.test(x.title||'')}
function budgetCategoryFor(x){return isParking(x)?'budget':x.section}
function overlapRows(rows,day){const scheduled=rows.filter(x=>!isParking(x)).map(x=>({x,s:eventOnDay(x,day)})).filter(e=>e.s&&e.s.from!==null&&e.s.to!==null).map(e=>({x:e.x,from:e.s.from,to:e.s.to})).sort((a,b)=>a.from-b.from);const conflicts=[];for(let i=0;i<scheduled.length;i++)for(let j=i+1;j<scheduled.length&&scheduled[j].from<scheduled[i].to;j++)conflicts.push([scheduled[i].x.title,scheduled[j].x.title]);return conflicts}
function buildTimingNotes(raw,time,minutes){const notes=String(raw||'').split('\n').filter(l=>!/^Heure\s*:|^Durée\s*:/.test(l)).join('\n').trim();return [notes,time?'Heure : '+time:'',minutes?'Durée : '+minutes+' min':''].filter(Boolean).join('\n')}
function makeTimingEditor(x){
 const d=node('details');d.className='payment-panel timing-panel inline-timing-editor';d.append(node('summary','Modifier l’horaire et la durée'));const meta=scheduleMeta(x);
 const time=node('input');time.type='time';time.value=meta.start;time.dataset.timingField='time';const l=node('label',/parking|stationnement/i.test(x.title)?'Heure locale d’entrée':'Heure locale de départ ou de visite');l.append(time);
 const grid=node('div');grid.className='timing-duration-grid';const fields=[];
 for(const [key,label,max,val] of [['days','Jours',365,Math.floor((meta.minutes||0)/1440)],['hours','Heures',23,Math.floor((meta.minutes||0)%1440/60)],['minutes','Minutes',59,(meta.minutes||0)%60]]){const input=node('input');input.type='number';input.inputMode='numeric';input.min='0';input.max=String(max);input.step='1';input.placeholder='0';input.value=meta.minutes?String(val):'';input.dataset.timingField=key;const lab=node('label',label);lab.append(input);grid.append(lab);fields.push(input)}
 const status=node('p');status.className='timing-feedback';status.setAttribute('role','status');
 const actions=node('div');actions.className='timing-save-actions';
 const cancel=button('Annuler',()=>{time.value=meta.start;fields.forEach((f,i)=>f.value=meta.minutes?String([Math.floor(meta.minutes/1440),Math.floor(meta.minutes%1440/60),meta.minutes%60][i]):'');status.textContent='';d.open=false});cancel.className='secondary';
 const save=button('Enregistrer',async()=>{if(!online()||!authorized||!client){status.textContent='Reconnectez-vous pour enregistrer.';return}const v=fields.map(f=>f.value===''?0:Number(f.value));if(v.some((n,i)=>!Number.isInteger(n)||n<0||n>Number(fields[i].max))||v[0]*1440+v[1]*60+v[2]>525600){status.textContent='Durée invalide (365 jours maximum).';return}if(time.value&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time.value)){status.textContent='Heure invalide.';return}
 const minutes=v[0]*1440+v[1]*60+v[2],notes=buildTimingNotes(x.notes,time.value,minutes),active=client,g=networkGeneration,l=lockGeneration;
 save.disabled=cancel.disabled=true;[time,...fields].forEach(f=>f.disabled=true);status.textContent='Enregistrement…';
 try{let q=active.from('trip_items').update({notes,updated_at:new Date().toISOString()}).eq('id',x.id);q=x.updated_at==null?q.is('updated_at',null):q.eq('updated_at',x.updated_at);const {data,error}=await q.select('id');if(active!==client||g!==networkGeneration||l!==lockGeneration||!authorized)return;if(error)throw error;if(!data?.length)throw Error('Élément modifié entre-temps. Actualisez le carnet.');status.textContent='Enregistré.';msg('Horaire et durée enregistrés.');d.open=false;await reload(true)}catch(e){if(active===client&&g===networkGeneration&&l===lockGeneration&&authorized){status.textContent=e?.message||'Échec de l’enregistrement.';fail(e)}}finally{save.disabled=cancel.disabled=false;[time,...fields].forEach(f=>f.disabled=false)}});save.className='primary';actions.append(cancel,save);d.append(l,node('small','Durée facultative · laisser les trois champs vides pour supprimer la durée.'),grid,actions,status);return d
}
function timingPanel(x,a){if(online()&&authorized)a.append(makeTimingEditor(x))}
function dayRouteLink(rows){const stops=sortScheduled(rows).filter(x=>x.section==='activites').map(x=>{const marker=String(x.notes||'').match(/^atlas-lieu:(.+)$/m);const place=marker&&atlasData?.find(p=>String(p.id)===marker[1]);return place&&hasGPS(place)?place.gps.join(','):place?.loc||x.title+' Thailand'}).filter(Boolean);if(stops.length<2)return null;const first=stops.slice(0,5);const params=new URLSearchParams({api:'1',origin:first[0],destination:first.at(-1),travelmode:'driving'});if(first.length>2)params.set('waypoints',first.slice(1,-1).join('|'));return safeLink(stops.length>5?'Voir les cinq premières étapes sur Maps':'Calculer le trajet des activités dans Maps','https://www.google.com/maps/dir/?'+params)}
function exportBudget(rows){const field=v=>{let str=String(v??'');if(/^[\s]*[=+\-@\t\r]/.test(str))str="'"+str;return '"'+str.replace(/"/g,'""')+'"'};const data=[['Rubrique','Date','Libellé','Devise origine','Total origine','Payé origine','Reste origine','Statut paiement','Total EUR estimé','Payé EUR estimé','Reste EUR estimé','Taux devise par EUR','Date du taux'],...rows.map(x=>{const p=paymentMeta(x);return[budgetCategoryFor(x)==='budget'?'Autres dépenses':sections[budgetCategoryFor(x)],x.day,x.title,x.currency,x.amount,p?p.paidCents/100:'',p?(cents(x.amount)-p.paidCents)/100:'',paymentState(x),euroRow(x)?euroRow(x).total/100:'',p&&euroRow(x)?euroRow(x).paid/100:'',p&&euroRow(x)?euroRow(x).due/100:'',budgetRates[x.currency]??'',budgetRates.date]})].map(r=>r.map(field).join(';')).join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+data],{type:'text/csv;charset=utf-8'}));const a=node('a');a.href=url;a.download='budget-voyage.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}

const curatedActivities=[["ky-safari","khao","Safari guidé dans Khao Yai","Nature",1,"Demi-journée","Observer la faune sauvage avec un guide dans une vraie forêt tropicale. Aucune observation n’est garantie.","Khao Yai National Park Visitor Center"],["ky-water","khao","Cascade Haew Suwat","Nature",1,"2–3 h","Une cascade emblématique, à combiner avec le safari pour limiter les trajets.","Haew Suwat Waterfall"],["ky-night","khao","Safari nocturne encadré","Insolite",0,"1–2 h","Découvrir la forêt après le coucher du soleil, si une sortie officielle est disponible.","Khao Yai National Park Visitor Center"],["ky-villa","khao","Dîner en tête-à-tête et piscine privée","Détente",1,"Soirée","Profiter de la villa et du panorama sans multiplier les déplacements.",""],["ayut-heritage","ayutthaya","Temples d’Ayutthaya et Bang Pa-In","Culture",2,"Selon transfert","Optimiser la visite déjà prévue, sans ajouter un deuxième trajet avant le vol.","Wat Mahathat Ayutthaya"],["mae-village","mae","Mae Kampong : village et café panoramique","Nature",1,"2–3 h","Maisons en bois, ruisseau et café avec vue sur les toits du village.","Rabiang View Mae Kampong Café"],["mae-falls","mae","Cascade et temple de Mae Kampong","Nature",1,"2–3 h","Une balade dans la forêt, proche de votre hébergement.","Mae Kampong Waterfall"],["mae-kew","mae","Panorama de Kew Fin","Nature",0,"1–2 h","Observer les crêtes forestières et, si la météo le permet, les paysages dans la brume.","Kew Fin Viewpoint"],["mae-hot","mae","Bains thermaux de San Kamphaeng","Détente",0,"2–3 h","Une parenthèse bien-être à envisager sur le trajet vers Chiang Mai. Vérifier les bains individuels.","San Kamphaeng Hot Springs"],["mae-relax","mae","Demi-journée de détente en forêt","Détente",1,"Demi-journée","Profiter de votre retraite en pleine nature sans programme imposé.",""],["cnx-temples","chiang","Wat Phra Singh et Wat Chedi Luang","Culture",1,"2–3 h","Deux temples majeurs accessibles à pied depuis la vieille ville.","Wat Chedi Luang Chiang Mai"],["cnx-cook","chiang","Cours de cuisine thaïlandaise en duo","Gastronomie",0,"Demi-journée","Préférer un petit groupe ou une formule privée, avec adaptation des ingrédients.","Chiang Mai Old City Thai cooking class"],["cnx-evening","chiang","Vieille ville en tuk-tuk au crépuscule","Culture",1,"2–3 h","Une découverte de l’ambiance du soir, sans longue excursion loin du centre.","Chiang Mai Old City"],["lanta-rok","lanta","Snorkeling à Koh Rok et Koh Haa","Mer",1,"Journée","Eau claire, récifs et îles tropicales : choisir une sortie en petit groupe ou privée, selon les conditions de mer.","Koh Rok Thailand"],["lanta-sunset","lanta","Longtail privé au coucher du soleil","Mer",1,"2–3 h","Une sortie en bateau traditionnel rien qu’à vous, sous réserve de météo et de disponibilité.","Kantiang Bay Koh Lanta"],["lanta-beach","lanta","Kantiang Bay et Bamboo Bay","Mer",1,"Demi-journée","Explorer les plages du sud, se baigner et faire une pause face à la mer.","Bamboo Bay Koh Lanta"],["lanta-park","lanta","Phare et parc national de Mu Ko Lanta","Nature",0,"2–3 h","Une balade à la pointe sud de l’île, à combiner avec les plages voisines.","Mu Ko Lanta National Park"],["lanta-mangrove","lanta","Mangrove de Tung Yee Peng","Insolite",0,"2–3 h","Découvrir les canaux en bateau ou kayak, sans interaction forcée avec la faune.","Thung Yee Pheng Mangrove"],["lanta-old","lanta","Lanta Old Town et déjeuner sur pilotis","Gastronomie",1,"2–3 h","Maisons en bois et déjeuner face à l’eau, loin des grands resorts.","Lanta Old Town"],["lanta-spa","lanta","Massage en duo et journée plage-piscine","Détente",1,"Demi-journée","Garder du temps pour profiter pleinement des hôtels et des soins en couple.",""],["bkk-lv","bangkok","Louis Vuitton — Visionary Journeys","Shopping et design",1,"1–2 h","Une exposition immersive à combiner avec Gaysorn et Chit Lom. Vérifier le maintien de l’exposition en janvier et les créneaux.","LV The Place Bangkok"],["bkk-river","bangkok","Wat Arun et coucher de soleil sur le fleuve","Culture",1,"2–3 h","Découvrir le temple puis contempler le Chao Phraya depuis la rive opposée.","Wat Arun Bangkok"],["bkk-icon","bangkok","ICONSIAM et SookSiam","Shopping et design",1,"Demi-journée","Shopping premium, spécialités locales et promenade au bord du fleuve.","ICONSIAM Bangkok"],["bkk-sky","bangkok","Mahanakhon SkyWalk au coucher du soleil","Insolite",0,"1–2 h","Admirer Bangkok depuis une terrasse panoramique et son sol vitré.","King Power Mahanakhon"],["bkk-talat","bangkok","Talat Noi et Chinatown","Gastronomie",1,"2–3 h","Ruelles anciennes, art urbain, petites boutiques et spécialités locales.","Talat Noi Bangkok"],["bkk-rooftop","bangkok","Dîner avec vue sur Bangkok","Gastronomie",1,"Soirée","Une soirée élégante sur un rooftop ou une terrasse au bord du fleuve.",""],["bkk-chat","bangkok","Marché de Chatuchak","Shopping et design",0,"2–3 h","Accessoires, artisanat et souvenirs pour compléter le shopping premium. Privilégier le samedi.","Chatuchak Weekend Market"]];
const curatedRegions={khao:'Khao Yai',ayutthaya:'Ayutthaya',mae:'Mae Kampong',chiang:'Chiang Mai',lanta:'Koh Lanta',bangkok:'Bangkok'};

const curatedTips={"ky-safari":"Choisir une sortie avec un guide naturaliste, plutôt qu’une promesse de rencontre animale.","ky-water":"Prévoir des chaussures adhérentes ; les marches peuvent être humides.","ky-night":"Vérifier la sortie autorisée par le parc et la compatibilité avec le dîner.","ky-villa":"Garder la soirée libre et demander au resort les possibilités de dîner privé.","ayut-heritage":"Priorité au transfert déjà organisé et à l’heure limite d’arrivée à l’aéroport.","mae-village":"Prendre le temps de parcourir le village à pied et de profiter de la vue.","mae-falls":"Choisir un moment de journée avec de la lumière ; le sentier peut être glissant.","mae-kew":"À privilégier si le ciel est dégagé et si le trajet est facile depuis le logement.","mae-hot":"Vérifier les horaires et le temps de trajet avant de quitter la forêt.","mae-relax":"Ne rien réserver sur cette demi-journée pour garder une vraie pause.","cnx-temples":"Prévoir une tenue couvrant épaules et genoux.","cnx-cook":"Demander une formule adaptée à vos goûts et au temps réellement disponible.","cnx-evening":"Négocier le prix ou réserver le trajet avant de monter.","lanta-rok":"Choisir une excursion qui confirme les deux sites et prévoit un retour avant la soirée.","lanta-sunset":"Demander au prestataire le lieu de départ exact, la durée et les conditions météo.","lanta-beach":"Comparer l’accès aux plages et prévoir une pause baignade sans horaire serré.","lanta-park":"Regrouper la sortie avec les plages du sud si vous êtes déjà dans ce secteur.","lanta-mangrove":"Privilégier un opérateur qui respecte les animaux sauvages.","lanta-old":"Faire une pause déjeuner face à l’eau et garder du temps pour les boutiques.","lanta-spa":"Se renseigner sur un soin en duo et préserver une plage horaire sans transfert.","bkk-lv":"Vérifier l’exposition et réserver un créneau officiel si la réservation est ouverte.","bkk-river":"Associer le temple et une pause sur la rive opposée, sans courir entre les deux.","bkk-icon":"Combiner repas, boutiques et panorama ; prévoir du temps pour le retour.","bkk-sky":"Choisir un créneau laissant assez de marge avant le coucher du soleil.","bkk-talat":"Explorer les ruelles à pied puis choisir un arrêt gourmand selon vos envies.","bkk-rooftop":"Vérifier le code vestimentaire, la réservation et la vue de la table.","bkk-chat":"Le samedi est à privilégier ; prévoir de quoi transporter vos achats."};
const curatedPhotos={'ky-safari':'Sai Sorn Reservoir','ky-water':'Haew Suwat Waterfall','mae-village':'Mae Kampong','mae-relax':'Mae Kampong','lanta-park':'Mu Ko Lanta Lighthouse','lanta-spa':'Long Beach'};
const curatedExtraPhotos={"mae-falls":{"url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/Wat_Khantha_Phrueksa_-_2017-07-09_%28001%29.jpg/960px-Wat_Khantha_Phrueksa_-_2017-07-09_%28001%29.jpg","file":"https://commons.wikimedia.org/wiki/File:Wat_Khantha_Phrueksa_-_2017-07-09_%28001%29.jpg","author":"Iudexvivorum","license":"CC0 1.0","licenseUrl":"https://creativecommons.org/publicdomain/zero/1.0/","title":"Wat Khantha Phrueksa - 2017-07-09 (001).jpg","name":"Wat Khantha Phueksa (Mae Kampong)"},"mae-hot":{"url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e0/San_Kamphaeng_Hot_Springs_P1120674.jpg/960px-San_Kamphaeng_Hot_Springs_P1120674.jpg","file":"https://commons.wikimedia.org/wiki/File:San_Kamphaeng_Hot_Springs_P1120674.jpg","author":"FredTC","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","title":"San Kamphaeng Hot Springs P1120674.jpg","note":"Notice Commons consultée ; image non contrôlée visuellement. Sources jaillissantes.","name":"San Kamphaeng Hot Springs"},"lanta-rok":{"url":"https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Koh_rok.JPG/960px-Koh_rok.JPG","file":"https://commons.wikimedia.org/wiki/File:Koh_rok.JPG","author":"Pewee","license":"CC BY 3.0","licenseUrl":"https://creativecommons.org/licenses/by/3.0/","title":"Koh rok.JPG","note":"Identification par la notice Commons ; rendu distant à tester","name":"Koh Rok"},"ayut-heritage":{"name":"Tête de Bouddha · Wat Mahathat","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Ayutthaya_Wat_Mahathat_01.jpg/960px-Ayutthaya_Wat_Mahathat_01.jpg","file":"https://commons.wikimedia.org/wiki/File:Ayutthaya_Wat_Mahathat_01.jpg","author":"ErwinMeier","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/"},"cnx-temples":{"name":"Wat Chedi Luang","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/Wat_Chedi_Luang%2C_Stupa%2C_Chiang_Mai%2C_Thailand.jpg/960px-Wat_Chedi_Luang%2C_Stupa%2C_Chiang_Mai%2C_Thailand.jpg","file":"https://commons.wikimedia.org/wiki/File:Wat_Chedi_Luang%2C_Stupa%2C_Chiang_Mai%2C_Thailand.jpg","author":"Vyacheslav Argenberg / vascoplanet.com","license":"CC BY 4.0","licenseUrl":"https://creativecommons.org/licenses/by/4.0/"},"bkk-river":{"name":"Wat Arun","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Wat_Arun%2C_Bangkok%2C_Thailand.jpg/960px-Wat_Arun%2C_Bangkok%2C_Thailand.jpg","file":"https://commons.wikimedia.org/wiki/File:Wat_Arun%2C_Bangkok%2C_Thailand.jpg","author":"Anilakeo","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/"},"bkk-icon":{"name":"ICONSIAM depuis le Chao Phraya","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/Iconsiam.jpg/960px-Iconsiam.jpg","file":"https://commons.wikimedia.org/wiki/File:Iconsiam.jpg","author":"Joewason7","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/"},"bkk-sky":{"name":"Tour MahaNakhon","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/7/74/King_Power_Maha_Nakhon_1.jpg/960px-King_Power_Maha_Nakhon_1.jpg","file":"https://commons.wikimedia.org/wiki/File:King_Power_Maha_Nakhon_1.jpg","author":"Welcome to Thailand","license":"CC0 1.0","licenseUrl":"https://creativecommons.org/publicdomain/zero/1.0/"},"bkk-chat":{"name":"Marché de Chatuchak","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Chatuchak_Weekend_Market.jpg/960px-Chatuchak_Weekend_Market.jpg","file":"https://commons.wikimedia.org/wiki/File:Chatuchak_Weekend_Market.jpg","author":"Christophe95","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/"},"lanta-old":{"name":"Lanta Old Town","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Lanta_Old_Town.jpg/960px-Lanta_Old_Town.jpg","file":"https://commons.wikimedia.org/wiki/File:Lanta_Old_Town.jpg","author":"Krzysztof Golik","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/"},"lanta-beach":{"name":"Kantiang Bay","url":"https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/Ko_Lanta_-_Kantiang_Bay_-_0001-Pano.jpg/960px-Ko_Lanta_-_Kantiang_Bay_-_0001-Pano.jpg","file":"https://commons.wikimedia.org/wiki/File:Ko_Lanta_-_Kantiang_Bay_-_0001-Pano.jpg","author":"Stefan Fussan","license":"CC BY-SA 3.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/3.0/"}};
function curatedPhoto(id){return curatedExtraPhotos[id]||HOTEL_LANDSCAPES[curatedPhotos[id]]||null}
function curatedVisual(id,region){const exact=curatedPhoto(id);return exact?{photo:exact,regional:false}:{photo:destinationPhoto(region),regional:true}}
const curatedPractical={"ky-safari":["Matin ou après-midi","Chauffeur + guide","Réservation conseillée","Jumelles, eau et chaussures fermées"],"ky-water":["Journée","Voiture puis marche","Accès au parc à vérifier","Chaussures adaptées, eau"],"ky-night":["Après la tombée de la nuit","Sortie encadrée","Disponibilité officielle à confirmer","Veste légère"],"ky-villa":["Soirée","Sur place","Demander au resort","Tenue confortable"],"ayut-heritage":["Journée de transfert","Chauffeur déjà organisé","Vérifier billets des sites","Tenue couvrante, eau, marge aéroport"],"mae-village":["Matin ou après-midi","À pied sur place, transfert si nécessaire","Café selon disponibilité","Chaussures confortables"],"mae-falls":["Journée","Marche, accès à vérifier","Pas de réservation supposée","Chaussures adhérentes"],"mae-kew":["Matin si météo favorable","Chauffeur local","Accès à confirmer","Veste, eau"],"mae-hot":["Matin ou après-midi","Chauffeur","Bain privé à confirmer","Maillot et serviette"],"mae-relax":["Flexible","Sur place","Selon les services de l’hôtel","Garder du temps libre"],"cnx-temples":["Journée","À pied dans la vieille ville","Billets à vérifier","Épaules et genoux couverts"],"cnx-cook":["Demi-journée libre","Selon prestataire","Réserver le cours","Indiquer les ingrédients à éviter"],"cnx-evening":["Fin de journée","Tuk-tuk","Prix à convenir","Prévoir le retour"],"lanta-rok":["Journée entière","Bateau","Réservation conseillée","Protection solaire, eau, maillot"],"lanta-sunset":["Fin d’après-midi","Longtail privé","Réserver selon la météo","Sac étanche, protection solaire"],"lanta-beach":["Matin ou après-midi","Chauffeur ou transport local","Accès à vérifier","Maillot, serviette, eau"],"lanta-park":["Journée","Transport local puis marche","Entrée du parc à vérifier","Chaussures et eau"],"lanta-mangrove":["Matin ou après-midi","Bateau ou kayak","Réserver selon marées et météo","Protection solaire, sac étanche"],"lanta-old":["Midi ou après-midi","Transport local","Restaurant au choix","Prévoir le retour à l’hôtel"],"lanta-spa":["Demi-journée libre","Sur place ou à proximité","Soin en duo à réserver","Temps libre après le soin"],"bkk-lv":["Selon créneaux","BTS Chit Lom puis marche","Vérifier exposition et créneaux","Confirmation si nécessaire"],"bkk-river":["Après-midi puis coucher de soleil","Bateau ou transport local","Vérifier accès et horaires","Tenue couvrante pour le temple"],"bkk-icon":["Après-midi ou soirée","Bateau ou transport local","Pas de réservation supposée pour le centre","Prévoir retour et sacs"],"bkk-sky":["Avant le coucher de soleil","BTS puis marche","Billet et météo à vérifier","Vérifier conditions d’accès"],"bkk-talat":["Après-midi ou début de soirée","Marche, transport local","Restaurants au choix","Chaussures confortables"],"bkk-rooftop":["Soirée","Transport local","Table à réserver","Vérifier code vestimentaire"],"bkk-chat":["Samedi de préférence","BTS ou MRT puis marche","Vérifier horaires du marché","Sac, eau et moyens de paiement"]};
function curatedPracticalPanel(id){const data=curatedPractical[id];const panel=node('details');panel.className='curated-practical';panel.append(node('summary','Préparer cette expérience'));const grid=node('dl');for(const [i,label] of ['Moment conseillé','Transport','Organisation','À emporter / prévoir'].entries()){const line=node('div');line.append(node('dt',label),node('dd',data[i]));grid.append(line)}panel.append(grid,node('small','Informations indicatives : horaires, prix et accès à vérifier avant de réserver.'));return panel}
function curatedDates(region){return tripDays().filter(d=>themeForDay(d)===region)}
function curatedMedia(id,region,category){
 const el=node('div');el.className='curated-media';el.dataset.category=category;
 const art=destinationArt(region);if(art)el.append(art);
 const visual=curatedVisual(id,region),photo=visual.photo;
 const fallback=node('span','Photo indisponible · '+curatedRegions[region]);fallback.className='curated-media-label curated-art-label';el.append(fallback);
 if(photo){const caption=node('span',(visual.regional?'Paysage de la région : ':'Photo : ')+photo.name);caption.className='curated-media-label curated-photo-label';el.append(caption);
 const start=()=>{if(el.isConnected)attachHotelLandscape(el,photo)};
 if(typeof IntersectionObserver==='function'){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();start()}},{rootMargin:'200px'});observer.observe(el)}else Promise.resolve().then(start);
 }return el
}
function curatedPhotoCredits(a,id){const region=curatedActivities.find(p=>p[0]===id)?.[1];const photo=curatedVisual(id,region).photo;if(!photo)return;const d=node('details');d.className='curated-credit';d.append(node('summary','Crédit du visuel'),node('small',photo.name+' · '+photo.author+' · '+photo.license+' · affichage redimensionné. Fond dégradé si la photo ne se charge pas.'));for(const [label,url] of [['Photo originale',photo.file],['Licence',photo.licenseUrl]]){const link=safeLink(label,url);if(link)d.append(link)}a.append(d)}
const curatedVerified={
 'ky-safari':['800 ฿ pour deux adultes (entrée du parc seulement ; guide et transport en supplément)','Parc : 6 h–18 h','https://www.khaoyainationalpark.com/en/plan-your-visit/getting-here/park-entry-fees','Tarifs et accès du parc'],
 'ky-water':['Entrée du parc : 800 ฿ pour deux (même billet si même journée)','Parc : 6 h–18 h','https://www.khaoyainationalpark.com/en/plan-your-visit/getting-here/park-entry-fees','Tarifs et accès du parc'],
 'ky-night':['600 ฿ par véhicule + entrée du parc ; 1 400 ฿ pour deux si entrée non encore payée','19 h–20 h ou 20 h–21 h ; réservation au Visitor Center avant 18 h','https://www.khaoyainationalpark.com/en/plan-your-visit/thing-to-do/night-safari','Réservation sur place : modalités officielles'],
 'bkk-lv':['Tarif à vérifier dans la billetterie','Selon les créneaux proposés','https://sg.louisvuitton.com/eng-sg/magazine/articles/lv-the-place-bangkok','Billetterie officielle : Book a ticket'],
 'bkk-sky':['2 000–2 400 ฿ pour deux adultes selon le créneau affiché','10 h–minuit (dernier accès annoncé : 23 h)','https://www.kingpowermahanakhon.co.th/experience/mahanakhon-skywalk','Billets officiels'],
 'bkk-icon':['Entrée du centre : libre ; achats et repas en supplément','Horaires à vérifier','https://www.sooksiam.com/getting-here','Accès officiel à SookSiam'],
 'ky-villa':['Selon le menu du resort','Sur réservation auprès de votre hôtel'],
 'mae-relax':['Selon les prestations incluses dans votre séjour','Selon les services de l’hôtel'],
 'lanta-spa':['Devis pour un soin en duo','Créneau à réserver auprès du spa']
};
function curatedMatches(p){const marker='selection-experience:'+p[0];return items.find(x=>x.section==='activites'&&String(x.notes||'').split('\n').includes(marker))}
function curatedLogistics(id,region,location,added){
 const block=node('details');block.className='curated-logistics';block.append(node('summary','Budget à deux, horaires et accès'));
 const info=curatedVerified[id],price=added&&validAmount(added.amount)&&currencies.includes(added.currency)?money(Number(added.amount),added.currency)+' · montant enregistré':info?.[0]||'Devis / tarif pour deux à vérifier';
 const dl=node('dl');for(const [label,value] of [['Budget pour deux',price],['Horaires',info?.[1]||'À confirmer auprès du prestataire'],['Moment conseillé',curatedPractical[id][0]]]){const e=node('div');e.append(node('dt',label),node('dd',value));dl.append(e)}block.append(dl);
 if(info?.[2]){const link=safeLink(info[3],info[2]);if(link)block.append(link);block.append(node('small','Source consultée le 5 décembre 2026 ; horaires et prix à reconfirmer en janvier.'))}
 const hotels=items.filter(x=>x.section==='hotels'&&curatedDates(region).some(d=>x.day===d||validISODate(x.day)&&validISODate(hotelEnd(x))&&x.day<=d&&d<hotelEnd(x)));
 if(!location)block.append(node('small','Activité sur place ou lieu à choisir : consulter le resort.'));
 else if(hotels.length){const routes=node('div');routes.className='curated-route-links';routes.append(node('strong','Depuis vos hôtels'));
 for(const h of hotels){const origin=h.title;const link=safeLink('Itinéraire et durée depuis '+origin,'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(origin+' Thailand')+'&destination='+encodeURIComponent(location+' Thailand'));if(link)routes.append(link);else routes.append(node('small',origin+' · '+location))}routes.append(node('small','Temps de trajet calculé dans Maps en ligne ; aucune durée inventée.'));block.append(routes)}
 else if(location)block.append(node('small','Point de départ à préciser selon votre journée.'));
 return block
}

let curatedRegion='',curatedTheme='',curatedFavorites=false,curatedState='';
function renderCuratedActivities(out){
 const box=node('article');box.className='curated-activities';
 const header=node('div');header.className='curated-title';header.append(uiIcon('sparkles'),node('h3','Nos expériences à découvrir'));
 const intro=node('p','Des expériences choisies pour votre voyage à deux, par escale et par envie. Les dates sont proposées selon votre planning ; rien n’est réservé ni ajouté au budget automatiquement.');intro.className='curated-intro';box.append(header,intro);
 const controls=node('div');controls.className='curated-controls';const cards=node('div');cards.className='curated-grid';
 controls.append(budgetSelect([['','Toutes les escales'],...Object.entries(curatedRegions)],curatedRegion,'Escales',v=>{curatedRegion=v;draw()}),budgetSelect([['','Toutes les envies'],...[...new Set(curatedActivities.map(p=>p[3]))].map(v=>[v,v])],curatedTheme,'Type d’expérience',v=>{curatedTheme=v;draw()}));
 controls.append(budgetSelect([['','Toutes les expériences'],['confirmed','Confirmées / terminées'],['planned','Ajoutées au planning'],['ideas','Suggestions à organiser']],curatedState,'État de réservation',v=>{curatedState=v;draw()}));const fav=node('label');fav.className='curated-filter';const check=node('input');check.type='checkbox';check.checked=curatedFavorites;check.onchange=()=>{curatedFavorites=check.checked;draw()};fav.append(check,node('span','Coups de cœur uniquement'));box.append(controls,fav,cards);
 function draw(){cards.replaceChildren();const found=curatedActivities.filter(p=>(!curatedRegion||p[1]===curatedRegion)&&(!curatedTheme||p[3]===curatedTheme)&&(!curatedFavorites||p[4]===1)&&(!curatedState||(()=>{const a=curatedMatches(p);return curatedState==='confirmed'?a&&['Confirmé','Terminé'].includes(a.status):curatedState==='planned'?!!a:!a&&p[4]!==2})()));const count=node('small',found.length+' expérience'+(found.length===1?'':'s')+' à découvrir');count.className='curated-count';count.setAttribute('aria-live','polite');cards.append(count);if(!found.length)cards.append(node('p','Aucune expérience pour ces filtres. Changez d’escale ou d’envie.'));
 for(const [id,region,title,category,priority,duration,desc,location] of found){
 const a=node('article');a.className='curated-card';a.dataset.experienceId=id;a.dataset.priority=String(priority);const marker='selection-experience:'+id;const body=node('div');body.className='curated-body';a.append(curatedMedia(id,region,category),body);
 const meta=node('div');meta.className='curated-meta';meta.append(node('small',curatedRegions[region]+' · '+category));const chip=node('span',priority===1?'Coup de cœur':priority===2?'Déjà prévu':'Alternative');chip.className='curated-priority';meta.append(chip);body.append(meta,node('h4',title),node('p',desc));const facts=node('div');facts.className='curated-facts';const time=node('div');time.append(node('small','Durée indicative'),node('strong',duration));const date=node('div');const preferredDates=curatedDates(region);const shortDate=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'});const dateText=preferredDates.length?preferredDates.map(shortDate).join(' · '):'Selon votre planning';date.append(node('small','Jours possibles sur cette escale'),node('strong',dateText));facts.append(time,date);body.append(facts);const tip=node('div');tip.className='curated-tip';tip.append(node('strong','À savoir'),node('p',curatedTips[id]));body.append(tip,curatedPracticalPanel(id));
 if(location){const maps=safeLink('Localiser sur Maps','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(location+' Thailand'));if(maps)body.append(maps)}
 const added=curatedMatches([id]);body.append(curatedLogistics(id,region,location,added));if(online()&&priority!==2&&location){const compare=node('details');compare.className='v161-compare';compare.append(node('summary','Comparer les offres'),node('small','Recherches externes : prix, prestataire et disponibilité à vérifier. Aucune réservation automatique.'),comparisonLinks('activity',location+' Thailand'));body.append(compare)}
 if(added){const state=node('span',added.status+(added.day?' · '+dateLabel(added.day):''));state.className='status '+(['Confirmé','Terminé'].includes(added.status)?'ready':'');body.append(state)}
 else if(priority===2)body.append(node('small','À retrouver dans les trajets et le planning existants.'));
 else if(online()&&authorized){
 const details=node('details');details.className='curated-add atlas-schedule';details.append(node('summary','Ajouter au planning'));
 const select=node('select');select.setAttribute('aria-label','Jour de cette activité');
 const dates=tripDays(),preferred=curatedDates(region);
 for(const [label,group] of [['Jours de cette escale',preferred],['Autres jours du voyage',dates.filter(d=>!preferred.includes(d))]]){if(!group.length)continue;const options=node('optgroup');options.label=label;for(const day of group){const opt=node('option',dateLabel(day));opt.value=day;options.append(opt)}select.append(options)}
 if(preferred.includes(selectedDay))select.value=selectedDay;
 const timing=activityTimingFields();const add=button('Ajouter cette idée',async()=>{if(!online()||!authorized||!validISODate(select.value)||!tripDays().includes(select.value))return;const chosen=timing.read();if(!chosen)return;const day=select.value,active=client,g=networkGeneration,l=lockGeneration;const current=()=>online()&&authorized&&client===active&&g===networkGeneration&&l===lockGeneration;
 add.disabled=true;try{const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(marker));if(!current())return;const h=Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('').slice(0,32);const uuid=h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);const notes=[desc,'Temps indicatif : '+duration,'Moment conseillé : '+curatedPractical[id][0],'Transport : '+curatedPractical[id][1],'Organisation : '+curatedPractical[id][2],'À prévoir : '+curatedPractical[id][3],'Horaires, tarif et disponibilité à vérifier.',location?'Carte : https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(location+' Thailand'):'',marker].filter(Boolean).join('\n');const {error}=await active.from('trip_items').upsert({id:uuid,section:'activites',day,title,status:'À organiser',notes:buildTimingNotes(notes,chosen.time,chosen.minutes)},{onConflict:'id',ignoreDuplicates:true});if(!current())return;if(error)throw error;selectedDay=day;navigate('planning');msg(chosen.time?'Activité ajoutée au planning.':'Activité ajoutée · horaire à confirmer.');await reload()}catch(e){if(current())fail(e)}finally{add.disabled=false}});
 add.disabled=!dates.length;details.append(select,timing.wrap,add);body.append(details)
 }else body.append(node('small','Ajout au planning disponible en ligne.'));
 curatedPhotoCredits(body,id);cards.append(a)
 }}
 draw();out.append(box)
}
const reminderCategories={transports:'Départs et transferts',hotels:'Arrivées et départs des hôtels',activites:'Activités au planning',reservations:'Réservations à confirmer',budget:'Paiements à vérifier',checklist:'Préparatifs à terminer',preparation:'Préparation importante · dès J−60'};
const reminderKey='evasion-reminder-settings-v1';
// Preparation alerts are separate from routine event reminders; no invented legal deadlines.
function preparationDayShift(day,n){return new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)}
function preparationIssues(rows,arrival,departure){
 if(!validISODate(arrival)||!validISODate(departure)||arrival>=departure)return [];
 const issues=[],stays=rows.filter(x=>x.section==='hotels'&&validISODate(x.day)&&validISODate(hotelEnd(x))&&['Confirmé','Terminé'].includes(x.status));
 let gap=null;
 for(let d=arrival;d<departure;d=preparationDayShift(d,1)){
  const covered=stays.some(x=>x.day<=d&&hotelEnd(x)>d);
  if(!covered&&!gap)gap=d;
  if(covered&&gap){issues.push({kind:'lodging',start:gap,end:d,title:'Hébergement à confirmer'});gap=null}
 }
 if(gap)issues.push({kind:'lodging',start:gap,end:departure,title:'Hébergement à confirmer'});
 for(const x of rows){if(x.status==='Terminé')continue;
  if(x.section==='checklist'&&/passeport|visa|formalités|formalit[eé]s|documents? administratifs?|carte d.arriv[eé]e|tdac|autorisation.*entr[eé]e/i.test(x.title))issues.push({kind:'admin',start:arrival,title:x.title,x});
  if(x.section==='transports'&&['À organiser','En attente'].includes(x.status)&&validISODate(x.day)&&x.day>=arrival&&x.day<=departure&&!isParking(x))issues.push({kind:'reservation',start:x.day,title:x.title,x})
 }return issues
}
function legacyPreparationIssues(rows){const dates=journeyDates(rows);if(!dates.start||!dates.end)return [];return preparationIssues(rows,dates.start==='2027-01-15'?'2027-01-16':dates.start,dates.end)}
function preparationDueDates(issue){return [60,30,14,7,3,1].map(n=>preparationDayShift(issue.start,-n))}
function preparationActive(issue,today){return today>=preparationDayShift(issue.start,-60)&&today<=issue.start}
function importantDefaultCategories(){return Object.fromEntries(Object.keys(reminderCategories).map(k=>[k,k==='preparation']))}

let freshReminderSetup=true;let reminderPrefs={enabled:true,categories:importantDefaultCategories(),offsets:[1440,60],native:typeof window.EvasionAndroid?.postMessage==='function',synced:false,independent:false},reminderPanelOpen=false,reminderBusy=false,reminderDraft=null,reminderFeedback='';
try{const p=JSON.parse(localStorage.getItem(reminderKey)||'null');if(p){freshReminderSetup=false;reminderPrefs.enabled=p.enabled===true;reminderPrefs.native=p.native===true;reminderPrefs.synced=p.synced===true;reminderPrefs.independent=p.independent===true;reminderPrefs.offsets=Array.isArray(p.offsets)?[...new Set(p.offsets.filter(v=>[1440,60].includes(v)))]:[1440,60];for(const k of Object.keys(reminderCategories))reminderPrefs.categories[k]=k==='preparation'&&!Object.hasOwn(p.categories||{},k)?p.enabled===true:p.categories?.[k]===true}}catch{}
function saveReminderPrefs(){try{localStorage.setItem(reminderKey,JSON.stringify(reminderPrefs))}catch{msg('Les préférences ne pourront pas être conservées sur cet appareil.')}}
function reminderDay(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function reminderRows(){
 if(!reminderPrefs.enabled||$('app').hidden)return [];
 const today=reminderDay(),end=new Date(Date.parse(today)+86400000).toISOString().slice(0,10),result=[];
 const near=d=>validISODate(d)&&d>=today&&d<=end;
 const add=(category,x,label,day)=>{if(reminderPrefs.categories[category])result.push({category,x,label,day:day||''})};
 for(const x of items){if(isAtlasFav(x)||x.status==='Terminé')continue;
  if(x.section==='transports'&&near(x.day))add('transports',x,'Départ ou transfert',x.day);
  if(x.section==='hotels'){if(near(x.day))add('hotels',x,'Arrivée à l’hôtel',x.day);const dep=hotelEnd(x);if(near(dep))add('hotels',x,'Départ de l’hôtel',dep)}
  if(x.section==='activites'&&near(x.day))add('activites',x,'Activité au planning',x.day);
  if(['hotels','transports','activites'].includes(x.section)&&['À organiser','En attente'].includes(x.status)&&(near(x.day)||!x.day))add('reservations',x,'Réservation à confirmer',x.day);
  if(['hotels','transports','activites','budget'].includes(x.section)&&validAmount(x.amount)&&['À régler','Partiellement payé','Paiement à vérifier'].includes(paymentState(x))&&(near(x.day)||!x.day))add('budget',x,paymentState(x),x.day);
  if(x.section==='checklist'&&(near(x.day)||!x.day||validISODate(x.day)&&x.day<today))add('checklist',x,'Préparatif à terminer',x.day);
 }
 if(reminderPrefs.categories.preparation)for(const issue of legacyPreparationIssues(items).filter(x=>preparationActive(x,today))){result.push({category:'preparation',x:issue.x||{title:issue.title+' · '+dateLabel(issue.start)+' au '+dateLabel(issue.end),section:'hotels'},label:issue.kind==='admin'?'Formalités à préparer':issue.kind==='lodging'?'Nuits sans réservation confirmée':'Transport à confirmer',day:issue.start,preparation:issue})}
 return result.sort((a,b)=>(a.day||'9999-12-31').localeCompare(b.day||'9999-12-31')||a.label.localeCompare(b.label,'fr'));
}
let reminderSettingsMode=false;
function closeReminderCenter(){reminderSettingsMode=false;const d=$('reminder-center');if(d?.open)d.close();d?.replaceChildren();reminderPanelOpen=false;reminderDraft=null;reminderFeedback='';const b=$('reminder-bubble');if(b)b.hidden=true}
function ensureReminderCenter(){
 if($('reminder-bubble'))return;
 const b=button('',()=>{const d=$('reminder-center');if($('app').hidden)return;if(!$('editor').hidden){msg('Termine ou annule la saisie avant d’ouvrir les notifications.');return}reminderSettingsMode=false;reminderDraft=null;reminderFeedback='';reminderPanelOpen=false;renderReminderCenter();if(!d.open)d.showModal()});b.id='reminder-bubble';b.className='reminder-bubble';b.setAttribute('aria-label','Notifications');b.setAttribute('aria-haspopup','dialog');b.hidden=true;
 const bell=node('span','♧');bell.className='reminder-bell';bell.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>';const count=node('span');count.id='reminder-count';count.hidden=true;b.append(bell,count);
 const d=node('dialog');d.id='reminder-center';d.className='reminder-center';d.setAttribute('aria-label','Centre de notifications');d.addEventListener('close',()=>{if(d.open)return;d.replaceChildren();reminderSettingsMode=false;reminderDraft=null;reminderFeedback='';if(!$('app').hidden)b.focus({preventScroll:true})});($('evasion-header-tools')||document.body).append(b);document.body.append(d);
}
function refreshReminderBadge(){ensureReminderCenter();const b=$('reminder-bubble');b.hidden=$('app').hidden;const n=reminderRows().length,c=$('reminder-count');c.textContent=String(Math.min(n,99))+(n>99?'+':'');c.hidden=!n;b.setAttribute('aria-label',n?'Notifications : '+n+' rappels':'Notifications')}


let nativeRowsReady=false,nativeSyncGeneration=0;
const nativeBridge=()=>typeof window.EvasionAndroid?.postMessage==='function';
const nativePending=new Map();
let nativeListening=false;
function nativeCall(action,extra={}){
 if(!nativeBridge())return Promise.reject(Error('Service Android absent.'));
 if(!nativeListening){
  window.EvasionAndroid.onmessage=event=>{let d;try{d=JSON.parse(event.data)}catch{return}const p=nativePending.get(d.id);if(!p)return;nativePending.delete(d.id);clearTimeout(p.timer);if(d.ok===true)p.resolve(d);else p.reject(Error(d.message||'Action Android refusée.'))};
  nativeListening=true;
 }
 return new Promise((resolve,reject)=>{
  const id='n'+Array.from(crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(36)).join('');
  const timer=setTimeout(()=>{nativePending.delete(id);reject(Error('Réponse Android non confirmée.'))},20000);
  nativePending.set(id,{timer,resolve,reject});
  try{window.EvasionAndroid.postMessage(JSON.stringify({id,action,...extra}))}catch(e){clearTimeout(timer);nativePending.delete(id);reject(e)}
 });
}
function nativeEventZone(x){
 const explicit=String(x.notes||'').match(/^Fuseau\s*:\s*([^\r\n]+)$/m);
 if(explicit)try{const zone=explicit[1].trim();new Intl.DateTimeFormat('fr-FR',{timeZone:zone}).format();return zone}catch{}
 const title=String(x.title||'').toLowerCase();
 if(x.day<'2027-01-16'||x.day>'2027-02-01')return 'Europe/Paris';
 if(x.day==='2027-02-01'&&/barcelone vers|narbonne|toulouse/.test(title)&&!/vol international/.test(title))return 'Europe/Paris';
 return 'Asia/Bangkok';
}
function nativeEventHour(x){
 const explicit=scheduleMeta(x).start;if(explicit)return explicit;
 if(x.section==='transports'){const f=String(x.notes||'').match(/\bDépart\s+(?:souhaité\s+)?(?:(?:Bangkok\s+BKK)\s+)?(?:à\s+)?([01]?\d|2[0-3])\s*[h:]\s*([0-5]\d)\b/i);if(f)return f[1].padStart(2,'0')+':'+f[2]}
 return '';
}
function nativeZonedMs(day,clock,zone){
 const target=Date.parse(day+'T'+clock+':00Z');if(!Number.isFinite(target))return NaN;
 const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 let guess=target;for(let i=0;i<3;i++){const a=Object.fromEntries(formatter.formatToParts(new Date(guess)).map(x=>[x.type,x.value]));const actual=Date.parse(a.year+'-'+a.month+'-'+a.day+'T'+a.hour+':'+a.minute+':00Z');guess+=target-actual}
 return guess;
}
function nativeReminderTimes(p,now=Date.now()){
 if(!p.enabled||!p.native)return [];
 const times=new Set();
 const add=(day,clock,zone)=>{
  if(!validISODate(day))return;
  for(const offset of p.offsets){
   if(offset!==1440&&offset!==60||offset===60&&!clock)continue;
   const previous=new Date(Date.parse(day+'T12:00:00Z')-86400000).toISOString().slice(0,10);
   const due=clock?nativeZonedMs(day,clock,zone)-offset*60000:nativeZonedMs(previous,'18:00',zone);
   if(Number.isFinite(due)&&due>now+1000&&due<now+400*86400000)times.add(due);
  }
 };
 for(const x of items){
  if(x.status==='Terminé'||!validISODate(x.day)||isAtlasFav(x))continue;
  const unpaid=validAmount(x.amount)&&Number(x.amount)>0&&['EUR','THB','USD'].includes(x.currency)&&paymentState(x)!=='Payé';
  const primary=p.categories[x.section]&&['transports','hotels','activites','checklist','budget'].includes(x.section)&&(x.section!=='budget'||unpaid);
  const reservation=p.categories.reservations&&['hotels','transports','activites'].includes(x.section)&&['À organiser','En attente'].includes(x.status);
  const budget=p.categories.budget&&['hotels','transports','activites','budget'].includes(x.section)&&unpaid;
  const zone=nativeEventZone(x);if(primary||reservation||budget)add(x.day,nativeEventHour(x),zone);
  if(p.categories.hotels&&x.section==='hotels')add(hotelEnd(x),'',zone);
 }
 if(p.categories.preparation){const today=new Date(now).toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});for(const issue of legacyPreparationIssues(items)){for(const day of preparationDueDates(issue)){const due=nativeZonedMs(day,'10:00','Europe/Paris');if(due>now+1000&&due<now+400*86400000)times.add(due)}if(preparationActive(issue,today)&&preparationDueDates(issue).includes(today)){const due=nativeZonedMs(today,'10:00','Europe/Paris');if(due>now+1000)times.add(due)}}}
 const result=[...times].sort((a,b)=>a-b);if(result.length>400)throw Error('Plus de 400 échéances distinctes : réduis les catégories.');
 return result;
}
async function syncNativeReminders(){
 if(!nativeBridge()||!nativeRowsReady||!authorized||!online()||$('app').hidden||reminderBusy||!reminderPrefs.enabled||!reminderPrefs.native)return;
 const gen=++nativeSyncGeneration,lock=lockGeneration;
 try{
  if(freshReminderSetup){freshReminderSetup=false;saveReminderPrefs();const permission=await nativeCall('permission');if(gen!==nativeSyncGeneration||lock!==lockGeneration||!authorized)return;if(!permission.allowed){reminderPrefs.synced=false;saveReminderPrefs();return}}
  const result=await nativeCall('schedule',{times:nativeReminderTimes(reminderPrefs)});
  if(gen!==nativeSyncGeneration||lock!==lockGeneration||!authorized)return;
  reminderPrefs.synced=result.allowed===true;saveReminderPrefs();
 }catch{if(gen===nativeSyncGeneration&&lock===lockGeneration&&authorized){reminderPrefs.synced=false;saveReminderPrefs()}}
}
async function saveNativePreferences(){
 const draft=JSON.parse(JSON.stringify(reminderDraft));if(draft.enabled&&(!Object.values(draft.categories).some(Boolean)||!draft.offsets.length)){reminderFeedback='Sélectionne au moins une catégorie et un délai.';renderReminderCenter();return false}
 const want=draft.enabled&&draft.native,lock=lockGeneration;
 reminderBusy=true;nativeSyncGeneration++;reminderFeedback='Configuration des rappels Android…';renderReminderCenter();
 try{
  if(want){
   if(!nativeRowsReady)throw Error('Actualise le carnet avant de programmer les rappels.');
   const permission=await nativeCall('permission');
   if(lock!==lockGeneration||!authorized||!online())throw Error('Connexion interrompue.');
   if(!permission.allowed)throw Error('Notifications Android non autorisées.');
   const r=await nativeCall('schedule',{times:nativeReminderTimes(draft)});
   if(lock!==lockGeneration||!authorized||!online())throw Error('Connexion interrompue.');
   reminderFeedback=r.count+' rappels locaux enregistrés.'+(r.exact?' Alarmes précises autorisées.':' Les alarmes peuvent être retardées par Android. Autorise leur précision depuis le menu Android.');
  }else{await nativeCall('clear');reminderFeedback='Rappels Android désactivés.'}
  if(lock!==lockGeneration||!authorized)return false;
  reminderPrefs={...draft,native:want,independent:false,synced:true};saveReminderPrefs();reminderDraft=JSON.parse(JSON.stringify(reminderPrefs));refreshReminderBadge();return true;
 }catch(e){if(lock===lockGeneration&&authorized)reminderFeedback='Rappels non confirmés : '+(e.message||'erreur Android');return false}
 finally{reminderBusy=false;if(lock===lockGeneration&&$('reminder-center')?.open)renderReminderCenter()}
}
async function testNativeNotification(delayed){
 if(reminderBusy||!authorized||$('app').hidden)return;
 const lock=lockGeneration;reminderBusy=true;reminderFeedback='Vérification Android…';renderReminderCenter();
 try{const r=await nativeCall(delayed?'delayed':'test');if(lock===lockGeneration)reminderFeedback=delayed?'Test programmé dans environ 30 secondes. Ferme le carnet.':'Notification native envoyée. Vérifie le panneau Android.'}
 catch(e){if(lock===lockGeneration)reminderFeedback=e.message||'Test non confirmé.'}
 finally{reminderBusy=false;if(lock===lockGeneration&&$('reminder-center')?.open)renderReminderCenter()}
}

function pushReady(){return 'Notification'in window&&'serviceWorker'in navigator}
function reminderCurrent(active,g,l){return online()&&authorized&&client===active&&g===networkGeneration&&l===lockGeneration&&!$('app').hidden}
function pushDeadline(promise,label,ms=12000){
 let timer;return Promise.race([Promise.resolve(promise),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' : délai dépassé. Réessaie ou vérifie les autorisations du navigateur.')),ms)})]).finally(()=>clearTimeout(timer))
}
function pushStage(label){reminderFeedback='Vérification : '+label+'…';if($('reminder-center')?.open)renderReminderCenter()}
async function pushCall(body,current,active){
 if(!current())throw Error('Reconnecte-toi pour enregistrer les notifications.');
 const {data:sessionData,error:sessionError}=await pushDeadline(active.auth.getSession(),'Session de connexion');
 if(sessionError||!sessionData.session?.access_token||!current())throw Error('Session expirée : reconnecte-toi.');
 const {data,error}=await pushDeadline(active.functions.invoke('evasion-push',{body,headers:{Authorization:'Bearer '+sessionData.session.access_token}}),'Réponse du serveur',28000);
 if(!current())throw Error('Connexion interrompue.');
 if(error||!data){
  const code=error?.context?.status;
  const labels={400:'Préférences ou abonnement refusés',401:'Session refusée : reconnecte-toi',403:'Accès aux notifications refusé',409:'Abonnement déjà associé ou non actif',429:'Réessaie dans une minute',500:'Erreur du serveur de notifications',502:'Envoi push non confirmé',503:'Serveur momentanément indisponible'};
  throw Error(code?(labels[code]||'Erreur du serveur')+' (HTTP '+code+').':'Impossible de joindre le serveur de notifications. Vérifie Internet.');
 }
 return data
}
function decodePushKey(key){if(typeof key!=='string'||!/^[A-Za-z0-9_-]+$/.test(key))throw Error('Clé du serveur invalide.');const raw=atob(key.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(key.length/4)*4,'='));const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));if(bytes.length!==65||bytes[0]!==4)throw Error('Clé du serveur invalide.');return bytes}
const notificationScope=()=>new URL('../notifications-service/',location.href).href;
const carnetScope=()=>new URL('./',location.href).href;
async function existingPushRegistration(independent){
 const url=independent?notificationScope():carnetScope();
 const r=await pushDeadline(navigator.serviceWorker.getRegistration(url),'Recherche du service');
 return r?.scope===url?r:null;
}
async function pushRegistration(independent=reminderPrefs.independent){
 if(!independent){const reg=await existingPushRegistration(false);if(!reg?.active||!reg.pushManager)throw Error('Le carnet doit être installé et son cache prêt.');return reg}
 const scope=notificationScope();
 const reg=await pushDeadline(navigator.serviceWorker.register(new URL('sw.js',scope),{scope,updateViaCache:'none'}),'Service indépendant',15000);
 if(reg.scope!==scope||!reg.pushManager)throw Error('Service indépendant non disponible.');
 const start=Date.now();
 while(reg.active?.state!=='activated'){
  if(Date.now()-start>12000)throw Error('Activation du service indépendant non confirmée.');
  await new Promise(resolve=>setTimeout(resolve,200));
 }
 return reg;
}
async function removePushRegistration(independent,current,active){
 const reg=await existingPushRegistration(independent),sub=reg?await pushDeadline(reg.pushManager.getSubscription(),'Recherche de l’ancien abonnement'):null;
 if(!sub)return;
 const response=await pushCall({action:'unsubscribe',endpoint:sub.endpoint},current,active);
 if(response.ok!==true)throw Error('Désactivation de l’ancien abonnement non confirmée.');
 await pushDeadline(sub.unsubscribe(),'Désabonnement du téléphone');
}
async function savePushPreferences(runTest=false){
 if(reminderBusy||!reminderDraft||!online()||!authorized)return false;
 if(nativeBridge())return saveNativePreferences();
 const draft=JSON.parse(JSON.stringify(reminderDraft)),active=client,g=networkGeneration,l=lockGeneration;
 const current=()=>reminderCurrent(active,g,l),dialog=$('reminder-center');
 const selected=Object.keys(reminderCategories).filter(k=>draft.categories[k]&&k!=='preparation');
 if(draft.enabled&&(!Object.values(draft.categories).some(Boolean)||!draft.offsets.length)){reminderFeedback='Sélectionne au moins une catégorie et un délai.';renderReminderCenter();return false}
 const want=draft.enabled&&draft.native&&selected.length>0;
 // Request Android/browser permission directly during the user gesture, before any asynchronous work.
 let permissionPromise=null;
 if(want&&pushReady()&&Notification.permission==='default'){try{permissionPromise=Notification.requestPermission()}catch{}}
 reminderBusy=true;
 reminderPrefs={...draft,native:want,synced:false};
 saveReminderPrefs();reminderDraft=JSON.parse(JSON.stringify(reminderPrefs));refreshReminderBadge();
 reminderFeedback='Préférences enregistrées sur ce téléphone. Vérification du push…';renderReminderCenter();
 let created=null,stage='Autorisation du téléphone';
 try{
  if(want){
   if(!pushReady())throw Error('Notifications non prises en charge par ce navigateur.');
   pushStage('autorisation Android');
   const permission=permissionPromise?await pushDeadline(permissionPromise,'Autorisation Android',15000):Notification.permission;
   if(permission!=='granted')throw Error('Autorise les notifications dans les réglages Android ou du navigateur.');
   if(!current())throw Error('Connexion interrompue.');
   stage='Service de notifications';pushStage(stage);
   const reg=await pushRegistration(draft.independent);
   stage='Recherche de l’abonnement existant';pushStage(stage);
   let sub=await pushDeadline(reg.pushManager.getSubscription(),stage);
   if(!sub){stage='Clé publique du serveur';pushStage(stage);const key=await pushCall({action:'key'},current,active);stage='Abonnement du téléphone au service push';pushStage(stage);sub=await pushDeadline(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodePushKey(key.publicKey)}),stage,20000);created=sub}
   if(!current())throw Error('Connexion interrompue.');
   stage='Enregistrement Supabase';pushStage(stage);
   const response=await pushCall({action:'subscribe',subscription:sub.toJSON(),categories:selected,offsets:draft.offsets,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Paris',enabled:true},current,active);
   if(response.ok!==true)throw Error('Abonnement non confirmé.');
   created=null;
   stage='Désactivation de l’ancien abonnement';pushStage(stage);
   await removePushRegistration(!draft.independent,current,active);
  }else if(pushReady()){
   stage='Désactivation du push';
   await removePushRegistration(false,current,active);
   await removePushRegistration(true,current,active);
  }
  if(!current())throw Error('Connexion interrompue.');
  reminderPrefs.synced=true;saveReminderPrefs();created=null;
  reminderFeedback=want?'Préférences enregistrées et abonnement push confirmé.':'Préférences enregistrées. Notifications du téléphone désactivées.';
  reminderDraft=JSON.parse(JSON.stringify(reminderPrefs));refreshReminderBadge();
  return true;
 }catch(e){if(created)try{await pushDeadline(created.unsubscribe(),'Nettoyage de l’abonnement',4000)}catch{}if(current())reminderFeedback='Choix conservés sur ce téléphone, mais synchronisation push non confirmée. '+stage+' : '+(e?.message||'erreur inconnue')+'.';return false}
 finally{reminderBusy=false;if(current()&&dialog?.open)renderReminderCenter()}
}
let pushTestStarted=0,pushTestReceipt=null;
function pushReceiptText(receipt){return receipt.shown?'Test push reçu par le téléphone et transmis à Android. Vérifie le panneau des notifications.':'Test push reçu, mais Android n’a pas confirmé son affichage.'}
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',event=>{
 const d=event.data;if(d?.type!=='EVASION_PUSH_TEST'||typeof d.at!=='number'||typeof d.shown!=='boolean'||!event.source?.scriptURL||![new URL('./sw.js',location.href).href,new URL('sw.js',notificationScope()).href].includes(event.source.scriptURL))return;
 if(!pushTestStarted||d.at<pushTestStarted-1000||Date.now()-d.at>120000||$('app').hidden)return;
 pushTestReceipt=d;if(!reminderBusy&&$('reminder-center')?.open){reminderFeedback=pushReceiptText(d);renderReminderCenter()}
});
async function testPush(){
 if(nativeBridge())return testNativeNotification(true);
 if(reminderBusy||!online()||!authorized)return;
 if(!reminderPrefs.synced||JSON.stringify(reminderDraft)!==JSON.stringify(reminderPrefs)){
  if(!reminderDraft?.native||!reminderDraft?.enabled){reminderFeedback='Active les notifications du téléphone et sélectionne tes catégories, puis enregistre.';renderReminderCenter();return}
  if(!await savePushPreferences())return
 }
 if(!reminderPrefs.native||!reminderPrefs.enabled){reminderFeedback='Active les notifications du téléphone pour envoyer un vrai test push.';renderReminderCenter();return}
 const active=client,g=networkGeneration,l=lockGeneration,current=()=>reminderCurrent(active,g,l);
 pushTestStarted=Date.now();pushTestReceipt=null;reminderBusy=true;reminderFeedback='Envoi du test…';renderReminderCenter();
 try{if(!pushReady()||Notification.permission!=='granted')throw Error('Notifications non autorisées.');const sub=await pushDeadline((await pushRegistration()).pushManager.getSubscription(),'Recherche de l’abonnement');if(!sub)throw Error('Abonnement absent : enregistre à nouveau tes préférences.');const r=await pushCall({action:'test',endpoint:sub.endpoint},current,active);if(r.ok!==true)throw Error('Le serveur n’a pas confirmé l’envoi.');reminderFeedback=pushTestReceipt?pushReceiptText(pushTestReceipt):'Envoi accepté par le service push. Réception sur le téléphone pas encore confirmée.'}
 catch(e){if(current())reminderFeedback=e?.message||'Test non confirmé. Réessaie dans une minute.'}
 finally{reminderBusy=false;if(current()&&$('reminder-center')?.open)renderReminderCenter()}
}
async function localNotificationTest(){
 if(nativeBridge())return testNativeNotification(false);
 if(reminderBusy||!online()||!authorized)return;
 let permissionPromise=null;
 if(pushReady()&&Notification.permission==='default'){try{permissionPromise=Notification.requestPermission()}catch{}}
 reminderBusy=true;pushStage('test local du téléphone');
 try{
  if(!pushReady())throw Error('Notifications non prises en charge.');
  const permission=permissionPromise?await pushDeadline(permissionPromise,'Autorisation Android',15000):Notification.permission;
  if(permission!=='granted')throw Error('Autorise les notifications dans Android ou dans le navigateur.');
  const reg=await pushRegistration(reminderDraft?.independent===true);
  const title='Évasion — test Android';
  const body='Test simple, '+new Date().toLocaleTimeString('fr-FR');
  const icon=new URL('evasion-icon-192.png',carnetScope()).href;
  await pushDeadline(reg.showNotification(title,{body,icon}).catch(()=>reg.showNotification(title,{body})),'Affichage local');
  let visible=null;try{visible=(await pushDeadline(reg.getNotifications(),'Contrôle du panneau',3000)).some(n=>n.title===title&&n.body===body)}catch{}
  reminderFeedback=visible===true?'Test local confié à Android et présent dans les notifications du navigateur. Vérifie le volet Android.':visible===false?'Test local accepté, mais notification absente du volet géré par le navigateur. Vérifie les catégories de notifications Android.':'Test local accepté par Android. Affichage réel non vérifié.';
 }catch(e){reminderFeedback='Test local : '+(e?.message||'échec')}
 finally{reminderBusy=false;if($('reminder-center')?.open&&!$('app').hidden)renderReminderCenter()}
}
function openReminderPreferences(){if($('app').hidden)return;ensureReminderCenter();const d=$('reminder-center');reminderSettingsMode=true;reminderDraft=JSON.parse(JSON.stringify(reminderPrefs));reminderFeedback='';reminderPanelOpen=true;renderReminderCenter();if(!d.open)d.showModal()}
function renderReminderCenter(){
 const d=$('reminder-center');if(!d||$('app').hidden)return;if(!reminderDraft)reminderDraft=JSON.parse(JSON.stringify(reminderPrefs));const draft=reminderDraft,editable=online()&&authorized&&!reminderBusy;
 d.replaceChildren();const head=node('div');head.className='reminder-heading';head.append(node('h3',reminderSettingsMode?'Préférences de notifications':'Notifications'),button('×',()=>d.close()));head.lastChild.className='secondary reminder-close';head.lastChild.setAttribute('aria-label','Fermer');d.append(head);
 if(reminderSettingsMode){
 const settings=node('details');settings.className='reminder-settings';settings.open=reminderPanelOpen||!reminderPrefs.enabled;settings.addEventListener('toggle',()=>{if(settings.isConnected)reminderPanelOpen=settings.open});settings.append(node('summary','Mes préférences'));
 function toggle(label,checked,change){const l=node('label');l.className='reminder-toggle';const c=node('input');c.type='checkbox';c.checked=checked;c.disabled=!editable;c.addEventListener('change',()=>change(c.checked));l.append(node('span',label),c);return l}
 settings.append(toggle('Activer les rappels',draft.enabled,v=>{draft.enabled=v;reminderPanelOpen=true;renderReminderCenter()}));
 const options=node('div');options.className='reminder-options';options.append(node('strong','Je souhaite être prévenu(e) pour'));
 for(const [k,label] of Object.entries(reminderCategories))options.append(toggle(label,draft.categories[k],v=>{draft.categories[k]=v}));
 options.append(node('small','Préparation importante : J−60, J−30, J−14, J−7, J−3 et J−1 avant une échéance encore ouverte. Rappel Android local ; les formalités doivent être vérifiées selon leur propre délai.'));options.append(node('strong','Quand me prévenir pour les événements ?'));
 for(const [offset,label] of [[1440,'J-1 · 24 heures avant'],[60,'H-1 · 1 heure avant']])options.append(toggle(label,draft.offsets.includes(offset),v=>{draft.offsets=v?[...new Set([...draft.offsets,offset])]:draft.offsets.filter(x=>x!==offset)}));
 options.append(toggle('Notifications sur ce téléphone (même carnet fermé)',draft.native,v=>{draft.native=v;if(v)draft.enabled=true;reminderPanelOpen=true;renderReminderCenter()}));
 if(!nativeBridge())options.append(toggle('Mode compatibilité Samsung (service indépendant)',draft.independent,v=>{draft.independent=v;reminderPanelOpen=true;renderReminderCenter()}));
 if(!nativeBridge())options.append(node('small','Active ce mode puis teste l’affichage Android avant d’enregistrer. Si la notification apparaît, enregistre tes préférences pour basculer les rappels.'));else options.append(node('small','Les rappels Android sont programmés localement lors de la synchronisation du carnet. Les changements effectués sur un autre téléphone nécessitent une nouvelle synchronisation. Les rappels simultanés sont regroupés. Les rappels fonctionnent carnet fermé, sous réserve des réglages Android.'));
 options.append(node('small','Pour les événements sans horaire, J-1 est envoyé la veille à 18 h. H-1 nécessite une heure précise. Les éléments sans date restent visibles dans le carnet, sans notification programmée. Les messages du téléphone n’affichent aucun détail privé.'));
 if(!online()||!authorized)options.append(node('small','Lecture seule : reconnecte-toi pour modifier les réglages sur le serveur.'));
 const save=button('Enregistrer mes préférences',savePushPreferences);save.disabled=!editable;options.append(save);
 const test=button(nativeBridge()?'Tester carnet fermé (30 s)':'Envoyer une notification de test',testPush);test.className='secondary';test.disabled=!editable;if(!nativeBridge())options.append(test);const localTest=button(nativeBridge()?'Tester une notification native':'Tester uniquement l’affichage Android',localNotificationTest);localTest.className='secondary';localTest.disabled=!editable;if(!nativeBridge())options.append(localTest);
 const status=node('p',reminderFeedback||(reminderPrefs.enabled&&reminderPrefs.native?(nativeBridge()?(reminderPrefs.synced?'Rappels Android enregistrés.':'Synchronisation des rappels Android à confirmer.'):(reminderPrefs.synced?'Abonnement push confirmé.':'Choix enregistrés · abonnement push à confirmer.')):'Notifications du téléphone non activées.'));status.className='reminder-feedback';status.setAttribute('role','status');status.setAttribute('aria-live','polite');options.prepend(status);settings.append(options);d.append(settings);return}
 const rows=reminderRows();const list=node('div');list.className='reminder-list';list.append(node('h4','Échéances à venir'),node('small','Aujourd’hui, demain et éléments à préparer. Les notifications suivent les délais choisis.'));
 if(!reminderPrefs.enabled)list.append(node('p','Aucune notification activée.'));else if(!rows.length)list.append(node('p','Aucun élément correspondant à tes préférences pour le moment.'));
 for(const r of rows){const a=button('',()=>{d.close();if(r.preparation?.kind==='lodging')navigate('hotels');else if(r.x.section==='hotels')openHotel(r.x.id);else if(r.x.section==='budget')navigate('budget');else openPendingItem(r.x)});a.className='reminder-row';a.append(node('small',r.label+(r.day?' · '+dateLabel(r.day):' · sans date, non programmé')),node('strong',r.x.title));list.append(a)}d.append(list)
}
function tickReminders(){if($('app').hidden)return;refreshReminderBadge()}


function ensureQuickTheme(){$('evasion-theme-quick')?.remove()}
function closeAccount(){restoreDeviceSettings();clearPrivateDocUrls();accountGeneration++;const d=$('evasion-account-dialog');if(d?.open)d.close();d?.replaceChildren();const b=$('evasion-account-button');if(b)b.hidden=true}
function ensureAccount(){
 const tools=$('evasion-header-tools');if(!tools)return;
 let b=$('evasion-account-button');
 if(!b){b=button('',openAccount);b.id='evasion-account-button';b.append(uiIcon('user'));b.setAttribute('aria-label','Mon compte');b.setAttribute('aria-haspopup','dialog');tools.append(b);
 const d=node('dialog');d.id='evasion-account-dialog';d.className='ev169-account';d.setAttribute('aria-label','Mon compte');d.addEventListener('close',()=>{if(d.open)return;restoreDeviceSettings();clearPrivateDocUrls();d.replaceChildren();if(!$('app').hidden)b.focus({preventScroll:true})});document.body.append(d)}
 b.hidden=$('app').hidden;
}
let accountGeneration=0;
function accountOnline(){return online()&&authorized&&!!client&&!$('app').hidden}
function accountPage(title,back){restoreDeviceSettings();clearPrivateDocUrls();const d=$('evasion-account-dialog'),generation=++accountGeneration;d.classList.remove('ev172-workspace','ev182-personal');d.replaceChildren();const head=node('div');head.className='ev169-account-head';if(back){const b=button('‹',back);b.setAttribute('aria-label','Retour');head.append(b)}else head.append(uiIcon('user'));head.append(node('h2',title));const close=button('×',()=>d.close());close.setAttribute('aria-label','Fermer');head.append(close);d.append(head);if(!d.open)d.showModal();return {d,current:()=>d.open&&generation===accountGeneration&&!$('app').hidden}}
function accountRow(out,icon,label,action){const b=button('',action);b.className='ev169-account-row';b.append(uiIcon(icon),node('span',label),uiIcon('chevron'));out.append(b);return b}
function accountGroup(d,title){const g=node('section');g.className='ev170-account-group';g.append(node('h3',title));d.append(g);return g}
function accountText(title,paragraphs){const {d}=accountPage(title,openAccount);for(const p of paragraphs)d.append(node('p',p))}
function openAccount(){
 if($('app').hidden)return;if(!$('editor').hidden){msg('Termine ou annule la saisie avant d’ouvrir ton compte.');return}
 const {d}=accountPage('Mon compte');const profile=node('div');profile.className='ev169-account-profile';profile.append(node('strong',personalProfile?.display_name||personalProfile?.first_name||accountEmail||'Carnet déverrouillé'),node('small','Mon espace personnel'));d.append(profile);
 const space=accountGroup(d,'Mon espace');accountRow(space,'user','Mes informations',openPersonalInfo);accountRow(space,'globe','Mes voyages',()=>openTrips());accountRow(space,'users','Voyages partagés',()=>openTrips(true));
 const prefs=accountGroup(d,'Mes préférences');accountRow(prefs,'sparkles','Mon profil voyageur',openTravelProfile);accountRow(prefs,'palette','Apparence',openAccountAppearance);accountRow(prefs,'bell','Mes notifications',()=>{d.close();openReminderPreferences()});accountRow(prefs,'document','Données hors connexion',openAccountOffline);
 const legal=accountGroup(d,'Confidentialité et application');accountRow(legal,'note','Paramètres de l’application',openAccountDeviceSettings);accountRow(legal,'shield','Sécurité du compte',()=>accountText('Sécurité du compte',['Accès réservé aux comptes autorisés. Utilise un mot de passe unique. La modification du mot de passe dans Évasion reste à intégrer.']));accountRow(legal,'lock','Confidentialité et données personnelles',()=>accountText('Confidentialité et données personnelles',['Évasion utilise ton adresse e-mail pour la connexion et les données que tu enregistres dans ton carnet.','Données et authentification : Supabase. Interface : GitHub Pages. Des services tiers fournissent des cartes et photos.','Le carnet Thaïlande reste partagé entre ses membres autorisés. Les nouveaux voyages privés sont isolés.','Notice provisoire : coordonnées du responsable, durées de conservation et modalités d’exercice des droits à compléter.']));accountRow(legal,'scale','Mentions légales',()=>accountText('Mentions légales',['Évasion — application privée en développement.','Éditeur et coordonnées : à renseigner.','Interface hébergée sur GitHub Pages ; données hébergées par Supabase.','Les cartes, photographies et contenus tiers restent soumis à leurs droits respectifs. Mentions définitives et conditions d’utilisation à valider.']));accountRow(legal,'document','Crédits des photos',openAccountCredits);accountRow(legal,'note','À propos d’Évasion',()=>accountText('À propos d’Évasion',['Carnet de voyage personnel et partagé.',document.querySelector('.release-label')?.textContent||'']));accountRow(legal,'user','Déconnexion',()=>$('logout').click())
}
function openAccountCredits(){const {d}=accountPage('Crédits',openAccount);d.append(node('p','Photographies des destinations et du planning : auteurs, sources et licences.'));destinationCredits(d);const panel=d.querySelector('.destination-credits');if(panel)panel.open=true}
function restoreDeviceSettings(){
 const home=$('evasion-device-settings-home'),tools=document.querySelector('.device-tools');if(home&&tools&&tools.parentNode!==home){tools.classList.remove('ev195-device-tools');home.append(tools)}
}
function openAccountDeviceSettings(){
 const {d}=accountPage('Paramètres de l’application',openAccount);const tools=document.querySelector('.device-tools');
 if(tools){tools.classList.add('ev195-device-tools');d.append(tools)}
 accountRow(d,'palette','Apparence',openAccountAppearance);
 accountRow(d,'bell','Notifications',()=>{d.close();openReminderPreferences()});
 accountRow(d,'document','Données hors connexion',openAccountOffline)
}
function openAccountOffline(){
 const {d}=accountPage('Données hors connexion',openAccount);
 d.append(node('p','Retrouve les informations sur la copie chiffrée enregistrée sur cet appareil.'));
 if(online()&&authorized)window.CarnetOffline?.renderAutoInfo(d);
 else d.append(node('p','Réactive Internet pour gérer ou exporter tes sauvegardes.'))
}
function openAccountAppearance(){const {d}=accountPage('Apparence',openAccount);const wrap=node('label','Apparence sur cet appareil');wrap.className='ev169-account-theme';const select=node('select');for(const opt of $('theme-preference').options){const option=node('option',opt.textContent);option.value=opt.value;select.append(option)}select.value=$('theme-preference').value;select.onchange=()=>{$('theme-preference').value=select.value;$('theme-preference').dispatchEvent(new Event('change',{bubbles:true}))};wrap.append(select);d.append(wrap,node('p','Automatique suit le réglage de ton téléphone.'))}
const travelInterests={nature:'Nature',culture:'Culture',food:'Gastronomie',relax:'Détente',romance:'Romance',adventure:'Aventure',unusual:'Insolite',shopping:'Shopping'};
const travelPaces={relaxed:'Détente',balanced:'Équilibré',active:'Intense',flexible:'Flexible'};
const travelBudgets={economy:'Économique',balanced:'Équilibré',premium:'Premium',flexible:'Flexible'};
function cleanTravelProfile(data){return {interests:[...new Set((Array.isArray(data?.interests)?data.interests:[]).filter(k=>Object.hasOwn(travelInterests,k)))],pace:Object.hasOwn(travelPaces,data?.pace)?data.pace:'flexible',budget_style:Object.hasOwn(travelBudgets,data?.budget_style)?data.budget_style:'flexible'}}
function refreshTravelRecommendations(){if($('editor').hidden&&['home','atlas','planning','hotels'].includes(section)&&!$('app').hidden)render()}
async function loadTravelProfile(){
 const active=client,uid=viewerKey,l=lockGeneration,g=networkGeneration,v=++travelProfileEpoch;
 try{const {data,error}=await active.from('evasion_travel_preferences').select('interests,pace,budget_style').eq('user_id',uid).maybeSingle();
 if(error||v!==travelProfileEpoch||active!==client||uid!==viewerKey||l!==lockGeneration||g!==networkGeneration||!accountOnline())return;
 travelProfile=data?cleanTravelProfile(data):null;refreshTravelRecommendations()
 }catch{}
}
async function openTravelProfile(){
 const p=accountPage('Mon profil voyageur',openAccount),{d}=p;
 d.append(node('p','Choisis tes envies. Elles orientent les suggestions du catalogue, sans modifier ton planning ni les préférences des autres voyageurs.'));
 if(!accountOnline()){d.append(node('p','Reconnecte-toi pour consulter et modifier ton profil personnel.'));return}
 const active=client,uid=viewerKey,wait=node('p','Chargement…');d.append(wait);
 try{const {data,error}=await active.from('evasion_travel_preferences').select('interests,pace,budget_style').eq('user_id',uid).maybeSingle();if(!accountRequestCurrent(p,active,uid))return;if(error)throw error;wait.remove();
 const draft=cleanTravelProfile(data);let exists=!!data,busy=false;
 const form=node('form');form.className='ev170-form ev181-profile';
 const interests=node('fieldset');interests.append(node('legend','Mes centres d’intérêt'));const choices=node('div');choices.className='ev181-interests';const inputs=[];
 for(const [key,label] of Object.entries(travelInterests)){const item=node('label',label),input=node('input');input.type='checkbox';input.checked=draft.interests.includes(key);input.value=key;item.prepend(input);choices.append(item);inputs.push(input)}interests.append(choices);form.append(interests);
 function select(label,values,value){const wrap=node('label',label),sel=node('select');for(const [k,v] of Object.entries(values)){const op=node('option',v);op.value=k;sel.append(op)}sel.value=value;wrap.append(sel);form.append(wrap);return sel}
 const pace=select('Mon rythme de voyage',travelPaces,draft.pace),budget=select('Mon style de budget',travelBudgets,draft.budget_style);
 const note=node('small','Le rythme et les envies classent les suggestions existantes. Le budget sera utilisé dans la recherche IA quand les prix pourront être vérifiés.');form.append(note);
 const save=node('button','Enregistrer mes préférences'),clear=button('Effacer mes préférences',async()=>{if(busy||!accountRequestCurrent(p,active,uid)||!confirm('Effacer ton profil voyageur personnel ?'))return;await write(true)});clear.className='secondary';const status=node('p');status.setAttribute('role','status');form.append(save,clear,status);d.append(form);
 const controls=[...inputs,pace,budget,save,clear];
 async function write(remove){
 if(busy||!accountRequestCurrent(p,active,uid))return;
 busy=true;controls.forEach(x=>x.disabled=true);status.textContent='Enregistrement…';travelProfileEpoch++;
 const values=cleanTravelProfile({interests:inputs.filter(x=>x.checked).map(x=>x.value),pace:pace.value,budget_style:budget.value});
 try{
 const table=active.from('evasion_travel_preferences');
 if(remove){const {error}=await table.delete().eq('user_id',uid);if(error)throw error}
 else{const fields={...values,updated_at:new Date().toISOString()};const result=exists?await table.update(fields).eq('user_id',uid).select('user_id').single():await table.insert({user_id:uid,...fields}).select('user_id').single();if(result.error||!result.data)throw Error('Écriture non confirmée')}
 if(!accountRequestCurrent(p,active,uid))return;
 travelProfile=remove?null:values;exists=!remove;if(remove){inputs.forEach(x=>x.checked=false);pace.value=budget.value='flexible'}status.textContent=remove?'Préférences effacées.':'Préférences enregistrées.';refreshTravelRecommendations()
 }catch{if(p.current())status.textContent='Enregistrement impossible. Rouvre le profil et réessaie.'}finally{busy=false;controls.forEach(x=>x.disabled=false)}
 }
 form.onsubmit=e=>{e.preventDefault();void write(false)}
 }catch{if(p.current())wait.textContent='Impossible de charger le profil voyageur.'}
}
function accountField(form,label,type,value='',max=160,required=false){const wrap=node('label',label),input=node('input');input.type=type;input.value=value;input.maxLength=max;input.required=required;wrap.append(input);form.append(wrap);return input}

function personalGreeting(profile){const name=(String(profile?.display_name||'').trim()||String(profile?.first_name||'').trim()).slice(0,80);return name?'Bonjour '+name:'Bonjour'}
function paintPersonalGreeting(el){const star=node('span','✦');star.className='ev1913-greeting-star';star.setAttribute('aria-hidden','true');el.replaceChildren(document.createTextNode(personalGreeting(personalProfile)+' '),star)}
function refreshPersonalGreeting(){for(const el of document.querySelectorAll('.ev176-greeting'))paintPersonalGreeting(el);for(const el of document.querySelectorAll('.ev169-account-profile strong'))el.textContent=personalProfile?.display_name?.trim()||personalProfile?.first_name?.trim()||accountEmail||'Carnet déverrouillé'}
async function loadPersonalGreeting(){
 const active=client,uid=viewerKey,l=lockGeneration,g=networkGeneration,v=++personalProfileEpoch;
 try{const {data,error}=await active.from('evasion_profiles').select('first_name,last_name,display_name').eq('user_id',uid).maybeSingle();
 if(error||v!==personalProfileEpoch||active!==client||uid!==viewerKey||l!==lockGeneration||g!==networkGeneration||!accountOnline())return;
 personalProfile=data||null;refreshPersonalGreeting();
 if(!profilePrompted&&!data&&preferenceGet('identity-intro-dismissed','0')!=='1'&&!$('evasion-account-dialog')?.open&&!$('reminder-center')?.open&&$('editor').hidden){profilePrompted=true;openPersonalInfo(true)}
 }catch{}
}
async function openPersonalInfo(firstVisit=false){
 const p=accountPage(firstVisit?'Bienvenue dans Évasion':'Mes informations',openAccount),{d}=p;d.classList.add('ev182-personal');
 if(!accountOnline()){d.append(node('p','Internet est nécessaire pour consulter et modifier tes informations.'));return}
 const active=client,uid=viewerKey,wait=node('p','Chargement…');d.append(wait);
 try{const {data,error}=await active.from('evasion_profiles').select('first_name,last_name,display_name').eq('user_id',uid).maybeSingle();if(!accountRequestCurrent(p,active,uid))return;if(error)throw error;wait.remove();
 const welcome=node('div');welcome.className='ev182-welcome';const emblem=node('span');emblem.className='ev182-emblem';emblem.append(uiIcon('sparkles'));welcome.append(emblem,node('h3','Personnalise ton expérience.'));d.append(welcome);
 const form=node('form');form.className='ev170-form ev182-identity';const first=accountField(form,'Prénom','text',data?.first_name||'',80,false),last=accountField(form,'Nom','text',data?.last_name||'',80,false),nick=accountField(form,'Pseudo','text',data?.display_name||'',80,false);const email=accountField(form,'Adresse e-mail de connexion','email',accountEmail,254);email.readOnly=true;
 first.autocomplete='given-name';last.autocomplete='family-name';nick.autocomplete='nickname';first.placeholder='Facultatif';last.placeholder='Facultatif';nick.placeholder='Facultatif';
 for(const [input,icon,tone,label] of [[first,'user','peach','Prénom'],[last,'user','lagoon','Nom'],[nick,'sparkles','lilac','Pseudo'],[email,'mail','gold','Adresse e-mail de connexion']]){const wrap=input.closest('label');wrap.classList.add('ev182-field');wrap.dataset.tone=tone;const title=node('span');title.className='ev182-field-title';title.append(uiIcon(icon),node('span',label));wrap.replaceChildren(title,input)}
 const status=node('p');status.className='ev182-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');const save=node('button');save.className='ev182-save';save.append(uiIcon('check'),node('span','Enregistrer'));form.append(save,status);d.append(form);
 if(firstVisit){const later=button('Plus tard',()=>{preferenceSet('identity-intro-dismissed','1');d.close()});later.className='secondary ev182-later';d.append(later)}
 form.onsubmit=async e=>{e.preventDefault();if(!accountRequestCurrent(p,active,uid)||save.disabled)return;save.disabled=true;let saved=false;
 const values={first_name:first.value.trim(),last_name:last.value.trim(),display_name:nick.value.trim()};
 try{personalProfileEpoch++;const {data,error}=await active.from('evasion_profiles').upsert({user_id:uid,...values},{onConflict:'user_id'}).select('first_name,last_name,display_name').single();if(error||!data)throw Error('Profil non confirmé');if(!accountRequestCurrent(p,active,uid))return;personalProfileEpoch++;personalProfile=data;preferenceSet('identity-intro-dismissed','1');refreshPersonalGreeting();saved=true;
 form.replaceChildren();const confirmation=node('div');confirmation.className='ev182-confirmation';confirmation.setAttribute('role','status');confirmation.setAttribute('aria-live','polite');confirmation.append(uiIcon('check'),node('strong','Informations enregistrées !'),node('p','Tu pourras les modifier à tout moment depuis ton profil.'));form.append(confirmation);d.querySelector('.ev182-later')?.remove();setTimeout(()=>{if(accountRequestCurrent(p,active,uid))d.close()},2500);
 }catch{if(p.current())status.textContent='Enregistrement impossible.'}finally{if(!saved)save.disabled=false}}
 }catch{if(p.current())wait.textContent='Impossible de charger tes informations.'}
}
function tripCoverMedia(t){const destination=geoNorm(String(t.destination||''));const country=t.storage_mode==='legacy'||/\b(?:thailande|thailand)\b/.test(destination);const key=country?'lanta':destinationKey(destination);if(key&&key!=='airport'){const photo=country?THAILAND_COVER_HD:destinationPhoto(key);if(photo){const media=destinationMedia(key,photo);media.classList.add('ev1914-trip-photo');return media}}const media=node('span');media.className='ev170-trip-art';media.append(uiIcon('globe'));return media}
function travelDates(t){return [t.start_date?hotelDateShort(t.start_date):'Dates à définir',t.end_date?hotelDateShort(t.end_date):''].filter(Boolean).join(' – ')}
async function openTrips(shared=false){const p=accountPage(shared?'Voyages partagés':'Mes voyages',openAccount),{d}=p;if(!accountOnline()){d.append(node('p','Le carnet Thaïlande reste accessible hors connexion. Internet est nécessaire pour consulter les autres voyages.'));return}const active=client,uid=viewerKey;const wait=node('p','Chargement des voyages…');d.append(wait);try{const [tr,mem,inv]=await Promise.all([active.from('evasion_trips').select('id,title,destination,start_date,end_date,timezone,currency,storage_mode').order('start_date',{nullsFirst:false}),active.from('evasion_trip_members').select('trip_id,role').eq('user_id',uid),active.from('evasion_trip_invites').select('id,trip_id,inviter_id,recipient_id,recipient_email,access_role,state')]);if(!p.current()||!accountOnline()||active!==client||uid!==viewerKey)return;if(tr.error||mem.error||inv.error)throw Error('Voyages indisponibles');wait.remove();const invitations=inv.data||[];const pending=invitations.filter(i=>i.recipient_id===uid&&i.state==='pending');if(pending.length){const group=accountGroup(d,'Invitations reçues');for(const i of pending)renderIncomingInvite(group,i,p,shared,active,uid)}const roles=new Map(mem.data.map(m=>[m.trip_id,m.role]));const today=new Date().toLocaleDateString('sv-SE');const rows=tr.data.filter(t=>roles.has(t.id)&&(!shared||t.storage_mode==='legacy'||roles.get(t.id)!=='owner'||invitations.some(i=>i.trip_id===t.id&&i.state==='accepted')));const upcoming=node('div');upcoming.className='ev170-trip-list';upcoming.append(node('h3','Voyages à venir et en cours'));const archive=node('details');archive.className='ev170-trip-archive';archive.append(node('summary','Mes anciens voyages'));for(const t of rows){const b=button('',()=>{if(t.storage_mode==='legacy'){d.close();navigate('home')}else openPrivateTrip(t,roles.get(t.id))});b.className='ev170-trip-card';const media=tripCoverMedia(t);b.append(media);const copy=node('span');copy.className='ev170-trip-copy';copy.append(node('strong',t.title),node('small',travelDates(t)),node('small',t.storage_mode==='legacy'?'Voyage partagé · 2 voyageurs':roles.get(t.id)==='owner'?(invitations.some(i=>i.trip_id===t.id&&i.state==='accepted')?'Voyage partagé · Propriétaire':'Voyage privé · Propriétaire'):'Voyage partagé'));b.append(copy);(t.end_date&&t.end_date<today?archive:upcoming).append(b)}if(upcoming.childElementCount===1)upcoming.append(node('p','Aucun voyage à venir.'));d.append(upcoming);if(!shared){const create=button('＋ Organiser un nouveau voyage',openCreateTrip);create.className='ev170-create-trip';d.append(create)}else d.append(node('small','Les invitations sont réservées aux comptes déjà autorisés.'));if(archive.childElementCount>1)d.append(archive)}catch{if(p.current())wait.textContent='Impossible de charger les voyages.'}}
function tripPreferenceFields(form,profile){
 const draft=cleanTravelProfile(profile),group=node('fieldset');group.className='ev183-trip-preferences';group.append(node('legend','Tes envies pour ce voyage'));const options=node('div');options.className='ev181-interests';const inputs=[];
 for(const [key,label] of Object.entries(travelInterests)){const item=node('label',label),input=node('input');input.type='checkbox';input.value=key;input.checked=draft.interests.includes(key);item.prepend(input);options.append(item);inputs.push(input)}group.append(options);
 function selector(label,values,value){const wrap=node('label',label),sel=node('select');for(const [k,v] of Object.entries(values)){const op=node('option',v);op.value=k;sel.append(op)}sel.value=value;wrap.append(sel);group.append(wrap);return sel}
 const pace=selector('Rythme souhaité',travelPaces,draft.pace),budget=selector('Style de budget',travelBudgets,draft.budget_style);group.append(node('small','Facultatif · ces choix sont personnels et propres à ce voyage.'));form.append(group);
 return {controls:[...inputs,pace,budget],values:()=>cleanTravelProfile({interests:inputs.filter(x=>x.checked).map(x=>x.value),pace:pace.value,budget_style:budget.value})}
}
async function openCreateTrip(){
 const p=accountPage('Nouveau voyage',()=>openTrips()),{d}=p;if(!accountOnline()){d.append(node('p','Internet est nécessaire.'));return}const active=client,uid=viewerKey;
 const wait=node('p','Chargement…');d.append(wait);
 let defaults=travelProfile;try{const {data,error}=await active.from('evasion_travel_preferences').select('interests,pace,budget_style').eq('user_id',uid).maybeSingle();if(!error)defaults=data}catch{}
 if(!accountRequestCurrent(p,active,uid))return;wait.remove();
 const form=node('form');form.className='ev170-form ev181-profile ev183-create';const title=accountField(form,'Nom du voyage','text','',160,true),dest=accountField(form,'Destination(s) · séparées par ;','text','',160,true),start=accountField(form,'Départ','date'),end=accountField(form,'Retour','date');
 const preferences=tripPreferenceFields(form,defaults);const status=node('p');status.setAttribute('role','status');const save=node('button','Créer mon voyage');form.append(save,status);d.append(form,node('small','Ce voyage sera privé. Tu pourras ensuite inviter un compte déjà autorisé.'));
 let created=null,busy=false;
 form.onsubmit=async e=>{e.preventDefault();if(busy||!accountRequestCurrent(p,active,uid))return;if(!title.value.trim()||!dest.value.trim()||(start.value&&end.value&&start.value>end.value)){status.textContent='Vérifie le nom, la destination et les dates.';return}busy=true;save.disabled=true;const values=preferences.values();preferences.controls.forEach(x=>x.disabled=true);
 try{
 if(!created){const result=await active.from('evasion_trips').insert({title:title.value.trim(),destination:dest.value.trim(),start_date:start.value||null,end_date:end.value||null}).select('id,title,destination,start_date,end_date,timezone,currency,storage_mode').single();if(result.error||!result.data)throw Error();created=result.data;[title,dest,start,end].forEach(x=>x.disabled=true)}
 if(!accountRequestCurrent(p,active,uid))return;
 const result=await active.from('evasion_trip_preferences').insert({trip_id:created.id,user_id:uid,...values}).select('trip_id').single();
 if(result.error||!result.data)throw Error();
 if(accountRequestCurrent(p,active,uid))openPrivateTrip(created,'owner')
 }catch{if(p.current()){status.textContent=created?'Voyage créé. Préférences non enregistrées : réessaie sans recréer le voyage.':'Création non confirmée. Vérifie Mes voyages avant de réessayer.';save.textContent=created?'Enregistrer les préférences':'Vérifier mes voyages';if(!created){save.type='button';save.onclick=()=>openTrips()}}}finally{busy=false;save.disabled=false;preferences.controls.forEach(x=>x.disabled=false)}};
}
async function openTripPreferences(trip,role){
 const p=privateWorkspacePage('Mes envies pour ce voyage',()=>openPrivateTrip(trip,role)),{d}=p;if(!accountOnline()||!privateScope(trip,role))return;const active=client,uid=viewerKey,wait=node('p','Chargement…');d.append(wait);
 try{await privateMembership(active,uid,trip);const {data,error}=await active.from('evasion_trip_preferences').select('interests,pace,budget_style').eq('trip_id',trip.id).eq('user_id',uid).maybeSingle();if(!accountRequestCurrent(p,active,uid))return;if(error)throw error;wait.remove();let exists=!!data,busy=false;
 const form=node('form');form.className='ev170-form ev181-profile';const preferences=tripPreferenceFields(form,data||travelProfile);const save=node('button','Enregistrer'),status=node('p');status.setAttribute('role','status');form.append(save,status);d.append(form);
 form.onsubmit=async e=>{e.preventDefault();if(busy||!accountRequestCurrent(p,active,uid))return;busy=true;save.disabled=true;preferences.controls.forEach(x=>x.disabled=true);try{const values=preferences.values(),table=active.from('evasion_trip_preferences');const result=exists?await table.update(values).eq('trip_id',trip.id).eq('user_id',uid).select('trip_id').single():await table.insert({trip_id:trip.id,user_id:uid,...values}).select('trip_id').single();if(result.error||!result.data)throw Error();exists=true;if(accountRequestCurrent(p,active,uid))openPrivateTrip(trip,role)}catch{if(p.current())status.textContent='Enregistrement impossible.'}finally{busy=false;save.disabled=false;preferences.controls.forEach(x=>x.disabled=false)}}
 }catch{if(p.current())wait.textContent='Préférences indisponibles.'}
}
const privateSections=[['planning','Programme'],['hotels','Hôtels'],['transports','Transports'],['activites','Activités'],['budget','Budget'],['checklist','Préparatifs'],['infos','Infos pratiques']];

const privateStatuses=['À organiser','En attente','Confirmé','Terminé'];
const privateCostSections=['hotels','transports','activites','budget'];
function privateBudgetTotals(rows){const totals=new Map();for(const x of rows){if(!privateCostSections.includes(x.section)||!validAmount(x.amount)||!currencies.includes(x.currency))continue;totals.set(x.currency,(totals.get(x.currency)||0)+cents(x.amount))}return [...totals].map(([currency,value])=>({currency,amount:value/100}))}
function budgetDestinationName(x){return String(x?.notes||'').match(/^Destination budget\s*:\s*([^\r\n]+)$/m)?.[1]?.trim()||''}
function budgetDestinationNotes(notes,dest){return [String(notes||'').split('\n').filter(l=>!/^Destination budget\s*:/.test(l)).join('\n').trim(),dest?'Destination budget : '+dest.trim().replace(/[\r\n]/g,' ').slice(0,160):''].filter(Boolean).join('\n')}
function privateBudgetRows(rows){return rows.filter(x=>privateCostSections.includes(x.section))}
function privateBudgetMissing(x){return !validAmount(x.amount)||!currencies.includes(x.currency)}
function privateBudgetPlan(trip,rows){
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(),seen=new Set(),destinations=[];
 for(const raw of [...String(trip.destination||'').split(/[;\n]+/),...rows.map(budgetDestinationName)]){const n=String(raw||'').trim(),key=norm(n);if(key&&!seen.has(key)){seen.add(key);destinations.push(n)}}
 const costs=privateBudgetRows(rows),slots=[],unassigned=destinations.length>1?costs.filter(x=>!budgetDestinationName(x)):[];
 for(const dest of destinations)for(const [section,label] of [['hotels','Hébergement'],['transports','Transports'],['activites','Activités'],['budget','Autres dépenses']]){
 const exists=costs.some(x=>x.section===section&&(norm(budgetDestinationName(x))===norm(dest)||(!budgetDestinationName(x)&&destinations.length===1)));
 if(!exists&&!unassigned.some(x=>x.section===section))slots.push({section,title:label+' · '+dest,notes:budgetDestinationNotes('',dest),destination:dest})
 }
 return {slots,unassigned}
}
function privateScope(trip,role){return trip?.storage_mode==='isolated'&&/^[a-f0-9-]{36}$/i.test(trip.id)&&['owner','editor','viewer'].includes(role)}
async function privateMembership(active,uid,trip){const {data,error}=await active.from('evasion_trip_members').select('role').eq('trip_id',trip.id).eq('user_id',uid).maybeSingle();if(error||!data)throw Error('Accès au voyage indisponible');return data.role}
function privateWorkspacePage(title,back){const p=accountPage(title,back);p.d.classList.add('ev172-workspace');return p}
async function openPrivateTrip(trip,role,view='home',filter=''){
 const p=privateWorkspacePage(trip.title,()=>openTrips()),{d}=p;
 if(!accountOnline()||!privateScope(trip,role)){d.append(node('p','Connexion privée nécessaire.'));return}
 const active=client,uid=viewerKey,wait=node('p','Chargement du voyage…');d.append(wait);
 try{
 const [actualRole,tr,result]=await Promise.all([privateMembership(active,uid,trip),active.from('evasion_trips').select('id,title,destination,start_date,end_date,timezone,currency,storage_mode').eq('id',trip.id).single(),active.from('evasion_trip_entries').select('id,section,title,day,notes,status,amount,currency').eq('trip_id',trip.id).order('day',{nullsFirst:false})]);
 if(!accountRequestCurrent(p,active,uid))return;
 if(tr.error||result.error||!privateScope(tr.data,actualRole))throw Error();trip=tr.data;role=actualRole;const data=result.data||[],canWrite=['owner','editor'].includes(role);
 wait.remove();
 const switcher=button('Voyage actuel · '+trip.title+' ▾',()=>openTrips());switcher.className='ev170-trip-switch';d.append(switcher);
 const hero=node('section');hero.className='ev172-trip-hero';hero.append(node('small',roleName(role)),node('h2',trip.destination),node('p',travelDates(trip)));d.append(hero);
 const nav=node('nav');nav.className='ev172-trip-nav';nav.setAttribute('aria-label','Rubriques du voyage');const tabs=[['home','Accueil'],...privateSections,['documents','Documents']];
 for(const [key,label] of tabs){const b=button(label,()=>key==='documents'?openTripDocuments(trip,role):openPrivateTrip(trip,role,key));b.setAttribute('aria-pressed',String(key===view));nav.append(b)}d.append(nav);
 if(view==='home'){
 const greeting=node('h2');greeting.className='ev176-greeting';paintPersonalGreeting(greeting);d.append(greeting);
 const shortcuts=node('div');shortcuts.className='ev172-shortcuts';for(const [key,label] of privateSections){const b=button('',()=>openPrivateTrip(trip,role,key));b.append(uiIcon(sectionVisuals[key]?.[0]||'note'),node('strong',label),node('small',String(data.filter(x=>x.section===key).length)+' élément(s)'));shortcuts.append(b)}d.append(shortcuts);
 const next=accountGroup(d,'Prochaines étapes');const today=new Date().toLocaleDateString('sv-SE');const rows=data.filter(x=>x.day&&x.day>=today&&x.status!=='Terminé'&&['planning','hotels','transports','activites'].includes(x.section)).slice(0,4);if(!rows.length)next.append(node('p','Ajoute les étapes de ton itinéraire.'));for(const x of rows)next.append(button(hotelDateShort(x.day)+' · '+x.title,()=>openPrivateTrip(trip,role,x.section)));
 accountRow(d,'sparkles','Mes envies pour ce voyage',()=>openTripPreferences(trip,role));accountRow(d,'users','Participants et invitations',()=>openTripParticipants(trip,role));accountRow(d,'document','Documents du voyage',()=>openTripDocuments(trip,role));if(role==='owner')accountRow(d,'note','Modifier les informations du voyage',()=>editPrivateTrip(trip,role));d.append(node('small','Les recommandations, les rappels et le mode hors connexion propres à ce voyage restent à intégrer.'));return
 }
 const label=privateSections.find(x=>x[0]===view)?.[1];if(!label)return;const group=accountGroup(d,label);
 if(view==='budget'){const totals=privateBudgetTotals(data);const summary=node('div');summary.className='ev172-budget-summary';summary.append(node('small','Total enregistré · toutes catégories, sans conversion'));if(!totals.length)summary.append(node('p','Aucun montant renseigné.'));for(const x of totals)summary.append(node('strong',money(x.amount,x.currency)));group.append(summary)}
 const search=node('input');search.type='search';search.placeholder='Rechercher…';search.value=filter;search.setAttribute('aria-label','Rechercher dans '+label);group.append(search);
 if(canWrite){const add=button('+ Ajouter',()=>openPrivateEntry(trip,role,view));add.className='secondary ev170-small-add';group.append(add)}
 const list=node('div');list.className='ev172-entry-list';group.append(list);
 const candidates=view==='budget'?privateBudgetRows(data):data.filter(x=>x.section===view);const plan=view==='budget'?privateBudgetPlan(trip,data):null;
 const draw=()=>{list.replaceChildren();const q=search.value.toLocaleLowerCase('fr');let found=candidates.filter(x=>(x.title+' '+(x.notes||'')).toLocaleLowerCase('fr').includes(q));if(!found.length&&(!plan||!plan.slots.length))list.append(node('p','Aucun élément.'));for(const item of found){const row=node('details');row.className='ev170-private-entry ev172-entry';const title=node('summary');title.append(node('strong',item.title));if(item.day)title.append(node('small',hotelDateShort(item.day)));if(item.section==='activites')title.append(node('small',scheduleMeta(item).start||'Horaire à confirmer'));if(item.status)title.append(node('small',item.status));if(view==='budget'){const missing=privateBudgetMissing(item);const amountLabel=node('strong',missing?'À renseigner':money(item.amount,item.currency));amountLabel.className=missing?'ev1911-missing-cost':'ev1911-known-cost';title.append(amountLabel);if(budgetDestinationName(item))title.append(node('small',budgetDestinationName(item)))}row.append(title);if(item.notes)row.append(node('p',item.notes));if(canWrite){const actions=node('div');actions.className='ev171-actions';actions.append(button('Modifier',()=>openPrivateEntry(trip,role,item.section,item,view)));const del=button('Supprimer',async()=>{if(!accountRequestCurrent(p,active,uid)||!confirm('Supprimer cet élément de ce voyage ?'))return;del.disabled=true;try{const {data,error}=await active.from('evasion_trip_entries').delete().eq('trip_id',trip.id).eq('id',item.id).select('id').single();if(error||!data)throw Error();if(accountRequestCurrent(p,active,uid))openPrivateTrip(trip,role,view,search.value)}catch{if(p.current())row.append(node('small','Suppression impossible.'))}finally{del.disabled=false}});del.className='secondary';actions.append(del);row.append(actions)}list.append(row)}if(plan){if(plan.unassigned.length)list.append(node('small','Associe les dépenses existantes à une destination pour compléter les postes prévisionnels sans doublons.'));const matching=plan.slots.filter(x=>(x.title+' '+x.notes).toLocaleLowerCase('fr').includes(q));if(matching.length){list.append(node('h3','Dépenses à prévoir'));for(const slot of matching){const row=node('article');row.className='ev1911-budget-slot';row.append(node('strong',slot.title),node('small','À renseigner · aucun montant inclus dans le total'));if(canWrite)row.append(button('Renseigner',()=>openPrivateEntry(trip,role,slot.section,null,'budget',slot)));list.append(row)}}}};search.oninput=draw;draw();
 }catch{if(p.current())wait.textContent='Impossible de charger ce voyage ou accès retiré.'}
}
function openPrivateEntry(trip,role,key,item=null,returnView=key,seed=null){
 const p=privateWorkspacePage(item?'Modifier un élément':'Ajouter un élément',()=>openPrivateTrip(trip,role,returnView)),{d}=p;
 if(!accountOnline()||!privateScope(trip,role)||!['owner','editor'].includes(role)||!privateSections.some(x=>x[0]===key))return;
 const active=client,uid=viewerKey,form=node('form');form.className='ev170-form';
 const title=accountField(form,'Titre','text',item?.title||seed?.title||'',250,true),day=accountField(form,'Date','date',item?.day||'');const dest=accountField(form,'Destination de cette étape','text',budgetDestinationName(item)||seed?.destination||(String(trip.destination||'').includes(';')?'':trip.destination||''),160);
 const timing=key==='activites'?activityTimingFields(scheduleMeta(item||{})):null;if(timing)form.append(timing.wrap);const wrap=node('label','Notes'),notes=node('textarea');notes.value=item?.notes||seed?.notes||'';notes.maxLength=12000;wrap.append(notes);form.append(wrap);
 form.prepend(importSourceField(title,notes,()=>accountRequestCurrent(p,active,uid)));const sw=node('label','Statut'),state=node('select');for(const x of privateStatuses){const opt=node('option',x);opt.value=x;state.append(opt)}state.value=privateStatuses.includes(item?.status)?item.status:'À organiser';sw.append(state);form.append(sw);
 let amount=null,currency=null;if(privateCostSections.includes(key)){amount=accountField(form,'Montant facultatif','number',item?.amount??'');amount.min='0';amount.step='.01';const cl=node('label','Devise');currency=node('select');for(const x of currencies){const opt=node('option',x);opt.value=x;currency.append(opt)}currency.value=currencies.includes(item?.currency)?item.currency:currencies.includes(trip.currency)?trip.currency:'EUR';cl.append(currency);form.append(cl)}
 const status=node('p');status.setAttribute('role','status');const save=node('button','Enregistrer');form.append(save,status);d.append(form);
 form.onsubmit=async e=>{e.preventDefault();if(!accountRequestCurrent(p,active,uid)||!title.value.trim())return;if(amount?.value&& !validAmount(amount.value)){status.textContent='Montant invalide.';return}const chosen=timing?.read();if(timing&&!chosen)return;save.disabled=true;try{const fields={title:title.value.trim(),day:day.value||null,notes:budgetDestinationNotes(chosen?buildTimingNotes(notes.value,chosen.time,chosen.minutes):notes.value,dest.value),status:state.value,amount:amount?.value?Number(amount.value):null,currency:amount?.value?currency.value:null};const query=active.from('evasion_trip_entries');if(item){const {data,error}=await query.update(fields).eq('trip_id',trip.id).eq('id',item.id).select('id').single();if(error||!data)throw Error()}else{const {error}=await query.insert({trip_id:trip.id,section:key,...fields});if(error)throw error}if(accountRequestCurrent(p,active,uid))openPrivateTrip(trip,role,returnView)}catch{if(p.current())status.textContent='Enregistrement impossible.'}finally{save.disabled=false}}
}
function editPrivateTrip(trip,role){
 const p=privateWorkspacePage('Informations du voyage',()=>openPrivateTrip(trip,role)),{d}=p;if(!accountOnline()||!privateScope(trip,role)||role!=='owner')return;
 const active=client,uid=viewerKey,form=node('form');form.className='ev170-form';const title=accountField(form,'Nom du voyage','text',trip.title,160,true),dest=accountField(form,'Destination(s) · séparées par ;','text',trip.destination,160,true),start=accountField(form,'Départ','date',trip.start_date||''),end=accountField(form,'Retour','date',trip.end_date||'');const status=node('p');status.setAttribute('role','status');const save=node('button','Enregistrer');form.append(save,status);d.append(form);
 form.onsubmit=async e=>{e.preventDefault();if(!accountRequestCurrent(p,active,uid))return;if(!title.value.trim()||!dest.value.trim()||(start.value&&end.value&&start.value>end.value)){status.textContent='Vérifie les informations.';return}save.disabled=true;try{const fields={title:title.value.trim(),destination:dest.value.trim(),start_date:start.value||null,end_date:end.value||null};const {data,error}=await active.from('evasion_trips').update(fields).eq('id',trip.id).eq('storage_mode','isolated').select('id').single();if(error||!data)throw Error();if(accountRequestCurrent(p,active,uid))openPrivateTrip({...trip,...fields},role)}catch{if(p.current())status.textContent='Modification impossible.'}finally{save.disabled=false}}
}
// Isolated trip sharing and document access. All mutations are independently checked by RLS.
function accountRequestCurrent(p,active,uid){return p.current()&&accountOnline()&&active===client&&uid===viewerKey}
function roleName(role){return ({owner:'Propriétaire',editor:'Collaborateur',viewer:'Lecteur'})[role]||'Participant'}
function renderIncomingInvite(group,invite,p,shared,active,uid){
 const row=node('article');row.className='ev170-private-entry';
 row.append(node('strong','Invitation à un voyage'),node('small','Accès proposé : '+roleName(invite.access_role)),node('p','Le nom du voyage devient visible après acceptation.'));const status=node('small');status.setAttribute('role','status');
 const actions=node('div');actions.className='ev171-actions';const controls=[];
 for(const [state,label] of [['accepted','Accepter'],['declined','Refuser']]){const b=button(label,async()=>{if(!accountRequestCurrent(p,active,uid))return;controls.forEach(x=>x.disabled=true);try{const {data,error}=await active.from('evasion_trip_invites').update({state}).eq('id',invite.id).eq('state','pending').select('id').single();if(error||!data)throw Error();if(accountRequestCurrent(p,active,uid))openTrips(shared)}catch{if(p.current())status.textContent='Réponse impossible. Actualise les invitations.'}finally{controls.forEach(x=>x.disabled=false)}});if(state==='declined')b.className='secondary';controls.push(b);actions.append(b)}row.append(actions,status);group.append(row)
}
async function openTripParticipants(trip,role){
 const p=privateWorkspacePage('Participants',()=>openPrivateTrip(trip,role)),{d}=p;if(!accountOnline()||trip.storage_mode!=='isolated')return;const active=client,uid=viewerKey;
 d.append(node('p',trip.title),node('small','Ton rôle : '+roleName(role)));const wait=node('p','Chargement…');d.append(wait);
 try{const {data,error}=await active.from('evasion_trip_invites').select('id,recipient_email,recipient_id,inviter_id,access_role,state').eq('trip_id',trip.id);if(!accountRequestCurrent(p,active,uid))return;if(error)throw error;wait.remove();const list=accountGroup(d,'Accès et invitations');list.append(node('p',role==='owner'?'Tu es propriétaire de ce voyage.':'Ton accès est géré par le propriétaire.'));if(role==='owner'){
 for(const i of data){const row=node('article');row.className='ev170-private-entry';row.append(node('strong',i.recipient_email),node('small',roleName(i.access_role)+' · '+({pending:'En attente',accepted:'Acceptée',declined:'Refusée'})[i.state]));const status=node('small');status.setAttribute('role','status');const remove=button(i.state==='accepted'?'Retirer l’accès':'Supprimer l’invitation',async()=>{if(!accountRequestCurrent(p,active,uid)||!confirm(i.state==='accepted'?'Retirer cet accès au voyage ? Les fichiers déjà téléchargés ne peuvent pas être récupérés.':'Supprimer cette invitation ?'))return;remove.disabled=true;try{const {data,error}=await active.from('evasion_trip_invites').delete().eq('id',i.id).eq('trip_id',trip.id).select('id').single();if(error||!data)throw Error();if(accountRequestCurrent(p,active,uid))openTripParticipants(trip,role)}catch{if(p.current())status.textContent='Retrait impossible.'}finally{remove.disabled=false}});remove.className='secondary ev170-small-add';row.append(remove,status);list.append(row)}
 const form=node('form');form.className='ev170-form';const email=accountField(form,'E-mail du compte autorisé','email','',254,true);const label=node('label','Rôle'),select=node('select');for(const r of ['editor','viewer']){const opt=node('option',roleName(r));opt.value=r;select.append(opt)}label.append(select);form.append(label,node('small','Collaborateur : modification du carnet. Lecteur : consultation uniquement.'));const submit=node('button','Envoyer l’invitation dans Évasion');const status=node('p');status.setAttribute('role','status');form.append(submit,status);d.append(form);form.onsubmit=async e=>{e.preventDefault();if(!accountRequestCurrent(p,active,uid))return;submit.disabled=true;try{const {error}=await active.from('evasion_trip_invites').insert({trip_id:trip.id,recipient_email:email.value.trim().toLowerCase(),access_role:select.value});if(error)throw error;if(accountRequestCurrent(p,active,uid))openTripParticipants(trip,role)}catch{if(p.current())status.textContent='Invitation impossible. Vérifie que le compte est déjà autorisé et non invité.'}finally{submit.disabled=false}};
 d.append(node('small','Le destinataire accepte depuis Mon compte → Mes voyages. Aucun e-mail automatique n’est envoyé.'));
 }}catch{if(p.current())wait.textContent='Impossible de charger les participants.'}
}
const PRIVATE_TRIP_DOC_BUCKET='evasion-trip-documents';
const privateDocUrls=new Set();let previewGeneration=0,activeDocumentPreview=null;
function closeDocumentPreview(){previewGeneration++;const d=activeDocumentPreview;activeDocumentPreview=null;d?.dispose()}
async function openDocumentPreview(fetchFile,name,sourceCurrent){closeDocumentPreview();const generation=previewGeneration;const current=()=>generation===previewGeneration&&online()&&authorized&&!$('app').hidden&&sourceCurrent();try{const {createDocumentPreview}=await import('./document-preview.mjs?v=19.17');if(!current())return;activeDocumentPreview=createDocumentPreview({name,current,onClose:()=>{if(generation===previewGeneration)closeDocumentPreview()},fetchFile:async()=>{const {data,error}=await fetchFile();if(error||!data||!await hasDocumentSignature(data))throw Error('Document invalide ou inaccessible');if(!current())throw Error('Session fermée');return data}})}catch{if(current())msg('Aperçu indisponible. Le téléchargement reste possible.')}}
function clearPrivateDocUrls(){closeDocumentPreview();for(const url of privateDocUrls)URL.revokeObjectURL(url);privateDocUrls.clear();document.querySelectorAll('a.ev171-private-download').forEach(a=>a.remove())}
function privateDocPath(trip,name){if(trip.storage_mode!=='isolated'||!/^[a-f0-9-]{36}$/i.test(trip.id)||typeof name!=='string'||!name||/[\\/]/.test(name)||name==='.'||name==='..')throw Error('Chemin invalide');return trip.id+'/'+name}
async function openTripDocuments(trip,role){
 const p=privateWorkspacePage('Documents du voyage',()=>openPrivateTrip(trip,role)),{d}=p;if(!accountOnline()||trip.storage_mode!=='isolated')return;const active=client,uid=viewerKey,bucket=active.storage.from(PRIVATE_TRIP_DOC_BUCKET),canWrite=['owner','editor'].includes(role);
 d.append(node('p',trip.title),node('small','Documents privés de ce voyage · PDF, JPG, PNG ou WebP · 10 Mo maximum.'));
 const wait=node('p','Chargement…');d.append(wait);
 try{let files=[],offset=0;while(true){const {data,error}=await bucket.list(trip.id,{limit:100,offset,sortBy:{column:'name',order:'asc'}});if(!accountRequestCurrent(p,active,uid))return;if(error)throw error;files.push(...data.filter(f=>f.id));if(data.length<100)break;offset+=100}
 wait.remove();if(!files.length)d.append(node('p','Aucun document.'));
 for(const f of files){const path=privateDocPath(trip,f.name),row=node('article');row.className='ev170-private-entry';row.append(node('strong',docName(f.name)));const status=node('small');status.setAttribute('role','status');const actions=node('div');actions.className='ev171-actions';const preview=button('Aperçu',()=>{if(accountRequestCurrent(p,active,uid))void openDocumentPreview(()=>bucket.download(path),docName(f.name),()=>accountRequestCurrent(p,active,uid)&&row.isConnected)});preview.className='ev185-preview-button';const download=button('Télécharger',async()=>{if(!accountRequestCurrent(p,active,uid))return;download.disabled=true;try{const {data,error}=await bucket.download(path);if(error||!await hasDocumentSignature(data))throw Error();if(!accountRequestCurrent(p,active,uid))return;clearPrivateDocUrls();const url=URL.createObjectURL(data);privateDocUrls.add(url);const link=node('a','Télécharger le document');link.className='hotel-link ev171-private-download';link.href=url;link.download=docName(f.name);row.append(link);setTimeout(()=>{if(privateDocUrls.delete(url))URL.revokeObjectURL(url);link.remove()},60000);status.textContent='Document disponible pendant une minute.'}catch{if(p.current())status.textContent='Téléchargement impossible.'}finally{download.disabled=false}});actions.append(preview,download);
 if(canWrite){const remove=button('Supprimer',async()=>{if(!accountRequestCurrent(p,active,uid)||!confirm('Supprimer définitivement ce document du voyage ?'))return;remove.disabled=true;try{const {data,error}=await bucket.remove([path]);if(error||!data?.length)throw Error();if(accountRequestCurrent(p,active,uid))openTripDocuments(trip,role)}catch{if(p.current())status.textContent='Suppression impossible.'}finally{remove.disabled=false}});remove.className='secondary';actions.append(remove)}row.append(actions,status);d.append(row)}
 if(canWrite){const form=node('form');form.className='ev170-form';const input=node('input');input.type='file';input.accept='application/pdf,image/jpeg,image/png,image/webp';input.required=true;const label=node('label','Ajouter un document');label.append(input);const submit=node('button','Déposer le document');const status=node('p');status.setAttribute('role','status');form.append(label,submit,status);d.append(form);form.onsubmit=async e=>{e.preventDefault();if(!accountRequestCurrent(p,active,uid))return;submit.disabled=true;try{const f=input.files[0];if(!await hasDocumentSignature(f))throw Error();if(!accountRequestCurrent(p,active,uid))return;const ext={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[f.type];const name=f.name.replace(/\.[^.]+$/,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,100)||'document';const path=privateDocPath(trip,crypto.randomUUID()+'_'+name+'.'+ext);const {error}=await bucket.upload(path,f,{contentType:f.type,upsert:false,cacheControl:'0'});if(error)throw error;if(accountRequestCurrent(p,active,uid))openTripDocuments(trip,role)}catch{if(p.current())status.textContent='Dépôt impossible : vérifie le format et la taille du fichier.'}finally{submit.disabled=false}}}
 }catch{if(p.current())wait.textContent='Impossible de charger les documents.'}
}

function render(){restoreInternetControl();if(section!=='atlas'&&explorerMap)disposeExplorerMap();ensureQuickTheme();document.body.dataset.nativeShell=nativeBridge()?'1':'0';refreshReminderBadge();ensureAccount();document.body.dataset.network=online()?'online':'offline';uiNav();const docs=section==='documents';const atlas=section==='atlas';$('docs').hidden=!docs;if(docs||atlas||section==='home')$('editor').hidden=true;$('items').hidden=docs;$('totals').hidden=section!=='budget';if(docs){if(online())loadFiles();else $('files').replaceChildren(node('p','Justificatifs disponibles après réactivation d’Internet.'));return}const out=$('items');if(section==='home'){const stop=selectedHomeStop&&homeItineraryStops(items,tripDays()).find(s=>s.key===selectedHomeStop.key&&s.days.includes(selectedHomeStop.anchor));if(stop){renderHomeStop(out,stop);return}selectedHomeStop=null;renderHome(out);return}if(atlas){renderExplorerHub(out);return}if(section==='budget'){$('totals').hidden=true;renderBudget(out);return}if(section==='planning'&&editing===null&&renderDayView(out))return;const hotelPage=section==='hotels'&&items.some(x=>x.section==='hotels'&&x.id===selectedHotelId);if(section==='hotels'&&!hotelPage)selectedHotelId=null;const heading=node('div');heading.className='quick-add';if(hotelPage){const back=button(hotelReturnStop?'← Retour à l’étape':hotelReturnDay?'← Retour à la journée':'← Tous nos hôtels',backToHotels);back.className='hotel-back';const title=node('h2','Votre escale');title.id='hotel-page-title';title.tabIndex=-1;heading.append(back,title);heading.classList.add('hotel-page-heading')}else{const title=section==='hotels'?node('h2','Nos escales'):uiHeading(section);heading.append(title,button('+ Ajouter',()=>{reset();$('editor').hidden=false;setupActivityEditorTiming();$('title').focus();$('editor').scrollIntoView({behavior:'smooth'})}))}out.replaceChildren(heading);if(section==='activites'){const back=button('← Explorer',()=>navigate('atlas'));back.className='secondary';out.prepend(back);}if(section==='infos'&&window.CarnetOffline){window.CarnetOffline.renderGuide(out);renderTripAudit(out)}if(section==='hotels'&&!hotelPage){const intro=node('p','Choisissez vos dates pour découvrir votre hôtel.');intro.className='hotel-intro';out.append(intro)}
const tools=node('div');tools.className='search-tools';const search=node('input');search.type='search';search.placeholder='Rechercher…';search.setAttribute('aria-label','Rechercher');search.value=filters.query;const select=node('select');select.setAttribute('aria-label','Filtrer par statut');for(const status of ['','À organiser','En attente','Confirmé','Terminé']){const o=node('option',status||'Tous les statuts');o.value=status;select.append(o)}select.value=filters.status;tools.append(search,select);if(!hotelPage)out.append(tools);let transportMetric='all';const metricHeading=node('h3');metricHeading.className='ev199-metric-heading';metricHeading.hidden=true;const list=node('div');if(section==='hotels')list.className=hotelPage?'hotel-page':'hotel-bubble-grid';else list.className='ui-item-list';out.append(list);const rows=items.filter(x=>x.section===section&&!isAtlasFav(x)&&!isDayPlaceOverride(x)&&(section!=='transports'||!isParking(x)));if(['hotels','transports','activites'].includes(section))rows.sort((a,b)=>(a.day||'9999-12-31').localeCompare(b.day||'9999-12-31')||(scheduleMeta(a).start||'99:99').localeCompare(scheduleMeta(b).start||'99:99')||a.title.localeCompare(b.title,'fr'));if(section==='transports'){list.before(transportOverview(rows,(key,label)=>{if(!$('editor').hidden)return msg('Enregistre ou annule la saisie avant de filtrer.');transportMetric=key;filters.query=filters.status='';search.value=select.value='';metricHeading.textContent=label+' · '+rows.filter(x=>transportMetricMatches(x,key)).length;metricHeading.hidden=false;for(const b of out.querySelectorAll('[data-metric]'))b.setAttribute('aria-pressed',String(b.dataset.metric===key));draw();metricHeading.tabIndex=-1;metricHeading.focus({preventScroll:true});metricHeading.scrollIntoView({block:'start',behavior:'smooth'})}));list.before(metricHeading);if(items.some(isParking)){const parkingLink=button('Stationnement → Autres dépenses',()=>{budgetCategory='budget';budgetOpenGroups.add('budget');navigate('budget')});parkingLink.className='secondary';list.before(parkingLink)}}if(section==='checklist'){const completed=x=>x.status==='Terminé';rows.sort((a,b)=>Number(completed(a))-Number(completed(b)));const n=rows.filter(completed).length;const progress=node('article');progress.className='check-overview';const overview=node('div');overview.className='check-overview-head';overview.append(uiIcon('check'),node('h3',n+' / '+rows.length+' préparatifs terminés'));progress.append(overview,uiProgress(n,rows.length));list.before(progress)}
function draw(){list.replaceChildren();let last=null;const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const found=hotelPage?rows.filter(x=>x.id===selectedHotelId):rows.filter(x=>(section!=='transports'||transportMetricMatches(x,transportMetric))&&(!filters.status||x.status===filters.status)&&norm(x.title+' '+x.notes).includes(norm(filters.query)));if(!found.length)list.append(node('p','Aucun élément correspondant.'));if(section==='hotels'&&!hotelPage){found.forEach((x,i)=>list.append(hotelBubble(x,i)));return}const doneGroup=section==='checklist'?node('details'):null;let doneCount=0;if(doneGroup){doneGroup.className='checklist-completed';doneGroup.open=checklistDoneOpen||filters.status==='Terminé'||!!filters.query;doneGroup.addEventListener('toggle',()=>{if(doneGroup.isConnected&&!filters.query&&filters.status!=='Terminé')checklistDoneOpen=doneGroup.open});}for(const x of found){if(['planning','transports','activites'].includes(section)&&last!==x.day){const date=node('div');date.className='day-label';date.append(uiIcon('calendar'),node('span',dateLabel(x.day)));list.append(date);last=x.day}const a=node('article');a.dataset.tripItem=String(x.id);if(!hotelPage){a.className='ui-item-card';a.dataset.kind=x.section;const h=node('div');h.className='ui-item-title';h.append(uiIcon(sectionVisuals[section]?.[0]||'note'),node('h3',x.title));a.append(h)}const meta=node('div');meta.className='meta';const badge=node('span',x.status);badge.className='status '+(['Confirmé','Terminé'].includes(x.status)?'ready':x.status==='En attente'?'waiting':'');meta.append(badge);if(x.day&&section!=='planning'&&!hotelPage)meta.append(node('small',dateLabel(x.day)));if(x.amount!=null&&section==='budget'){const amount=node('span',money(x.amount,x.currency||'EUR'));amount.className='amount';meta.append(amount)}a.append(meta);if(section==='hotels')hotelPanel(a,x);else{if(section==='transports')a.append(transportTiming(x));uiNotes(a,x);if(section==='transports'){const jump=transportDayLink(x);if(jump)a.append(jump)}}const actions=node('div');actions.className='card-tools';const edit=button('Modifier',()=>{editing=x.id;editingRevision=x.updated_at??null;for(const k of ['title','day','status','amount','currency','notes'])$(k).value=x[k]??(k==='currency'?'EUR':'');$('editor').hidden=false;setupActivityEditorTiming();$('editor').scrollIntoView({behavior:'smooth'})});edit.className='edit-btn';actions.append(edit);if(section==='checklist'){const check=button(x.status==='Terminé'?'Rouvrir':'✓ Terminer',async()=>{const {data,error}=await client.from('trip_items').update({status:x.status==='Terminé'?'À organiser':'Terminé',updated_at:new Date().toISOString()}).eq('id',x.id).eq('updated_at',x.updated_at).select('id');if(error)fail(error);else if(!data?.length)msg('Élément modifié entre-temps. Actualisez.');else reload()});check.className='check-toggle';a.append(check)}const del=button('Supprimer',async()=>{if(!confirm('Supprimer cet élément pour les deux membres ?'))return;const {data,error}=await client.from('trip_items').delete().eq('id',x.id).eq('updated_at',x.updated_at).select('id');if(error)fail(error);else if(!data?.length)msg('Élément modifié entre-temps. Actualisez avant de supprimer.');else await reload()});del.className='delete-btn';actions.append(del);if(x.amount!=null&&section!=='budget'){const amount=node('small','Montant : '+money(x.amount,x.currency||'EUR'));amount.className='detail-amount';a.append(amount)}if(section==='transports'||section==='activites')reservationPanel(a,x);if(hotelPage)a.append(actions);else uiActionMenu(a,actions);if(doneGroup&&x.status==='Terminé'){doneGroup.append(a);doneCount++}else list.append(a)}if(doneGroup&&doneCount){const summary=node('summary');summary.append(node('span','✓ Tâches terminées'),node('strong',String(doneCount)));doneGroup.prepend(summary);list.append(doneGroup)}}function clearTransportMetric(){transportMetric='all';metricHeading.hidden=true;for(const b of out.querySelectorAll('[data-metric]'))b.setAttribute('aria-pressed','false')}search.oninput=()=>{clearTransportMetric();filters.query=search.value;draw()};select.onchange=()=>{clearTransportMetric();filters.status=select.value;draw()};draw();if(section==='budget'){const t=$('totals');t.replaceChildren();costSummary(t)}}
let autofillTimer=null,autofillGeneration=0,loginSubmitting=false;
function cancelAutofillLogin(){autofillGeneration++;if(autofillTimer!==null){clearTimeout(autofillTimer);autofillTimer=null}}
function mayAutofillLogin(state){return state.online&&state.visible&&state.ready&&!state.busy&&state.valid&&state.recognized}
function browserAutofilled(input){for(const selector of [':autofill',':-webkit-autofill']){try{if(input.matches(selector))return true}catch{}}return false}
function scheduleAutofillLogin(){
 cancelAutofillLogin();const seq=autofillGeneration,g=networkGeneration,l=lockGeneration,expires=Date.now()+5000;
 const attempt=()=>{autofillTimer=null;if(seq!==autofillGeneration||g!==networkGeneration||l!==lockGeneration||Date.now()>expires||document.hidden||!online()||!$('app').hidden||$('login').hidden||$('loginForm').hidden)return;
 const form=$('loginForm'),password=$('password'),submit=form.querySelector('button');
 if(mayAutofillLogin({online:online(),visible:!document.hidden,ready:!!client&&!submit.disabled,busy:loginSubmitting,valid:!!password.value&&!!$('email').value&&form.checkValidity(),recognized:browserAutofilled(password)})){cancelAutofillLogin();form.requestSubmit();return}
 autofillTimer=setTimeout(attempt,150)
 };autofillTimer=setTimeout(attempt,250)
}
for(const type of ['input','change','focusin'])$('loginForm').addEventListener(type,()=>{if(browserAutofilled($('password')))scheduleAutofillLogin()});
$('loginForm').addEventListener('beforeinput',e=>{if(e.inputType==='insertText'||e.inputType?.startsWith('delete'))cancelAutofillLogin()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAutofillLogin();else if(browserAutofilled($('password'))&&$('app').hidden)scheduleAutofillLogin()});
$('loginForm').onsubmit=async e=>{e.preventDefault();cancelAutofillLogin();if(!online()||!client||loginSubmitting||!$('app').hidden||!$('loginForm').checkValidity())return;loginSubmitting=true;const g=networkGeneration,active=client,submit=$('loginForm').querySelector('button');const credentials={email:$('email').value,password:$('password').value};$('password').value='';submit.disabled=true;try{const {error}=await active.auth.signInWithPassword(credentials);if(g!==networkGeneration||active!==client||!online())return;if(error)fail(error);else{msg('');await sessionCheck(credentials)}}catch(e){if(online()&&g===networkGeneration)fail(e)}finally{credentials.password='';loginSubmitting=false;if(g===networkGeneration&&online())submit.disabled=false}};
$('logout').onclick=async()=>{const wasLocal=localSession,native=nativeBridge();lock();if(native)try{await nativeCall('clear')}catch{msg('Suppression des rappels Android non confirmée.')}if(!online()||wasLocal){client?.auth.stopAutoRefresh();client=null;msg('Carnet verrouillé.');updateLogin();return}if(client){const {error}=await client.auth.signOut({scope:'local'});if(error)fail(error);else msg('Déconnecté.')}updateLogin()};
$('cancel').onclick=()=>{const context=budgetEditReturn;reset();render();restoreBudgetEdit(context)};
$('itemForm').onsubmit=async e=>{
 e.preventDefault();if(!online()||!authorized)return msg('Connexion privée nécessaire pour enregistrer.');if(savePending)return;
 const active=client,g=networkGeneration,l=lockGeneration,f=formGeneration,id=editing,revision=editingRevision;
 const record={section,title:$('title').value.trim(),day:$('day').value||null,status:$('status').value,amount:$('amount').value===''?null:Number($('amount').value),currency:$('amount').value===''?null:$('currency').value,notes:$('notes').value,updated_at:new Date().toISOString()};
 if(!record.title)return;if(editorActivityTiming){const chosen=editorActivityTiming.read();if(!chosen)return msg('Vérifie l’horaire de l’activité.');record.notes=buildTimingNotes(record.notes,chosen.time,chosen.minutes)}if(record.amount!==null&&!validAmount(record.amount))return msg('Montant invalide. Saisissez un montant positif ou nul avec deux décimales maximum.');if(record.day&&!validISODate(record.day))return msg('Date invalide.');
 if(id){const original=items.find(x=>x.id===id);if(!original||!revision||original.updated_at!==revision)return msg('Cet élément a changé depuis son ouverture. Votre saisie est conservée. Copiez les modifications avant d’actualiser.');record.section=original.section;const previous=paymentMeta(original);record.notes=visibleNotes(record);if(previous&&record.currency===original.currency&&record.amount!=null&&previous.paidCents<=cents(record.amount))record.notes=[record.notes,paymentPrefix+JSON.stringify(previous)].filter(Boolean).join('\n')}
 const submit=$('itemForm').querySelector('button:not([type=button])');savePending=true;if(submit)submit.disabled=true;
 const current=()=>g===networkGeneration&&l===lockGeneration&&active===client&&online()&&authorized;
 try{const q=id?active.from('trip_items').update(record).eq('id',id).eq('updated_at',revision).select('id'):active.from('trip_items').insert(record).select('id');const {data,error}=await q;if(!current())return;if(error)throw error;if(!data?.length){msg('Modification concurrente ou accès retiré. Votre saisie est conservée ; vérifiez la version actuelle avant de réessayer.');return}if(f===formGeneration){const context=budgetEditReturn;const returnGeneration=formGeneration+1;const goToDay=!id&&record.section==='activites'&&record.day;reset();if(goToDay){selectedDay=record.day;navigate('planning')}msg('Enregistré.');await reload();if(formGeneration===returnGeneration)restoreBudgetEdit(context)}else msg('Enregistré. Actualisez pour voir la modification.')}catch(e){if(current())fail(e)}finally{savePending=false;if(submit)submit.disabled=false}
};

const DOC_BUCKET='trip-documents';
const DOC_TYPES=['application/pdf','image/jpeg','image/png','image/webp'];
const docUrls=new Set();
function clearDocUrls(){clearPrivateDocUrls();for(const url of docUrls)URL.revokeObjectURL(url);docUrls.clear();document.querySelectorAll('a.document-download').forEach(a=>a.remove())}
function docName(name){return name.replace(/^[a-f0-9-]{36}_/i,'')}
function docFolder(item){return (item.section==='hotels'?'hotel-reservations/':'item-documents/')+item.id}
function documentEntry(f,folder,refresh){const path=folder?folder+'/'+f.name:f.name;const a=node('article');a.className='reservation-file';a.append(node('p',docName(f.name)));const actions=node('div');actions.className='card-tools';const preview=button('Aperçu',()=>{const active=client,g=networkGeneration,l=lockGeneration;void openDocumentPreview(()=>active.storage.from(DOC_BUCKET).download(path),docName(f.name),()=>a.isConnected&&active===client&&g===networkGeneration&&l===lockGeneration)});preview.className='ev185-preview-button';const open=button('Télécharger',async()=>{open.disabled=true;const link=node('a');try{const {data,error}=await client.storage.from(DOC_BUCKET).download(path);if(error)throw error;if(!online()||!authorized||$('app').hidden||!a.isConnected)return;if(!await hasDocumentSignature(data))throw Error('Format de document non reconnu ou fichier trop volumineux.');if(!online()||!authorized||$('app').hidden||!a.isConnected)return;const url=URL.createObjectURL(data);docUrls.add(url);link.href=url;link.download=docName(f.name);link.textContent='Télécharger le document';link.className='hotel-link';const previous=a.querySelector('a.document-download');if(previous){URL.revokeObjectURL(previous.href);docUrls.delete(previous.href);previous.remove()}link.classList.add('document-download');a.append(link);setTimeout(()=>{if(docUrls.delete(url))URL.revokeObjectURL(url);link.remove()},120000)}catch(e){fail(e)}finally{open.disabled=false}});const remove=button('Supprimer',async()=>{if(!confirm('Supprimer définitivement ce document pour les deux membres ?'))return;remove.disabled=true;try{const {error}=await client.storage.from(DOC_BUCKET).remove([path]);if(error)throw error;await refresh()}catch(e){fail(e)}finally{remove.disabled=false}});remove.className='delete-btn';actions.append(preview,open,remove);a.append(actions);return a}
async function listDocs(folder){let all=[],offset=0;while(true){const {data,error}=await client.storage.from(DOC_BUCKET).list(folder,{limit:100,offset,sortBy:{column:'name',order:'asc'}});if(error)throw error;all.push(...data.filter(f=>f.id));if(data.length<100)return all;offset+=100}}
function validDoc(f){return f&&f.size>0&&f.size<=10485760&&DOC_TYPES.includes(f.type)}
async function hasDocumentSignature(f){
 if(!validDoc(f))return false;
 const bytes=new Uint8Array(await f.slice(0,16).arrayBuffer());
 const at=(offset,expected)=>expected.every((v,i)=>bytes[offset+i]===v);
 if(f.type==='application/pdf')return at(0,[37,80,68,70,45]);
 if(f.type==='image/jpeg')return at(0,[255,216,255]);
 if(f.type==='image/png')return at(0,[137,80,78,71,13,10,26,10]);
 if(f.type==='image/webp')return at(0,[82,73,70,70])&&at(8,[87,69,66,80]);
 return false
}
async function storeDoc(f,folder){if(!online()||!authorized)throw Error('Connexion privée nécessaire.');const active=client,g=networkGeneration,l=lockGeneration;if(!await hasDocumentSignature(f))throw Error('PDF, JPG, PNG ou WebP valide de 10 Mo maximum.');if(!online()||!authorized||active!==client||g!==networkGeneration||l!==lockGeneration)throw Error('Session fermée. Document non envoyé.');const ext={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[f.type];const base=f.name.replace(/\.[^.]+$/,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,100)||'document';const name=crypto.randomUUID()+'_'+base+'.'+ext;const path=(folder?folder+'/':'')+name;const {error}=await active.storage.from(DOC_BUCKET).upload(path,f,{contentType:f.type,upsert:false,cacheControl:'0'});if(error)throw error}
function reservationPanel(a,x){if(!online()){a.append(node('small','Justificatifs : connexion Internet nécessaire.'));return}const panel=node('details');panel.className='hotel-details reservation-panel';const summary=node('summary',x.section==='hotels'?'🔒 Voir ma réservation':'🔒 Justificatifs');panel.append(summary,node('p','Justificatifs privés de cet élément, accessibles à vos deux comptes. PDF ou image, 10 Mo maximum par fichier.'));const list=node('div');const input=node('input');input.type='file';input.accept='application/pdf,image/jpeg,image/png,image/webp';input.multiple=true;input.setAttribute('aria-label','Sélectionner les confirmations de réservation');const folder=docFolder(x);let generation=0;async function refresh(){const g=++generation;list.replaceChildren(node('small','Chargement…'));try{const files=await listDocs(folder);if(g!==generation||!panel.isConnected||$('app').hidden)return;list.replaceChildren();if(!files.length)list.append(node('small','Aucun justificatif déposé.'));for(const f of files)list.append(documentEntry(f,folder,refresh))}catch(e){if(g===generation&&panel.isConnected&&!$('app').hidden)list.replaceChildren(node('p',e.message))}}const upload=button('Déposer mes justificatifs',async()=>{const files=Array.from(input.files||[]);if(!files.length)return;if(!files.every(validDoc)){msg('Chaque fichier doit être un PDF ou une image de 10 Mo maximum.');return}upload.disabled=true;let done=0;try{for(const f of files){await storeDoc(f,folder);done++}msg(done+' document(s) enregistré(s).');input.value=''}catch(e){msg(done+' document(s) enregistré(s). '+e.message)}finally{upload.disabled=false;await refresh()}});panel.append(list,input,upload);panel.ontoggle=()=>{if(panel.open)refresh()};a.append(panel)}
async function loadFiles(){const token=epoch;const list=$('files');list.replaceChildren(node('small','Chargement des documents…'));try{const hotels=items.filter(x=>x.section==='hotels');const groups=[{title:'Documents généraux',folder:''},...items.filter(x=>costSections.includes(x.section)).map(x=>({title:x.title,folder:docFolder(x)}))];for(const base of ['item-documents','hotel-reservations']){let offset=0;while(true){const {data,error}=await client.storage.from(DOC_BUCKET).list(base,{limit:100,offset});if(error)throw error;for(const f of data.filter(x=>!x.id&&/^[a-f0-9-]{36}$/i.test(x.name))){const folder=base+'/'+f.name;if(!groups.some(g=>g.folder===folder))groups.push({title:'Justificatifs archivés (élément supprimé)',folder})}if(data.length<100)break;offset+=100}}const result=await Promise.all(groups.map(async g=>({...g,files:await listDocs(g.folder)})));if(token!==epoch||section!=='documents'||$('app').hidden)return;list.replaceChildren();let total=0;for(const g of result){if(!g.files.length)continue;total+=g.files.length;const sectionEl=node('section');sectionEl.className='doc-group';const title=node('div');title.className='ui-item-title';title.append(uiIcon('document'),node('h3',g.title));sectionEl.append(title);for(const f of g.files)sectionEl.append(documentEntry(f,g.folder,loadFiles));list.append(sectionEl)}if(!total)list.append(node('p','Aucun document déposé.'));const choose=node('div');choose.className='doc-hotel-grid';choose.append(node('h3','Justificatifs par hôtel'));for(const hotel of hotels){const b=button(hotel.title,()=>{openHotel(hotel.id);const match=[...$('items').querySelectorAll('article.hotel-card')].find(a=>a.dataset.hotelId===hotel.id);const details=match?.querySelector('.reservation-panel');if(details){details.open=true;details.scrollIntoView({behavior:'smooth'})}});b.className='secondary';choose.append(b)}list.append(choose)}catch(e){if(token===epoch&&section==='documents'&&!$('app').hidden)list.replaceChildren(node('p',e.message))}}
$('upload').onclick=async()=>{if(!online())return msg('Connexion nécessaire.');const input=$('file'),f=input.files[0];if(!f)return;$('upload').disabled=true;try{await storeDoc(f,'');input.value='';msg('Document enregistré.');await loadFiles()}catch(e){fail(e)}finally{$('upload').disabled=false}};


function updateLogin(){const enabled=online();$('local-pass').previousSibling;const label=$('local-pass').closest('label');if(label&&label.firstChild?.nodeType===3)label.firstChild.textContent=window.CarnetOffline?.autoExists()?'Mot de passe habituel':'Phrase secrète de l’ancienne copie locale';if(!enabled&&$('retry-connection'))$('retry-connection').hidden=true;$('loginForm').hidden=!enabled;$('local-login').hidden=enabled||!$('app').hidden;$('local-unlock').disabled=!window.CarnetOffline?.localExists();$('setup').textContent=enabled?'Connexion réservée aux membres autorisés.':window.CarnetOffline?.localExists()?'Déverrouillez votre copie locale pour consulter le carnet.':'Première identification : Internet nécessaire. Aucune copie locale enregistrée.'}
async function initializeOnline(){if(!online())return;if(initPromise)return initPromise;const g=networkGeneration;initPromise=(async()=>{try{if(!client){const response=await guardedFetch('./config.json',{cache:'no-store'});if(!response.ok)throw Error('Configuration absente');const cfg=await response.json();if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url)||typeof cfg.publishableKey!=='string'||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(cfg.publishableKey))throw Error('Configuration invalide');const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2.49.4');if(g!==networkGeneration||!online())return;client=createClient(cfg.url,cfg.publishableKey,{global:{fetch:guardedFetch},auth:{persistSession:false,autoRefreshToken:false}});const activeClient=client;client.auth.onAuthStateChange(event=>{if(client===activeClient&&event==='SIGNED_OUT'&&online()){lock();updateLogin()}})}if(g!==networkGeneration||!online())return;client.auth.startAutoRefresh();if(localSession){lock();msg('Reconnectez-vous au compte pour synchroniser.')}await sessionCheck();if(g===networkGeneration&&online()){$('loginForm').querySelector('button').disabled=false;$('retry-connection').hidden=true;if(browserAutofilled($('password'))&&$('app').hidden)scheduleAutofillLogin()}}catch(e){if(g===networkGeneration&&online()){msg('Connexion indisponible. Vérifiez Internet puis réessayez.');$('loginForm').querySelector('button').disabled=true;$('retry-connection').hidden=false}}})();try{await initPromise}finally{initPromise=null;if(g!==networkGeneration&&online())initializeOnline()}}
$('local-login').onsubmit=async e=>{e.preventDefault();if(online()||!$('app').hidden||$('local-unlock').disabled)return;const g=networkGeneration,attempt=++unlockSequence,pass=$('local-pass').value;$('local-pass').value='';$('local-unlock').disabled=true;try{const data=await window.CarnetOffline.readSnapshot(pass);if(g!==networkGeneration||attempt!==unlockSequence||online()||!$('app').hidden)return;if(!Array.isArray(data.rows))throw Error('Copie invalide');const valid=new Set(['planning','hotels','transports','activites','budget','checklist','infos']);items=data.rows.filter(x=>valid.has(x.section)&&typeof x.title==='string').map((x,i)=>({...x,id:x.id||'local-'+i,notes:String(x.notes||'')}));localSession=true;authorized=false;section='home';$('login').hidden=true;$('app').hidden=false;render();msg('Copie du '+new Date(data.date).toLocaleString('fr-FR')+' · lecture seule.')}catch{if(g===networkGeneration&&attempt===unlockSequence)msg('Phrase secrète incorrecte ou copie indisponible.')}finally{if(g===networkGeneration&&attempt===unlockSequence)updateLogin()}};
window.addEventListener('carnet-network',()=>{closeAccount();cancelAutofillLogin();travelProfile=null;travelProfileEpoch++;closeExplorerPlace();disposeExplorerMap();networkGeneration++;epoch++;authorized=false;if($('reminder-center')?.open)$('reminder-center').close();if(!online()){client?.auth.stopAutoRefresh();for(const c of requests)c.abort();requests.clear();window.CarnetOffline?.cancelRates();clearDocUrls();reset();if(!$('app').hidden)render();msg($('app').hidden?'Internet désactivé.':'Internet désactivé · lecture seule.')}else{msg('Retour en ligne · vérification du compte…');window.CarnetOffline?.refreshRates();initializeOnline()}updateLogin()});
document.addEventListener('click',e=>{if(online()&&authorized)return;const a=e.target.closest('a[href]');if(!online()&&a&&/^https?:/i.test(a.href)){e.preventDefault();e.stopImmediatePropagation();msg('Activez Internet pour ouvrir ce lien.');return}const b=e.target.closest('#app button');if(!b)return;if(b.closest('.card-tools,.ui-manage,.payment-panel,.reservation-panel,.atlas-schedule,.timing-panel,.audit-edit')||/^(?:\+|＋|Modifier|Supprimer|Actualiser|✓ Terminer|Rouvrir|Programmer|♥ Retirer|♡ Favori|Déposer|Enregistrer)/.test(b.textContent.trim())){e.preventDefault();e.stopImmediatePropagation();msg(online()?'Vérification du compte en cours.':'Lecture seule hors connexion.')}},true);
function lockOfflineView(){if(!online()){if(!$('app').hidden){client?.auth.stopAutoRefresh();client=null;lock();updateLogin();msg('Carnet hors connexion verrouillé.')}else{unlockSequence++;$('local-pass').value='';updateLogin()}}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearDocUrls();lockOfflineView()}else if(online())recheckMembership()});
window.addEventListener('pagehide',()=>{clearDocUrls();lockOfflineView()});
setInterval(()=>{if(!document.hidden)recheckMembership()},60000);
const retry=button('Réessayer la connexion',async()=>{if(!online())return;retry.disabled=true;try{await initializeOnline()}finally{retry.disabled=false}});retry.id='retry-connection';retry.hidden=true;retry.className='secondary';$('loginForm').after(retry);
updateLogin();$('loginForm').querySelector('button').disabled=true;ensureQuickTheme();ensureReminderCenter();setInterval(tickReminders,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tickReminders()});if(online())initializeOnline();setInterval(()=>{if(!document.hidden&&online()&&authorized&&!$('app').hidden&&section!=='documents'&&$('editor').hidden&&!selectedHotelId&&!document.querySelector('#items details[open]')&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))reload(false)},60000);
