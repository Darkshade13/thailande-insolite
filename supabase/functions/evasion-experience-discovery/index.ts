// Small, explicit, authenticated development-only OSM lookup. No live availability.
const origin="https://appassets.androidplatform.net";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});


const cache=new Map<string,{time:number,body:unknown}>();let requestTimes:number[]=[];let inFlight=false;
const types:Record<string,string>={designer:'',hotel:'tourism"~"^(hotel|resort|guest_house|hostel|apartment|motel)$',food:'amenity"~"^(restaurant|cafe|ice_cream|food_court)$',wellness:'leisure"~"^(spa|sauna|fitness_centre)$',adventure:'leisure"~"^(water_park|climbing|adventure_park)$',family:'tourism"~"^(theme_park|aquarium|zoo)$',culture:'tourism"~"^(museum|gallery|attraction|viewpoint|artwork)$',nature:'leisure"~"^(park|nature_reserve|garden)$',shopping:'amenity"="marketplace',beach:'natural"="beach'};
Deno.serve(async req=>{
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


  const body=JSON.parse(raw),lat=body.latitude,lon=body.longitude,kind=body.kind;
  if(typeof lat!=="number"||typeof lon!=="number"||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180||typeof kind!=="string"||!Object.hasOwn(types,kind))return reply({error:"Recherche invalide"},400);
  const now=Date.now(),keyCache=kind+":"+lat.toFixed(5)+":"+lon.toFixed(5);
  for(const [k,v] of cache)if(now-v.time>1800000)cache.delete(k);
  const cached=cache.get(keyCache);if(cached)return reply(cached.body);
  requestTimes=requestTimes.filter(t=>now-t<86400000);
  if(inFlight||requestTimes.length>=20||now-(requestTimes.at(-1)||0)<15000)return reply({status:"limited",source:"OpenStreetMap",places:[]});
  // Public instance for this small private Lab only; switch to a dedicated provider before scaling.
  requestTimes.push(now);inFlight=true;
  try{
   const query=kind==="designer"?'[out:json][timeout:12];nwr["tourism"~"^(hotel|resort|guest_house|hostel|apartment|motel)$"]["name"](around:5000,'+lat+','+lon+');out center 70;nwr["tourism"~"^(museum|gallery|attraction|viewpoint|theme_park|aquarium|zoo)$"]["name"](around:5000,'+lat+','+lon+');out center 60;nwr["leisure"~"^(park|nature_reserve|garden|spa|water_park|adventure_park)$"]["name"](around:5000,'+lat+','+lon+');out center 45;nwr["amenity"~"^(restaurant|cafe|marketplace)$"]["name"](around:2500,'+lat+','+lon+');out center 30;nwr["natural"="beach"]["name"](around:5000,'+lat+','+lon+');out center 20;nwr["historic"~"^(castle|monument|archaeological_site|fort|memorial)$"]["name"](around:5000,'+lat+','+lon+');out center 40;':'[out:json][timeout:8];nwr["'+types[kind]+'"]["name"](around:3000,'+lat+','+lon+');out center 60;';
   let data:any=null,endpoint:string|null=null,partial=false,blocked=false;
   // Small private prototype: two fixed public endpoints, no repeated requests on rate limiting.
   const endpoints=kind==="designer"?["https://overpass.kumi.systems/api/interpreter","https://overpass.private.coffee/api/interpreter","https://overpass-api.de/api/interpreter"]:["https://overpass-api.de/api/interpreter"];
   for(const base of endpoints){
    try{
     const url=new URL(base);
     const opts:RequestInit={headers:{"Accept":"application/json","User-Agent":"EvasionLab/21.1 (https://github.com/Darkshade13/thailande-insolite; private travel prototype)"},signal:AbortSignal.timeout(kind==="designer"?10000:12000),redirect:"error"};
     if(kind==="designer"){url.search=new URLSearchParams({data:query}).toString()}else{opts.method="POST";opts.headers={...opts.headers,"Content-Type":"application/x-www-form-urlencoded"};opts.body=new URLSearchParams({data:query})}
     const upstream=await fetch(url,opts);
     if(!upstream.ok){console.warn("experience-provider-http",url.hostname,upstream.status);if([401,403,429].includes(upstream.status)){blocked=true;break}continue}
     const result=await upstream.json();if(result.remark||!Array.isArray(result.elements)){console.warn("experience-provider-incomplete",url.hostname);continue}
     data=result;endpoint=url.hostname;break;
    }catch{console.warn("experience-provider-unavailable",new URL(base).hostname)}
   }
   if(!data&&kind==="designer"&&!blocked){
    const hotelQuery='[out:json][timeout:8];nwr["tourism"~"^(hotel|resort|guest_house|hostel|apartment|motel)$"]["name"](around:5000,'+lat+','+lon+');out center 70;';
    for(const base of ["https://overpass.kumi.systems/api/interpreter","https://overpass.private.coffee/api/interpreter"]){
     try{
      const url=new URL(base);url.search=new URLSearchParams({data:hotelQuery}).toString();
      const response=await fetch(url,{headers:{"Accept":"application/json","User-Agent":"EvasionLab/21.1 (https://github.com/Darkshade13/thailande-insolite; travel discovery)"},signal:AbortSignal.timeout(10000),redirect:"error"});
      if([401,403,429].includes(response.status))break;
      if(response.ok){const result=await response.json();if(!result.remark&&Array.isArray(result.elements)){data=result;endpoint=url.hostname;partial=true;break}}
     }catch{console.warn("experience-provider-hotel-fallback-unavailable",new URL(base).hostname)}
    }
   }
   if(!data)return reply({status:"unavailable",source:"OpenStreetMap",places:[]});
   const places=[];for(const e of data.elements.slice(0,kind==="designer"?265:60)){const t=e.tags||{},a=e.type==="node"?e.lat:e.center?.lat,b=e.type==="node"?e.lon:e.center?.lon;if(!["node","way","relation"].includes(e.type)||!Number.isSafeInteger(e.id)||e.id<=0||typeof t.name!=="string"||!t.name.trim()||["private","no","customers_only"].includes(t.access)||t.disused==="yes"||t.abandoned==="yes"||t.construction||t["disused:amenity"]||t["abandoned:amenity"]||!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>90||Math.abs(b)>180)continue;
   let group=kind;let tag=kind==="food"||kind==="shopping"?t.amenity:kind==="family"||kind==="culture"||kind==="hotel"?t.tourism:kind==="beach"?t.natural:t.leisure;
   if(kind==="designer"){if(/^(hotel|resort|guest_house|hostel|apartment|motel)$/.test(t.tourism||"")){group="hotel";tag=t.tourism}else if(/^(museum|gallery|attraction|viewpoint)$/.test(t.tourism||"")){group="culture";tag=t.tourism}else if(/^(theme_park|aquarium|zoo)$/.test(t.tourism||"")){group="family";tag=t.tourism}else if(/^(park|nature_reserve|garden)$/.test(t.leisure||"")){group="nature";tag=t.leisure}else if(t.leisure==="spa"){group="wellness";tag=t.leisure}else if(/^(water_park|adventure_park)$/.test(t.leisure||"")){group="adventure";tag=t.leisure}else if(/^(restaurant|cafe)$/.test(t.amenity||"")){group="food";tag=t.amenity}else if(t.amenity==="marketplace"){group="shopping";tag=t.amenity}else if(t.natural==="beach"){group="beach";tag="beach"}else if(/^(castle|monument|archaeological_site|fort|memorial)$/.test(t.historic||"")){group="culture";tag=t.historic}else continue}
   if(group==="hotel"&&["disused:tourism","abandoned:tourism","construction:tourism"].some(k=>t[k]))continue;
   const details:Record<string,string>={};for(const k of ["opening_hours","fee","reservation","outdoor_seating","heritage","wheelchair","takeaway"]){if(typeof t[k]==="string"&&t[k].trim())details[k]=t[k].slice(0,160);}
   places.push({id:e.type+"/"+e.id,title:(typeof t["name:fr"]==="string"&&t["name:fr"].trim()?t["name:fr"]:t.name).slice(0,160),latitude:a,longitude:b,tag,kind:group,details,stars:group==="hotel"&&/^[1-5]$/.test(t.stars||"")?Number(t.stars):null,pool:group==="hotel"&&t.swimming_pool==="yes",spa:group==="hotel"&&t.spa==="yes",cuisine:typeof t.cuisine==="string"?t.cuisine.slice(0,120):null,sourceUrl:"https://www.openstreetmap.org/"+e.type+"/"+e.id});}
   const result={status:"ok",source:"OpenStreetMap",provider:endpoint,latitude:lat,longitude:lon,radiusMeters:kind==="designer"?5000:3000,kind,partial,observedAt:new Date().toISOString(),places};if(cache.size>=40)cache.clear();cache.set(keyCache,{time:now,body:result});return reply(result);
  }finally{inFlight=false}
 }catch{return reply({status:"unavailable",source:"OpenStreetMap",places:[]},503)}
});