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
 if(!r.ok)throw Error("source");return await r.json()
}
function verifiedPhotoUrl(value:string,base?:URL){
 try{const u=new URL(value,base);return u.protocol==="https:"&&["upload.wikimedia.org","thumb.wikimedia.org"].includes(u.hostname)&&!u.port&&u.pathname.startsWith("/wikipedia/commons/")&&!u.search&&!u.hash&&!u.username&&!u.password?u:null}catch{return null}
}
async function fetchPublicJpeg(candidates:string[]){
 const limit=900000, signal=AbortSignal.timeout(11000);
 for(const candidate of candidates){
  let url=verifiedPhotoUrl(candidate);if(!url)continue;
  try{
   for(let redirects=0;redirects<=2;redirects++){
    const r=await fetch(url,{headers:{"User-Agent":ua,"Accept":"image/jpeg"},signal,redirect:"manual"});
    if([301,302,303,307,308].includes(r.status)){
     const location=r.headers.get("location");
     await r.body?.cancel();
     const next=location&&verifiedPhotoUrl(location,url);
     if(!next||redirects===2)break;url=next;continue;
    }
    const length=Number(r.headers.get("content-length")||0);
    if(!r.ok||r.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="image/jpeg"||length>limit){await r.body?.cancel();break}
    const reader=r.body?.getReader();if(!reader)break;
    const chunks:Uint8Array[]=[];let size=0;
    try{for(;;){const {done,value}=await reader.read();if(done)break;if(value){size+=value.length;if(size>limit){await reader.cancel();break}chunks.push(value)}}}finally{reader.releaseLock()}
    if(size<100||size>limit)break;
    const bytes=new Uint8Array(size);let offset=0;for(const x of chunks){bytes.set(x,offset);offset+=x.length}
    if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes[size-2]===255&&bytes[size-1]===217)return bytes;
    break;
   }
  }catch{if(signal.aborted)return null}
 }
 return null
}
async function photograph(file:string){
 if(!/\.(jpe?g)$/i.test(file)||/\b(flag|coat of arms|map|logo|carte|drapeau|blason)\b/i.test(file))return null;
 const data=await api("commons.wikimedia.org",{action:"query",titles:"File:"+file,prop:"imageinfo",iiprop:"url|mime|extmetadata|size",iiurlwidth:"500",iiextmetadatafilter:"Artist|LicenseShortName|LicenseUrl"});
 const page=data.query?.pages?.[0],info=page?.imageinfo?.[0];if(!info||info.mime!=="image/jpeg")return null;
 const license=safeText(info.extmetadata?.LicenseShortName?.value,80),author=safeText(info.extmetadata?.Artist?.value,220),licenseUrl=String(info.extmetadata?.LicenseUrl?.value||"");
 if(!author||!/^CC (BY|BY-SA) [234]\.0$/.test(license)&&license!=="CC0"&&license!=="Public domain")return null;
 if(license!=="Public domain"&&!/^https?:\/\/creativecommons\.org\/(licenses\/(by|by-sa)\/[234]\.0\/?|publicdomain\/(zero|mark)\/1\.0\/?)$/.test(licenseUrl))return null;
 const candidates=[info.thumburl,info.url].filter((value):value is string=>typeof value==="string"&&value.length>0);
 const bytes=await fetchPublicJpeg([...new Set(candidates)]);if(!bytes)return null;
 let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return {name:safeText(page.title?.replace(/^File:/,""),240),author,license,licenseUrl:licenseUrl||"https://creativecommons.org/publicdomain/mark/1.0/",file:"https://commons.wikimedia.org/wiki/"+encodeURIComponent(page.title.replace(/ /g,"_")),data:"data:image/jpeg;base64,"+btoa(binary)}
}
async function lookup(name:string,kind:string,code:string,lat:number,lon:number){
 const params={action:"query",prop:"extracts|pageimages|coordinates|pageprops",titles:name,redirects:"1",exintro:"1",explaintext:"1",exchars:"650",piprop:"name",pilicense:"free",coprimary:"primary",ppprop:"wikibase_item|disambiguation"};
 let page=(await api("fr.wikipedia.org",params)).query?.pages?.[0];
 function cityMatch(p:any){const point=p?.coordinates?.[0];return p&&!p.missing&&!Object.hasOwn(p.pageprops||{},"disambiguation")&&point&&typeof point.lat==="number"&&typeof point.lon==="number"&&dist(lat,lon,point.lat,point.lon)<25}
 if(kind==="city"&&!cityMatch(page)){const g=await api("fr.wikipedia.org",{...params,titles:"",generator:"geosearch",ggscoord:lat+"|"+lon,ggsradius:"10000",ggslimit:"12"});const matches=(g.query?.pages||[]).filter((p:any)=>cityMatch(p)&&norms(p.title.replace(/\s*\(.*\)$/,""))===norms(name));if(matches.length!==1)return {status:"unavailable"};page=matches[0]}
 if(!page||page.missing||Object.hasOwn(page.pageprops||{},"disambiguation"))return {status:"unavailable"};
 if(kind==="country"){
  const q=page.pageprops?.wikibase_item;if(typeof q!=="string"||!/^Q[0-9]+$/.test(q))return {status:"unavailable"};
  const wd=await api("www.wikidata.org",{action:"wbgetentities",ids:q,props:"claims"});const codes=(wd.entities?.[q]?.claims?.P297||[]).map((x:any)=>x.mainsnak?.datavalue?.value);if(!codes.includes(code))return {status:"unavailable"};
 }
 const title=safeText(page.title,160),intro=safeText(page.extract,650),source="https://fr.wikipedia.org/wiki/"+encodeURIComponent(page.title.replace(/ /g,"_"));if(!title||!intro)return {status:"unavailable"};
 let photo=null;try{if(typeof page.pageimage==="string")photo=await photograph(page.pageimage)}catch{}
 return {status:"ok",title,intro,source,sourceLicense:"CC BY-SA",photo,observedAt:new Date().toISOString()}
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});if(req.method!=="POST")return reply({error:"Méthode interdite"},405);
 if(req.headers.get("Origin")&&req.headers.get("Origin")!==origin)return reply({error:"Origine interdite"},403);
 const authorization=req.headers.get("Authorization");if(!authorization?.startsWith("Bearer "))return reply({error:"Connexion requise"},401);
 try{
 const base=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_ANON_KEY");if(!base||!key)return reply({error:"Service non configuré"},503);
 const headers={Authorization:authorization,apikey:key};const userResponse=await fetch(base+"/auth/v1/user",{headers,signal:AbortSignal.timeout(5000),redirect:"error"});if(!userResponse.ok)return reply({error:"Connexion requise"},401);const user=await userResponse.json();if(typeof user.id!=="string"||user.is_anonymous===true)return reply({error:"Compte non autorisé"},403);
 const accounts=await fetch(base+"/rest/v1/evasion_accounts?select=enabled",{headers,signal:AbortSignal.timeout(5000),redirect:"error"});if(!accounts.ok)return reply({error:"Compte non autorisé"},403);const rows=await accounts.json();if(!Array.isArray(rows)||rows.length!==1||rows[0].enabled!==true)return reply({error:"Compte non autorisé"},403);
 const raw=await req.text();if(raw.length>1024)return reply({error:"Requête trop longue"},400);
 const p=JSON.parse(raw),name=typeof p.name==="string"?p.name.trim():"",kind=p.kind,code=p.countryCode,lat=p.latitude,lon=p.longitude;
 if(!name||name.length>100||!/^[\p{L}\p{M}\p{N}\s.,'’()-]+$/u.test(name)||!["city","country"].includes(kind)||!/^[A-Z]{2}$/.test(code||"")||kind==="city"&&(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180))return reply({error:"Lieu invalide"},400);
 const id=JSON.stringify([norms(name),kind,code,kind==="city"?Math.round(lat*1000):null,kind==="city"?Math.round(lon*1000):null]),now=Date.now();const hit=cache.get(id);if(hit&&now-hit.at<86400000)return reply(hit.value);
 for(const [k,v] of last)if(now-v>60000)last.delete(k);if(now-(last.get(user.id)||0)<1500)return reply({status:"limited"});last.set(user.id,now);
 if(inflight.size>=4&&!inflight.has(id))return reply({status:"limited"});if(!inflight.has(id))inflight.set(id,lookup(name,kind,code,lat,lon).catch(()=>({status:"unavailable"})).finally(()=>inflight.delete(id)));
 const result=await inflight.get(id);if(result?.status==="ok"&&result.photo){cache.set(id,{at:now,value:result});while(cache.size>20)cache.delete(cache.keys().next().value!)}return reply(result||{status:"unavailable"})
 }catch{return reply({status:"unavailable"})}
});
