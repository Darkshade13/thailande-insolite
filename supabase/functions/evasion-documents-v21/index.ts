// Private documents: only the caller's JWT, RLS on both metadata and storage, no signed/public links.
const origin="https://appassets.androidplatform.net",bucket="evasion-v21-documents",limit=5000000;
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const uuid=(x:unknown)=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const mimes=["application/pdf","image/jpeg","image/png","image/webp"],categories=["hotel","transport","activity","identity","other"];
function validBytes(b:Uint8Array,m:string){if(b.length<12||b.length>limit)return false;const match=(at:number,vals:number[])=>vals.every((x,i)=>b[at+i]===x);return m==="application/pdf"?match(0,[37,80,68,70,45]):m==="image/jpeg"?match(0,[255,216,255]):m==="image/png"?match(0,[137,80,78,71,13,10,26,10]):m==="image/webp"?match(0,[82,73,70,70])&&match(8,[87,69,66,80]):false}
function encode(b:Uint8Array){let out="";for(let i=0;i<b.length;i+=8192)out+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(out)}
async function boundedBody(req:Request,max:number){if(Number(req.headers.get("content-length")||0)>max)throw Error("size");const reader=req.body?.getReader();if(!reader)throw Error("body");const chunks:Uint8Array[]=[];let size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;if(value){size+=value.length;if(size>max){await reader.cancel();throw Error("size")}chunks.push(value)}}}finally{reader.releaseLock()}const bytes=new Uint8Array(size);let offset=0;for(const x of chunks){bytes.set(x,offset);offset+=x.length}return JSON.parse(new TextDecoder().decode(bytes))}
// iOS : accepte aussi l'origine de l'application iOS, sans rien changer pour Android.
const allowIos=(handler:(req:Request)=>Response|Promise<Response>)=>async(req:Request)=>{
 if(req.headers.get("Origin")!=="evasion://app")return handler(req);
 const headers=new Headers(req.headers);headers.set("Origin","https://appassets.androidplatform.net");
 const res=await handler(new Request(req,{headers}));
 const out=new Headers(res.headers);out.set("Access-Control-Allow-Origin","evasion://app");
 return new Response(res.body,{status:res.status,headers:out});
};
Deno.serve(allowIos(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});if(req.method!=="POST")return reply({error:"Méthode interdite"},405);
 if(req.headers.get("Origin")&&req.headers.get("Origin")!==origin)return reply({error:"Origine interdite"},403);
 const authorization=req.headers.get("Authorization");if(!authorization?.startsWith("Bearer "))return reply({error:"Connexion requise"},401);
 try{
 const base=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_ANON_KEY");if(!base||!key)return reply({error:"Service non configuré"},503);
 const headers={Authorization:authorization,apikey:key};const call=(path:string,method="GET",body?:any,extra:Record<string,string>={})=>fetch(base+path,{method,headers:{...headers,...(body===undefined?{}:{"Content-Type":"application/json"}),...extra},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(16000),redirect:"error",cache:"no-store"});
 const userResponse=await call("/auth/v1/user");if(!userResponse.ok)return reply({error:"Connexion requise"},401);const user=await userResponse.json();if(!uuid(user.id)||user.is_anonymous===true)return reply({error:"Compte non autorisé"},403);
 const account=await call("/rest/v1/evasion_accounts?select=enabled");const accounts=account.ok?await account.json():null;if(!Array.isArray(accounts)||accounts.length!==1||accounts[0].enabled!==true)return reply({error:"Compte non autorisé"},403);
 const p=await boundedBody(req,6800000);if(!uuid(p.trip)||!["list","upload","read","delete"].includes(p.action))return reply({error:"Demande invalide"},400);
 const table="/rest/v1/evasion_documents_v21",fields="id,trip_id,name,mime,bytes,category,ready,created_at",filter="?trip_id=eq."+p.trip,allowed=await call("/rest/v1/evasion_trips?select=id&id=eq."+p.trip);if(!allowed.ok||!(await allowed.json()).some((r:any)=>r.id===p.trip))return reply({error:"Accès refusé"},403);
 if(p.action==="list"){const r=await call(table+filter+"&select="+fields+"&order=created_at.desc&limit=100");return r.ok?reply({status:"ok",documents:(await r.json()).filter((d:any)=>d.ready===true)}):reply({error:"Documents indisponibles"},503)}
 if(!uuid(p.id))return reply({error:"Identifiant invalide"},400);
 const itemFilter=filter+"&id=eq."+p.id,obj=p.trip+"/"+p.id;
 async function find(){const r=await call(table+itemFilter+"&select="+fields);return r.ok?(await r.json())[0]:null}
 async function cleanup(){const removed=await call("/storage/v1/object/"+bucket,"DELETE",{prefixes:[obj]});if(!removed.ok)return false;const row=await call(table+itemFilter,"DELETE",undefined,{"Prefer":"return=representation"});return row.ok&&Array.isArray(await row.clone().json().catch(()=>null))&&(await row.json()).some((x:any)=>x.id===p.id)}
 if(p.action==="upload"){
  const name=typeof p.name==="string"?p.name.trim():"",mime=p.mime,category=p.category;
  if(!name||name.length>200||/[\u0000-\u001f\/\\]/.test(name)||!mimes.includes(mime)||!categories.includes(category)||typeof p.data!=="string"||p.data.length>6666672||!/^[A-Za-z0-9+/]+={0,2}$/.test(p.data))return reply({error:"Fichier invalide"},400);
  const bytes=Uint8Array.from(atob(p.data),x=>x.charCodeAt(0));if(!validBytes(bytes,mime))return reply({error:"Format ou taille du fichier non accepté"},400);
  const prior=await find();if(prior){if(prior.ready&&prior.name===name&&prior.mime===mime&&prior.bytes===bytes.length)return reply({status:"ok",document:prior});return reply({error:"Un dépôt existe déjà pour ce fichier. Actualise les documents."},409)}
  const added=await call(table,"POST",{id:p.id,trip_id:p.trip,created_by:user.id,name,mime,bytes:bytes.length,category},{"Prefer":"return=representation"});if(!added.ok)return reply({error:"Dépôt non autorisé"},403);
  const upload=await fetch(base+"/storage/v1/object/"+bucket+"/"+obj,{method:"POST",headers:{...headers,"Content-Type":mime,"Cache-Control":"no-store","x-upsert":"false"},body:bytes,signal:AbortSignal.timeout(20000),redirect:"error"}).catch(()=>null);
  if(!upload?.ok){await cleanup().catch(()=>false);return reply({error:"Dépôt interrompu"},503)}
  const ready=await call(table+itemFilter,"PATCH",{ready:true},{"Prefer":"return=representation"});const confirmed=ready.ok?(await ready.json())[0]:null;if(!confirmed?.ready){await cleanup().catch(()=>false);return reply({error:"Dépôt non confirmé"},503)}
  return reply({status:"ok",document:confirmed})
 }
 const d=await find();if(!d||!d.ready)return reply({error:"Document introuvable"},404);
 if(p.action==="delete"){const ok=await cleanup();return ok?reply({status:"ok"}):reply({error:"Suppression non confirmée"},403)}
 const download=await call("/storage/v1/object/authenticated/"+bucket+"/"+obj);if(!download.ok)return reply({error:"Document inaccessible"},403);
 const bytes=new Uint8Array(await download.arrayBuffer());if(bytes.length!==d.bytes||!validBytes(bytes,d.mime))return reply({error:"Document invalide"},422);
 return reply({status:"ok",document:d,data:encode(bytes)})
 }catch{return reply({error:"Service documentaire indisponible"},503)}
}));
