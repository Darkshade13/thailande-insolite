// Evasion V16.3 - public atlas only; no private data sent to tile provider.
const provinces={khao:['Nakhon Ratchasima','Saraburi','Prachin Buri','Nakhon Nayok'],ayutthaya:['Ayutthaya'],mae:['Chiang Mai'],chiang:['Chiang Mai'],lanta:['Krabi','Trang'],bangkok:['Bangkok','Samut Prakan','Nonthaburi']};
const palette={'Temple / sanctuaire':['#b58645','T'],'Culture / curiosité':['#965d8e','C'],'Nature / paysage':['#397c68','N'],'Cascade / source':['#307da6','E'],'Point de vue':['#c57547','V'],'Grotte':['#70638b','G'],'Île / plage':['#168b9b','M'],'Café insolite':['#9e654f','K'],'Nature / jardin':['#61834d','J']};
export const validGPS=p=>Array.isArray(p?.gps)&&p.gps.length===2&&p.gps.every(Number.isFinite)&&Math.abs(p.gps[0])<=90&&Math.abs(p.gps[1])<=180;
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function filterMapPlaces(places,{scope='',query='',category=''}={}){return places.filter(p=>(!scope||!provinces[scope]||provinces[scope].includes(p.province))&&(!category||p.cat===category)&&norm([p.name,p.loc,p.province,p.cat,p.desc].join(' ')).includes(norm(query)))}
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
function button(txt,fn){const n=el('button',txt);n.type='button';n.onclick=fn;return n}
let libraryPromise;
function library(){if(globalThis.ol?.Map)return Promise.resolve(globalThis.ol);if(!libraryPromise)libraryPromise=new Promise((resolve,reject)=>{
 const css=el('link');css.rel='stylesheet';css.href=new URL('./vendor/openlayers/ol.css',import.meta.url).href;document.head.append(css);
 const script=el('script');script.src=new URL('./vendor/openlayers/ol.js',import.meta.url).href;script.async=true;let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);if(globalThis.ol?.Map)resolve(globalThis.ol);else{script.remove();css.remove();reject(new Error('OpenLayers indisponible'))}};script.onload=finish;script.onerror=finish;const timer=setTimeout(finish,10000);document.head.append(script)
 }).catch(e=>{libraryPromise=null;throw e});return libraryPromise}
export async function createExplorerMap(target,{places,scope='',openPlace,isCurrent,filters={query:'',category:''}}){
 const ol=await library();if(!isCurrent()||!target.isConnected)return null;
 target.replaceChildren();let disposed=false;
 const controls=el('div');controls.className='ev163-filters';
 const input=el('input');input.type='search';input.placeholder='Rechercher un lieu…';input.setAttribute('aria-label','Rechercher un lieu sur la carte');input.value=filters.query||'';
 const select=el('select');select.setAttribute('aria-label','Catégorie de lieux');const all=el('option','Toutes les catégories');all.value='';select.append(all);
 for(const cat of [...new Set(places.map(p=>p.cat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'))){const o=el('option',cat);o.value=cat;select.append(o)}select.value=filters.category||'';
 controls.append(input,select);target.append(controls);
 const toolbar=el('div');toolbar.className='ev163-map-toolbar';const status=el('span');status.setAttribute('aria-live','polite');const reset=button('Recentrer',()=>fit());reset.className='ev163-map-reset';toolbar.append(status,reset);target.append(toolbar);
 const viewport=el('div');viewport.className='ev163-map';viewport.tabIndex=0;viewport.setAttribute('aria-label','Carte interactive de Thaïlande. Utilisez deux doigts ou les commandes de zoom.');target.append(viewport);
 const tileStatus=el('p');tileStatus.className='ev163-tile-status';tileStatus.hidden=true;target.append(tileStatus);
 const results=el('div');results.className='ev163-map-results';target.append(results);
 const source=new ol.source.Vector({wrapX:false});const clusters=new ol.source.Cluster({distance:38,minDistance:13,source});
 const styleCache=new Map();const style=feature=>{
  const group=feature.get('features')||[];const count=group.length;const p=group[0]?.get('place');const entry=palette[p?.cat]||['#476f7a','•'];const label=count>1?String(count):entry[1],color=count>1?'#276c70':entry[0];const key=color+':'+label;
  if(!styleCache.has(key))styleCache.set(key,new ol.style.Style({image:new ol.style.Circle({radius:count>1?18:13,fill:new ol.style.Fill({color}),stroke:new ol.style.Stroke({color:'#fffaf0',width:2.5})}),text:new ol.style.Text({text:label,font:'bold 12px system-ui',fill:new ol.style.Fill({color:'#ffffff'}),stroke:new ol.style.Stroke({color:'#172d32',width:.75})})}));return styleCache.get(key)
 };
 const pins=new ol.layer.Vector({source:clusters,style});const tiles=new ol.source.OSM({wrapX:false,maxZoom:19});
 const tileLayer=new ol.layer.Tile({source:tiles});const view=new ol.View({center:ol.proj.fromLonLat([101,13.5]),zoom:5,minZoom:4,maxZoom:19});
 const map=new ol.Map({target:viewport,layers:[tileLayer,pins],view,controls:[new ol.control.Zoom(),new ol.control.Attribution({collapsible:false})]});
 let filtered=[],selectedGroup=null,limit=12,filterTimer;
 function current(){return !disposed&&isCurrent()&&target.isConnected}
 function drawList(rows=filtered){if(!current())return;results.replaceChildren();const heading=el('div');heading.className='ev163-results-head';heading.append(el('strong',selectedGroup?'Lieux de ce groupe':rows.length+' lieux correspondant aux filtres'));if(selectedGroup)heading.append(button('Tous les résultats',()=>{selectedGroup=null;limit=12;drawList()}));results.append(heading);
  const list=el('div');list.className='ev163-place-list';for(const p of rows.slice(0,limit)){const b=button('',()=>{if(current())openPlace(p)});b.className='ev163-place-row';const icon=el('span',(palette[p.cat]||['#476f7a','•'])[1]);icon.className='ev163-place-icon';icon.style.backgroundColor=(palette[p.cat]||['#476f7a'])[0];const copy=el('span');copy.append(el('strong',p.name),el('small',[p.province,p.cat,validGPS(p)?'':'GPS à confirmer'].filter(Boolean).join(' · ')));b.append(icon,copy,el('span','›'));list.append(b)}results.append(list);
  if(!rows.length)results.append(el('p','Aucun lieu correspondant. Modifiez la recherche ou la catégorie.'));
  if(rows.length>limit){const more=button('Afficher davantage',()=>{limit+=12;drawList(rows)});more.className='ev163-more';results.append(more)}
 }
 function fit(){if(!current())return;map.updateSize();const size=map.getSize();if(!size||!size.every(v=>v>0))return;const features=source.getFeatures();if(!features.length){view.setCenter(ol.proj.fromLonLat([101,13.5]));view.setZoom(5);return}view.fit(source.getExtent(),{size,padding:[42,42,42,42],maxZoom:12,duration:200})}
 function draw(refit=true){if(!current())return;filters.query=input.value;filters.category=select.value;filtered=filterMapPlaces(places,{scope,query:input.value,category:select.value});selectedGroup=null;limit=12;source.clear(true);const features=filtered.filter(validGPS).map(p=>new ol.Feature({geometry:new ol.geom.Point(ol.proj.fromLonLat([p.gps[1],p.gps[0]])),place:p}));source.addFeatures(features);status.textContent=features.length+' repères · '+(filtered.length-features.length)+' sans GPS précis';drawList();if(refit)fit()}
 input.oninput=()=>{clearTimeout(filterTimer);filterTimer=setTimeout(()=>draw(),160)};select.onchange=()=>draw();
 tiles.on('tileloaderror',()=>{if(current()){tileStatus.hidden=false;tileStatus.textContent='Fond routier momentanément indisponible. Les repères et les fiches restent accessibles.'}});tiles.on('tileloadend',()=>{if(current())tileStatus.hidden=true});
 map.on('singleclick',event=>{if(!current())return;const feature=map.forEachFeatureAtPixel(event.pixel,f=>f,{layerFilter:l=>l===pins,hitTolerance:6});const group=feature?.get('features')||[];if(!group.length)return;
 if(group.length===1){openPlace(group[0].get('place'));return}
 selectedGroup=group.map(f=>f.get('place'));limit=12;drawList(selectedGroup);
 const extent=ol.extent.createEmpty();for(const f of group)ol.extent.extend(extent,f.getGeometry().getExtent());const zoom=view.getZoom()||5;
 if(zoom<17&&(extent[0]!==extent[2]||extent[1]!==extent[3]))view.fit(extent,{size:map.getSize(),padding:[45,45,45,45],maxZoom:Math.min(17,zoom+3),duration:220})
 });
 const observer=new ResizeObserver(()=>{if(current())map.updateSize()});observer.observe(viewport);draw();requestAnimationFrame(()=>{if(current()){map.updateSize();fit()}});
 return {resize:()=>{if(current())map.updateSize()},dispose:()=>{if(disposed)return;disposed=true;clearTimeout(filterTimer);observer.disconnect();clusters.setSource(null);map.setTarget(undefined);map.dispose()}}
}
