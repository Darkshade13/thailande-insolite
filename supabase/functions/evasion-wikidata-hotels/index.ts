// Authenticated Lab lookup of documented hotels via Wikidata. No live availability.
const origin="https://appassets.androidplatform.net";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});


const cache=new Map<string,{time:number,body:unknown}>();const last=new Map<string,number>();
// iOS : accepte aussi l'origine de l'application iOS, sans rien changer pour Android.
const allowIos=(handler:(req:Request)=>Response|Promise<Response>)=>async(req:Request)=>{
 if(req.headers.get("Origin")!=="evasion://app")return handler(req);
 const headers=new Headers(req.headers);headers.set("Origin","https://appassets.androidplatform.net");
 const res=await handler(new Request(req,{headers}));
 const out=new Headers(res.headers);out.set("Access-Control-Allow-Origin","evasion://app");
 return new Response(res.body,{status:res.status,headers:out});
};
Deno.serve(allowIos(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply({error:"Méthode interdite"},405);
 if(req.headers.get("Origin")&&req.headers.get("Origin")!==origin)return reply({error:"Origine interdite"},403);
 const authorization=req.headers.get("Authorization");
 if(!authorization?.startsWith("Bearer "))return reply({error:"Connexion requise"},401);
 try{
  const base=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_ANON_KEY");
  if(!base||!key)return reply({error:"Service non configuré"},503);
  const headers={Authorization:authorization,apikey:key};
  const userResponse=await fetch(base+"/auth/v1/user",{headers,signal:AbortSignal.timeout(5000),redirect:"error"});
  if(!userResponse.ok)return reply({error:"Connexion requise"},401);
  const user=await userResponse.json();
  if(typeof user.id!=="string"||user.is_anonymous===true)return reply({error:"Compte non autorisé"},403);
  const accountResponse=await fetch(base+"/rest/v1/evasion_accounts?select=enabled",{headers,signal:AbortSignal.timeout(5000),redirect:"error"});
  if(!accountResponse.ok)return reply({error:"Compte non autorisé"},403);
  const accounts=await accountResponse.json();
  if(!Array.isArray(accounts)||accounts.length!==1||accounts[0].enabled!==true)return reply({error:"Compte non autorisé"},403);
  const raw=await req.text();if(raw.length>1024)return reply({error:"Requête trop longue"},400);
  const body=JSON.parse(raw),lat=body.latitude,lon=body.longitude,language=body.language==="en"?"en":"fr";
  if(typeof lat!=="number"||typeof lon!=="number"||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return reply({error:"Coordonnées invalides"},400);
  const now=Date.now(),cacheKey=language+":"+lat+":"+lon;
  for(const [key,value] of cache)if(now-value.time>1800000)cache.delete(key);
  const cached=cache.get(cacheKey);if(cached)return reply(cached.body);
  for(const [id,time] of last)if(now-time>60000)last.delete(id);
  if(now-(last.get(user.id)||0)<1500)return reply({status:"limited",source:"Wikidata",places:[]});
  last.set(user.id,now);
  const query='SELECT DISTINCT ?hotel ?hotelLabel ?location WHERE { SERVICE wikibase:around { ?hotel wdt:P625 ?location. bd:serviceParam wikibase:center "Point('+lon+' '+lat+')"^^geo:wktLiteral; wikibase:radius "5". } ?hotel wdt:P31 wd:Q27686. FILTER NOT EXISTS { ?hotel wdt:P576 ?closed. } FILTER NOT EXISTS { ?hotel wdt:P3999 ?closure. } SERVICE wikibase:label { bd:serviceParam wikibase:language "'+language+',en". } } LIMIT 40';
  const url=new URL("https://query.wikidata.org/sparql");url.search=new URLSearchParams({query,format:"json"}).toString();
  const response=await fetch(url,{headers:{Accept:"application/sparql-results+json","User-Agent":"EvasionLab/21.1 (https://github.com/Darkshade13/thailande-insolite; hotel discovery)"},signal:AbortSignal.timeout(18000),redirect:"error"});
  if(!response.ok)return reply({status:"unavailable",source:"Wikidata",places:[]});
  const data=await response.json(),rows=Array.isArray(data?.results?.bindings)?data.results.bindings:[];
  const places=rows.slice(0,40).map((row:any)=>{
   const id=typeof row?.hotel?.value==="string"?row.hotel.value.match(/^http:\/\/www\.wikidata\.org\/entity\/(Q[1-9][0-9]*)$/)?.[1]:null;
   const title=typeof row?.hotelLabel?.value==="string"?row.hotelLabel.value.trim():"";
   const position=typeof row?.location?.value==="string"?row.location.value.match(/^Point\((-?[0-9.]+) (-?[0-9.]+)\)$/):null;
   if(!id||!title||title.length>160||/^Q[0-9]+$/.test(title)||!position)return null;
   const longitude=Number(position[1]),latitude=Number(position[2]);
   if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)return null;
   return {id,title,latitude,longitude,sourceUrl:"https://www.wikidata.org/wiki/"+id};
  }).filter(Boolean);
  const result={status:"ok",source:"Wikidata",latitude:lat,longitude:lon,radiusMeters:5000,observedAt:new Date().toISOString(),places};
  if(cache.size>=40)cache.clear();cache.set(cacheKey,{time:now,body:result});return reply(result);
 }catch{return reply({status:"unavailable",source:"Wikidata",places:[]},503)}
}));
