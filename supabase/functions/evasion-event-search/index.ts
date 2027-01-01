// Authenticated event discovery, only when an authorized provider key is configured.
const origin="https://appassets.androidplatform.net";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});

const last=new Map<string,number>();
function date(v:unknown){if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v}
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

  const body=JSON.parse(raw),country=body.country,city=typeof body.city==="string"?body.city.trim():"",keyword=typeof body.keyword==="string"?body.keyword.trim():"",start=body.start,end=body.end;
  if(!/^[A-Z]{2}$/.test(country||"")||!city||city.length>100||keyword.length>120||!date(start)||!date(end)||start>end||(Date.parse(end)-Date.parse(start))/86400000>366)return reply({error:"Recherche invalide"},400);
  const apiKey=Deno.env.get("EVASION_TICKETMASTER_API_KEY");
  if(!apiKey)return reply({status:"not-configured",source:"Ticketmaster Discovery",events:[]});
  const now=Date.now();for(const [id,t] of last)if(now-t>60000)last.delete(id);
  if(now-(last.get(user.id)||0)<3000)return reply({error:"Réessaie dans un instant"},429);last.set(user.id,now);
  const url=new URL("https://app.ticketmaster.com/discovery/v2/events.json");
  url.search=new URLSearchParams({apikey:apiKey,countryCode:country,city,localStartDateTime:start+"T00:00:00,"+end+"T23:59:59",size:"30",sort:"date,asc",...(keyword?{keyword}:{})}).toString();
  const response=await fetch(url,{signal:AbortSignal.timeout(8000),redirect:"error"});if(!response.ok)return reply({status:"unavailable",source:"Ticketmaster Discovery",events:[]});
  const data=await response.json();const rows=Array.isArray(data._embedded?.events)?data._embedded.events:[];
  const events=[];for(const e of rows){const v=e._embedded?.venues?.[0],local=e.dates?.start?.localDate,status=e.dates?.status?.code;
   if(typeof e.id!=="string"||typeof e.name!=="string"||!date(local)||local<start||local>end||e.dates?.start?.dateTBD||e.dates?.start?.dateTBA||e.dates?.start?.noSpecificTime||!v||v.country?.countryCode!==country||["cancelled","postponed","rescheduled"].includes(status))continue;
   if(typeof v.city?.name!=="string")continue;
   const sourceUrl=typeof e.url==="string"&&e.url.startsWith("https://")?e.url:"";if(!sourceUrl)continue;
   events.push({id:e.id,title:e.name,date:local,city:v.city.name,countryCode:country,venue:typeof v.name==="string"?v.name:"",sourceUrl,status:status||"unknown"});
  }
  return reply({status:"ok",source:"Ticketmaster Discovery",events,observedAt:new Date().toISOString(),partial:Number(data.page?.totalElements)>rows.length});
 }catch{return reply({status:"unavailable",source:"Ticketmaster Discovery",events:[]},503)}
}));