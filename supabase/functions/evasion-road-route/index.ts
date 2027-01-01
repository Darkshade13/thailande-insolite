// Authenticated road-routing estimates. No schedule, booking or live traffic claims.
const origin="https://appassets.androidplatform.net";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});

const last=new Map<string,number>();
function point(p:any){return p&&typeof p.latitude==="number"&&typeof p.longitude==="number"&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude)&&Math.abs(p.latitude)<=90&&Math.abs(p.longitude)<=180}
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

  const body=JSON.parse(raw),from=body.from,to=body.to;
  if(!point(from)||!point(to)||from.latitude===to.latitude&&from.longitude===to.longitude)return reply({error:"Coordonnées invalides"},400);
  const apiKey=Deno.env.get("EVASION_ORS_API_KEY");
  if(!apiKey)return reply({status:"not-configured",source:"openrouteservice",route:null});
  const now=Date.now();for(const [id,t] of last)if(now-t>60000)last.delete(id);
  if(now-(last.get(user.id)||0)<2000)return reply({error:"Réessaie dans un instant"},429);last.set(user.id,now);
  const response=await fetch("https://api.heigit.org/openrouteservice/v2/directions/driving-car/json",{method:"POST",headers:{Authorization:apiKey,"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({coordinates:[[from.longitude,from.latitude],[to.longitude,to.latitude]],instructions:false}),signal:AbortSignal.timeout(8000),redirect:"error"});
  if(!response.ok)return reply({status:"unavailable",source:"openrouteservice",route:null});
  const data=await response.json(),summary=data.routes?.[0]?.summary;
  if(!summary||!Number.isFinite(summary.distance)||!Number.isFinite(summary.duration)||summary.distance<=0||summary.duration<=0)return reply({status:"unavailable",source:"openrouteservice",route:null});
  return reply({status:"ok",source:"openrouteservice",route:{from,to,mode:"driving-car",distanceMeters:summary.distance,durationSeconds:summary.duration,observedAt:new Date().toISOString()}});
 }catch{return reply({status:"unavailable",source:"openrouteservice",route:null},503)}
}));