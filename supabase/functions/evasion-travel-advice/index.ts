// Official UK travel advice metadata only; no inferred local safety clearance.
const origin="https://appassets.androidplatform.net";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});

const slugs:Record<string,string>={TH:"thailand",JP:"japan",PT:"portugal",IT:"italy",ES:"spain",GR:"greece",MA:"morocco",TR:"turkey",IS:"iceland",US:"usa",CA:"canada",SG:"singapore",VN:"vietnam",ID:"indonesia",ZA:"south-africa",AU:"australia",AE:"united-arab-emirates",MX:"mexico",FR:"france",DE:"germany",GB:"",LA:"laos",KH:"cambodia",MY:"malaysia",PH:"philippines",IN:"india",CN:"china",KR:"south-korea",UA:"ukraine",RU:"russia",IL:"israel",IR:"iran",LB:"lebanon",EG:"egypt",QA:"qatar",JO:"jordan",SA:"saudi-arabia",OM:"oman",LK:"sri-lanka",NP:"nepal",NZ:"new-zealand",CH:"switzerland",NL:"netherlands",BE:"belgium",AT:"austria",CZ:"czechia",PL:"poland",NO:"norway",SE:"sweden",DK:"denmark",FI:"finland",BR:"brazil",AR:"argentina",PE:"peru",CO:"colombia",CL:"chile",KE:"kenya",TZ:"tanzania",MU:"mauritius",SC:"seychelles",MV:"maldives"};
type AdvicePart={slug?:unknown;body?:unknown};
type AdviceContent={content_type?:unknown;content?:unknown};
function extractAdvisoryReason(parts:unknown):string|null{
 if(!Array.isArray(parts))return null;
 const reasons=/\b(?:due to|because of|owing to|as a result of|in response to)\b/i;
 const advisory=/\b(?:FCDO advises|we advise) against\b/i;
 const followUp=/^(?:this (?:advice|warning|recommendation) is|this is|the advice is)\b/i;
 for(const slug of ["warnings-and-insurance","summary"]){
  const part=parts.find((row:AdvicePart)=>row?.slug===slug);
  const html=Array.isArray(part?.body)?part.body.find((row:AdviceContent)=>row?.content_type==="text/html")?.content:null;
  if(typeof html!=="string")continue;
  const paragraphs=Array.from(html.slice(0,32000).matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/gi),match=>
   match[1].replace(/<[^>]*>/g," ").replace(/&(?:nbsp|#160);/gi," ")
    .replace(/&(?:apos|#39);/gi,"'").replace(/&amp;/gi,"&").replace(/\s+/g," ").trim());
  for(const [index,text] of paragraphs.entries()){
   if(!advisory.test(text))continue;
   const next=paragraphs[index+1]||"";
   const quote=reasons.test(text)?text:followUp.test(next)&&reasons.test(next)?next:"";
   if(quote.length>=12&&quote.length<=480)return quote;
  }
 }
 return null;
}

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

  const body=JSON.parse(raw),country=body.country;
  if(typeof country!=="string"||!/^[A-Z]{2}$/.test(country))return reply({error:"Pays invalide"},400);
  const slug=slugs[country];if(!slug)return reply({status:"unsupported",country,source:"UK FCDO"});
  const now=Date.now();const previous=cache.get(country);if(previous&&now-previous.time<300000)return reply(previous.body);
  for(const [id,t] of last)if(now-t>60000)last.delete(id);
  if(now-(last.get(user.id)||0)<1500)return reply({error:"Réessaie dans un instant"},429);last.set(user.id,now);
  const path="/foreign-travel-advice/"+slug;
  const response=await fetch("https://www.gov.uk/api/content"+path,{signal:AbortSignal.timeout(8000),redirect:"error",headers:{Accept:"application/json"}});
  if(!response.ok)return reply({status:"unavailable",country,source:"UK FCDO"});
  const data=await response.json(),alerts=data.details?.alert_status,updated=data.public_updated_at;
  if(data.base_path!==path||data.schema_name!=="travel_advice"||data.withdrawn_notice&&Object.keys(data.withdrawn_notice).length||!Array.isArray(alerts)||alerts.length>10||alerts.some((x:unknown)=>typeof x!=="string"||x.length>100)||typeof updated!=="string"||!Number.isFinite(Date.parse(updated)))return reply({status:"unavailable",country,source:"UK FCDO"});
  const reason=alerts.length?extractAdvisoryReason(data.details?.parts):null;
  const result={status:"ok",country,source:"UK FCDO",alerts,updatedAt:updated,observedAt:new Date().toISOString(),sourceUrl:"https://www.gov.uk"+path,license:"OGL v3.0",...(reason?{reason}:{})};
  cache.set(country,{time:now,body:result});return reply(result);
 }catch{return reply({status:"unavailable",source:"UK FCDO"},503)}
}));