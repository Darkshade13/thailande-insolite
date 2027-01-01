// Read-only hotel searches. Test rates and live inventory use separate credentials and responses.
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

const dayMs=86400000;
const shiftDate=(value:string,n:number)=>new Date(Date.parse(value)+n*dayMs).toISOString().slice(0,10);
const hotelId=(id:unknown):id is string=>typeof id==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(id);
const liveStatus=(status:string)=>reply({status,mode:"live",provider:"LiteAPI"});
const coordinates=(p:any)=>Number.isFinite(p?.latitude)&&Math.abs(p.latitude)<=90&&Number.isFinite(p?.longitude)&&Math.abs(p.longitude)<=180;
const hotelPhoto=(value:unknown)=>{
 if(typeof value!=="string"||value.length>350)return null;
 const match=value.match(/^https:\/\/(static\.cupid\.travel|snaphotelapi\.com|liteapi-travel-static-data\.s3\.amazonaws\.com)((?:\/[A-Za-z0-9_.~-]+)+\.(?:jpg|jpeg|png|webp))$/);
 if(!match||match[2].split("/").some(part=>part==="."||part===".."))return null;
 const [,host,path]=match;
 if(host==="snaphotelapi.com"&&!path.startsWith("/hotels/"))return null;
 if(host==="liteapi-travel-static-data.s3.amazonaws.com"&&!path.startsWith("/images/hotels/"))return null;
 return value;
};
export function validateAvailability(raw:any,now=Date.now()){
 if(typeof raw?.nationality!=="string"||!/^[A-Z]{2}$/.test(raw.nationality)||
    typeof raw.currency!=="string"||!/^[A-Z]{3}$/.test(raw.currency)||
    !Array.isArray(raw.occupancies)||raw.occupancies.length<1||raw.occupancies.length>10||
    !Array.isArray(raw.stages)||raw.stages.length<1||raw.stages.length>6||
    !Array.isArray(raw.offsets)||raw.offsets[0]!==0||new Set(raw.offsets).size!==raw.offsets.length||
    raw.offsets.some((n:unknown)=>typeof n!=="number"||!Number.isInteger(n)||Math.abs(n)>3))return null;
 const occupancies=[];
 for(const room of raw.occupancies){
  if(!Number.isInteger(room?.adults)||room.adults<1||room.adults>2||
     !Array.isArray(room.children)||room.children.length>20||
     room.children.some((age:unknown)=>typeof age!=="number"||!Number.isInteger(age)||age<0||age>17))return null;
  occupancies.push({adults:room.adults,children:room.children});
 }
 if(occupancies.reduce((total,room)=>total+room.children.length,0)>20)return null;
 const today=new Date(now).toISOString().slice(0,10),lastDate=shiftDate(today,365);
 const stages=[];
 for(const stage of raw.stages){
  if(!coordinates(stage)||!date(stage.checkin)||!date(stage.checkout)||
     stage.checkout<=stage.checkin||Date.parse(stage.checkout)-Date.parse(stage.checkin)>30*dayMs||
     stage.checkout<=today||stage.checkin>lastDate||
     (stages.length&&stages[stages.length-1].checkout!==stage.checkin))return null;
  stages.push({latitude:stage.latitude,longitude:stage.longitude,checkin:stage.checkin,checkout:stage.checkout});
 }
 const offsets=[0,-1,1,-2,2,-3,3].filter(n=>raw.offsets.includes(n)&&shiftDate(stages[0].checkin,n)>=today&&shiftDate(stages.at(-1)!.checkout,n)<=lastDate);
 return {stages,occupancies,guestNationality:raw.nationality,currency:raw.currency,offsets};
}

function roomKey(adults:number,children:number[]){
 return adults+":"+children.slice().sort((a,b)=>a-b).join(",");
}
export function normalizeLive(raw:any,rooms:any[],currency:string,sandbox=false){
 if(raw?.sandbox!==sandbox||!Array.isArray(raw.data)||!Array.isArray(raw.hotels))return null;
 const wanted=rooms.map(room=>roomKey(room.adults,room.children)).sort().join("|");
 const options=new Map<string,any>();
 for(const entry of raw.data.slice(0,30)){
  if(!hotelId(entry?.hotelId)||!Array.isArray(entry.roomTypes))continue;
  for(const offer of entry.roomTypes.slice(0,15)){
   const totals=offer?.offerRetailRate;
   const price=Array.isArray(totals)?totals.length===1?totals[0]:null:totals;
   const rates=offer?.rates;
   if(typeof offer?.offerId!=="string"||!offer.offerId||offer.rateType==="package"||offer.loyaltyMembershipIdRequired===true||
      !Array.isArray(rates)||rates.length!==rooms.length||
      price?.currency!==currency||!Number.isFinite(price.amount)||price.amount<=0||price.amount>1000000)continue;
   if(rates.some((r:any)=>!Number.isInteger(r?.adultCount)||!r.rateId||!Array.isArray(r.childrenAges)||
      r.childCount!==r.childrenAges.length||r.childrenAges.some((age:unknown)=>!Number.isInteger(age))))continue;
   if(rates.map((r:any)=>roomKey(r.adultCount,r.childrenAges)).sort().join("|")!==wanted)continue;
   const taxes=rates.flatMap((r:any)=>Array.isArray(r.retailRate?.taxesAndFees)?r.retailRate.taxesAndFees:[]);
   const candidate={amount:price.amount,
    extraFees:taxes.some((tax:any)=>tax?.included===false),
    refundable:rates.every((r:any)=>r.cancellationPolicies?.refundableTag==="RFN")};
   const previous=options.get(entry.hotelId);
   if(!previous||Number(candidate.extraFees)<Number(previous.extraFees)||
      candidate.extraFees===previous.extraFees&&candidate.amount<previous.amount)options.set(entry.hotelId,candidate);
  }
 }
 const offers=[];
 for(const hotel of raw.hotels.slice(0,30)){
  const id=hotel?.id,rate=options.get(id);
  const name=short(hotel?.name);
  if(!rate||!name)continue;
  options.delete(id);
  offers.push({id,name,...(coordinates(hotel)?{latitude:hotel.latitude,longitude:hotel.longitude}:{}),address:short(hotel.address,240),
   rating:Number.isFinite(hotel.rating)&&hotel.rating>0&&hotel.rating<=10?hotel.rating:null,
   reviews:Number.isInteger(hotel.review_count)&&hotel.review_count>0?hotel.review_count:0,
   stars:Number.isInteger(hotel.stars)&&hotel.stars>0&&hotel.stars<=5?hotel.stars:null,
   photo:hotelPhoto(hotel.main_photo)||hotelPhoto(hotel.thumbnail),...rate});
 }
 return offers;
}

let liveInFlight=false,lastLiveSearch=0,sandboxInFlight=false,lastSandboxSearch=0;
const liteApi="https://api.liteapi.travel/v3.0";
const maxSearchCalls=12;
type QuotaStatus="allowed"|"quota-reached"|"quota-unavailable";
type LiveQuota={base:string;serverKey:string;monthlyLimit:number};
async function reserveLiveCalls(quota:LiveQuota,count:number):Promise<QuotaStatus>{
 if(count>quota.monthlyLimit)return "quota-reached";
 try{
  const r=await fetch(quota.base+"/rest/v1/rpc/evasion_reserve_liteapi_live_calls",{
   method:"POST",headers:{Authorization:"Bearer "+quota.serverKey,apikey:quota.serverKey,"Content-Type":"application/json"},
   body:JSON.stringify({p_calls:count,p_monthly_limit:quota.monthlyLimit}),redirect:"error",signal:AbortSignal.timeout(3000)});
  if(!r.ok)return "quota-unavailable";
  const allowed=await r.json();
  return allowed===true?"allowed":allowed===false?"quota-reached":"quota-unavailable";
 }catch{return "quota-unavailable"}
}
async function availability(raw:any,key:string,quota:LiveQuota|null,sandbox=false){
 const mode=sandbox?"sandbox":"live";
 const resultStatus=(s:string)=>reply({status:s,mode,provider:"LiteAPI"});
 const req=validateAvailability(raw);
 if(!req)return reply({error:"Recherche hôtel invalide"},400);
 if(!req.offsets.length)return resultStatus("outside-dates");
 if(sandbox?sandboxInFlight||Date.now()-lastSandboxSearch<3000:liveInFlight||Date.now()-lastLiveSearch<3000)return resultStatus("limited");
 if(sandbox){sandboxInFlight=true;lastSandboxSearch=Date.now()}else{liveInFlight=true;lastLiveSearch=Date.now()}
 try{
  async function search(offset:number){
   const legs=await Promise.all(req!.stages.map(async stage=>{
    const dates={checkin:shiftDate(stage.checkin,offset),checkout:shiftDate(stage.checkout,offset)};
    const failed=(failure:string)=>({...dates,offers:null,...(sandbox?{failure}:{})});
    try{
     const body={latitude:stage.latitude,longitude:stage.longitude,...dates,radius:5000,limit:15,
      occupancies:req!.occupancies,guestNationality:req!.guestNationality,currency:req!.currency,
      maxRatesPerHotel:1,includeHotelData:true,timeout:4};
     const r=await fetch(liteApi+"/hotels/rates",{method:"POST",
      headers:{"X-API-Key":key,"Content-Type":"application/json",Accept:"application/json"},
      body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(5000)});
     if(!r.ok){
      const reason=r.status===401||r.status===403?"provider-access":r.status===429?"provider-limited"
       :r.status===400||r.status===422?"provider-request":r.status===408||r.status===504?"provider-timeout":"provider-unavailable";
      return failed(reason);
     }
     const payload=await r.json().catch(()=>null);
     const offers=normalizeLive(payload,req!.occupancies,req!.currency,sandbox);
     return offers===null?failed("provider-response"):{...dates,offers};
    }catch(error){
     const name=(error as {name?:string})?.name;
     return failed(name==="TimeoutError"||name==="AbortError"?"provider-timeout":"provider-unavailable");
    }
   }));
   return {offset,legs};
  }
  let used=0;
  async function permit(batch:number):Promise<QuotaStatus|"search-limit">{
   if(used+batch>maxSearchCalls)return "search-limit";
   const permission=sandbox?"allowed":quota?await reserveLiveCalls(quota,batch):"quota-unavailable";
   if(permission==="allowed")used+=batch;
   return permission;
  }
  const first=await permit(req.stages.length);
  if(first!=="allowed")return resultStatus(first);
  const preferred=await search(req.offsets[0]);
  const complete=(result:typeof preferred)=>result.legs.every(leg=>leg.offers?.length);
  let best=preferred,limitReason:QuotaStatus|"search-limit"|null=null;
  if(!complete(preferred)&&preferred.legs.every(leg=>leg.offers!==null)){
   // Keep the requested dates first. Parallelize only the equally distant offsets.
   for(const distance of [1,2,3]){
    const offsets=req.offsets.filter(n=>Math.abs(n)===distance);
    if(!offsets.length)continue;
    const permission=await permit(offsets.length*req.stages.length);
    if(permission!=="allowed"){limitReason=permission;break}
    const matches=await Promise.all(offsets.map(search));
    const candidate=matches.find(complete);
    if(candidate){best=candidate;break}
    if(matches.some(result=>result.legs.some(leg=>leg.offers===null)))break;
   }
  }
  return reply({status:"ok",mode,provider:"LiteAPI",observedAt:new Date().toISOString(),
   currency:req.currency,...best,...(limitReason?{limitReason}:{})});
 }finally{if(sandbox)sandboxInFlight=false;else liveInFlight=false}
}

async function photos(id:unknown,key:string,quota:LiveQuota|null,sandbox=false){
 const mode=sandbox?"sandbox":"live";
 const resultStatus=(s:string)=>reply({status:s,mode,provider:"LiteAPI"});
 if(!hotelId(id))return reply({error:"Hôtel invalide"},400);
 const permission=sandbox?"allowed":quota?await reserveLiveCalls(quota,1):"quota-unavailable";
 if(permission!=="allowed")return resultStatus(permission);
 const query=new URLSearchParams({hotelId:id,timeout:"4",language:"fr"});
 const r=await fetch(liteApi+"/data/hotel?"+query,{headers:{"X-API-Key":key,Accept:"application/json"},redirect:"error",signal:AbortSignal.timeout(5000)});
 if(!r.ok)return resultStatus("unavailable");
 const {data}=await r.json();
 if(data?.id!==id)return resultStatus("unavailable");
 const images=Array.isArray(data.hotelImages)?data.hotelImages.slice(0,15):[];
 const urls=[...new Set([hotelPhoto(data.main_photo),...images.map((image:any)=>hotelPhoto(image?.url))].filter(Boolean))].slice(0,3);
 return reply({status:"ok",mode,provider:"LiteAPI",id,photos:urls});
}

// iOS : accepte aussi l'origine de l'application iOS, sans rien changer pour Android.
const allowIos=(handler:(req:Request)=>Response|Promise<Response>)=>async(req:Request)=>{
 if(req.headers.get("Origin")!=="evasion://app")return handler(req);
 const headers=new Headers(req.headers);headers.set("Origin","https://appassets.androidplatform.net");
 const res=await handler(new Request(req,{headers}));
 const out=new Headers(res.headers);out.set("Access-Control-Allow-Origin","evasion://app");
 return new Response(res.body,{status:res.status,headers:out});
};
Deno.serve(allowIos(async(req:Request)=>{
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
  const body=await req.text();if(body.length>4096)return reply({error:"Requête trop longue"},400);
  const raw=JSON.parse(body);
  if(["availability-status","availability","hotel-photos"].includes(raw?.action)){
   const liveKey=Deno.env.get("LITEAPI_LIVE_KEY")||"";
   const liveEnabled=Deno.env.get("LITEAPI_LIVE_ENABLED")==="true"&&/^[A-Za-z0-9_-]+$/.test(liveKey)&&!/^sand/i.test(liveKey);
   if(!liveEnabled)return liveStatus("not-configured");
   const serverKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
   const configured=Deno.env.get("LITEAPI_LIVE_MONTHLY_CALL_LIMIT")||"";
   const monthlyLimit=/^[1-9][0-9]{0,6}$/.test(configured)?Number(configured):0;
   if(!serverKey||monthlyLimit<1||monthlyLimit>1000000)return liveStatus("quota-unavailable");
   const quota={base,serverKey,monthlyLimit};
   if(raw.action==="availability-status")return liveStatus("ready");
   try{return await (raw.action==="availability"?availability(raw,liveKey,quota):photos(raw.id,liveKey,quota))}
   catch{return liveStatus("unavailable")}
  }
  // A capability check never contacts the supplier.
  const key=Deno.env.get("LITEAPI_SANDBOX_KEY")||"";
  const enabled=Deno.env.get("LITEAPI_SANDBOX_ENABLED")==="true"&&/^(sand_|sandbox_)[A-Za-z0-9_-]+$/.test(key);
  if(raw?.action==="status")return status(enabled?"ready":"not-configured");
  if(["sandbox-availability-status","sandbox-availability","sandbox-hotel-photos"].includes(raw?.action)){
   const resultStatus=(s:string)=>reply({status:s,mode:"sandbox",provider:"LiteAPI"});
   if(!enabled)return resultStatus("not-configured");
   if(raw.action==="sandbox-availability-status")return resultStatus("ready");
   try{return await (raw.action==="sandbox-availability"?availability(raw,key,null,true):photos(raw.id,key,null,true))}
   catch{return resultStatus("unavailable")}
  }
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
}));
