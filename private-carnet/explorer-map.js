// Evasion V16.5 - public atlas only; no private data sent to tile provider.
const provinces={khao:['Nakhon Ratchasima','Saraburi','Prachin Buri','Nakhon Nayok'],ayutthaya:['Ayutthaya'],mae:['Chiang Mai'],chiang:['Chiang Mai'],lanta:['Krabi','Trang'],bangkok:['Bangkok','Samut Prakan','Nonthaburi']};
const palette={'Temple / sanctuaire':['#b58645','T'],'Culture / curiosité':['#965d8e','C'],'Nature / paysage':['#397c68','N'],'Cascade / source':['#307da6','E'],'Point de vue':['#c57547','V'],'Grotte':['#70638b','G'],'Île / plage':['#168b9b','M'],'Café insolite':['#9e654f','K'],'Nature / jardin':['#61834d','J']};
export function explorerMapPalette(dark){return dark?{water:'#214E69',green:'#607958',urban:'#C1AC96',land:'#B3A58D',building:'#9A8574',river:'#397A9D',boundary:'#766B5F',edge:'#8C7B67',major:'#F9E4B0',medium:'#E5D6B8',road:'#D6C7AE',ferry:'#B5D9E7',pier:'#C9B89F',pierArea:'#B4A28D',text:'#302A25',waterText:'#E2F0F6',halo:'#E8DCC5',waterHalo:'#214E69'}:{water:'#B6D3E5',green:'#BFD8B6',urban:'#E9DCD1',land:'#F5EBDD',building:'#D5C4B8',river:'#75B6CA',boundary:'#B7AFAB',edge:'#C8B6A1',major:'#EEC68E',medium:'#FFF0D0',road:'#FFFEF8',ferry:'#5496AF',pier:'#B5A99A',pierArea:'#E6DCCB',text:'#3B424B',waterText:'#285F78',halo:'#FFFDF5'}}
export const validGPS=p=>Array.isArray(p?.gps)&&p.gps.length===2&&p.gps.every(Number.isFinite)&&Math.abs(p.gps[0])<=90&&Math.abs(p.gps[1])<=180;
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function filterMapPlaces(places,{scope='',query='',category=''}={}){return places.filter(p=>(!scope||!provinces[scope]||provinces[scope].includes(p.province))&&(!category||p.cat===category)&&norm([p.name,p.loc,p.province,p.cat,p.desc].join(' ')).includes(norm(query)))}
export function readableName(properties){
 const names=[properties.name_fr,properties.name_en,properties['name_th-Latn'],properties.name_int,properties.name];
 return names.find(v=>typeof v==='string'&&v.trim()&&/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(v)&&!/[\u0e00-\u0e7f]/.test(v))||'';
}
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
function button(txt,fn){const n=el('button',txt);n.type='button';n.onclick=fn;return n}
let libraryPromise;
function library(){if(globalThis.ol?.Map)return Promise.resolve(globalThis.ol);if(!libraryPromise)libraryPromise=new Promise((resolve,reject)=>{
 const css=el('link');css.rel='stylesheet';css.href=new URL('./vendor/openlayers/ol.css',import.meta.url).href;document.head.append(css);
 const script=el('script');script.src=new URL('./vendor/openlayers/ol.js',import.meta.url).href;script.async=true;let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);if(globalThis.ol?.Map)resolve(globalThis.ol);else{script.remove();css.remove();reject(new Error('OpenLayers indisponible'))}};script.onload=finish;script.onerror=finish;const timer=setTimeout(finish,10000);document.head.append(script)
 }).catch(e=>{libraryPromise=null;throw e});return libraryPromise}
export async function createExplorerMap(target,{places,scope='',openPlace,isCurrent,renderSuggestions,filters={query:'',category:''}}){
 const ol=await library();if(!isCurrent()||!target.isConnected)return null;
 target.replaceChildren();let disposed=false;
 const controls=el('div');controls.className='ev163-filters';
 const input=el('input');input.type='search';input.placeholder='Rechercher un lieu…';input.setAttribute('aria-label','Rechercher un lieu sur la carte');input.value=filters.query||'';
 const select=el('select');select.setAttribute('aria-label','Catégorie de lieux');const all=el('option','Toutes les catégories');all.value='';select.append(all);
 for(const cat of [...new Set(places.map(p=>p.cat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'))){const o=el('option',cat);o.value=cat;select.append(o)}select.value=filters.category||'';
 controls.append(input,select);target.append(controls);
 const toolbar=el('div');toolbar.className='ev163-map-toolbar';const status=el('span');status.setAttribute('aria-live','polite');const reset=button('Recentrer',()=>fit());reset.className='ev163-map-reset';const mode=button('Noms locaux',()=>switchBasemap());mode.className='ev163-map-mode';mode.setAttribute('aria-pressed','false');toolbar.append(status,mode,reset);target.append(toolbar);
 const viewport=el('div');viewport.className='ev163-map';viewport.tabIndex=0;viewport.style.touchAction='none';viewport.setAttribute('aria-label','Carte interactive de Thaïlande. Glissez avec un doigt et pincez avec deux doigts pour zoomer.');target.append(viewport);
 const tileStatus=el('p');tileStatus.className='ev163-tile-status';tileStatus.hidden=true;target.append(tileStatus);
 const legend=el('div');legend.className='ev1911-map-legend';for(const [kind,label] of [['water','Eau'],['land','Terres'],['green','Nature'],['major','Routes'],['pin','Lieux']]){const item=el('span',label);item.dataset.legend=kind;legend.append(item)}target.append(legend);const ideas=el('div');ideas.className='ev199-map-ideas';target.append(ideas);if(renderSuggestions)renderSuggestions(ideas);
 const results=el('div');results.className='ev163-map-results';target.append(results);
 const source=new ol.source.Vector({wrapX:false});const clusters=new ol.source.Cluster({distance:38,minDistance:13,source});
 const styleCache=new Map();const style=feature=>{
  const group=feature.get('features')||[];const count=group.length;const p=group[0]?.get('place');const entry=palette[p?.cat]||['#476f7a','•'];const label=count>1?String(count):entry[1],color=count>1?'#E7BF7E':entry[0],ink=count>1?'#30251D':'#FFFFFF';const key=color+':'+label+':'+dark;
  if(!styleCache.has(key))styleCache.set(key,new ol.style.Style({image:new ol.style.Circle({radius:count>1?13:10,fill:new ol.style.Fill({color}),stroke:new ol.style.Stroke({color:count>1?'#60432A':(dark?'#F3DEBB':'#FFFDF6'),width:count>1?2:1.5})}),text:new ol.style.Text({text:label,font:'bold 12px system-ui',fill:new ol.style.Fill({color:ink}),stroke:new ol.style.Stroke({color:count>1?'#E7BF7E':'#26333D',width:.45})})}));return styleCache.get(key)
 };
 const pins=new ol.layer.Vector({source:clusters,style,zIndex:10});
 const tiles=new ol.source.OSM({wrapX:false,maxZoom:19});
 const localLayer=new ol.layer.Tile({source:tiles,visible:false,zIndex:0,className:'ev174-local-basemap'});
 // Shortbread MVT carries multilingual names as attributes, unlike the raster map.
 const vectorSource=new ol.source.VectorTile({format:new ol.format.MVT(),url:'https://vector.openstreetmap.org/shortbread_v1/{z}/{x}/{y}.mvt',tileGrid:ol.tilegrid.createXYZ({maxZoom:14,tileSize:256}),wrapX:false,attributions:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
 let dark=document.documentElement.dataset.theme==='dark';
 const mapTheme=()=>explorerMapPalette(dark);
 const fills={},lines={};
 function area(color,order){const k=color+order;return fills[k]??=new ol.style.Style({fill:new ol.style.Fill({color}),zIndex:order})}
 function line(color,width,order,dash){const k=[color,width,order,dash].join(':');return lines[k]??=new ol.style.Style({stroke:new ol.style.Stroke({color,width,lineDash:dash}),zIndex:order})}
 const vectorLabels=new Map();
 function baseStyle(f,resolution){
  const p=mapTheme(),layer=f.get('layer'),kind=f.get('kind')||'',zoom=Math.log2(156543.03392804097/resolution);
  if(layer==='ocean'||layer==='water_polygons')return area(p.water,layer==='ocean'?0:2);
  if(layer==='land'||layer==='sites'){if(/forest|wood|park|grass|meadow|nature_reserve|scrub|orchard|garden/.test(kind))return area(p.green,1);if(/residential|commercial|industrial|retail|hospital|school/.test(kind))return area(p.urban,1);return area(p.land,1)}
  if(layer==='buildings'&&zoom>=14)return area(p.building,3);
  if(layer==='water_lines')return line(p.river,zoom>=12?1.8:1,3);
  if(layer==='boundaries')return line(p.boundary,f.get('admin_level')===2?1:.45,4,[4,4]);
  if(layer==='streets'){
   const major=/motorway|trunk|primary/.test(kind),medium=/secondary|tertiary/.test(kind);
   if(zoom<9&&!major)return;
   if(zoom<11&&!major&&!medium)return;
   const width=major?(zoom>=13?3.5:1.5):medium?(zoom>=13?2.5:1.2):(zoom>=15?2:1);
   return [line(p.edge,width+1,5),line(major?p.major:medium?p.medium:p.road,width,6)]
  }
  if(layer==='street_polygons')return area(p.road,4);
  if(layer==='ferries')return line(p.ferry,1.2,5,[4,4]);
  if(layer==='pier_lines')return line(p.pier,2,5);
  if(layer==='pier_polygons')return area(p.pierArea,3);
  const city=layer==='place_labels'||layer==='boundary_labels',street=layer==='street_labels'||layer==='street_labels_points'||layer==='streets_polygons_labels',water=layer==='water_polygons_labels'||layer==='water_lines_labels';
  if(!city&&!street&&!water)return;
  if(street&&zoom<13||water&&zoom<10)return;
  if(city&&layer==='place_labels'&&zoom<8&&!/capital|city|town/.test(kind))return;
  if(city&&layer==='boundary_labels'&&zoom>10)return;
  const name=readableName(f.getProperties());if(!name)return;
  const size=city?(kind==='capital'||kind==='city'?12:10):11;
  const placement=street&&/LineString/.test(f.getGeometry()?.getType()||'')?'line':'point';
  const key=[dark,name,size,placement,water,city].join('|');
  if(vectorLabels.size>2500)vectorLabels.clear();
  if(!vectorLabels.has(key))vectorLabels.set(key,new ol.style.Style({text:new ol.style.Text({text:name,placement,font:(city?'500 ':'400 ')+size+'px system-ui,sans-serif',overflow:false,fill:new ol.style.Fill({color:water?p.waterText:p.text}),stroke:new ol.style.Stroke({color:water?(p.waterHalo||p.halo):p.halo,width:2})}),zIndex:city?9:8}));
  return vectorLabels.get(key)
 }
 const vectorLayer=new ol.layer.VectorTile({source:vectorSource,style:baseStyle,declutter:true,renderMode:'hybrid',zIndex:1});
 let localMode=filters.localMode===true;
 function switchBasemap(){localMode=!localMode;filters.localMode=localMode;applyBasemap()}
 function applyBasemap(){vectorLayer.setVisible(!localMode);localLayer.setVisible(localMode);mode.textContent=localMode?'Noms lisibles':'Noms locaux';mode.setAttribute('aria-pressed',String(localMode));tileStatus.hidden=true}
 const view=new ol.View({center:ol.proj.fromLonLat([101,13.5]),zoom:5,minZoom:4,maxZoom:19});
 const map=new ol.Map({target:viewport,layers:[localLayer,vectorLayer,pins],view,controls:[new ol.control.Zoom(),new ol.control.Attribution({collapsible:false})]});
 // Explicitly accept touch pointer-down on Android WebView even if its button code is not 0.
 const interactions=map.getInteractions(),oldPan=interactions.getArray().find(i=>i instanceof ol.interaction.DragPan);
 const pan=new ol.interaction.DragPan({condition:e=>{const p=e.originalEvent;return p?.pointerType==='touch'||(p?.button===0&&!p.altKey&&!p.ctrlKey&&!p.metaKey&&!p.shiftKey)}});
 if(oldPan){const i=interactions.getArray().indexOf(oldPan);interactions.setAt(i,pan)}else interactions.push(pan);
 applyBasemap();
 let filtered=[],selectedGroup=null,limit=12,filterTimer;
 function current(){return !disposed&&isCurrent()&&target.isConnected}
 function drawList(rows=filtered){if(!current())return;results.replaceChildren();const heading=el('div');heading.className='ev163-results-head';heading.append(el('strong',selectedGroup?'Lieux de ce groupe':'Tous les lieux · '+rows.length+' résultats'));if(selectedGroup)heading.append(button('Tous les résultats',()=>{selectedGroup=null;limit=12;drawList()}));results.append(heading);
  const list=el('div');list.className='ev163-place-list';for(const p of rows.slice(0,limit)){const b=button('',()=>{if(current())openPlace(p)});b.className='ev163-place-row';const icon=el('span',(palette[p.cat]||['#476f7a','•'])[1]);icon.className='ev163-place-icon';icon.style.backgroundColor=(palette[p.cat]||['#476f7a'])[0];const copy=el('span');copy.append(el('strong',p.name),el('small',[p.province,p.cat,validGPS(p)?'':'GPS à confirmer'].filter(Boolean).join(' · ')));b.append(icon,copy,el('span','›'));list.append(b)}results.append(list);
  if(!rows.length)results.append(el('p','Aucun lieu correspondant. Modifiez la recherche ou la catégorie.'));
  if(rows.length>limit){const more=button('Afficher davantage',()=>{limit+=12;drawList(rows)});more.className='ev163-more';results.append(more)}
 }
 function fit(){if(!current())return;map.updateSize();const size=map.getSize();if(!size||!size.every(v=>v>0))return;const features=source.getFeatures();if(!features.length){view.setCenter(ol.proj.fromLonLat([101,13.5]));view.setZoom(5);return}view.fit(source.getExtent(),{size,padding:[42,42,42,42],maxZoom:12,duration:200})}
 function draw(refit=true){if(!current())return;filters.query=input.value;filters.category=select.value;filtered=filterMapPlaces(places,{scope,query:input.value,category:select.value});selectedGroup=null;limit=12;source.clear(true);const features=filtered.filter(validGPS).map(p=>new ol.Feature({geometry:new ol.geom.Point(ol.proj.fromLonLat([p.gps[1],p.gps[0]])),place:p}));source.addFeatures(features);status.textContent=features.length+' lieux sur la carte';drawList();if(refit)fit()}
 input.oninput=()=>{clearTimeout(filterTimer);filterTimer=setTimeout(()=>draw(),160)};select.onchange=()=>draw();
 for(const [src,isLocal] of [[tiles,true],[vectorSource,false]]){
  src.on('tileloaderror',()=>{if(current()&&localMode===isLocal){tileStatus.hidden=false;tileStatus.textContent=isLocal?'Fond routier momentanément indisponible. Les repères restent accessibles.':'Fond lisible momentanément indisponible. Essayez « Noms locaux » ; les repères restent accessibles.'}});
  src.on('tileloadend',()=>{if(current()&&localMode===isLocal)tileStatus.hidden=true})
 }
 map.on('singleclick',event=>{if(!current())return;const feature=map.forEachFeatureAtPixel(event.pixel,f=>f,{layerFilter:l=>l===pins,hitTolerance:6});const group=feature?.get('features')||[];if(!group.length)return;
 if(group.length===1){openPlace(group[0].get('place'));return}
 selectedGroup=group.map(f=>f.get('place'));limit=12;drawList(selectedGroup);
 const extent=ol.extent.createEmpty();for(const f of group)ol.extent.extend(extent,f.getGeometry().getExtent());const zoom=view.getZoom()||5;
 if(zoom<17&&(extent[0]!==extent[2]||extent[1]!==extent[3]))view.fit(extent,{size:map.getSize(),padding:[45,45,45,45],maxZoom:Math.min(17,zoom+3),duration:220})
 });
 const updateTheme=()=>{dark=document.documentElement.dataset.theme==='dark';viewport.dataset.mapTheme=dark?'dark':'light';viewport.style.backgroundColor=mapTheme().land;vectorLabels.clear();styleCache.clear();pins.changed();vectorLayer.changed();map.render()};const themeObserver=new MutationObserver(updateTheme);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});updateTheme();
 const observer=new ResizeObserver(()=>{if(current())map.updateSize()});observer.observe(viewport);draw();requestAnimationFrame(()=>{if(current()){map.updateSize();fit()}});
 return {getViewState:()=>({center:view.getCenter()?.slice(),zoom:view.getZoom(),rotation:view.getRotation()}),resize:()=>{if(current())map.updateSize()},dispose:()=>{if(disposed)return;disposed=true;clearTimeout(filterTimer);observer.disconnect();themeObserver.disconnect();clusters.setSource(null);map.setTarget(undefined);map.dispose()}}
}
