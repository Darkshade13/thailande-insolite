// Read-only Lab integration. No production keys, prebook, payment or booking endpoints.
const origin="https://appassets.androidplatform.net";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const status=(s:string)=>reply({status:s,mode:"sandbox",offers:[]});
const date=(v:unknown):v is string=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
const short=(v:unknown,n=160)=>typeof v==="string"?v.trim().slice(0,n):"";
let last=0,inFlight=false;
export function validateSearch(p:any,now=Date.now()){
 if(!p||typeof p.latitude!=="number"||typeof p.longitude!=="number"||!Number.isFinite(p.latitude)||!Number.isFinite(p.longitude)||Math.abs(p.latitude)>90||Math.abs(p.longitude)>180||!date(p.checkin)||!date(p.checkout)||!Number.isInteger(p.adults)||p.adults<1||p.adults>2||p.children!==0||!/^[A-Z]{2}$/.test(p.nationality||""))return null;
 const n=(Date.parse(p.checkout)-Date.parse(p.checkin))/86400000,today=new Date(now).toISOString().slice(0,10);
 if(p.checkin<today||Date.parse(p.checkin)>now+365*86400000||n<1||n>30)return null;
 return {latitude:p.latitude,longitude:p.longitude,checkin:p.checkin,checkout:p.checkout,adults:p.adults,children:0,nationality:p.nationality};
}
export function normalizeSandbox(raw:any,p:any,now=Date.now()){
 if(!raw||raw.sandbox!==true||!Array.isArray(raw.data)||!Array.isArray(raw.hotels))return {status:"unavailable",mode:"sandbox",offers:[]};
 const offers:any[]=[];const seen=new Set<string>();
 for(const h of raw.hotels.slice(0,30)){
  const id=short(h?.id,80),name=short(h?.name);if(!id||!name||seen.has(id))continue;
  const entry=raw.data.find((x:any)=>x?.hotelId===id);if(!Array.isArray(entry?.roomTypes))continue;
  const rates=entry.roomTypes.slice(0,10).flatMap((x:any)=>Array.isArray(x?.rates)?x.rates.slice(0,10):[]);
  const eligible=rates.filter((r:any)=>Array.isArray(r?.retailRate?.total)&&r.retailRate.total.length===1&&r.retailRate.total[0]?.currency==="EUR"&&typeof r.retailRate.total[0]?.amount==="number"&&Number.isFinite(r.retailRate.total[0].amount)&&r.retailRate.total[0].amount>0&&r.retailRate.total[0].amount<=1000000).sort((a:any,b:any)=>a.retailRate.total[0].amount-b.retailRate.total[0].amount);
  const r=eligible[0];if(!r)continue;seen.add(id);
  const taxes=r.retailRate.taxesAndFees;
  const taxStatus=Array.isArray(taxes)&&taxes.some((x:any)=>x?.included===false)?"extra":Array.isArray(taxes)&&taxes.length>0&&taxes.every((x:any)=>x?.included===true)?"reported-included":"unknown";
  offers.push({id,name,address:short(h.address,240),room:short(r.name),board:short(r.boardName,80),price:r.retailRate.total[0].amount,currency:"EUR",taxStatus,refundable:r.cancellationPolicies?.refundableTag==="RFN"?true:r.cancellationPolicies?.refundableTag==="NRFN"?false:null});
 }
 return {status:"ok",mode:"sandbox",request:p,observedAt:new Date(now).toISOString(),offers:offers.sort((a,b)=>a.price-b.price).slice(0,12)};
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply({error:"Méthode interdite"},405);
 if(req.headers.get("Origin")&&req.headers.get("Origin")!==origin)return reply({error:"Origine interdite"},403);
 const authorization=req.headers.get("Authorization");
 if(!authorization?.startsWith("Bearer "))return reply({error:"Connexion requise"},401);
 try{
  const base=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY");
  if(!base||!anon)return status("unavailable");
  const headers={Authorization:authorization,apikey:anon};
  const userResponse=await fetch(base+"/auth/v1/user",{headers,redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!userResponse.ok)return reply({error:"Connexion requise"},401);
  const user=await userResponse.json();if(typeof user.id!=="string"||user.is_anonymous===true)return reply({error:"Compte non autorisé"},403);
  const a=await fetch(base+"/rest/v1/evasion_accounts?select=enabled",{headers,redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!a.ok)return reply({error:"Compte non autorisé"},403);const accounts=await a.json();
  if(!Array.isArray(accounts)||accounts.length!==1||accounts[0].enabled!==true)return reply({error:"Compte non autorisé"},403);
  const body=await req.text();if(body.length>1024)return reply({error:"Requête trop longue"},400);
  const raw=JSON.parse(body);
  // A capability check never contacts the supplier.
  const key=Deno.env.get("LITEAPI_SANDBOX_KEY")||"";
  const enabled=Deno.env.get("LITEAPI_SANDBOX_ENABLED")==="true"&&/^(sand_|sandbox_)[A-Za-z0-9_-]+$/.test(key);
  if(raw?.action==="status")return status(enabled?"ready":"not-configured");
  const p=validateSearch(raw);if(!p)return reply({error:"Recherche invalide"},400);
  if(!enabled)return status("not-configured");
  const now=Date.now();if(inFlight||now-last<15000)return status("limited");last=now;inFlight=true;
  try{
   const payload={occupancies:[{adults:p.adults}],currency:"EUR",guestNationality:p.nationality,checkin:p.checkin,checkout:p.checkout,latitude:p.latitude,longitude:p.longitude,radius:5000,limit:12,maxRatesPerHotel:1,includeHotelData:true,timeout:6};
   const r=await fetch("https://api.liteapi.travel/v3.0/hotels/rates",{method:"POST",headers:{"X-API-Key":key,"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(payload),redirect:"error",signal:AbortSignal.timeout(10000)});
   if(!r.ok)return status(r.status===429?"limited":"unavailable");
   return reply(normalizeSandbox(await r.json(),p));
  }finally{inFlight=false}
 }catch{return status("unavailable")}
});