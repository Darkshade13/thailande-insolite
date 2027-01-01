"use strict";
(function(root){
 // MapLibre GL JS 5.6.1 (CSP build). For a different provider also update
 // the host in index.html and MainActivity's WebView request allowlist.
 const STYLE_URL="https://tiles.openfreemap.org/styles/liberty";
 let library;
 function loadRenderer(){
  if(!library)library=new Promise((resolve,reject)=>{
   const script=document.createElement("script");
   script.src="maplibre/maplibre-gl-csp.js";
   script.onload=()=>resolve(root.maplibregl);
   script.onerror=reject;
   document.head.append(script);
  });
  return library;
 }
 function vectorBackground(frame,credit,label,schedule,live){
  const container=document.createElement("div");
  container.className="explorer-vector";
  container.setAttribute("aria-hidden","true");
  frame.prepend(container);
  const sources=document.createElement("span");
  for(const [name,url] of [["OpenFreeMap","https://openfreemap.org/"],["OpenMapTiles","https://openmaptiles.org/"]]){
   const link=document.createElement("a");
   link.href=url;link.textContent=name;link.rel="noreferrer noopener";
   sources.append(link," · ");
  }
  credit.prepend(sources);
  let map,timer,last="",size="",state="new",errors=0;
  function release(){
   clearTimeout(timer);
   if(map){const old=map;map=null;old.remove()}
   container.remove();sources.remove();
  }
  function fallback(){
   if(state==="fallback"||state==="disposed")return;
   state="fallback";release();schedule();
  }
  const removal=new MutationObserver(()=>{
   if(!frame.isConnected){
    removal.disconnect();state="disposed";release();
   }
  });
  removal.observe(document.body,{childList:true,subtree:true});
  async function start(position){
   state="loading";
   label.textContent="Ouverture de la carte…";
   timer=setTimeout(fallback,12000);
   try{
    const gl=await loadRenderer();
    if(state!=="loading"||!live())return;
    gl.setWorkerUrl(new URL("maplibre/maplibre-gl-csp-worker.js",document.baseURI).href);
    map=new gl.Map({
     container,style:STYLE_URL,...position,interactive:false,attributionControl:false,
     trackResize:false,fadeDuration:0,renderWorldCopies:true,
     transformRequest:url=>{
      if(new URL(url).origin!==new URL(STYLE_URL).origin)throw Error("Source de carte non autorisée");
      return {url,credentials:"omit",referrerPolicy:"no-referrer"};
     }
    });
    map.on("load",()=>{
     if(!map)return;
     clearTimeout(timer);state="ready";label.textContent="";schedule();
    });
    map.on("error",event=>{
     if(!map)return;
     if(!event.tile||++errors>=3)fallback();
    });
    map.on("idle",()=>{errors=0});
    map.getCanvas().addEventListener("webglcontextlost",fallback,{once:true});
    schedule();
   }catch{fallback()}
  }
  return (center,z,width,height)=>{
   if(state==="fallback")return false;
   // The existing marker projection uses 256px tiles, MapLibre uses 512px.
   const position={center:[center.longitude,center.latitude],zoom:z-1};
   if(state==="new")start(position);
   if(map){
    const key=[...position.center,z,width,height].join("/");
    if(last!==key){
     last=key;
     try{if(size!==width+"x"+height){map.resize();size=width+"x"+height}
      map.jumpTo(position);
     }catch{fallback()}
    }
   }
   return state!=="fallback";
  };
 }
 function create(host,options){
  const M=root.LabModel,make=(tag,txt)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e},canvas=make("canvas"),ctx=canvas.getContext("2d"),toolbar=make("div"),label=make("small"),credit=make("div"),osm=make("a","© OpenStreetMap contributors"),frame=make("div");frame.className="explorer-map-frame";canvas.className="explorer-map-canvas";canvas.setAttribute("aria-label","Carte des lieux ; les lieux sont aussi accessibles dans la liste");canvas.tabIndex=0;toolbar.className="explorer-map-tools";credit.append(osm);osm.href="https://www.openstreetmap.org/copyright";osm.rel="noreferrer noopener";credit.className="explorer-map-credit";label.className="explorer-map-state";frame.append(canvas,toolbar,credit,label);host.append(frame);
  let center=null,home=null,z=13,places=[],selected=null,width=320,height=340,dpr=1,generation=0,scheduled=false,gesture=null,dragged=false,hit=[],cache=new Map(),pointers=new Map();
  const live=()=>host.isConnected&&options.isCurrent(),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const vector=vectorBackground(frame,credit,label,schedule,live);
  function project(p){const a=M.explorerProject(center,z),b=M.explorerProject(p,z);if(!a||!b)return null;const span=256*2**z;let dx=b.x-a.x;if(dx>span/2)dx-=span;if(dx< -span/2)dx+=span;return {x:width/2+dx,y:height/2+b.y-a.y}}
  function tile(t,load){let entry=cache.get(t.key);if(entry||!load)return entry;entry={state:"loading",img:new Image()};cache.set(t.key,entry);const epoch=generation;entry.img.referrerPolicy="strict-origin-when-cross-origin";entry.img.onload=()=>{entry.state="ready";if(epoch===generation)schedule()};entry.img.onerror=()=>{entry.state="error";if(epoch===generation)schedule()};entry.img.src=t.url;while(cache.size>120){const k=cache.keys().next().value;cache.delete(k)}return entry}
  function draw(load=true){if(!live()||!center||!ctx)return;const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;width=Math.min(1600,Math.max(1,r.width));height=Math.min(1600,Math.max(1,r.height));dpr=Math.min(2,window.devicePixelRatio||1);if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
   if(!vector(center,z,width,height)){ctx.fillStyle="#e9e4dc";ctx.fillRect(0,0,width,height);const tiles=M.explorerVisibleTiles(center,z,width,height);let ready=0,errors=0;for(const t of tiles){const e=tile(t,load);if(e?.state==="ready"){ctx.filter="saturate(0.82) contrast(1.05)";ctx.drawImage(e.img,t.x,t.y,256.5,256.5);ctx.filter="none";ready++}else if(e?.state==="error")errors++}label.textContent=ready===tiles.length&&ready?"":errors?"Fond cartographique partiellement indisponible":"Chargement du fond cartographique…";}
   hit=[];
   for(const p of places){const pt=project(p);if(!pt||pt.x< -15||pt.y< -15||pt.x>width+15||pt.y>height+15)continue;const active=p.id===selected;ctx.save();ctx.shadowColor="#17212670";ctx.shadowBlur=5;ctx.shadowOffsetY=2;ctx.beginPath();ctx.moveTo(pt.x,pt.y+6);ctx.bezierCurveTo(pt.x-20,pt.y-15,pt.x-9,pt.y-25,pt.x,pt.y-25);ctx.bezierCurveTo(pt.x+9,pt.y-25,pt.x+20,pt.y-15,pt.x,pt.y+6);ctx.fillStyle=active?"#792544":"#E7BF7E";ctx.fill();ctx.shadowBlur=0;ctx.lineWidth=2;ctx.strokeStyle=active?"#fff":"#60432A";ctx.stroke();ctx.beginPath();ctx.arc(pt.x,pt.y-14,4,0,Math.PI*2);ctx.fillStyle=active?"#FFF5E9":"#60432A";ctx.fill();ctx.restore();hit.push({x:pt.x,y:pt.y-9,p});if(active){ctx.font="bold 12px system-ui";const text=p.title.slice(0,45),tw=ctx.measureText(text).width,x=clamp(pt.x-tw/2,4,Math.max(4,width-tw-8)),y=clamp(pt.y-16,15,height-5);ctx.lineWidth=4;ctx.strokeStyle="#fff";ctx.strokeText(text,x,y);ctx.fillStyle="#26344a";ctx.fillText(text,x,y)}}}
  function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;draw(pointers.size===0)})}
  function pan(dx,dy){if(!center)return;const p=M.explorerProject(center,z);center=M.explorerUnproject(p.x-dx,p.y-dy,z);schedule()}
  function zoom(delta){if(!center)return;z=clamp(z+delta,2,17);schedule()}
  function point(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
  function distance(){const a=[...pointers.values()];return a.length===2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0}
  canvas.addEventListener("pointerdown",e=>{if(!center||!live()||pointers.size>=2)return;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,point(e));if(pointers.size===1){dragged=false;gesture={start:point(e)}}else{gesture={pinch:distance(),zoom:z};dragged=true}});
  canvas.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),next=point(e);pointers.set(e.pointerId,next);if(pointers.size===2){const d=distance();if(gesture?.pinch>0&&d>0){z=clamp(gesture.zoom+Math.round(Math.log2(d/gesture.pinch)),2,17);schedule()}return}if(gesture?.start&&Math.hypot(next.x-gesture.start.x,next.y-gesture.start.y)>5)dragged=true;if(dragged)pan(next.x-old.x,next.y-old.y)});
  function release(e,cancel=false){if(!pointers.has(e.pointerId))return;const at=point(e);pointers.delete(e.pointerId);if(!pointers.size){if(!cancel&&!dragged){const h=hit.map(h=>({...h,d:Math.hypot(h.x-at.x,h.y-at.y)})).filter(h=>h.d<=17).sort((a,b)=>a.d-b.d)[0];if(h)options.onSelect(h.p)}gesture=null;schedule()}else gesture={start:[...pointers.values()][0]}}
  canvas.addEventListener("pointerup",e=>release(e));canvas.addEventListener("pointercancel",e=>release(e,true));canvas.addEventListener("wheel",e=>{if(!center)return;e.preventDefault();zoom(e.deltaY<0?1:-1)},{passive:false});
  canvas.addEventListener("keydown",e=>{const keys={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]};if(keys[e.key]){e.preventDefault();pan(...keys[e.key])}else if(e.key==="+"||e.key==="-"){e.preventDefault();zoom(e.key==="+"?1:-1)}});
  function btn(t,fn,aria){const b=make("button",t);b.type="button";b.setAttribute("aria-label",aria);b.onclick=fn;toolbar.append(b)}btn("+",()=>zoom(1),"Zoom avant");btn("−",()=>zoom(-1),"Zoom arrière");btn("⌖",()=>{if(home){center={...home};z=13;schedule()}},"Recentrer la destination");
  const observer=new ResizeObserver(()=>{if(live())schedule();else if(!host.isConnected)observer.disconnect()});observer.observe(canvas);
  return {setCenter(p){frame.classList.remove("map-empty");home={latitude:p.latitude,longitude:p.longitude};center={...home};z=13;places=[];selected=null;schedule()},setPlaces(p){places=p.slice();schedule()},select(id){selected=id;schedule()},focus(p){center={latitude:p.latitude,longitude:p.longitude};selected=p.id;z=Math.max(z,14);schedule()},clear(){frame.classList.add("map-empty");generation++;center=null;home=null;places=[];selected=null;pointers.clear();hit=[];cache.clear();if(ctx)ctx.clearRect(0,0,canvas.width,canvas.height);label.textContent=""}}
 }
 root.LabExplorerMap={create};
})(globalThis);
