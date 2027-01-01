// Authenticated, public destination metadata and licensed real photographs. No generic image search.
const origin="https://appassets.androidplatform.net";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const ua="EvasionLab/21.0 (https://github.com/Darkshade13/thailande-insolite; public destination guides)";
const norms=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const safeText=(x:unknown,max:number)=>typeof x==="string"?x.replace(/<[^>]*>/g,"").replace(/[\u0000-\u001f]/g," ").replace(/\s+/g," ").trim().slice(0,max):"";
const dist=(a:number,b:number,c:number,d:number)=>{const r=Math.PI/180,h=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)))};
const cache=new Map<string,{at:number,value:any}>(),last=new Map<string,number>(),inflight=new Map<string,Promise<any>>();
async function api(host:string,params:Record<string,string>){
 if(!["fr.wikipedia.org","commons.wikimedia.org","www.wikidata.org"].includes(host))throw Error("host");
 const url=new URL("https://"+host+"/w/api.php");url.search=new URLSearchParams({format:"json",formatversion:"2",...params}).toString();
 const r=await fetch(url,{headers:{"User-Agent":ua,"Accept":"application/json"},signal:AbortSignal.timeout(6000),redirect:"error"});
 if(!r.ok){console.warn("destination-source-http",host,r.status);throw Error("source")}const data=await r.json();if(data?.error){console.warn("destination-source-api",host,String(data.error.code||"unknown").slice(0,60));throw Error("source")}return data
}
// Commons can add attribution/analytics parameters. Fetch only the validated, query-free asset URL.
function safePhotoUrl(value:string){
 try{
  const u=new URL(value);
  if(u.protocol!=="https:"||!["upload.wikimedia.org","thumb.wikimedia.org"].includes(u.hostname)||u.port||u.username||u.password||u.hash||!u.pathname.startsWith("/wikipedia/commons/"))return null;
  if([...u.searchParams.keys()].some(k=>!["utm_source","utm_campaign","utm_content"].includes(k)))return null;
  u.search="";
  return u;
 }catch{return null}
}
async function photoFetch(value:string){let u=safePhotoUrl(value);for(let n=0;u&&n<3;n++){const r=await fetch(u,{headers:{"User-Agent":ua,"Accept":"image/jpeg"},signal:AbortSignal.timeout(5000),redirect:"manual"});if(r.status>=300&&r.status<400){const next=r.headers.get("location");await r.body?.cancel();u=next?safePhotoUrl(new URL(next,u).href):null;continue}return r}return null}
async function photograph(file:string,width="960"){
 if(!/\.(jpe?g)$/i.test(file)||/\b(flag|coat of arms|map|logo|carte|drapeau|blason)\b/i.test(file))return null;
 const data=await api("commons.wikimedia.org",{action:"query",titles:"File:"+file,prop:"imageinfo",iiprop:"url|mime|extmetadata|size",iiurlwidth:width,iiextmetadatafilter:"Artist|LicenseShortName|LicenseUrl|Categories"});
 const page=data.query?.pages?.[0],info=page?.imageinfo?.[0];if(!info||info.mime!=="image/jpeg")return null;
 const license=safeText(info.extmetadata?.LicenseShortName?.value,80),author=safeText(info.extmetadata?.Artist?.value,220),licenseUrl=String(info.extmetadata?.LicenseUrl?.value||"");
 if(!author||!/^CC (BY|BY-SA) [234]\.0$/.test(license)&&license!=="CC0"&&license!=="Public domain"){console.warn("destination-photo-license-rejected");return null}
 if(license!=="Public domain"&&!/^https?:\/\/creativecommons\.org\/(licenses\/(by|by-sa)\/[234]\.0\/?|publicdomain\/(zero|mark)\/1\.0\/?)$/.test(licenseUrl))return null;
 const url=safePhotoUrl(info.thumburl||"")||safePhotoUrl(info.url||"");if(!url){console.warn("destination-photo-url-rejected");return null}
 const r=await photoFetch(url.href);if(!r?.ok||!r.headers.get("content-type")?.startsWith("image/jpeg")){console.warn("destination-photo-http",r?.status||0);return null}
 const reader=r.body?.getReader();if(!reader)return null;const chunks:Uint8Array[]=[];let size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;if(value){size+=value.length;if(size>900000){await reader.cancel();return null}chunks.push(value)}}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(size);let offset=0;for(const x of chunks){bytes.set(x,offset);offset+=x.length}if(size<100||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)return null;
 let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return {qualityMark:/\b(?:Quality images|Featured pictures)\b/i.test(String(info.extmetadata?.Categories?.value||"")),width:Number(info.thumbwidth||info.width)||0,height:Number(info.thumbheight||info.height)||0,name:safeText(page.title?.replace(/^File:/,""),240),author,license,licenseUrl:licenseUrl||"https://creativecommons.org/publicdomain/mark/1.0/",file:"https://commons.wikimedia.org/wiki/"+encodeURIComponent(page.title.replace(/ /g,"_")),data:"data:image/jpeg;base64,"+btoa(binary)}
}
// Cover suitability uses conservative metadata heuristics; not a visual classifier.
function scenicCoverScore(p:any){if(!p)return -1;const title=norms(String(p.name||"")),w=Number(p.width)||0,h=Number(p.height)||0,ratio=h?w/h:0;if(/\b(fishing nets?|fish traps?|lobster pots?|filets?|casiers?|nasses?|fishing gear|close up|detail|portrait|selfie|flag|logo|map|collage|satellite|aerial map|airport|station|train|bus|food|restaurant|shop|interior|museum object|statue detail|street sign|fishing equipment|peche|redes de pesca|nasas)\b/.test(title))return -1;if(w<640||h<360||ratio<1.2||ratio>3)return -1;const scenic=/\b(panorama|panoramic|skyline|cityscape|view|vista|vue|panoramique|landscape|paysage|bay|baie|beach|plage|coast|coastline|old town|historic center|historic centre|cathedral|duomo|mountain|lake|waterfall|castle|palace|bridge|temple|sunset|sunrise|atardecer|coucher du soleil)\b/.test(title);return (scenic?18:0)+(p.qualityMark?8:0)+(w>=900?5:3)+(ratio>=1.35&&ratio<=2.4?5:2)}
async function wikimediaLookup(name:string,kind:string,code:string,lat:number,lon:number){
 const params={action:"query",prop:"extracts|pageimages|coordinates|pageprops",titles:name,redirects:"1",exintro:"1",explaintext:"1",exchars:"650",piprop:"name",pilicense:"free",coprimary:"primary",ppprop:"wikibase_item|disambiguation"};
 let page=(await api("fr.wikipedia.org",params)).query?.pages?.[0];
 function cityMatch(p:any){const point=p?.coordinates?.[0];return p&&!p.missing&&!Object.hasOwn(p.pageprops||{},"disambiguation")&&point&&typeof point.lat==="number"&&typeof point.lon==="number"&&dist(lat,lon,point.lat,point.lon)<25}
 if(kind==="city"&&!cityMatch(page)){const g=await api("fr.wikipedia.org",{...params,titles:"",generator:"geosearch",ggscoord:lat+"|"+lon,ggsradius:"10000",ggslimit:"12"});const matches=(g.query?.pages||[]).filter((p:any)=>cityMatch(p)&&norms(p.title.replace(/\s*\(.*\)$/,""))===norms(name));if(matches.length!==1)return {status:"unavailable"};page=matches[0]}
 if(!page||page.missing||Object.hasOwn(page.pageprops||{},"disambiguation"))return {status:"unavailable"};
 const q=page.pageprops?.wikibase_item;
 if(kind==="country"&&(typeof q!=="string"||!/^Q[0-9]+$/.test(q)))return {status:"unavailable"};
 const entity=typeof q==="string"&&/^Q[0-9]+$/.test(q)
  ?api("www.wikidata.org",{action:"wbgetentities",ids:q,props:"claims|labels",languages:"en|fr|pt|es|de|it|nl|ar|no"}).then(x=>x.entities?.[q]||null).catch(()=>null)
  :Promise.resolve(null);
 if(kind==="country"){
  const wd=await entity;
  const codes=(wd?.claims?.P297||[]).map((x:any)=>x.mainsnak?.datavalue?.value);
  if(!codes.includes(code))return {status:"unavailable"};
 }
 const title=safeText(page.title,160),intro=safeText(page.extract,650),source="https://fr.wikipedia.org/wiki/"+encodeURIComponent(page.title.replace(/ /g,"_"));if(!title||!intro)return {status:"unavailable"};
 const isPhoto=(file:string)=>/\.jpe?g$/i.test(file)&&!/\b(flag|coat of arms|map|logo|carte|drapeau|blason|signature|portrait|collage)\b/i.test(file);
 const primary=typeof page.pageimage==="string"&&isPhoto(page.pageimage)?page.pageimage:null;
 // Only filenames attached to the verified article; require location match on fallbacks.
 const alternatives=(async()=>{
  try{
   const [images,wd]=await Promise.all([api("fr.wikipedia.org",{action:"query",titles:page.title,prop:"images",imlimit:"50",redirects:"1"}),entity]);
   const names=[norms(page.title.replace(/\s*\(.*\)$/,"")),...Object.values(wd?.labels||{}).map((label:any)=>norms(String(label?.value||"")))].filter(x=>x.length>=3);
   const p18=(wd?.claims?.P18||[]).map((x:any)=>x.mainsnak?.datavalue?.value).filter((x:any)=>typeof x==="string"&&isPhoto(x)).slice(0,3);
   const candidates=(images.query?.pages?.[0]?.images||[])
    .map((x:any)=>String(x.title||"").replace(/^(File|Fichier):/i,""))
    .filter((x:string)=>x!==primary&&isPhoto(x)&&!/(airport|aeroport|aeroporto|earthquake|tremblement)/i.test(x)&&names.some(n=>(" "+norms(x)+" ").includes(" "+n+" ")));
   return [...new Set<string>([...p18,...candidates])].filter(x=>x!==primary).sort((a,b)=>scenicCoverScore({name:b,width:960,height:540})-scenicCoverScore({name:a,width:960,height:540})).slice(0,8);
  }catch{return []}
 })();
 const first=primary?await photograph(primary,"960").catch(()=>null):null;
 const scenicScore=scenicCoverScore;
 let photo=first&&scenicScore(first)>=0?first:null;
 // Compare the verified article's scenic alternatives even if its lead photograph is high resolution.
 if(!photo||scenicScore(photo)<28){
  const files=await alternatives;
  const ranked=files.slice().sort((a,b)=>scenicCoverScore({name:b,width:960,height:540})-scenicCoverScore({name:a,width:960,height:540}));
  const found=await Promise.all(ranked.filter(file=>scenicCoverScore({name:file,width:960,height:540})>=0).slice(0,4).map(file=>photograph(file,"960").catch(()=>null)));
  photo=[photo,...found].filter(p=>p&&scenicScore(p)>=0).sort((a,b)=>scenicScore(b)-scenicScore(a))[0]||null;
 }
 // Weak city covers should fall through to the independent source rather than reuse an arbitrary detail.
 if(kind==="city"&&photo&&scenicScore(photo)<18)photo=null;
 console.info("destination-brief-result",photo?"photo-ok":"photo-unavailable");
 return {status:"ok",title,intro,source,sourceLicense:"CC BY-SA",photo,observedAt:new Date().toISOString()}
}

 // Independent, openly licensed Flickr photographs indexed by Openverse.
 // Textual place identity is mandatory; no claim of GPS verification.
 const words=(s:string)=>s.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
 const phrase=(text:string,term:string)=>Boolean(term&&(" "+words(text)+" ").includes(" "+words(term)+" "));
 function flickrAsset(value:string){
  try{const u=new URL(value);if(u.protocol!=="https:"||!(/^(live|farm[0-9]+)\.staticflickr\.com$/.test(u.hostname))||u.port||u.username||u.password||u.search||u.hash)return null;
   const m=u.pathname.match(/^\/[0-9]+\/([0-9]+)_([a-f0-9]+)(?:_[a-z0-9]+)?\.jpg$/i);if(!m)return null;
   if(/_o\.jpg$/i.test(u.pathname))return null;
   const original=new URL(value);const parts=original.pathname.split("/");parts[parts.length-1]=m[1]+"_"+m[2]+"_z.jpg";original.pathname=parts.join("/");
   return {url:original,id:m[1]};
  }catch{return null}
 }
 function openverseCandidate(item:any,name:string,code:string){
  if(item?.source!=="flickr"||item.mature!==false||item.category&&item.category!=="photograph")return null;
  const title=safeText(item.title,240),author=safeText(item.creator,220);
  if(!title||!author||!phrase(title,name)||/\b(flag|map|logo|portrait|selfie|airport|drapeau|carte|aeroport|poster|illustration|collage)\b/.test(words(title)))return null;
  const countries=[...new Set(["en","fr"].map(locale=>{try{return new Intl.DisplayNames([locale],{type:"region",fallback:"none"}).of(code)||""}catch{return ""}}))].filter(Boolean);
  const tags=Array.isArray(item.tags)?item.tags.map((t:any)=>words(String(t?.name||""))):[];
  // A correct city name is not enough: reject people/product/event subjects and require a scenic cue.
  const nonScenic=/\b(waitress|waiter|bartender|person|people|woman|women|man|men|child|children|portrait|selfie|model|fashion|wedding|concert|festival|food|meal|drink|beer|coffee|restaurant|shop|product|car|bus|train|serveuse|serveur|femme|homme|enfant|mariage|nourriture|voiture|autoportrait)\b/;
  const scenic=/\b(cityscape|skyline|panorama|panoramic|view|old town|historic center|historic centre|town square|street|architecture|building|bridge|mosque|church|cathedral|temple|castle|palace|fortress|monument|river|waterfall|mountain|landscape|coast|beach|harbour|harbor|park|garden|city center|city centre|landmark|downtown|scenery|vue|paysage|panoramique|vieille ville|centre historique|place|rue|pont|mosquee|eglise|cathedrale|chateau|palais|forteresse|riviere|montagne|plage|jardin|monumento|paisaje|panoramica|ciudad vieja|stadtansicht|altstadt|landschaft|stari most)\b/;
  if(scenicCoverScore({name:title,width:960,height:540})<0||nonScenic.test(words(title))||!scenic.test([words(title),...tags].join(" ")))return null;
  const countryWords=(s:string)=>words(s).replace(/\b(and|et)\b/g," ").replace(/\s+/g," ").trim();if(!countries.some(c=>(" "+countryWords(title)+" ").includes(" "+countryWords(c)+" ")||tags.some(t=>countryWords(t)===countryWords(c))))return null;
  const asset=flickrAsset(String(item.url||""));if(!asset)return null;
  let landing:URL;try{landing=new URL(item.foreign_landing_url)}catch{return null}
  if(landing.protocol!=="https:"||!["www.flickr.com","flickr.com"].includes(landing.hostname)||landing.port||landing.username||landing.password||landing.search||landing.hash||!new RegExp("^/photos/[a-zA-Z0-9_@.-]+/"+asset.id+"/?$").test(landing.pathname))return null;
  const ver=String(item.license_version||""),kind=String(item.license||"");let license="",licenseUrl="";
  if(["by","by-sa"].includes(kind)&&/^[234]\.0$/.test(ver)){license="CC "+kind.toUpperCase()+" "+ver;licenseUrl="https://creativecommons.org/licenses/"+kind+"/"+ver+"/"}
  else if(kind==="cc0"&&ver==="1.0"){license="CC0";licenseUrl="https://creativecommons.org/publicdomain/zero/1.0/"}
  else if(kind==="pdm"&&ver==="1.0"){license="Public domain";licenseUrl="https://creativecommons.org/publicdomain/mark/1.0/"}
  else return null;
  if(String(item.license_url||"").replace(/^http:/,"https:").replace(/\/?$/,"/")!==licenseUrl)return null;
  return {name:title,author,license,licenseUrl,file:landing.href,provider:"openverse",verification:"city-country-metadata",asset:asset.url.href};
 }
 async function independentPhoto(name:string,code:string){
  const u=new URL("https://api.openverse.org/v1/images/");
  const country=new Intl.DisplayNames(["en"],{type:"region",fallback:"none"}).of(code);if(!country)return null;
  u.search=new URLSearchParams({q:name+" "+country.replace(/&/g,"and"),source:"flickr",license:"by,by-sa,cc0,pdm",page_size:"20",mature:"false"}).toString();
  const response=await fetch(u,{headers:{"User-Agent":ua,"Accept":"application/json"},redirect:"error",signal:AbortSignal.timeout(4500)});
  if(!response.ok){console.warn("destination-openverse-http",response.status);return null}
  const items=(await response.json())?.results;
  const candidates=(Array.isArray(items)?items:[]).map((item:any)=>{const p=openverseCandidate(item,name,code);if(!p)return null;const width=Number(item.width)||0,height=Number(item.height)||0;return {...p,quality:(width>=1000?4:0)+(height&&width/height>=1.35?5:0)+(/\b(panorama|skyline|cityscape|view|old town|historic center)\b/i.test(p.name)?3:0)}}).filter(Boolean).sort((a:any,b:any)=>b.quality-a.quality).slice(0,3);
  const photos=await Promise.all(candidates.map(async (candidate:any)=>{
   try{const {asset,quality,...meta}=candidate;const options={headers:{"User-Agent":ua,"Accept":"image/jpeg"},redirect:"error" as const,signal:AbortSignal.timeout(4500)};let r=await fetch(asset.replace(/_z\.jpg$/,"_b.jpg"),options).catch(()=>null);if(!r?.ok||!r.headers.get("content-type")?.startsWith("image/jpeg")||Number(r.headers.get("content-length"))>900000){await r?.body?.cancel();r=await fetch(asset,{...options,signal:AbortSignal.timeout(4500)})}
    if(!r?.ok||!r.headers.get("content-type")?.startsWith("image/jpeg"))return null;
    const reader=r.body?.getReader();if(!reader)return null;const chunks:Uint8Array[]=[];let size=0;
    try{for(;;){const {done,value}=await reader.read();if(done)break;if(value){size+=value.length;if(size>900000){await reader.cancel();return null}chunks.push(value)}}}finally{reader.releaseLock()}
    const bytes=new Uint8Array(size);let offset=0;for(const x of chunks){bytes.set(x,offset);offset+=x.length}
    if(size<100||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)return null;
    let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return {...meta,data:"data:image/jpeg;base64,"+btoa(binary)}
   }catch{return null}
  }));
  return photos.find(Boolean)||null
 }
 // Geotagged Commons files are independent of article names and language.
 async function geographicPhoto(name:string,lat:number,lon:number){
  const data=await api("commons.wikimedia.org",{action:"query",generator:"geosearch",ggscoord:lat+"|"+lon,ggsradius:"10000",ggsnamespace:"6",ggslimit:"40",prop:"coordinates"});
  const files=(data.query?.pages||[]).filter((page:any)=>{
   const point=page?.coordinates?.[0],file=String(page?.title||"").replace(/^File:/,"");
   return point&&Number.isFinite(point.lat)&&Number.isFinite(point.lon)&&dist(lat,lon,point.lat,point.lon)<(phrase(file,name)?10:3)&&/\.jpe?g$/i.test(file)&&scenicCoverScore({name:file,width:960,height:540})>=18;
  }).map((page:any)=>String(page.title).replace(/^File:/,"")).sort((a:string,b:string)=>scenicCoverScore({name:b,width:960,height:540})-scenicCoverScore({name:a,width:960,height:540})).slice(0,3);
  const photos=await Promise.all(files.map((file:string)=>photograph(file,"960").catch(()=>null)));
  const best=photos.filter(p=>p&&scenicCoverScore(p)>=18).sort((a,b)=>scenicCoverScore(b)-scenicCoverScore(a))[0];return best?{...best,verification:"geographic-nearby"}:null;
 }
 async function lookup(name:string,kind:string,code:string,lat:number,lon:number){
  const primary:any=await wikimediaLookup(name,kind,code,lat,lon).catch(()=>({status:"unavailable"}));
  if(primary?.photo||kind!=="city")return primary;
  const [independent,geographic]=await Promise.all([independentPhoto(name,code).catch(()=>null),geographicPhoto(name,lat,lon).catch(()=>null)]);
  const photo=independent||geographic;
  if(!photo)return primary;
  console.info("destination-brief-result",independent?"openverse-photo-ok":"commons-geographic-photo-ok");
  return primary?.status==="ok"?{...primary,photo}:{status:"photo_only",title:name,photo,observedAt:new Date().toISOString()};
 }

// An exact Wikipedia article identified by geographic discovery; never use city pictures for individual places.
async function placeArticlePhoto(name:string,lat:number,lon:number,language:string,pageId:string){
 const url=new URL("https://"+language+".wikipedia.org/w/api.php");
 url.search=new URLSearchParams({action:"query",pageids:pageId,prop:"coordinates|pageimages|pageprops",piprop:"name",pilicense:"free",format:"json",formatversion:"2"}).toString();
 const r=await fetch(url,{headers:{"User-Agent":ua,"Accept":"application/json"},signal:AbortSignal.timeout(6000),redirect:"error"});
 if(!r.ok)return {status:"unavailable"};
 const p=(await r.json())?.query?.pages?.[0],point=p?.coordinates?.[0];
 if(!p||String(p.pageid)!==pageId||norms(p.title||"")!==norms(name)||Object.hasOwn(p.pageprops||{},"disambiguation")||!point||!Number.isFinite(point.lat)||!Number.isFinite(point.lon)||dist(lat,lon,point.lat,point.lon)>.5||typeof p.pageimage!=="string")return {status:"unavailable"};
 const photo=await photograph(p.pageimage,"640").catch(()=>null);
 return photo?{status:"photo_only",title:name,photo,observedAt:new Date().toISOString()}:{status:"unavailable"};
}

// iOS : accepte aussi l'origine de l'application iOS, sans rien changer pour Android.
const allowIos=(handler:(req:Request)=>Response|Promise<Response>)=>async(req:Request)=>{
 if(req.headers.get("Origin")!=="evasion://app")return handler(req);
 const headers=new Headers(req.headers);headers.set("Origin","https://appassets.androidplatform.net");
 const res=await handler(new Request(req,{headers}));
 const out=new Headers(res.headers);out.set("Access-Control-Allow-Origin","evasion://app");
 return new Response(res.body,{status:res.status,headers:out});
};
Deno.serve(allowIos(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});if(req.method!=="POST")return reply({error:"Méthode interdite"},405);
 if(req.headers.get("Origin")&&req.headers.get("Origin")!==origin)return reply({error:"Origine interdite"},403);
 const authorization=req.headers.get("Authorization");if(!authorization?.startsWith("Bearer "))return reply({error:"Connexion requise"},401);
 try{
 const base=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_ANON_KEY");if(!base||!key)return reply({error:"Service non configuré"},503);
 const headers={Authorization:authorization,apikey:key};const userResponse=await fetch(base+"/auth/v1/user",{headers,signal:AbortSignal.timeout(5000),redirect:"error"});if(!userResponse.ok)return reply({error:"Connexion requise"},401);const user=await userResponse.json();if(typeof user.id!=="string"||user.is_anonymous===true)return reply({error:"Compte non autorisé"},403);
 const accounts=await fetch(base+"/rest/v1/evasion_accounts?select=enabled",{headers,signal:AbortSignal.timeout(5000),redirect:"error"});if(!accounts.ok)return reply({error:"Compte non autorisé"},403);const rows=await accounts.json();if(!Array.isArray(rows)||rows.length!==1||rows[0].enabled!==true)return reply({error:"Compte non autorisé"},403);
 const raw=await req.text();if(raw.length>1024)return reply({error:"Requête trop longue"},400);
 const p=JSON.parse(raw),name=typeof p.name==="string"?p.name.trim():"",kind=p.kind,code=p.countryCode,lat=p.latitude,lon=p.longitude;const place=kind==="place";
 if(!name||name.length>100||!/^[\p{L}\p{M}\p{N}\s.,'’()-]+$/u.test(name)||!["city","country","place"].includes(kind)||!place&&!/^[A-Z]{2}$/.test(code||"")||place&&(!["fr","en"].includes(p.language)||typeof p.pageId!=="string"||!/^\d{1,12}$/.test(p.pageId))||(kind==="city"||place)&&(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180))return reply({error:"Lieu invalide"},400);
 const id=JSON.stringify([norms(name),kind,code,kind==="city"||place?Math.round(lat*1000):null,kind==="city"||place?Math.round(lon*1000):null,place?p.language+":"+p.pageId:null]),now=Date.now();const hit=cache.get(id);if(hit&&now-hit.at<86400000)return reply(hit.value);
 for(const [k,v] of last)if(now-v>60000)last.delete(k);if(now-(last.get(user.id)||0)<1500)return reply({status:"limited"});last.set(user.id,now);
 if(inflight.size>=4&&!inflight.has(id))return reply({status:"limited"});if(!inflight.has(id))inflight.set(id,(place?placeArticlePhoto(name,lat,lon,p.language,p.pageId):lookup(name,kind,code,lat,lon)).catch(()=>{console.warn("destination-brief-lookup-failed");return {status:"unavailable"}}).finally(()=>inflight.delete(id)));
 const result=await inflight.get(id);if(["ok","photo_only"].includes(result?.status)&&result.photo){cache.set(id,{at:now,value:result});while(cache.size>20)cache.delete(cache.keys().next().value!)}return reply(result||{status:"unavailable"})
 }catch{return reply({status:"unavailable"})}
}));
