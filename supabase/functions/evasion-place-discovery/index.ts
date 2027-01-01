// Authenticated nearby Wikimedia points. Geographic discovery, not verified business availability.
const origin="https://appassets.androidplatform.net";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});

const last=new Map<string,number>();const cache=new Map<string,{time:number,body:unknown}>();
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

  const body=JSON.parse(raw),lat=body.latitude,lon=body.longitude,lang=body.language==="en"?"en":"fr";
  if(typeof lat!=="number"||typeof lon!=="number"||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return reply({error:"Coordonnées invalides"},400);
  const now=Date.now(),keyCache=lang+":"+lat.toFixed(5)+":"+lon.toFixed(5);
  for(const [k,v] of cache)if(now-v.time>300000)cache.delete(k);
  const cached=cache.get(keyCache);if(cached)return reply(cached.body);
  for(const [id,t] of last)if(now-t>60000)last.delete(id);
  if(now-(last.get(user.id)||0)<3000)return reply({error:"Réessaie dans un instant"},429);last.set(user.id,now);
  const url=new URL("https://"+lang+".wikipedia.org/w/api.php");
  url.search=new URLSearchParams({action:"query",generator:"geosearch",ggscoord:lat+"|"+lon,ggsradius:"10000",ggslimit:"40",ggsnamespace:"0",prop:"coordinates|description|info",inprop:"url",format:"json",formatversion:"2"}).toString();
  const response=await fetch(url,{headers:{Accept:"application/json","User-Agent":"EvasionLab/1.0 (travel discovery; development)"},signal:AbortSignal.timeout(10000),redirect:"error"});
  if(!response.ok)return reply({status:"unavailable",source:"Wikipedia",places:[]});
  const data=await response.json();if(data.error)return reply({status:"unavailable",source:"Wikipedia",places:[]});
  const pages=Array.isArray(data.query?.pages)?data.query.pages:[];
  const places=[];for(const p of pages){const c=p.coordinates?.find((x:any)=>x.primary===true||x.primary==="")||p.coordinates?.[0];if(!Number.isInteger(p.pageid)||p.ns!==0||typeof p.title!=="string"||!c||c.globe&&c.globe!=="earth"||!Number.isFinite(c.lat)||!Number.isFinite(c.lon)||Math.abs(c.lat)>90||Math.abs(c.lon)>180)continue;const sourceUrl="https://"+lang+".wikipedia.org/?curid="+p.pageid;
  places.push({id:String(p.pageid),title:p.title.slice(0,200),description:typeof p.description==="string"?p.description.slice(0,300):"",latitude:c.lat,longitude:c.lon,sourceUrl});}
  const result={status:"ok",source:"Wikipedia",language:lang,latitude:lat,longitude:lon,radiusMeters:10000,observedAt:new Date().toISOString(),places};if(cache.size>=100)cache.clear();cache.set(keyCache,{time:now,body:result});return reply(result);
 }catch{return reply({status:"unavailable",source:"Wikipedia",places:[]},503)}
}));