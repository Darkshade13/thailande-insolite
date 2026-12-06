// Évasion Lab: authenticated, read-only location lookup.
// Upstream: Open-Meteo geocoding / GeoNames, personal non-commercial development only.
const origin="https://appassets.androidplatform.net";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const currency:Record<string,string>={FR:"EUR",DE:"EUR",ES:"EUR",PT:"EUR",IT:"EUR",GR:"EUR",NL:"EUR",BE:"EUR",AT:"EUR",FI:"EUR",IE:"EUR",EE:"EUR",LV:"EUR",LT:"EUR",LU:"EUR",MT:"EUR",CY:"EUR",SK:"EUR",SI:"EUR",HR:"EUR",GB:"GBP",CH:"CHF",NO:"NOK",SE:"SEK",DK:"DKK",PL:"PLN",CZ:"CZK",HU:"HUF",RO:"RON",IS:"ISK",JP:"JPY",TH:"THB",VN:"VND",ID:"IDR",MY:"MYR",SG:"SGD",PH:"PHP",KR:"KRW",CN:"CNY",HK:"HKD",TW:"TWD",IN:"INR",LK:"LKR",NP:"NPR",MA:"MAD",TN:"TND",EG:"EGP",TR:"TRY",AE:"AED",QA:"QAR",OM:"OMR",SA:"SAR",US:"USD",CA:"CAD",MX:"MXN",BR:"BRL",AR:"ARS",CL:"CLP",CO:"COP",PE:"PEN",AU:"AUD",NZ:"NZD",ZA:"ZAR",KE:"KES",TZ:"TZS",MU:"MUR",SC:"SCR",MV:"MVR"};
const last=new Map<string,number>();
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
  const body=JSON.parse(raw),q=typeof body.query==="string"?body.query.trim():"";
  if(q.length<2||q.length>100||!/^[\p{L}\p{M}\p{N}\s.,'’()-]+$/u.test(q))return reply({error:"Nom de destination invalide"},400);
  const now=Date.now();for(const [id,t] of last)if(now-t>60000)last.delete(id);
  if(now-(last.get(user.id)||0)<1500)return reply({error:"Réessaie dans un instant"},429);last.set(user.id,now);
  const url=new URL("https://geocoding-api.open-meteo.com/v1/search");url.search=new URLSearchParams({name:q,count:"10",language:"fr",format:"json"}).toString();
  const upstream=await fetch(url,{signal:AbortSignal.timeout(8000),redirect:"error"});if(!upstream.ok)return reply({error:"Recherche indisponible"},503);
  const data=await upstream.json();
  const results=(Array.isArray(data.results)?data.results:[]).filter((x:any)=>typeof x.name==="string"&&typeof x.timezone==="string"&&Number.isFinite(x.latitude)&&Number.isFinite(x.longitude)).slice(0,10).map((x:any)=>({id:String(x.id),name:x.name,country:x.country||"",countryCode:x.country_code||"",region:x.admin1||"",timezone:x.timezone,currency:currency[x.country_code]||"",latitude:x.latitude,longitude:x.longitude}));
  return reply({results,source:"GeoNames via Open-Meteo",observedAt:new Date().toISOString()});
 }catch{return reply({error:"Recherche indisponible"},503)}
});