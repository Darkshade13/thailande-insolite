// Historical seasonal context, not a forecast or price search.
// Open-Meteo historical weather API, ERA5, 2020–2024. Private noncommercial Lab.
const origin="https://appassets.androidplatform.net";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});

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
  const lat=body.latitude,lon=body.longitude;
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return reply({error:"Coordonnées invalides"},400);
  const now=Date.now();for(const [id,t] of last)if(now-t>60000)last.delete(id);
  if(now-(last.get(user.id)||0)<3000)return reply({error:"Réessaie dans un instant"},429);last.set(user.id,now);
  const url=new URL("https://archive-api.open-meteo.com/v1/archive");
  url.search=new URLSearchParams({latitude:String(lat),longitude:String(lon),start_date:"2020-01-01",end_date:"2024-12-31",daily:"temperature_2m_max,temperature_2m_min,precipitation_sum",timezone:"auto",models:"era5",temperature_unit:"celsius",precipitation_unit:"mm"}).toString();
  const upstream=await fetch(url,{signal:AbortSignal.timeout(10000),redirect:"error"});if(!upstream.ok)return reply({error:"Historique indisponible"},503);
  const data=await upstream.json(),d=data.daily,u=data.daily_units;
  if(!d||!u||u.temperature_2m_max!=="°C"||u.temperature_2m_min!=="°C"||u.precipitation_sum!=="mm"||!Array.isArray(d.time)||d.time.length!==1827||![d.temperature_2m_max,d.temperature_2m_min,d.precipitation_sum].every(a=>Array.isArray(a)&&a.length===d.time.length))return reply({error:"Historique incomplet"},503);
  const bins=Array.from({length:12},()=>({days:0,max:0,min:0,wet:0,rain:0}));const seen=new Set<string>();
  for(let i=0;i<d.time.length;i++){
   const date=d.time[i],hi=d.temperature_2m_max[i],lo=d.temperature_2m_min[i],rain=d.precipitation_sum[i];
   if(typeof date!=="string"||!/^202[0-4]-\d\d-\d\d$/.test(date)||seen.has(date)||!Number.isFinite(hi)||!Number.isFinite(lo)||!Number.isFinite(rain)||hi<lo||rain<0)return reply({error:"Historique incomplet"},503);
   const parsed=new Date(date+"T00:00:00Z");if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date)return reply({error:"Historique invalide"},503);seen.add(date);
   const b=bins[parsed.getUTCMonth()];b.days++;b.max+=hi;b.min+=lo;b.wet+=Number(rain>=1);b.rain+=rain;
  }
  const round=(n:number)=>Math.round(n*10)/10;
  const months=bins.map((b,i)=>({month:i+1,sampleDays:b.days,meanHighC:round(b.max/b.days),meanLowC:round(b.min/b.days),wetDayPct:round(100*b.wet/b.days),meanMonthlyPrecipMm:round(b.rain/5)}));
  return reply({source:"Open-Meteo / ERA5",sourceUrl:"https://open-meteo.com/en/docs/historical-weather-api",from:"2020-01-01",to:"2024-12-31",latitude:lat,longitude:lon,months,observedAt:new Date().toISOString()});
 }catch{return reply({error:"Historique indisponible"},503)}
}));