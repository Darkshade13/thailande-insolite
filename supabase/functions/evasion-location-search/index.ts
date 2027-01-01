// Évasion Lab: authenticated, read-only location lookup.
// Upstream: Open-Meteo geocoding / GeoNames, personal non-commercial development only.
const origin="https://appassets.androidplatform.net";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const currency:Record<string,string>={FR:"EUR",DE:"EUR",ES:"EUR",PT:"EUR",IT:"EUR",GR:"EUR",NL:"EUR",BE:"EUR",AT:"EUR",FI:"EUR",IE:"EUR",EE:"EUR",LV:"EUR",LT:"EUR",LU:"EUR",MT:"EUR",CY:"EUR",SK:"EUR",SI:"EUR",HR:"EUR",GB:"GBP",CH:"CHF",NO:"NOK",SE:"SEK",DK:"DKK",PL:"PLN",CZ:"CZK",HU:"HUF",RO:"RON",IS:"ISK",JP:"JPY",TH:"THB",VN:"VND",ID:"IDR",MY:"MYR",SG:"SGD",PH:"PHP",KR:"KRW",CN:"CNY",HK:"HKD",TW:"TWD",IN:"INR",LK:"LKR",NP:"NPR",MA:"MAD",TN:"TND",EG:"EGP",TR:"TRY",AE:"AED",QA:"QAR",OM:"OMR",SA:"SAR",US:"USD",CA:"CAD",MX:"MXN",BR:"BRL",AR:"ARS",CL:"CLP",CO:"COP",PE:"PEN",AU:"AUD",NZ:"NZD",ZA:"ZAR",KE:"KES",TZ:"TZS",MU:"MUR",SC:"SCR",MV:"MVR"};
const last=new Map<string,number>();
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
  const body=JSON.parse(raw);
  if(body.countryCode!==undefined){
   const code=body.countryCode;
   if(typeof code!=="string"||!/^[A-Z]{2}$/.test(code)||!currency[code])return reply({error:"Pays indisponible"},400);
   const now=Date.now();for(const [id,t] of last)if(now-t>60000)last.delete(id);
   if(now-(last.get(user.id)||0)<1500)return reply({error:"Réessaie dans un instant"},429);last.set(user.id,now);
   const query='SELECT ?city ?cityLabel ?population ?capital WHERE { ?country wdt:P297 "'+code+'". { { ?country wdt:P36 ?city. BIND(1 AS ?capital) } UNION { ?city wdt:P17 ?country; wdt:P31 wd:Q515. BIND(0 AS ?capital) } } OPTIONAL { ?city wdt:P1082 ?population. } SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". } } ORDER BY DESC(?capital) DESC(?population) LIMIT 30';
   const source=new URL("https://query.wikidata.org/sparql");
   source.search=new URLSearchParams({query,format:"json"}).toString();
   const res=await fetch(source,{headers:{Accept:"application/sparql-results+json","User-Agent":"EvasionLab/21.1 (https://github.com/Darkshade13/thailande-insolite; travel destination search)"},signal:AbortSignal.timeout(25000),redirect:"error"});
   if(!res.ok)return reply({error:"Recherche de villes momentanément indisponible"},503);
   const json=await res.json(),bindings=Array.isArray(json?.results?.bindings)?json.results.bindings:[];
   const names=[...new Set(bindings.map((row:any)=>typeof row?.cityLabel?.value==="string"?row.cityLabel.value.trim():"").filter((name:string)=>name.length>=2&&name.length<=100&&!/^Q[0-9]+$/.test(name)))].slice(0,8);
   const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
   const matches=await Promise.all(names.map(async(name:string)=>{
    try{
     const u=new URL("https://geocoding-api.open-meteo.com/v1/search");
     u.search=new URLSearchParams({name,count:"10",language:"fr",format:"json"}).toString();
     const response=await fetch(u,{signal:AbortSignal.timeout(8000),redirect:"error"});
     if(!response.ok)return null;
     const data=await response.json(),rows=Array.isArray(data.results)?data.results:[];
     const city=rows.find((x:any)=>x.country_code===code&&typeof x.name==="string"&&normalize(x.name)===normalize(name)&&typeof x.timezone==="string"&&Number.isFinite(x.latitude)&&Number.isFinite(x.longitude));
     return city?{id:String(city.id),name:city.name,country:city.country||"",countryCode:code,region:city.admin1||"",timezone:city.timezone,currency:currency[code],latitude:city.latitude,longitude:city.longitude}:null;
    }catch{return null}
   }));
   return reply({results:matches.filter(Boolean),source:"GeoNames via Open-Meteo",countrySource:"Wikidata",observedAt:new Date().toISOString()});
  }
  const q=typeof body.query==="string"?body.query.trim():"";
  if(q.length<2||q.length>100||!/^[\p{L}\p{M}\p{N}\s.,'’()-]+$/u.test(q))return reply({error:"Nom de destination invalide"},400);
  const now=Date.now();for(const [id,t] of last)if(now-t>60000)last.delete(id);
  if(now-(last.get(user.id)||0)<1500)return reply({error:"Réessaie dans un instant"},429);last.set(user.id,now);
  const url=new URL("https://geocoding-api.open-meteo.com/v1/search");url.search=new URLSearchParams({name:q,count:"10",language:"fr",format:"json"}).toString();
  const upstream=await fetch(url,{signal:AbortSignal.timeout(8000),redirect:"error"});if(!upstream.ok)return reply({error:"Recherche indisponible"},503);
  const data=await upstream.json();
  const results=(Array.isArray(data.results)?data.results:[]).filter((x:any)=>typeof x.name==="string"&&typeof x.timezone==="string"&&Number.isFinite(x.latitude)&&Number.isFinite(x.longitude)).slice(0,10).map((x:any)=>({id:String(x.id),name:x.name,country:x.country||"",countryCode:x.country_code||"",region:x.admin1||"",timezone:x.timezone,currency:currency[x.country_code]||"",latitude:x.latitude,longitude:x.longitude}));
  return reply({results,source:"GeoNames via Open-Meteo",observedAt:new Date().toISOString()});
 }catch{return reply({error:"Recherche indisponible"},503)}
}));